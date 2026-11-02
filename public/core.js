export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
export const ELEMENTS = ['木', '火', '土', '金', '水'];
export const SPIRITS = ['青龙', '朱雀', '勾陈', '腾蛇', '白虎', '玄武'];
export const RELATIVES = ['父母', '兄弟', '子孙', '妻财', '官鬼'];

const STEM_ELEMENTS = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土',
  己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
};

const BRANCH_ELEMENTS = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
};

const GENERATES = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const CONTROLS = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

const TRIGRAMS = {
  qian: {
    name: '乾', symbol: '☰', nature: '天', bits: '111', element: '金',
    naJia: ['甲子', '甲寅', '甲辰', '壬午', '壬申', '壬戌'],
  },
  dui: {
    name: '兑', symbol: '☱', nature: '泽', bits: '110', element: '金',
    naJia: ['丁巳', '丁卯', '丁丑', '丁亥', '丁酉', '丁未'],
  },
  li: {
    name: '离', symbol: '☲', nature: '火', bits: '101', element: '火',
    naJia: ['己卯', '己丑', '己亥', '己酉', '己未', '己巳'],
  },
  zhen: {
    name: '震', symbol: '☳', nature: '雷', bits: '100', element: '木',
    naJia: ['庚子', '庚寅', '庚辰', '庚午', '庚申', '庚戌'],
  },
  xun: {
    name: '巽', symbol: '☴', nature: '风', bits: '011', element: '木',
    naJia: ['辛丑', '辛亥', '辛酉', '辛未', '辛巳', '辛卯'],
  },
  kan: {
    name: '坎', symbol: '☵', nature: '水', bits: '010', element: '水',
    naJia: ['戊寅', '戊辰', '戊午', '戊申', '戊戌', '戊子'],
  },
  gen: {
    name: '艮', symbol: '☶', nature: '山', bits: '001', element: '土',
    naJia: ['丙辰', '丙午', '丙申', '丙戌', '丙子', '丙寅'],
  },
  kun: {
    name: '坤', symbol: '☷', nature: '地', bits: '000', element: '土',
    naJia: ['乙未', '乙巳', '乙卯', '癸丑', '癸亥', '癸酉'],
  },
};

const HEXAGRAM_TABLE = {
  'qian:qian': '乾为天',
  'kun:kun': '坤为地',
  'zhen:kan': '水雷屯',
  'kan:gen': '山水蒙',
  'qian:kan': '水天需',
  'kan:qian': '天水讼',
  'kan:kun': '地水师',
  'kun:kan': '水地比',
  'qian:xun': '风天小畜',
  'dui:qian': '天泽履',
  'qian:kun': '地天泰',
  'kun:qian': '天地否',
  'li:qian': '天火同人',
  'qian:li': '火天大有',
  'gen:kun': '地山谦',
  'kun:zhen': '雷地豫',
  'zhen:dui': '泽雷随',
  'xun:gen': '山风蛊',
  'dui:kun': '地泽临',
  'kun:xun': '风地观',
  'zhen:li': '火雷噬嗑',
  'li:gen': '山火贲',
  'kun:gen': '山地剥',
  'zhen:kun': '地雷复',
  'zhen:qian': '天雷无妄',
  'qian:gen': '山天大畜',
  'zhen:gen': '山雷颐',
  'xun:dui': '泽风大过',
  'kan:kan': '坎为水',
  'li:li': '离为火',
  'gen:dui': '泽山咸',
  'xun:zhen': '雷风恒',
  'gen:qian': '天山遁',
  'qian:zhen': '雷天大壮',
  'kun:li': '火地晋',
  'li:kun': '地火明夷',
  'li:xun': '风火家人',
  'dui:li': '火泽睽',
  'gen:kan': '水山蹇',
  'kan:zhen': '雷水解',
  'dui:gen': '山泽损',
  'zhen:xun': '风雷益',
  'qian:dui': '泽天夬',
  'xun:qian': '天风姤',
  'kun:dui': '泽地萃',
  'xun:kun': '地风升',
  'kan:dui': '泽水困',
  'xun:kan': '水风井',
  'li:dui': '泽火革',
  'xun:li': '火风鼎',
  'zhen:zhen': '震为雷',
  'gen:gen': '艮为山',
  'gen:xun': '风山渐',
  'dui:zhen': '雷泽归妹',
  'li:zhen': '雷火丰',
  'gen:li': '火山旅',
  'xun:xun': '巽为风',
  'dui:dui': '兑为泽',
  'kan:xun': '风水涣',
  'dui:kan': '水泽节',
  'dui:xun': '风泽中孚',
  'gen:zhen': '雷山小过',
  'li:kan': '水火既济',
  'kan:li': '火水未济',
};

