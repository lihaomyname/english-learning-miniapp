const auth = require('../../utils/auth');
const cloud = require('../../services/cloud');

Page({
  data: {
    keyword: '',
    activeTag: '',
    tags: [],
    cards: []
  },

  onShow() {
    if (!auth.requireLogin()) return;
    this.loadCards();
  },

  onKeywordInput(event) {
    this.setData({ keyword: event.detail.value });
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.loadCards(), 300);
  },

  selectTag(event) {
    this.setData({ activeTag: event.currentTarget.dataset.tag || '' });
    this.loadCards();
  },

  async loadCards() {
    const result = await cloud.listCards({
      keyword: this.data.keyword,
      tag: this.data.activeTag
    });
    if (!result.ok) {
      wx.showToast({ title: result.message || '加载失败', icon: 'none' });
      return;
    }
    this.setData({
      cards: result.cards || [],
      tags: result.tags || []
    });
  },

  goDetail(event) {
    wx.navigateTo({ url: `/pages/detail/detail?id=${event.currentTarget.dataset.id}` });
  }
});

