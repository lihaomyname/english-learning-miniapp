const cloud = require('../services/cloud');

function getStoredUser() {
  return wx.getStorageSync('user') || null;
}

function setStoredUser(user) {
  wx.setStorageSync('user', user);
  getApp().globalData.user = user;
}

function requireLogin() {
  const user = getStoredUser();
  if (!user || !user.userId) {
    wx.redirectTo({ url: '/pages/login/login' });
    return false;
  }
  getApp().globalData.user = user;
  return true;
}

async function login(profile = {}) {
  const result = await cloud.login(profile);
  if (!result.ok) {
    throw new Error(result.message || '登录失败');
  }
  setStoredUser(result.user);
  return result.user;
}

module.exports = {
  getStoredUser,
  setStoredUser,
  requireLogin,
  login
};
