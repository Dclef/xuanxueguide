import { Solar } from 'lunar-typescript';

/** 6=老阴(变阳), 7=少阳(静阳), 8=少阴(静阴), 9=老阳(变阴) */
export type YaoValue = 6 | 7 | 8 | 9;
export type WuXing = '木' | '火' | '土' | '金' | '水';

export interface TrigramInfo {
  id: number; // 先天八卦数 1..8: 1乾 2兑 3离 4震 5巽 6坎 7艮 8坤
  code: string; // 自下而上三爻 '111'..'000'
  name: string;
  nature: string;
  element: WuXing;
  symbol: string;
  innerBranches: [string, string, string];
  outerBranches: [string, string, string];
  innerStem: string;
  outerStem: string;
}

export const TRIGRAMS: TrigramInfo[] = [
  {
    id: 1,
    code: '111',
    name: '乾',
    nature: '天',
    element: '金',
    symbol: '☰',
    innerBranches: ['子', '寅', '辰'],
    outerBranches: ['午', '申', '戌'],
    innerStem: '甲',
    outerStem: '壬',
  },
  {
    id: 2,
    code: '110',
    name: '兑',
    nature: '泽',
    element: '金',
    symbol: '☱',
    innerBranches: ['巳', '卯', '丑'],
    outerBranches: ['亥', '酉', '未'],
    innerStem: '丁',
    outerStem: '丁',
  },
  {
    id: 3,
    code: '101',
    name: '离',
    nature: '火',
    element: '火',
    symbol: '☲',
    innerBranches: ['卯', '丑', '亥'],
    outerBranches: ['酉', '未', '巳'],
    innerStem: '己',
    outerStem: '己',
  },
  {
    id: 4,
    code: '100',
    name: '震',
    nature: '雷',
    element: '木',
    symbol: '☳',
    innerBranches: ['子', '寅', '辰'],
    outerBranches: ['午', '申', '戌'],
    innerStem: '庚',
    outerStem: '庚',
  },
  {
    id: 5,
    code: '011',
    name: '巽',
    nature: '风',
    element: '木',
    symbol: '☴',
    innerBranches: ['丑', '亥', '酉'],
    outerBranches: ['未', '巳', '卯'],
    innerStem: '辛',
    outerStem: '辛',
  },
  {
    id: 6,
    code: '010',
    name: '坎',
    nature: '水',
    element: '水',
    symbol: '☵',
    innerBranches: ['寅', '辰', '午'],
    outerBranches: ['申', '戌', '子'],
    innerStem: '戊',
    outerStem: '戊',
  },
  {
    id: 7,
    code: '001',
    name: '艮',
    nature: '山',
    element: '土',
    symbol: '☶',
    innerBranches: ['辰', '午', '申'],
    outerBranches: ['戌', '子', '寅'],
    innerStem: '丙',
    outerStem: '丙',
  },
  {
    id: 8,
    code: '000',
    name: '坤',
    nature: '地',
    element: '土',
    symbol: '☷',
    innerBranches: ['未', '巳', '卯'],
    outerBranches: ['丑', '亥', '酉'],
    innerStem: '乙',
    outerStem: '癸',
  },
];

export const TRIGRAM_BY_CODE = new Map<string, TrigramInfo>(TRIGRAMS.map((t) => [t.code, t]));
export const TRIGRAM_BY_ID = new Map<number, TrigramInfo>(TRIGRAMS.map((t) => [t.id, t]));

export interface HexagramMeta {
  code: string; // 6-bit 自初爻至上爻
  name: string;
  fullName: string;
  palace: string; // 所属八宫名（乾/兑/离/震/巽/坎/艮/坤）
  palaceElement: WuXing;
  shiIndex: number; // 世爻索引 0..5
  yingIndex: number; // 应爻索引 0..5
  special?: '六冲' | '六合' | '游魂' | '归魂';
  guaCi: string;
}

