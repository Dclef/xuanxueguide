/**
 * 奇门遁甲与大六壬古籍语料懒加载单例缓存（仿八字 classicalCache.ts 模式）
 */

export interface QimenClassicsDataset {
  stemQuotes: Record<string, string>;
  stemQuoteHref: string;
  sanQiPalace: Record<string, string>;
  sanQiHref: string;
  gates: Record<string, { book: string; href: string; quote: string }>;
  stars: Record<string, { book: string; href: string; quote: string }>;
  duns: Record<string, { book: string; href: string; quote: string }>;
  topics: Array<{ topic: string; book: string; href: string; excerpt: string }>;
}

export interface LiurenClassicCase {
  id: string;
  book: string;
  sub: string;
  href: string;
  title: string;
  header: string;
  topic: string;
  dayGz: string;
  yueJiang: string;
  hourBranch: string;
  keTi: string[];
  excerpt: string;
}

export interface LiurenKeJingEntry {
  name: string;
  short: string;
  href: string;
  excerpt: string;
}

export interface LiurenClassicsDataset {
  cases: LiurenClassicCase[];
  keJing: LiurenKeJingEntry[];
}

let qmCache: QimenClassicsDataset | null = null;
let qmPromise: Promise<QimenClassicsDataset> | null = null;

let lrCache: LiurenClassicsDataset | null = null;
let lrPromise: Promise<LiurenClassicsDataset> | null = null;

export function getCachedQimenClassics(): QimenClassicsDataset | null {
  return qmCache;
}

export async function loadQimenClassics(): Promise<QimenClassicsDataset> {
  if (qmCache) return qmCache;
  if (!qmPromise) {
    qmPromise = fetch('/data/qimen-classics.json')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<QimenClassicsDataset>;
      })
      .then((d) => {
        qmCache = Object.freeze(d);
        return qmCache;
      })
      .catch((err) => {
        qmPromise = null;
        throw err;
      });
  }
  return qmPromise;
}

export function getCachedLiurenClassics(): LiurenClassicsDataset | null {
  return lrCache;
}

export async function loadLiurenClassics(): Promise<LiurenClassicsDataset> {
  if (lrCache) return lrCache;
  if (!lrPromise) {
    lrPromise = fetch('/data/liuren-classics.json')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<LiurenClassicsDataset>;
      })
      .then((d) => {
        lrCache = Object.freeze(d);
        return lrCache;
      })
      .catch((err) => {
        lrPromise = null;
        throw err;
      });
  }
  return lrPromise;
}
