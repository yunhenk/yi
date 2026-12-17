import {
  BRANCHES,
  bitsFromCoins,
  bitsFromRandomBytes,
  createChart,
  createChartFromCoins,
  createDaLiuRenChart,
  createMeiHuaChart,
  createXiaoLiuRenChart,
  getCalendarInfo,
  getLunarDateInfo,
  lineName,
  nowBeijingInput,
  tossesFromBits,
} from './core.js';
import { escapeHtml, formatDateShort, POSITION_CHARS } from './ui/dom.js';
import { buildExportHtml, buildPlainTextSummary, exportFileName } from './ui/export.js';
import { appendHistoryEntry, clearHistory, createHistoryEntry, loadHistory, removeHistoryEntry } from './ui/history.js';
import { createDaLiuRenController } from './ui/render-daliuren.js';
import { renderLiuYaoChart, renderProvenance, renderTossDetail } from './ui/render-liuyao.js';
import { renderMeiHuaCard } from './ui/render-meihua.js';
import { renderXiaoLiuRenCard } from './ui/render-xiaoliuren.js';

const THEME_STORAGE_KEY = 'xuanshu_theme';
const METHOD_META = {
  liuyao: { label: '六爻纳甲', short: '六爻', tab: 'yizhan' },
  meihua: { label: '梅花易数', short: '梅花', tab: 'yizhan' },
  xiaoliuren: { label: '小六壬', short: '小六壬', tab: 'jianzhan' },
  daliuren: { label: '大六壬', short: '大六壬', tab: 'sanshi' },
};
const PRESETS = {
  liuyao: ['liuyao'],
  dual: ['liuyao', 'meihua'],
  daliuren: ['daliuren'],
  all: ['liuyao', 'meihua', 'xiaoliuren', 'daliuren'],
};

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const runtimeConfig = {
  apiBase: './',
  randomOrg: 'auto',
  ...(globalThis.XUANSHU_CONFIG || {}),
};
const apiBaseUrl = new URL(runtimeConfig.apiBase, document.baseURI);
const apiUrl = (path) => new URL(path.replace(/^\/+/, ''), apiBaseUrl).toString();

const elements = {
  themeToggle: document.querySelector('#theme-toggle'),
  themeLabel: document.querySelector('#theme-label'),
  themeMeta: document.querySelector('meta[name="theme-color"]'),
  historyToggle: document.querySelector('#history-toggle'),
  historyCount: document.querySelector('#history-count'),
  historyDrawer: document.querySelector('#history-drawer'),
  historyBackdrop: document.querySelector('#history-backdrop'),
  historyClose: document.querySelector('#history-close'),
  historyList: document.querySelector('#history-list'),
  historyClear: document.querySelector('#history-clear'),
  form: document.querySelector('#cast-form'),
  question: document.querySelector('#question'),
  questionCount: document.querySelector('#question-count'),
  castTime: document.querySelector('#cast-time'),
  nowTimeButton: document.querySelector('#now-time-button'),
  timePreview: document.querySelector('#time-preview'),
  presetButtons: [...document.querySelectorAll('[data-preset]')],
  methodInputs: [...document.querySelectorAll('input[name="method"]')],
  methodTablist: document.querySelector('.method-tabs'),
  methodTabs: [...document.querySelectorAll('.method-tab')],
  methodPanes: [...document.querySelectorAll('.method-pane')],
  tabCounts: [...document.querySelectorAll('[data-tab-count]')],
  selectedBar: document.querySelector('#selected-methods-bar'),
  methodHint: document.querySelector('#method-hint'),
  privacyNote: document.querySelector('#privacy-note'),
  timeMethodField: document.querySelector('#time-method-field'),
  timeModeInputs: [...document.querySelectorAll('input[name="timeMode"]')],
  numberBox: document.querySelector('#number-box'),
  num1: document.querySelector('#num-1'),
  num2: document.querySelector('#num-2'),
  num3: document.querySelector('#num-3'),
  randomNumbersButton: document.querySelector('#random-numbers-button'),
  livingHourRow: document.querySelector('#living-hour-row'),
  dlrLivingHour: document.querySelector('#dlr-living-hour'),
  numberPreview: document.querySelector('#number-preview'),
  sourceField: document.querySelector('#source-field'),
  sourceInputs: [...document.querySelectorAll('input[name="source"]')],
  randomOrgSourceCard: document.querySelector('#source-randomorg'),
  manualBox: document.querySelector('#manual-box'),
  manualLines: document.querySelector('#manual-lines'),
  manualAttest: document.querySelector('#manual-attest'),
  clearManual: document.querySelector('#clear-manual'),
  castButton: document.querySelector('#cast-button'),
  castButtonLabel: document.querySelector('#cast-button-label'),
  castError: document.querySelector('#cast-error'),
  castStage: document.querySelector('#cast-stage'),
  stageLabel: document.querySelector('#stage-label'),
  stageCount: document.querySelector('#stage-count'),
  stageCoins: document.querySelector('#stage-coins'),
  stageLines: document.querySelector('#stage-lines'),
  serverPill: document.querySelector('#server-pill'),
  serverStatus: document.querySelector('#server-status'),
  result: document.querySelector('#result-section'),
  resultNav: document.querySelector('#result-nav'),
  readingDate: document.querySelector('#reading-date'),
  readingTitle: document.querySelector('#reading-title'),
  readingMeta: document.querySelector('#reading-meta'),
  readingQuestion: document.querySelector('#reading-question'),
  calendarStrip: document.querySelector('#calendar-strip'),
  oracleSummary: document.querySelector('#oracle-summary'),
  panelLiuYao: document.querySelector('#panel-liuyao'),
  chart: document.querySelector('#chart'),
  meiHuaCard: document.querySelector('#meihua-card'),
  xiaoliurenCard: document.querySelector('#xiaoliuren-card'),
  daLiuRenCard: document.querySelector('#daliuren-card'),
  provenance: document.querySelector('#provenance'),
  tossDetail: document.querySelector('#toss-detail'),
  copyButton: document.querySelector('#copy-button'),
  printButton: document.querySelector('#print-button'),
  exportButton: document.querySelector('#export-button'),
  resetButton: document.querySelector('#reset-button'),
};

const dlrController = createDaLiuRenController(elements.daLiuRenCard, { reducedMotion });

const state = {
  busy: false,
  manualCoins: Array.from({ length: 6 }, () => [0, 0, 0]),
  lastChart: null,
  lastMeiHua: null,
  lastXiaoLiuRen: null,
  lastDaLiuRen: null,
  lastCalendar: null,
  activeResultFilter: 'all',
  history: [],
};

/* ---------- Theme ---------- */
function applyTheme(theme) {
  const dark = theme === 'dark';
  if (dark) document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
  if (elements.themeLabel) elements.themeLabel.textContent = dark ? '宣纸' : '玄墨';
  if (elements.themeMeta) elements.themeMeta.setAttribute('content', dark ? '#141917' : '#f4efe6');
  try {
    globalThis.localStorage?.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light');
  } catch {
    // 忽略本地存储不可用
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = globalThis.localStorage?.getItem(THEME_STORAGE_KEY);
  } catch {
    saved = null;
  }
  applyTheme(saved === 'dark' ? 'dark' : 'light');
}

function toggleTheme() {
  const isDark = document.documentElement.dataset.theme === 'dark';
  applyTheme(isDark ? 'light' : 'dark');
}

/* ---------- Form State Helpers ---------- */
function currentSource() {
  return elements.sourceInputs.find((input) => input.checked)?.value || 'system';
}

function currentTimeMode() {
  return elements.timeModeInputs.find((input) => input.checked)?.value || 'time';
}