/** 64卦名与简要卦辞（键为 上卦ID-下卦ID） */
const HEX_TABLE: Record<string, { name: string; fullName: string; guaCi: string }> = {
  '1-1': { name: '乾', fullName: '乾为天', guaCi: '元亨利贞。刚健中正，自强不息。' },
  '1-2': { name: '履', fullName: '天泽履', guaCi: '履虎尾，不咥人，亨。慎行守礼则通。' },
  '1-3': { name: '同人', fullName: '天火同人', guaCi: '同人于野，亨，利涉大川。同心协力。' },
  '1-4': { name: '无妄', fullName: '天雷无妄', guaCi: '元亨利贞，其匪正有眚。守正勿妄动。' },
  '1-5': { name: '姤', fullName: '天风姤', guaCi: '女壮，勿用取女。邂逅突变，宜防微杜渐。' },
  '1-6': { name: '讼', fullName: '天水讼', guaCi: '有孚窒惕，中吉，终凶。宜和解忌争讼。' },
  '1-7': { name: '遁', fullName: '天山遁', guaCi: '亨，小利贞。退藏避锋，以退为进。' },
  '1-8': { name: '否', fullName: '天地否', guaCi: '否之匪人，不利君子贞。天地不交，宜守待时。' },

  '2-1': { name: '夬', fullName: '泽天夬', guaCi: '扬于王庭，孚号有厉。果断决断，戒急躁。' },
  '2-2': { name: '兑', fullName: '兑为泽', guaCi: '亨，利贞。和悦沟通，以诚相待。' },
  '2-3': { name: '革', fullName: '泽火革', guaCi: '巳日乃孚，元亨利贞，悔亡。顺时革新。' },
  '2-4': { name: '随', fullName: '泽雷随', guaCi: '元亨利贞，无咎。随顺时势，择善而从。' },
  '2-5': { name: '大过', fullName: '泽风大过', guaCi: '栋桡，利有攸往，亨。重负承压，宜刚柔兼济。' },
  '2-6': { name: '困', fullName: '泽水困', guaCi: '亨，贞，大人吉，无咎。困中守志，待时解脱。' },
  '2-7': { name: '咸', fullName: '泽山咸', guaCi: '亨，利贞，取女吉。感应相通，情意交融。' },
  '2-8': { name: '萃', fullName: '泽地萃', guaCi: '亨，王假有庙，利见大人。汇聚人脉资源。' },

  '3-1': { name: '大有', fullName: '火天大有', guaCi: '元亨。光明丰盛，谦冲守成。' },
  '3-2': { name: '睽', fullName: '火泽睽', guaCi: '小事吉。意见分歧，求同存异可成小事。' },
  '3-3': { name: '离', fullName: '离为火', guaCi: '利贞，亨，畜牝牛吉。附丽光明，明辨是非。' },
  '3-4': { name: '噬嗑', fullName: '火雷噬嗑', guaCi: '亨，利用狱。排除障碍，刚明果断。' },
  '3-5': { name: '鼎', fullName: '火风鼎', guaCi: '元吉，亨。革故鼎新，稳重立业。' },
  '3-6': { name: '未济', fullName: '火水未济', guaCi: '亨，小狐汔济，濡其尾。功败垂成之戒，慎终如始。' },
  '3-7': { name: '旅', fullName: '火山旅', guaCi: '小亨，旅贞吉。行旅变动，谨言慎行。' },
  '3-8': { name: '晋', fullName: '火地晋', guaCi: '康侯用锡马蕃庶。光明晋升，得遇赏识。' },

  '4-1': { name: '大壮', fullName: '雷天大壮', guaCi: '利贞。气势强盛，守礼勿恃强妄进。' },
  '4-2': { name: '归妹', fullName: '雷泽归妹', guaCi: '征凶，无攸利。名分次序未顺，宜慎进。' },
  '4-3': { name: '丰', fullName: '雷火丰', guaCi: '亨，王假之，勿忧，宜日中。盛大丰盈，防盛极转衰。' },
  '4-4': { name: '震', fullName: '震为雷', guaCi: '亨，震来虩虩，笑言哑哑。惊而不乱，动中得福。' },
  '4-5': { name: '恒', fullName: '雷风恒', guaCi: '亨，无咎，利贞。持之以恒，久而成事。' },
  '4-6': { name: '解', fullName: '雷水解', guaCi: '利西南，无所往，其来复吉。险难消解，宜速行动。' },
  '4-7': { name: '小过', fullName: '雷山小过', guaCi: '亨，利贞，可小事，不可大事。宜谦敛慎行。' },
  '4-8': { name: '豫', fullName: '雷地豫', guaCi: '利建侯行师。顺时悦动，未雨绸缪。' },

  '5-1': { name: '小畜', fullName: '风天小畜', guaCi: '亨，密云不雨。蓄积未足，尚待时机。' },
  '5-2': { name: '中孚', fullName: '风泽中孚', guaCi: '豚鱼吉，利涉大川。诚信感通，由衷而发。' },
  '5-3': { name: '家人', fullName: '风火家人', guaCi: '利女贞。齐家有道，各安其位。' },
  '5-4': { name: '益', fullName: '风雷益', guaCi: '利有攸往，利涉大川。损上益下，增益进取。' },
  '5-5': { name: '巽', fullName: '巽为风', guaCi: '小亨，利有攸往，利见大人。顺势渗透，柔顺谦进。' },
  '5-6': { name: '涣', fullName: '风水涣', guaCi: '亨，王假有庙，利涉大川。涣散疑阻，凝聚人心。' },
  '5-7': { name: '渐', fullName: '风山渐', guaCi: '女归吉，利贞。循序渐进，不可逾越。' },
  '5-8': { name: '观', fullName: '风地观', guaCi: '盥而不荐，有孚颙若。静观时变，明察秋毫。' },

  '6-1': { name: '需', fullName: '水天需', guaCi: '有孚，光亨，贞吉。待时而动，蓄势勿急。' },
  '6-2': { name: '节', fullName: '水泽节', guaCi: '亨，苦节不可贞。节制有度，恰到好处。' },
  '6-3': { name: '既济', fullName: '水火既济', guaCi: '亨小，利贞，初吉终乱。功成宜思患预防。' },
  '6-4': { name: '屯', fullName: '水雷屯', guaCi: '元亨利贞，勿用有攸往。草创维艰，宜扎根待发。' },
  '6-5': { name: '井', fullName: '水风井', guaCi: '改邑不改井，无丧无得。稳固本源，惠及众人。' },
  '6-6': { name: '坎', fullName: '坎为水', guaCi: '习坎，有孚，维心亨。险阻重重，守诚可渡。' },
  '6-7': { name: '蹇', fullName: '水山蹇', guaCi: '利西南，不利东北，利见大人。行路受阻，宜退思求助。' },
  '6-8': { name: '比', fullName: '水地比', guaCi: '吉，原筮元永贞。亲比协作，择良友而从。' },

  '7-1': { name: '大畜', fullName: '山天大畜', guaCi: '利贞，不家食吉，利涉大川。厚积薄发，蓄德养才。' },
  '7-2': { name: '损', fullName: '山泽损', guaCi: '有孚，元吉，无咎。先损后益，舍末逐本。' },
  '7-3': { name: '贲', fullName: '山火贲', guaCi: '亨，小利有攸往。文饰修雅，重质勿浮华。' },
  '7-4': { name: '颐', fullName: '山雷颐', guaCi: '贞吉，观颐，自求口实。慎言语、节饮食，养正修身。' },
  '7-5': { name: '蛊', fullName: '山风蛊', guaCi: '元亨，利涉大川。整治积弊，拨乱反正。' },
  '7-6': { name: '蒙', fullName: '山水蒙', guaCi: '亨，匪我求童蒙，童蒙求我。启蒙求教，明理除惑。' },
  '7-7': { name: '艮', fullName: '艮为山', guaCi: '艮其背，不获其身。当止则止，定静安虑。' },
  '7-8': { name: '剥', fullName: '山地剥', guaCi: '不利有攸往。阴盛剥阳，宜静守保本。' },

  '8-1': { name: '泰', fullName: '地天泰', guaCi: '小往大来，吉亨。天地交泰，通达顺畅。' },
  '8-2': { name: '临', fullName: '地泽临', guaCi: '元亨利贞，至于八月有凶。大势临近，趁时作为。' },
  '8-3': { name: '明夷', fullName: '地火明夷', guaCi: '利艰贞。韬光养晦，内明外柔。' },
  '8-4': { name: '复', fullName: '地雷复', guaCi: '亨，出入无疾，朋来无咎。一阳来复，生机渐回。' },
  '8-5': { name: '升', fullName: '地风升', guaCi: '元亨，用见大人，勿恤。积小成大，稳步上升。' },
  '8-6': { name: '师', fullName: '地水师', guaCi: '贞，丈人吉，无咎。严明纪律，得良将主事。' },
  '8-7': { name: '谦', fullName: '地山谦', guaCi: '亨，君子有终。谦受益，满招损。' },
  '8-8': { name: '坤', fullName: '坤为地', guaCi: '元亨，利牝马之贞。厚德载物，顺承成事。' },
};