const PALACE_SEQUENCE = [
  { trigram: 'qian', element: '金', members: ['乾为天', '天风姤', '天山遁', '天地否', '风地观', '山地剥', '火地晋', '火天大有'] },
  { trigram: 'kan', element: '水', members: ['坎为水', '水泽节', '水雷屯', '水火既济', '泽火革', '雷火丰', '地火明夷', '地水师'] },
  { trigram: 'gen', element: '土', members: ['艮为山', '山火贲', '山天大畜', '山泽损', '火泽睽', '天泽履', '风泽中孚', '风山渐'] },
  { trigram: 'zhen', element: '木', members: ['震为雷', '雷地豫', '雷水解', '雷风恒', '地风升', '水风井', '泽风大过', '泽雷随'] },
  { trigram: 'xun', element: '木', members: ['巽为风', '风天小畜', '风火家人', '风雷益', '天雷无妄', '火雷噬嗑', '山雷颐', '山风蛊'] },
  { trigram: 'li', element: '火', members: ['离为火', '火山旅', '火风鼎', '火水未济', '山水蒙', '风水涣', '天水讼', '天火同人'] },
  { trigram: 'kun', element: '土', members: ['坤为地', '地雷复', '地泽临', '地天泰', '雷天大壮', '泽天夬', '水天需', '水地比'] },
  { trigram: 'dui', element: '金', members: ['兑为泽', '泽水困', '泽地萃', '泽山咸', '水山蹇', '地山谦', '雷山小过', '雷泽归妹'] },
];

const GENERATION_NAMES = ['宫首', '一世', '二世', '三世', '四世', '五世', '游魂', '归魂'];
const SHI_POSITIONS = [6, 1, 2, 3, 4, 5, 4, 3];
const YING_POSITIONS = [3, 4, 5, 6, 1, 2, 1, 6];

const TRIGRAM_BY_BITS = Object.fromEntries(Object.entries(TRIGRAMS).map(([id, trigram]) => [trigram.bits, id]));
const TRIGRAM_BY_NAME = Object.fromEntries(Object.entries(TRIGRAMS).map(([id, trigram]) => [trigram.name, id]));
const TRIGRAM_BY_NATURE = Object.fromEntries(Object.entries(TRIGRAMS).map(([id, trigram]) => [trigram.nature, id]));
const TRIGRAM_ID_BY_NUMBER = { 1: 'qian', 2: 'dui', 3: 'li', 4: 'zhen', 5: 'xun', 6: 'kan', 7: 'gen', 8: 'kun' };
const LUNAR_MONTH_NUMBERS = {
  正月: 1, 一月: 1, 二月: 2, 三月: 3, 四月: 4, 五月: 5, 六月: 6,
  七月: 7, 八月: 8, 九月: 9, 十月: 10, 十一月: 11, 冬月: 11, 十二月: 12, 腊月: 12,
};

