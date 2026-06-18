const auth = require('../../utils/auth');
const cloud = require('../../services/cloud');
const { deriveReviewState, reviewStateContent } = require('../../utils/review-state');

Page({
  data: {
    loading: false,
    reviewCount: 0,
    reviewedTodayCount: 0,
    totalCardCount: 0,
    reviewState: 'empty',
    reviewContent: reviewStateContent('empty', 0),
    recentCards: [],
    usage: {}
  },

  onShow() {
    if (!auth.requireLogin()) return;
    this.loadSummary();
  },

  async loadSummary() {
    this.setData({ loading: true });
    try {
      const result = await cloud.getHomeSummary();
      if (!result.ok) throw new Error(result.message || '加载失败');
      const reviewCount = Number(result.reviewCount) || 0;
      const reviewedTodayCount = Number(result.reviewedTodayCount) || 0;
      const recentCards = result.recentCards || [];
      const totalCardCount = result.totalCardCount == null
        ? Math.max(reviewCount, recentCards.length)
        : Number(result.totalCardCount) || 0;
      const reviewState = deriveReviewState(totalCardCount, reviewCount, reviewedTodayCount);
      this.setData({
        reviewCount,
        reviewedTodayCount,
        totalCardCount,
        reviewState,
        reviewContent: reviewStateContent(reviewState, reviewCount),
        recentCards,
        usage: result.usage || {}
      });
      wx.setStorageSync('reviewCards', result.reviewCards || []);
      wx.setStorageSync('reviewState', reviewState);
      wx.setStorageSync('reviewTotalCount', reviewCount);
    } catch (error) {
      wx.showToast({ title: error.message || '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  goCapture() {
    wx.navigateTo({ url: '/pages/capture/capture' });
  },

  goLibrary() {
    wx.navigateTo({ url: '/pages/library/library' });
  },

  goReview() {
    if (this.data.reviewState === 'empty') {
      this.goCapture();
      return;
    }
    if (this.data.reviewState !== 'pending') {
      this.goLibrary();
      return;
    }
    wx.navigateTo({ url: '/pages/review/review' });
  },

  goDetail(event) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${event.currentTarget.dataset.id}` });
  }
});