const SIX_CLASH_HEX = new Set(['1-1', '2-2', '3-3', '4-4', '5-5', '6-6', '7-7', '8-8', '1-4', '4-1']);
const SIX_COMBINE_HEX = new Set(['1-8', '8-1', '8-4', '4-8', '6-2', '2-6', '3-7', '7-3']);

const BRANCH_ELEMENT: Record<string, WuXing> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
};

const BRANCH_CLASH: Record<string, string> = {
  子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅',
  卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳',
};

const SIX_GODS_ORDER = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'];

function getSixGodStartIdx(dayStem: string): number {
  if (dayStem === '甲' || dayStem === '乙') return 0;
  if (dayStem === '丙' || dayStem === '丁') return 1;
  if (dayStem === '戊') return 2;
  if (dayStem === '己') return 3;
  if (dayStem === '庚' || dayStem === '辛') return 4;
  return 5; // 壬癸
}

const WX_ORDER: WuXing[] = ['木', '火', '土', '金', '水'];

export function getLiuQin(palaceEl: WuXing, yaoEl: WuXing): string {
  const a = WX_ORDER.indexOf(palaceEl);
  const b = WX_ORDER.indexOf(yaoEl);
  const diff = (b - a + 5) % 5;
  if (diff === 0) return '兄弟';
  if (diff === 1) return '子孙';
  if (diff === 2) return '妻财';
  if (diff === 3) return '官鬼';
  return '父母';
}

