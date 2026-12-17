import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bitsFromCoins,
  bitsFromRandomBytes,
  branchElement,
  createChart,
  createChartFromCoins,
  createDaLiuRenChart,
  createMeiHuaChart,
  createXiaoLiuRenChart,
  getCalendarInfo,
  getHexagramByBits,
  getHexagramByName,
  relativeToPalace,
  tossesFromBits,
} from '../public/core.js';

const DAY = '2024-02-10T12:00';

test('六十四卦均可识别且卦名唯一', () => {
  const names = new Set();
  for (let value = 0; value < 64; value += 1) {
    const bits = value.toString(2).padStart(6, '0');
    const hexagram = getHexagramByBits(bits);
    assert.ok(hexagram.name, bits);
    assert.ok(hexagram.palace.name, hexagram.name);
    assert.match(hexagram.palace.element, /^[木火土金水]$/);
    names.add(hexagram.name);
  }
  assert.equal(names.size, 64);
});

test('铜钱背为 3、字为 2，四种爻值正确', () => {
  const tosses = tossesFromBits('111000110100101001');
  assert.deepEqual(tosses.map((toss) => toss.sum), [9, 6, 8, 7, 8, 7]);
  assert.deepEqual(tosses.map((toss) => toss.name), ['老阳', '老阴', '少阴', '少阳', '少阴', '少阳']);
  assert.deepEqual(tosses.map((toss) => toss.changing), [true, true, false, false, false, false]);
  assert.equal(bitsFromCoins(tosses.map((toss) => toss.coins)), '111000110100101001');
});

test('乾卦纳甲、六亲、世应与六神正确', () => {
  const chart = createChart({ bits: '1'.repeat(18), dateTime: DAY });
  assert.equal(chart.main.name, '乾为天');
  assert.equal(chart.main.palace.name, '乾宫');
  assert.equal(chart.main.palace.element, '金');
  assert.equal(chart.main.palace.generationName, '宫首');
  assert.deepEqual(chart.main.lines.map((line) => line.ganZhi), ['甲子', '甲寅', '甲辰', '壬午', '壬申', '壬戌']);
  assert.deepEqual(chart.main.lines.map((line) => line.relative), ['子孙', '妻财', '父母', '官鬼', '兄弟', '父母']);
  assert.deepEqual(chart.main.lines.map((line) => line.spirit), ['青龙', '朱雀', '勾陈', '腾蛇', '白虎', '玄武']);
  assert.equal(chart.main.lines[2].isYing, true);
  assert.equal(chart.main.lines[5].isShi, true);
  assert.equal(chart.changed.name, '坤为地');
  assert.deepEqual(chart.movingPositions, [1, 2, 3, 4, 5, 6]);
});

test('坤卦纳甲、六亲与全静卦处理正确', () => {
  const chart = createChart({ bits: '0'.repeat(18), dateTime: DAY });
  assert.equal(chart.main.name, '坤为地');
  assert.deepEqual(chart.main.lines.map((line) => line.ganZhi), ['乙未', '乙巳', '乙卯', '癸丑', '癸亥', '癸酉']);
  assert.deepEqual(chart.main.lines.map((line) => line.relative), ['兄弟', '父母', '官鬼', '兄弟', '妻财', '子孙']);
  assert.equal(chart.changed.name, '乾为天');

  const staticBits = '100100100100100100';
  const still = createChart({ bits: staticBits, dateTime: DAY });
  assert.equal(still.changedExists, false);
  assert.equal(still.changed, null);
  assert.deepEqual(still.movingPositions, []);
});

