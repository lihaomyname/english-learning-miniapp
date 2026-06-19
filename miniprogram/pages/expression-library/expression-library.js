const auth = require('../../utils/auth');
const cloud = require('../../services/cloud');
const { getAllItems, packs } = require('../../data/expression-packs');
const {
  getDateSeed,
  getRecommendationBatch,
  loadLibraryCardMap,
  rotateForSeed
} = require('../../utils/expression-library');

const RECOMMENDATION_BATCH_SIZE = 4;

Page({
  data: {
    keyword: '',
    activeCategory: '推荐',
    categories: ['推荐', ...Array.from(new Set(packs.map((pack) => pack.category)))],
    filteredPacks: packs,
    recommendedItems: [],
    recommendationOffset: 0,
    recommendationPoolSize: 0,
    addedCardMap: {},
    reviewCount: 0
  },

  onShow() {
    if (!auth.requireLogin()) return;
    this.refreshState();
  },

  async refreshState() {
    try {
      const [addedCardMap, summaryResult] = await Promise.all([
        loadLibraryCardMap(),
        cloud.getHomeSummary()
      ]);
      this.setData({
        addedCardMap,
        reviewCount: summaryResult.ok ? Number(summaryResult.reviewCount) || 0 : 0
      });
      this.applyFilters();
    } catch (error) {
      wx.showToast({ title: error.message || '加载失败', icon: 'none' });
    }
  },

  onKeywordInput(event) {
    this.setData({ keyword: event.detail.value, recommendationOffset: 0 });
    this.applyFilters();
  },

  selectCategory(event) {
    this.setData({
      activeCategory: event.currentTarget.dataset.category,
      recommendationOffset: 0
    });
    this.applyFilters();
  },

  applyFilters() {
    const keyword = this.data.keyword.trim().toLowerCase();
    const activeCategory = this.data.activeCategory;
    const categoryMatches = (packCategory) => activeCategory === '推荐' || packCategory === activeCategory;
    const textMatches = (text) => !keyword || text.toLowerCase().includes(keyword);

    const filteredPacks = packs.filter((pack) => categoryMatches(pack.category) && textMatches(
      `${pack.title}\n${pack.description}\n${pack.items.map((item) => `${item.text} ${item.context}`).join('\n')}`
    ));
    const recommendationPool = rotateForSeed(getAllItems().filter((item) => (
      categoryMatches(item.packCategory)
      && textMatches(`${item.text}\n${item.context}\n${item.packTitle}`)
    )), getDateSeed());

    this.setRecommendations(filteredPacks, recommendationPool, this.data.recommendationOffset);
  },

  setRecommendations(filteredPacks, recommendationPool, offset) {
    const batch = getRecommendationBatch(recommendationPool, offset, RECOMMENDATION_BATCH_SIZE);
    const recommendedItems = batch.items
      .map((item) => ({ ...item, addedCardId: this.data.addedCardMap[item.id] || '' }));

    this.setData({
      filteredPacks,
      recommendedItems,
      recommendationOffset: batch.offset,
      recommendationPoolSize: recommendationPool.length
    });
  },

  changeRecommendations() {
    if (!this.data.recommendationPoolSize) return;
    const nextOffset = this.data.recommendationOffset + this.data.recommendedItems.length;
    this.setData({ recommendationOffset: nextOffset >= this.data.recommendationPoolSize ? 0 : nextOffset });
    this.applyFilters();
  },

  openPack(event) {
    wx.navigateTo({ url: `/pages/expression-pack/expression-pack?id=${event.currentTarget.dataset.id}` });
  },

  selectItem(event) {
    const { packId, itemId, cardId } = event.currentTarget.dataset;
    if (cardId) {
      wx.navigateTo({ url: `/pages/detail/detail?id=${cardId}` });
      return;
    }
    wx.navigateTo({ url: `/pages/expression-confirm/expression-confirm?packId=${packId}&itemId=${itemId}` });
  }
});
