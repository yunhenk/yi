import { elementClass, escapeHtml } from './dom.js';

export function renderXiaoLiuRenCard(xiaoLiuRen) {
  if (!xiaoLiuRen || xiaoLiuRen.error) {
    return `
      <div class="xiaoliuren-card">
        <div class="chart-heading">
          <div>
            <p class="mini-title">小六壬 · 农历月日时</p>
            <p>${xiaoLiuRen?.error ? escapeHtml(xiaoLiuRen.error) : '本次未能生成小六壬课象。'}</p>
          </div>
        </div>
      </div>
    `;
  }

  const final = xiaoLiuRen.finalPalace;
  const isNumberMode = xiaoLiuRen.method === 'xiaoliuren-number';
  const stepMarkers = new Map();
  xiaoLiuRen.steps.forEach((step, idx) => {
    const list = stepMarkers.get(step.palace.id) || [];
    const shortMark = isNumberMode ? ['初', '中', '终'][idx] : step.label;
    list.push({ text: shortMark, isFinal: idx === 2 });
    stepMarkers.set(step.palace.id, list);
  });

  const steps = xiaoLiuRen.steps.map((step, index) => `
    <div class="xlr-step${index === 2 ? ' is-final' : ''}">
      <span>${escapeHtml(step.label)}起</span>
      <strong>${escapeHtml(step.text)}${isNumberMode ? '' : ` · 第 ${step.number}`}</strong>
      <h3>${escapeHtml(step.palace.name)}</h3>
    </div>
    ${index < xiaoLiuRen.steps.length - 1 ? '<div class="xlr-arrow" aria-hidden="true"><span>→</span></div>' : ''}
  `).join('');

  const palaces = xiaoLiuRen.palaces.map((palace) => {
    const markers = stepMarkers.get(palace.id) || [];
    const markerBadges = markers.length
      ? `<div class="xlr-palace-marks">${markers.map((m) => `<span class="xlr-mark${m.isFinal ? ' is-final' : ''}">${escapeHtml(m.text)}</span>`).join('')}</div>`
      : '';
    return `
      <div class="xlr-palace${palace.id === final.id ? ' active' : ''}${markers.length ? ' is-visited' : ''}">
        ${markerBadges}
        <strong>${escapeHtml(palace.name)}</strong>
        <small><em class="el-text ${elementClass(palace.element)}">${escapeHtml(palace.element)}</em> · ${escapeHtml(palace.spirit)}</small>
      </div>
    `;
  }).join('');

  return `
    <div class="xiaoliuren-card">
      <div class="chart-heading">
        <div>
          <p class="mini-title">${escapeHtml(xiaoLiuRen.methodLabel || '小六壬 · 农历月日时')}</p>
          <p>${isNumberMode ? '从大安起，按所报三数依次循环落宫；最终所得之宫为课象。' : '从大安起，按农历月、日、时依次落宫；最终所得之宫为课象。'}</p>
        </div>
        <div class="method-badge">${isNumberMode ? '三数落宫' : '六宫定课'}</div>
      </div>

      <div class="xlr-flow">${steps}</div>

      <div class="xlr-result">
        <div class="xlr-result-main">
          <span>最终落宫</span>
          <h3>${escapeHtml(final.name)}</h3>
          <div class="xlr-meta">
            <span class="el-text ${elementClass(final.element)}">${escapeHtml(final.element)}</span>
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

      <div class="xlr-palaces" aria-label="六宫掌诀轨迹">${palaces}</div>

      <div class="xlr-foot">
        <span>${escapeHtml(xiaoLiuRen.summary.steps)}</span>
        <span>${isNumberMode ? '按所报三数循环落宫，适用于同刻分辨多事；相同报数结果固定。' : '按农历月日时依次落宫，不消耗随机数；同一时刻结果固定。'}</span>
      </div>
    </div>
  `;
}
