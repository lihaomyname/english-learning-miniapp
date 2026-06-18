const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();

function normalizeProfile(event = {}) {
  const nickName = String(event.nickName || '').trim().slice(0, 32);
  const avatarUrl = String(event.avatarUrl || '').trim().slice(0, 500);
  const avatarFileID = String(event.avatarFileID || '').trim().slice(0, 500);
  return {
    nickName,
    avatarUrl,
    avatarFileID
  };
}

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) {
    return { ok: false, code: 'UNAUTHENTICATED', message: '请先登录' };
  }

  const now = db.serverDate();
  const profile = normalizeProfile(event);
  const existing = await db.collection('users').where({ openid: OPENID }).limit(1).get();
  if (existing.data.length) {
    const user = existing.data[0];
    const nickName = profile.nickName || user.nickName || '口袋学习者';
    const avatarUrl = profile.avatarUrl || user.avatarUrl || '';
    const avatarFileID = profile.avatarFileID || user.avatarFileID || '';
    await db.collection('users').doc(user._id).update({
      data: {
        nickName,
        avatarUrl,
        avatarFileID,
        lastLoginAt: now
      }
    });
    return {
      ok: true,
      user: {
        userId: user._id,
        openid: OPENID,
        nickName,
        avatarUrl,
        avatarFileID
      }
    };
  }

  const created = await db.collection('users').add({
    data: {
      openid: OPENID,
      nickName: profile.nickName || '口袋学习者',
      avatarUrl: profile.avatarUrl,
      avatarFileID: profile.avatarFileID,
      createdAt: now,
      lastLoginAt: now
    }
  });

  return {
    ok: true,
    user: {
      userId: created._id,
      openid: OPENID,
      nickName: profile.nickName || '口袋学习者',
      avatarUrl: profile.avatarUrl,
      avatarFileID: profile.avatarFileID
    }
  };
};
