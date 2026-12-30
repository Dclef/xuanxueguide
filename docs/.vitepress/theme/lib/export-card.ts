import type { IFunctionalAstrolabe } from './bazi';
import { analyzeGeju } from './bazi/astro/geju';
import type { FiveElementKey } from './bazi/data/constants';
import { earthlyBranches, heavenlyStems } from './bazi/data';

type ShortElement = 'wood' | 'fire' | 'earth' | 'metal' | 'water';

const EL_SHORT: Record<FiveElementKey, ShortElement> = {
  woodElement: 'wood',
  fireElement: 'fire',
  earthElement: 'earth',
  metalElement: 'metal',
  waterElement: 'water',
};

const ELEMENT_PALETTE: Record<'light' | 'dark', Record<ShortElement, string>> = {
  light: {
    wood: '#256146',
    fire: '#a3372b',
    earth: '#8a5e1e',
    metal: '#665936',
    water: '#264f7a',
  },
  dark: {
    wood: '#7fc39e',
    fire: '#e2897a',
    earth: '#dab675',
    metal: '#cfc19b',
    water: '#84b2de',
  },
};

const ELEMENT_LABELS: Array<{ key: ShortElement; label: string }> = [
  { key: 'wood', label: '木' },
  { key: 'fire', label: '火' },
  { key: 'earth', label: '土' },
  { key: 'metal', label: '金' },
  { key: 'water', label: '水' },
];