const XIAO_LIU_REN_PALACES = [
  {
    id: 'daan', name: '大安', element: '木', spirit: '青龙', level: '吉', tone: 'auspicious',
    keywords: ['安定', '守成', '平顺'],
    summary: '主安稳、守成、缓进。事情基础尚可，不宜急躁，宜按既定节奏推进。',
    advice: '宜守正、稳进；先固本，再图远。',
    verse: '大安事事昌，求财在坤方；失物去不远，宅舍保安康。',
  },
  {
    id: 'liulian', name: '留连', element: '土', spirit: '腾蛇', level: '凶', tone: 'delay',
    keywords: ['拖延', '反复', '牵扯'],
    summary: '主拖延、反复、牵扯。事情一时难明，宜先理清关系和信息，不宜强推。',
    advice: '宜缓不宜急；先查清牵绊，再作决定。',
    verse: '留连事难成，求谋日未明；官事宜缓，去者未回程。',
  },
  {
    id: 'suxi', name: '速喜', element: '火', spirit: '朱雀', level: '吉', tone: 'swift',
    keywords: ['迅速', '喜讯', '行动'],
    summary: '主快速、喜讯、行动。机会来得快，宜及时响应，但也要防急于求成。',
    advice: '宜把握时机，速中求稳；先办紧要事。',
    verse: '速喜喜来临，求财向南行；行人信音至，官事有福德。',
  },
  {
    id: 'chikou', name: '赤口', element: '金', spirit: '白虎', level: '凶', tone: 'caution',
    keywords: ['口舌', '争执', '是非'],
    summary: '主口舌、争执、是非。宜慎言、留证据、避免正面冲突；涉及合同与沟通尤须留意。',
    advice: '宜慎言、缓表态；先核实，再交涉。',
    verse: '赤口主口舌，官非切要防；失物急去寻，行人有惊慌。',
  },
  {
    id: 'xiaoji', name: '小吉', element: '水', spirit: '玄武', level: '小吉', tone: 'support',
    keywords: ['和合', '小成', '贵人'],
    summary: '主和合、小成、贵人。宜合作、谈判、渐进推进，小而稳的成果可期。',
    advice: '宜借力、合作、渐进；不贪大，先取小成。',
    verse: '小吉最吉昌，路上好商量；行人立便至，交易甚是强。',
  },
  {
    id: 'kongwang', name: '空亡', element: '土', spirit: '勾陈', level: '大凶', tone: 'void',
    keywords: ['落空', '阻滞', '虚耗'],
    summary: '主落空、阻滞、信息不实。宜核实、暂缓、保留退路，不宜仅凭口头承诺行动。',
    advice: '宜核实、止损、留后手；未落实前不轻信。',
    verse: '空亡事不祥，阴人多乖张；求财无利益，行人有灾殃。',
  },
];

const PALACE_LOOKUP = new Map();
for (const palace of PALACE_SEQUENCE) {
  palace.members.forEach((name, generation) => {
    PALACE_LOOKUP.set(name, {
      name: `${TRIGRAMS[palace.trigram].name}宫`,
      trigram: palace.trigram,
      element: palace.element,
      generation,
      generationName: GENERATION_NAMES[generation],
      shi: SHI_POSITIONS[generation],
      ying: YING_POSITIONS[generation],
      pureName: palace.members[0],
    });
  });
}

const NAME_TO_KEY = new Map();
for (const [key, name] of Object.entries(HEXAGRAM_TABLE)) NAME_TO_KEY.set(name, key);

const CYCLE = Array.from({ length: 60 }, (_, index) => `${STEMS[index % 10]}${BRANCHES[index % 12]}`);

