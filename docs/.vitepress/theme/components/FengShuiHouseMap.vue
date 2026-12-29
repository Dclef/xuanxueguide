<script setup lang="ts">
import { useData } from 'vitepress';
import { computed, ref } from 'vue';
import type { DirKey, FengShuiSummary, FlyingStarCell, KuaDirectionItem, WuXingCN } from '../lib/bazi/astro/fengShui';
import { useUiLang } from '../lib/i18n';

const props = defineProps<{
  summary: FengShuiSummary;
}>();

const { isDark } = useData();
const { tr } = useUiLang();

type ViewMode = '3d' | '2d';
type LayoutPreset = 'classic_2b' | 'wide_3b' | 'hall_3b' | 'studio_1b' | 'kua_auto';
type RoomKind = 'living' | 'entry' | 'master' | 'study' | 'second' | 'dining' | 'kitchen' | 'bath' | 'storage' | 'balcony';

const viewMode = ref<ViewMode>('3d');
const layoutPreset = ref<LayoutPreset>('classic_2b');
const rotSteps = ref(0); // 0=0°, 1=90°, 2=180°, 3=270° (顺时针旋转户型，罗盘四向固定)
const mirrored = ref(false); // 左右镜像，一键互换主卧与次卧所在侧
const manualDoorDir = ref<DirKey>('N'); // 仅用于 kua_auto 模式
const showStars = ref(true);
const showFurniture = ref(true);
const selectedKey = ref<DirKey | 'C'>('SE');

const DOOR_OPTIONS: Array<{ key: DirKey; label: string; deg: string }> = [
  { key: 'N', label: '正北', deg: '338°–22°' },
  { key: 'E', label: '正东', deg: '68°–112°' },
  { key: 'S', label: '正南', deg: '158°–202°' },
  { key: 'W', label: '正西', deg: '248°–292°' },
  { key: 'NE', label: '东北', deg: '23°–67°' },
  { key: 'SE', label: '东南', deg: '113°–157°' },
  { key: 'SW', label: '西南', deg: '203°–247°' },
  { key: 'NW', label: '西北', deg: '293°–337°' },
];

const LAYOUT_OPTIONS: Array<{ key: LayoutPreset; label: string; labelEn: string; desc: string }> = [
  { key: 'classic_2b', label: '两室一厅（双卧分左右）', labelEn: '2B1L (Split Bedrooms)', desc: '三开间朝南，主卧与次卧分居左右两翼，客厅居中。' },
  { key: 'wide_3b', label: '三室两厅（主卧在右翼）', labelEn: '3B2L (Master Right)', desc: '主卧位于西/右翼，次卧在东/左翼，餐客居中动静分区。' },
  { key: 'hall_3b', label: '三室两厅（南向大横厅）', labelEn: '3B2L (Wide Hall)', desc: '两格合并宽幕客厅占南向双开间，三房错落分布。' },
  { key: 'studio_1b', label: '一居室/开间（双格宽厅）', labelEn: 'Studio / 1B1L', desc: '双格合并起居区，卧室/书桌靠南向采光，厨卫居北。' },
  { key: 'kua_auto', label: '八宅九宫（按命卦推演）', labelEn: 'Kua Ideal Grid', desc: '不拘固定墙体，按本命吉凶排序推荐理想功能落位。' },
];

const ROOM_NAME: Record<RoomKind, string> = {
  living: '客厅明堂',
  entry: '玄关入户',
  master: '主卧',
  study: '书房/办公',
  second: '次卧',
  dining: '餐厅',
  kitchen: '厨房',
  bath: '卫生间',
  storage: '储物间',
  balcony: '阳台绿植',
};

const ROOM_HOW_TO: Record<RoomKind, string> = {
  living: '主沙发紧靠实墙（背面有靠），前方留开阔明堂，茶几简洁不挡动线；多引入自然光与喜用色靠垫。',
  entry: '鞋柜贴边靠墙、高度不超过视线；门口常亮柔和灯，进门直冲客厅/卧室时加半透屏风或一盆宽叶绿植缓冲。',
  master: '床头务必靠实墙，避开卫生间门、房门直冲与横梁压顶；两侧留对称床头柜，窗帘遮光温和不闷热。',
  study: '书桌背后靠实墙、面向开阔处，尽量避开背对房门；桌面左侧（青龙位）可放台灯/书架，右侧保持整洁留白。',
  second: '同理床头靠实墙、避门冲；配色素雅安神，少堆积大型金属器械与过高置物架。',
  dining: '餐桌宜选圆角或圆桌，位置居中好走动，配柔和暖光吊灯，保持台面清爽勿常堆杂物。',
  kitchen: '灶台与水槽（火水）勿紧贴正对，保持抽油烟机畅通、台面干燥；传统以凶位压灶更利家运平衡。',
  bath: '卫生间常关门、常开排气扇除湿，马桶盖随手盖上；可放一盆耐阴绿植或素灰防滑垫保持清爽。',
  storage: '适合承接八宅不利或流年五黄二黑位：物品归箱贴标签，不堆发霉旧物，少在此处久坐或敲打施工。',
  balcony: '保持采光通风，晾晒整齐不遮死客厅光线；可摆喜用色系花盆与常青绿植，勿堆满纸箱废品。',
};

// 固定罗盘坐标: r=0南(后右), r=1中, r=2北(前左); c=0东(后左), c=1中, c=2西(前右)
const COORD_TO_DIR: Array<Array<DirKey | 'C'>> = [
  ['SE', 'S', 'SW'],
  ['E', 'C', 'W'],
  ['NE', 'N', 'NW'],
];

const GRID_POS: Array<{ key: DirKey | 'C'; r: number; c: number }> = [
  { key: 'SE', r: 0, c: 0 },
  { key: 'S', r: 0, c: 1 },
  { key: 'SW', r: 0, c: 2 },
  { key: 'E', r: 1, c: 0 },
  { key: 'C', r: 1, c: 1 },
  { key: 'W', r: 1, c: 2 },
  { key: 'NE', r: 2, c: 0 },
  { key: 'N', r: 2, c: 1 },
  { key: 'NW', r: 2, c: 2 },
];

// 真实户型基础模板（在 rot=0, mirrored=false 时的 3x3 排布）
const TEMPLATE_GRIDS: Record<Exclude<LayoutPreset, 'kua_auto'>, RoomKind[][]> = {
  // 双卧分左右：主卧东南(左) / 客厅正南 / 次卧西南(右)
  classic_2b: [
    ['master', 'living', 'second'],
    ['study', 'dining', 'bath'],
    ['kitchen', 'entry', 'balcony'],
  ],
  // 主卧在右翼(西南)、次卧在左翼(正东)、书房东北(左)
  wide_3b: [
    ['balcony', 'living', 'master'],
    ['second', 'dining', 'bath'],
    ['study', 'entry', 'kitchen'],
  ],
  // 南向大横厅占两格 (0,0)+(0,1)，主卧右翼西南，次卧东北，书房西北
  hall_3b: [
    ['living', 'living', 'master'],
    ['kitchen', 'dining', 'bath'],
    ['second', 'entry', 'study'],
  ],
  // 一居室开间：双格横宽客厅 (1,0)+(1,1)，主卧正南居中
  studio_1b: [
    ['balcony', 'master', 'study'],
    ['living', 'living', 'dining'],
    ['kitchen', 'entry', 'bath'],
  ],
};

function transformCoord(r: number, c: number, rot: number, flip: boolean): [number, number] {
  let nr = r;
  let nc = flip ? 2 - c : c;
  for (let i = 0; i < ((rot % 4) + 4) % 4; i++) {
    const tr = nc;
    const tc = 2 - nr;
    nr = tr;
    nc = tc;
  }
  return [nr, nc];
}

const activeLayoutMeta = computed(() => LAYOUT_OPTIONS.find((x) => x.key === layoutPreset.value) || LAYOUT_OPTIONS[0]);

const kuaByDir = computed(() => {
  const m = new Map<DirKey, KuaDirectionItem>();
  for (const d of props.summary.directions) m.set(d.dir, d);
  return m;
});

const starByDir = computed(() => {
  const m = new Map<DirKey | 'C', FlyingStarCell>();
  for (const s of props.summary.flyingGrid) m.set(s.dir, s);
  return m;
});

