const auth = require('../../utils/auth');
const cloud = require('../../services/cloud');
const { playPronunciation } = require('../../utils/pronunciation');
const { getItem, getPackById } = require('../../data/expression-packs');
const { loadLibraryCardMap } = require('../../utils/expression-library');

Page({
  data: {
    pack: null,
    item: null,
    translatedText: '',
    tagOptions: ['日常', '沟通', '工作', '会议', '旅行'],
    selectedTags: [],
    selectedTagsMap: {},
    translating: false,
    translationMessage: '',
    saving: false
  },

  onLoad(options) {
    if (!auth.requireLogin()) return;
    const pack = getPackById(options.packId);
    const item = getItem(options.packId, options.itemId);
    if (!pack || !item) {
      wx.showToast({ title: '表达不存在', icon: 'none' });
      wx.navigateBack();
      return;
    }
    const tagOptions = Array.from(new Set([...this.data.tagOptions, ...item.tags]));
    const selectedTagsMap = {};
    item.tags.forEach((tag) => { selectedTagsMap[tag] = true; });
    this.setData({ pack, item, tagOptions, selectedTags: item.tags, selectedTagsMap });
    this.translate();
  },

  onTranslatedInput(event) {
    this.setData({ translatedText: event.detail.value });
  },

  toggleTag(event) {
    const tag = event.currentTarget.dataset.tag;
    const selectedTagsMap = { ...this.data.selectedTagsMap, [tag]: !this.data.selectedTagsMap[tag] };
    this.setData({
      selectedTagsMap,
      selectedTags: Object.keys(selectedTagsMap).filter((key) => selectedTagsMap[key])
    });
  },

  async translate() {
    if (!this.data.item || this.data.translating) return;
    this.setData({ translating: true, translationMessage: '' });
    try {
      const result = await cloud.translateSentence({
        text: this.data.item.text,
        sourceLanguage: 'zh',
        targetLanguage: 'en'
      });
      if (result.ok) {
        this.setData({ translatedText: result.translatedText });
      } else {
        this.setData({ translationMessage: result.message || '自动翻译暂不可用，请手动填写英文' });
      }
    } catch (error) {
      this.setData({ translationMessage: error.message || '自动翻译暂不可用，请手动填写英文' });
    } finally {
      this.setData({ translating: false });
    }
  },

  play() {
    const translatedText = this.data.translatedText.trim();
    if (!translatedText) {
      wx.showToast({ title: '请先填写英文翻译', icon: 'none' });
      return;
    }
    playPronunciation({
      sourceText: this.data.item.text,
      translatedText,
      sourceLanguage: 'zh',
      targetLanguage: 'en'
    });
  },

  navigateBack() {
    wx.navigateBack();
  },

  async saveCard() {
    const translatedText = this.data.translatedText.trim();
    if (!translatedText) {
      wx.showToast({ title: '请填写英文翻译', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    try {
      const addedCardMap = await loadLibraryCardMap();
      const duplicateCardId = addedCardMap[this.data.item.id];
      if (duplicateCardId) {
        wx.redirectTo({ url: `/pages/detail/detail?id=${duplicateCardId}` });
        return;
      }
      const result = await cloud.createCard({
        sourceText: this.data.item.text,
        translatedText,
        sourceLanguage: 'zh',
        targetLanguage: 'en',
        pronunciationText: translatedText,
        tags: this.data.selectedTags,
        wordNotes: [],
        sourceLibraryPackId: this.data.pack.id,
        sourceLibraryItemId: this.data.item.id
      });
      if (!result.ok) throw new Error(result.message || '保存失败');
      wx.showToast({ title: '已加入卡片', icon: 'success' });
      wx.redirectTo({ url: `/pages/detail/detail?id=${result.cardId}` });
    } catch (error) {
      wx.showToast({ title: error.message || '保存失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  }
});
