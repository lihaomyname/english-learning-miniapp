const auth = require('../../utils/auth');
const cloud = require('../../services/cloud');

Page({
  data: {
    loading: false,
    reviewCount: 0,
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
      this.setData({
        reviewCount: result.reviewCount || 0,
        recentCards: result.recentCards || [],
        usage: result.usage || {}
      });
      wx.setStorageSync('reviewCards', result.reviewCards || []);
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
    wx.navigateTo({ url: '/pages/review/review' });
  },

  goDetail(event) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${event.currentTarget.dataset.id}` });
  }
});

