const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();

exports.main = async () => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) {
    return { ok: false, code: 'UNAUTHENTICATED', message: '请先登录' };
  }

  const now = db.serverDate();
  const existing = await db.collection('users').where({ openid: OPENID }).limit(1).get();
  if (existing.data.length) {
    const user = existing.data[0];
    await db.collection('users').doc(user._id).update({ data: { lastLoginAt: now } });
    return {
      ok: true,
      user: {
        userId: user._id,
        openid: OPENID
      }
    };
  }

  const created = await db.collection('users').add({
    data: {
      openid: OPENID,
      createdAt: now,
      lastLoginAt: now
    }
  });

  return {
    ok: true,
    user: {
      userId: created._id,
      openid: OPENID
    }
  };
};

