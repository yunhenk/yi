import {
  bitsFromCoins,
  bitsFromRandomBytes,
  createChart,
  createChartFromCoins,
  createDaLiuRenChart,
  createMeiHuaChart,
  createXiaoLiuRenChart,
  formatLineType,
  lineName,
  nowBeijingInput,
  tossesFromBits,
} from './core.js';

const POSITION_CHARS = ['初', '二', '三', '四', '五', '上'];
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
  form: document.querySelector('#cast-form'),
  question: document.querySelector('#question'),
  castTime: document.querySelector('#cast-time'),
  methodInputs: [...document.querySelectorAll('input[name="method"]')],
  methodTablist: document.querySelector('.method-tabs'),
  methodTabs: [...document.querySelectorAll('.method-tab')],
  methodPanes: [...document.querySelectorAll('.method-pane')],
  methodHint: document.querySelector('#method-hint'),
  privacyNote: document.querySelector('#privacy-note'),
  sourceField: document.querySelector('#source-field'),
  sourceInputs: [...document.querySelectorAll('input[name="source"]')],
  randomOrgSourceCard: document.querySelector('#source-randomorg'),
  manualBox: document.querySelector('#manual-box'),
  manualLines: document.querySelector('#manual-lines'),
  manualAttest: document.querySelector('#manual-attest'),
  clearManual: document.querySelector('#clear-manual'),
  castButton: document.querySelector('#cast-button'),
  castError: document.querySelector('#cast-error'),
  castStage: document.querySelector('#cast-stage'),
  stageLabel: document.querySelector('#stage-label'),
  stageCount: document.querySelector('#stage-count'),
  stageCoins: document.querySelector('#stage-coins'),
  stageLines: document.querySelector('#stage-lines'),
  serverPill: document.querySelector('#server-pill'),
  serverStatus: document.querySelector('#server-status'),
  result: document.querySelector('#result-section'),
  readingDate: document.querySelector('#reading-date'),
  readingTitle: document.querySelector('#reading-title'),
  readingMeta: document.querySelector('#reading-meta'),
  calendarStrip: document.querySelector('#calendar-strip'),
  oracleSummary: document.querySelector('#oracle-summary'),
  liuyaoCard: document.querySelector('#liuyao-card'),
  chart: document.querySelector('#chart'),
  meiHuaCard: document.querySelector('#meihua-card'),
  xiaoliurenCard: document.querySelector('#xiaoliuren-card'),
  daLiuRenCard: document.querySelector('#daliuren-card'),
  provenance: document.querySelector('#provenance'),
  tossDetail: document.querySelector('#toss-detail'),
  printButton: document.querySelector('#print-button'),
  exportButton: document.querySelector('#export-button'),
  resetButton: document.querySelector('#reset-button'),
};

