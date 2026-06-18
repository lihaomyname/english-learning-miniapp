const auth = require('../../utils/auth');
const cloud = require('../../services/cloud');
const { LIMITS } = require('../../config/env');
const { playPronunciation } = require('../../utils/pronunciation');

Page({
  data: {
    singleInputCharLimit: LIMITS.singleInputCharLimit,
    sourceText: '',
    translatedText: '',
    sourceLanguage: 'auto',
    targetOptions: [
      { label: '自动判断', value: '' },
      { label: '中文', value: 'zh' },
      { label: '英文', value: 'en' }
    ],
    targetIndex: 0,
    tagOptions: ['会议', '日常', '工作', '面试', '旅行'],
    selectedTags: [],
    selectedTagsMap: {},
    noteDraft: '',
    wordNotes: [],
    charCount: 0,
    translating: false,
    saving: false,
    translationMessage: ''
  },

  onLoad() {
    auth.requireLogin();
  },

  onSourceInput(event) {
    const sourceText = event.detail.value;
    this.setData({
      sourceText,
      charCount: Array.from(sourceText).length
    });
  },

  onTranslatedInput(event) {
    this.setData({ translatedText: event.detail.value });
  },

  onTargetChange(event) {
    this.setData({ targetIndex: Number(event.detail.value) });
  },

  onNoteInput(event) {
    this.setData({ noteDraft: event.detail.value });
  },

  toggleTag(event) {
    const tag = event.currentTarget.dataset.tag;
    const map = { ...this.data.selectedTagsMap };
    map[tag] = !map[tag];
    this.setData({
      selectedTagsMap: map,
      selectedTags: Object.keys(map).filter((key) => map[key])
    });
  },

  addNote() {
    const text = this.data.noteDraft.trim();
    if (!text) return;
    this.setData({
      wordNotes: [...this.data.wordNotes, { text }],
      noteDraft: ''
    });
  },

  async translate() {
    const text = this.data.sourceText.trim();
    if (!text) {
      wx.showToast({ title: '先输入一句话', icon: 'none' });
      return;
    }
    this.setData({ translating: true, translationMessage: '' });
    try {
      const targetLanguage = this.data.targetOptions[this.data.targetIndex].value;
      const result = await cloud.translateSentence({ text, sourceLanguage: 'auto', targetLanguage });
      if (result.ok) {
        const targetIndex = this.data.targetOptions.findIndex((item) => item.value === result.targetLanguage);
        this.setData({
          translatedText: result.translatedText,
          sourceLanguage: result.sourceLanguage || 'auto',
          targetIndex: targetIndex >= 0 ? targetIndex : this.data.targetIndex
        });
      } else {
        this.setData({ translationMessage: result.message || '自动翻译暂不可用，可手动填写释义' });
      }
    } catch (error) {
      this.setData({ translationMessage: error.message || '自动翻译暂不可用，可手动填写释义' });
    } finally {
      this.setData({ translating: false });
    }
  },

  play() {
    const targetLanguage = this.data.targetOptions[this.data.targetIndex].value || (/[\u4e00-\u9fa5]/.test(this.data.sourceText) ? 'en' : 'zh');
    playPronunciation({
      sourceText: this.data.sourceText,
      translatedText: this.data.translatedText,
      sourceLanguage: this.data.sourceLanguage,
      targetLanguage
    });
  },

  async saveCard() {
    const sourceText = this.data.sourceText.trim();
    const translatedText = this.data.translatedText.trim();
    if (!sourceText || !translatedText) {
      wx.showToast({ title: '原句和释义都要填写', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    try {
      const targetLanguage = this.data.targetOptions[this.data.targetIndex].value || (/[\u4e00-\u9fa5]/.test(sourceText) ? 'en' : 'zh');
      const pronunciationText = targetLanguage === 'en' ? translatedText : sourceText;
      const result = await cloud.createCard({
        sourceText,
        translatedText,
        sourceLanguage: this.data.sourceLanguage,
        targetLanguage,
        pronunciationText,
        tags: this.data.selectedTags,
        wordNotes: this.data.wordNotes
      });
      if (!result.ok) throw new Error(result.message || '保存失败');
      wx.showToast({ title: '已保存', icon: 'success' });
      wx.redirectTo({ url: `/pages/detail/detail?id=${result.cardId}` });
    } catch (error) {
      wx.showToast({ title: error.message || '保存失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  }
});
