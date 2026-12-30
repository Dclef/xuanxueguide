export interface ClassicalCase {
  y: string;
  m: string;
  d: string;
  h: string;
  book: string;
  ch: string;
  href: string;
  lbl: string;
  ex: string;
}

export interface RishiEntry {
  chapter: string;
  href: string;
  intro: string;
  text: string;
}

export interface QiongtongEntry {
  chapter: string;
  href: string;
  text: string;
}

export interface PillarClassicsPayload {
  sanmingYueHref: string;
  sanmingYue: Record<string, string>;
  baziYueling: Record<string, { chapter: string; href: string; text: string }>;
  nayin60Href: string;
  nayin60: Record<string, string>;
}

export interface BookStat {
  book: string;
  count: number;
}

export interface ClassicalDataset {
  allCases: readonly ClassicalCase[];
  rishiMap: Readonly<Record<string, RishiEntry>>;
  qiongtongMap: Readonly<Record<string, QiongtongEntry>>;
  pillarClassics: Readonly<PillarClassicsPayload> | null;
  bookStats: readonly BookStat[];
  byY: ReadonlyMap<string, readonly number[]>;
  byM: ReadonlyMap<string, readonly number[]>;
  byD: ReadonlyMap<string, readonly number[]>;
  byH: ReadonlyMap<string, readonly number[]>;
}

export interface MatchedClassicalCase {
  item: ClassicalCase;
  hitY: boolean;
  hitM: boolean;
  hitD: boolean;
  hitH: boolean;
  hitCount: number;
  score: number;
  hitLabels: string[];
}

let cachedDataset: ClassicalDataset | null = null;
let pendingPromise: Promise<ClassicalDataset> | null = null;
let prefetchScheduled = false;

function pushIndex(map: Map<string, number[]>, key: string, idx: number) {
  if (!key) return;
  let bucket = map.get(key);
  if (!bucket) {
    bucket = [];
    map.set(key, bucket);
  }
  bucket.push(idx);
}

function buildDataset(
  cases: ClassicalCase[],
  rishiMap: Record<string, RishiEntry>,
  qiongtongMap: Record<string, QiongtongEntry>,
  pillarClassics: PillarClassicsPayload | null,
): ClassicalDataset {
  const byY = new Map<string, number[]>();
  const byM = new Map<string, number[]>();
  const byD = new Map<string, number[]>();
  const byH = new Map<string, number[]>();
  const bookCounts = new Map<string, number>();

  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    pushIndex(byY, c.y, i);
    pushIndex(byM, c.m, i);
    pushIndex(byD, c.d, i);
    pushIndex(byH, c.h, i);
    bookCounts.set(c.book, (bookCounts.get(c.book) || 0) + 1);
    Object.freeze(c);
  }

  const bookStats: BookStat[] = Array.from(bookCounts.entries())
    .map(([book, count]) => Object.freeze({ book, count }))
    .sort((a, b) => b.count - a.count);

  return Object.freeze({
    allCases: Object.freeze(cases),
    rishiMap: Object.freeze(rishiMap),
    qiongtongMap: Object.freeze(qiongtongMap),
    pillarClassics: pillarClassics ? Object.freeze(pillarClassics) : null,
    bookStats: Object.freeze(bookStats),
    byY,
    byM,
    byD,
    byH,
  });
}

/**
 * 同步读取已缓存的古籍案例数据集（若尚未加载则返回 null）。
 * 供组件初始化时直接命中缓存，避免切换页签时出现“加载中”闪烁或重复解析。
 */
export function getCachedClassicalData(): ClassicalDataset | null {
  return cachedDataset;
}

/**
 * 模块级单例加载四份古籍 JSON 并构建四柱倒排索引与典籍统计。
 */