test('八宫归属与世应位置符合八宫卦序', () => {
  const cases = [
    ['天风姤', '011111', '乾宫', '一世', 1, 4],
    ['火地晋', '000101', '乾宫', '游魂', 4, 1],
    ['火天大有', '111101', '乾宫', '归魂', 3, 6],
    ['地水师', '010000', '坎宫', '归魂', 3, 6],
    ['山风蛊', '011001', '巽宫', '归魂', 3, 6],
  ];
  for (const [name, bits, palace, generation, shi, ying] of cases) {
    const hexagram = getHexagramByBits(bits);
    assert.equal(hexagram.name, name);
    assert.equal(hexagram.palace.name, palace);
    assert.equal(hexagram.palace.generationName, generation);
    assert.equal(hexagram.palace.shi, shi);
    assert.equal(hexagram.palace.ying, ying);
    assert.equal(getHexagramByName(name).bits, bits);
  }
});

test('六亲按本卦宫五行生克', () => {
  assert.equal(relativeToPalace('金', '金'), '兄弟');
  assert.equal(relativeToPalace('金', '土'), '父母');
  assert.equal(relativeToPalace('金', '水'), '子孙');
  assert.equal(relativeToPalace('金', '火'), '官鬼');
  assert.equal(relativeToPalace('金', '木'), '妻财');
  assert.equal(branchElement('寅'), '木');
});

test('伏神取本宫首卦中缺失的六亲', () => {
  const chart = createChart({ bits: '110100100100100100', dateTime: DAY });
  assert.equal(chart.main.name, '天风姤');
  const hidden = chart.main.lines.flatMap((line) => line.hidden.map((item) => ({ position: line.position, ...item })));
  assert.equal(hidden.length, 1);
  assert.equal(hidden[0].relative, '妻财');
  assert.equal(hidden[0].ganZhi, '甲寅');
  assert.equal(hidden[0].position, 2);
});

test('变爻纳甲按变卦取值，六亲仍以本卦宫为准', () => {
  const chart = createChart({ bits: '111111111111111111', dateTime: DAY });
  assert.equal(chart.main.name, '乾为天');
  assert.equal(chart.changed.name, '坤为地');
  assert.equal(chart.main.lines[0].changed.ganZhi, '乙未');
  assert.equal(chart.main.lines[0].changed.element, '土');
  assert.equal(chart.main.lines[0].changed.relative, '父母');
});

test('日柱、月建、旬空与六神起点正确', () => {
  const newYear = getCalendarInfo('2024-01-01T12:00');
  assert.equal(newYear.yearGanZhi, '癸卯');
  assert.equal(newYear.monthGanZhi, '甲子');
  assert.equal(newYear.dayGanZhi, '甲子');
  assert.deepEqual(newYear.xunKong, ['戌', '亥']);
  assert.equal(newYear.spiritStartSpirit, '青龙');

  const springFestival = getCalendarInfo(DAY);
  assert.equal(springFestival.yearGanZhi, '甲辰');
  assert.equal(springFestival.monthGanZhi, '丙寅');
  assert.equal(springFestival.dayGanZhi, '甲辰');
  assert.equal(springFestival.hourGanZhi, '庚午');
  assert.deepEqual(springFestival.xunKong, ['寅', '卯']);
});

test('立春换年换月与子初换日', () => {
  const beforeLichun = getCalendarInfo('2024-02-04T12:00');
  const afterLichun = getCalendarInfo('2024-02-04T20:00');
  assert.equal(beforeLichun.yearGanZhi, '癸卯');
  assert.equal(beforeLichun.monthGanZhi, '乙丑');
  assert.equal(afterLichun.yearGanZhi, '甲辰');
  assert.equal(afterLichun.monthGanZhi, '丙寅');

  const beforeZi = getCalendarInfo('2024-01-01T22:59');
  const afterZi = getCalendarInfo('2024-01-01T23:00');
  assert.equal(beforeZi.dayGanZhi, '甲子');
  assert.equal(afterZi.dayGanZhi, '乙丑');
  assert.equal(afterZi.hourGanZhi, '丙子');
});

test('手动铜钱结果可直接成卦', () => {
  const coins = [
    [1, 1, 1],
    [0, 0, 0],
    [1, 1, 0],
    [1, 0, 0],
    [1, 0, 1],
    [0, 0, 1],
  ];
  const chart = createChartFromCoins({ coinsByLine: coins, dateTime: DAY, question: '测试' });
  assert.equal(chart.question, '测试');
  assert.equal(chart.originalBits, '100101');
  assert.equal(chart.tosses[0].name, '老阳');
  assert.equal(chart.tosses[1].name, '老阴');
});

