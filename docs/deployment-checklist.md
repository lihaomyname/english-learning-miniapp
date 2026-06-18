# Deployment Checklist

Use this after creating the CloudBase environment.

## 1. Mini Program Config

- Replace `replace-with-your-cloud-env-id` in `miniprogram/config/env.js` with the CloudBase environment id.
- Replace `touristappid` in `project.config.json` with the real mini program AppID.
- Open the project in WeChat Developer Tools.

## 2. Cloud Database

Create these collections:

- `users`
- `sentence_cards`
- `translation_cache`
- `speech_cache`
- `pronunciation_evaluations`
- `usage_counters`
- `app_config`

Set the collections to private access where possible. The mini program should use cloud functions rather than direct client database access.

Create this `app_config` document:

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

## 3. Cloud Functions

Install dependencies and upload these functions from WeChat Developer Tools:

- `login`
- `translateSentence`
- `createCard`
- `listCards`
- `updateCard`
- `reviewCard`
- `getHomeSummary`
- `synthesizeSpeech`
- `evaluatePronunciation`
- `deleteCard`
- `restoreCard`

Configure these environment variables for `translateSentence`:

- `VOLCENGINE_ACCESS_KEY_ID`
- `VOLCENGINE_SECRET_ACCESS_KEY`
- `VOLCENGINE_REGION=cn-north-1`
- `VOLCENGINE_TRANSLATE_ENDPOINT=translate.volcengineapi.com`

Configure these environment variables for `synthesizeSpeech`:

- `VOLCENGINE_TTS_APP_ID`
- `VOLCENGINE_TTS_TOKEN`
- `VOLCENGINE_TTS_CLUSTER=volcano_tts`
- `VOLCENGINE_TTS_VOICE_TYPE=BV001_streaming`
- `VOLCENGINE_TTS_ENDPOINT=openspeech.bytedance.com`
- `VOLCENGINE_TTS_TIMEOUT_MS=10000`

Configure these environment variables for `evaluatePronunciation`:

- `TENCENT_APP_ID`
- `TENCENT_SECRET_ID`
- `TENCENT_SECRET_KEY`
- `TENCENT_ORAL_SCORE_COEFF=2.5`
- `TENCENT_ORAL_TIMEOUT_MS=30000`

## 4. Verification

- Unauthenticated users are redirected to login before protected pages.
- Login creates or updates a `users` document.
- Translation rejects input over 300 characters.
- Translation creates and reuses `translation_cache`.
- User daily quota blocks automatic translation after the configured limit.
- Global monthly hard stop blocks automatic translation and still allows manual card saving.
- Card creation, listing, editing, and detail viewing only return the current user's cards.
- Card deletion soft-deletes the current user's own card, hides it from lists, and supports undo through `restoreCard`.
- Review hides the answer first, then persists remembered / not remembered results.
- Pronunciation calls `synthesizeSpeech`, stores generated mp3 files in cloud storage, and reuses `speech_cache` for repeated sentences.
- Oral evaluation records 16kHz mono mp3, uploads it to cloud storage, calls `evaluatePronunciation`, and displays suggested score, accuracy, fluency, completion, and word feedback.
