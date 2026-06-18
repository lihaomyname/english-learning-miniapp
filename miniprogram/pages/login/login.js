const auth = require('../../utils/auth');

Page({
  data: {
    loading: false,
    error: ''
  },

  async getWxProfile() {
    if (!wx.getUserProfile) return {};
    try {
      const result = await wx.getUserProfile({
        desc: '用于后台记录学习用户昵称'
      });
      const userInfo = result.userInfo || {};
      return {
        nickName: userInfo.nickName || '',
        avatarUrl: userInfo.avatarUrl || ''
      };
    } catch (error) {
      return {};
    }
  },

  async handleLogin() {
    this.setData({ loading: true, error: '' });
    try {
      const profile = await this.getWxProfile();
      await auth.login(profile);
      wx.reLaunch({ url: '/pages/home/home' });
    } catch (error) {
      this.setData({ error: error.message || '登录失败，请稍后重试' });
    } finally {
      this.setData({ loading: false });
    }
  }
});