test('梅花时间起卦按农历年月日时定卦、动爻与体用', () => {
  const meiHua = createMeiHuaChart({ dateTime: '2026-11-02T15:34', question: '测试' });
  assert.equal(meiHua.lunar.text, '九月廿四');
  assert.deepEqual(meiHua.numbers, {
    year: 7,
    month: 9,
    day: 24,
    hour: 9,
    upperSum: 40,
    lowerSum: 49,
    upperRemainder: 0,
    lowerRemainder: 1,
    movingRemainder: 1,
    upper: 8,
    lower: 1,
    moving: 1,
  });
  assert.equal(meiHua.upperTrigram.name, '坤');
  assert.equal(meiHua.lowerTrigram.name, '乾');
  assert.equal(meiHua.main.name, '地天泰');
  assert.equal(meiHua.mutual.name, '雷泽归妹');
  assert.equal(meiHua.changed.name, '地风升');
  assert.equal(meiHua.movingLabel, '初爻');
  assert.equal(`${meiHua.body.name}${meiHua.body.element}`, '坤土');
  assert.equal(`${meiHua.use.name}${meiHua.use.element}`, '乾金');
  assert.equal(meiHua.relation.type, '体生用');
  assert.equal(meiHua.changedRelation.type, '用克体');
  assert.equal(meiHua.question, '测试');
});

test('梅花年支按农历年计算，不随立春提前换年', () => {
  const beforeLunarNewYear = createMeiHuaChart({ dateTime: '2024-02-09T12:00' });
  assert.equal(getCalendarInfo('2024-02-09T12:00').yearGanZhi, '甲辰');
  assert.equal(beforeLunarNewYear.lunar.yearName, '癸卯');
  assert.equal(beforeLunarNewYear.yearBranch, '卯');
  assert.equal(beforeLunarNewYear.numbers.year, 4);
  assert.equal(beforeLunarNewYear.main.name, '水风井');

  const afterLunarNewYear = createMeiHuaChart({ dateTime: '2024-02-10T12:00' });
  assert.equal(afterLunarNewYear.lunar.yearName, '甲辰');
  assert.equal(afterLunarNewYear.numbers.year, 5);
});

test('小六壬按农历月日时依次落宫', () => {
  const chart = createXiaoLiuRenChart({ dateTime: '2026-11-02T16:01', question: '测试' });
  assert.equal(chart.lunar.text, '九月廿四');
  assert.equal(chart.calendar.hourBranch, '申');
  assert.deepEqual(chart.steps.map((step) => step.palace.name), ['速喜', '留连', '赤口']);
  assert.equal(chart.finalPalace.name, '赤口');
  assert.equal(chart.finalPalace.element, '金');
  assert.equal(chart.finalPalace.level, '凶');
  assert.equal(chart.summary.steps, '月：九月落速喜 → 日：廿四落留连 → 时：申时落赤口');
  assert.equal(chart.question, '测试');
});

test('非 18 位随机数据会被拒绝', () => {
  assert.throws(() => tossesFromBits('0101'), /18 位/);
  assert.throws(() => getHexagramByBits('1111'), /6 位/);
  assert.throws(() => createChart({ bits: '2'.repeat(18), dateTime: DAY }), /18 位/);
});

test('系统随机字节可无损截取为 18 位', () => {
  const bytes = new Uint8Array([0b10101010, 0b11001100, 0b11110000]);
  assert.equal(bitsFromRandomBytes(bytes), '101010101100110011');
  assert.equal(bitsFromRandomBytes(bytes, 6), '101010');
  assert.throws(() => bitsFromRandomBytes(bytes, 25), /超出字节容量/);
  assert.throws(() => bitsFromRandomBytes([1, 2, 3]), /Uint8Array/);
});

