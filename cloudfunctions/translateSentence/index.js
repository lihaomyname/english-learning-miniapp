const cloud = require('wx-server-sdk');
const crypto = require('crypto');
const https = require('https');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;

const DEFAULT_CONFIG = {
  translationEnabled: true,
  cardWriteEnabled: true,
  maintenanceMode: false,
  singleInputCharLimit: 300,
  userDailyRequestLimit: 30,
  userDailyCharLimit: 5000,
  userMonthlyRequestLimit: 500,
  userMonthlyCharLimit: 80000,
  globalMonthlyWarningLimit: 1200000,
  globalMonthlyHardLimit: 1500000
};

function ok(data) {
  return { ok: true, ...data };
}

function fail(code, message, extra = {}) {
  return { ok: false, code, message, ...extra };
}

function byteLengthAsProductChars(text) {
  return Array.from(text || '').length;
}

function pad(value) {
  return String(value).padStart(2, '0');
}

function periodKeys(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = pad(date.getUTCMonth() + 1);
  const day = pad(date.getUTCDate());
  return {
    day: `${year}-${month}-${day}`,
    month: `${year}-${month}`
  };
}

function detectTargetLanguage(text, targetLanguage) {
  if (targetLanguage) return targetLanguage;
  return /[\u4e00-\u9fa5]/.test(text) ? 'en' : 'zh';
}

function normalizeSourceLanguage(sourceLanguage) {
  return sourceLanguage && sourceLanguage !== 'auto' ? sourceLanguage : undefined;
}

function cacheKeyOf(text, sourceLanguage, targetLanguage) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify({ text, sourceLanguage: sourceLanguage || 'auto', targetLanguage }))
    .digest('hex');
}

async function getConfig() {
  const doc = await db.collection('app_config').doc('global').get().catch(() => null);
  return { ...DEFAULT_CONFIG, ...(doc && doc.data ? doc.data : {}) };
}

async function getUser(openid) {
  const result = await db.collection('users').where({ openid }).limit(1).get();
  return result.data[0] || null;
}

async function getCounter(scope, periodType, periodKey, userId) {
  const query = { scope, periodType, periodKey };
  if (userId) query.userId = userId;
  const result = await db.collection('usage_counters').where(query).limit(1).get();
  return result.data[0] || {
    ...query,
    requestCount: 0,
    charsUsed: 0
  };
}

function assertQuota(counter, requestLimit, charLimit, chars, code, message) {
  if (requestLimit >= 0 && counter.requestCount + 1 > requestLimit) {
    return fail(code, message, { quotaExceeded: true });
  }
  if (charLimit >= 0 && counter.charsUsed + chars > charLimit) {
    return fail(code, message, { quotaExceeded: true });
  }
  return null;
}

async function incrementCounter(scope, periodType, periodKey, chars, userId, openid) {
  const query = { scope, periodType, periodKey };
  if (userId) query.userId = userId;

  const existing = await db.collection('usage_counters').where(query).limit(1).get();
  if (existing.data.length) {
    await db.collection('usage_counters').doc(existing.data[0]._id).update({
      data: {
        requestCount: _.inc(1),
        charsUsed: _.inc(chars),
        updatedAt: db.serverDate()
      }
    });
    return;
  }

  await db.collection('usage_counters').add({
    data: {
      ...query,
      openid: openid || null,
      requestCount: 1,
      charsUsed: chars,
      updatedAt: db.serverDate()
    }
  });
}

function hmac(key, value, encoding) {
  return crypto.createHmac('sha256', key).update(value).digest(encoding);
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function formatAmzDate(date) {
  return date.toISOString().replace(/[:-]|\.\d{3}/g, '');
}

function postJson({ host, path, query, headers, body }) {
  return new Promise((resolve, reject) => {
    const timeoutMs = Number(process.env.VOLCENGINE_TRANSLATE_TIMEOUT_MS || 8000);
    const req = https.request(
      {
        host,
        path: `${path}?${query}`,
        method: 'POST',
        headers,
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
            reject(new Error(`Invalid JSON from translation provider: ${raw}`));
          }
        });
      }
    );

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error(`Translation provider request timed out after ${timeoutMs}ms`));
    });
    req.write(body);
    req.end();
  });
}