function parseOptionalInt(input) {
  const raw = String(input?.value ?? '').trim();
  if (!raw) return null;
  const num = Number(raw);
  return Number.isInteger(num) && num >= 1 ? num : NaN;
}

function readNumberInputs() {
  return [
    parseOptionalInt(elements.num1),
    parseOptionalInt(elements.num2),
    parseOptionalInt(elements.num3),
  ];
}

function fillRandomNumbers() {
  if (!systemRandomAvailable()) {
    showError('当前浏览器不支持安全随机数，请手动输入三个正整数。');
    return;
  }
  const buf = new Uint16Array(3);
  globalThis.crypto.getRandomValues(buf);
  const nums = [...buf].map((v) => (v % 99) + 1);
  elements.num1.value = String(nums[0]);
  elements.num2.value = String(nums[1]);
  elements.num3.value = String(nums[2]);
  clearError();
  updateNumberPreview();
}

function updateNumberPreview() {
  const methods = currentMethods();
  if (currentTimeMode() !== 'number') {
    elements.numberPreview.innerHTML = '';
    return;
  }
  const [n1, n2, n3] = readNumberInputs();
  const trigramNames = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'];
  const parts = [];

  if (methods.meihua) {
    if (Number.isInteger(n1) && Number.isInteger(n2)) {
      const upper = trigramNames[((n1 % 8) || 8) - 1];
      const lower = trigramNames[((n2 % 8) || 8) - 1];
      const moving = Number.isInteger(n3)
        ? `${POSITION_CHARS[((n3 % 6) || 6) - 1]}爻动`
        : '两数加时定动爻';
      parts.push(`梅花：上<strong>${upper}</strong>下<strong>${lower}</strong>（${moving}）`);
    } else {
      parts.push('梅花：请输入第一、第二数（第三数留空则两数加时）');
    }
  }

  if (methods.xiaoliuren) {
    if (Number.isInteger(n1) && Number.isInteger(n2) && Number.isInteger(n3)) {
      parts.push(`小六壬：三数落宫 <strong>${n1} → ${n2} → ${n3}</strong>`);
    } else {
      parts.push('小六壬：需输入全部三个正整数');
    }
  }

  if (methods.daliuren) {
    const selectedBranch = elements.dlrLivingHour.value;
    if (selectedBranch && selectedBranch !== 'auto') {
      parts.push(`大六壬：活时 <strong>${selectedBranch}时</strong>`);
    } else if (Number.isInteger(n3)) {
      const branch = BRANCHES[(n3 - 1) % 12];
      parts.push(`大六壬：第三数 ${n3} → 活时 <strong>${branch}时</strong>`);
    } else {
      parts.push('大六壬：请输入第三数或直接选择活时地支');
    }
  }

  elements.numberPreview.innerHTML = parts.join('　｜　');
}

function currentMethods() {
  const selected = new Set(elements.methodInputs.filter((input) => input.checked).map((input) => input.value));
  return {
    liuyao: selected.has('liuyao'),
    meihua: selected.has('meihua'),
    xiaoliuren: selected.has('xiaoliuren'),
    daliuren: selected.has('daliuren'),
  };
}

function selectedMethodKeys() {
  return elements.methodInputs.filter((input) => input.checked).map((input) => input.value);
}

function updateSubmitState() {
  const methods = currentMethods();
  const keys = selectedMethodKeys();
  const noMethods = keys.length === 0;
  const manualAndUnverified = methods.liuyao && currentSource() === 'manual' && !elements.manualAttest.checked;
  elements.castButton.disabled = state.busy || noMethods || manualAndUnverified;

  if (state.busy) {
    elements.castButtonLabel.textContent = '正在排盘…';
    return;
  }
  if (noMethods) {
    elements.castButtonLabel.textContent = '请先选择术数';
    return;
  }
  const verb = methods.liuyao || methods.meihua ? '静心起卦' : '静心起课';
  const modeLabel = keys.length === 1
    ? METHOD_META[keys[0]].short
    : keys.length === 2 && keys.includes('liuyao') && keys.includes('meihua')
      ? '双卦同参'
      : `${keys.length}法同参`;
  elements.castButtonLabel.textContent = `${verb} · ${modeLabel}`;
}

function setBusy(busy) {
  state.busy = busy;
  updateSubmitState();
}

function showError(message) {
  elements.castError.innerHTML = escapeHtml(message);
  elements.castError.hidden = false;
}

function clearError() {
  elements.castError.hidden = true;
  elements.castError.textContent = '';
}

function setServerState(mode, text) {
  elements.serverPill.dataset.state = mode;
  elements.serverStatus.textContent = text;
}

function systemRandomAvailable() {
  return typeof globalThis.crypto?.getRandomValues === 'function';
}

/* ---------- Live Calendar & Question Counter ---------- */
function updateQuestionCounter() {
  const length = elements.question.value.length;
  elements.questionCount.textContent = `${length} / 160`;
}

function updateTimePreview() {
  const value = elements.castTime.value;
  if (!value) {
    elements.timePreview.innerHTML = '';
    return;
  }
  try {
    const cal = getCalendarInfo(value);
    let lunarText = '';
    try {
      const lunar = getLunarDateInfo(value);
      lunarText = `农历 <strong>${escapeHtml(lunar.text)}</strong>`;
    } catch {
      lunarText = '';
    }
    elements.timePreview.innerHTML = `
      <span>四柱 <strong>${escapeHtml(cal.yearGanZhi)} ${escapeHtml(cal.monthGanZhi)} ${escapeHtml(cal.dayGanZhi)} ${escapeHtml(cal.hourGanZhi)}</strong></span>
      ${lunarText ? `<span class="tp-sep">·</span><span>${lunarText} ${escapeHtml(cal.hourBranch)}时</span>` : ''}
      <span class="tp-sep">·</span>
      <span>旬空 <strong>${escapeHtml(cal.xunKong.join(''))}</strong></span>
    `;
  } catch {
    elements.timePreview.innerHTML = '<span>请选择有效的北京时间</span>';
  }
}

/* ---------- Server & Entropy ---------- */
async function checkRandomOrgServer() {
  const stillRelevant = () => currentMethods().liuyao && currentSource() === 'randomorg';
  try {
    const response = await fetch(apiUrl('api/health'), { cache: 'no-store' });
    if (!response.ok) throw new Error('服务未响应');
    const payload = await response.json();
    if (!payload.ok) throw new Error('服务未就绪');
    if (stillRelevant()) setServerState('online', '大气噪声源已就绪');
  } catch {
    if (stillRelevant()) setServerState('offline', '大气噪声需本地服务 · 可切换系统随机');
  }
}

async function probeRandomOrgAvailability() {
  const card = elements.randomOrgSourceCard;
  if (!card) return;
  if (runtimeConfig.randomOrg === false) {
    card.hidden = true;
    return;
  }
  if (runtimeConfig.randomOrg === true) {
    card.hidden = false;
    return;
  }
  try {
    const response = await fetch(apiUrl('api/health'), { cache: 'no-store' });
    if (!response.ok) throw new Error('服务未响应');
    const payload = await response.json();
    card.hidden = !payload.ok;
  } catch {
    card.hidden = true;
  }
}

function syncSourceStatus() {
  const methods = currentMethods();
  if (!methods.liuyao) {
    setServerState('online', currentTimeMode() === 'number' ? '报数 / 活时起课' : '时间起课 · 不消耗随机数');
    return;
  }
  const source = currentSource();
  if (source === 'system') {
    if (systemRandomAvailable()) setServerState('online', '系统随机源已就绪');
    else setServerState('offline', '浏览器不支持安全随机数 · 可手动掷币');
    return;
  }
  if (source === 'manual') {
    setServerState('online', '实体掷币 · 无需随机源');
    return;
  }
  checkRandomOrgServer();
}

