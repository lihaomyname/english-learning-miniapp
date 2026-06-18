const auth = require('../../utils/auth');
const cloud = require('../../services/cloud');
const { playPronunciation } = require('../../utils/pronunciation');

Page({
  data: {
    cards: [],
    currentIndex: 0,
    currentCard: null,
    answerVisible: false,
    saving: false,
    reviewState: 'idle',
    remainingCount: 0,
    sessionFinished: false
  },

  onLoad() {
    if (!auth.requireLogin()) return;
    const cards = wx.getStorageSync('reviewCards') || [];
    const reviewState = wx.getStorageSync('reviewState') || 'idle';
    const reviewTotalCount = Number(wx.getStorageSync('reviewTotalCount')) || cards.length;
    this.setData({
      cards,
      currentCard: cards[0] || null,
      reviewState,
      remainingCount: Math.max(0, reviewTotalCount - cards.length)
    });
  },

  showAnswer() {
    this.setData({ answerVisible: true });
  },

  play() {
    playPronunciation(this.data.currentCard);
  },

  markRemembered() {
    this.mark('remembered');
  },

  markNotRemembered() {
    this.mark('notRemembered');
  },

  async mark(result) {
    const card = this.data.currentCard;
    if (!card) return;
    this.setData({ saving: true });
    try {
      const response = await cloud.reviewCard({ cardId: card._id, result });
      if (!response.ok) throw new Error(response.message || '保存复习结果失败');
      const nextIndex = this.data.currentIndex + 1;
      this.setData({
        currentIndex: nextIndex,
        currentCard: this.data.cards[nextIndex] || null,
        answerVisible: false
      });
      if (!this.data.cards[nextIndex]) {
        this.setData({ sessionFinished: true });
        wx.showToast({
          title: this.data.remainingCount > 0 ? '本轮复习完成' : '今日复习完成',
          icon: 'success'
        });
      }
    } catch (error) {
      wx.showToast({ title: error.message || '保存失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },

  goCapture() {
    wx.redirectTo({ url: '/pages/capture/capture' });
  },

  goHome() {
    wx.redirectTo({ url: '/pages/home/home' });
  }
});
