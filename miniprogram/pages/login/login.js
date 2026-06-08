const auth = require('../../utils/auth');

Page({
  data: {
    loading: false,
    error: ''
  },

  async handleLogin() {
    this.setData({ loading: true, error: '' });
    try {
      await auth.login();
      wx.reLaunch({ url: '/pages/home/home' });
    } catch (error) {
      this.setData({ error: error.message || '登录失败，请稍后重试' });
    } finally {
      this.setData({ loading: false });
    }
  }
});