/* ---------- Manual Coin Entry ---------- */
function renderManualLines() {
  const tosses = tossesFromBits(bitsFromCoins(state.manualCoins));
  elements.manualLines.innerHTML = tosses.map((toss) => {
    const buttons = toss.coins.map((coin, coinIndex) => `
      <button
        class="coin-button"
        type="button"
        data-position="${toss.position}"
        data-coin="${coinIndex}"
        aria-pressed="${coin === 1}"
        aria-label="${lineName(toss.position)}第${coinIndex + 1}枚铜钱，${coin === 1 ? '背' : '字'}"
      >${coin === 1 ? '背' : '字'}</button>
    `).join('');
    return `
      <div class="manual-line" data-line="${toss.position}">
        <span class="manual-position">${lineName(toss.position)}</span>
        <div class="coin-buttons">${buttons}</div>
        <span class="manual-bar ${toss.yang ? 'yang' : 'yin'}${toss.changing ? ' is-moving' : ''}" aria-hidden="true"></span>
        <span class="manual-result"><strong>${toss.name}</strong> · ${toss.sum}</span>
      </div>
    `;
  }).join('');
}

function refreshManualLine(position) {
  const toss = tossesFromBits(bitsFromCoins(state.manualCoins))[position - 1];
  const line = elements.manualLines.querySelector(`[data-line="${position}"]`);
  if (!line) return;
  for (const button of line.querySelectorAll('.coin-button')) {
    const coinIndex = Number(button.dataset.coin);
    const coin = toss.coins[coinIndex];
    button.textContent = coin === 1 ? '背' : '字';
    button.setAttribute('aria-pressed', String(coin === 1));
    button.setAttribute('aria-label', `${lineName(position)}第${coinIndex + 1}枚铜钱，${coin === 1 ? '背' : '字'}`);
  }
  const bar = line.querySelector('.manual-bar');
  if (bar) bar.className = `manual-bar ${toss.yang ? 'yang' : 'yin'}${toss.changing ? ' is-moving' : ''}`;
  line.querySelector('.manual-result').innerHTML = `<strong>${toss.name}</strong> · ${toss.sum}`;
}

function toggleManualCoin(position, coinIndex) {
  const coins = state.manualCoins[position - 1];
  coins[coinIndex] = coins[coinIndex] === 1 ? 0 : 1;
  refreshManualLine(position);
}

function resetManual() {
  state.manualCoins = Array.from({ length: 6 }, () => [0, 0, 0]);
  elements.manualAttest.checked = false;
  renderManualLines();
  updateSubmitState();
}

/* ---------- Method Tabs, Presets & Chips ---------- */
function syncSourceUi() {
  const methods = currentMethods();
  const hasTimeMethods = methods.meihua || methods.xiaoliuren || methods.daliuren;
  const numberMode = hasTimeMethods && currentTimeMode() === 'number';
  const manual = currentSource() === 'manual';

  elements.timeMethodField.hidden = !hasTimeMethods;
  elements.numberBox.hidden = !numberMode;
  elements.livingHourRow.hidden = !(numberMode && methods.daliuren);
  elements.sourceField.hidden = !methods.liuyao;
  elements.manualBox.hidden = !(methods.liuyao && manual);
  if (!methods.liuyao || !manual) clearError();
  updateNumberPreview();
  syncSourceStatus();
  updateSubmitState();
}

function renderSelectedChips(keys) {
  if (!keys.length) {
    elements.selectedBar.innerHTML = '<span class="selected-label">当前未选择术数</span>';
    return;
  }
  const chips = keys.map((key) => `
    <button type="button" class="selected-chip" data-remove-method="${key}" title="点击取消选择${METHOD_META[key].label}">
      <span>${METHOD_META[key].label}</span>
      <span class="chip-x" aria-hidden="true">×</span>
    </button>
  `).join('');
  elements.selectedBar.innerHTML = `<span class="selected-label">已选同参：</span>${chips}`;
}

function updateTabCountsAndPresets(keys) {
  const counts = { yizhan: 0, jianzhan: 0, sanshi: 0 };
  for (const key of keys) {
    const tab = METHOD_META[key]?.tab;
    if (tab) counts[tab] += 1;
  }
  for (const badge of elements.tabCounts) {
    const tab = badge.dataset.tabCount;
    const value = counts[tab] || 0;
    badge.textContent = String(value);
    badge.hidden = value === 0;
  }

  const keySignature = [...keys].sort().join(',');
  for (const btn of elements.presetButtons) {
    const presetKeys = PRESETS[btn.dataset.preset] || [];
    const presetSignature = [...presetKeys].sort().join(',');
    btn.classList.toggle('is-active', keySignature === presetSignature);
  }
}

function updateMethodUi() {
  const methods = currentMethods();
  const keys = selectedMethodKeys();
  const labels = keys.map((k) => METHOD_META[k].short);
  const noMethods = keys.length === 0;

  renderSelectedChips(keys);
  updateTabCountsAndPresets(keys);

  elements.methodHint.dataset.state = noMethods ? 'invalid' : '';
  if (noMethods) {
    elements.methodHint.textContent = '请至少选择一种起卦方式。';
    elements.privacyNote.textContent = '请至少选择一种起卦方式后再起卦。';
  } else {
    const timeMethods = methods.meihua || methods.xiaoliuren || methods.daliuren;
    const notes = [];
    if (methods.liuyao) notes.push('六爻使用所选随机来源');
    if (timeMethods) notes.push('时间诸法按同一时刻起课，不消耗随机数');
    elements.methodHint.textContent = keys.length === 1
      ? `已选择 ${labels[0]}；可在上方切换分类增选其他术数同参。`
      : `已选择 ${labels.join('、')} 同参；各法独立成象，不互相投票。`;
    elements.privacyNote.textContent = `问事不会上传；${notes.join('；')}。`;
  }
  syncSourceUi();
}

function applyPreset(presetName) {
  const target = new Set(PRESETS[presetName] || []);
  for (const input of elements.methodInputs) {
    input.checked = target.has(input.value);
  }
  if (presetName === 'daliuren') activateMethodTab('sanshi');
  else if (presetName === 'liuyao' || presetName === 'dual') activateMethodTab('yizhan');
  updateMethodUi();
}

function activateMethodTab(tabName, { focus = false } = {}) {
  const activeTab = elements.methodTabs.find((tab) => tab.dataset.tab === tabName) || elements.methodTabs[0];
  if (!activeTab) return;
  const activeName = activeTab.dataset.tab;
  for (const tab of elements.methodTabs) {
    const active = tab === activeTab;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  }
  for (const pane of elements.methodPanes) {
    pane.hidden = pane.dataset.pane !== activeName;
  }
  if (focus) activeTab.focus();
}