// 实际落位映射（支持真实户型旋转/镜像，以及八宅理想九宫）
const roomAssignment = computed(() => {
  const map = new Map<DirKey | 'C', RoomKind>();
  if (layoutPreset.value === 'kua_auto') {
    map.set('C', 'living');
    map.set(manualDoorDir.value, 'entry');
    const remain = props.summary.directions
      .filter((d) => d.dir !== manualDoorDir.value)
      .sort((a, b) => {
        const sa = starByDir.value.get(a.dir)!;
        const sb = starByDir.value.get(b.dir)!;
        const aSha = sa.starNum === 5 || sa.starNum === 2 ? 10 : 0;
        const bSha = sb.starNum === 5 || sb.starNum === 2 ? 10 : 0;
        const aFav = a.isFavorableMatch ? -1.5 : 0;
        const bFav = b.isFavorableMatch ? -1.5 : 0;
        return a.rank + aSha + aFav - (b.rank + bSha + bFav);
      });
    const seq: RoomKind[] = ['master', 'study', 'second', 'dining', 'balcony', 'kitchen', 'bath'];
    remain.forEach((d, idx) => map.set(d.dir, seq[idx] || 'storage'));
    return map;
  }

  const base = TEMPLATE_GRIDS[layoutPreset.value];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const [tr, tc] = transformCoord(r, c, rotSteps.value, mirrored.value);
      map.set(COORD_TO_DIR[tr][tc], base[r][c]);
    }
  }
  return map;
});

// 当前实际的入户门方位（真实户型下随旋转/镜像同步变动）
const currentDoorDir = computed<DirKey>(() => {
  if (layoutPreset.value === 'kua_auto') return manualDoorDir.value;
  for (const [k, v] of roomAssignment.value.entries()) {
    if (v === 'entry' && k !== 'C') return k;
  }
  return 'N';
});

const doorOptionsForMode = computed(() =>
  layoutPreset.value === 'kua_auto' ? DOOR_OPTIONS : DOOR_OPTIONS.slice(0, 4),
);

// 当用户在下拉框选「入户门」时：真实户型自动旋转到匹配边，八宅模式直接改门位
function onDoorSelect(dir: DirKey) {
  if (layoutPreset.value === 'kua_auto') {
    manualDoorDir.value = dir;
    return;
  }
  const baseEntry: [number, number] = [2, 1];
  for (let r = 0; r < 4; r++) {
    const [tr, tc] = transformCoord(baseEntry[0], baseEntry[1], r, mirrored.value);
    if (COORD_TO_DIR[tr][tc] === dir) {
      rotSteps.value = r;
      return;
    }
  }
}

function rotateCW() {
  rotSteps.value = (rotSteps.value + 1) % 4;
}

function toggleMirror() {
  mirrored.value = !mirrored.value;
}

function onPresetChange(next: LayoutPreset) {
  layoutPreset.value = next;
  // 切换户型时保持当前旋转与镜像，便于直接对比
}

interface CellMeta {
  key: DirKey | 'C';
  r: number;
  c: number;
  dirLabel: string;
  trigram: string;
  element: WuXingCN;
  kua?: KuaDirectionItem;
  star: FlyingStarCell;
  room: RoomKind;
  zoneTone: 'golden' | 'good' | 'caution' | 'danger' | 'center';
  isDoor: boolean;
}

const cells = computed<CellMeta[]>(() =>
  GRID_POS.map(({ key, r, c }) => {
    const star = starByDir.value.get(key)!;
    const room = roomAssignment.value.get(key) || 'storage';
    if (key === 'C') {
      return {
        key, r, c,
        dirLabel: '中宫', trigram: '中', element: '土',
        star, room,
        zoneTone: star.starNum === 5 || star.starNum === 2 ? 'danger' : 'center',
        isDoor: false,
      };
    }
    const kua = kuaByDir.value.get(key)!;
    const isSha = star.starNum === 5 || star.starNum === 2;
    let zoneTone: CellMeta['zoneTone'] = kua.isAuspicious ? 'good' : 'caution';
    if (kua.isAuspicious && kua.isFavorableMatch && !isSha) zoneTone = 'golden';
    else if (!kua.isAuspicious && (isSha || kua.star === '绝命')) zoneTone = 'danger';
    else if (isSha) zoneTone = 'caution';

    return {
      key, r, c,
      dirLabel: kua.dirLabel,
      trigram: kua.trigram,
      element: kua.element,
      kua, star, room, zoneTone,
      isDoor: currentDoorDir.value === key,
    };
  }),
);

// 识别合并的双格大客厅（避免在两个相邻 living 格里画隔墙和重复标签）
const mergedLiving = computed(() => {
  const livs = cells.value.filter((x) => x.room === 'living');
  if (livs.length !== 2) return null;
  const [a, b] = livs;
  const sameRow = a.r === b.r && Math.abs(a.c - b.c) === 1;
  const sameCol = a.c === b.c && Math.abs(a.r - b.r) === 1;
  if (!sameRow && !sameCol) return null;
  return {
    keys: [a.key, b.key],
    primary: a.r + a.c <= b.r + b.c ? a : b,
    secondary: a.r + a.c <= b.r + b.c ? b : a,
    sameRow,
    centerR: (a.r + b.r) / 2,
    centerC: (a.c + b.c) / 2,
  };
});

function hasInnerDivider(cell: CellMeta, side: 'right' | 'bottom'): boolean {
  const ml = mergedLiving.value;
  if (side === 'right') {
    if (cell.c >= 2) return false;
    const neighbor = cells.value.find((x) => x.r === cell.r && x.c === cell.c + 1);
    if (ml && ml.sameRow && neighbor && ml.keys.includes(cell.key) && ml.keys.includes(neighbor.key)) return false;
    return true;
  }
  if (cell.r >= 2) return false;
  const neighbor = cells.value.find((x) => x.r === cell.r + 1 && x.c === cell.c);
  if (ml && !ml.sameRow && neighbor && ml.keys.includes(cell.key) && ml.keys.includes(neighbor.key)) return false;
  return true;
}

const isoCells = computed(() => [...cells.value].sort((a, b) => a.r + a.c - (b.r + b.c) || a.c - b.c));
const activeCell = computed(() => cells.value.find((c) => c.key === selectedKey.value) || cells.value[0]);

// 根据「当前实际旋转/镜像后的户型」动态诊断 5 大家具摆放
const placementGuide = computed(() => {
  const master = cells.value.find((x) => x.room === 'master');
  const study = cells.value.find((x) => x.room === 'study');
  const living = mergedLiving.value?.primary || cells.value.find((x) => x.room === 'living');
  const entry = cells.value.find((x) => x.key === currentDoorDir.value);
  const sha5 = cells.value.find((x) => x.star.starNum === 5);
  const sha2 = cells.value.find((x) => x.star.starNum === 2);
  const bestDir = [...props.summary.directions]
    .sort((a, b) => a.rank + (a.isFavorableMatch ? -1.2 : 0) - (b.rank + (b.isFavorableMatch ? -1.2 : 0)))[0];
  const favColors = props.summary.favorableEls.length
    ? ({ 木: '浅绿/原木', 火: '暖白/米橘', 土: '米黄/燕麦', 金: '素白/银灰', 水: '雾蓝/藏青' }[props.summary.favorableEls[0]] || '素雅暖白')
    : '素雅暖白';

  const evalNote = (cell: CellMeta | undefined, label: string) => {
    if (!cell?.kua) return `${label}居中宫明堂，保持开阔明亮、沙发靠实墙即可。`;
    const isSha = cell.star.starNum === 5 || cell.star.starNum === 2;
    if (cell.kua.isAuspicious && !isSha) {
      return `当前在「${cell.dirLabel}（${cell.kua.star}·${cell.star.starName}）」${cell.kua.isFavorableMatch ? '★ 契合喜用' : ''}——位置很顺，按常规靠实墙摆放、搭配「${favColors}」即可。`;
    }
    if (cell.kua.isAuspicious && isSha) {
      return `底盘属吉方「${cell.kua.star}」，但${props.summary.flyingYear}逢「${cell.star.starName}」——今年此房宜保持素雅安静，少大动干戈，床头/桌角可摆素白或金属静物缓冲。`;
    }
    return `当前落入「${cell.dirLabel}（${cell.kua.star}）」不利方，不必拆改墙体：可优先将床头/座椅转向吉方（如${bestDir.dirLabel}·${bestDir.star}）靠实墙，或与吉位房间对调功能。`;
  };

  return [
    {
      icon: '🛏',
      title: '床怎么摆（主卧）',
      where: master ? `当前 ${master.dirLabel}（${master.kua?.star || '中宫'}${master.kua?.isAuspicious ? '' : ' · 需调和'}）` : '优先选天医/延年位',
      how: evalNote(master, '主卧'),
      avoid: '床头勿悬空背窗，勿正对卧室门或卫生间门。',
    },
    {
      icon: '🖥',
      title: '书桌怎么摆（书房/办公）',
      where: study ? `当前 ${study.dirLabel}（${study.kua?.star || '中宫'}${study.kua?.isAuspicious ? '' : ' · 需调和'}）` : `建议移至 ${bestDir.dirLabel}（${bestDir.star}）`,
      how: study ? evalNote(study, '书房') : `该户型无独立书房，建议在「${bestDir.dirLabel}」设靠墙办公角，面向开阔处。`,
      avoid: '忌背对房门让人走动（易分心），忌在五黄/二黑角敲打折腾。',
    },
    {
      icon: '🛋',
      title: '沙发怎么摆（客厅明堂）',
      where: living ? (mergedLiving.value ? `大横厅（跨 ${mergedLiving.value.primary.dirLabel}/${mergedLiving.value.secondary.dirLabel}）` : `当前 ${living.dirLabel}`) : '居客厅宽敞主墙',
      how: '主沙发贴实墙、茶几留足走道，电视墙清爽简洁；抱枕或地毯可呼应八字喜用色系。',
      avoid: '忌沙发背无靠直冲入户门，忌客厅堆成杂物通道。',
    },
    {
      icon: '🚪',
      title: '入户门怎么调',
      where: entry ? `当前 ${entry.dirLabel}（${entry.kua?.star} / ${entry.star.starName}）` : '按实际户门',
      how: entry?.kua?.isAuspicious && entry.star.starNum !== 5 && entry.star.starNum !== 2
        ? '此门属命卦吉方：保持门厅灯亮、鞋柜整洁、不挡过道即可迎气。'
        : '无需砸门改向：门内设半高鞋柜/屏风缓冲直冲，常亮暖灯，垫素灰或米白门垫即可化解。',
      avoid: '门外勿堆快递纸箱与发臭垃圾，鞋柜勿乱塞外露。',
    },
    {
      icon: '🔇',
      title: `${props.summary.flyingYear} 忌动位怎么压`,
      where: `五黄在${sha5?.dirLabel} · 二黑在${sha2?.dirLabel}`,
      how: '「宜静、宜净、宜金属泄土」：摆素白/铜质小托盘或简约金属摆件，保持干爽安静即可。',
      avoid: '今年尽量别在这两处砸墙装修、放低音炮或大片红黄暖灯。',
    },
  ];
});

