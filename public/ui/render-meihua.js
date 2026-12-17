import { elementClass, escapeHtml, renderMiniHexagram } from './dom.js';

function renderMeiHuaHex(label, hexagram, options = {}) {
  return `
    <div class="meihua-side">
      <p>${escapeHtml(label)}</p>
      ${renderMiniHexagram(hexagram.bits, options)}
      <h3>${escapeHtml(hexagram.name)}</h3>
      <small>上${escapeHtml(hexagram.upper.name)}${hexagram.upper.symbol}<em class="el-text ${elementClass(hexagram.upper.element)}">${escapeHtml(hexagram.upper.element)}</em> · 下${escapeHtml(hexagram.lower.name)}${hexagram.lower.symbol}<em class="el-text ${elementClass(hexagram.lower.element)}">${escapeHtml(hexagram.lower.element)}</em></small>
    </div>
  `;
}

export function renderMeiHuaCard(meiHua) {
  if (!meiHua || meiHua.error) {
    return `
      <div class="meihua-card">
        <div class="chart-heading">
          <div>
            <p class="mini-title">梅花易数 · 时间起卦</p>
            <p>${meiHua?.error ? escapeHtml(meiHua.error) : '本次未能生成梅花卦象。'}</p>
          </div>
        </div>
      </div>
    `;
  }

  const n = meiHua.numbers;
  const lunar = meiHua.lunar;
  const relation = meiHua.relation;
  const changedRelation = meiHua.changedRelation;
  const isNumberMode = meiHua.method === 'number';
  const hasThreeNums = Array.isArray(meiHua.inputNumbers) && meiHua.inputNumbers.length === 3;
  const bodyOnUpper = meiHua.body.position === '上';
  const mainTags = {
    movingPosition: meiHua.movingPosition,
    upperTag: bodyOnUpper ? '体' : '用',
    lowerTag: bodyOnUpper ? '用' : '体',
  };
  const changedTags = {
    movingPosition: meiHua.movingPosition,
    upperTag: bodyOnUpper ? '体' : '变',
    lowerTag: bodyOnUpper ? '变' : '体',
  };

  const headingSub = isNumberMode
    ? (hasThreeNums
      ? '以第一数定上卦、第二数定下卦、第三数定动爻；动爻所在为用，另一卦为体。'
      : '以第一数定上卦、第二数定下卦，两数之和加时支定动爻；动爻所在为用，另一卦为体。')
    : '以同一问事时刻的农历年、月、日、时定上下卦；动爻所在为用，另一卦为体。';

  const badgeText = isNumberMode ? (hasThreeNums ? '三数起卦' : '两数加时') : '同问同刻';

  const formulaStrong = isNumberMode
    ? `报数 ${meiHua.inputNumbers.join(' / ')}`
    : `年${n.year} + 月${n.month} + 日${n.day} = ${n.upperSum}`;

  const formulaSmall = isNumberMode
    ? `上卦 ${n.upperSum} ÷ 8 余 ${n.upperRemainder} → ${escapeHtml(meiHua.upperTrigram.name)}${n.upper}；下卦 ${n.lowerSum} ÷ 8 余 ${n.lowerRemainder} → ${escapeHtml(meiHua.lowerTrigram.name)}${n.lower}`
    : `${n.upperSum} ÷ 8 余 ${n.upperRemainder} → ${escapeHtml(meiHua.upperTrigram.name)}${n.upper}；加时${n.hour} = ${n.lowerSum} → ${escapeHtml(meiHua.lowerTrigram.name)}${n.lower}`;

  const movingBase = meiHua.movingBase ?? n.lowerSum;
  const movingFormula = isNumberMode
    ? (hasThreeNums
      ? `${movingBase} ÷ 6 余 ${n.movingRemainder} → 第 ${n.moving} 爻（${bodyOnUpper ? '下卦为用' : '上卦为用'}）`
      : `(${n.upperSum}+${n.lowerSum}+${meiHua.calendar.hourBranch}${n.hour})=${movingBase} ÷ 6 余 ${n.movingRemainder} → 第 ${n.moving} 爻`)
    : `${n.lowerSum} ÷ 6 余 ${n.movingRemainder} → 第 ${n.moving} 爻（${bodyOnUpper ? '下卦为用' : '上卦为用'}）`;

  const footRight = isNumberMode
    ? '梅花按报数起卦，适用于同一时辰连续分辨不同问事；相同报数结果可复现。'
    : '梅花按同一时刻时间起卦，不消耗随机数；同一历法规则下结果可复现。';

  return `
    <div class="meihua-card">
      <div class="chart-heading">
        <div>
          <p class="mini-title">${escapeHtml(meiHua.methodLabel || '梅花易数 · 时间起卦')}</p>
          <p>${headingSub}</p>
        </div>
        <div class="method-badge">${badgeText}</div>
      </div>

      <div class="meihua-triad">
        ${renderMeiHuaHex('本卦', meiHua.main, mainTags)}
        <div class="meihua-arrow" aria-hidden="true"><span>→</span></div>
        ${renderMeiHuaHex('互卦', meiHua.mutual)}
        <div class="meihua-arrow" aria-hidden="true"><span>→</span></div>
        ${renderMeiHuaHex('变卦', meiHua.changed, changedTags)}
      </div>

      <div class="meihua-details">
        <div class="meihua-detail">
          <span>起卦数式</span>
          <strong>${escapeHtml(formulaStrong)}</strong>
          <small>${formulaSmall}</small>
        </div>
        <div class="meihua-detail">
          <span>动爻定位</span>
          <strong>${escapeHtml(meiHua.movingLabel)}动</strong>
          <small>${movingFormula}</small>
        </div>
        <div class="meihua-detail">
          <span>本卦体用</span>
          <strong>体${escapeHtml(meiHua.body.name)}<em class="el-text ${elementClass(meiHua.body.element)}">${escapeHtml(meiHua.body.element)}</em> · 用${escapeHtml(meiHua.use.name)}<em class="el-text ${elementClass(meiHua.use.element)}">${escapeHtml(meiHua.use.element)}</em></strong>
          <small class="relation-${relation.tone}">${escapeHtml(relation.type)} · ${escapeHtml(relation.description)}</small>
        </div>
        <div class="meihua-detail">
          <span>农历时刻</span>
          <strong>${escapeHtml(lunar.text)} · ${escapeHtml(meiHua.calendar.hourBranch)}时</strong>
          <small>${escapeHtml(lunar.yearName || meiHua.calendar.yearGanZhi)}年 · ${isNumberMode ? '报数起卦参看旺衰' : '梅花时间起卦'}</small>
        </div>
      </div>

      <div class="meihua-foot">
        <span>变卦体用：体${escapeHtml(meiHua.changedBody.name)}${escapeHtml(meiHua.changedBody.element)} / 用${escapeHtml(meiHua.changedUse.name)}${escapeHtml(meiHua.changedUse.element)} · <strong class="relation-${changedRelation.tone}">${escapeHtml(changedRelation.type)}</strong></span>
        <span>${footRight}</span>
      </div>
    </div>
  `;
}