/* ---------- Entropy Sources ---------- */
async function sha256Hex(text) {
  if (!globalThis.crypto?.subtle) return null;
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function fetchRandomOrgEntropy() {
  let response;
  try {
    response = await fetch(apiUrl('api/entropy?source=randomorg'), { cache: 'no-store' });
  } catch {
    setServerState('offline', '大气噪声源连接失败');
    throw new Error('无法连接大气噪声服务。可切换为“系统随机”或“实体掷币”。');
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('大气噪声源返回了无法解析的数据，已拒绝起卦。');
  }

  if (!response.ok || !payload.ok) {
    setServerState('offline', '大气噪声源暂不可用');
    throw new Error(`${payload.error || '大气噪声源暂不可用'}。可稍后重试，或切换为“系统随机”或“实体掷币”。`);
  }
  if (!/^[01]{18}$/.test(payload.bits)) {
    setServerState('offline', '随机数据校验失败');
    throw new Error('大气噪声数据未通过 18 位二进制校验，已拒绝使用。');
  }
  setServerState('online', '大气噪声源已就绪');
  return payload;
}

async function systemRandomSource() {
  if (!systemRandomAvailable()) {
    throw new Error('当前浏览器不支持 Web Crypto 安全随机数，请改用“实体掷币”。');
  }
  const bytes = new Uint8Array(3);
  globalThis.crypto.getRandomValues(bytes);
  const bits = bitsFromRandomBytes(bytes, 18);
  return {
    source: 'system',
    provider: '系统密码学随机数（OS CSPRNG）',
    description: '由浏览器 Web Crypto 调用操作系统 CSPRNG 生成；熵源可能包含硬件噪声，但输出不是可单独证明的原始物理比特。',
    bits,
    fetchedAt: new Date().toISOString(),
    digest: await sha256Hex(bits),
    proofUrl: null,
  };
}

async function manualRandomSource() {
  const bits = bitsFromCoins(state.manualCoins);
  return {
    source: 'manual',
    provider: '实体掷币（三枚铜钱）',
    description: '由使用者用三枚实体铜钱完成六次投掷并逐爻录入；程序没有生成或补足任何随机数。',
    bits,
    fetchedAt: new Date().toISOString(),
    digest: await sha256Hex(bits),
    proofUrl: null,
  };
}

/* ---------- Cast Animation ---------- */
function createStageLine(toss) {
  const line = document.createElement('div');
  line.className = 'stage-line active';
  line.dataset.line = String(toss.position);
  line.innerHTML = `
    <span>${lineName(toss.position)}</span>
    <span class="${toss.yang ? 'mini-yang' : 'mini-yin'}">${toss.yang ? '' : '<i></i><i></i>'}</span>
    <span>${toss.name}</span>
  `;
  return line;
}

async function animateCast(tosses) {
  elements.stageLines.innerHTML = '';
  elements.stageCoins.innerHTML = '';
  elements.castStage.hidden = false;
  elements.stageLabel.textContent = '正在取数 · 初爻';
  elements.stageCount.textContent = '0 / 6';

  const delay = reducedMotion ? 25 : 260;
  for (const toss of tosses) {
    elements.stageCount.textContent = `${toss.position} / 6`;
    elements.stageLabel.textContent = `第 ${toss.position} 次投掷 · ${lineName(toss.position)}`;
    elements.stageCoins.innerHTML = toss.coinLabels.map((label) => `
      <span class="stage-coin" data-face="${label}">${label}</span>
    `).join('');
    elements.stageLines.querySelectorAll('.stage-line').forEach((line) => line.classList.remove('active'));
    elements.stageLines.append(createStageLine(toss));
    await sleep(delay);
  }
  elements.stageLabel.textContent = '六爻已成 · 正在排盘';
  elements.stageCount.textContent = '6 / 6';
  await sleep(reducedMotion ? 20 : 340);
  elements.castStage.hidden = true;
  elements.stageCoins.innerHTML = '';
  elements.stageLines.innerHTML = '';
}

/* ---------- Calendar Strip & Summary Rendering ---------- */
function renderCalendarItems(items) {
  elements.calendarStrip.innerHTML = items.map((item) => `
    <div class="calendar-item">
      <span>${escapeHtml(item.label)}</span>
      <strong>${escapeHtml(item.value)}</strong>
      <small>${escapeHtml(item.note)}</small>
    </div>
  `).join('');
}

function renderCalendarForResult({ chart, meiHua, xiaoLiuRen, daLiuRen }) {
  if (chart) {
    const cal = chart.calendar;
    renderCalendarItems([
      { label: '起卦时间', value: formatDateShort(cal), note: `${cal.hourGanZhi}时 · 北京时间` },
      { label: '年柱', value: cal.yearGanZhi, note: '立春换年' },
      { label: '月建', value: cal.monthGanZhi, note: `${cal.monthBranch}月 · ${cal.monthElement}` },
      { label: '日辰', value: cal.dayGanZhi, note: `${cal.dayBranch}日 · ${cal.dayElement}` },
      { label: '旬空', value: cal.xunKong.join(''), note: cal.xun },
      { label: '六神起', value: cal.spiritStartSpirit, note: `${cal.dayGanZhi}日起` },
    ]);
    return;
  }
  if (meiHua) {
    const { lunar, numbers, calendar } = meiHua;
    renderCalendarItems([
      { label: '起卦时间', value: formatDateShort(calendar), note: `${calendar.hourBranch}时 · 北京时间` },
      { label: '农历', value: lunar.text, note: `${lunar.yearName || calendar.yearGanZhi}年` },
      { label: '年支', value: meiHua.yearBranch, note: `年支数 ${numbers.year}` },
      { label: '农历月', value: lunar.monthName, note: `月数 ${numbers.month}` },
      { label: '农历日', value: lunar.dayName, note: `日数 ${numbers.day}` },
      { label: '时辰', value: `${calendar.hourBranch}时`, note: `时支数 ${numbers.hour}` },
    ]);
    return;
  }
  if (xiaoLiuRen) {
    const { lunar, calendar, finalPalace: final } = xiaoLiuRen;
    renderCalendarItems([
      { label: '起卦时间', value: formatDateShort(calendar), note: `${calendar.hourBranch}时 · 北京时间` },
      { label: '农历', value: lunar.text, note: `${lunar.yearName || calendar.yearGanZhi}年` },
      { label: '月宫', value: xiaoLiuRen.steps[0].palace.name, note: `${xiaoLiuRen.steps[0].text}起` },
      { label: '日宫', value: xiaoLiuRen.steps[1].palace.name, note: xiaoLiuRen.steps[1].text },
      { label: '时宫', value: xiaoLiuRen.steps[2].palace.name, note: `${xiaoLiuRen.steps[2].text} · 最终` },
      { label: '落宫', value: final.element, note: `${final.spirit} · ${final.level}` },
    ]);
    return;
  }
  if (daLiuRen) {
    const cal = daLiuRen.calendar;
    renderCalendarItems([
      { label: '起课时间', value: formatDateShort(cal), note: `${cal.hourBranch}时 · 北京时间` },
      { label: '月将', value: `${daLiuRen.monthGeneral.branch}将${daLiuRen.monthGeneral.name}`, note: `${daLiuRen.monthGeneral.term}后` },
      { label: '日柱', value: cal.dayGanZhi, note: `日干${daLiuRen.dayStem}寄${daLiuRen.lodge}` },
      { label: daLiuRen.isLivingHour ? '活时占时' : '占时', value: `${daLiuRen.hourBranch}时`, note: `天盘${daLiuRen.monthGeneral.branch}加${daLiuRen.hourBranch}` },
      { label: '贵人', value: `${daLiuRen.generals.nobleBranch} · ${daLiuRen.generals.directionLabel}`, note: `${daLiuRen.generals.dayNight}占 · 临${daLiuRen.generals.nobleEarth}` },
      { label: '旬空', value: daLiuRen.xunKong.join(''), note: `${cal.xun} · 驿马${daLiuRen.yima}` },
    ]);
  }
}

function renderOracleSummary({ chart, meiHua, xiaoLiuRen, daLiuRen }) {
  const activeList = [];
  if (chart) activeList.push('liuyao');
  if (meiHua) activeList.push('meihua');
  if (xiaoLiuRen) activeList.push('xiaoliuren');
  if (daLiuRen) activeList.push('daliuren');

  // 多法同参：并列卡片总览，各自独立呈现，点击可直达对应排盘
  if (activeList.length > 1) {
    elements.oracleSummary.classList.add('is-multi');
    const tiles = [];
    if (chart) {
      const movingText = chart.movingPositions.length
        ? `${chart.movingLabels.map((l) => `${l}爻`).join('、')}动`
        : '六爻皆静';
      tiles.push(`
        <button type="button" class="summary-tile" data-jump-panel="liuyao">
          <span class="summary-tile-kicker">六爻纳甲</span>
          <h3>${escapeHtml(chart.main.name)}${chart.changed ? ` → ${escapeHtml(chart.changed.name)}` : ''}</h3>
          <small>${escapeHtml(chart.main.palace.name)} · 世${POSITION_CHARS[chart.main.palace.shi - 1]}应${POSITION_CHARS[chart.main.palace.ying - 1]} · ${escapeHtml(movingText)}</small>
        </button>
      `);
    }
    if (meiHua) {
      tiles.push(`
        <button type="button" class="summary-tile" data-jump-panel="meihua">
          <span class="summary-tile-kicker">梅花易数</span>
          <h3>${escapeHtml(meiHua.main.name)} → ${escapeHtml(meiHua.changed.name)}</h3>
          <small>${escapeHtml(meiHua.movingLabel)}动 · 体${escapeHtml(meiHua.body.name)}${escapeHtml(meiHua.body.element)} / 用${escapeHtml(meiHua.use.name)}${escapeHtml(meiHua.use.element)} · ${escapeHtml(meiHua.relation.type)}</small>
        </button>
      `);
    }
    if (xiaoLiuRen) {
      const final = xiaoLiuRen.finalPalace;
      tiles.push(`
        <button type="button" class="summary-tile" data-jump-panel="xiaoliuren">
          <span class="summary-tile-kicker">小六壬</span>
          <h3>${escapeHtml(final.name)} · ${escapeHtml(final.level)}</h3>
          <small>${escapeHtml(xiaoLiuRen.steps.map((s) => s.palace.name).join(' → '))} · ${escapeHtml(final.element)} · ${escapeHtml(final.spirit)}</small>
        </button>
      `);
    }
    if (daLiuRen) {
      const t = daLiuRen.transmissions;
      const hourLabel = daLiuRen.isLivingHour ? `活时${daLiuRen.hourBranch}时` : `${daLiuRen.hourBranch}时`;
      tiles.push(`
        <button type="button" class="summary-tile" data-jump-panel="daliuren">
          <span class="summary-tile-kicker">大六壬 · ${escapeHtml(t.method)}</span>
          <h3>${escapeHtml(t.initial)} → ${escapeHtml(t.middle)} → ${escapeHtml(t.final)}</h3>
          <small>${escapeHtml(daLiuRen.monthGeneral.branch)}将加${escapeHtml(hourLabel)} · ${escapeHtml(t.rule)}发用 · ${escapeHtml(daLiuRen.generals.dayNight)}贵${escapeHtml(daLiuRen.generals.nobleBranch)}</small>
        </button>
      `);
    }
    elements.oracleSummary.innerHTML = tiles.join('');
    return;
  }

  // 单法呈现：经典双栏对照卡片
  elements.oracleSummary.classList.remove('is-multi');
  if (chart) {
    const main = chart.main;
    const changed = chart.changed;
    const movingText = chart.movingPositions.length
      ? `动爻：${chart.movingLabels.map((label) => `${label}爻`).join('、')}`
      : '六爻皆静';
    const mainNote = `${main.palace.name} · ${main.palace.element} · ${main.palace.generationName} · 世${POSITION_CHARS[main.palace.shi - 1]}应${POSITION_CHARS[main.palace.ying - 1]} · ${movingText}`;
    const changedNote = changed
      ? `${changed.palace.name} · ${changed.palace.element} · ${changed.palace.generationName}`
      : '六爻皆静 · 以本卦断之';
    elements.oracleSummary.innerHTML = `
      <div class="summary-side">
        <p>六爻本卦</p>
        <h3>${escapeHtml(main.name)}</h3>
        <small>${escapeHtml(mainNote)}</small>
      </div>
      <div class="summary-arrow" aria-hidden="true"><span>→</span></div>
      <div class="summary-side">
        <p>六爻变卦</p>
        <h3>${escapeHtml(changed ? changed.name : '无变卦')}</h3>
        <small>${escapeHtml(changedNote)}</small>
      </div>
    `;
    return;
  }
  if (meiHua) {
    const mainNote = `${meiHua.movingLabel}动 · 体${meiHua.body.name}${meiHua.body.element} · 用${meiHua.use.name}${meiHua.use.element} · ${meiHua.relation.type}`;
    const changedNote = `互卦 ${meiHua.mutual.name} · 变卦体用 ${meiHua.changedBody.name}${meiHua.changedBody.element} / ${meiHua.changedUse.name}${meiHua.changedUse.element} · ${meiHua.changedRelation.type}`;
    elements.oracleSummary.innerHTML = `
      <div class="summary-side">
        <p>梅花本卦</p>
        <h3>${escapeHtml(meiHua.main.name)}</h3>
        <small>${escapeHtml(mainNote)}</small>
      </div>
      <div class="summary-arrow" aria-hidden="true"><span>→</span></div>
      <div class="summary-side">
        <p>梅花变卦</p>
        <h3>${escapeHtml(meiHua.changed.name)}</h3>
        <small>${escapeHtml(changedNote)}</small>
      </div>
    `;
    return;
  }
  if (xiaoLiuRen) {
    const final = xiaoLiuRen.finalPalace;
    const isNumber = xiaoLiuRen.method === 'xiaoliuren-number';
    const path = xiaoLiuRen.steps.map((step) => `${step.label}${step.palace.name}`).join(' → ');
    elements.oracleSummary.innerHTML = `
      <div class="summary-side">
        <p>${isNumber ? '小六壬 · 三数落宫' : '小六壬 · 月日时落宫'}</p>
        <h3>${escapeHtml(path)}</h3>
        <small>${isNumber ? `报数 ${escapeHtml(xiaoLiuRen.inputNumbers.join(' / '))}` : `${escapeHtml(xiaoLiuRen.lunar.text)} · ${escapeHtml(xiaoLiuRen.calendar.hourBranch)}时 · 不消耗随机数`}</small>
      </div>
      <div class="summary-arrow" aria-hidden="true"><span>→</span></div>
      <div class="summary-side">
        <p>最终宫位</p>
        <h3>${escapeHtml(final.name)}</h3>
        <small>${escapeHtml(final.element)} · ${escapeHtml(final.spirit)} · ${escapeHtml(final.level)} · ${escapeHtml(final.keywords.join(' / '))}</small>
      </div>
    `;
    return;
  }
  if (daLiuRen) {
    const t = daLiuRen.transmissions;
    const initial = t.list[0];
    const hourLabel = daLiuRen.isLivingHour ? `活时${daLiuRen.hourBranch}时` : `${daLiuRen.hourBranch}时`;
    elements.oracleSummary.innerHTML = `
      <div class="summary-side">
        <p>大六壬 · ${escapeHtml(daLiuRen.monthGeneral.branch)}将${escapeHtml(daLiuRen.monthGeneral.name)}加${escapeHtml(hourLabel)}</p>
        <h3>${escapeHtml(t.initial)} → ${escapeHtml(t.middle)} → ${escapeHtml(t.final)}</h3>
        <small>${escapeHtml(t.rule)}发用 · 课体${escapeHtml(t.method)} · ${escapeHtml(daLiuRen.generals.dayNight)}贵${escapeHtml(daLiuRen.generals.nobleBranch)}${escapeHtml(daLiuRen.generals.directionLabel)}</small>
      </div>
      <div class="summary-arrow" aria-hidden="true"><span>→</span></div>
      <div class="summary-side">
        <p>初传用神</p>
        <h3>${escapeHtml(initial.branch)}</h3>
        <small>${escapeHtml(initial.element)} · ${escapeHtml(initial.relative)} · ${escapeHtml(initial.general)} · 旬空${escapeHtml(daLiuRen.xunKong.join(''))} · 驿马${escapeHtml(daLiuRen.yima)}</small>
      </div>
    `;
  }
}

/* ---------- Result View Filtering ---------- */
function applyResultFilter(filterKey) {
  state.activeResultFilter = filterKey;
  for (const button of elements.resultNav.querySelectorAll('[data-filter-panel]')) {
    button.classList.toggle('is-active', button.dataset.filterPanel === filterKey);
  }
  const panels = [
    elements.panelLiuYao,
    elements.meiHuaCard,
    elements.xiaoliurenCard,
    elements.daLiuRenCard,
  ];
  for (const panel of panels) {
    if (panel.hidden) continue;
    const key = panel.dataset.resultPanel;
    panel.classList.toggle('is-filtered-out', filterKey !== 'all' && filterKey !== key);
  }
}

function renderResultNav(activeKeys) {
  if (activeKeys.length <= 1) {
    elements.resultNav.hidden = true;
    elements.resultNav.innerHTML = '';
    state.activeResultFilter = 'all';
    return;
  }
  const buttons = [
    `<button type="button" class="result-nav-btn is-active" data-filter-panel="all">全部同参（${activeKeys.length}）</button>`,
    ...activeKeys.map((key) => `<button type="button" class="result-nav-btn" data-filter-panel="${key}">${METHOD_META[key].label}</button>`),
  ];
  elements.resultNav.innerHTML = buttons.join('');
  elements.resultNav.hidden = false;
  state.activeResultFilter = 'all';
}

/* ---------- Full Result Render ---------- */
function renderResult({ chart = null, meiHua = null, xiaoLiuRen = null, daLiuRen = null, scroll = true }) {
  const meiHuaResult = meiHua?.main ? meiHua : null;
  const xiaoLiuRenResult = xiaoLiuRen?.finalPalace ? xiaoLiuRen : null;
  const daLiuRenResult = daLiuRen?.transmissions?.initial ? daLiuRen : null;

  state.lastChart = chart;
  state.lastMeiHua = meiHuaResult;
  state.lastXiaoLiuRen = xiaoLiuRenResult;
  state.lastDaLiuRen = daLiuRenResult;

  const calendar = chart?.calendar || meiHuaResult?.calendar || xiaoLiuRenResult?.calendar || daLiuRenResult?.calendar;
  if (!calendar) throw new Error('缺少起卦时间信息，无法渲染结果。');
  state.lastCalendar = calendar;

  const questionText = chart?.question || meiHua?.question || xiaoLiuRen?.question || daLiuRen?.question || '';
  elements.readingDate.textContent = `${calendar.dateText} · 北京时间`;

  if (chart) {
    const changedTitle = chart.changed ? ` <span class="title-arrow">之</span> ${escapeHtml(chart.changed.name)}` : '';
    elements.readingTitle.innerHTML = `${escapeHtml(chart.main.name)}${changedTitle}`;
  } else if (meiHuaResult) {
    elements.readingTitle.innerHTML = `${escapeHtml(meiHuaResult.main.name)} <span class="title-arrow">之</span> ${escapeHtml(meiHuaResult.changed.name)}`;
  } else if (xiaoLiuRenResult) {
    elements.readingTitle.innerHTML = `${escapeHtml(xiaoLiuRenResult.finalPalace.name)} <span class="title-arrow">·</span> 小六壬`;
  } else {
    const t = daLiuRenResult.transmissions;
    elements.readingTitle.innerHTML = `${escapeHtml(t.initial)}${escapeHtml(t.middle)}${escapeHtml(t.final)} <span class="title-arrow">·</span> 大六壬`;
  }

  const metaPills = [];
  metaPills.push(`<span class="meta-pill">四柱 <strong>${escapeHtml(calendar.yearGanZhi)} ${escapeHtml(calendar.monthGanZhi)} ${escapeHtml(calendar.dayGanZhi)} ${escapeHtml(calendar.hourGanZhi)}</strong></span>`);
  if (chart) {
    metaPills.push(`<span class="meta-pill">六爻 <strong>${escapeHtml(chart.main.palace.name)} · ${escapeHtml(chart.main.palace.generationName)}</strong></span>`);
  }
  if (meiHuaResult) {
    metaPills.push(`<span class="meta-pill">梅花 <strong>${escapeHtml(meiHuaResult.main.name)} · ${escapeHtml(meiHuaResult.relation.type)}</strong></span>`);
  }
  if (xiaoLiuRenResult) {
    metaPills.push(`<span class="meta-pill">小六壬 <strong>${escapeHtml(xiaoLiuRenResult.finalPalace.name)} · ${escapeHtml(xiaoLiuRenResult.finalPalace.level)}</strong></span>`);
  }
  if (daLiuRenResult) {
    const t = daLiuRenResult.transmissions;
    metaPills.push(`<span class="meta-pill">大六壬 <strong>${escapeHtml(t.initial)}${escapeHtml(t.middle)}${escapeHtml(t.final)} · ${escapeHtml(t.method)}</strong></span>`);
  }
  elements.readingMeta.innerHTML = metaPills.join('');

  if (questionText) {
    elements.readingQuestion.textContent = `所问：${questionText}`;
    elements.readingQuestion.hidden = false;
  } else {
    elements.readingQuestion.textContent = '';
    elements.readingQuestion.hidden = true;
  }

  renderCalendarForResult({
    chart,
    meiHua: meiHuaResult,
    xiaoLiuRen: xiaoLiuRenResult,
    daLiuRen: daLiuRenResult,
  });

  renderOracleSummary({
    chart,
    meiHua: meiHuaResult,
    xiaoLiuRen: xiaoLiuRenResult,
    daLiuRen: daLiuRenResult,
  });

  const activeKeys = [];
  elements.panelLiuYao.hidden = !chart;
  elements.panelLiuYao.classList.remove('is-filtered-out');
  if (chart) {
    activeKeys.push('liuyao');
    elements.chart.innerHTML = renderLiuYaoChart(chart);
    elements.provenance.innerHTML = renderProvenance(chart);
    elements.tossDetail.innerHTML = renderTossDetail(chart);
  } else {
    elements.chart.innerHTML = '';
    elements.provenance.innerHTML = '';
    elements.tossDetail.innerHTML = '';
  }

  elements.meiHuaCard.hidden = !meiHua;
  elements.meiHuaCard.classList.remove('is-filtered-out');
  if (meiHua) {
    activeKeys.push('meihua');
    elements.meiHuaCard.innerHTML = renderMeiHuaCard(meiHua);
  } else {
    elements.meiHuaCard.innerHTML = '';
  }

  elements.xiaoliurenCard.hidden = !xiaoLiuRen;
  elements.xiaoliurenCard.classList.remove('is-filtered-out');
  if (xiaoLiuRen) {
    activeKeys.push('xiaoliuren');
    elements.xiaoliurenCard.innerHTML = renderXiaoLiuRenCard(xiaoLiuRen);
  } else {
    elements.xiaoliurenCard.innerHTML = '';
  }

  elements.daLiuRenCard.hidden = !daLiuRen;
  elements.daLiuRenCard.classList.remove('is-filtered-out');
  if (daLiuRen) {
    activeKeys.push('daliuren');
    dlrController.render(daLiuRen);
  } else {
    dlrController.clear();
  }

  renderResultNav(activeKeys);

  elements.result.hidden = false;
  if (scroll) {
    requestAnimationFrame(() => elements.result.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' }));
  }
}

/* ---------- History Drawer ---------- */
function renderHistoryDrawer() {
  const entries = state.history;
  elements.historyCount.textContent = String(entries.length);
  elements.historyCount.hidden = entries.length === 0;
  elements.historyClear.hidden = entries.length === 0;

  if (!entries.length) {
    elements.historyList.innerHTML = '<div class="history-empty">暂无本地排盘记录。<br>每次起卦后将自动保存在本机浏览器中。</div>';
    return;
  }

  elements.historyList.innerHTML = entries.map((entry) => `
    <article class="history-item">
      <div class="history-item-top">
        <button type="button" class="history-open" data-history-open="${escapeHtml(entry.id)}">
          <strong>${escapeHtml(entry.summaryTitle)}</strong>
          <small>${escapeHtml((entry.dateTime || '').replace('T', ' '))}</small>
        </button>
        <button type="button" class="history-delete" data-history-delete="${escapeHtml(entry.id)}" aria-label="删除此条记录">删除</button>
      </div>
      ${entry.question ? `<p class="history-question">问：${escapeHtml(entry.question)}</p>` : ''}
      <div class="history-tags">
        ${(entry.methodLabels || []).map((label) => `<span>${escapeHtml(label)}</span>`).join('')}
      </div>
    </article>
  `).join('');
}

function setHistoryDrawerOpen(open) {
  elements.historyDrawer.hidden = !open;
  elements.historyBackdrop.hidden = !open;
  elements.historyDrawer.setAttribute('aria-hidden', String(!open));
  elements.historyToggle.setAttribute('aria-expanded', String(open));
  if (open) elements.historyClose.focus();
}

function restoreHistoryEntry(id) {
  const entry = state.history.find((item) => item.id === id);
  if (!entry) return;
  try {
    const methods = entry.methods || {};
    const dateTime = entry.dateTime;
    const question = entry.question || '';
    const isNumber = entry.timeMode === 'number';
    const nums = isNumber && Array.isArray(entry.inputNumbers) ? entry.inputNumbers : null;
    const chart = methods.liuyao && entry.bits
      ? createChart({ bits: entry.bits, dateTime, question, randomSource: entry.randomSource })
      : null;
    const meiHua = methods.meihua
      ? createMeiHuaChart({ dateTime, question, numbers: nums })
      : null;
    const xiaoLiuRen = methods.xiaoliuren
      ? createXiaoLiuRenChart({ dateTime, question, numbers: nums && nums.length >= 3 ? nums : null })
      : null;
    const daLiuRen = methods.daliuren
      ? createDaLiuRenChart({
          dateTime,
          question,
          hourBranch: isNumber ? entry.livingHourBranch : null,
          livingNumber: isNumber && !entry.livingHourBranch && nums?.[2] ? nums[2] : null,
        })
      : null;

    elements.question.value = question;
    elements.castTime.value = dateTime;
    updateQuestionCounter();
    updateTimePreview();
    setHistoryDrawerOpen(false);
    renderResult({ chart, meiHua, xiaoLiuRen, daLiuRen, scroll: true });
    if (daLiuRen) dlrController.finish();
  } catch (error) {
    showError(`无法恢复历史记录：${error.message}`);
  }
}

/* ---------- Submit, Reset, Copy & Export ---------- */
async function handleSubmit(event) {
  event.preventDefault();
  if (state.busy) return;
  clearError();
  const methods = currentMethods();
  if (!methods.liuyao && !methods.meihua && !methods.xiaoliuren && !methods.daliuren) {
    showError('请至少选择一种起卦方式。');
    return;
  }
  const source = currentSource();
  const timeMode = currentTimeMode();
  const hasTimeMethods = methods.meihua || methods.xiaoliuren || methods.daliuren;
  const useNumberMode = hasTimeMethods && timeMode === 'number';
  const [n1, n2, n3] = readNumberInputs();
  const selectedLivingHour = elements.dlrLivingHour.value;

  if (methods.liuyao && source === 'manual' && !elements.manualAttest.checked) {
    showError('请先核对六次实际掷币结果，并勾选确认。');
    return;
  }

  if (useNumberMode) {
    if (Number.isNaN(n1) || Number.isNaN(n2) || Number.isNaN(n3)) {
      showError('报数必须为大于等于 1 的正整数。');
      return;
    }
    if (methods.meihua && (!n1 || !n2)) {
      showError('梅花报数起卦请至少输入第一数与第二数（或点击“系统随机填数”）。');
      return;
    }
    if (methods.xiaoliuren && (!n1 || !n2 || !n3)) {
      showError('小六壬报数起课请输入全部三个正整数（或点击“系统随机填数”）。');
      return;
    }
    if (methods.daliuren && selectedLivingHour === 'auto' && !n3) {
      showError('大六壬活时起课请输入第三数，或直接选择一个活时地支。');
      return;
    }
  }

  setBusy(true);
  try {
    const question = elements.question.value;
    const dateTime = elements.castTime.value;
    const meiHuaNumbers = useNumberMode ? (n3 ? [n1, n2, n3] : [n1, n2]) : null;
    const xlrNumbers = useNumberMode ? [n1, n2, n3] : null;
    const dlrHourBranch = useNumberMode && selectedLivingHour !== 'auto' ? selectedLivingHour : null;
    const dlrLivingNumber = useNumberMode && selectedLivingHour === 'auto' ? n3 : null;
    let chart = null;
    let meiHua = null;
    let xiaoLiuRen = null;
    let daLiuRen = null;

    if (methods.liuyao) {
      if (source === 'manual') {
        const randomSource = await manualRandomSource();
        chart = createChartFromCoins({
          coinsByLine: state.manualCoins,
          dateTime,
          question,
          randomSource,
        });
      } else if (source === 'system') {
        const entropy = await systemRandomSource();
        chart = createChart({ bits: entropy.bits, dateTime, question, randomSource: entropy });
      } else {
        const entropy = await fetchRandomOrgEntropy();
        chart = createChart({ bits: entropy.bits, dateTime, question, randomSource: entropy });
      }
    }

    if (methods.meihua) {
      try {
        meiHua = createMeiHuaChart({ dateTime, question, numbers: meiHuaNumbers });
      } catch (error) {
        if (!methods.liuyao) throw error;
        meiHua = { error: error.message };
      }
    }

    if (methods.xiaoliuren) {
      try {
        xiaoLiuRen = createXiaoLiuRenChart({ dateTime, question, numbers: xlrNumbers });
      } catch (error) {
        if (!methods.liuyao && !methods.meihua) throw error;
        xiaoLiuRen = { error: error.message };
      }
    }

    if (methods.daliuren) {
      try {
        daLiuRen = createDaLiuRenChart({
          dateTime,
          question,
          hourBranch: dlrHourBranch,
          livingNumber: dlrLivingNumber,
        });
      } catch (error) {
        if (!methods.liuyao && !methods.meihua && !methods.xiaoliuren) throw error;
        daLiuRen = { error: error.message };
      }
    }

    if (chart) await animateCast(chart.tosses);
    renderResult({ chart, meiHua, xiaoLiuRen, daLiuRen });

    const savedNumbers = useNumberMode ? [n1, n2, n3].filter((v) => Number.isInteger(v)) : null;
    const entry = createHistoryEntry({
      dateTime,
      question,
      methods,
      timeMode: useNumberMode ? 'number' : 'time',
      inputNumbers: savedNumbers,
      livingHourBranch: daLiuRen?.isLivingHour ? daLiuRen.hourBranch : null,
      chart,
      meiHua,
      xiaoLiuRen,
      daLiuRen,
    });
    state.history = appendHistoryEntry(entry);
    renderHistoryDrawer();
  } catch (error) {
    elements.castStage.hidden = true;
    showError(error.message || '起卦失败，请重试。');
  } finally {
    setBusy(false);
  }
}

function resetReading() {
  dlrController.clear();
  state.lastChart = null;
  state.lastMeiHua = null;
  state.lastXiaoLiuRen = null;
  state.lastDaLiuRen = null;
  state.lastCalendar = null;
  elements.result.hidden = true;
  elements.resultNav.hidden = true;
  elements.oracleSummary.innerHTML = '';
  elements.chart.innerHTML = '';
  elements.meiHuaCard.innerHTML = '';
  elements.xiaoliurenCard.innerHTML = '';
  elements.provenance.innerHTML = '';
  elements.tossDetail.innerHTML = '';
  elements.question.value = '';
  elements.castTime.value = nowBeijingInput();
  updateQuestionCounter();
  updateTimePreview();
  resetManual();
  clearError();
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  setTimeout(() => elements.question.focus(), 220);
}

async function copyReadingSummary() {
  if (!state.lastChart && !state.lastMeiHua && !state.lastXiaoLiuRen && !state.lastDaLiuRen) return;
  const text = buildPlainTextSummary({
    chart: state.lastChart,
    meiHua: state.lastMeiHua,
    xiaoLiuRen: state.lastXiaoLiuRen,
    daLiuRen: state.lastDaLiuRen,
    calendar: state.lastCalendar,
  });
  const button = elements.copyButton;
  const originalText = button.textContent;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const temp = document.createElement('textarea');
      temp.value = text;
      temp.setAttribute('readonly', '');
      temp.className = 'sr-only';
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      temp.remove();
    }
    button.textContent = '已复制 ✓';
    button.classList.add('is-done');
    setTimeout(() => {
      button.textContent = originalText;
      button.classList.remove('is-done');
    }, 1800);
  } catch (error) {
    showError(`复制失败：${error.message}`);
  }
}