export function exportChartAsPng(chart: IFunctionalAstrolabe, theme: 'light' | 'dark'): void {
  const width = 1080;
  const height = 820;
  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(dpr, dpr);

  const isDark = theme === 'dark';
  const bg = isDark ? '#141210' : '#faf7f2';
  const surface = isDark ? '#1c1915' : '#fffdf9';
  const border = isDark ? 'rgba(235,224,206,0.16)' : 'rgba(58,45,30,0.14)';
  const text = isDark ? '#f2ece2' : '#1f1b16';
  const muted = isDark ? '#a89f90' : '#6c6255';
  const seal = isDark ? '#c96857' : '#8f3226';
  const wx = ELEMENT_PALETTE[theme];

  const serif = "'Noto Serif SC', 'Songti SC', 'STSong', Georgia, serif";
  const sans = "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif";

  // Background & frame
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Header
  ctx.fillStyle = seal;
  roundRect(ctx, 56, 52, 42, 42, 6);
  ctx.fill();
  ctx.fillStyle = '#fffaf5';
  ctx.font = `700 24px ${serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('玄', 77, 74);

  const geju = chart.pillarList.length === 4 ? analyzeGeju(chart) : null;
  const extraNames = geju ? [...geju.inner18, ...geju.outer18].map((g) => g.name) : [];
  const gejuLabel = geju
    ? `格局：${geju.primary.name}${extraNames.length ? ` · ${extraNames.slice(0, 2).join('、')}` : ''}`
    : '';

  ctx.textAlign = 'left';
  ctx.fillStyle = text;
  ctx.font = `700 30px ${serif}`;
  ctx.fillText(`八字命盘 · ${chart.yinYang}`, 114, 70);

  ctx.fillStyle = muted;
  ctx.font = `400 15px ${sans}`;
  const dateLine = chart.solarDate
    ? `公历 ${chart.solarDate} ${chart.time}（${chart.timeRange}） · 农历 ${chart.lunarDate}`
    : `四柱直排 · 日主 ${chart.dayMaster}（${chart.dayMasterYinYang}${chart.dayMasterElement}）`;
  ctx.fillText(dateLine, 114, 100);

  ctx.textAlign = 'right';
  if (gejuLabel) {
    ctx.fillStyle = seal;
    ctx.font = `600 15px ${serif}`;
    ctx.fillText(gejuLabel, width - 56, 70);
  }
  ctx.fillStyle = muted;
  ctx.font = `500 13px ${sans}`;
  ctx.fillText('xuanxue.dclef.com/paiban', width - 56, 98);

  // Divider
  ctx.strokeStyle = border;
  ctx.beginPath();
  ctx.moveTo(56, 128);
  ctx.lineTo(width - 56, 128);
  ctx.stroke();

  // Four pillars card panel
  const panelX = 56;
  const panelY = 152;
  const panelW = width - 112;
  const panelH = 380;
  ctx.fillStyle = surface;
  roundRect(ctx, panelX, panelY, panelW, panelH, 12);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.stroke();

  const colW = panelW / 4;
  chart.pillarList.forEach((p, idx) => {
    const cx = panelX + colW * idx + colW / 2;
    if (idx > 0) {
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.moveTo(panelX + colW * idx, panelY + 18);
      ctx.lineTo(panelX + colW * idx, panelY + panelH - 18);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = muted;
    ctx.font = `500 14px ${sans}`;
    ctx.fillText(p.name, cx, panelY + 34);

    ctx.fillStyle = p.key === 'day' ? seal : text;
    ctx.font = `600 16px ${sans}`;
    ctx.fillText(p.tenGod, cx, panelY + 66);

    const stemEl = EL_SHORT[heavenlyStems[p.stemKey].fiveElement];
    ctx.fillStyle = wx[stemEl];
    ctx.font = `700 66px ${serif}`;
    ctx.fillText(p.heavenlyStem, cx, panelY + 128);

    const branchEl = EL_SHORT[earthlyBranches[p.branchKey].fiveElement];
    ctx.fillStyle = wx[branchEl];
    ctx.font = `700 66px ${serif}`;
    ctx.fillText(p.earthlyBranch, cx, panelY + 206);

    // Hidden stems
    let hy = panelY + 266;
    p.hiddenStems.slice(0, 3).forEach((h) => {
      ctx.font = `500 14px ${sans}`;
      ctx.fillStyle = wx[EL_SHORT[h.elementKey]];
      ctx.fillText(`${h.heavenlyStem} · ${h.tenGod} (${Math.round(h.weight)}%)`, cx, hy);
      hy += 22;
    });

    // NaYin / ChangSheng / KongWang
    ctx.fillStyle = muted;
    ctx.font = `400 13px ${sans}`;
    ctx.fillText(`${p.naYin} · 星运 ${p.changSheng12}`, cx, panelY + 346);
    ctx.fillText(`自坐 ${p.selfSitting} · 空亡 ${p.kongWang.join('')}`, cx, panelY + 366);
  });

  // Extra palaces row
  const extraY = 556;
  const extras = [chart.taiYuan, chart.taiXi, chart.mingGong, chart.shenGong];
  extras.forEach((ex, i) => {
    const x = panelX + colW * i;
    ctx.fillStyle = surface;
    roundRect(ctx, x + (i === 0 ? 0 : 6), extraY, colW - (i === 0 || i === 3 ? 6 : 12), 58, 8);
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.stroke();

    const cx = x + colW / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = muted;
    ctx.font = `400 12px ${sans}`;
    ctx.fillText(ex.name, cx, extraY + 20);
    ctx.fillStyle = text;
    ctx.font = `600 16px ${serif}`;
    ctx.fillText(`${ex.ganZhi}  `, cx - 22, extraY + 42);
    ctx.fillStyle = muted;
    ctx.font = `400 12px ${sans}`;
    ctx.fillText(ex.naYin, cx + 28, extraY + 42);
  });

  // Bottom analytics: left Five Elements, right Interactions
  const botY = 638;
  ctx.fillStyle = surface;
  roundRect(ctx, panelX, botY, panelW / 2 - 10, 126, 10);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = text;
  ctx.font = `600 15px ${serif}`;
  ctx.fillText(
    `五行权重 · ${chart.fiveElements.strength}（喜用：${chart.fiveElements.favorableElements.join('、') || '中和'}）`,
    panelX + 20,
    botY + 26,
  );

  const barStartX = panelX + 52;
  const barMaxW = panelW / 2 - 140;
  ELEMENT_LABELS.forEach(({ key, label }, idx) => {
    const y = botY + 52 + idx * 14;
    const score = chart.fiveElements.scores[key];
    ctx.fillStyle = wx[key];
    ctx.font = `600 12px ${sans}`;
    ctx.fillText(label, panelX + 24, y);
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
    roundRect(ctx, barStartX, y - 5, barMaxW, 8, 4);
    ctx.fill();
    ctx.fillStyle = wx[key];
    roundRect(ctx, barStartX, y - 5, Math.max(4, (barMaxW * Math.min(score, 60)) / 60), 8, 4);
    ctx.fill();
    ctx.fillStyle = muted;
    ctx.font = `400 11px ${sans}`;
    ctx.fillText(`${score.toFixed(1)}%`, barStartX + barMaxW + 10, y);
  });

  // Interactions box
  const rightX = panelX + panelW / 2 + 10;
  ctx.fillStyle = surface;
  roundRect(ctx, rightX, botY, panelW / 2 - 10, 126, 10);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.fillStyle = text;
  ctx.font = `600 15px ${serif}`;
  ctx.fillText('原局刑冲合会', rightX + 20, botY + 26);

  ctx.fillStyle = muted;
  ctx.font = `400 13px ${sans}`;
  const items = chart.interactions.slice(0, 4);
  if (items.length === 0) {
    ctx.fillText('原局暂无显著刑冲合会关系。', rightX + 20, botY + 62);
  } else {
    items.forEach((it, idx) => {
      ctx.fillText(`· ${it.description}`, rightX + 20, botY + 54 + idx * 20);
    });
    if (chart.interactions.length > 4) {
      ctx.fillText(`… 共 ${chart.interactions.length} 项作用关系`, rightX + 20, botY + 114);
    }
  }

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = muted;
  ctx.font = `400 12px ${sans}`;
  ctx.fillText('玄学指南 · 排盘结果仅供传统文化学习与命理研究参考', width / 2, height - 38);

  const link = document.createElement('a');
  const fileSuffix = chart.chineseDate.replace(/\s+/g, '-');
  link.download = `八字命盘-${fileSuffix}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