export function loadClassicalData(): Promise<ClassicalDataset> {
  if (cachedDataset) {
    return Promise.resolve(cachedDataset);
  }
  if (pendingPromise) {
    return pendingPromise;
  }

  pendingPromise = (async () => {
    const [casesRes, rishiRes, qtRes, pcRes] = await Promise.all([
      fetch('/data/classical-cases.json'),
      fetch('/data/rishi-sanming.json'),
      fetch('/data/qiongtong-yueling.json'),
      fetch('/data/pillar-classics.json'),
    ]);
    if (!casesRes.ok || !rishiRes.ok || !qtRes.ok) {
      throw new Error('classical data fetch failed');
    }

    const [cases, rishiMap, qiongtongMap, pillarClassics] = await Promise.all([
      casesRes.json() as Promise<ClassicalCase[]>,
      rishiRes.json() as Promise<Record<string, RishiEntry>>,
      qtRes.json() as Promise<Record<string, QiongtongEntry>>,
      pcRes.ok ? (pcRes.json() as Promise<PillarClassicsPayload>) : Promise.resolve(null),
    ]);

    const dataset = buildDataset(cases, rishiMap, qiongtongMap, pillarClassics);
    cachedDataset = dataset;
    return dataset;
  })().catch((err) => {
    pendingPromise = null;
    throw err;
  });

  return pendingPromise;
}

/**
 * 在浏览器空闲时段静默预热古籍案例数据，使用户从「专业细盘」切至「古籍案例」时秒开无卡顿。
 */
export function prefetchClassicalData(): void {
  if (typeof window === 'undefined') return;
  if (cachedDataset || pendingPromise || prefetchScheduled) return;
  prefetchScheduled = true;

  const run = () => {
    loadClassicalData().catch(() => {
      prefetchScheduled = false;
    });
  };

  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof w.requestIdleCallback === 'function') {
    w.requestIdleCallback(run, { timeout: 2200 });
  } else {
    window.setTimeout(run, 600);
  }
}

/**
 * 基于四柱倒排索引快速匹配两柱及以上相同的古籍命造（O(命中桶规模) 而非全库遍历）。
 */
export function matchClassicalCases(
  dataset: ClassicalDataset,
  yearGz: string,
  monthGz: string,
  dayGz: string,
  hourGz: string,
  labels: { y: string; m: string; d: string; h: string },
): MatchedClassicalCase[] {
  const masks = new Map<number, number>();

  const mark = (indices: readonly number[] | undefined, bit: number) => {
    if (!indices) return;
    for (let i = 0; i < indices.length; i++) {
      const idx = indices[i];
      masks.set(idx, (masks.get(idx) || 0) | bit);
    }
  };

  mark(dataset.byY.get(yearGz), 1);
  mark(dataset.byM.get(monthGz), 2);
  mark(dataset.byD.get(dayGz), 4);
  mark(dataset.byH.get(hourGz), 8);

  const out: MatchedClassicalCase[] = [];
  for (const [idx, mask] of masks.entries()) {
    // 跳过单柱偶合：bit & (bit - 1) === 0 表示仅命中 1 位
    if ((mask & (mask - 1)) === 0) continue;
    const hitY = (mask & 1) !== 0;
    const hitM = (mask & 2) !== 0;
    const hitD = (mask & 4) !== 0;
    const hitH = (mask & 8) !== 0;
    const hitCount = (hitY ? 1 : 0) + (hitM ? 1 : 0) + (hitD ? 1 : 0) + (hitH ? 1 : 0);
    const score =
      hitCount * 100 + (hitD ? 30 : 0) + (hitM ? 22 : 0) + (hitH ? 18 : 0) + (hitY ? 10 : 0);
    const hitLabels: string[] = [];
    if (hitY) hitLabels.push(labels.y);
    if (hitM) hitLabels.push(labels.m);
    if (hitD) hitLabels.push(labels.d);
    if (hitH) hitLabels.push(labels.h);
    out.push({
      item: dataset.allCases[idx],
      hitY,
      hitM,
      hitD,
      hitH,
      hitCount,
      score,
      hitLabels,
    });
  }

  out.sort((a, b) => b.score - a.score);
  return out;
}