async function exportReading() {
  if ((!state.lastChart && !state.lastMeiHua && !state.lastXiaoLiuRen && !state.lastDaLiuRen) || !elements.exportButton) return;
  const button = elements.exportButton;
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = '正在导出…';

  try {
    let styles = '';
    try {
      const response = await fetch(new URL('styles.css', document.baseURI), { cache: 'no-store' });
      if (response.ok) styles = await response.text();
    } catch {
      styles = '';
    }

    dlrController.finish();
    const html = buildExportHtml(
      elements.result,
      {
        chart: state.lastChart,
        meiHua: state.lastMeiHua,
        xiaoLiuRen: state.lastXiaoLiuRen,
        daLiuRen: state.lastDaLiuRen,
      },
      styles,
    );
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = exportFileName(state.lastChart, state.lastMeiHua, state.lastXiaoLiuRen, state.lastDaLiuRen, state.lastCalendar);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    button.textContent = '已导出 ✓';
    button.classList.add('is-done');
    setTimeout(() => {
      button.textContent = originalText;
      button.classList.remove('is-done');
    }, 1600);
  } catch (error) {
    showError(`导出失败：${error.message}`);
    button.textContent = originalText;
  } finally {
    button.disabled = false;
  }
}

/* ---------- Events ---------- */
function bindEvents() {
  elements.themeToggle.addEventListener('click', toggleTheme);
  elements.historyToggle.addEventListener('click', () => setHistoryDrawerOpen(elements.historyDrawer.hidden));
  elements.historyClose.addEventListener('click', () => setHistoryDrawerOpen(false));
  elements.historyBackdrop.addEventListener('click', () => setHistoryDrawerOpen(false));
  elements.historyClear.addEventListener('click', () => {
    state.history = clearHistory();
    renderHistoryDrawer();
  });
  elements.historyList.addEventListener('click', (event) => {
    const deleteBtn = event.target.closest('[data-history-delete]');
    if (deleteBtn) {
      state.history = removeHistoryEntry(deleteBtn.dataset.historyDelete);
      renderHistoryDrawer();
      return;
    }
    const openBtn = event.target.closest('[data-history-open]');
    if (openBtn) restoreHistoryEntry(openBtn.dataset.historyOpen);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !elements.historyDrawer.hidden) {
      setHistoryDrawerOpen(false);
    }
  });

  elements.form.addEventListener('submit', handleSubmit);
  elements.question.addEventListener('input', updateQuestionCounter);
  elements.castTime.addEventListener('input', updateTimePreview);
  elements.castTime.addEventListener('change', updateTimePreview);
  elements.nowTimeButton.addEventListener('click', () => {
    elements.castTime.value = nowBeijingInput();
    updateTimePreview();
  });

  elements.presetButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
  });

  elements.selectedBar.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-remove-method]');
    if (!chip) return;
    const input = elements.methodInputs.find((item) => item.value === chip.dataset.removeMethod);
    if (input) {
      input.checked = false;
      updateMethodUi();
    }
  });

  elements.methodInputs.forEach((input) => input.addEventListener('change', updateMethodUi));
  elements.methodTabs.forEach((tab) => {
    tab.addEventListener('click', () => activateMethodTab(tab.dataset.tab));
  });
  elements.methodTablist.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const currentIndex = elements.methodTabs.findIndex((tab) => tab.classList.contains('active'));
    let nextIndex = currentIndex;
    if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + elements.methodTabs.length) % elements.methodTabs.length;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % elements.methodTabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = elements.methodTabs.length - 1;
    activateMethodTab(elements.methodTabs[nextIndex].dataset.tab, { focus: true });
  });

  elements.timeModeInputs.forEach((input) => input.addEventListener('change', syncSourceUi));
  [elements.num1, elements.num2, elements.num3].forEach((input) => {
    input.addEventListener('input', updateNumberPreview);
  });
  elements.dlrLivingHour.addEventListener('change', updateNumberPreview);
  elements.randomNumbersButton.addEventListener('click', fillRandomNumbers);
  elements.sourceInputs.forEach((input) => input.addEventListener('change', syncSourceUi));
  elements.manualLines.addEventListener('click', (event) => {
    const button = event.target.closest('.coin-button');
    if (!button) return;
    toggleManualCoin(Number(button.dataset.position), Number(button.dataset.coin));
  });
  elements.manualAttest.addEventListener('change', updateSubmitState);
  elements.clearManual.addEventListener('click', resetManual);

  elements.resultNav.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-filter-panel]');
    if (!btn) return;
    applyResultFilter(btn.dataset.filterPanel);
  });

  elements.oracleSummary.addEventListener('click', (event) => {
    const tile = event.target.closest('[data-jump-panel]');
    if (!tile) return;
    const key = tile.dataset.jumpPanel;
    applyResultFilter('all');
    const target = document.querySelector(`[data-result-panel="${key}"]`);
    if (target && !target.hidden) {
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  });

  elements.copyButton.addEventListener('click', copyReadingSummary);
  elements.resetButton.addEventListener('click', resetReading);
  elements.printButton.addEventListener('click', () => {
    dlrController.finish();
    window.print();
  });
  elements.exportButton.addEventListener('click', exportReading);
}

function init() {
  initTheme();
  elements.castTime.value = nowBeijingInput();
  updateQuestionCounter();
  updateTimePreview();
  renderManualLines();
  activateMethodTab('yizhan');
  updateMethodUi();
  state.history = loadHistory();
  renderHistoryDrawer();
  bindEvents();
  probeRandomOrgAvailability();
}

init();