function flipBit(s: string, idx: number): string {
  const arr = s.split('');
  arr[idx] = arr[idx] === '1' ? '0' : '1';
  return arr.join('');
}

/** 构造八宫世应索引表（完全按京房八宫变爻法推导，零手工错漏） */
const PALACE_LOOKUP = new Map<
  string,
  { palace: string; palaceCode: string; palaceElement: WuXing; shiIndex: number; yingIndex: number; tag?: '游魂' | '归魂' }
>();

for (const tri of TRIGRAMS) {
  const pure = tri.code + tri.code; // 6-bit 自初爻到上爻
  const seq: Array<{ code: string; shi: number; tag?: '游魂' | '归魂' }> = [];
  seq.push({ code: pure, shi: 5 }); // 本宫卦（世在上爻）
  let cur = flipBit(pure, 0);
  seq.push({ code: cur, shi: 0 }); // 一世
  cur = flipBit(cur, 1);
  seq.push({ code: cur, shi: 1 }); // 二世
  cur = flipBit(cur, 2);
  seq.push({ code: cur, shi: 2 }); // 三世
  cur = flipBit(cur, 3);
  seq.push({ code: cur, shi: 3 }); // 四世
  cur = flipBit(cur, 4);
  seq.push({ code: cur, shi: 4 }); // 五世
  cur = flipBit(cur, 3);
  seq.push({ code: cur, shi: 3, tag: '游魂' }); // 游魂卦（变四爻）
  // 归魂卦：内卦复归本宫三爻
  cur = tri.code + cur.slice(3);
  seq.push({ code: cur, shi: 2, tag: '归魂' }); // 归魂卦（世在三爻）

  for (const item of seq) {
    PALACE_LOOKUP.set(item.code, {
      palace: tri.name,
      palaceCode: pure,
      palaceElement: tri.element,
      shiIndex: item.shi,
      yingIndex: (item.shi + 3) % 6,
      tag: item.tag,
    });
  }
}

export function lookupHexagram(code: string): HexagramMeta {
  const lower = TRIGRAM_BY_CODE.get(code.slice(0, 3))!;
  const upper = TRIGRAM_BY_CODE.get(code.slice(3, 6))!;
  const key = `${upper.id}-${lower.id}`;
  const info = HEX_TABLE[key] || { name: '未知', fullName: `${upper.nature}${lower.nature}`, guaCi: '' };
  const pal = PALACE_LOOKUP.get(code)!;
  let special: HexagramMeta['special'] = pal.tag;
  if (!special) {
    if (SIX_CLASH_HEX.has(key)) special = '六冲';
    else if (SIX_COMBINE_HEX.has(key)) special = '六合';
  }
  return {
    code,
    name: info.name,
    fullName: info.fullName,
    palace: pal.palace,
    palaceElement: pal.palaceElement,
    shiIndex: pal.shiIndex,
    yingIndex: pal.yingIndex,
    special,
    guaCi: info.guaCi,
  };
}

