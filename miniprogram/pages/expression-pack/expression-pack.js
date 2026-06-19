const auth = require('../../utils/auth');
const cloud = require('../../services/cloud');
const { getPackById } = require('../../data/expression-packs');
const { loadLibraryCardMap } = require('../../utils/expression-library');

Page({
  data: {
    pack: null,
    categories: ['全部'],
    activeCategory: '全部',
    visibleItems: [],
    addedCardMap: {},
    addedCount: 0,
    reviewCount: 0
  },

  onLoad(options) {
    if (!auth.requireLogin()) return;
    const pack = getPackById(options.id);
    if (!pack) {
      wx.showToast({ title: '词包不存在', icon: 'none' });
      wx.navigateBack();
      return;
    }
    const categories = ['全部', ...Array.from(new Set(pack.items.map((item) => item.category)))];
    this.setData({ pack, categories, visibleItems: pack.items });
  },

  onShow() {
    if (!this.data.pack) return;
    this.loadState();
  },

  async loadState() {
    try {
      const [addedCardMap, summaryResult] = await Promise.all([
        loadLibraryCardMap(),
        cloud.getHomeSummary()
      ]);
      this.setData({
        addedCardMap,
        addedCount: this.data.pack.items.filter((item) => addedCardMap[item.id]).length,
        reviewCount: summaryResult.ok ? Number(summaryResult.reviewCount) || 0 : 0
      });
      this.applyCategory();
    } catch (error) {
      wx.showToast({ title: error.message || '加载失败', icon: 'none' });
    }
  },

  selectCategory(event) {
    this.setData({ activeCategory: event.currentTarget.dataset.category });
    this.applyCategory();
  },

  applyCategory() {
    const category = this.data.activeCategory;
    const visibleItems = this.data.pack.items
      .filter((item) => category === '全部' || item.category === category)
      .map((item) => ({ ...item, addedCardId: this.data.addedCardMap[item.id] || '' }));
    this.setData({ visibleItems });
  },

  selectItem(event) {
    const { itemId, cardId } = event.currentTarget.dataset;
    if (cardId) {
      wx.navigateTo({ url: `/pages/detail/detail?id=${cardId}` });
      return;
    }
    wx.navigateTo({ url: `/pages/expression-confirm/expression-confirm?packId=${this.data.pack.id}&itemId=${itemId}` });
  }
});
