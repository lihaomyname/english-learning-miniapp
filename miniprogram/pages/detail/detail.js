const auth = require('../../utils/auth');
const cloud = require('../../services/cloud');
const { playPronunciation } = require('../../utils/pronunciation');

const recorderManager = wx.getRecorderManager();
let recorderOwner = null;
const RECORDER_OPTIONS = {
  duration: 60000,
  sampleRate: 16000,
  numberOfChannels: 1,
  encodeBitRate: 96000,
  format: 'wav'
};
const MIN_RECORD_DURATION_MS = 2000;

function hasChinese(text) {
  return /[\u4e00-\u9fa5]/.test(text || '');
}

function getEnglishRefText(card) {
  if (!card) return '';
  const candidates = [
    card.pronunciationText,
    card.sourceText,
    card.translatedText
  ].map((item) => String(item || '').trim()).filter(Boolean);
  return candidates.find((item) => !hasChinese(item) && /[a-zA-Z]/.test(item)) || '';
}

recorderManager.onStop((record) => {
  if (recorderOwner && recorderOwner.handleRecorderStop) {
    recorderOwner.handleRecorderStop(record);
  }
});

recorderManager.onStart(() => {
  if (recorderOwner && recorderOwner.handleRecorderStart) {
    recorderOwner.handleRecorderStart();
  }
});

recorderManager.onError((error) => {
  if (recorderOwner && recorderOwner.handleRecorderError) {
    recorderOwner.handleRecorderError(error);
  }
});

Page({
  data: {
    cardId: '',
    card: null,
    editTranslatedText: '',
    saving: false,
    preparingRecording: false,
    recording: false,
    evaluating: false,
    evaluation: null,
    evaluationError: '',
    recordStartedAt: 0
  },

  onLoad(options) {
    if (!auth.requireLogin()) return;
    this.setData({ cardId: options.id || '' });
    recorderOwner = this;
    this.loadCard();
  },

  onUnload() {
    if (this.data.recording || this.data.preparingRecording) recorderManager.stop();
    if (recorderOwner === this) recorderOwner = null;
  },

  handleRecorderStart() {
    this.setData({
      preparingRecording: false,
      recording: true,
      recordStartedAt: Date.now()
    });
  },

  async handleRecorderStop(record) {
    this.setData({ preparingRecording: false, recording: false });
    if (!record || !record.tempFilePath) {
      this.setData({ evaluationError: '没有拿到录音文件，请重新录制' });
      return;
    }
    await this.uploadAndEvaluate(record.tempFilePath);
  },

  handleRecorderError(error) {
    this.setData({
      preparingRecording: false,
      recording: false,
      evaluating: false,
      evaluationError: error.errMsg || '录音失败，请检查麦克风权限'
    });
  },

  async loadCard() {
    const result = await cloud.listCards({ cardId: this.data.cardId, pageSize: 1 });
    if (!result.ok || !result.cards.length) {
      wx.showToast({ title: '卡片不存在', icon: 'none' });
      return;
    }
    const card = result.cards[0];
    this.setData({
      card,
      editTranslatedText: card.translatedText
    });
  },

  onEditTranslatedInput(event) {
    this.setData({ editTranslatedText: event.detail.value });
  },

  play() {
    playPronunciation(this.data.card);
  },

  toggleRecord() {
    if (this.data.evaluating || this.data.preparingRecording) return;
    if (this.data.recording) {
      if (Date.now() - this.data.recordStartedAt < MIN_RECORD_DURATION_MS) {
        wx.showToast({ title: '多读一会儿再结束', icon: 'none' });
        return;
      }
      try {
        recorderManager.stop();
      } catch (error) {
        this.setData({
          preparingRecording: false,
          recording: false,
          evaluating: false,
          evaluationError: error.message || '录音停止失败，请重新开始'
        });
      }
      return;
    }

    wx.authorize({
      scope: 'scope.record',
      success: () => this.startRecord(),
      fail: () => {
        wx.showModal({
          title: '需要麦克风权限',
          content: '跟读评分需要录音权限，开启后才能进行口语测评。',
          confirmText: '去设置',
          success: (res) => {
            if (res.confirm) wx.openSetting();
          }
        });
      }
    });
  },

  startRecord() {
    this.setData({
      preparingRecording: true,
      recording: false,
      evaluation: null,
      evaluationError: ''
    });
    try {
      recorderManager.start(RECORDER_OPTIONS);
    } catch (error) {
      this.setData({
        preparingRecording: false,
        recording: false,
        evaluating: false,
        evaluationError: error.message || '录音启动失败，请检查录音参数'
      });
      wx.showToast({ title: '录音启动失败', icon: 'none' });
      return;
    }
  },

  async uploadAndEvaluate(tempFilePath) {
    const card = this.data.card;
    const refText = getEnglishRefText(card);
    if (!refText) {
      this.setData({ evaluationError: '暂无英文句子可测评，请确认卡片里有英文原句或英文释义' });
      return;
    }

    this.setData({ evaluating: true, evaluationError: '' });
    wx.showLoading({ title: '正在评分' });
    try {
      const upload = await wx.cloud.uploadFile({
        cloudPath: `oral-evaluation/${Date.now()}-${Math.random().toString(16).slice(2)}.wav`,
        filePath: tempFilePath
      });
      const result = await cloud.evaluatePronunciation({
        fileID: upload.fileID,
        refText,
        format: 'wav'
      });
      if (!result.ok) {
        const refHint = result.refText ? `（参考文本：${result.refText}）` : '';
        const audioHint = result.audioBytes ? `（音频：${result.audioBytes}/${result.sentAudioBytes} bytes）` : '';
        throw new Error(`${result.message || '口语测评失败'}${refHint}${audioHint}`);
      }
      this.setData({ evaluation: result.evaluation });
      wx.showToast({ title: '评分完成', icon: 'success' });
    } catch (error) {
      this.setData({ evaluationError: error.message || '口语测评失败' });
      wx.showToast({ title: error.message || '口语测评失败', icon: 'none' });
    } finally {
      wx.hideLoading();
      this.setData({ evaluating: false });
    }
  },

  startReview() {
    wx.setStorageSync('reviewCards', [this.data.card]);
    wx.navigateTo({ url: '/pages/review/review' });
  },

  async saveEdit() {
    this.setData({ saving: true });
    try {
      const result = await cloud.updateCard({
        cardId: this.data.cardId,
        translatedText: this.data.editTranslatedText
      });
      if (!result.ok) throw new Error(result.message || '保存失败');
      wx.showToast({ title: '已保存', icon: 'success' });
      this.loadCard();
    } catch (error) {
      wx.showToast({ title: error.message || '保存失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  }
});