test('大六壬月将按太阳黄经所过中气判定', () => {
  const cases = [
    ['2024-02-10T12:00', '子', '神后'],
    ['2024-03-21T08:00', '戌', '河魁'],
    ['2024-06-22T12:00', '未', '小吉'],
    ['2024-11-03T12:00', '卯', '太冲'],
  ];
  for (const [dateTime, branch, name] of cases) {
    const chart = createDaLiuRenChart({ dateTime });
    assert.equal(chart.monthGeneral.branch, branch, dateTime);
    assert.equal(chart.monthGeneral.name, name, dateTime);
  }
});

test('大六壬月将加占时立天地盘，十二神为地支全排列', () => {
  const chart = createDaLiuRenChart({ dateTime: '2024-02-10T12:00' });
  assert.equal(chart.monthGeneral.branch, '子');
  assert.equal(chart.calendar.hourBranch, '午');
  assert.equal(chart.plate.length, 12);
  assert.deepEqual(new Set(chart.plate.map((cell) => cell.heaven)).size, 12);
  const byEarth = Object.fromEntries(chart.plate.map((cell) => [cell.earth, cell.heaven]));
  // 子将加午时：地盘午上是子，地盘卯上是酉，地盘寅上是申。
  assert.equal(byEarth['午'], '子');
  assert.equal(byEarth['卯'], '酉');
  assert.equal(byEarth['寅'], '申');
});

test('大六壬四课取干上神、干阴神、支上神、支阴神', () => {
  const chart = createDaLiuRenChart({ dateTime: '2026-11-02T16:01' });
  assert.equal(chart.calendar.dayGanZhi, '庚辰');
  assert.equal(chart.monthGeneral.branch, '卯');
  assert.equal(chart.lodge, '申');
  assert.deepEqual(chart.courses.map((course) => course.upper), ['卯', '戌', '亥', '午']);
  assert.deepEqual(chart.courses.map((course) => course.relation.label), ['下贼上', '下贼上', '下贼上', '下贼上']);
  // 四课俱贼，取与日干庚（阳）相比者，再以涉害取用。
  assert.equal(chart.transmissions.rule, '贼克');
  assert.equal(chart.transmissions.method, '涉害');
  assert.deepEqual(
    [chart.transmissions.initial, chart.transmissions.middle, chart.transmissions.final],
    ['午', '丑', '申'],
  );
  assert.equal(chart.transmissions.list.length, 3);
});

test('大六壬昼夜贵人、顺逆布十二天将', () => {
  const day = createDaLiuRenChart({ dateTime: '2024-02-10T12:00' });
  assert.equal(day.generals.dayNight, '昼');
  assert.equal(day.generals.nobleBranch, '丑');
  assert.equal(day.generals.directionLabel, '逆布');
  assert.equal(day.generals.byBranch['丑'], '贵人');

  const night = createDaLiuRenChart({ dateTime: '2024-02-10T00:30' });
  assert.equal(night.generals.dayNight, '夜');
  assert.equal(night.generals.nobleBranch, '未');
  assert.equal(night.generals.byBranch['未'], '贵人');
  assert.equal(new Set(Object.values(night.generals.byBranch)).size, 12);
});

test('大六壬伏吟取刑、返吟取冲', () => {
  const fuyin = createDaLiuRenChart({ dateTime: '2024-02-10T00:30' });
  assert.equal(fuyin.transmissions.rule, '伏吟');
  assert.equal(fuyin.transmissions.method, '自任');
  assert.deepEqual(
    [fuyin.transmissions.initial, fuyin.transmissions.middle, fuyin.transmissions.final],
    ['寅', '巳', '申'],
  );

  const fanyin = createDaLiuRenChart({ dateTime: '2024-02-10T12:00' });
  assert.equal(fanyin.transmissions.rule, '返吟');
  assert.deepEqual(
    [fanyin.transmissions.initial, fanyin.transmissions.middle, fanyin.transmissions.final],
    ['寅', '申', '寅'],
  );
});