function getNajiaForCode(code: string): Array<{ stem: string; branch: string; element: WuXing }> {
  const lower = TRIGRAM_BY_CODE.get(code.slice(0, 3))!;
  const upper = TRIGRAM_BY_CODE.get(code.slice(3, 6))!;
  const out: Array<{ stem: string; branch: string; element: WuXing }> = [];
  for (let i = 0; i < 3; i++) {
    const br = lower.innerBranches[i];
    out.push({ stem: lower.innerStem, branch: br, element: BRANCH_ELEMENT[br] });
  }
  for (let i = 0; i < 3; i++) {
    const br = upper.outerBranches[i];
    out.push({ stem: upper.outerStem, branch: br, element: BRANCH_ELEMENT[br] });
  }
  return out;
}

export interface LiuYaoLine {
  index: number; // 0(初爻)..5(上爻)
  positionLabel: string;
  value: YaoValue;
  isYang: boolean;
  isMoving: boolean;
  sixGod: string;
  liuQin: string;
  stem: string;
  branch: string;
  element: WuXing;
  isShi: boolean;
  isYing: boolean;
  isKong: boolean;
  isYuePo: boolean;
  isRiChong: boolean;
  fuShen?: {
    liuQin: string;
    stem: string;
    branch: string;
    element: WuXing;
  };
  changed?: {
    isYang: boolean;
    liuQin: string;
    stem: string;
    branch: string;
    element: WuXing;
  };
}

export interface LiuYaoChart {
  castTimeStr: string;
  yearGz: string;
  monthGz: string;
  dayGz: string;
  hourGz: string;
  kongWang: [string, string];
  mainHex: HexagramMeta;
  changedHex: HexagramMeta | null;
  movingCount: number;
  lines: LiuYaoLine[]; // 自初爻(0)到上爻(5)
  missingRelatives: string[];
  summaryTips: string[];
}

const POS_LABELS = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];

/**
 * 六爻纳甲装卦主函数（完全遵循京房纳甲与《增删卜易》《卜筮正宗》古法）
 */
