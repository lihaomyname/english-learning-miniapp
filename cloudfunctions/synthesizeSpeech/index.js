const cloud = require('wx-server-sdk');
const crypto = require('crypto');
const https = require('https');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();

function ok(data) {
  return { ok: true, ...data };
}

function fail(code, message, extra = {}) {
  return { ok: false, code, message, ...extra };
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function createReqId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeLanguage(language, text) {
  if (language === 'cn' || language === 'zh' || language === 'zh_CN') return 'cn';
  if (language === 'en' || language === 'en_US') return 'en';
  return /[\u4e00-\u9fa5]/.test(text || '') ? 'cn' : 'en';
}

function getConfig() {
  const appid = process.env.VOLCENGINE_TTS_APP_ID;
  const token = process.env.VOLCENGINE_TTS_TOKEN;
  const cluster = process.env.VOLCENGINE_TTS_CLUSTER || 'volcano_tts';
  const voiceType = process.env.VOLCENGINE_TTS_VOICE_TYPE || 'BV001_streaming';
  const endpoint = process.env.VOLCENGINE_TTS_ENDPOINT || 'openspeech.bytedance.com';
  const timeoutMs = Number(process.env.VOLCENGINE_TTS_TIMEOUT_MS || 10000);
  return { appid, token, cluster, voiceType, endpoint, timeoutMs };
}

async function getUser(openid) {
  const result = await db.collection('users').where({ openid }).limit(1).get();
  return result.data[0] || null;
}

async function getCachedSpeech(cacheKey) {
  const cached = await db.collection('speech_cache').where({ cacheKey }).limit(1).get().catch(() => null);
  if (!cached || !cached.data.length || !cached.data[0].fileID) return null;

  const fileID = cached.data[0].fileID;
  const urls = await cloud.getTempFileURL({ fileList: [fileID] }).catch(() => null);
  const audioUrl = urls && urls.fileList && urls.fileList[0] && urls.fileList[0].tempFileURL;
  if (!audioUrl) return null;

  return ok({
    audioUrl,
    fileID,
    cached: true
  });
}

async function saveCachedSpeech(cacheKey, data) {
  await db.collection('speech_cache').add({
    data: {
      cacheKey,
      ...data,
      createdAt: db.serverDate()
    }
  }).catch(() => null);
}

function postTts({ endpoint, token, timeoutMs, body }) {
  return new Promise((resolve, reject) => {
    const rawBody = JSON.stringify(body);
    const req = https.request(
      {
        host: endpoint,
        path: '/api/v1/tts',
        method: 'POST',
        headers: {
          Authorization: `Bearer;${token}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(rawBody)
        },
        timeout: timeoutMs
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          try {
            resolve(JSON.parse(raw));
          } catch (error) {
            reject(new Error(`Invalid JSON from TTS provider: ${raw.slice(0, 200)}`));
          }
        });
      }
    );

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error(`TTS provider request timed out after ${timeoutMs}ms`));
    });
    req.write(rawBody);
    req.end();
  });
}

async function callVolcengineTts({ text, language, openid }) {
  const config = getConfig();
  if (!config.appid || !config.token) {
    throw new Error('Volcengine TTS app id or token is not configured');
  }

  const body = {
    app: {
      appid: config.appid,
      token: config.token,
      cluster: config.cluster
    },
    user: {
      uid: openid || 'miniapp-user'
    },
    audio: {
      voice_type: config.voiceType,
      encoding: 'mp3',
      rate: 24000,
      speed_ratio: 1.0,
      volume_ratio: 1.0,
      pitch_ratio: 1.0,
      language
    },
    request: {
      reqid: createReqId(),
      text,
      text_type: 'plain',
      operation: 'query',
      pure_english_opt: language === 'en' ? '1' : '0'
    }
  };

  const response = await postTts({
    endpoint: config.endpoint,
    token: config.token,
    timeoutMs: config.timeoutMs,
    body
  });

  if (response.code !== 3000 || !response.data) {
    throw new Error(`${response.code || 'UNKNOWN'}: ${response.message || 'TTS provider returned no audio'}`);
  }

  return {
    audioBuffer: Buffer.from(response.data, 'base64'),
    providerResponse: response,
    voiceType: config.voiceType,
    cluster: config.cluster
  };
}

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return fail('UNAUTHENTICATED', '请先登录');

  const text = String(event.text || '').replace(/\s+/g, ' ').trim();
  if (!text) return fail('EMPTY_TEXT', '暂无可朗读文本');
  if (Buffer.byteLength(text, 'utf8') > 1024) {
    return fail('INPUT_TOO_LONG', '单次朗读最多 1024 字节，请缩短句子');
  }

  const user = await getUser(OPENID);
  if (!user) return fail('USER_NOT_FOUND', '请重新登录');

  const language = normalizeLanguage(event.language, text);
  const config = getConfig();
  const cacheKey = sha256(JSON.stringify({
    text,
    language,
    cluster: config.cluster,
    voiceType: config.voiceType
  }));
  const cached = await getCachedSpeech(cacheKey);
  if (cached) return cached;

  let speech;
  try {
    speech = await callVolcengineTts({ text, language, openid: OPENID });
  } catch (error) {
    return fail('PROVIDER_ERROR', `发音生成失败：${error.message}`);
  }

  const cloudPath = `tts/${OPENID}/${cacheKey}.mp3`;
  const upload = await cloud.uploadFile({
    cloudPath,
    fileContent: speech.audioBuffer
  });

  const urls = await cloud.getTempFileURL({ fileList: [upload.fileID] }).catch(() => null);
  const audioUrl = urls && urls.fileList && urls.fileList[0] && urls.fileList[0].tempFileURL;

  await saveCachedSpeech(cacheKey, {
    fileID: upload.fileID,
    cloudPath,
    text,
    language,
    provider: 'volcengine-tts',
    voiceType: speech.voiceType,
    cluster: speech.cluster,
    openid: OPENID,
    userId: user._id
  });

  return ok({
    audioUrl,
    fileID: upload.fileID,
    cached: false
  });
};
