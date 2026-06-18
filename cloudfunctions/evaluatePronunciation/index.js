const cloud = require('wx-server-sdk');
const crypto = require('crypto');
const WebSocket = require('ws');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const SOE_HOST = 'soe.cloud.tencent.com';
const SOE_PATH = '/soe/api';

function ok(data) {
  return { ok: true, ...data };
}

function fail(code, message, extra = {}) {
  return { ok: false, code, message, ...extra };
}

function createVoiceId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getConfig() {
  return {
    appId: process.env.TENCENT_APP_ID || process.env.TENCENTCLOUD_APP_ID,
    secretId: process.env.TENCENT_SECRET_ID || process.env.TENCENTCLOUD_SECRET_ID,
    secretKey: process.env.TENCENT_SECRET_KEY || process.env.TENCENTCLOUD_SECRET_KEY,
    scoreCoeff: Number(process.env.TENCENT_ORAL_SCORE_COEFF || 2.5),
    timeoutMs: Number(process.env.TENCENT_ORAL_TIMEOUT_MS || 30000)
  };
}

function sanitizeRefText(text) {
  return String(text || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[^a-zA-Z0-9\s'"-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 500);
}

function getWordCount(text) {
  return String(text || '').split(/\s+/).filter(Boolean).length;
}

function buildSignedUrl(config, params) {
  const sortedKeys = Object.keys(params).sort();
  const rawQuery = sortedKeys.map((key) => `${key}=${params[key]}`).join('&');
  const signSource = `${SOE_HOST}${SOE_PATH}/${config.appId}?${rawQuery}`;
  const signature = crypto
    .createHmac('sha1', config.secretKey)
    .update(signSource)
    .digest('base64');
  const encodedQuery = sortedKeys
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join('&');
  return `wss://${SOE_HOST}${SOE_PATH}/${config.appId}?${encodedQuery}&signature=${encodeURIComponent(signature)}`;
}

function normalizeScore(value, multiplier = 1) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  if (number < 0) return -1;
  return Math.max(0, Math.min(100, Math.round(number * multiplier)));
}

function scoreText(score) {
  return score < 0 ? '--' : String(score);
}

function getAdvice(score) {
  if (score >= 85) return '很稳，这句已经比较自然了。';
  if (score >= 70) return '不错，个别单词可以再磨一下。';
  if (score >= 50) return '能识别到，但发音和节奏还需要练。';
  if (score >= 20) return '系统只匹配到一小部分，建议听原音后慢读。';
  return '录音太短或匹配度很低，请完整读完整句。';
}

function getWordFeedback(score) {
  if (score < 0) return '未匹配';
  if (score < 60) return '重点练';
  if (score < 80) return '可优化';
  return '不错';
}

function buildImprovementTips({ score, accuracy, fluency, completion, words }) {
  const tips = [];
  if (completion >= 0 && completion < 80) {
    tips.push('先把整句读完整，不要漏词；可以看着英文慢慢读一遍。');
  }
  if (accuracy >= 0 && accuracy < 70) {
    tips.push('重点听原音里的单词发音，再模仿每个单词的开头和结尾音。');
  }
  if (fluency >= 0 && fluency < 70) {
    tips.push('把句子分成 2-3 个小短语练，减少中间停顿。');
  }
  if (score < 30) {
    tips.unshift('这次匹配度比较低，建议先点“播放发音”，跟着原音慢读一次再评分。');
  }

  const weakWords = words
    .filter((word) => word.accuracy < 70)
    .sort((left, right) => left.accuracy - right.accuracy)
    .slice(0, 3)
    .map((word) => word.referenceWord);

  if (weakWords.length) {
    tips.push(`优先练这几个词：${weakWords.join('、')}。先单独读，再放回整句里读。`);
  }

  if (!tips.length) {
    tips.push('整体表现不错，可以尝试不看中文释义直接复述这句话。');
  }

  return tips.slice(0, 4);
}

function extractNumber(source, key) {
  const match = String(source || '').match(new RegExp(`${key}:\\s*(-?\\d+(?:\\.\\d+)?)`));
  return match ? Number(match[1]) : 0;
}

function parseLooseWords(source) {
  const matches = String(source || '').match(/\{[^{}]*ReferenceWord:[^{}]*\}/g) || [];
  return matches.map((item) => {
    const referenceWordMatch = item.match(/ReferenceWord:\s*([^:\s\]}]+)/);
    const wordMatch = item.match(/\bWord:\s*([^:\s\]}]+)/);
    const tagMatch = item.match(/\bMatchTag:\s*(-?\d+)/) || item.match(/\bTag:\s*(-?\d+)/);
    return {
      ReferenceWord: referenceWordMatch ? referenceWordMatch[1] : '',
      Word: wordMatch ? wordMatch[1] : '',
      PronAccuracy: extractNumber(item, 'PronAccuracy'),
      PronFluency: extractNumber(item, 'PronFluency'),
      MatchTag: tagMatch ? Number(tagMatch[1]) : null
    };
  });
}

