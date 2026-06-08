const auth = require('../../utils/auth');
const cloud = require('../../services/cloud');
const { playPronunciation } = require('../../utils/pronunciation');

Page({
  data: {
    cardId: '',
    card: null,
    editTranslatedText: '',
    saving: false
  },

  onLoad(options) {
    if (!auth.requireLogin()) return;
    this.setData({ cardId: options.id || '' });
    this.loadCard();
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

