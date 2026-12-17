import { formatLineType, lineName } from '../core.js';
import { elementClass, escapeHtml, POSITION_CHARS, renderYaoMark } from './dom.js';

function renderHidden(hiddenLines) {
  if (!hiddenLines.length) return '<span class="changed-empty">—</span>';
  return hiddenLines.map((hidden) => `
    <span class="hidden-line">
      <span class="hidden-prefix">伏</span>
      <strong>${escapeHtml(hidden.ganZhi)}</strong>
      <em class="el-text ${elementClass(hidden.element)}">${escapeHtml(hidden.element)}</em>
      <span>${escapeHtml(hidden.relative)}</span>
      ${hidden.void ? '<span class="tag void">空</span>' : ''}
    </span>
  `).join('');
}

function renderTags(line) {
  const tags = [];
  if (line.void) tags.push('<span class="tag void">旬空</span>');
  if (line.monthBreak) tags.push('<span class="tag break">月破</span>');
  else if (line.dayClash) tags.push('<span class="tag clash">日冲</span>');
  return tags.length ? `<div class="line-tags">${tags.join('')}</div>` : '';
}

function renderChanged(line) {
  if (!line.changed) return '<span class="changed-empty">静</span>';
  return `
    <div class="changed-content">
      ${renderYaoMark(line.changed.yinYang, false, 'changed-yao')}
      <div class="line-info">
        <div class="line-copy">
          <span class="relative-name">${escapeHtml(line.changed.relative)}</span>
          <span class="ganzhi">${escapeHtml(line.changed.ganZhi)} <small class="el-text ${elementClass(line.changed.element)}">${escapeHtml(line.changed.element)}</small></span>
        </div>
      </div>
    </div>
  `;
}

export function renderLiuYaoChart(chart) {
  const upperName = `${chart.main.upper.name}${chart.main.upper.symbol} · 外卦`;
  const lowerName = `${chart.main.lower.name}${chart.main.lower.symbol} · 内卦`;

  const rows = [...chart.main.lines].reverse().map((line, visualIndex) => {
    const isMoving = Boolean(line.changed);
    const shiYing = line.isShi
      ? '<span class="shiying-mark shi">世</span>'
      : line.isYing
        ? '<span class="shiying-mark ying">应</span>'
        : '<span class="shiying-empty" aria-hidden="true">·</span>';
    const posLabel = POSITION_CHARS[line.position - 1];
    const trigramDivider = visualIndex === 3
      ? `<div class="chart-trigram-split"><span>${escapeHtml(upperName)}</span><span class="split-rule" aria-hidden="true"></span><span>${escapeHtml(lowerName)}</span></div>`
      : '';

    return `
      ${trigramDivider}
      <div class="chart-row${isMoving ? ' is-moving' : ''}${line.isShi ? ' is-shi' : ''}">
        <div class="chart-cell pos-cell"><span class="pos-badge">${posLabel}</span></div>
        <div class="chart-cell spirit-cell">${escapeHtml(line.spirit)}</div>
        <div class="chart-cell hidden-cell">${renderHidden(line.hidden)}</div>
        <div class="chart-cell main-cell">
          ${renderYaoMark(line.yinYang, isMoving)}
          <div class="line-info">
            <div class="line-copy">
              <span class="relative-name">${escapeHtml(line.relative)}</span>
              <span class="ganzhi">${escapeHtml(line.ganZhi)} <small class="el-text ${elementClass(line.element)}">${escapeHtml(line.element)}</small></span>
            </div>
            ${renderTags(line)}
          </div>
        </div>
        <div class="chart-cell shiying-cell">${shiYing}</div>
        <div class="chart-cell changed-cell">${renderChanged(line)}</div>
      </div>
    `;
  }).join('');

  return `
    <div class="chart-inner">
      <div class="chart-columns">
        <div>爻位</div>
        <div>六神</div>
        <div>伏神</div>
        <div>本卦 · ${escapeHtml(chart.main.name)}</div>
        <div>世应</div>
        <div>变卦 · ${escapeHtml(chart.changed ? chart.changed.name : '无变卦')}</div>
      </div>
      ${rows}
    </div>
  `;
}

export function renderProvenance(chart) {
  const source = chart?.randomSource;
  if (!source) return '';
  const sourceStamps = {
    system: '六爻 · 系统随机',
    manual: '六爻 · 实体掷币',
    randomorg: '六爻 · 大气噪声',
  };
  const bits = (source.bits || '').match(/.{3}/g)?.join(' ') || source.bits;
  const digest = source.digest ? `SHA-256 ${source.digest}` : '未计算摘要';
  return `
    <div class="source-stamp">${escapeHtml(sourceStamps[source.source] || '六爻 · 随机来源')}</div>
    <div class="provenance-main">
      <strong>${escapeHtml(source.provider)}</strong>
      <p>${escapeHtml(source.description)}</p>
      <p class="provenance-digest">${escapeHtml(digest)}</p>
    </div>
    <div class="provenance-bits" title="按初爻至上爻，每次三枚铜钱">${escapeHtml(bits)}</div>
  `;
}

export function renderTossDetail(chart) {
  if (!chart?.tosses?.length) return '';
  return `
    <details>
      <summary>六爻六次投掷明细 · 背为 3，字为 2</summary>
      <div class="toss-grid">
        ${chart.tosses.map((toss) => `
          <div class="toss-item${toss.changing ? ' is-changing' : ''}">
            <span>${lineName(toss.position)}${toss.changing ? ' · 动' : ''}</span>
            <strong>${toss.coinLabels.map(escapeHtml).join(' ')}</strong>
            <small>${escapeHtml(formatLineType(toss))}</small>
          </div>
        `).join('')}
      </div>
    </details>
  `;
}