// ================= 3D 等轴测投影几何 =================
const OX = 320;
const OY = 88;
const SX = 80;
const SY = 41;
const WALL_H = 38;
const CURB_H = 11;
const PLINTH_H = 18;

function pt(u: number, v: number, z = 0): [number, number] {
  return [OX + (u - v) * SX, OY + (u + v) * SY - z];
}

function ptsStr(list: Array<[number, number]>): string {
  return list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

function floorPoly(r: number, c: number, inset = 0.02): string {
  return ptsStr([
    pt(c + inset, r + inset, 0),
    pt(c + 1 - inset, r + inset, 0),
    pt(c + 1 - inset, r + 1 - inset, 0),
    pt(c + inset, r + 1 - inset, 0),
  ]);
}

function wallQuad(u1: number, v1: number, u2: number, v2: number, h: number): string {
  return ptsStr([pt(u1, v1, 0), pt(u2, v2, 0), pt(u2, v2, h), pt(u1, v1, h)]);
}

function boxPolys(u1: number, v1: number, u2: number, v2: number, z0: number, z1: number) {
  return {
    top: ptsStr([pt(u1, v1, z1), pt(u2, v1, z1), pt(u2, v2, z1), pt(u1, v2, z1)]),
    left: ptsStr([pt(u1, v2, z0), pt(u2, v2, z0), pt(u2, v2, z1), pt(u1, v2, z1)]),
    right: ptsStr([pt(u2, v1, z0), pt(u2, v2, z0), pt(u2, v2, z1), pt(u2, v1, z1)]),
  };
}

function zoneFill(tone: CellMeta['zoneTone']): string {
  if (tone === 'golden') return 'var(--fsm-z-golden)';
  if (tone === 'good') return 'var(--fsm-z-good)';
  if (tone === 'caution') return 'var(--fsm-z-caution)';
  if (tone === 'danger') return 'var(--fsm-z-danger)';
  return 'var(--fsm-z-center)';
}

function elClass(el: WuXingCN): string {
  if (el === '木') return 'wx-wood';
  if (el === '火') return 'wx-fire';
  if (el === '土') return 'wx-earth';
  if (el === '金') return 'wx-metal';
  return 'wx-water';
}

// 门洞位置计算（按当前 entry 所在外墙开洞）
const doorOpening = computed(() => {
  const dc = cells.value.find((x) => x.key === currentDoorDir.value);
  if (!dc) return null;
  const { r, c } = dc;
  if (r === 0) return { edge: 'S' as const, u1: c + 0.3, v1: 0, u2: c + 0.7, v2: 0 };
  if (r === 2) return { edge: 'N' as const, u1: c + 0.3, v1: 3, u2: c + 0.7, v2: 3 };
  if (c === 0) return { edge: 'E' as const, u1: 0, v1: r + 0.3, u2: 0, v2: r + 0.7 };
  return { edge: 'W' as const, u1: 3, v1: r + 0.3, u2: 3, v2: r + 0.7 };
});

function doorMidPt(): [number, number] {
  const o = doorOpening.value;
  if (!o) return [0, 0];
  return pt((o.u1 + o.u2) / 2, (o.v1 + o.v2) / 2, 18);
}

// 2D 蓝图坐标 helper
const B_SIZE = 390;
const B_PAD = 36;
const B_CELL = (B_SIZE - B_PAD * 2) / 3;
function bx(c: number): number { return B_PAD + c * B_CELL; }
function by(r: number): number { return B_PAD + r * B_CELL; }

const currentTransformText = computed(() => {
  if (layoutPreset.value === 'kua_auto') return tr('按命卦动态排布', 'Auto Kua layout');
  return `${rotSteps.value * 90}°${mirrored.value ? ' · 镜像' : ''}`;
});
</script>

<template>
  <div class="fsm-wrap" :class="{ 'is-dark': isDark }" :aria-label="tr('房屋方位示意图（多户型可旋转镜像）', 'Interactive 2D/3D House Map')">
    <!-- 顶部工具栏 -->
    <div class="fsm-toolbar">
      <div class="fsm-seg" role="tablist" :aria-label="tr('视图模式', 'View mode')">
        <button type="button" class="fsm-seg-btn" :class="{ 'is-active': viewMode === '3d' }" @click="viewMode = '3d'">
          {{ tr('3D 立体屋模', '3D House') }}
        </button>
        <button type="button" class="fsm-seg-btn" :class="{ 'is-active': viewMode === '2d' }" @click="viewMode = '2d'">
          {{ tr('2D 户型蓝图', '2D Plan') }}
        </button>
      </div>

      <div class="fsm-controls">
        <label class="fsm-select-lbl">
          <span>{{ tr('户型', 'Layout') }}</span>
          <select :value="layoutPreset" @change="onPresetChange(($event.target as HTMLSelectElement).value as LayoutPreset)">
            <option v-for="opt in LAYOUT_OPTIONS" :key="opt.key" :value="opt.key">
              {{ tr(opt.label, opt.labelEn) }}
            </option>
          </select>
        </label>

        <template v-if="layoutPreset !== 'kua_auto'">
          <button type="button" class="fsm-toggle" :title="tr('顺时针旋转户型 90°（罗盘不变）', 'Rotate house 90°')" @click="rotateCW">
            ↻ {{ tr('旋转', 'Rotate') }} {{ rotSteps * 90 }}°
          </button>
          <button type="button" class="fsm-toggle" :class="{ 'is-on': mirrored }" :title="tr('左右镜像互换主卧与次卧所在翼', 'Mirror left/right')" @click="toggleMirror">
            ↔ {{ tr('镜像', 'Mirror') }}
          </button>
        </template>

        <label class="fsm-select-lbl">
          <span>{{ tr('入户门', 'Door') }}</span>
          <select :value="currentDoorDir" @change="onDoorSelect(($event.target as HTMLSelectElement).value as DirKey)">
            <option v-for="opt in doorOptionsForMode" :key="opt.key" :value="opt.key">
              {{ opt.label }}（{{ opt.deg }}）
            </option>
          </select>
        </label>

        <button type="button" class="fsm-toggle" :class="{ 'is-on': showStars }" @click="showStars = !showStars">
          {{ tr('飞星', 'Stars') }}
        </button>
        <button type="button" class="fsm-toggle" :class="{ 'is-on': showFurniture }" @click="showFurniture = !showFurniture">
          {{ tr('家具', 'Furniture') }}
        </button>
      </div>
    </div>

    <!-- 当前户型说明 + 3 步怎么看 -->
    <div class="fsm-guide-strip">
      <strong>{{ activeLayoutMeta.label }}（{{ currentTransformText }}）：</strong>
      <span>{{ activeLayoutMeta.desc }}</span>
      <span class="fsm-guide-tip">{{ tr('用「旋转 / 镜像」把主卧、次卧和入户门转到你家真实方位（罗盘南/北/东/西固定），即可按颜色看吉凶与摆法。', 'Use Rotate / Mirror to align bedrooms & door to your real compass orientation.') }}</span>
    </div>

    <!-- ================= 3D 等轴测立体剖面屋模 ================= -->
    <div v-if="viewMode === '3d'" class="fsm-svg-stage">
      <svg class="fsm-iso-svg" viewBox="0 0 640 400" role="img" :aria-label="tr('3D 立体房屋风水示意模型', '3D isometric house Feng Shui diagram')">
        <!-- 投影阴影 -->
        <polygon :points="ptsStr([pt(0, 3, -PLINTH_H), pt(3, 3, -PLINTH_H), pt(3, 0, -PLINTH_H), pt(0, 0, -PLINTH_H)])" fill="rgba(40,30,20,0.09)" transform="translate(0, 12)" />

        <!-- 地基台座侧面 -->
        <polygon :points="ptsStr([pt(0, 3, 0), pt(3, 3, 0), pt(3, 3, -PLINTH_H), pt(0, 3, -PLINTH_H)])" class="iso-plinth-left" />
        <polygon :points="ptsStr([pt(3, 0, 0), pt(3, 3, 0), pt(3, 3, -PLINTH_H), pt(3, 0, -PLINTH_H)])" class="iso-plinth-right" />

        <!-- 后方高外墙 -->
        <polygon :points="wallQuad(0, 0, 3, 0, WALL_H)" class="iso-wall-back-r" />
        <polygon :points="wallQuad(0, 0, 0, 3, WALL_H)" class="iso-wall-back-l" />
        <polygon :points="ptsStr([pt(0, -0.07, WALL_H), pt(3, -0.07, WALL_H), pt(3, 0, WALL_H), pt(0, 0, WALL_H)])" class="iso-wall-cap" />
        <polygon :points="ptsStr([pt(-0.07, 0, WALL_H), pt(0, 0, WALL_H), pt(0, 3, WALL_H), pt(-0.07, 3, WALL_H)])" class="iso-wall-cap" />
        <!-- 后墙窗户 -->
        <polygon :points="ptsStr([pt(0.35, 0, 14), pt(0.85, 0, 14), pt(0.85, 0, 29), pt(0.35, 0, 29)])" class="iso-win" />
        <polygon :points="ptsStr([pt(2.15, 0, 14), pt(2.65, 0, 14), pt(2.65, 0, 29), pt(2.15, 0, 29)])" class="iso-win" />
        <polygon :points="ptsStr([pt(0, 0.35, 14), pt(0, 0.85, 14), pt(0, 0.85, 29), pt(0, 0.35, 29)])" class="iso-win" />
        <polygon :points="ptsStr([pt(0, 2.15, 14), pt(0, 2.65, 14), pt(0, 2.65, 29), pt(0, 2.15, 29)])" class="iso-win" />

        <!-- 9 宫格地板与家具 -->
        <g v-for="cell in isoCells" :key="cell.key" class="iso-room-g" @click="selectedKey = cell.key">
          <polygon
            :points="floorPoly(cell.r, cell.c, 0.015)"
            :fill="zoneFill(cell.zoneTone)"
            :stroke="selectedKey === cell.key ? 'var(--xx-seal)' : 'var(--fsm-grid-line)'"
            :stroke-width="selectedKey === cell.key ? 2.6 : 0.9"
          />

          <g v-if="showFurniture" pointer-events="none">
            <!-- 主卧 / 次卧 -->
            <template v-if="cell.room === 'master' || cell.room === 'second'">
              <polygon :points="boxPolys(cell.c + 0.22, cell.r + 0.16, cell.c + 0.78, cell.r + 0.72, 0, 10).left" fill="#cbb9a1" />
              <polygon :points="boxPolys(cell.c + 0.22, cell.r + 0.16, cell.c + 0.78, cell.r + 0.72, 0, 10).right" fill="#b49e84" />
              <polygon :points="boxPolys(cell.c + 0.22, cell.r + 0.16, cell.c + 0.78, cell.r + 0.72, 0, 10).top" :fill="cell.room === 'master' ? '#d8c5ae' : '#c8d0c6'" stroke="#96846f" stroke-width="0.6" />
              <polygon :points="boxPolys(cell.c + 0.27, cell.r + 0.2, cell.c + 0.47, cell.r + 0.34, 10, 14).top" fill="#fffaf3" stroke="#b9a993" stroke-width="0.6" />
              <polygon :points="boxPolys(cell.c + 0.53, cell.r + 0.2, cell.c + 0.73, cell.r + 0.34, 10, 14).top" fill="#fffaf3" stroke="#b9a993" stroke-width="0.6" />
              <polygon :points="wallQuad(cell.c + 0.2, cell.r + 0.15, cell.c + 0.8, cell.r + 0.15, 19)" fill="#7d6048" />
            </template>

            <!-- 书房/办公 -->
            <template v-else-if="cell.room === 'study'">
              <polygon :points="boxPolys(cell.c + 0.2, cell.r + 0.18, cell.c + 0.8, cell.r + 0.48, 8, 12).left" fill="#9a7554" />
              <polygon :points="boxPolys(cell.c + 0.2, cell.r + 0.18, cell.c + 0.8, cell.r + 0.48, 8, 12).right" fill="#826043" />
              <polygon :points="boxPolys(cell.c + 0.2, cell.r + 0.18, cell.c + 0.8, cell.r + 0.48, 8, 12).top" fill="#c7a078" stroke="#7a5b3f" stroke-width="0.6" />
              <polygon :points="ptsStr([pt(cell.c + 0.38, cell.r + 0.28, 12), pt(cell.c + 0.62, cell.r + 0.28, 12), pt(cell.c + 0.62, cell.r + 0.28, 25), pt(cell.c + 0.38, cell.r + 0.28, 25)])" fill="#454d59" stroke="#2c323b" stroke-width="0.6" />
              <polygon :points="boxPolys(cell.c + 0.4, cell.r + 0.56, cell.c + 0.6, cell.r + 0.72, 0, 8).top" fill="#6f8472" stroke="#48574a" stroke-width="0.6" />
            </template>

            <!-- 客厅（合并时只在主格绘制宽幕地毯沙发，副格绘制茶几/绿植） -->
            <template v-else-if="cell.room === 'living'">
              <template v-if="!mergedLiving || cell.key === mergedLiving.primary.key">
                <polygon :points="ptsStr([pt(cell.c + 0.16, cell.r + 0.18, 0.5), pt(cell.c + 0.84, cell.r + 0.18, 0.5), pt(cell.c + 0.84, cell.r + 0.82, 0.5), pt(cell.c + 0.16, cell.r + 0.82, 0.5)])" fill="rgba(140,110,47,0.12)" stroke="rgba(140,110,47,0.35)" stroke-width="0.7" />
                <polygon :points="boxPolys(cell.c + 0.2, cell.r + 0.2, cell.c + 0.78, cell.r + 0.4, 0, 12).left" fill="#9c8a75" />
                <polygon :points="boxPolys(cell.c + 0.2, cell.r + 0.2, cell.c + 0.78, cell.r + 0.4, 0, 12).right" fill="#85735f" />
                <polygon :points="boxPolys(cell.c + 0.2, cell.r + 0.2, cell.c + 0.78, cell.r + 0.4, 0, 12).top" fill="#baa790" stroke="#7d6c59" stroke-width="0.6" />
                <polygon :points="boxPolys(cell.c + 0.34, cell.r + 0.52, cell.c + 0.66, cell.r + 0.72, 0, 7).left" fill="#8b6b4d" />
                <polygon :points="boxPolys(cell.c + 0.34, cell.r + 0.52, cell.c + 0.66, cell.r + 0.72, 0, 7).right" fill="#73563c" />
                <polygon :points="boxPolys(cell.c + 0.34, cell.r + 0.52, cell.c + 0.66, cell.r + 0.72, 0, 7).top" fill="#b38f6a" stroke="#6d5239" stroke-width="0.6" />
              </template>
              <template v-else>
                <polygon :points="ptsStr([pt(cell.c + 0.14, cell.r + 0.2, 0.5), pt(cell.c + 0.86, cell.r + 0.2, 0.5), pt(cell.c + 0.86, cell.r + 0.76, 0.5), pt(cell.c + 0.14, cell.r + 0.76, 0.5)])" fill="rgba(140,110,47,0.09)" stroke="rgba(140,110,47,0.28)" stroke-width="0.7" />
                <polygon :points="boxPolys(cell.c + 0.28, cell.r + 0.3, cell.c + 0.68, cell.r + 0.52, 0, 8).left" fill="#8b6b4d" />
                <polygon :points="boxPolys(cell.c + 0.28, cell.r + 0.3, cell.c + 0.68, cell.r + 0.52, 0, 8).right" fill="#73563c" />
                <polygon :points="boxPolys(cell.c + 0.28, cell.r + 0.3, cell.c + 0.68, cell.r + 0.52, 0, 8).top" fill="#b38f6a" stroke="#6d5239" stroke-width="0.6" />
                <circle :cx="pt(cell.c + 0.78, cell.r + 0.66, 10)[0]" :cy="pt(cell.c + 0.78, cell.r + 0.66, 10)[1]" r="6.5" fill="#5e9b6b" stroke="#3c6b46" stroke-width="0.7" />
              </template>
            </template>

            <!-- 餐厅 -->
            <template v-else-if="cell.room === 'dining'">
              <polygon :points="boxPolys(cell.c + 0.26, cell.r + 0.28, cell.c + 0.74, cell.r + 0.68, 6, 11).left" fill="#8e6c4c" />
              <polygon :points="boxPolys(cell.c + 0.26, cell.r + 0.28, cell.c + 0.74, cell.r + 0.68, 6, 11).right" fill="#76573b" />
              <polygon :points="boxPolys(cell.c + 0.26, cell.r + 0.28, cell.c + 0.74, cell.r + 0.68, 6, 11).top" fill="#c39d75" stroke="#74563a" stroke-width="0.6" />
            </template>

            <!-- 厨房 -->
            <template v-else-if="cell.room === 'kitchen'">
              <polygon :points="boxPolys(cell.c + 0.16, cell.r + 0.16, cell.c + 0.84, cell.r + 0.44, 0, 14).left" fill="#b9b2a8" />
              <polygon :points="boxPolys(cell.c + 0.16, cell.r + 0.16, cell.c + 0.84, cell.r + 0.44, 0, 14).right" fill="#9c958b" />
              <polygon :points="boxPolys(cell.c + 0.16, cell.r + 0.16, cell.c + 0.84, cell.r + 0.44, 0, 14).top" fill="#dfd9cf" stroke="#857f77" stroke-width="0.6" />
              <ellipse :cx="pt(cell.c + 0.36, cell.r + 0.3, 14.5)[0]" :cy="pt(cell.c + 0.36, cell.r + 0.3, 14.5)[1]" rx="6" ry="3.2" fill="#46423d" />
              <ellipse :cx="pt(cell.c + 0.6, cell.r + 0.3, 14.5)[0]" :cy="pt(cell.c + 0.6, cell.r + 0.3, 14.5)[1]" rx="6" ry="3.2" fill="#46423d" />
            </template>

            <!-- 卫生间 -->
            <template v-else-if="cell.room === 'bath'">
              <polygon :points="boxPolys(cell.c + 0.2, cell.r + 0.18, cell.c + 0.56, cell.r + 0.42, 0, 12).top" fill="#f3f6f8" stroke="#9aa8b2" stroke-width="0.7" />
              <ellipse :cx="pt(cell.c + 0.68, cell.r + 0.56, 8)[0]" :cy="pt(cell.c + 0.68, cell.r + 0.56, 8)[1]" rx="9" ry="5.5" fill="#f7fafc" stroke="#9aa8b2" stroke-width="0.8" />
            </template>

            <!-- 阳台 -->
            <template v-else-if="cell.room === 'balcony'">
              <circle :cx="pt(cell.c + 0.32, cell.r + 0.38, 12)[0]" :cy="pt(cell.c + 0.32, cell.r + 0.38, 12)[1]" r="8" fill="#5e9b6b" stroke="#3c6b46" stroke-width="0.7" />
              <circle :cx="pt(cell.c + 0.64, cell.r + 0.5, 10)[0]" :cy="pt(cell.c + 0.64, cell.r + 0.5, 10)[1]" r="6.5" fill="#6fb07c" stroke="#3c6b46" stroke-width="0.7" />
            </template>

            <!-- 玄关 -->
            <template v-else-if="cell.room === 'entry'">
              <polygon :points="boxPolys(cell.c + 0.16, cell.r + 0.44, cell.c + 0.36, cell.r + 0.84, 0, 16).left" fill="#9c7a58" />
              <polygon :points="boxPolys(cell.c + 0.16, cell.r + 0.44, cell.c + 0.36, cell.r + 0.84, 0, 16).top" fill="#c3a17d" stroke="#7d6044" stroke-width="0.6" />
              <polygon :points="ptsStr([pt(cell.c + 0.4, cell.r + 0.4, 0.8), pt(cell.c + 0.72, cell.r + 0.4, 0.8), pt(cell.c + 0.72, cell.r + 0.66, 0.8), pt(cell.c + 0.4, cell.r + 0.66, 0.8)])" fill="#8f3226" opacity="0.58" />
            </template>

            <!-- 储物间 -->
            <template v-else>
              <polygon :points="boxPolys(cell.c + 0.25, cell.r + 0.24, cell.c + 0.55, cell.r + 0.54, 0, 12).left" fill="#b7a48a" />
              <polygon :points="boxPolys(cell.c + 0.25, cell.r + 0.24, cell.c + 0.55, cell.r + 0.54, 0, 12).top" fill="#d3c3ad" stroke="#8f7e67" stroke-width="0.6" />
            </template>
          </g>

          <!-- 内部隔断线（合并客厅之间不画隔墙） -->
          <line
            v-if="hasInnerDivider(cell, 'right')"
            :x1="pt(cell.c + 1, cell.r + 0.04, 0)[0]" :y1="pt(cell.c + 1, cell.r + 0.04, 0)[1]"
            :x2="pt(cell.c + 1, cell.r + 0.96, 0)[0]" :y2="pt(cell.c + 1, cell.r + 0.96, 0)[1]"
            stroke="var(--fsm-inner-wall)" stroke-width="2" opacity="0.65"
          />
          <line
            v-if="hasInnerDivider(cell, 'bottom')"
            :x1="pt(cell.c + 0.04, cell.r + 1, 0)[0]" :y1="pt(cell.c + 0.04, cell.r + 1, 0)[1]"
            :x2="pt(cell.c + 0.96, cell.r + 1, 0)[0]" :y2="pt(cell.c + 0.96, cell.r + 1, 0)[1]"
            stroke="var(--fsm-inner-wall)" stroke-width="2" opacity="0.65"
          />
        </g>

        <!-- 前方剖面低矮外墙 -->
        <polygon :points="wallQuad(0, 3, 3, 3, CURB_H)" class="iso-wall-front" />
        <polygon :points="wallQuad(3, 0, 3, 3, CURB_H)" class="iso-wall-front-r" />

        <!-- 顶层胶囊标签（合并客厅显示一个居中大标签） -->
        <g pointer-events="none">
          <template v-for="cell in isoCells" :key="`lbl-${cell.key}`">
            <g
              v-if="!mergedLiving || cell.key !== mergedLiving.secondary.key"
              :transform="`translate(${pt(
                mergedLiving && cell.key === mergedLiving.primary.key ? mergedLiving.centerC + 0.5 : cell.c + 0.5,
                mergedLiving && cell.key === mergedLiving.primary.key ? mergedLiving.centerR + 0.72 : cell.r + 0.84,
                0,
              )[0].toFixed(1)}, ${pt(
                mergedLiving && cell.key === mergedLiving.primary.key ? mergedLiving.centerC + 0.5 : cell.c + 0.5,
                mergedLiving && cell.key === mergedLiving.primary.key ? mergedLiving.centerR + 0.72 : cell.r + 0.84,
                0,
              )[1].toFixed(1)})`"
            >
              <rect
                :x="mergedLiving && cell.key === mergedLiving.primary.key ? -44 : -38"
                y="-12"
                :width="mergedLiving && cell.key === mergedLiving.primary.key ? 88 : 76"
                height="23"
                rx="5"
                class="iso-pill-bg"
                :stroke="(mergedLiving && cell.key === mergedLiving.primary.key ? mergedLiving.keys.includes(selectedKey) : selectedKey === cell.key) ? 'var(--xx-seal)' : 'var(--fsm-pill-border)'"
                :stroke-width="(mergedLiving && cell.key === mergedLiving.primary.key ? mergedLiving.keys.includes(selectedKey) : selectedKey === cell.key) ? 1.4 : 0.8"
              />
              <text x="0" y="-1.5" text-anchor="middle" class="iso-lbl-room">
                {{ mergedLiving && cell.key === mergedLiving.primary.key ? '宽幕大横厅' : ROOM_NAME[cell.room] }}{{ (mergedLiving && cell.key === mergedLiving.primary.key ? (mergedLiving.primary.zoneTone === 'golden' || mergedLiving.secondary.zoneTone === 'golden') : cell.zoneTone === 'golden') ? ' ★' : '' }}
              </text>
              <text x="0" y="8.5" text-anchor="middle" class="iso-lbl-sub">
                <template v-if="mergedLiving && cell.key === mergedLiving.primary.key">
                  {{ mergedLiving.primary.dirLabel }}/{{ mergedLiving.secondary.dirLabel }}
                </template>
                <template v-else>
                  {{ cell.dirLabel }}{{ cell.kua ? `·${cell.kua.star}` : '' }}{{ showStars ? `·${cell.star.starNum}${cell.star.starName.slice(1, 2)}` : '' }}
                </template>
              </text>
            </g>
          </template>
        </g>

        <!-- 真实外墙入户门洞 -->
        <g v-if="doorOpening" pointer-events="none">
          <polygon
            :points="wallQuad(doorOpening.u1, doorOpening.v1, doorOpening.u2, doorOpening.v2, doorOpening.edge === 'S' || doorOpening.edge === 'E' ? 30 : 20)"
            fill="#8f3226" stroke="#fff7ec" stroke-width="1.2"
          />
          <g :transform="`translate(${doorMidPt()[0]}, ${doorMidPt()[1] - (doorOpening.edge === 'S' || doorOpening.edge === 'E' ? 22 : 14)})`">
            <rect x="-22" y="-10" width="44" height="19" rx="5" fill="#8f3226" stroke="#fff7ec" stroke-width="1" />
            <text x="0" y="3" text-anchor="middle" fill="#fffaf4" font-size="10.5" font-weight="700">{{ tr('入户门', 'Door') }}</text>
          </g>
        </g>

        <!-- 罗盘四极方位（固定不动） -->
        <text x="466" y="76" text-anchor="middle" class="iso-compass">{{ tr('南 · 离（火）', 'S') }}</text>
        <text x="174" y="328" text-anchor="middle" class="iso-compass">{{ tr('北 · 坎（水）', 'N') }}</text>
        <text x="174" y="76" text-anchor="middle" class="iso-compass">{{ tr('东 · 震（木）', 'E') }}</text>
        <text x="466" y="328" text-anchor="middle" class="iso-compass">{{ tr('西 · 兑（金）', 'W') }}</text>
      </svg>
    </div>

    <!-- ================= 2D 建筑平面蓝图 ================= -->
    <div v-else class="fsm-svg-stage">
      <svg class="fsm-2d-svg" :viewBox="`0 0 ${B_SIZE} ${B_SIZE}`" role="img" :aria-label="tr('2D 户型平面风水蓝图', '2D architectural Feng Shui plan')">
        <text :x="B_SIZE / 2" y="20" text-anchor="middle" class="iso-compass">{{ tr('南 · 离（火）', 'South (S)') }}</text>
        <text :x="B_SIZE / 2" :y="B_SIZE - 10" text-anchor="middle" class="iso-compass">{{ tr('北 · 坎（水）', 'North (N)') }}</text>
        <text x="16" :y="B_SIZE / 2" text-anchor="middle" class="iso-compass">{{ tr('东', 'E') }}</text>
        <text :x="B_SIZE - 16" :y="B_SIZE / 2" text-anchor="middle" class="iso-compass">{{ tr('西', 'W') }}</text>

        <rect :x="B_PAD - 4" :y="B_PAD - 4" :width="B_CELL * 3 + 8" :height="B_CELL * 3 + 8" rx="4" fill="none" stroke="var(--xx-border-strong)" stroke-width="6" />

        <g v-for="cell in cells" :key="cell.key" class="iso-room-g" @click="selectedKey = cell.key">
          <rect
            :x="bx(cell.c)" :y="by(cell.r)" :width="B_CELL" :height="B_CELL"
            :fill="zoneFill(cell.zoneTone)"
            :stroke="selectedKey === cell.key ? 'var(--xx-seal)' : 'none'"
            :stroke-width="selectedKey === cell.key ? 2.6 : 0"
          />
          <!-- 仅在不属于合并大横厅内界时画内墙线 -->
          <line v-if="hasInnerDivider(cell, 'right')" :x1="bx(cell.c + 1)" :y1="by(cell.r)" :x2="bx(cell.c + 1)" :y2="by(cell.r + 1)" stroke="var(--fsm-inner-wall)" stroke-width="2" />
          <line v-if="hasInnerDivider(cell, 'bottom')" :x1="bx(cell.c)" :y1="by(cell.r + 1)" :x2="bx(cell.c + 1)" :y2="by(cell.r + 1)" stroke="var(--fsm-inner-wall)" stroke-width="2" />

          <!-- 2D 顶视家具 -->
          <g v-if="showFurniture" pointer-events="none" opacity="0.88">
            <template v-if="cell.room === 'master' || cell.room === 'second'">
              <rect :x="bx(cell.c) + 22" :y="by(cell.r) + 22" width="60" height="44" rx="3" fill="#e2d1ba" stroke="#8a7459" stroke-width="1.2" />
              <rect :x="bx(cell.c) + 26" :y="by(cell.r) + 25" width="22" height="11" rx="2" fill="#fffaf3" stroke="#9e8b73" stroke-width="0.9" />
              <rect :x="bx(cell.c) + 56" :y="by(cell.r) + 25" width="22" height="11" rx="2" fill="#fffaf3" stroke="#9e8b73" stroke-width="0.9" />
            </template>
            <template v-else-if="cell.room === 'study'">
              <rect :x="bx(cell.c) + 22" :y="by(cell.r) + 22" width="60" height="22" rx="2" fill="#c9a37a" stroke="#7d5d3f" stroke-width="1.2" />
              <rect :x="bx(cell.c) + 40" :y="by(cell.r) + 26" width="24" height="6" rx="1" fill="#46505c" />
              <circle :cx="bx(cell.c) + 52" :cy="by(cell.r) + 54" r="7" fill="#6f8572" stroke="#455648" stroke-width="1" />
            </template>
            <template v-else-if="cell.room === 'living'">
              <template v-if="!mergedLiving || cell.key === mergedLiving.primary.key">
                <rect :x="bx(cell.c) + 20" :y="by(cell.r) + 22" width="64" height="16" rx="3" fill="#bfb09c" stroke="#7c6d5a" stroke-width="1.1" />
                <rect :x="bx(cell.c) + 34" :y="by(cell.r) + 46" width="36" height="16" rx="2" fill="#b7956f" stroke="#75593d" stroke-width="1.1" />
              </template>
              <template v-else>
                <rect :x="bx(cell.c) + 18" :y="by(cell.r) + 24" width="70" height="46" rx="4" fill="rgba(140,110,47,0.12)" stroke="rgba(140,110,47,0.35)" stroke-width="1" stroke-dasharray="3 2" />
                <circle :cx="bx(cell.c) + 42" :cy="by(cell.r) + 46" r="10" fill="#c7a57e" stroke="#7a5e40" stroke-width="1" />
                <circle :cx="bx(cell.c) + 72" :cy="by(cell.r) + 54" r="7.5" fill="#5e9b6b" stroke="#3c6b46" stroke-width="0.9" />
              </template>
            </template>
            <template v-else-if="cell.room === 'dining'">
              <rect :x="bx(cell.c) + 30" :y="by(cell.r) + 28" width="44" height="30" rx="5" fill="#c8a27b" stroke="#7d5f41" stroke-width="1.2" />
            </template>
            <template v-else-if="cell.room === 'kitchen'">
              <rect :x="bx(cell.c) + 18" :y="by(cell.r) + 22" width="68" height="22" fill="#ded8cf" stroke="#857f76" stroke-width="1.1" />
              <circle :cx="bx(cell.c) + 38" :cy="by(cell.r) + 33" r="6" fill="#4b4640" />
              <circle :cx="bx(cell.c) + 64" :cy="by(cell.r) + 33" r="6" fill="#4b4640" />
            </template>
            <template v-else-if="cell.room === 'bath'">
              <rect :x="bx(cell.c) + 18" :y="by(cell.r) + 22" width="34" height="20" rx="2" fill="#f3f7fa" stroke="#96a5b0" stroke-width="1.1" />
              <ellipse :cx="bx(cell.c) + 74" :cy="by(cell.r) + 38" rx="10" ry="13" fill="#f7fafc" stroke="#96a5b0" stroke-width="1.1" />
            </template>
            <template v-else-if="cell.room === 'balcony'">
              <circle :cx="bx(cell.c) + 34" :cy="by(cell.r) + 38" r="10" fill="#5e9b6b" stroke="#3c6b46" stroke-width="1" />
              <circle :cx="bx(cell.c) + 68" :cy="by(cell.r) + 38" r="8.5" fill="#70b37e" stroke="#3c6b46" stroke-width="1" />
            </template>
            <template v-else-if="cell.room === 'entry'">
              <rect :x="bx(cell.c) + 34" :y="by(cell.r) + 32" width="36" height="18" rx="2" fill="#8f3226" opacity="0.55" />
            </template>
            <template v-else>
              <rect :x="bx(cell.c) + 28" :y="by(cell.r) + 26" width="24" height="22" fill="#d3c3ad" stroke="#8f7e67" stroke-width="1" />
              <rect :x="bx(cell.c) + 56" :y="by(cell.r) + 28" width="22" height="20" fill="#c7b59d" stroke="#8f7e67" stroke-width="1" />
            </template>
          </g>

          <text :x="bx(cell.c) + 7" :y="by(cell.r) + 15" class="bp-dir">{{ cell.dirLabel }}{{ cell.zoneTone === 'golden' ? ' ★' : '' }}</text>
          <text v-if="showStars" :x="bx(cell.c) + B_CELL - 7" :y="by(cell.r) + 15" text-anchor="end" class="bp-star" :class="`fly-${cell.star.tone}`">
            {{ cell.star.starNum }}{{ cell.star.starName.slice(1, 2) }}
          </text>
          <template v-if="!mergedLiving || cell.room !== 'living'">
            <text :x="bx(cell.c) + B_CELL / 2" :y="by(cell.r) + B_CELL - 22" text-anchor="middle" class="bp-room">
              {{ ROOM_NAME[cell.room] }}
            </text>
            <text :x="bx(cell.c) + B_CELL / 2" :y="by(cell.r) + B_CELL - 8" text-anchor="middle" class="bp-kua">
              {{ cell.kua ? `${cell.kua.star}（${cell.trigram}）` : tr('明堂中宫', 'Center') }}
            </text>
          </template>

          <rect v-if="cell.isDoor && cell.r === 0" :x="bx(cell.c) + 34" :y="by(cell.r) - 7" width="38" height="10" rx="2" fill="#8f3226" />
          <rect v-if="cell.isDoor && cell.r === 2" :x="bx(cell.c) + 34" :y="by(cell.r) + B_CELL - 3" width="38" height="10" rx="2" fill="#8f3226" />
          <rect v-if="cell.isDoor && cell.c === 0" :x="bx(cell.c) - 7" :y="by(cell.r) + 34" width="10" height="38" rx="2" fill="#8f3226" />
          <rect v-if="cell.isDoor && cell.c === 2" :x="bx(cell.c) + B_CELL - 3" :y="by(cell.r) + 34" width="10" height="38" rx="2" fill="#8f3226" />
        </g>

        <!-- 2D 合并大横厅居中单一标题（带底衬胶囊，旋转至竖厅也不遮家具文字） -->
        <g
          v-if="mergedLiving"
          pointer-events="none"
          :transform="`translate(${(bx(mergedLiving.centerC) + B_CELL / 2).toFixed(1)}, ${(mergedLiving.sameRow ? by(mergedLiving.centerR) + B_CELL - 19 : by(mergedLiving.centerR) + B_CELL / 2).toFixed(1)})`"
        >
          <rect
            x="-46"
            y="-14"
            width="92"
            height="30"
            rx="6"
            class="iso-pill-bg"
            :stroke="mergedLiving.keys.includes(selectedKey) ? 'var(--xx-seal)' : 'var(--fsm-pill-border)'"
            :stroke-width="mergedLiving.keys.includes(selectedKey) ? 1.4 : 0.9"
          />
          <text x="0" y="-1" text-anchor="middle" class="bp-room">宽幕大横厅</text>
          <text x="0" y="11" text-anchor="middle" class="bp-kua">
            {{ mergedLiving.primary.dirLabel }} / {{ mergedLiving.secondary.dirLabel }}
          </text>
        </g>
      </svg>
    </div>

    <!-- 图例 -->
    <div class="fsm-legend">
      <span class="fsm-leg"><i class="dot-golden"></i>{{ tr('黄金位（吉∩喜用）', 'Golden (Good+Fav)') }}</span>
      <span class="fsm-leg"><i class="dot-good"></i>{{ tr('命卦吉方', 'Auspicious') }}</span>
      <span class="fsm-leg"><i class="dot-caution"></i>{{ tr('平/留意位', 'Caution') }}</span>
      <span class="fsm-leg"><i class="dot-danger"></i>{{ tr('宜静压凶（绝命/五黄/二黑）', 'Quiet / Bath / Storage') }}</span>
      <span class="fsm-leg"><i class="dot-door"></i>{{ tr('红标 = 入户门', 'Red = Door') }}</span>
    </div>

    <!-- 点击房间详解 -->
    <div class="fsm-sel-box">
      <div class="fsm-sel-head">
        <strong>
          {{ ROOM_NAME[activeCell.room] }}（{{ activeCell.dirLabel }} · {{ activeCell.trigram }}<span :class="elClass(activeCell.element)">{{ activeCell.element }}</span>）
        </strong>
        <span v-if="activeCell.kua" class="xt-badge" :class="activeCell.kua.isAuspicious ? 'is-good' : 'is-warn'">
          {{ tr('八宅：', 'Kua: ') }}{{ activeCell.kua.star }}
        </span>
        <span class="xt-badge" :class="activeCell.star.tone === 'auspicious' ? 'is-good' : activeCell.star.tone === 'caution' ? 'is-warn' : 'is-gold'">
          {{ summary.flyingYear }}{{ tr('飞星：', ' Star: ') }}{{ activeCell.star.starName }}
        </span>
      </div>
      <p class="fsm-sel-desc"><strong>{{ tr('这间怎么摆：', 'How to arrange: ') }}</strong>{{ ROOM_HOW_TO[activeCell.room] }}</p>
      <p v-if="activeCell.kua" class="fsm-sel-desc"><strong>{{ tr('命卦吉凶：', 'Kua note: ') }}</strong>{{ activeCell.kua.tip }}</p>
      <p class="fsm-sel-desc"><strong>{{ tr('流年调和：', 'Annual tip: ') }}</strong>{{ activeCell.star.meaning }}；{{ activeCell.star.remedy }}</p>
    </div>

    <!-- 照做清单（3+2 平衡布局） -->
    <div class="fsm-howto">
      <div class="fsm-howto-head">
        <h4>{{ tr('具体怎么摆 · 照做清单（床 / 书桌 / 沙发 / 门 / 忌动位）', 'Practical Placement Checklist') }}</h4>
        <span>{{ tr('随户型旋转与镜像实时重新诊断', 'Updates live as you rotate or mirror') }}</span>
      </div>
      <div class="fsm-howto-grid">
        <article v-for="item in placementGuide" :key="item.title" class="fsm-howto-card">
          <div class="fsm-howto-top">
            <span class="fsm-howto-ico">{{ item.icon }}</span>
            <div>
              <strong>{{ item.title }}</strong>
              <small>{{ item.where }}</small>
            </div>
          </div>
          <p class="fsm-howto-p">{{ item.how }}</p>
          <p class="fsm-howto-avoid"><strong>{{ tr('避忌：', 'Avoid: ') }}</strong>{{ item.avoid }}</p>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fsm-wrap {
  --fsm-z-golden: #efe2be;
  --fsm-z-good: #dcebe3;
  --fsm-z-caution: #f2ecde;
  --fsm-z-danger: #f3ded9;
  --fsm-z-center: #f7f3ea;
  --fsm-pill-bg: rgba(255, 251, 245, 0.9);
  --fsm-pill-border: rgba(120, 96, 68, 0.25);
  --fsm-grid-line: rgba(120, 96, 68, 0.34);
  --fsm-inner-wall: rgba(105, 84, 60, 0.56);

  margin-top: 0.9rem;
  padding: 0.9rem 0.98rem;
  border-radius: 0.65rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.fsm-wrap.is-dark {
  --fsm-z-golden: #463a21;
  --fsm-z-good: #21382e;
  --fsm-z-caution: #322f28;
  --fsm-z-danger: #472925;
  --fsm-z-center: #2a2722;
  --fsm-pill-bg: rgba(28, 25, 22, 0.92);
  --fsm-pill-border: rgba(200, 175, 130, 0.36);
  --fsm-grid-line: rgba(190, 168, 132, 0.32);
  --fsm-inner-wall: rgba(190, 168, 132, 0.52);
}

.fsm-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 0.75rem;
}

.fsm-seg {
  display: inline-flex;
  padding: 0.16rem;
  border-radius: 999px;
  background: var(--xx-surface-soft);
  border: 1px solid var(--xx-border);
}

.fsm-seg-btn {
  padding: 0.28rem 0.72rem;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--sl-color-gray-2);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}

.fsm-seg-btn.is-active {
  background: var(--xx-seal);
  color: #fffaf4;
}

.fsm-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.36rem;
}

.fsm-select-lbl {
  display: inline-flex;
  align-items: center;
  gap: 0.26rem;
  font-size: 0.74rem;
  color: var(--sl-color-gray-2);
}

.fsm-select-lbl select {
  height: 1.8rem;
  padding: 0 0.38rem;
  border-radius: 0.38rem;
  border: 1px solid var(--xx-border-strong);
  background: var(--xx-surface);
  color: var(--sl-color-white);
  font-size: 0.74rem;
}

.fsm-toggle {
  height: 1.8rem;
  padding: 0 0.55rem;
  border-radius: 0.38rem;
  border: 1px solid var(--xx-border);
  background: var(--xx-surface);
  color: var(--sl-color-gray-2);
  font-size: 0.74rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.fsm-toggle.is-on {
  border-color: var(--xx-gold);
  background: var(--xx-gold-soft);
  color: var(--xx-gold);
}

.fsm-guide-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 0.22rem 0.7rem;
  margin-top: 0.58rem;
  padding: 0.52rem 0.72rem;
  border-radius: 0.48rem;
  background: var(--xx-surface-soft);
  font-size: 0.74rem;
  line-height: 1.5;
  color: var(--sl-color-gray-2);
}

.fsm-guide-strip strong {
  color: var(--xx-seal);
}

.fsm-guide-tip {
  color: var(--sl-color-gray-3);
}

.fsm-svg-stage {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 0.65rem;
  padding: 0.55rem 0.2rem;
  border-radius: 0.58rem;
  background: radial-gradient(circle at 50% 48%, var(--xx-surface-soft), transparent 80%);
}

.fsm-iso-svg {
  width: 100%;
  max-width: 44rem;
  height: auto;
  display: block;
}

.fsm-2d-svg {
  width: 100%;
  max-width: 28rem;
  height: auto;
  display: block;
}

.iso-plinth-left {
  fill: color-mix(in srgb, var(--xx-border-strong) 82%, #4c3d2d);
  stroke: var(--xx-border-strong);
  stroke-width: 0.8;
}

.iso-plinth-right {
  fill: color-mix(in srgb, var(--xx-border-strong) 92%, #31261b);
  stroke: var(--xx-border-strong);
  stroke-width: 0.8;
}

.iso-wall-back-r {
  fill: color-mix(in srgb, var(--xx-surface) 92%, #d8cbb6);
  stroke: var(--xx-border-strong);
  stroke-width: 1;
}

.iso-wall-back-l {
  fill: color-mix(in srgb, var(--xx-surface) 84%, #c6b69d);
  stroke: var(--xx-border-strong);
  stroke-width: 1;
}

.iso-wall-cap {
  fill: color-mix(in srgb, var(--xx-border-strong) 78%, #6e5c48);
}

.iso-win {
  fill: rgba(154, 200, 224, 0.55);
  stroke: #6f8899;
  stroke-width: 1.1;
}

.iso-wall-front {
  fill: color-mix(in srgb, var(--xx-gold) 28%, var(--xx-surface));
  stroke: var(--xx-border-strong);
  stroke-width: 0.9;
  opacity: 0.68;
}

.iso-wall-front-r {
  fill: color-mix(in srgb, var(--xx-gold) 18%, var(--xx-border-strong));
  stroke: var(--xx-border-strong);
  stroke-width: 0.9;
  opacity: 0.62;
}

.iso-room-g {
  cursor: pointer;
}

.iso-room-g:hover polygon:first-child,
.iso-room-g:hover rect:first-child {
  filter: brightness(0.96);
}

.iso-pill-bg {
  fill: var(--fsm-pill-bg);
}

.iso-lbl-room {
  font-family: var(--font-serif);
  font-size: 9.8px;
  font-weight: 700;
  fill: var(--sl-color-white);
}

.iso-lbl-sub {
  font-size: 7.8px;
  font-weight: 600;
  fill: var(--sl-color-gray-2);
}

.iso-compass {
  font-family: var(--font-serif);
  font-size: 12px;
  font-weight: 700;
  fill: var(--xx-gold);
  letter-spacing: 0.06em;
}

.bp-dir {
  font-size: 9.5px;
  font-weight: 700;
  fill: var(--sl-color-gray-2);
}

.bp-star {
  font-size: 9.5px;
  font-weight: 700;
  fill: var(--sl-color-gray-2);
}

.bp-star.fly-auspicious {
  fill: var(--xx-auspicious);
}

.bp-star.fly-caution {
  fill: var(--xx-seal);
}

.bp-room {
  font-family: var(--font-serif);
  font-size: 12.5px;
  font-weight: 700;
  fill: var(--sl-color-white);
}

.bp-kua {
  font-size: 9.5px;
  fill: var(--sl-color-gray-2);
}

.fsm-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.38rem 0.85rem;
  margin-top: 0.55rem;
  font-size: 0.72rem;
  color: var(--sl-color-gray-2);
}

.fsm-leg {
  display: inline-flex;
  align-items: center;
  gap: 0.28rem;
}

.fsm-leg i {
  display: inline-block;
  width: 0.72rem;
  height: 0.72rem;
  border-radius: 0.18rem;
  border: 1px solid var(--xx-border-strong);
}

.dot-golden { background: var(--fsm-z-golden); }
.dot-good { background: var(--fsm-z-good); }
.dot-caution { background: var(--fsm-z-caution); }
.dot-danger { background: var(--fsm-z-danger); }
.dot-door { background: #8f3226; border-color: #8f3226; }

.fsm-sel-box {
  margin-top: 0.72rem;
  padding: 0.65rem 0.8rem;
  border-radius: 0.5rem;
  border: 1px solid var(--xx-border);
  background: var(--xx-surface);
}

.fsm-sel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.55rem;
  font-size: 0.84rem;
  margin-bottom: 0.24rem;
}

.fsm-sel-desc {
  margin: 0.18rem 0 0;
  font-size: 0.79rem;
  line-height: 1.56;
  color: var(--sl-color-gray-2);
}

.fsm-howto {
  margin-top: 0.9rem;
  padding-top: 0.78rem;
  border-top: 1px dashed var(--xx-border-strong);
}

.fsm-howto-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.25rem 0.75rem;
  margin-bottom: 0.55rem;
}

.fsm-howto-head h4 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 0.94rem;
  color: var(--sl-color-white);
}

.fsm-howto-head span {
  font-size: 0.73rem;
  color: var(--sl-color-gray-3);
}

.fsm-howto-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0.6rem;
}

.fsm-howto-card {
  grid-column: span 2;
  padding: 0.68rem 0.78rem;
  border-radius: 0.5rem;
  border: 1px solid var(--xx-border);
  background: var(--xx-surface);
}

.fsm-howto-card:nth-child(4),
.fsm-howto-card:nth-child(5) {
  grid-column: span 3;
}

@media (max-width: 820px) {
  .fsm-howto-grid {
    grid-template-columns: 1fr;
  }

  .fsm-howto-card,
  .fsm-howto-card:nth-child(4),
  .fsm-howto-card:nth-child(5) {
    grid-column: span 1;
  }
}

.fsm-howto-top {
  display: flex;
  align-items: flex-start;
  gap: 0.48rem;
  margin-bottom: 0.3rem;
}

.fsm-howto-ico {
  font-size: 1.15rem;
  line-height: 1.2;
}

.fsm-howto-top strong {
  display: block;
  font-size: 0.84rem;
  color: var(--sl-color-white);
}

.fsm-howto-top small {
  font-size: 0.72rem;
  color: var(--xx-seal);
  font-weight: 600;
}

.fsm-howto-p,
.fsm-howto-avoid {
  margin: 0.16rem 0 0;
  font-size: 0.77rem;
  line-height: 1.54;
  color: var(--sl-color-gray-2);
}

@media (max-width: 560px) {
  .fsm-wrap {
    padding: 0.72rem 0.62rem;
  }

  .fsm-guide-strip {
    flex-direction: column;
    gap: 0.18rem;
  }
}
</style>
