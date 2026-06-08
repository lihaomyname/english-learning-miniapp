function callFunction(name, data = {}) {
  return wx.cloud.callFunction({ name, data }).then((res) => res.result || {});
}

module.exports = {
  login: () => callFunction('login'),
  getHomeSummary: () => callFunction('getHomeSummary'),
  translateSentence: (payload) => callFunction('translateSentence', payload),
  createCard: (payload) => callFunction('createCard', payload),
  listCards: (payload) => callFunction('listCards', payload),
  updateCard: (payload) => callFunction('updateCard', payload),
  reviewCard: (payload) => callFunction('reviewCard', payload)
};

