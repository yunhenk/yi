const STORAGE_KEY = 'xuanshu_history_v1';
const MAX_ITEMS = 20;

export function loadHistory() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(entries) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ITEMS)));
  } catch {
    // 忽略隐私模式或配额限制错误
  }
}

export function createHistoryEntry({
  dateTime,
  question,
  methods,
  timeMode = 'time',
  inputNumbers = null,
  livingHourBranch = null,
  chart,
  meiHua,
  xiaoLiuRen,
  daLiuRen,
}) {
  const methodLabels = [];
  const titleParts = [];
  if (chart) {
    methodLabels.push('六爻');
    titleParts.push(chart.changed ? `${chart.main.name}之${chart.changed.name}` : chart.main.name);
  }
  if (meiHua?.main) {
    methodLabels.push(meiHua.method === 'number' ? '梅花·报数' : '梅花');
    titleParts.push(meiHua.main.name);
  }
  if (xiaoLiuRen?.finalPalace) {
    methodLabels.push(xiaoLiuRen.method === 'xiaoliuren-number' ? '小六壬·报数' : '小六壬');
    titleParts.push(xiaoLiuRen.finalPalace.name);
  }
  if (daLiuRen?.transmissions?.initial) {
    methodLabels.push(daLiuRen.isLivingHour ? '大六壬·活时' : '大六壬');
    const t = daLiuRen.transmissions;
    titleParts.push(`${t.initial}${t.middle}${t.final}`);
  }

  const uniqueSuffix = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID().slice(0, 8)
    : String(Date.now());
  return {
    id: `${Date.now()}-${uniqueSuffix}`,
    createdAt: new Date().toISOString(),
    dateTime,
    question: String(question || '').trim(),
    methods: { ...methods },
    timeMode,
    inputNumbers: Array.isArray(inputNumbers) ? [...inputNumbers] : null,
    livingHourBranch: livingHourBranch || null,
    bits: chart?.randomSource?.bits || null,
    randomSource: chart?.randomSource
      ? {
          source: chart.randomSource.source,
          provider: chart.randomSource.provider,
          description: chart.randomSource.description,
          bits: chart.randomSource.bits,
          fetchedAt: chart.randomSource.fetchedAt,
          digest: chart.randomSource.digest || null,
        }
      : null,
    methodLabels,
    summaryTitle: titleParts.slice(0, 2).join(' · ') || '排盘记录',
  };
}

export function appendHistoryEntry(entry) {
  const existing = loadHistory();
  const next = [entry, ...existing].slice(0, MAX_ITEMS);
  saveHistory(next);
  return next;
}

export function removeHistoryEntry(id) {
  const next = loadHistory().filter((item) => item.id !== id);
  saveHistory(next);
  return next;
}

export function clearHistory() {
  saveHistory([]);
  return [];
}