const state = {
  busy: false,
  manualCoins: Array.from({ length: 6 }, () => [0, 0, 0]),
  lastChart: null,
  lastMeiHua: null,
  lastXiaoLiuRen: null,
  lastDaLiuRen: null,
  lastCalendar: null,
};

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function currentSource() {
  return elements.sourceInputs.find((input) => input.checked)?.value || 'system';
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

function setBusy(busy) {
  state.busy = busy;
  updateSubmitState();
  elements.castButton.querySelector('span:first-child').textContent = busy ? '正在起卦' : '静心起卦';
}

function updateSubmitState() {
  const methods = currentMethods();
  const noMethods = !methods.liuyao && !methods.meihua && !methods.xiaoliuren && !methods.daliuren;
  const manualAndUnverified = methods.liuyao && currentSource() === 'manual' && !elements.manualAttest.checked;
  elements.castButton.disabled = state.busy || noMethods || manualAndUnverified;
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
    setServerState('online', '时间起课 · 不消耗随机数');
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
        <span class="manual-result"><strong>${toss.name}</strong> · ${toss.sum}</span>
      </div>
    `;
  }).join('');
}

function toggleManualCoin(position, coinIndex) {
  const coins = state.manualCoins[position - 1];
  coins[coinIndex] = coins[coinIndex] === 1 ? 0 : 1;
  refreshManualLine(position);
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
  line.querySelector('.manual-result').innerHTML = `<strong>${toss.name}</strong> · ${toss.sum}`;
}

function resetManual() {
  state.manualCoins = Array.from({ length: 6 }, () => [0, 0, 0]);
  elements.manualAttest.checked = false;
  renderManualLines();
  updateSubmitState();
}

function syncSourceUi() {
  const methods = currentMethods();
  const manual = currentSource() === 'manual';
  elements.sourceField.hidden = !methods.liuyao;
  elements.manualBox.hidden = !(methods.liuyao && manual);
  if (!methods.liuyao || !manual) clearError();
  syncSourceStatus();
  updateSubmitState();
}

function updateMethodUi() {
  const methods = currentMethods();
  const labels = [];
  if (methods.liuyao) labels.push('六爻');
  if (methods.meihua) labels.push('梅花');
  if (methods.xiaoliuren) labels.push('小六壬');
  if (methods.daliuren) labels.push('大六壬');
  const noMethods = labels.length === 0;
  elements.methodHint.dataset.state = noMethods ? 'invalid' : '';
  if (noMethods) {
    elements.methodHint.textContent = '请至少选择一种起卦方式。';
    elements.privacyNote.textContent = '请至少选择一种起卦方式后再起卦。';
  } else {
    const timeMethods = methods.meihua || methods.xiaoliuren || methods.daliuren;
    const notes = [];
    if (methods.liuyao) notes.push('六爻使用所选随机来源');
    if (timeMethods) notes.push('时间诸法按同一时刻起课，不消耗随机数');
    elements.methodHint.textContent = `已选择${labels.join('、')}同参；各法独立成象，不互相投票。`;
    elements.privacyNote.textContent = `问事不会上传；${notes.join('；')}。`;
  }
  syncSourceUi();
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
    throw new Error('无法连接大气噪声服务。可切换为“系统随机”或“手动掷币”。');
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('大气噪声源返回了无法解析的数据，已拒绝起卦。');
  }

  if (!response.ok || !payload.ok) {
    setServerState('offline', '大气噪声源暂不可用');
    throw new Error(`${payload.error || '大气噪声源暂不可用'}。可稍后重试，或切换为“系统随机”或“手动掷币”。`);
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
    throw new Error('当前浏览器不支持 Web Crypto 安全随机数，请改用“手动掷币”。');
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
    provider: '手动掷币（实体铜钱）',
    description: '由使用者用三枚实体铜钱完成六次投掷并逐爻录入；程序没有生成或补足任何随机数。',
    bits,
    fetchedAt: new Date().toISOString(),
    digest: await sha256Hex(bits),
    proofUrl: null,
  };
}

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
  elements.stageCount.textContent = `0 / 6`;

  const delay = reducedMotion ? 30 : 300;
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
  await sleep(reducedMotion ? 20 : 420);
  elements.castStage.hidden = true;
  elements.stageCoins.innerHTML = '';
  elements.stageLines.innerHTML = '';
}

function formatDateShort(calendar) {
  const date = calendar.date;
  const shifted = new Date(date.getTime() + 8 * 3600000);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  const hour = String(shifted.getUTCHours()).padStart(2, '0');
  const minute = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${year}.${month}.${day} ${hour}:${minute}`;
}

function renderCalendar(chart) {
  const calendar = chart.calendar;
  const items = [
    { label: '起卦时间', value: formatDateShort(calendar), note: `${calendar.hourGanZhi}时 · 北京时间` },
    { label: '年柱', value: calendar.yearGanZhi, note: '立春换年' },
    { label: '月建', value: calendar.monthGanZhi, note: `${calendar.monthBranch}月 · ${calendar.monthElement}` },
    { label: '日辰', value: calendar.dayGanZhi, note: `${calendar.dayBranch}日 · ${calendar.dayElement}` },
    { label: '旬空', value: calendar.xunKong.join(''), note: calendar.xun },
    { label: '六神起', value: calendar.spiritStartSpirit, note: `${calendar.dayGanZhi}日起` },
  ];
  elements.calendarStrip.innerHTML = items.map((item) => `
    <div class="calendar-item">
      <span>${item.label}</span>
      <strong>${escapeHtml(item.value)}</strong>
      <small>${escapeHtml(item.note)}</small>
    </div>
  `).join('');
}

function renderSummary(chart) {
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
}

function renderMeiHuaCalendar(meiHua) {
  const lunar = meiHua.lunar;
  const numbers = meiHua.numbers;
  const items = [
    { label: '起卦时间', value: formatDateShort(meiHua.calendar), note: `${meiHua.calendar.hourBranch}时 · 北京时间` },
    { label: '农历', value: lunar.text, note: `${lunar.yearName || meiHua.calendar.yearGanZhi}年` },
    { label: '年支', value: meiHua.yearBranch, note: `年支数 ${numbers.year}` },
    { label: '农历月', value: lunar.monthName, note: `月数 ${numbers.month}` },
    { label: '农历日', value: lunar.dayName, note: `日数 ${numbers.day}` },
    { label: '时辰', value: `${meiHua.calendar.hourBranch}时`, note: `时支数 ${numbers.hour}` },
  ];
  elements.calendarStrip.innerHTML = items.map((item) => `
    <div class="calendar-item">
      <span>${item.label}</span>
      <strong>${escapeHtml(item.value)}</strong>
      <small>${escapeHtml(item.note)}</small>
    </div>
  `).join('');
}

function renderMeiHuaSummary(meiHua) {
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
}

function renderXiaoLiuRenCalendar(xiaoLiuRen) {
  const lunar = xiaoLiuRen.lunar;
  const calendar = xiaoLiuRen.calendar;
  const final = xiaoLiuRen.finalPalace;
  const items = [
    { label: '起卦时间', value: formatDateShort(calendar), note: `${calendar.hourBranch}时 · 北京时间` },
    { label: '农历', value: lunar.text, note: `${lunar.yearName || calendar.yearGanZhi}年` },
    { label: '月宫', value: xiaoLiuRen.steps[0].palace.name, note: `${xiaoLiuRen.steps[0].text}起` },
    { label: '日宫', value: xiaoLiuRen.steps[1].palace.name, note: xiaoLiuRen.steps[1].text },
    { label: '时宫', value: xiaoLiuRen.steps[2].palace.name, note: `${xiaoLiuRen.steps[2].text} · 最终` },
    { label: '落宫', value: final.element, note: `${final.spirit} · ${final.level}` },
  ];
  elements.calendarStrip.innerHTML = items.map((item) => `
    <div class="calendar-item">
      <span>${item.label}</span>
      <strong>${escapeHtml(item.value)}</strong>
      <small>${escapeHtml(item.note)}</small>
    </div>
  `).join('');
}

function renderXiaoLiuRenSummary(xiaoLiuRen) {
  const final = xiaoLiuRen.finalPalace;
  const path = xiaoLiuRen.steps.map((step) => `${step.label}${step.palace.name}`).join(' → ');
  elements.oracleSummary.innerHTML = `
    <div class="summary-side">
      <p>小六壬 · 月日时落宫</p>
      <h3>${escapeHtml(path)}</h3>
      <small>${escapeHtml(xiaoLiuRen.lunar.text)} · ${escapeHtml(xiaoLiuRen.calendar.hourBranch)}时 · 不消耗随机数</small>
    </div>
    <div class="summary-arrow" aria-hidden="true"><span>→</span></div>
    <div class="summary-side">
      <p>最终宫位</p>
      <h3>${escapeHtml(final.name)}</h3>
      <small>${escapeHtml(final.element)} · ${escapeHtml(final.spirit)} · ${escapeHtml(final.level)} · ${escapeHtml(final.keywords.join(' / '))}</small>
    </div>
  `;
}

function renderDaLiuRenCalendar(daLiuRen) {
  const calendar = daLiuRen.calendar;
  const items = [
    { label: '起课时间', value: formatDateShort(calendar), note: `${calendar.hourBranch}时 · 北京时间` },
    { label: '月将', value: `${daLiuRen.monthGeneral.branch}将${daLiuRen.monthGeneral.name}`, note: `${daLiuRen.monthGeneral.term}后` },
    { label: '日柱', value: calendar.dayGanZhi, note: `日干${daLiuRen.dayStem}寄${daLiuRen.lodge}` },
    { label: '占时', value: `${calendar.hourBranch}时`, note: `天盘${daLiuRen.monthGeneral.branch}加${calendar.hourBranch}` },
    { label: '贵人', value: `${daLiuRen.generals.nobleBranch} · ${daLiuRen.generals.directionLabel}`, note: `${daLiuRen.generals.dayNight}占 · 临${daLiuRen.generals.nobleEarth}` },
    { label: '旬空', value: daLiuRen.xunKong.join(''), note: `${calendar.xun} · 驿马${daLiuRen.yima}` },
  ];
  elements.calendarStrip.innerHTML = items.map((item) => `
    <div class="calendar-item">
      <span>${item.label}</span>
      <strong>${escapeHtml(item.value)}</strong>
      <small>${escapeHtml(item.note)}</small>
    </div>
  `).join('');
}

function renderDaLiuRenSummary(daLiuRen) {
  const t = daLiuRen.transmissions;
  const initial = t.list[0];
  elements.oracleSummary.innerHTML = `
    <div class="summary-side">
      <p>大六壬 · ${escapeHtml(daLiuRen.monthGeneral.branch)}将${escapeHtml(daLiuRen.monthGeneral.name)}加${escapeHtml(daLiuRen.calendar.hourBranch)}时</p>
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

function yaoMark(yinYang, moving, extraClass = '') {
  const kind = yinYang === '阳' ? 'yang' : 'yin';
  const movingClass = moving ? ' moving' : '';
  return `
    <span class="yao-mark ${extraClass}${movingClass}">
      <span class="yao-bar ${kind}"></span>
      ${moving ? `<span class="moving-marker" aria-label="动爻">${kind === 'yang' ? '○' : '×'}</span>` : ''}
    </span>
  `;
}

function renderHidden(hiddenLines) {
  if (!hiddenLines.length) return '<span class="changed-empty">—</span>';
  return hiddenLines.map((hidden) => `
    <span class="hidden-line">
      <span>伏</span>
      <strong>${escapeHtml(hidden.ganZhi)}</strong>
      <em>${escapeHtml(hidden.element)}</em>
      <span>${escapeHtml(hidden.relative)}</span>
    </span>
  `).join('');
}

function renderTags(line) {
  const tags = [];
  if (line.void) tags.push('<span class="tag void">空</span>');
  if (line.monthBreak) tags.push('<span class="tag break">月破</span>');
  else if (line.dayClash) tags.push('<span class="tag">日冲</span>');
  return tags.length ? `<div class="line-tags">${tags.join('')}</div>` : '';
}

function renderChanged(line) {
  if (!line.changed) return '<span class="changed-empty">静</span>';
  return `
    <div class="changed-content">
      ${yaoMark(line.changed.yinYang, false, 'changed-yao')}
      <div>
        <div class="line-copy">
          <span class="relative-name">${escapeHtml(line.changed.relative)}</span>
          <span class="ganzhi">${escapeHtml(line.changed.ganZhi)} <small>${escapeHtml(line.changed.element)}</small></span>
        </div>
      </div>
    </div>
  `;
}

function renderChart(chart) {
  const rows = [...chart.main.lines].reverse().map((line) => {
    const shiYing = line.isShi ? '<span class="shiying-mark shi">世</span>' : line.isYing ? '<span class="shiying-mark">应</span>' : '';
    return `
      <div class="chart-row">
        <div class="chart-cell spirit-cell">${escapeHtml(line.spirit)}</div>
        <div class="chart-cell hidden-cell">${renderHidden(line.hidden)}</div>
        <div class="chart-cell main-cell">
          ${yaoMark(line.yinYang, Boolean(line.changed))}
          <div class="line-info">
            <div class="line-copy">
              <span class="relative-name">${escapeHtml(line.relative)}</span>
              <span class="ganzhi">${escapeHtml(line.ganZhi)} <small>${escapeHtml(line.element)}</small></span>
            </div>
            ${renderTags(line)}
          </div>
        </div>
        <div class="chart-cell shiying-cell">${shiYing}</div>
        <div class="chart-cell changed-cell">${renderChanged(line)}</div>
      </div>
    `;
  }).join('');

  elements.chart.innerHTML = `
    <div class="chart-inner">
      <div class="chart-columns">
        <div>六神</div><div>伏神</div><div>本卦 · ${escapeHtml(chart.main.name)}</div><div>世应</div><div>变卦 · ${escapeHtml(chart.changed ? chart.changed.name : '无')}</div>
      </div>
      ${rows}
    </div>
  `;
}

function renderMeiHuaHex(label, hexagram) {
  return `
    <div class="meihua-side">
      <p>${label}</p>
      <h3>${escapeHtml(hexagram.name)}</h3>
      <small>上${escapeHtml(hexagram.upper.name)} ${hexagram.upper.symbol} · 下${escapeHtml(hexagram.lower.name)} ${hexagram.lower.symbol}</small>
    </div>
  `;
}

function renderMeiHua(meiHua) {
  if (!meiHua || meiHua.error) {
    elements.meiHuaCard.innerHTML = `
      <div class="meihua-card">
        <div class="chart-heading">
          <div><p class="mini-title">梅花易数 · 时间起卦</p><p>${meiHua?.error ? escapeHtml(meiHua.error) : '本次未能生成梅花卦象。'}</p></div>
        </div>
      </div>
    `;
    return;
  }

  const n = meiHua.numbers;
  const lunar = meiHua.lunar;
  const relation = meiHua.relation;
  const changedRelation = meiHua.changedRelation;

  elements.meiHuaCard.innerHTML = `
    <div class="meihua-card">
      <div class="chart-heading">
        <div>
          <p class="mini-title">梅花易数 · 时间起卦</p>
          <p>以同一问事时刻的农历年、月、日、时定上下卦；动爻所在为用，另一卦为体。</p>
        </div>
        <div class="meihua-badge">同问同刻</div>
      </div>

      <div class="meihua-triad">
        ${renderMeiHuaHex('本卦', meiHua.main)}
        <div class="meihua-arrow" aria-hidden="true"><span>→</span></div>
        ${renderMeiHuaHex('互卦', meiHua.mutual)}
        <div class="meihua-arrow" aria-hidden="true"><span>→</span></div>
        ${renderMeiHuaHex('变卦', meiHua.changed)}
      </div>

      <div class="meihua-details">
        <div class="meihua-detail">
          <span>起卦数</span>
          <strong>年${n.year} + 月${n.month} + 日${n.day} = ${n.upperSum}</strong>
          <small>${n.upperSum} ÷ 8 余 ${n.upperRemainder} → ${escapeHtml(meiHua.upperTrigram.name)}${n.upper}；加时${n.hour} = ${n.lowerSum} → ${escapeHtml(meiHua.lowerTrigram.name)}${n.lower}</small>
        </div>
        <div class="meihua-detail">
          <span>动爻</span>
          <strong>${escapeHtml(meiHua.movingLabel)}</strong>
          <small>${n.lowerSum} ÷ 6 余 ${n.movingRemainder} → ${n.moving}</small>
        </div>
        <div class="meihua-detail">
          <span>体用</span>
          <strong>体${escapeHtml(meiHua.body.name)}${escapeHtml(meiHua.body.element)} · 用${escapeHtml(meiHua.use.name)}${escapeHtml(meiHua.use.element)}</strong>
          <small class="relation-${relation.tone}">${escapeHtml(relation.type)} · ${escapeHtml(relation.description)}</small>
        </div>
        <div class="meihua-detail">
          <span>农历</span>
          <strong>${escapeHtml(lunar.text)} · ${escapeHtml(meiHua.calendar.hourBranch)}时</strong>
          <small>${escapeHtml(lunar.yearName || meiHua.calendar.yearGanZhi)}年 · 梅花时间起卦</small>
        </div>
      </div>

      <div class="meihua-foot">
        <span>变卦体用：${escapeHtml(meiHua.changedBody.name)}${escapeHtml(meiHua.changedBody.element)} / ${escapeHtml(meiHua.changedUse.name)}${escapeHtml(meiHua.changedUse.element)} · ${escapeHtml(changedRelation.type)}</span>
        <span>梅花按同一问事时刻的时间起卦，不消耗随机数；同一历法规则下结果可复现。</span>
      </div>
    </div>
  `;
}

function renderXiaoLiuRen(xiaoLiuRen) {
  if (!xiaoLiuRen || xiaoLiuRen.error) {
    elements.xiaoliurenCard.innerHTML = `
      <div class="xiaoliuren-card">
        <div class="chart-heading">
          <div><p class="mini-title">小六壬 · 农历月日时</p><p>${xiaoLiuRen?.error ? escapeHtml(xiaoLiuRen.error) : '本次未能生成小六壬课象。'}</p></div>
        </div>
      </div>
    `;
    return;
  }

  const final = xiaoLiuRen.finalPalace;
  const steps = xiaoLiuRen.steps.map((step, index) => `
    <div class="xlr-step">
      <span>${step.label}起</span>
      <strong>${escapeHtml(step.text)} · 第 ${step.number}</strong>
      <h3>${escapeHtml(step.palace.name)}</h3>
    </div>
    ${index < xiaoLiuRen.steps.length - 1 ? '<div class="xlr-arrow" aria-hidden="true"><span>→</span></div>' : ''}
  `).join('');
  const palaces = xiaoLiuRen.palaces.map((palace) => `
    <div class="xlr-palace${palace.id === final.id ? ' active' : ''}">
      <strong>${escapeHtml(palace.name)}</strong>
      <small>${escapeHtml(palace.element)} · ${escapeHtml(palace.spirit)}</small>
    </div>
  `).join('');

  elements.xiaoliurenCard.innerHTML = `
    <div class="xiaoliuren-card">
      <div class="chart-heading">
        <div>
          <p class="mini-title">小六壬 · 农历月日时</p>
          <p>从大安起，按农历月、日、时依次落宫；最终所得之宫为课象。</p>
        </div>
        <div class="meihua-badge">六宫定课</div>
      </div>

      <div class="xlr-flow">${steps}</div>

      <div class="xlr-result">
        <div class="xlr-result-main">
          <span>最终落宫</span>
          <h3>${escapeHtml(final.name)}</h3>
          <div class="xlr-meta">
            <span>${escapeHtml(final.element)}</span>
            <span>${escapeHtml(final.spirit)}</span>
          </div>
          <div class="xlr-level xlr-tone-${final.tone}">${escapeHtml(final.level)}</div>
        </div>
        <div class="xlr-result-copy">
          <span>宫位取象</span>
          <strong>${escapeHtml(final.name)} · ${escapeHtml(final.element)} · ${escapeHtml(final.spirit)}</strong>
          <div class="xlr-keywords">
            ${final.keywords.map((keyword) => `<span class="xlr-keyword">${escapeHtml(keyword)}</span>`).join('')}
          </div>
          <p>${escapeHtml(final.summary)}</p>
          <p class="xlr-advice">${escapeHtml(final.advice)}</p>
          <p class="xlr-verse">${escapeHtml(final.verse)}</p>
        </div>
      </div>

      <div class="xlr-palaces">${palaces}</div>

      <div class="xlr-foot">
        <span>${escapeHtml(xiaoLiuRen.summary.steps)}</span>
        <span>按农历月日时依次落宫，不消耗随机数；同一时刻结果固定。</span>
      </div>
    </div>
  `;
}

function renderDaLiuRen(daLiuRen) {
  if (!daLiuRen || !daLiuRen.transmissions?.initial) {
    elements.daLiuRenCard.innerHTML = `
      <div class="daliuren-card">
        <div class="chart-heading">
          <div><p class="mini-title">大六壬 · 月将加时</p><p>${daLiuRen?.error ? escapeHtml(daLiuRen.error) : '本次未能生成大六壬课式。'}</p></div>
        </div>
      </div>
    `;
    return;
  }

  const plate = daLiuRen.plate.map((cell) => `
    <div class="dlr-palace${cell.isDayBranch ? ' is-day-branch' : ''}${cell.isDayStemLodge ? ' is-lodge' : ''}">
      <span class="dlr-earth">${escapeHtml(cell.earth)}</span>
      <strong>${escapeHtml(cell.heaven)}</strong>
      <small>${escapeHtml(cell.general)}</small>
    </div>
  `).join('');

  const courses = daLiuRen.courses.map((course) => {
    const general = daLiuRen.generals.byBranch[course.upper];
    return `
      <div class="dlr-course">
        <span class="dlr-course-name">${escapeHtml(course.name)} · ${escapeHtml(course.kind)}</span>
        <strong>${escapeHtml(course.upper)}<small>${escapeHtml(course.upperElement)} · ${escapeHtml(course.upperRelative)} · ${escapeHtml(general)}</small></strong>
        <span class="dlr-course-lower">${escapeHtml(course.lowerKind)}：${escapeHtml(course.lowerDisplay)}</span>
        <em class="dlr-relation dlr-relation-${course.relation.tone}">${escapeHtml(course.relation.label)}</em>
      </div>
    `;
  }).join('');

  const transmissions = daLiuRen.transmissions.list.map((item, index) => `
    <div class="dlr-transmission">
      <span>${escapeHtml(item.label)}</span>
      <strong>${escapeHtml(item.branch)}</strong>
      <small>${escapeHtml(item.element)} · ${escapeHtml(item.relative)} · ${escapeHtml(item.general)}</small>
      <div class="dlr-tags">
        ${item.void ? '<span class="tag void">空</span>' : ''}
        ${item.yima ? '<span class="tag">驿马</span>' : ''}
      </div>
    </div>
    ${index < daLiuRen.transmissions.list.length - 1 ? '<div class="dlr-arrow" aria-hidden="true"><span>→</span></div>' : ''}
  `).join('');

  const steps = daLiuRen.steps.map((step) => `
    <li>
      <strong>${escapeHtml(step.title)}</strong>
      <p>${escapeHtml(step.detail)}</p>
    </li>
  `).join('');

  elements.daLiuRenCard.innerHTML = `
    <div class="daliuren-card">
      <div class="chart-heading">
        <div>
          <p class="mini-title">大六壬 · 月将加时</p>
          <p>以月将加占时立天地盘，取四课、发三传、布十二天将；每一步推演依据一并列出。</p>
        </div>
        <div class="meihua-badge">三式 · 壬</div>
      </div>

      <div class="dlr-meta">
        <span>四柱 <strong>${escapeHtml(daLiuRen.calendar.yearGanZhi)} ${escapeHtml(daLiuRen.calendar.monthGanZhi)} ${escapeHtml(daLiuRen.calendar.dayGanZhi)} ${escapeHtml(daLiuRen.calendar.hourGanZhi)}</strong></span>
        <span>月将 <strong>${escapeHtml(daLiuRen.monthGeneral.branch)}将${escapeHtml(daLiuRen.monthGeneral.name)}</strong></span>
        <span>占时 <strong>${escapeHtml(daLiuRen.calendar.hourBranch)}时</strong></span>
        <span>日干 <strong>${escapeHtml(daLiuRen.dayStem)} · 寄${escapeHtml(daLiuRen.lodge)}</strong></span>
        <span>日支 <strong>${escapeHtml(daLiuRen.dayBranch)}</strong></span>
        <span>贵人 <strong>${escapeHtml(daLiuRen.generals.dayNight)}贵${escapeHtml(daLiuRen.generals.nobleBranch)} · ${escapeHtml(daLiuRen.generals.directionLabel)}</strong></span>
      </div>

      <div class="dlr-plate" aria-label="天地盘十二宫">${plate}</div>

      <div class="dlr-grid">
        <section class="dlr-section">
          <h3>四课</h3>
          <div class="dlr-courses">${courses}</div>
        </section>
        <section class="dlr-section">
          <h3>三传</h3>
          <div class="dlr-transmissions">${transmissions}</div>
          <p class="dlr-method"><strong>${escapeHtml(daLiuRen.transmissions.rule)} · ${escapeHtml(daLiuRen.transmissions.method)}</strong>　${escapeHtml(daLiuRen.transmissions.note)}</p>
        </section>
      </div>

      <div class="dlr-trace">
        <h3>推演过程</h3>
        <ol class="dlr-steps">${steps}</ol>
      </div>
    </div>
  `;
}

function renderProvenance(chart) {
  const source = chart.randomSource;
  if (!source) {
    elements.provenance.innerHTML = '';
    return;
  }
  const sourceStamps = {
    system: '六爻 · 系统随机',
    manual: '六爻 · 实体掷币',
    randomorg: '六爻 · 大气噪声',
  };
  const bits = (source.bits || '').match(/.{3}/g)?.join(' ') || source.bits;
  const digest = source.digest ? `SHA-256 ${source.digest}` : '未计算摘要';
  elements.provenance.innerHTML = `
    <div class="source-stamp">${escapeHtml(sourceStamps[source.source] || '六爻 · 随机来源')}</div>
    <div class="provenance-main">
      <strong>${escapeHtml(source.provider)}</strong>
      <p>${escapeHtml(source.description)}</p>
      <p>${escapeHtml(digest)}</p>
    </div>
    <div class="provenance-bits" title="按初爻至上爻，每次三枚铜钱">${escapeHtml(bits)}</div>
  `;
}

function renderTossDetail(chart) {
  elements.tossDetail.innerHTML = `
    <details>
      <summary>六爻六次投掷明细 · 背为 3，字为 2</summary>
      <div class="toss-grid">
        ${chart.tosses.map((toss) => `
          <div class="toss-item">
            <span>${lineName(toss.position)}${toss.changing ? ' · 动' : ''}</span>
            <strong>${toss.coinLabels.map(escapeHtml).join(' ')}</strong>
            <small>${escapeHtml(formatLineType(toss))}</small>
          </div>
        `).join('')}
      </div>
    </details>
  `;
}

function renderResult({ chart = null, meiHua = null, xiaoLiuRen = null, daLiuRen = null }) {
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
  const question = questionText ? `<span class="reading-question">问：${escapeHtml(questionText)}</span>` : '';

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

  const metaParts = [];
  if (chart) {
    const pillars = `四柱 ${calendar.yearGanZhi} ${calendar.monthGanZhi} ${calendar.dayGanZhi} ${calendar.hourGanZhi}`;
    metaParts.push(`六爻 · 纳甲 <span class="meta-divider">/</span> ${escapeHtml(chart.main.palace.name)} · ${chart.main.palace.element} · ${escapeHtml(chart.main.palace.generationName)} <span class="meta-divider">/</span> ${escapeHtml(pillars)}`);
  }
  if (meiHuaResult) {
    metaParts.push(`梅花 · 时间起卦 <span class="meta-divider">/</span> ${escapeHtml(meiHuaResult.lunar.text)} ${escapeHtml(meiHuaResult.calendar.hourBranch)}时 <span class="meta-divider">/</span> ${escapeHtml(meiHuaResult.movingLabel)} · 体${escapeHtml(meiHuaResult.body.name)}${escapeHtml(meiHuaResult.body.element)}用${escapeHtml(meiHuaResult.use.name)}${escapeHtml(meiHuaResult.use.element)} · ${escapeHtml(meiHuaResult.relation.type)}`);
  }
  if (xiaoLiuRenResult) {
    const path = xiaoLiuRenResult.steps.map((step) => `${step.label}${step.palace.name}`).join(' → ');
    metaParts.push(`小六壬 · 月日时 <span class="meta-divider">/</span> ${escapeHtml(xiaoLiuRenResult.lunar.text)} ${escapeHtml(xiaoLiuRenResult.calendar.hourBranch)}时 <span class="meta-divider">/</span> ${escapeHtml(path)} · ${escapeHtml(xiaoLiuRenResult.finalPalace.element)} · ${escapeHtml(xiaoLiuRenResult.finalPalace.level)}`);
  }
  if (daLiuRenResult) {
    const t = daLiuRenResult.transmissions;
    metaParts.push(`大六壬 · 月将加时 <span class="meta-divider">/</span> ${escapeHtml(daLiuRenResult.monthGeneral.branch)}将${escapeHtml(daLiuRenResult.monthGeneral.name)}加${escapeHtml(daLiuRenResult.calendar.hourBranch)}时 <span class="meta-divider">/</span> ${escapeHtml(t.initial)} → ${escapeHtml(t.middle)} → ${escapeHtml(t.final)} · ${escapeHtml(t.method)}`);
  }
  elements.readingMeta.innerHTML = `${metaParts.join(' <span class="meta-divider">/</span> ')} ${question}`;

  if (chart) renderCalendar(chart);
  else if (meiHuaResult) renderMeiHuaCalendar(meiHuaResult);
  else if (xiaoLiuRenResult) renderXiaoLiuRenCalendar(xiaoLiuRenResult);
  else renderDaLiuRenCalendar(daLiuRenResult);

  if (chart) renderSummary(chart);
  else if (meiHuaResult) renderMeiHuaSummary(meiHuaResult);
  else if (xiaoLiuRenResult) renderXiaoLiuRenSummary(xiaoLiuRenResult);
  else renderDaLiuRenSummary(daLiuRenResult);

  elements.liuyaoCard.hidden = !chart;
  if (chart) {
    renderChart(chart);
    renderProvenance(chart);
    renderTossDetail(chart);
  } else {
    elements.chart.innerHTML = '';
    elements.provenance.innerHTML = '';
    elements.tossDetail.innerHTML = '';
  }

  elements.meiHuaCard.hidden = !meiHua;
  if (meiHua) renderMeiHua(meiHua);
  else elements.meiHuaCard.innerHTML = '';

  elements.xiaoliurenCard.hidden = !xiaoLiuRen;
  if (xiaoLiuRen) renderXiaoLiuRen(xiaoLiuRen);
  else elements.xiaoliurenCard.innerHTML = '';

  elements.daLiuRenCard.hidden = !daLiuRen;
  if (daLiuRen) renderDaLiuRen(daLiuRen);
  else elements.daLiuRenCard.innerHTML = '';

  elements.result.hidden = false;
  requestAnimationFrame(() => elements.result.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' }));
}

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

  if (methods.liuyao && source === 'manual' && !elements.manualAttest.checked) {
    showError('请先核对六次实际掷币结果，并勾选确认。');
    return;
  }

  setBusy(true);
  try {
    const question = elements.question.value;
    const dateTime = elements.castTime.value;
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
        meiHua = createMeiHuaChart({ dateTime, question });
      } catch (error) {
        if (!methods.liuyao) throw error;
        meiHua = { error: error.message };
      }
    }

    if (methods.xiaoliuren) {
      try {
        xiaoLiuRen = createXiaoLiuRenChart({ dateTime, question });
      } catch (error) {
        if (!methods.liuyao && !methods.meihua) throw error;
        xiaoLiuRen = { error: error.message };
      }
    }

    if (methods.daliuren) {
      try {
        daLiuRen = createDaLiuRenChart({ dateTime, question });
      } catch (error) {
        if (!methods.liuyao && !methods.meihua && !methods.xiaoliuren) throw error;
        daLiuRen = { error: error.message };
      }
    }

    if (chart) await animateCast(chart.tosses);
    renderResult({ chart, meiHua, xiaoLiuRen, daLiuRen });
  } catch (error) {
    elements.castStage.hidden = true;
    showError(error.message || '起卦失败，请重试。');
  } finally {
    setBusy(false);
  }
}

function resetReading() {
  state.lastChart = null;
  state.lastMeiHua = null;
  state.lastXiaoLiuRen = null;
  state.lastDaLiuRen = null;
  state.lastCalendar = null;
  elements.result.hidden = true;
  elements.oracleSummary.innerHTML = '';
  elements.chart.innerHTML = '';
  elements.meiHuaCard.innerHTML = '';
  elements.xiaoliurenCard.innerHTML = '';
  elements.daLiuRenCard.innerHTML = '';
  elements.provenance.innerHTML = '';
  elements.tossDetail.innerHTML = '';
  elements.question.value = '';
  elements.castTime.value = nowBeijingInput();
  resetManual();
  clearError();
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  setTimeout(() => elements.question.focus(), 250);
}

function resultMode(chart, meiHua, xiaoLiuRen, daLiuRen) {
  const parts = [];
  if (chart) parts.push('六爻');
  if (meiHua?.main) parts.push('梅花');
  if (xiaoLiuRen?.finalPalace) parts.push('小六壬');
  if (daLiuRen?.transmissions?.initial) parts.push('大六壬');
  if (parts.length === 0) return '玄枢';
  if (parts.length === 1) return parts[0];
  if (parts.length === 3 && parts.join(':') === '六爻:梅花:小六壬') return '三法';
  if (parts.length === 2 && parts.join(':') === '六爻:梅花') return '双卦';
  return parts.join('');
}

function exportFileName(chart, meiHua, xiaoLiuRen, daLiuRen, calendar) {
  const mode = resultMode(chart, meiHua, xiaoLiuRen, daLiuRen);
  const dlr = daLiuRen?.transmissions;
  const names = [
    chart?.main?.name,
    meiHua?.main?.name,
    xiaoLiuRen?.finalPalace?.name,
    dlr ? `${dlr.initial}${dlr.middle}${dlr.final}` : null,
  ].filter(Boolean).join('_');
  const stamp = (calendar?.dateText || '').replace(/\D/g, '').slice(0, 12);
  return `玄枢${mode}_${names}_${stamp}.html`.replace(/[\\/:*?"<>|]/g, '-');
}

function buildExportHtml(chart, meiHua, xiaoLiuRen, daLiuRen, styles) {
  const exportedResult = elements.result.cloneNode(true);
  exportedResult.hidden = false;
  exportedResult.removeAttribute('id');
  exportedResult.querySelectorAll('.reading-actions').forEach((node) => node.remove());
  exportedResult.querySelectorAll('details').forEach((node) => {
    node.open = true;
  });

  const hasChart = Boolean(chart);
  const hasMeiHua = Boolean(meiHua?.main);
  const hasXiaoLiuRen = Boolean(xiaoLiuRen?.finalPalace);
  const hasDaLiuRen = Boolean(daLiuRen?.transmissions?.initial);
  const mode = resultMode(chart, meiHua, xiaoLiuRen, daLiuRen);
  const titleParts = [];
  if (hasChart) {
    titleParts.push(`六爻 ${chart.main.name}${chart.changed ? ` 之 ${chart.changed.name}` : ''}`);
  }
  if (hasMeiHua) {
    titleParts.push(`${hasChart ? '梅花 ' : ''}${meiHua.main.name} 之 ${meiHua.changed.name}`);
  }
  if (hasXiaoLiuRen) {
    titleParts.push(`${hasChart || hasMeiHua ? '小六壬 ' : ''}${xiaoLiuRen.finalPalace.name}`);
  }
  if (hasDaLiuRen) {
    const t = daLiuRen.transmissions;
    titleParts.push(`大六壬 ${t.initial} → ${t.middle} → ${t.final}`);
  }
  const title = `玄枢${mode} · ${titleParts.join(' / ')}`;
  const footerText = hasChart ? '随机取数 · 时间起课 · 本地排盘' : '时间起课 · 本地排盘';
  const exportedAt = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date());

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="generator" content="玄枢六爻梅花小六壬">
  <title>${escapeHtml(title)}</title>
  <style>${styles}
  .export-document .result { margin-top: 34px; }
  .export-document .reading-actions { display: none; }
  .export-document .export-footer-note { margin: 34px 0 0; padding-top: 18px; border-top: 1px solid var(--line); color: var(--ink-faint); font-family: var(--sans); font-size: 10px; text-align: center; }
  @media print {
    @page { size: A4; margin: 12mm; }
    body.export-document { background: #fff; }
    .export-document .site-header, .export-document .site-footer, .export-document .export-footer-note { display: none !important; }
    .export-document .shell { width: 100%; }
    .export-document .result { margin-top: 0; }
    .export-document .chart-inner { min-width: 0; }
  }
  </style>
</head>
<body class="export-document">
  <header class="site-header">
    <div class="brand">
      <span class="brand-seal" aria-hidden="true">易</span>
      <span class="brand-copy"><strong>玄枢</strong><small>六爻 · 梅花 · 小六壬 · 大六壬</small></span>
    </div>
    <div class="server-pill" data-state="online"><span class="server-dot" aria-hidden="true"></span><span>离线${mode}结果</span></div>
  </header>
  <main class="shell">
    ${exportedResult.outerHTML}
    <p class="export-footer-note">导出于 ${escapeHtml(exportedAt)} · 可用浏览器打印为 PDF</p>
  </main>
  <footer class="site-footer"><span>玄枢 · 六爻梅花小六壬大六壬</span><span>${escapeHtml(footerText)}</span></footer>
</body>
</html>`;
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

    const html = buildExportHtml(state.lastChart, state.lastMeiHua, state.lastXiaoLiuRen, state.lastDaLiuRen, styles);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = exportFileName(state.lastChart, state.lastMeiHua, state.lastXiaoLiuRen, state.lastDaLiuRen, state.lastCalendar);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    button.textContent = '已导出';
    setTimeout(() => {
      button.textContent = originalText;
    }, 1600);
  } catch (error) {
    showError(`导出失败：${error.message}`);
    button.textContent = originalText;
  } finally {
    button.disabled = false;
  }
}

function bindEvents() {
  elements.form.addEventListener('submit', handleSubmit);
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
  elements.sourceInputs.forEach((input) => input.addEventListener('change', syncSourceUi));
  elements.manualLines.addEventListener('click', (event) => {
    const button = event.target.closest('.coin-button');
    if (!button) return;
    toggleManualCoin(Number(button.dataset.position), Number(button.dataset.coin));
  });
  elements.manualAttest.addEventListener('change', updateSubmitState);
  elements.clearManual.addEventListener('click', resetManual);
  elements.resetButton.addEventListener('click', resetReading);
  elements.printButton.addEventListener('click', () => window.print());
  elements.exportButton.addEventListener('click', exportReading);
}

function init() {
  elements.castTime.value = nowBeijingInput();
  renderManualLines();
  activateMethodTab('yizhan');
  updateMethodUi();
  bindEvents();
  probeRandomOrgAvailability();
}

init();