async function callVolcengineTranslate({ text, sourceLanguage, targetLanguage }) {
  const accessKey = process.env.VOLCENGINE_ACCESS_KEY_ID || process.env.VOLCENGINE_AK;
  const secretKey = process.env.VOLCENGINE_SECRET_ACCESS_KEY || process.env.VOLCENGINE_SK;
  if (!accessKey || !secretKey) {
    throw new Error('Volcengine credentials are not configured');
  }

  const service = 'translate';
  const region = process.env.VOLCENGINE_REGION || 'cn-north-1';
  const host = process.env.VOLCENGINE_TRANSLATE_ENDPOINT || 'translate.volcengineapi.com';
  const method = 'POST';
  const uri = '/';
  const query = 'Action=TranslateText&Version=2020-06-01';
  const bodyObject = {
    TargetLanguage: targetLanguage,
    TextList: [text]
  };
  if (sourceLanguage) {
    bodyObject.SourceLanguage = sourceLanguage;
  }
  const body = JSON.stringify(bodyObject);
  const bodyHash = sha256(body);
  const now = new Date();
  const amzDate = formatAmzDate(now);
  const shortDate = amzDate.slice(0, 8);
  const contentType = 'application/json';
  const canonicalHeaders = [
    `content-type:${contentType}`,
    `host:${host}`,
    `x-content-sha256:${bodyHash}`,
    `x-date:${amzDate}`
  ].join('\n') + '\n';
  const signedHeaders = 'content-type;host;x-content-sha256;x-date';
  const canonicalRequest = [method, uri, query, canonicalHeaders, signedHeaders, bodyHash].join('\n');
  const credentialScope = `${shortDate}/${region}/${service}/request`;
  const stringToSign = ['HMAC-SHA256', amzDate, credentialScope, sha256(canonicalRequest)].join('\n');
  const kDate = hmac(secretKey, shortDate);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  const signingKey = hmac(kService, 'request');
  const signature = hmac(signingKey, stringToSign, 'hex');
  const authorization = `HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const response = await postJson({
    host,
    path: uri,
    query,
    body,
    headers: {
      Authorization: authorization,
      'Content-Type': contentType,
      Host: host,
      'X-Content-Sha256': bodyHash,
      'X-Date': amzDate
    }
  });

  const providerError = response.ResponseMetadata && response.ResponseMetadata.Error;
  if (providerError) {
    throw new Error(`${providerError.Code}: ${providerError.Message}`);
  }

  const first = response.TranslationList && response.TranslationList[0];
  if (!first || !first.Translation) {
    throw new Error('Translation provider returned no translation');
  }

  return {
    translatedText: first.Translation,
    detectedSourceLanguage: first.DetectedSourceLanguage || sourceLanguage || null,
    providerRaw: response
  };
}

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return fail('UNAUTHENTICATED', '请先登录');

  const text = String(event.text || '').trim();
  if (!text) return fail('EMPTY_TEXT', '请输入要翻译的句子');

  const config = await getConfig();
  if (config.maintenanceMode) return fail('MAINTENANCE', '服务维护中，请稍后再试');
  if (!config.translationEnabled) {
    return fail('TRANSLATION_DISABLED', '自动翻译已暂停，你仍可手动填写释义并保存卡片', {
      manualEntryAllowed: true
    });
  }

  const chars = byteLengthAsProductChars(text);
  if (chars > config.singleInputCharLimit) {
    return fail('INPUT_TOO_LONG', `单次最多 ${config.singleInputCharLimit} 个字符`, {
      manualEntryAllowed: true
    });
  }

  const user = await getUser(OPENID);
  if (!user) return fail('USER_NOT_FOUND', '请重新登录');

  const sourceLanguage = normalizeSourceLanguage(event.sourceLanguage);
  const targetLanguage = detectTargetLanguage(text, event.targetLanguage);
  const cacheKey = cacheKeyOf(text, sourceLanguage, targetLanguage);
  const cached = await db.collection('translation_cache').where({ cacheKey }).limit(1).get();
  if (cached.data.length) {
    return ok({
      translatedText: cached.data[0].translatedText,
      sourceLanguage: cached.data[0].sourceLanguage || null,
      targetLanguage,
      chars,
      cached: true
    });
  }

  const periods = periodKeys();
  const [daily, monthly, globalMonthly] = await Promise.all([
    getCounter('user', 'day', periods.day, user._id),
    getCounter('user', 'month', periods.month, user._id),
    getCounter('global', 'month', periods.month)
  ]);

  const quotaFailure =
    assertQuota(daily, config.userDailyRequestLimit, config.userDailyCharLimit, chars, 'USER_DAILY_QUOTA_EXCEEDED', '今日免费翻译额度已用完') ||
    assertQuota(monthly, config.userMonthlyRequestLimit, config.userMonthlyCharLimit, chars, 'USER_MONTHLY_QUOTA_EXCEEDED', '本月个人免费翻译额度已用完') ||
    assertQuota(globalMonthly, -1, config.globalMonthlyHardLimit, chars, 'GLOBAL_MONTHLY_QUOTA_EXCEEDED', '本月免费翻译额度已用完');

  if (quotaFailure) {
    return { ...quotaFailure, manualEntryAllowed: true };
  }

  let translation;
  try {
    translation = await callVolcengineTranslate({ text, sourceLanguage, targetLanguage });
  } catch (error) {
    return fail('PROVIDER_ERROR', `自动翻译暂不可用：${error.message}`, {
      manualEntryAllowed: true
    });
  }

  await db.collection('translation_cache').add({
    data: {
      cacheKey,
      sourceText: text,
      sourceLanguage: translation.detectedSourceLanguage || sourceLanguage || 'auto',
      targetLanguage,
      translatedText: translation.translatedText,
      provider: 'volcengine',
      chars,
      createdAt: db.serverDate()
    }
  });

  await Promise.all([
    incrementCounter('user', 'day', periods.day, chars, user._id, OPENID),
    incrementCounter('user', 'month', periods.month, chars, user._id, OPENID),
    incrementCounter('global', 'month', periods.month, chars)
  ]);

  const nextGlobalChars = globalMonthly.charsUsed + chars;
  return ok({
    translatedText: translation.translatedText,
    sourceLanguage: translation.detectedSourceLanguage || sourceLanguage || null,
    targetLanguage,
    chars,
    cached: false,
    usageWarning: nextGlobalChars >= config.globalMonthlyWarningLimit
  });
};