function mod(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

function normalizeDegrees(value) {
  return mod(value, 360);
}

function toRadians(value) {
  return value * Math.PI / 180;
}

export function relativeToPalace(palaceElement, lineElement) {
  if (palaceElement === lineElement) return '兄弟';
  if (GENERATES[lineElement] === palaceElement) return '父母';
  if (GENERATES[palaceElement] === lineElement) return '子孙';
  if (CONTROLS[lineElement] === palaceElement) return '官鬼';
  if (CONTROLS[palaceElement] === lineElement) return '妻财';
  throw new Error(`无法判断五行生克：${palaceElement} / ${lineElement}`);
}

export function branchElement(branch) {
  return BRANCH_ELEMENTS[branch];
}

export function stemElement(stem) {
  return STEM_ELEMENTS[stem];
}

export function getHexagramName(bits) {
  if (!/^[01]{6}$/.test(bits)) throw new Error('卦象必须由 6 位阴阳组成');
  const lower = TRIGRAM_BY_BITS[bits.slice(0, 3)];
  const upper = TRIGRAM_BY_BITS[bits.slice(3, 6)];
  return HEXAGRAM_TABLE[`${lower}:${upper}`];
}

export function getHexagramByBits(bits) {
  return makeHexagram(bits);
}

export function getHexagramByName(name) {
  const key = NAME_TO_KEY.get(name);
  if (!key) throw new Error(`未知卦名：${name}`);
  const [lower, upper] = key.split(':');
  return makeHexagram(TRIGRAMS[lower].bits + TRIGRAMS[upper].bits);
}

function makeHexagram(bits, options = {}) {
  if (!/^[01]{6}$/.test(bits)) throw new Error('卦象必须由 6 位阴阳组成');
  const lowerId = TRIGRAM_BY_BITS[bits.slice(0, 3)];
  const upperId = TRIGRAM_BY_BITS[bits.slice(3, 6)];
  const lower = TRIGRAMS[lowerId];
  const upper = TRIGRAMS[upperId];
  const name = HEXAGRAM_TABLE[`${lowerId}:${upperId}`];
  const palace = PALACE_LOOKUP.get(name);
  const relativeElement = options.relativeToElement || palace.element;

  const lines = bits.split('').map((bit, index) => {
    const ganZhi = index < 3 ? lower.naJia[index] : upper.naJia[index];
    const stem = ganZhi[0];
    const branch = ganZhi[1];
    const element = branchElement(branch);
    return {
      position: index + 1,
      yinYang: bit === '1' ? '阳' : '阴',
      bit: Number(bit),
      stem,
      branch,
      ganZhi,
      element,
      stemElement: stemElement(stem),
      relative: relativeToPalace(relativeElement, element),
      isShi: palace.shi === index + 1,
      isYing: palace.ying === index + 1,
    };
  });

  return {
    name,
    bits,
    lower: { id: lowerId, name: lower.name, nature: lower.nature, symbol: lower.symbol, bits: lower.bits, element: lower.element },
    upper: { id: upperId, name: upper.name, nature: upper.nature, symbol: upper.symbol, bits: upper.bits, element: upper.element },
    palace,
    lines,
  };
}

function jdnFromGregorian(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

function solarApparentLongitude(date) {
  const julianDay = date.getTime() / 86400000 + 2440587.5;
  const t = (julianDay - 2451545) / 36525;
  const meanLongitude = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
  const meanAnomaly = 357.52911 + 35999.05029 * t - 0.0001537 * t * t;
  const anomalyRadians = toRadians(meanAnomaly);
  const center = (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(anomalyRadians)
    + (0.019993 - 0.000101 * t) * Math.sin(2 * anomalyRadians)
    + 0.000289 * Math.sin(3 * anomalyRadians);
  const omega = 125.04 - 1934.136 * t;
  const apparent = meanLongitude + center - 0.00569 - 0.00478 * Math.sin(toRadians(omega));
  return normalizeDegrees(apparent);
}

const lichunCache = new Map();

function findLichun(year) {
  if (lichunCache.has(year)) return lichunCache.get(year);
  const start = Date.UTC(year, 0, 31, 0, 0, 0);
  const end = Date.UTC(year, 1, 7, 12, 0, 0);
  const step = 6 * 3600000;
  let previousTime = start;
  let previousRelative = normalizeDegrees(solarApparentLongitude(new Date(start)) - 315);

  for (let time = start + step; time <= end; time += step) {
    const relative = normalizeDegrees(solarApparentLongitude(new Date(time)) - 315);
    if (previousRelative > 180 && relative < 180) {
      let low = previousTime;
      let high = time;
      for (let iteration = 0; iteration < 40; iteration += 1) {
        const middle = (low + high) / 2;
        const middleRelative = normalizeDegrees(solarApparentLongitude(new Date(middle)) - 315);
        if (middleRelative < 180) high = middle;
        else low = middle;
      }
      const result = new Date(high);
      lichunCache.set(year, result);
      return result;
    }
    previousTime = time;
    previousRelative = relative;
  }

  const fallback = new Date(Date.UTC(year, 1, 4, 4, 0, 0));
  lichunCache.set(year, fallback);
  return fallback;
}

export function parseBeijingDate(value) {
  if (!value) throw new Error('请选择起卦时间');
  let text = String(value).trim().replace(' ', 'T');
  const hasZone = /(?:Z|[+-]\d{2}:\d{2})$/.test(text);
  if (!hasZone) {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text)) text += ':00';
    text += '+08:00';
  }
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) throw new Error('起卦时间格式不正确');
  return date;
}