function cleanWordLabel(word) {
  return String(word || '')
    .replace(/_\d+$/g, '')
    .replace(/[^a-zA-Z0-9'-]/g, '')
    .trim();
}

function parseResult(result) {
  if (!result) return null;
  if (typeof result === 'object') return result;
  const source = String(result);
  try {
    return JSON.parse(source);
  } catch (error) {
    return {
      SuggestedScore: extractNumber(source, 'SuggestedScore'),
      PronAccuracy: extractNumber(source, 'PronAccuracy'),
      PronFluency: extractNumber(source, 'PronFluency'),
      PronCompletion: extractNumber(source, 'PronCompletion'),
      Words: parseLooseWords(source)
    };
  }
}

function summarizeResult(result = {}) {
  const words = Array.isArray(result.Words)
    ? result.Words.map((word) => ({
      word: cleanWordLabel(word.Word),
      referenceWord: cleanWordLabel(word.ReferenceWord || word.Word),
      accuracy: normalizeScore(word.PronAccuracy),
      feedbackText: getWordFeedback(normalizeScore(word.PronAccuracy)),
      fluency: normalizeScore(word.PronFluency, 100),
      matchTag: Number.isFinite(Number(word.MatchTag)) ? Number(word.MatchTag) : null
    })).filter((word) => word.referenceWord && word.referenceWord !== '*')
    : [];
  const suggestedScore = normalizeScore(result.SuggestedScore);
  const accuracy = normalizeScore(result.PronAccuracy);
  const fluency = normalizeScore(result.PronFluency, 100);
  const completion = normalizeScore(result.PronCompletion, 100);

  return {
    suggestedScore,
    accuracy,
    fluency,
    completion,
    accuracyText: scoreText(accuracy),
    fluencyText: scoreText(fluency),
    completionText: scoreText(completion),
    advice: getAdvice(suggestedScore),
    improvementTips: buildImprovementTips({
      score: suggestedScore,
      accuracy,
      fluency,
      completion,
      words
    }),
    words,
    rawScores: {
      suggestedScore: result.SuggestedScore,
      accuracy: result.PronAccuracy,
      fluency: result.PronFluency,
      completion: result.PronCompletion
    }
  };
}

function evaluateByWebSocket({ config, audioBuffer, refText, voiceFormat }) {
  return new Promise((resolve, reject) => {
    const now = Math.floor(Date.now() / 1000);
    const params = {
      eval_mode: 1,
      expired: now + 600,
      nonce: Math.floor(Math.random() * 1000000000),
      rec_mode: 1,
      ref_text: refText,
      score_coeff: config.scoreCoeff,
      secretid: config.secretId,
      sentence_info_enabled: 0,
      server_engine_type: '16k_en',
      text_mode: 0,
      timestamp: now,
      voice_format: voiceFormat,
      voice_id: createVoiceId()
    };
    const url = buildSignedUrl(config, params);
    const ws = new WebSocket(url);
    let finalResult = null;
    let settled = false;
    let handshakeOk = false;
    const timer = setTimeout(() => {
      finish(new Error(`Tencent oral evaluation timed out after ${config.timeoutMs}ms`));
    }, config.timeoutMs);

    function finish(error, data) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        ws.close();
      } catch (closeError) {
        // Ignore close errors after the evaluation result is settled.
      }
      if (error) reject(error);
      else resolve(data);
    }

    ws.on('open', () => {
      handshakeOk = false;
    });

    ws.on('message', (message) => {
      let payload;
      try {
        payload = JSON.parse(message.toString());
      } catch (error) {
        finish(new Error(`Invalid JSON from Tencent oral evaluation: ${message.toString().slice(0, 160)}`));
        return;
      }

      if (payload.code !== 0) {
        finish(new Error(`${payload.code}: ${payload.message || 'Tencent oral evaluation failed'}`));
        return;
      }

      if (!handshakeOk && payload.message === 'success' && !payload.result && !payload.final) {
        handshakeOk = true;
        ws.send(audioBuffer);
        ws.send(JSON.stringify({ type: 'end' }));
        return;
      }

      if (payload.result) {
        finalResult = parseResult(payload.result);
      }

      if (payload.final === 1) {
        if (!finalResult) {
          finish(new Error('Tencent oral evaluation returned no scoring result'));
          return;
        }
        finish(null, {
          raw: finalResult,
          summary: summarizeResult(finalResult),
          request: {
            voiceId: params.voice_id,
            refText,
            voiceFormat
          }
        });
      }
    });

    ws.on('error', (error) => {
      finish(error);
    });

    ws.on('close', () => {
      if (!settled && finalResult) {
        finish(null, {
          raw: finalResult,
          summary: summarizeResult(finalResult),
          request: {
            voiceId: params.voice_id,
            refText,
            voiceFormat
          }
        });
      } else if (!settled) {
        finish(new Error('Tencent oral evaluation connection closed before result'));
      }
    });
  });
}

