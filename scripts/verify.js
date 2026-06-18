const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const requiredFiles = [
  'project.config.json',
  'miniprogram/app.js',
  'miniprogram/app.json',
  'miniprogram/pages/login/login.js',
  'miniprogram/pages/home/home.js',
  'miniprogram/pages/capture/capture.js',
  'miniprogram/pages/library/library.js',
  'miniprogram/pages/detail/detail.js',
  'miniprogram/pages/review/review.js',
  'cloudfunctions/login/index.js',
  'cloudfunctions/translateSentence/index.js',
  'cloudfunctions/createCard/index.js',
  'cloudfunctions/listCards/index.js',
  'cloudfunctions/updateCard/index.js',
  'cloudfunctions/reviewCard/index.js',
  'cloudfunctions/getHomeSummary/index.js',
  'cloudfunctions/synthesizeSpeech/index.js',
  'cloudfunctions/evaluatePronunciation/index.js',
  'cloudfunctions/deleteCard/index.js',
  'cloudfunctions/restoreCard/index.js'
];

const missing = requiredFiles.filter((file) => !fs.existsSync(path.join(root, file)));
if (missing.length) {
  console.error(`Missing files:\n${missing.join('\n')}`);
  process.exit(1);
}

for (const file of requiredFiles.filter((item) => item.endsWith('.js'))) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  try {
    new Function(source);
  } catch (error) {
    console.error(`Syntax error in ${file}: ${error.message}`);
    process.exit(1);
  }
}

console.log('Project scaffold verification passed.');