export function nowBeijingInput() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]));
  return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}`;
}

function beijingParts(date) {
  const shifted = new Date(date.getTime() + 8 * 3600000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

export function getCalendarInfo(dateInput) {
  const date = dateInput instanceof Date ? dateInput : parseBeijingDate(dateInput);
  const parts = beijingParts(date);
  const solarLongitude = solarApparentLongitude(date);
  const monthIndex = Math.floor(normalizeDegrees(solarLongitude - 315) / 30);
  const monthBranchIndex = mod(monthIndex + 2, 12);
  const lichun = findLichun(parts.year);
  const pillarYear = date.getTime() < lichun.getTime() ? parts.year - 1 : parts.year;
  const yearIndex = mod(pillarYear - 4, 60);
  const yearStemIndex = yearIndex % 10;
  const monthStemIndex = mod(yearStemIndex * 2 + 2 + monthIndex, 10);

  let dayYear = parts.year;
  let dayMonth = parts.month;
  let dayDay = parts.day;
  if (parts.hour >= 23) {
    const nextDay = new Date(Date.UTC(dayYear, dayMonth - 1, dayDay + 1));
    dayYear = nextDay.getUTCFullYear();
    dayMonth = nextDay.getUTCMonth() + 1;
    dayDay = nextDay.getUTCDate();
  }

  const dayIndex = mod(jdnFromGregorian(dayYear, dayMonth, dayDay) + 49, 60);
  const dayStemIndex = dayIndex % 10;
  const dayBranchIndex = dayIndex % 12;
  const hourBranchIndex = Math.floor(((parts.hour + 1) % 24) / 2) % 12;
  const hourStemIndex = mod((dayStemIndex % 5) * 2 + hourBranchIndex, 10);
  const xunStartIndex = dayIndex - (dayIndex % 10);
  const xunStartBranchIndex = xunStartIndex % 12;
  const voidBranchIndices = [mod(xunStartBranchIndex + 10, 12), mod(xunStartBranchIndex + 11, 12)];
  const spiritStartMap = [0, 0, 1, 1, 2, 3, 4, 4, 5, 5];

  return {
    date,
    dateText: `${parts.year}年${String(parts.month).padStart(2, '0')}月${String(parts.day).padStart(2, '0')}日 ${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`,
    yearGanZhi: CYCLE[yearIndex],
    monthGanZhi: `${STEMS[monthStemIndex]}${BRANCHES[monthBranchIndex]}`,
    dayGanZhi: CYCLE[dayIndex],
    hourGanZhi: `${STEMS[hourStemIndex]}${BRANCHES[hourBranchIndex]}`,
    yearBranch: BRANCHES[yearIndex % 12],
    monthBranch: BRANCHES[monthBranchIndex],
    dayBranch: BRANCHES[dayBranchIndex],
    hourBranch: BRANCHES[hourBranchIndex],
    monthElement: BRANCH_ELEMENTS[BRANCHES[monthBranchIndex]],
    dayElement: BRANCH_ELEMENTS[BRANCHES[dayBranchIndex]],
    monthIndex,
    solarLongitude,
    xun: `${CYCLE[xunStartIndex]}旬`,
    xunKong: [BRANCHES[voidBranchIndices[0]], BRANCHES[voidBranchIndices[1]]],
    voidBranchIndices,
    spiritStart: spiritStartMap[dayStemIndex],
    spiritStartSpirit: SPIRITS[spiritStartMap[dayStemIndex]],
    dayIndex,
    dayStemIndex,
    lichun,
    timezone: 'Asia/Shanghai (UTC+8)',
  };
}

function chineseDayText(day) {
  const digits = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (day <= 10) return day === 10 ? '初十' : `初${digits[day]}`;
  if (day < 20) return `十${digits[day - 10]}`;
  if (day === 20) return '二十';
  if (day < 30) return `廿${digits[day - 20]}`;
  return '三十';
}

function chineseMonthNumber(monthText) {
  const name = String(monthText).replace(/^闰/, '');
  const number = LUNAR_MONTH_NUMBERS[name] ?? Number(name.replace(/月$/, ''));
  if (!Number.isInteger(number) || number < 1 || number > 12) {
    throw new Error(`无法识别农历月份：${monthText}`);
  }
  return number;
}

export function getLunarDateInfo(dateInput) {
  const date = dateInput instanceof Date ? dateInput : parseBeijingDate(dateInput);
  let formatter;
  try {
    formatter = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    throw new Error('当前环境不支持农历转换，无法进行时间起卦');
  }

  const parts = formatter.formatToParts(date);
  const monthText = parts.find((part) => part.type === 'month')?.value || '';
  const dayText = parts.find((part) => part.type === 'day')?.value || '';
  const day = Number(dayText);
  if (!monthText || !Number.isInteger(day) || day < 1 || day > 30) {
    throw new Error('无法取得可用的农历日期，无法进行时间起卦');
  }

  const leap = monthText.startsWith('闰');
  const monthName = monthText.replace(/^闰/, '');
  const month = chineseMonthNumber(monthName);
  const yearName = parts.find((part) => part.type === 'yearName')?.value || '';
  const yearBranch = yearName.slice(-1);
  if (yearBranch && !BRANCHES.includes(yearBranch)) {
    throw new Error(`无法识别农历年支：${yearName}`);
  }
  return {
    month,
    day,
    monthName,
    dayName: chineseDayText(day),
    leap,
    text: `${leap ? '闰' : ''}${monthName}${chineseDayText(day)}`,
    yearName,
    yearBranch,
  };
}

function trigramByNumber(number) {
  const id = TRIGRAM_ID_BY_NUMBER[number];
  if (!id) throw new Error(`先天八卦数必须在 1 到 8 之间：${number}`);
  return { number, id, ...TRIGRAMS[id] };
}

function describeElementRelation(bodyElement, useElement) {
  if (bodyElement === useElement) {
    return { type: '比和', tone: 'balanced', description: '体用同气，事情相对顺遂，重在守正。' };
  }
  if (GENERATES[bodyElement] === useElement) {
    return { type: '体生用', tone: 'drain', description: '体生用，主付出、消耗；事可成，但需要投入。' };
  }
  if (GENERATES[useElement] === bodyElement) {
    return { type: '用生体', tone: 'support', description: '用生体，主得助、受益；外缘有利。' };
  }
  if (CONTROLS[bodyElement] === useElement) {
    return { type: '体克用', tone: 'control', description: '体克用，主可掌控，但需费力。' };
  }
  if (CONTROLS[useElement] === bodyElement) {
    return { type: '用克体', tone: 'pressure', description: '用克体，主压力、受阻；需谨慎应对。' };
  }
  throw new Error(`无法判断体用五行关系：${bodyElement} / ${useElement}`);
}

export function createMeiHuaChart({ dateTime, question = '' }) {
  const calendar = getCalendarInfo(dateTime);
  const lunar = getLunarDateInfo(dateTime);
  const yearBranch = lunar.yearBranch || calendar.yearBranch;
  const yearNumber = BRANCHES.indexOf(yearBranch) + 1;
  const hourNumber = BRANCHES.indexOf(calendar.hourBranch) + 1;
  const upperSum = yearNumber + lunar.month + lunar.day;
  const lowerSum = upperSum + hourNumber;
  const upperRemainder = upperSum % 8;
  const lowerRemainder = lowerSum % 8;
  const movingRemainder = lowerSum % 6;
  const upperNumber = upperRemainder || 8;
  const lowerNumber = lowerRemainder || 8;
  const movingPosition = movingRemainder || 6;
  const upperTrigram = trigramByNumber(upperNumber);
  const lowerTrigram = trigramByNumber(lowerNumber);

  const bits = lowerTrigram.bits + upperTrigram.bits;
  const main = makeHexagram(bits);
  const mutual = makeHexagram(bits.slice(1, 4) + bits.slice(2, 5));
  const changedBits = bits.split('').map((bit, index) => (
    index === movingPosition - 1 ? (bit === '1' ? '0' : '1') : bit
  )).join('');
  const changed = makeHexagram(changedBits);

  const movingInLower = movingPosition <= 3;
  const body = { ...(movingInLower ? main.upper : main.lower), position: movingInLower ? '上' : '下' };
  const use = { ...(movingInLower ? main.lower : main.upper), position: movingInLower ? '下' : '上' };
  const changedUse = { ...(movingInLower ? changed.lower : changed.upper), position: movingInLower ? '下' : '上' };
  const relation = describeElementRelation(body.element, use.element);
  const changedRelation = describeElementRelation(body.element, changedUse.element);

  return {
    method: 'time',
    methodLabel: '梅花易数 · 时间起卦（农历年月日时）',
    question: String(question || '').trim(),
    calendar,
    lunar,
    yearBranch,
    numbers: {
      year: yearNumber,
      month: lunar.month,
      day: lunar.day,
      hour: hourNumber,
      upperSum,
      lowerSum,
      upperRemainder,
      lowerRemainder,
      movingRemainder,
      upper: upperNumber,
      lower: lowerNumber,
      moving: movingPosition,
    },
    upperTrigram,
    lowerTrigram,
    main,
    mutual,
    changed,
    bits,
    movingPosition,
    movingLabel: `${['初', '二', '三', '四', '五', '上'][movingPosition - 1]}爻`,
    body,
    use,
    changedBody: body,
    changedUse,
    relation,
    changedRelation,
    summary: {
      mainName: main.name,
      mutualName: mutual.name,
      changedName: changed.name,
      movingLabel: `${['初', '二', '三', '四', '五', '上'][movingPosition - 1]}爻`,
      bodyName: body.name,
      useName: use.name,
      relation: relation.type,
      changedRelation: changedRelation.type,
    },
  };
}

export function createXiaoLiuRenChart({ dateTime, question = '' }) {
  const calendar = getCalendarInfo(dateTime);
  const lunar = getLunarDateInfo(dateTime);
  const hourNumber = BRANCHES.indexOf(calendar.hourBranch) + 1;
  const monthIndex = mod(lunar.month - 1, 6);
  const dayIndex = mod(lunar.month + lunar.day - 2, 6);
  const hourIndex = mod(lunar.month + lunar.day + hourNumber - 3, 6);
  const steps = [
    {
      key: 'month',
      label: '月',
      number: lunar.month,
      text: lunar.monthName,
      palace: XIAO_LIU_REN_PALACES[monthIndex],
    },
    {
      key: 'day',
      label: '日',
      number: lunar.day,
      text: lunar.dayName,
      palace: XIAO_LIU_REN_PALACES[dayIndex],
    },
    {
      key: 'hour',
      label: '时',
      number: hourNumber,
      text: `${calendar.hourBranch}时`,
      palace: XIAO_LIU_REN_PALACES[hourIndex],
    },
  ];
  const finalPalace = steps[2].palace;

  return {
    method: 'xiaoliuren',
    methodLabel: '小六壬 · 农历月日时',
    question: String(question || '').trim(),
    calendar,
    lunar,
    hourNumber,
    steps,
    finalPalace,
    palaces: XIAO_LIU_REN_PALACES.map((palace) => ({ ...palace })),
    summary: {
      palaceName: finalPalace.name,
      level: finalPalace.level,
      tone: finalPalace.tone,
      steps: steps.map((step) => `${step.label}：${step.text}落${step.palace.name}`).join(' → '),
    },
  };
}

export function tossesFromBits(bits) {
  const normalized = String(bits).replace(/\s+/g, '');
  if (!/^[01]{18}$/.test(normalized)) throw new Error('随机数必须恰为 18 位二进制（六次、每次三枚铜钱）');
  return Array.from({ length: 6 }, (_, index) => {
    const coins = normalized.slice(index * 3, index * 3 + 3).split('').map(Number);
    const sum = coins.reduce((total, coin) => total + (coin === 1 ? 3 : 2), 0);
    const definitions = {
      6: { name: '老阴', alias: '交', yinYang: '阴', yang: false, changing: true },
      7: { name: '少阳', alias: '单', yinYang: '阳', yang: true, changing: false },
      8: { name: '少阴', alias: '拆', yinYang: '阴', yang: false, changing: false },
      9: { name: '老阳', alias: '重', yinYang: '阳', yang: true, changing: true },
    };
    return {
      position: index + 1,
      coins,
      coinLabels: coins.map((coin) => coin === 1 ? '背' : '字'),
      sum,
      ...definitions[sum],
    };
  });
}

export function bitsFromRandomBytes(bytes, bitLength = 18) {
  if (!(bytes instanceof Uint8Array)) throw new Error('随机字节必须是 Uint8Array');
  if (!Number.isInteger(bitLength) || bitLength < 1 || bitLength > bytes.length * 8) {
    throw new Error('所需随机位数超出字节容量');
  }
  return Array.from(bytes, (byte) => byte.toString(2).padStart(8, '0')).join('').slice(0, bitLength);
}

export function bitsFromCoins(coinsByLine) {
  if (!Array.isArray(coinsByLine) || coinsByLine.length !== 6) throw new Error('需要六次掷币结果');
  return coinsByLine.map((coins) => {
    if (!Array.isArray(coins) || coins.length !== 3) throw new Error('每次必须有三枚铜钱');
    return coins.map((coin) => {
      if (coin !== 0 && coin !== 1) throw new Error('铜钱结果只能是字或背');
      return String(coin);
    }).join('');
  }).join('');
}

function changedBitsFromTosses(tosses, originalBits) {
  return tosses.map((toss, index) => toss.changing ? (originalBits[index] === '1' ? '0' : '1') : originalBits[index]).join('');
}

function enrichMainLines(main, changed, calendar, changedExists) {
  const monthBranchIndex = BRANCHES.indexOf(calendar.monthBranch);
  const dayBranchIndex = BRANCHES.indexOf(calendar.dayBranch);
  const voidSet = new Set(calendar.xunKong);

  for (const line of main.lines) {
    const lineBranchIndex = BRANCHES.indexOf(line.branch);
    line.spirit = SPIRITS[mod(calendar.spiritStart + line.position - 1, 6)];
    line.void = voidSet.has(line.branch);
    line.monthBreak = mod(lineBranchIndex + 6, 12) === monthBranchIndex;
    line.dayClash = mod(lineBranchIndex + 6, 12) === dayBranchIndex;
    if (changedExists && line.bit !== Number(changed.bits[line.position - 1])) {
      const changedLine = changed.lines[line.position - 1];
      line.changed = {
        ...changedLine,
        relative: relativeToPalace(main.palace.element, changedLine.element),
      };
    }
  }

  const visibleRelatives = new Set(main.lines.map((line) => line.relative));
  const pureTrigram = TRIGRAMS[main.palace.trigram];
  const pure = makeHexagram(pureTrigram.bits + pureTrigram.bits, { relativeToElement: main.palace.element });
  const hiddenByPosition = new Map();

  for (const relative of RELATIVES) {
    if (visibleRelatives.has(relative)) continue;
    const sourceLine = pure.lines.find((line) => line.relative === relative);
    if (!sourceLine) continue;
    const hidden = {
      relative,
      stem: sourceLine.stem,
      branch: sourceLine.branch,
      ganZhi: sourceLine.ganZhi,
      element: sourceLine.element,
      sourcePosition: sourceLine.position,
      void: voidSet.has(sourceLine.branch),
    };
    const list = hiddenByPosition.get(sourceLine.position) || [];
    list.push(hidden);
    hiddenByPosition.set(sourceLine.position, list);
  }

  for (const line of main.lines) {
    line.hidden = hiddenByPosition.get(line.position) || [];
  }
}

export function createChart({ bits, dateTime, question = '', randomSource = null }) {
  const tosses = tossesFromBits(bits);
  const originalBits = tosses.map((toss) => toss.yang ? '1' : '0').join('');
  const changedBits = changedBitsFromTosses(tosses, originalBits);
  const changedExists = changedBits !== originalBits;
  const calendar = getCalendarInfo(dateTime);
  const main = makeHexagram(originalBits);
  const changed = changedExists ? makeHexagram(changedBits) : null;

  enrichMainLines(main, changed, calendar, changedExists);

  const movingPositions = tosses.filter((toss) => toss.changing).map((toss) => toss.position);
  const movingLabels = movingPositions.map((position) => ['初', '二', '三', '四', '五', '上'][position - 1]);

  return {
    question: String(question || '').trim(),
    castAt: new Date().toISOString(),
    calendar,
    randomSource,
    tosses,
    originalBits,
    changedBits: changedExists ? changedBits : null,
    main,
    changed,
    changedExists,
    movingPositions,
    movingLabels,
    summary: {
      mainName: main.name,
      changedName: changed ? changed.name : '无变卦',
      palace: main.palace.name,
      palaceElement: main.palace.element,
      generation: main.palace.generationName,
      shiPosition: main.palace.shi,
      yingPosition: main.palace.ying,
      hasChanges: changedExists,
    },
  };
}

export function createChartFromCoins({ coinsByLine, dateTime, question = '', randomSource = null }) {
  return createChart({ bits: bitsFromCoins(coinsByLine), dateTime, question, randomSource });
}

export function lineName(position) {
  return ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'][position - 1];
}

export function formatLineType(toss) {
  return `${toss.name}（${toss.sum}，${toss.alias}）`;
}
