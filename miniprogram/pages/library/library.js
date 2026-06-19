const auth = require('../../utils/auth');
const cloud = require('../../services/cloud');

const REVEAL_X = -82;
const DELETE_X = -220;
const MAX_DRAG_X = -280;

Page({
  data: {
    keyword: '',
    activeTag: '',
    tags: [],
    cards: [],
    swipeStates: {},
    undoVisible: false,
    lastDeletedCardId: '',
    reviewCount: 0
  },

  onShow() {
    if (!auth.requireLogin()) return;
    this.loadCards();
    this.loadReviewCount();
  },

  async loadReviewCount() {
    try {
      const result = await cloud.getHomeSummary();
      if (result.ok) this.setData({ reviewCount: Number(result.reviewCount) || 0 });
    } catch (error) {
      // Card management remains usable if the summary is temporarily unavailable.
    }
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
      cards: (result.cards || []).map((card) => ({
        ...card,
        swipeX: this.data.swipeStates[card._id] || 0,
        deleteArmed: false,
        deleteRevealed: Boolean(this.data.swipeStates[card._id])
      })),
      tags: result.tags || []
    });
  },

  goDetail(event) {
    if (this.data.swipeStates[event.currentTarget.dataset.id]) return;
    wx.navigateTo({ url: `/pages/detail/detail?id=${event.currentTarget.dataset.id}` });
  },

  onSwipeStart(event) {
    const cardId = event.currentTarget.dataset.id;
    const touch = event.touches && event.touches[0];
    if (!touch) return;
    const card = this.data.cards.find((item) => item._id === cardId);
    const shouldCloseOthers = this.data.cards.some((item) => item._id !== cardId && item.swipeX);
    if (shouldCloseOthers) {
      this.setData({
        swipeStates: this.data.swipeStates[cardId] ? { [cardId]: this.data.swipeStates[cardId] } : {},
        cards: this.data.cards.map((item) => (
          item._id === cardId ? item : { ...item, swipeX: 0, deleteArmed: false, deleteRevealed: false }
        ))
      });
    }
    this.currentSwipe = {
      cardId,
      startX: touch.clientX,
      startY: touch.clientY,
      baseX: card ? card.swipeX || 0 : 0,
      x: card ? card.swipeX || 0 : 0
    };
  },

  onSwipeMove(event) {
    if (!this.currentSwipe) return;
    const cardId = event.currentTarget.dataset.id;
    if (this.currentSwipe.cardId !== cardId) return;
    const touch = event.touches && event.touches[0];
    if (!touch) return;

    const deltaX = touch.clientX - this.currentSwipe.startX;
    const deltaY = touch.clientY - this.currentSwipe.startY;
    if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 12) return;

    const x = Math.max(MAX_DRAG_X, Math.min(0, this.currentSwipe.baseX + deltaX));
    this.currentSwipe.x = x;
    const deleteArmed = x <= DELETE_X;
    const card = this.data.cards.find((item) => item._id === cardId);
    if (!card) return;
    this.setData({
      cards: this.data.cards.map((item) => (
        item._id === cardId ? { ...item, swipeX: x, deleteArmed, deleteRevealed: x < -4 } : item
      ))
    });
  },

  onSwipeEnd(event) {
    const cardId = event.currentTarget.dataset.id;
    const x = this.currentSwipe && this.currentSwipe.cardId === cardId ? this.currentSwipe.x : 0;
    this.currentSwipe = null;
    if (x <= DELETE_X) {
      this.deleteCard(cardId);
      return;
    }
    const nextX = x < -45 ? REVEAL_X : 0;
    const swipeStates = {};
    if (nextX) swipeStates[cardId] = nextX;
    this.setData({
      swipeStates,
      cards: this.data.cards.map((card) => ({
        ...card,
        swipeX: swipeStates[card._id] || 0,
        deleteArmed: false,
        deleteRevealed: Boolean(swipeStates[card._id])
      }))
    });
  },

  deleteFromButton(event) {
    const cardId = event.currentTarget.dataset.id;
    this.deleteCard(cardId);
  },

  async deleteCard(cardId) {
    if (this.deletingCardId === cardId) return;
    this.deletingCardId = cardId;
    try {
      const result = await cloud.deleteCard({ cardId });
      if (!result.ok) throw new Error(result.message || '删除失败');
      const swipeStates = { ...this.data.swipeStates };
      delete swipeStates[cardId];
      this.setData({
        swipeStates,
        cards: this.data.cards.filter((card) => card._id !== cardId),
        undoVisible: true,
        lastDeletedCardId: cardId
      });
      clearTimeout(this.undoTimer);
      this.undoTimer = setTimeout(() => {
        this.setData({ undoVisible: false, lastDeletedCardId: '' });
      }, 4000);
    } catch (error) {
      wx.showToast({ title: error.message || '删除失败', icon: 'none' });
    } finally {
      this.deletingCardId = '';
    }
  },

  async undoDelete() {
    const cardId = this.data.lastDeletedCardId;
    if (!cardId) return;
    clearTimeout(this.undoTimer);
    try {
      const result = await cloud.restoreCard({ cardId });
      if (!result.ok) throw new Error(result.message || '撤销失败');
      this.setData({ undoVisible: false, lastDeletedCardId: '', swipeStates: {} });
      this.loadCards();
    } catch (error) {
      wx.showToast({ title: error.message || '撤销失败', icon: 'none' });
    }
  },

  goHome() {
    wx.reLaunch({ url: '/pages/home/home' });
  }
});