function ensureEvenAudioBuffer(buffer) {
  if (!buffer || buffer.length % 2 === 0) return buffer;
  return buffer.slice(0, buffer.length - 1);
}

async function getUser(openid) {
  const result = await db.collection('users').where({ openid }).limit(1).get();
  return result.data[0] || null;
}

exports.main = async (event = {}) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return fail('UNAUTHENTICATED', '请先登录');

  const config = getConfig();
  if (!config.appId || !config.secretId || !config.secretKey) {
    return fail('CONFIG_MISSING', '腾讯云口语测评密钥未配置');
  }

  const refText = sanitizeRefText(event.refText || event.text);
  if (!refText) return fail('EMPTY_REF_TEXT', '暂无可评测的英文句子');
  if (!/[a-zA-Z]/.test(refText) || /[\u4e00-\u9fa5]/.test(refText)) {
    return fail('INVALID_REF_TEXT', '口语测评当前只支持英文句子，请选择英文内容跟读');
  }
  if (getWordCount(refText) > 30) return fail('REF_TEXT_TOO_LONG', '句子模式最多支持 30 个英文单词');

  const fileID = String(event.fileID || '');
  if (!fileID) return fail('MISSING_AUDIO', '请先完成录音');

  const user = await getUser(OPENID);
  if (!user) return fail('USER_NOT_FOUND', '请重新登录');

  const download = await cloud.downloadFile({ fileID }).catch((error) => {
    throw new Error(`录音下载失败：${error.message || error.errMsg || 'unknown error'}`);
  });
  const audioBuffer = download.fileContent;
  if (!audioBuffer || !audioBuffer.length) return fail('EMPTY_AUDIO', '录音为空，请重新录制');
  if (audioBuffer.length > 6 * 1024 * 1024) return fail('AUDIO_TOO_LARGE', '录音过大，请控制在 60 秒内');
  const safeAudioBuffer = ensureEvenAudioBuffer(audioBuffer);

  const format = String(event.format || 'mp3').toLowerCase();
  const voiceFormatMap = { pcm: 0, wav: 1, mp3: 2, speex: 4 };
  const voiceFormat = voiceFormatMap[format] == null ? 1 : voiceFormatMap[format];

  let evaluation;
  try {
    evaluation = await evaluateByWebSocket({ config, audioBuffer: safeAudioBuffer, refText, voiceFormat });
  } catch (error) {
    return fail('PROVIDER_ERROR', `口语测评失败：${error.message}`, {
      refText,
      audioBytes: audioBuffer.length,
      sentAudioBytes: safeAudioBuffer.length,
      voiceFormat
    });
  }

  await db.collection('pronunciation_evaluations').add({
    data: {
      openid: OPENID,
      userId: user._id,
      fileID,
      refText,
      provider: 'tencent-oral-evaluation',
      summary: evaluation.summary,
      request: evaluation.request,
      createdAt: db.serverDate()
    }
  }).catch(() => null);

  return ok({
    evaluation: evaluation.summary,
    provider: 'tencent-oral-evaluation'
  });
};
