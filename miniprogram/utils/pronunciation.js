function playPronunciation(cardOrText) {
  const audioUrl = cardOrText && cardOrText.pronunciationAudioUrl;
  if (!audioUrl) {
    wx.showToast({
      title: '暂未配置发音源',
      icon: 'none'
    });
    return;
  }

  const audio = wx.createInnerAudioContext();
  audio.src = audioUrl;
  audio.play();
  audio.onError(() => {
    wx.showToast({
      title: '发音播放失败',
      icon: 'none'
    });
  });
}

module.exports = {
  playPronunciation
};