test('大六壬列出六步推演过程，且结果为确定性计算', () => {
  const first = createDaLiuRenChart({ dateTime: '2026-11-02T16:01', question: '测试' });
  const second = createDaLiuRenChart({ dateTime: '2026-11-02T16:01', question: '测试' });
  assert.equal(first.steps.length, 6);
  assert.deepEqual(first.steps.map((step) => step.key), ['calendar', 'plate', 'courses', 'transmissions', 'generals', 'shensha']);
  assert.deepEqual(first.steps.map((step) => step.short), ['定月将', '立天地盘', '起四课', '定三传', '布天将', '配神煞']);
  assert.ok(first.steps.every((step) => step.title && step.detail));
  assert.equal(first.question, '测试');
  assert.deepEqual(first.summary, second.summary);
  assert.deepEqual(first.plate, second.plate);
  assert.equal(first.transmissions.initial, second.transmissions.initial);
});

test('梅花报数起卦支持三数起卦与两数加时', () => {
  // 18 % 8 = 2 (兑), 37 % 8 = 5 (巽) -> 泽风大过; 5 % 6 = 5 -> 五爻动
  const three = createMeiHuaChart({ dateTime: '2026-12-17T21:20', numbers: [18, 37, 5] });
  assert.equal(three.method, 'number');
  assert.deepEqual(three.inputNumbers, [18, 37, 5]);
  assert.equal(three.upperTrigram.name, '兑');
  assert.equal(three.lowerTrigram.name, '巽');
  assert.equal(three.main.name, '泽风大过');
  assert.equal(three.movingPosition, 5);

  // 两数加时：21:20 为亥时 (12)；(18 + 37 + 12) = 67；67 % 6 = 1 -> 初爻动
  const two = createMeiHuaChart({ dateTime: '2026-12-17T21:20', numbers: [18, 37] });
  assert.equal(two.method, 'number');
  assert.deepEqual(two.inputNumbers, [18, 37]);
  assert.equal(two.main.name, '泽风大过');
  assert.equal(two.movingPosition, 1);

  assert.throws(() => createMeiHuaChart({ dateTime: '2026-12-17T21:20', numbers: [0, 5] }), /正整数/);
});

test('小六壬支持三数依次落宫', () => {
  // 18 -> (18-1)%6=5(空亡); 18+37-2=53 -> 53%6=5(空亡); 18+37+5-3=57 -> 57%6=3(赤口)
  const chart = createXiaoLiuRenChart({ dateTime: '2026-12-17T21:20', numbers: [18, 37, 5] });
  assert.equal(chart.method, 'xiaoliuren-number');
  assert.deepEqual(chart.inputNumbers, [18, 37, 5]);
  assert.deepEqual(chart.steps.map((s) => s.palace.name), ['空亡', '空亡', '赤口']);
  assert.equal(chart.finalPalace.name, '赤口');
});

test('大六壬支持活时起课（指定地支与报数换算）', () => {
  // 2026-12-17 21:20 正时为亥时（夜占）；改用活时午时（昼占）
  const byBranch = createDaLiuRenChart({ dateTime: '2026-12-17T21:20', hourBranch: '午' });
  assert.equal(byBranch.isLivingHour, true);
  assert.equal(byBranch.hourBranch, '午');
  assert.equal(byBranch.actualHourBranch, '亥');
  assert.equal(byBranch.generals.dayNight, '昼');
  const byEarth = Object.fromEntries(byBranch.plate.map((c) => [c.earth, c.heaven]));
  assert.equal(byEarth['午'], byBranch.monthGeneral.branch);

  // 报数 5 -> 辰时（第5支，昼占）
  const byNum = createDaLiuRenChart({ dateTime: '2026-12-17T21:20', livingNumber: 5 });
  assert.equal(byNum.isLivingHour, true);
  assert.equal(byNum.hourBranch, '辰');
  assert.equal(byNum.livingNumber, 5);
  assert.equal(byNum.generals.dayNight, '昼');
});
