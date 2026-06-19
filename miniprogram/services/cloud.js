const { LOCAL_FALLBACK_ENABLED } = require('../config/env');
const { dateKey, dateKeyAfterDays, isDue, nextSchedule } = require('../utils/review-schedule');

function nowIso() {
  return new Date().toISOString();
}

function uuid(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function getLocalCards() {
  return wx.getStorageSync('localSentenceCards') || [];
}

function setLocalCards(cards) {
  wx.setStorageSync('localSentenceCards', cards);
}

function isRecoverableCloudError(error) {
  const message = `${error && error.errMsg ? error.errMsg : ''} ${error && error.message ? error.message : ''}`;
  return /FUNCTION_NOT_FOUND|FunctionName parameter could not be found|-501000|cloud\.callFunction:fail/.test(message);
}

function localLogin(profile = {}) {
  const existing = wx.getStorageSync('localUser');
  if (existing && existing.userId) {
    const updated = {
      ...existing,
      nickName: profile.nickName || existing.nickName || '口袋学习者',
      avatarUrl: profile.avatarUrl || existing.avatarUrl || '',
      avatarFileID: profile.avatarFileID || existing.avatarFileID || '',
      lastLoginAt: nowIso()
    };
    wx.setStorageSync('localUser', updated);
    return Promise.resolve({ ok: true, user: updated });
  }
  const user = {
    userId: uuid('local_user'),
    openid: 'local-openid',
    nickName: profile.nickName || '口袋学习者',
    avatarUrl: profile.avatarUrl || '',
    avatarFileID: profile.avatarFileID || '',
    lastLoginAt: nowIso()
  };
  wx.setStorageSync('localUser', user);
  return Promise.resolve({ ok: true, user });
}

function localGetHomeSummary() {
  const cards = getLocalCards().filter((card) => !card.deletedAt);
  const today = dateKey();
  const pendingCards = cards.filter((card) => isDue(card, today));
  return Promise.resolve({
    ok: true,
    recentCards: cards.slice(0, 5),
    totalCardCount: cards.length,
    reviewCount: pendingCards.length,
    reviewedTodayCount: cards.filter((card) => card.lastReviewedDay === today).length,
    reviewCards: pendingCards.slice(0, 20),
    usage: {
      globalMonthlyCharsUsed: 0,
      warning: false,
      hardStopped: false,
      translationEnabled: false,
      maintenanceMode: false
    }
  });
}

function localTranslateSentence() {
  return Promise.resolve({
    ok: false,
    code: 'LOCAL_TRANSLATION_UNAVAILABLE',
    message: '本地调试模式下自动翻译不可用，可手动填写释义',
    manualEntryAllowed: true
  });
}

function localCreateCard(payload) {
  const now = nowIso();
  const card = {
    _id: uuid('card'),
    sourceText: payload.sourceText,
    sourceLanguage: payload.sourceLanguage || 'auto',
    targetLanguage: payload.targetLanguage || 'zh',
    translatedText: payload.translatedText,
    pronunciationText: payload.pronunciationText || payload.sourceText,
    pronunciationAudioUrl: payload.pronunciationAudioUrl || '',
    tags: payload.tags || [],
    wordNotes: payload.wordNotes || [],
    sourceLibraryPackId: payload.sourceLibraryPackId || '',
    sourceLibraryItemId: payload.sourceLibraryItemId || '',
    masteryStatus: 'new',
    reviewCount: 0,
    rememberedCount: 0,
    notRememberedCount: 0,
    reviewStage: 0,
    nextReviewDate: dateKeyAfterDays(1),
    lastReviewedDay: '',
    lastReviewedAt: null,
    createdAt: now,
    updatedAt: now
  };
  setLocalCards([card, ...getLocalCards()]);
  return Promise.resolve({ ok: true, cardId: card._id });
}

function localListCards(payload = {}) {
  const page = Math.max(Number(payload.page || 1), 1);
  const pageSize = Math.min(Math.max(Number(payload.pageSize || 20), 1), 50);
  const keyword = String(payload.keyword || '').toLowerCase();
  const tag = String(payload.tag || '');
  const cardId = String(payload.cardId || '');
  let cards = getLocalCards().filter((card) => !card.deletedAt);
  if (cardId) cards = cards.filter((card) => card._id === cardId);
  if (tag) cards = cards.filter((card) => (card.tags || []).includes(tag));
  if (keyword) {
    cards = cards.filter((card) => `${card.sourceText || ''}\n${card.translatedText || ''}`.toLowerCase().includes(keyword));
  }
  const tagSet = new Set();
  getLocalCards().filter((card) => !card.deletedAt).forEach((card) => (card.tags || []).forEach((item) => tagSet.add(item)));
  const start = (page - 1) * pageSize;
  return Promise.resolve({
    ok: true,
    cards: cards.slice(start, start + pageSize),
    tags: Array.from(tagSet),
    page,
    pageSize
  });
}

function localUpdateCard(payload = {}) {
  const cards = getLocalCards();
  const next = cards.map((card) => {
    if (card._id !== payload.cardId) return card;
    return {
      ...card,
      ...payload,
      _id: card._id,
      updatedAt: nowIso()
    };
  });
  setLocalCards(next);
  return Promise.resolve({ ok: true });
}

function localReviewCard(payload = {}) {
  const cards = getLocalCards();
  const result = payload.result === 'remembered' ? 'remembered' : 'notRemembered';
  let scheduleUpdated = true;
  const next = cards.map((card) => {
    if (card._id !== payload.cardId) return card;
    if (!isDue(card)) {
      scheduleUpdated = false;
      return card;
    }
    const schedule = nextSchedule(card.reviewStage, result === 'remembered');
    return {
      ...card,
      ...schedule,
      masteryStatus: result,
      reviewCount: (card.reviewCount || 0) + 1,
      rememberedCount: (card.rememberedCount || 0) + (result === 'remembered' ? 1 : 0),
      notRememberedCount: (card.notRememberedCount || 0) + (result === 'notRemembered' ? 1 : 0),
      lastReviewedAt: nowIso(),
      updatedAt: nowIso()
    };
  });
  setLocalCards(next);
  return Promise.resolve({ ok: true, scheduleUpdated });
}

function localDeleteCard(payload = {}) {
  const cards = getLocalCards();
  setLocalCards(cards.map((card) => {
    if (card._id !== payload.cardId) return card;
    return {
      ...card,
      deletedAt: nowIso(),
      deletedByUser: true
    };
  }));
  return Promise.resolve({ ok: true });
}

function localRestoreCard(payload = {}) {
  const cards = getLocalCards();
  setLocalCards(cards.map((card) => {
    if (card._id !== payload.cardId) return card;
    const next = { ...card };
    delete next.deletedAt;
    delete next.deletedByUser;
    return next;
  }));
  return Promise.resolve({ ok: true });
}

function localEvaluatePronunciation() {
  return Promise.resolve({
    ok: false,
    code: 'LOCAL_EVALUATION_UNAVAILABLE',
    message: '本地调试模式下口语测评需要部署云函数后使用'
  });
}

const localHandlers = {
  login: localLogin,
  getHomeSummary: localGetHomeSummary,
  translateSentence: localTranslateSentence,
  createCard: localCreateCard,
  listCards: localListCards,
  updateCard: localUpdateCard,
  reviewCard: localReviewCard,
  deleteCard: localDeleteCard,
  restoreCard: localRestoreCard,
  evaluatePronunciation: localEvaluatePronunciation
};

function callFunction(name, data = {}) {
  const cloudCall = wx.cloud.callFunction({ name, data });
  const request = LOCAL_FALLBACK_ENABLED
    ? Promise.race([
      cloudCall,
      new Promise((_, reject) => {
        setTimeout(() => reject(new Error('cloud.callFunction:fail timeout')), 8000);
      })
    ])
    : cloudCall;

  return request
    .then((res) => res.result || {})
    .catch((error) => {
      if (LOCAL_FALLBACK_ENABLED && localHandlers[name] && isRecoverableCloudError(error)) {
        return localHandlers[name](data);
      }
      throw error;
    });
}

module.exports = {
  login: (payload) => callFunction('login', payload),
  getHomeSummary: () => callFunction('getHomeSummary'),
  translateSentence: (payload) => callFunction('translateSentence', payload),
  createCard: (payload) => callFunction('createCard', payload),
  listCards: (payload) => callFunction('listCards', payload),
  updateCard: (payload) => callFunction('updateCard', payload),
  reviewCard: (payload) => callFunction('reviewCard', payload),
  deleteCard: (payload) => callFunction('deleteCard', payload),
  restoreCard: (payload) => callFunction('restoreCard', payload),
  evaluatePronunciation: (payload) => callFunction('evaluatePronunciation', payload)
};
