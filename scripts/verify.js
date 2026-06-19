const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const requiredFiles = [
  'project.config.json',
  'miniprogram/app.js',
  'miniprogram/app.json',
  'miniprogram/pages/login/login.js',
  'miniprogram/pages/home/home.js',
  'miniprogram/pages/expression-library/expression-library.js',
  'miniprogram/pages/expression-pack/expression-pack.js',
  'miniprogram/pages/expression-confirm/expression-confirm.js',
  'miniprogram/pages/capture/capture.js',
  'miniprogram/pages/library/library.js',
  'miniprogram/pages/detail/detail.js',
  'miniprogram/pages/review/review.js',
  'miniprogram/components/app-tabbar/app-tabbar.js',
  'miniprogram/data/expression-packs.js',
  'miniprogram/utils/expression-library.js',
  'miniprogram/assets/expression-packs/clarification-and-help.jpg',
  'miniprogram/assets/expression-packs/travel-and-transport.jpg',
  'miniprogram/assets/expression-packs/dining-and-shopping.jpg',
  'miniprogram/assets/expression-packs/emergency-situations.jpg',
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

const appConfig = JSON.parse(fs.readFileSync(path.join(root, 'miniprogram/app.json'), 'utf8'));
[
  'pages/expression-library/expression-library',
  'pages/expression-pack/expression-pack',
  'pages/expression-confirm/expression-confirm'
].forEach((route) => {
  if (!appConfig.pages.includes(route)) {
    console.error(`Missing app route: ${route}`);
    process.exit(1);
  }
});

const { packs } = require(path.join(root, 'miniprogram/data/expression-packs'));
const expectedPackCounts = {
  'daily-high-frequency': 60,
  'clarification-and-help': 40,
  'travel-and-transport': 60,
  'dining-and-shopping': 40,
  'workplace-communication': 60,
  'emergency-situations': 30
};
if (packs.length !== 6) {
  console.error('Expression library requires exactly six packs.');
  process.exit(1);
}
Object.entries(expectedPackCounts).forEach(([packId, expectedCount]) => {
  const pack = packs.find((item) => item.id === packId);
  if (!pack || pack.items.length !== expectedCount) {
    console.error(`Expression pack ${packId} requires exactly ${expectedCount} items.`);
    process.exit(1);
  }
});
const packIds = packs.map((pack) => pack.id);
const itemIds = packs.flatMap((pack) => pack.items.map((item) => item.id));
if (itemIds.length !== 290) {
  console.error(`Expression library requires exactly 290 items, received ${itemIds.length}.`);
  process.exit(1);
}
if (new Set(packIds).size !== packIds.length || new Set(itemIds).size !== itemIds.length) {
  console.error('Expression pack and item IDs must be unique.');
  process.exit(1);
}
const itemTexts = packs.flatMap((pack) => pack.items.map((item) => item.text));
if (new Set(itemTexts).size !== itemTexts.length) {
  console.error('Bundled expression text must be unique across packs.');
  process.exit(1);
}
if (packs.some((pack) => !pack.title || !pack.category || !pack.description || !pack.cover || !pack.accent || pack.items.length < 1)) {
  console.error('Every expression pack requires title, category, description, cover, accent, and items.');
  process.exit(1);
}
if (packs.some((pack) => pack.items.some((item) => (
  !item.text || !item.context || !item.category || !Array.isArray(item.tags) || !item.tags.length
)))) {
  console.error('Every expression item requires text, context, category, and tags.');
  process.exit(1);
}
const privacyPatterns = [
  /^我叫/,
  /我的名字/,
  /我住在/,
  /我的地址/,
  /我的电话(?:号码)?是/,
  /我的公司/,
  /我的单位/,
  /护照号码/,
  /身份证号码/,
  /预订姓名/
];
const privacyViolation = packs.flatMap((pack) => pack.items).find((item) => (
  privacyPatterns.some((pattern) => pattern.test(item.text))
));
if (privacyViolation) {
  console.error(`Expression content contains a personal-detail template: ${privacyViolation.id}`);
  process.exit(1);
}

const librarySource = fs.readFileSync(path.join(root, 'miniprogram/pages/expression-library/expression-library.js'), 'utf8');
const libraryTemplate = fs.readFileSync(path.join(root, 'miniprogram/pages/expression-library/expression-library.wxml'), 'utf8');
const libraryStyles = fs.readFileSync(path.join(root, 'miniprogram/pages/expression-library/expression-library.wxss'), 'utf8');
if (!librarySource.includes("packs.map((pack) => pack.category)") || librarySource.includes("categories: ['推荐', '日常'")) {
  console.error('Expression-library categories must be derived from available packs.');
  process.exit(1);
}
if (!libraryTemplate.includes('全部词包') || !libraryTemplate.includes('今日推荐') || !libraryTemplate.includes('bindtap="changeRecommendations"')) {
  console.error('Expression-library home requires the all-packs and rotating recommendation interactions.');
  process.exit(1);
}
['精选词包', '查看全部', '大家最近在学', '查看更多'].forEach((removedCopy) => {
  if (libraryTemplate.includes(removedCopy)) {
    console.error(`Expression-library home still contains removed copy: ${removedCopy}`);
    process.exit(1);
  }
});
if (!libraryStyles.includes('grid-template-columns: repeat(2')) {
  console.error('Expression-library packs must use a two-column grid.');
  process.exit(1);
}
if (!libraryStyles.includes('flex-wrap: wrap') || libraryTemplate.includes('class="category-scroll"')) {
  console.error('Expression-library category filters must wrap without horizontal scrolling.');
  process.exit(1);
}
if (!libraryStyles.includes('flex: 0 0 124rpx') || /\.pack-cover\s*\{[^}]*position:\s*absolute/s.test(libraryStyles)) {
  console.error('Expression pack copy and cover must use non-overlapping layout regions.');
  process.exit(1);
}

const expressionLibraryUtils = require(path.join(root, 'miniprogram/utils/expression-library'));
const orderedRecommendations = expressionLibraryUtils.rotateForSeed([0, 1, 2, 3, 4, 5], 2);
const firstBatch = expressionLibraryUtils.getRecommendationBatch(orderedRecommendations, 0, 4);
const secondBatch = expressionLibraryUtils.getRecommendationBatch(orderedRecommendations, firstBatch.nextOffset, 4);
if (new Set(firstBatch.items.concat(secondBatch.items)).size !== 6 || secondBatch.nextOffset !== 0) {
  console.error('Recommendation batches must avoid duplicates until the active pool is exhausted.');
  process.exit(1);
}
const provenanceSource = fs.readFileSync(path.join(root, 'miniprogram/utils/expression-library.js'), 'utf8');
if (!provenanceSource.includes('MAX_CARD_PAGES = 2') || !provenanceSource.includes('page, pageSize: CARD_PAGE_SIZE')) {
  console.error('Expression-library provenance must load the complete bounded card window.');
  process.exit(1);
}
const packSource = fs.readFileSync(path.join(root, 'miniprogram/pages/expression-pack/expression-pack.js'), 'utf8');
const confirmSource = fs.readFileSync(path.join(root, 'miniprogram/pages/expression-confirm/expression-confirm.js'), 'utf8');
if (!librarySource.includes('if (cardId)') || !packSource.includes('if (cardId)')) {
  console.error('Added library items must open their existing cards.');
  process.exit(1);
}
if (!librarySource.includes('/pages/expression-confirm/expression-confirm') || !packSource.includes('/pages/expression-confirm/expression-confirm')) {
  console.error('Unadded library items must open translation confirmation.');
  process.exit(1);
}
if (!confirmSource.includes('...item.tags')) {
  console.error('Translation confirmation must expose suggested tags from every pack.');
  process.exit(1);
}

const tabbarTemplate = fs.readFileSync(path.join(root, 'miniprogram/components/app-tabbar/app-tabbar.js'), 'utf8');
['首页', '表达库', '记录', '卡片', '复习'].forEach((label) => {
  if (!tabbarTemplate.includes(label)) {
    console.error(`Shared navigation is missing: ${label}`);
    process.exit(1);
  }
});

const createCardSource = fs.readFileSync(path.join(root, 'cloudfunctions/createCard/index.js'), 'utf8');
if (!createCardSource.includes('sourceLibraryPackId') || !createCardSource.includes('sourceLibraryItemId')) {
  console.error('Cloud card creation must preserve expression-library provenance.');
  process.exit(1);
}

['miniprogram/pages/home/home.wxml', 'miniprogram/pages/library/library.wxml'].forEach((file) => {
  const template = fs.readFileSync(path.join(root, file), 'utf8');
  if (!template.includes('<app-tabbar') || template.includes('fake-tabbar')) {
    console.error(`${file} must use the shared app tabbar.`);
    process.exit(1);
  }
});

console.log('Project scaffold verification passed.');
