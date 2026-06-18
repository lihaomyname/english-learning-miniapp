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
    sessionFinished: false,
    sessionHadEarlyReview: false,
    reviewRulesVisible: false,
    reviewIntervals: ['1天', '3天', '7天', '15天', '30天']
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
      remainingCount: Math.max(0, reviewTotalCount - cards.length),
      reviewRulesVisible: Boolean(cards.length && !wx.getStorageSync('reviewRulesSeenV1'))
    });
  },

  showReviewRules() {
    this.setData({ reviewRulesVisible: true });
  },

  hideReviewRules() {
    wx.setStorageSync('reviewRulesSeenV1', true);
    this.setData({ reviewRulesVisible: false });
  },

  keepReviewRulesOpen() {},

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
      const sessionHadEarlyReview = this.data.sessionHadEarlyReview || response.scheduleUpdated === false;
      this.setData({
        currentIndex: nextIndex,
        currentCard: this.data.cards[nextIndex] || null,
        answerVisible: false,
        sessionHadEarlyReview
      });
      if (!this.data.cards[nextIndex]) {
        this.setData({ sessionFinished: true });
        wx.showToast({
          title: sessionHadEarlyReview
            ? '复习完成'
            : (this.data.remainingCount > 0 ? '本轮复习完成' : '今日复习完成'),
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