export function buildLiuYaoChart(values: YaoValue[], date = new Date()): LiuYaoChart {
  if (values.length !== 6) {
    throw new Error('需要 6 个爻值（自初爻至上爻）');
  }
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  const ec = lunar.getEightChar();
  const yearGz = ec.getYear();
  const monthGz = ec.getMonth();
  const dayGz = ec.getDay();
  const hourGz = ec.getTime();
  const dayStem = dayGz[0];
  const monthBranch = monthGz[1];
  const dayBranch = dayGz[1];
  const xunKongStr = lunar.getDayXunKong();
  const kongWang: [string, string] = [xunKongStr[0] || '', xunKongStr[1] || ''];

  const mainCode = values.map((v) => (v === 7 || v === 9 ? '1' : '0')).join('');
  const hasMoving = values.some((v) => v === 6 || v === 9);
  const changedCode = values
    .map((v) => {
      if (v === 9) return '0';
      if (v === 6) return '1';
      return v === 7 ? '1' : '0';
    })
    .join('');

  const mainHex = lookupHexagram(mainCode);
  const changedHex = hasMoving ? lookupHexagram(changedCode) : null;

  const mainNajia = getNajiaForCode(mainCode);
  const changedNajia = changedHex ? getNajiaForCode(changedCode) : null;

  // 计算本卦六亲，找出缺失的六亲以装伏神
  const mainLiuQins = mainNajia.map((n) => getLiuQin(mainHex.palaceElement, n.element));
  const allFive = ['父母', '兄弟', '子孙', '妻财', '官鬼'];
  const missingRelatives = allFive.filter((r) => !mainLiuQins.includes(r));

  // 本宫首卦用于借伏神
  const pal = PALACE_LOOKUP.get(mainCode)!;
  const pureNajia = getNajiaForCode(pal.palaceCode);
  const pureLiuQins = pureNajia.map((n) => getLiuQin(mainHex.palaceElement, n.element));

  const godStart = getSixGodStartIdx(dayStem);

  const lines: LiuYaoLine[] = values.map((v, idx) => {
    const isYang = v === 7 || v === 9;
    const isMoving = v === 6 || v === 9;
    const nj = mainNajia[idx];
    const lq = mainLiuQins[idx];
    const isKong = kongWang.includes(nj.branch);
    const isYuePo = BRANCH_CLASH[monthBranch] === nj.branch;
    const isRiChong = BRANCH_CLASH[dayBranch] === nj.branch;

    let fuShen: LiuYaoLine['fuShen'];
    if (missingRelatives.includes(pureLiuQins[idx])) {
      fuShen = {
        liuQin: pureLiuQins[idx],
        stem: pureNajia[idx].stem,
        branch: pureNajia[idx].branch,
        element: pureNajia[idx].element,
      };
    }

    let changed: LiuYaoLine['changed'];
    if (changedNajia && isMoving) {
      const cnj = changedNajia[idx];
      changed = {
        isYang: v === 6,
        liuQin: getLiuQin(mainHex.palaceElement, cnj.element),
        stem: cnj.stem,
        branch: cnj.branch,
        element: cnj.element,
      };
    }

    return {
      index: idx,
      positionLabel: POS_LABELS[idx],
      value: v,
      isYang,
      isMoving,
      sixGod: SIX_GODS_ORDER[(godStart + idx) % 6],
      liuQin: lq,
      stem: nj.stem,
      branch: nj.branch,
      element: nj.element,
      isShi: mainHex.shiIndex === idx,
      isYing: mainHex.yingIndex === idx,
      isKong,
      isYuePo,
      isRiChong,
      fuShen,
      changed,
    };
  });

  const movingLines = lines.filter((l) => l.isMoving);
  const summaryTips: string[] = [];
  if (mainHex.special) {
    summaryTips.push(`本卦为「${mainHex.special}卦」：${
      mainHex.special === '六冲'
        ? '主变动迅速，喜散之事易成，求久之事防反复。'
        : mainHex.special === '六合'
          ? '主和合牵连，求合作姻缘多利，求脱身解脱则缓。'
          : mainHex.special === '游魂'
            ? '主心意未定、变动迁徙，宜先安其心再定行止。'
            : '主归宿收敛、回顾旧地，利于回乡、守成与收尾。'
    }`);
  }
  if (movingLines.length === 0) {
    summaryTips.push('全卦六爻安静（静卦），宜重点审视「世爻、应爻」与「用神」在月建日辰下的旺衰生克。');
  } else if (movingLines.length === 1) {
    const ml = movingLines[0];
    summaryTips.push(`独发一爻（${ml.positionLabel} ${ml.liuQin}${ml.branch}${ml.element} 动化 ${ml.changed?.liuQin}${ml.changed?.branch}${ml.changed?.element}），独动之爻往往是事态转折的核心枢纽。`);
  } else {
    summaryTips.push(`共有 ${movingLines.length} 爻发动，宜先定用神，再辨动爻间生克冲合与变爻回头生克。`);
  }
  const kongLines = lines.filter((l) => l.isKong);
  if (kongLines.length) {
    summaryTips.push(`旬空落在 ${kongLines.map((l) => `${l.positionLabel}(${l.liuQin}${l.branch})`).join('、')}，静空待出空填实，动空不为空。`);
  }

  return {
    castTimeStr: `${solar.toYmd()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
    yearGz,
    monthGz,
    dayGz,
    hourGz,
    kongWang,
    mainHex,
    changedHex,
    movingCount: movingLines.length,
    lines,
    missingRelatives,
    summaryTips,
  };
}

/** 模拟三枚铜钱摇一爻：正面(字)=3，背面(花)=2 */
export function tossThreeCoins(): { coins: [2 | 3, 2 | 3, 2 | 3]; value: YaoValue } {
  const c1: 2 | 3 = Math.random() < 0.5 ? 2 : 3;
  const c2: 2 | 3 = Math.random() < 0.5 ? 2 : 3;
  const c3: 2 | 3 = Math.random() < 0.5 ? 2 : 3;
  return { coins: [c1, c2, c3], value: (c1 + c2 + c3) as YaoValue };
}

/** 时间起六爻（按先天八卦数转六爻及独动爻） */
export function castLiuYaoByTime(date = new Date()): YaoValue[] {
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  const branches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const yNum = branches.indexOf(lunar.getYearZhi()) + 1;
  const mNum = Math.abs(lunar.getMonth());
  const dNum = lunar.getDay();
  const hNum = Math.floor(((date.getHours() + 1) % 24) / 2) + 1;

  const upperId = ((yNum + mNum + dNum - 1) % 8) + 1;
  const lowerId = ((yNum + mNum + dNum + hNum - 1) % 8) + 1;
  const movingPos = (yNum + mNum + dNum + hNum - 1) % 6; // 0..5

  const upper = TRIGRAM_BY_ID.get(upperId)!;
  const lower = TRIGRAM_BY_ID.get(lowerId)!;
  const code = lower.code + upper.code;
  return code.split('').map((bit, idx) => {
    const isYang = bit === '1';
    if (idx === movingPos) return isYang ? 9 : 6;
    return isYang ? 7 : 8;
  });
}
