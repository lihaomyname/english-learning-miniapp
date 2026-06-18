let activeAudio = null;

function hasChinese(text) {
  return /[\u4e00-\u9fa5]/.test(text || '');
}

function looksEnglish(text) {
  return /[A-Za-z]/.test(text || '') && !hasChinese(text);
}

function getPronunciationText(cardOrText) {
  if (!cardOrText) return '';
  if (typeof cardOrText === 'string') return cardOrText;
  const candidates = [
    cardOrText.pronunciationText,
    cardOrText.targetLanguage === 'en' ? cardOrText.translatedText : '',
    cardOrText.sourceLanguage === 'en' ? cardOrText.sourceText : '',
    cardOrText.translatedText,
    cardOrText.sourceText
  ].filter(Boolean);
  return candidates.find(looksEnglish) || candidates[0] || '';
}

function normalizeTtsText(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .trim()
    .slice(0, 300);
}

function stopActiveAudio() {
  if (!activeAudio) return;
  activeAudio.stop();
  activeAudio.destroy();
  activeAudio = null;
}

function ensureAudioOption() {
  return new Promise((resolve) => {
    if (!wx.setInnerAudioOption) {
      resolve();
      return;
    }
    wx.setInnerAudioOption({
      obeyMuteSwitch: false,
      speakerOn: true,
      mixWithOther: true,
      success: resolve,
      fail: (error) => {
        console.warn('setInnerAudioOption failed', error);
        resolve();
      }
    });
  });
}

async function playAudioUrl(audioUrl) {
  if (!audioUrl) {
    wx.showToast({
      title: '暂无可播放音频',
      icon: 'none'
    });
    return;
  }
  await ensureAudioOption();
  stopActiveAudio();
  activeAudio = wx.createInnerAudioContext();
  activeAudio.obeyMuteSwitch = false;
  activeAudio.volume = 1;
  activeAudio.autoplay = false;
  activeAudio.src = audioUrl;
  const audio = activeAudio;
  let played = false;
  const play = () => {
    if (played || audio !== activeAudio) return;
    played = true;
    audio.play();
  };
  audio.onCanplay(play);
  setTimeout(play, 500);
  activeAudio.onEnded(stopActiveAudio);
  activeAudio.onStop(stopActiveAudio);
  activeAudio.onError((error) => {
    console.warn('Audio playback failed', { audioUrl, error });
    stopActiveAudio();
    wx.showToast({
      title: '发音播放失败',
      icon: 'none'
    });
  });
}

function detectSpeechLanguage(text) {
  return hasChinese(text) ? 'cn' : 'en';
}

function speakWithCloudTts(rawText) {
  const text = normalizeTtsText(rawText);
  if (!text) {
    wx.showToast({
      title: '暂无可朗读文本',
      icon: 'none'
    });
    return;
  }

  wx.showLoading({ title: '生成发音...' });
  wx.cloud.callFunction({
    name: 'synthesizeSpeech',
    data: {
      text,
      language: detectSpeechLanguage(text)
    }
  }).then((res) => {
    const result = res && res.result ? res.result : {};
    if (!result.ok) {
      throw new Error(result.message || '发音生成失败');
    }
    playAudioUrl(result.audioUrl || result.tempFileURL);
  }).catch((error) => {
    console.warn('Cloud TTS failed', { text, error });
    wx.showToast({
      title: error.message || '朗读服务暂不可用',
      icon: 'none'
    });
  }).finally(() => {
    wx.hideLoading();
  });
}

function playPronunciation(cardOrText) {
  const audioUrl = cardOrText && cardOrText.pronunciationAudioUrl;
  if (!audioUrl) {
    const text = getPronunciationText(cardOrText).trim();
    if (!text) {
      wx.showToast({
        title: '暂无可朗读文本',
        icon: 'none'
      });
      return;
    }
    speakWithCloudTts(text);
    return;
  }

  playAudioUrl(audioUrl);
}

module.exports = {
  playPronunciation
};
