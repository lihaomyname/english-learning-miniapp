# CloudBase Setup

## Environment

1. Open the WeChat Developer Tools.
2. Create or open this mini program project.
3. Enable Cloud Development and create a free trial environment.
4. Copy the environment id into `miniprogram/config/env.js`.

Do not enable pay-as-you-go or over-limit uninterrupted service during V1 free launch.

## Collections

Create these cloud database collections:

- `users`
- `sentence_cards`
- `translation_cache`
- `speech_cache`
- `usage_counters`
- `app_config`

## App Config Document

Create or let the backend lazily create this document:

```json
{
  "_id": "global",
  "translationEnabled": true,
  "cardWriteEnabled": true,
  "maintenanceMode": false,
  "singleInputCharLimit": 300,
  "userDailyRequestLimit": 30,
  "userDailyCharLimit": 5000,
  "userMonthlyRequestLimit": 500,
  "userMonthlyCharLimit": 80000,
  "globalMonthlyWarningLimit": 1200000,
  "globalMonthlyHardLimit": 1500000
}
```

## Volcengine Secrets

Configure these values as cloud function environment variables:

- `VOLCENGINE_ACCESS_KEY_ID`
- `VOLCENGINE_SECRET_ACCESS_KEY`
- `VOLCENGINE_REGION`, default `cn-north-1`
- `VOLCENGINE_TRANSLATE_ENDPOINT`, default `translate.volcengineapi.com`
- `VOLCENGINE_TTS_APP_ID`
- `VOLCENGINE_TTS_TOKEN`
- `VOLCENGINE_TTS_CLUSTER`, default `volcano_tts`
- `VOLCENGINE_TTS_VOICE_TYPE`, default `BV001_streaming`
- `VOLCENGINE_TTS_ENDPOINT`, default `openspeech.bytedance.com`
- `VOLCENGINE_TTS_TIMEOUT_MS`, default `10000`

Keep these values server-side only.
