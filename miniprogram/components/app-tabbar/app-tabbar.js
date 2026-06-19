const cloud = require('../../services/cloud');
const { deriveReviewState } = require('../../utils/review-state');

Component({
  properties: {
    active: {
      type: String,
      value: ''
    },
    reviewCount: {
      type: Number,
      value: 0
    }
  },

  data: {
    items: [
      { key: 'home', label: '首页', icon: '/assets/icons/home.svg', activeIcon: '/assets/icons/home-active.svg' },
      { key: 'expression-library', label: '表达库', icon: '/assets/icons/expression-library.svg', activeIcon: '/assets/icons/expression-library-active.svg' },
      { key: 'capture', label: '记录', icon: '/assets/icons/plus-white.svg', activeIcon: '/assets/icons/plus-white.svg', primary: true },
      { key: 'library', label: '卡片', icon: '/assets/icons/cards.svg', activeIcon: '/assets/icons/cards-active.svg' },
      { key: 'review', label: '复习', icon: '/assets/icons/review.svg', activeIcon: '/assets/icons/review-active.svg' }
    ]
  },

  methods: {
    async navigate(event) {
      const key = event.currentTarget.dataset.key;
      if (!key || key === this.properties.active) return;
      const topLevelRoutes = {
        home: '/pages/home/home',
        'expression-library': '/pages/expression-library/expression-library',
        library: '/pages/library/library'
      };
      if (topLevelRoutes[key]) {
        wx.reLaunch({ url: topLevelRoutes[key] });
        return;
      }
      if (key === 'capture') {
        wx.navigateTo({ url: '/pages/capture/capture' });
        return;
      }
      if (key === 'review') {
        wx.showLoading({ title: '准备复习' });
        try {
          const result = await cloud.getHomeSummary();
          if (!result.ok) throw new Error(result.message || '加载失败');
          const reviewCount = Number(result.reviewCount) || 0;
          const reviewedTodayCount = Number(result.reviewedTodayCount) || 0;
          const totalCardCount = Number(result.totalCardCount) || 0;
          wx.setStorageSync('reviewCards', result.reviewCards || []);
          wx.setStorageSync('reviewTotalCount', reviewCount);
          wx.setStorageSync('reviewState', deriveReviewState(totalCardCount, reviewCount, reviewedTodayCount));
          wx.navigateTo({ url: '/pages/review/review' });
        } catch (error) {
          wx.showToast({ title: error.message || '加载失败', icon: 'none' });
        } finally {
          wx.hideLoading();
        }
      }
    }
  }
});
