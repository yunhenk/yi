import { escapeHtml, POSITION_CHARS } from './dom.js';

export function resultMode(chart, meiHua, xiaoLiuRen, daLiuRen) {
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

export function exportFileName(chart, meiHua, xiaoLiuRen, daLiuRen, calendar) {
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

export function buildPlainTextSummary({ chart = null, meiHua = null, xiaoLiuRen = null, daLiuRen = null, calendar = null }) {
  const cal = calendar || chart?.calendar || meiHua?.calendar || xiaoLiuRen?.calendar || daLiuRen?.calendar;
  const question = chart?.question || meiHua?.question || xiaoLiuRen?.question || daLiuRen?.question || '';
  const mode = resultMode(chart, meiHua, xiaoLiuRen, daLiuRen);
  const lines = [];

  lines.push(`# 玄枢${mode}排盘记录`);
  if (cal) {
    lines.push(`- 起卦时间：${cal.dateText}（北京时间）`);
    lines.push(`- 干支四柱：${cal.yearGanZhi}年 ${cal.monthGanZhi}月 ${cal.dayGanZhi}日 ${cal.hourGanZhi}时（旬空：${cal.xunKong.join('')}）`);
  }
  if (question) {
    lines.push(`- 所问之事：${question}`);
  }

  if (chart) {
    lines.push('');
    const title = chart.changed ? `${chart.main.name} 之 ${chart.changed.name}` : `${chart.main.name}（六爻皆静）`;
    lines.push(`## 六爻纳甲 · ${title}`);
    lines.push(`- 卦宫：${chart.main.palace.name}（${chart.main.palace.element} · ${chart.main.palace.generationName} · 世${POSITION_CHARS[chart.main.palace.shi - 1]}应${POSITION_CHARS[chart.main.palace.ying - 1]}）`);
    if (chart.randomSource) {
      lines.push(`- 随机来源：${chart.randomSource.provider}（${(chart.randomSource.bits || '').match(/.{3}/g)?.join(' ') || chart.randomSource.bits}）`);
    }
    lines.push('');
    lines.push('| 爻位 | 六神 | 伏神 | 本卦 | 世应 | 变卦 |');
    lines.push('| --- | --- | --- | --- | --- | --- |');
    for (const line of [...chart.main.lines].reverse()) {
      const pos = `${POSITION_CHARS[line.position - 1]}爻`;
      const hidden = line.hidden.length
        ? line.hidden.map((h) => `${h.relative}${h.ganZhi}${h.element}${h.void ? '(空)' : ''}`).join(' ')
        : '—';
      const mark = line.changed ? (line.yinYang === '阳' ? '○' : '×') : '';
      const flags = [line.void ? '空' : '', line.monthBreak ? '月破' : (line.dayClash ? '日冲' : '')].filter(Boolean).join('/');
      const mainText = `${line.relative}${line.ganZhi}${line.element}${mark ? ` ${mark}` : ''}${flags ? ` [${flags}]` : ''}`;
      const sy = line.isShi ? '世' : line.isYing ? '应' : '';
      const changedText = line.changed ? `${line.changed.relative}${line.changed.ganZhi}${line.changed.element}` : '静';
      lines.push(`| ${pos} | ${line.spirit} | ${hidden} | ${mainText} | ${sy} | ${changedText} |`);
    }
  }

  if (meiHua?.main) {
    lines.push('');
    lines.push(`## 梅花易数 · ${meiHua.main.name} → ${meiHua.mutual.name} → ${meiHua.changed.name}`);
    if (meiHua.method === 'number' && meiHua.inputNumbers) {
      lines.push(`- 起卦方式：${meiHua.methodLabel}（报数：${meiHua.inputNumbers.join(' / ')} · ${meiHua.movingLabel}动）`);
    } else {
      lines.push(`- 农历时刻：${meiHua.lunar.text} ${meiHua.calendar.hourBranch}时（${meiHua.movingLabel}动）`);
    }
    lines.push(`- 本卦体用：体${meiHua.body.name}${meiHua.body.element} / 用${meiHua.use.name}${meiHua.use.element}（${meiHua.relation.type} · ${meiHua.relation.description}）`);
    lines.push(`- 变卦体用：体${meiHua.changedBody.name}${meiHua.changedBody.element} / 用${meiHua.changedUse.name}${meiHua.changedUse.element}（${meiHua.changedRelation.type}）`);
  }

  if (xiaoLiuRen?.finalPalace) {
    const f = xiaoLiuRen.finalPalace;
    lines.push('');
    lines.push(`## 小六壬 · ${f.name}（${f.element} · ${f.spirit} · ${f.level}）`);
    if (xiaoLiuRen.method === 'xiaoliuren-number' && xiaoLiuRen.inputNumbers) {
      lines.push(`- 起课方式：${xiaoLiuRen.methodLabel}（报数：${xiaoLiuRen.inputNumbers.join(' / ')}）`);
    }
    lines.push(`- 落宫轨迹：${xiaoLiuRen.summary.steps}`);
    lines.push(`- 取象关键词：${f.keywords.join(' / ')}`);
    lines.push(`- 课象释义：${f.summary}`);
  }

  if (daLiuRen?.transmissions?.initial) {
    const t = daLiuRen.transmissions;
    const hourText = daLiuRen.isLivingHour ? `活时${daLiuRen.hourBranch}时（正时${daLiuRen.calendar.hourBranch}时）` : `${daLiuRen.hourBranch}时`;
    lines.push('');
    lines.push(`## 大六壬 · ${daLiuRen.monthGeneral.branch}将${daLiuRen.monthGeneral.name}加${hourText}（${t.method}）`);
    lines.push(`- 四课：${daLiuRen.courses.map((c) => `${c.name}${c.upper}/${c.lowerDisplay}(${c.relation.label})`).join(' · ')}`);
    lines.push(`- 三传：${t.list.map((x) => `${x.label}${x.branch}(${x.element}/${x.relative}/${x.general}${x.void ? '/空' : ''}${x.yima ? '/驿马' : ''})`).join(' → ')}`);
    lines.push(`- 贵人与神煞：${daLiuRen.generals.dayNight}贵${daLiuRen.generals.nobleBranch}（${daLiuRen.generals.directionLabel}）· 旬空${daLiuRen.xunKong.join('')} · 驿马${daLiuRen.yima}`);
  }

  return lines.join('\n');
}

export function buildExportHtml(resultElement, { chart, meiHua, xiaoLiuRen, daLiuRen }, styles) {
  const exportedResult = resultElement.cloneNode(true);
  exportedResult.hidden = false;
  exportedResult.removeAttribute('id');
  exportedResult.querySelectorAll('.reading-actions, .result-nav').forEach((node) => node.remove());
  exportedResult.querySelectorAll('details').forEach((node) => {
    node.open = true;
  });
  exportedResult.querySelectorAll('.dlr-playbar').forEach((node) => node.remove());
  exportedResult.querySelectorAll('.daliuren-card .is-hidden').forEach((node) => node.classList.remove('is-hidden'));
  exportedResult.querySelectorAll('.daliuren-card .is-reveal').forEach((node) => node.classList.remove('is-reveal'));
  exportedResult.querySelectorAll('[data-dlr-step-item]').forEach((node) => node.classList.remove('is-active'));
  exportedResult.querySelectorAll('.result-panel.is-filtered-out').forEach((node) => node.classList.remove('is-filtered-out'));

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
  <meta name="generator" content="玄枢六爻梅花小六壬大六壬">
  <title>${escapeHtml(title)}</title>
  <style>${styles}
  .export-document .result { margin-top: 28px; }
  .export-document .reading-actions, .export-document .result-nav { display: none !important; }
  .export-document .export-footer-note { margin: 32px 0 0; padding-top: 16px; border-top: 1px solid var(--line); color: var(--ink-faint); font-family: var(--sans); font-size: 11px; text-align: center; }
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
    <div class="server-pill" data-state="online"><span class="server-dot" aria-hidden="true"></span><span>离线${escapeHtml(mode)}结果</span></div>
  </header>
  <main class="shell">
    ${exportedResult.outerHTML}
    <p class="export-footer-note">导出于 ${escapeHtml(exportedAt)} · 可用浏览器打印为 PDF</p>
  </main>
  <footer class="site-footer"><span>玄枢 · 六爻梅花小六壬大六壬</span><span>${escapeHtml(footerText)}</span></footer>
</body>
</html>`;
}
