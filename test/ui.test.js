import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createChart,
  createDaLiuRenChart,
  createMeiHuaChart,
  createXiaoLiuRenChart,
} from '../public/core.js';
import { escapeHtml, renderMiniHexagram } from '../public/ui/dom.js';
import { buildPlainTextSummary, exportFileName, resultMode } from '../public/ui/export.js';
import { renderLiuYaoChart } from '../public/ui/render-liuyao.js';
import { renderMeiHuaCard } from '../public/ui/render-meihua.js';
import { renderXiaoLiuRenCard } from '../public/ui/render-xiaoliuren.js';

const SAMPLE_TIME = '2026-11-02T16:01';
const SAMPLE_BITS = '111000101010110001';

test('escapeHtml 与六爻小卦象渲染正确', () => {
  assert.equal(escapeHtml('<script>"a&b"</script>'), '&lt;script&gt;&quot;a&amp;b&quot;&lt;/script&gt;');
  const hexHtml = renderMiniHexagram('111000', { movingPosition: 2, upperTag: '体', lowerTag: '用' });
  assert.match(hexHtml, /class="mini-hexagram"/);
  assert.match(hexHtml, /is-moving/);
  assert.match(hexHtml, />体</);
  assert.match(hexHtml, />用</);
});

test('六爻、梅花、小六壬渲染器输出完整结构且无内联 style', () => {
  const chart = createChart({ bits: SAMPLE_BITS, dateTime: SAMPLE_TIME, question: '测试问事' });
  const meiHua = createMeiHuaChart({ dateTime: SAMPLE_TIME, question: '测试问事' });
  const xlr = createXiaoLiuRenChart({ dateTime: SAMPLE_TIME, question: '测试问事' });

  const liuyaoHtml = renderLiuYaoChart(chart);
  assert.match(liuyaoHtml, /chart-trigram-split/);
  assert.match(liuyaoHtml, /pos-badge/);
  assert.doesNotMatch(liuyaoHtml, /\sstyle="/);

  const meiHuaHtml = renderMeiHuaCard(meiHua);
  assert.match(meiHuaHtml, /mini-hexagram/);
  assert.match(meiHuaHtml, /本卦体用/);
  assert.doesNotMatch(meiHuaHtml, /\sstyle="/);

  const xlrHtml = renderXiaoLiuRenCard(xlr);
  assert.match(xlrHtml, /xlr-palace-marks/);
  assert.match(xlrHtml, /最终落宫/);
  assert.doesNotMatch(xlrHtml, /\sstyle="/);
});

test('纯文本排盘摘要与导出文件名覆盖全部四法', () => {
  const chart = createChart({ bits: SAMPLE_BITS, dateTime: SAMPLE_TIME, question: '合作推进' });
  const meiHua = createMeiHuaChart({ dateTime: SAMPLE_TIME, question: '合作推进' });
  const xlr = createXiaoLiuRenChart({ dateTime: SAMPLE_TIME, question: '合作推进' });
  const dlr = createDaLiuRenChart({ dateTime: SAMPLE_TIME, question: '合作推进' });

  assert.equal(resultMode(chart, meiHua, null, null), '双卦');
  assert.equal(resultMode(chart, meiHua, xlr, null), '三法');
  assert.equal(resultMode(null, null, null, dlr), '大六壬');

  const fileName = exportFileName(chart, meiHua, xlr, dlr, chart.calendar);
  assert.match(fileName, /^玄枢六爻梅花小六壬大六壬_.*_202611021601\.html$/);

  const summary = buildPlainTextSummary({ chart, meiHua, xiaoLiuRen: xlr, daLiuRen: dlr });
  assert.match(summary, /所问之事：合作推进/);
  assert.match(summary, /## 六爻纳甲/);
  assert.match(summary, /## 梅花易数/);
  assert.match(summary, /## 小六壬/);
  assert.match(summary, /## 大六壬/);
});

test('报数与活时模式渲染与 Markdown 摘要标注准确', () => {
  const meiHua = createMeiHuaChart({ dateTime: SAMPLE_TIME, question: '方案B', numbers: [18, 37, 5] });
  const xlr = createXiaoLiuRenChart({ dateTime: SAMPLE_TIME, question: '方案B', numbers: [18, 37, 5] });
  const dlr = createDaLiuRenChart({ dateTime: SAMPLE_TIME, question: '方案B', livingNumber: 5 });

  const mhHtml = renderMeiHuaCard(meiHua);
  assert.match(mhHtml, /三数起卦/);
  assert.match(mhHtml, /报数 18 \/ 37 \/ 5/);

  const xlrHtml = renderXiaoLiuRenCard(xlr);
  assert.match(xlrHtml, /三数落宫/);
  assert.match(xlrHtml, /初数起/);

  const summary = buildPlainTextSummary({ meiHua, xiaoLiuRen: xlr, daLiuRen: dlr });
  assert.match(summary, /报数：18 \/ 37 \/ 5/);
  assert.match(summary, /活时辰时/);
});
