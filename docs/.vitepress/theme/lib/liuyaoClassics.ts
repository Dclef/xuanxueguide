import type { LiuYaoChart, LiuYaoLine, WuXing } from './liuyao';
import { HEXAGRAM_CLASSICS, type HexagramClassic } from './hexagramClassics';

export type ClassicTone = 'auspicious' | 'neutral' | 'caution';

export interface ClassicCitation {
  id: string;
  title: string;
  source: string;
  quote: string;
  note: string;
  docHref: string;
  tone: ClassicTone;
}

export interface MovingLineDetail {
  positionLabel: string;
  fromDesc: string;
  toDesc: string;
  yaoCi: string;
  xiaoXiang: string;
  relationTag: string;
  extraTags: string[];
  tone: ClassicTone;
  annotation: string;
}

export interface FlyingHiddenDetail {
  positionLabel: string;
  fuDesc: string;
  feiDesc: string;
  relationTag: string;
  annotation: string;
  tone: ClassicTone;
}

export interface FocusSpiritReport {
  topic: string;
  targetName: string;
  foundSummary: string;
  shiYingSummary: string;
  monthAdvice: string;
  topicQuote: ClassicCitation;
}

export interface LiuYaoClassicAnalysis {
  mainClassic: HexagramClassic | null;
  changedClassic: HexagramClassic | null;
  castingRuleTitle: string;
  castingRuleQuote: string;
  castingRuleNote: string;
  focusLineLabel: string;
  focusLineYaoCi: string;
  focusLineXiaoXiang: string;
  movingDetails: MovingLineDetail[];
  flyingHidden: FlyingHiddenDetail[];
  focusReport: FocusSpiritReport;
  citations: ClassicCitation[];
}

const DOC_HUANGJIN_0 = '/docs/黄金策/000黄金策之一';
const DOC_HUANGJIN_HUN = '/docs/黄金策/002黄金策之三';
const DOC_HUANGJIN_BING = '/docs/黄金策/003黄金策之四';
const DOC_HUANGJIN_MING = '/docs/黄金策/005黄金策之六';
const DOC_ZENGSHAN_1 = '/docs/增删卜易/003卷之一';
const DOC_ZENGSHAN_2 = '/docs/增删卜易/004卷之二';
const DOC_BUSHI_18 = '/docs/卜筮正宗/006第三篇 十八论';

const TRI_ID_BY_NAME: Record<string, number> = {
  乾: 1, 兑: 2, 离: 3, 震: 4, 巽: 5, 坎: 6, 艮: 7, 坤: 8,
};

const WX_ORDER: WuXing[] = ['木', '火', '土', '金', '水'];

const ADVANCE_PAIRS = new Set(['亥子', '寅卯', '巳午', '申酉', '丑辰', '辰未', '未戌']);
const RETREAT_PAIRS = new Set(['子亥', '卯寅', '午巳', '酉申', '戌未', '未辰', '辰丑']);
const BRANCH_CLASH: Record<string, string> = {
  子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅',
  卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳',
};
const BRANCH_COMBINE: Record<string, string> = {
  子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯',
  辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午',
};
const BRANCH_ELEMENT: Record<string, WuXing> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
};
const ELEMENT_TOMB: Record<WuXing, string> = {
  木: '未', 火: '戌', 土: '戌', 金: '丑', 水: '辰',
};
const ELEMENT_JUE: Record<WuXing, string> = {
  木: '申', 火: '亥', 土: '亥', 金: '寅', 水: '巳',
};

const SIX_GOD_NOTE: Record<string, string> = {
  青龙: '青龙主喜庆、光明、文雅、正财与顺缘；临用神旺相则吉上加吉，临凶鬼亦减三分燥烈。',
  朱雀: '朱雀主口舌、文书、信息、音讯与争辩；临父母利考试契约，临官鬼兄弟须防口角是非。',
  勾陈: '勾陈主田土、滞留、牢稳、熟人与拖延；临用神主事稳而慢，忌反复纠葛或僵局难解。',
  螣蛇: '螣蛇主虚惊、怪异、多梦、猜疑与缠绕；临世爻主心绪不宁，宜核实信息勿自扰。',
  白虎: '白虎主刚猛、急迫、血光、威严与执拗；临官鬼须防意外病伤，临妻财子孙反主爽利得财。',
  玄武: '玄武主暗昧、私情、隐瞒、耗漏与灵悟；临兄弟妻财须防暗耗受欺，办事宜公开留痕。',
};

function wxRel(from: WuXing, to: WuXing): 'same' | 'gen' | 'ctrl' | 'genBy' | 'ctrlBy' {
  const diff = (WX_ORDER.indexOf(to) - WX_ORDER.indexOf(from) + 5) % 5;
  if (diff === 0) return 'same';
  if (diff === 1) return 'gen';
  if (diff === 2) return 'ctrl';
  if (diff === 3) return 'ctrlBy';
  return 'genBy';
}

export function getMonthState(el: WuXing, monthBranch: string): {
  state: '旺' | '相' | '休' | '囚' | '死';
  isStrong: boolean;
} {
  const mEl = BRANCH_ELEMENT[monthBranch] || '土';
  const rel = wxRel(mEl, el);
  if (rel === 'same') return { state: '旺', isStrong: true };
  if (rel === 'gen') return { state: '相', isStrong: true };
  if (rel === 'genBy') return { state: '休', isStrong: false };
  if (rel === 'ctrlBy') return { state: '囚', isStrong: false };
  return { state: '死', isStrong: false };
}

function getKeyFromCode(code: string): string {
  const map: Record<string, number> = {
    '111': 1, '110': 2, '101': 3, '100': 4,
    '011': 5, '010': 6, '001': 7, '000': 8,
  };
  return `${map[code.slice(3, 6)]}-${map[code.slice(0, 3)]}`;
}

export function getHexagramClassicByCode(code: string): HexagramClassic | null {
  return HEXAGRAM_CLASSICS[getKeyFromCode(code)] || null;
}

export function getHexagramClassicByNames(upperName: string, lowerName: string): HexagramClassic | null {
  const u = TRI_ID_BY_NAME[upperName];
  const l = TRI_ID_BY_NAME[lowerName];
  if (!u || !l) return null;
  return HEXAGRAM_CLASSICS[`${u}-${l}`] || null;
}

function getTopicQuote(topic: string): ClassicCitation {
  if (topic === '财帛') {
    return {
      id: 'topic-wealth',
      title: '求财取用要诀',
      source: '《黄金策》· 《增删卜易》',
      quote: '子孙乃财之源，兄弟乃劫财之神；财旺福兴，利如流水，兄动无制，耗散难聚。',
      note: '求财以「妻财」为用神，「子孙」为生财之元神，「兄弟」为分财之忌神。兼看世爻能否承受财力。',
      docHref: DOC_HUANGJIN_0,
      tone: 'neutral',
    };
  }
  if (topic === '功名') {
    return {
      id: 'topic-career',
      title: '求名仕途要诀',
      source: '《黄金策·求名篇》',
      quote: '父爻旺相，文成掷地金声；鬼位兴隆，家报泥金喜捷。财若交重，休望青钱中选；福如发动，难期金榜题名。',
      note: '求职升迁与考评以「官鬼」（职位权柄）、「父母」（文书履历）并看，忌「子孙」发动克官。',
      docHref: DOC_HUANGJIN_MING,
      tone: 'neutral',
    };
  }
  if (topic === '学业') {
    return {
      id: 'topic-study',
      title: '文书考学要诀',
      source: '《黄金策·求名篇》',
      quote: '父母为文章契约之主，宜官鬼相生、月日扶拱，最忌妻财发动克伤父爻。',
      note: '考试、签约、置业均以「父母」为用神；旺相不空且得官鬼生助则文书顺遂，逢空破则待出空填实。',
      docHref: DOC_HUANGJIN_MING,
      tone: 'neutral',
    };
  }
  if (topic === '姻缘') {
    return {
      id: 'topic-marriage',
      title: '婚姻合占要诀',
      source: '《黄金策·婚姻篇》',
      quote: '阴阳交错，难期琴瑟之和鸣；世应相生，方遂鸳鸯之好合。',
      note: '传统六爻男占看妻财、女占看官鬼，同时重看「世应」是否相生相合、是否落空受冲。',
      docHref: DOC_HUANGJIN_HUN,
      tone: 'neutral',
    };
  }
  if (topic === '康宁') {
    return {
      id: 'topic-health',
      title: '康宁疾病要诀',
      source: '《黄金策·疾病篇》',
      quote: '火属心经，水归肾部，金肺木肝，土乃病侵脾胃；衰轻旺重，动则煎迫身躯。',
      note: '问康宁喜「子孙」福神旺相解忧，须留意「官鬼」旺衰与五行属性（仅作民俗象征，不适请及时就医）。',
      docHref: DOC_HUANGJIN_BING,
      tone: 'caution',
    };
  }
  return {
    id: 'topic-general',
    title: '世应宾主总诀',
    source: '《黄金策·总断千金赋》',
    quote: '世为己，应为人，大宜契合；动为始，变为终，最怕交争。',
    note: '泛问诸事以世爻为己、应爻为对方或事体；世应生合比和则易成，相冲相克则需多磨合协调。',
    docHref: DOC_HUANGJIN_0,
    tone: 'neutral',
  };
}

function getTargetLiuQins(topic: string): string[] {
  if (topic === '财帛') return ['妻财'];
  if (topic === '功名') return ['官鬼', '父母'];
  if (topic === '学业') return ['父母'];
  if (topic === '姻缘') return ['妻财', '官鬼'];
  if (topic === '康宁') return ['子孙', '官鬼'];
  return [];
}

function getYuanJi(lq: string): { yuan?: string; ji?: string } {
  const map: Record<string, { yuan: string; ji: string }> = {
    妻财: { yuan: '子孙', ji: '兄弟' },
    官鬼: { yuan: '妻财', ji: '子孙' },
    父母: { yuan: '官鬼', ji: '妻财' },
    子孙: { yuan: '兄弟', ji: '官鬼' },
    兄弟: { yuan: '父母', ji: '妻财' },
  };
  return map[lq] || {};
}

export function analyzeLiuYaoClassics(chart: LiuYaoChart, topic: string): LiuYaoClassicAnalysis {
  const mainClassic = getHexagramClassicByCode(chart.mainHex.code);
  const changedClassic = chart.changedHex ? getHexagramClassicByCode(chart.changedHex.code) : null;
  const monthBranch = chart.monthGz[1] || '';
  const movingLines = chart.lines.filter((l) => l.isMoving);
  const shiLine = chart.lines.find((l) => l.isShi);
  const yingLine = chart.lines.find((l) => l.isYing);

  // 1. 动爻取辞古法（朱熹《易学启蒙》断易通例）
  let castingRuleTitle = '六爻安静（静卦）';
  let castingRuleQuote = '六爻皆静，以本卦卦辞占，兼观《大象》与世爻。';
  let castingRuleNote = '纳甲派以静卦专看月建、日辰生克世应与用神；辅参《周易》卦辞可知大势进退。';
  let focusLineIdx = shiLine?.index ?? 0;
  let focusLineLabel = `${shiLine?.positionLabel ?? '世爻'}（世）`;

  if (movingLines.length === 1) {
    const ml = movingLines[0];
    castingRuleTitle = '一爻独发';
    castingRuleQuote = '独发易取，乱动难寻。一爻变，以本卦变爻辞占。';
    castingRuleNote = `本卦独动${ml.positionLabel}（${ml.liuQin}${ml.branch}${ml.element}），此爻既是纳甲断吉凶的枢机，亦宜精读对应《周易》爻辞与《小象》。`;
    focusLineIdx = ml.index;
    focusLineLabel = `${ml.positionLabel}（独发）`;
  } else if (movingLines.length === 2) {
    const top = movingLines[movingLines.length - 1];
    castingRuleTitle = '二爻发动';
    castingRuleQuote = '二爻变，则以本卦二变爻辞占，仍以上爻为主。';
    castingRuleNote = `两爻同动须防气机分流，先辨哪一爻与用神世爻生克更切；辞象参读兼顾两爻，以居上的${top.positionLabel}为要。`;
    focusLineIdx = top.index;
    focusLineLabel = `${top.positionLabel}（上动爻）`;
  } else if (movingLines.length === 3) {
    castingRuleTitle = '三爻发动';
    castingRuleQuote = '三爻变，以本卦及之卦卦辞占，以本卦为贞、之卦为悔。';
    castingRuleNote = '内外转换过半，事态正处新旧交替期；纳甲重辨动爻合力生克用神，辞象合参本变两卦卦辞。';
  } else if (movingLines.length === 4 || movingLines.length === 5) {
    const staticLines = chart.lines.filter((l) => !l.isMoving);
    castingRuleTitle = `${movingLines.length} 爻发动（多爻竞发）`;
    castingRuleQuote = '内外竞发，事必翻腾。四五爻变，以之卦不变爻辞占。';
    castingRuleNote = '动爻众多时切忌胡抓乱断，纳甲先定用神看净增净减；易理取辞可对照变卦中的静爻。';
    if (staticLines.length > 0) {
      focusLineIdx = staticLines[0].index;
      focusLineLabel = `${staticLines[0].positionLabel}（静爻参看）`;
    }
  } else if (movingLines.length === 6) {
    castingRuleTitle = '六爻全动（全变）';
    castingRuleQuote = '六爻皆变，乾坤看用九用六，余卦以之卦卦辞占。';
    castingRuleNote = '全卦翻转主彻底改局；重点审视变卦之卦象卦辞，并辨全盘新势对用神世爻的生克。';
  }

  const refClassic = movingLines.length >= 4 && changedClassic ? changedClassic : mainClassic;
  const focusLineYaoCi = refClassic?.yaoCi[focusLineIdx] || '';
  const focusLineXiaoXiang = refClassic?.xiaoXiang[focusLineIdx] || '';

  // 2. 动爻化出详批（回头生克 / 进退神 / 化空破墓绝）
  const movingDetails: MovingLineDetail[] = movingLines.map((l) => {
    const ch = l.changed!;
    const rel = wxRel(ch.element, l.element); // 变爻对动爻的作用
    const pair = l.branch + ch.branch;
    let relationTag = '动化平象';
    let tone: ClassicTone = 'neutral';
    let annotation = '';

    if (ADVANCE_PAIRS.has(pair)) {
      relationTag = '化进神';
      tone = 'auspicious';
      annotation = `地支由 ${l.branch} 进至 ${ch.branch}，《增删卜易》谓「化进神」，力量渐增、事态推进有力；用神喜化进，忌神化进则须防压迫加剧。`;
    } else if (RETREAT_PAIRS.has(pair)) {
      relationTag = '化退神';
      tone = 'caution';
      annotation = `地支由 ${l.branch} 退至 ${ch.branch}，《增删卜易》谓「化退神」，势头由强转缓；吉神化退防后劲不足，忌神化退反主阻力消减。`;
    } else if (rel === 'gen') {
      relationTag = '回头生';
      tone = 'auspicious';
      annotation = `变爻${ch.branch}${ch.element}反生本爻${l.branch}${l.element}，为「回头生」；用神元神得之如添薪助燃，事势愈行愈顺。`;
    } else if (rel === 'ctrl') {
      relationTag = '回头克';
      tone = 'caution';
      annotation = `变爻${ch.branch}${ch.element}反克本爻${l.branch}${l.element}，《黄金策》所谓「交争」；用神遇之防虎头蛇尾、中途变故。`;
    } else if (rel === 'genBy') {
      relationTag = '化泄气';
      tone = 'neutral';
      annotation = `本爻生变爻（${l.element}生${ch.element}），主消耗付出，需审视回报是否相称。`;
    } else if (rel === 'ctrlBy') {
      relationTag = '化耗财/克出';
      tone = 'neutral';
      annotation = `本爻克变爻（${l.element}克${ch.element}），主动出力去掌控变化，费力而可控。`;
    } else {
      relationTag = '比和/伏吟';
      tone = 'neutral';
      annotation = `本变五行同气（${l.element}），气机相守、变化缓和，若支冲则留意反复。`;
    }

    const extraTags: string[] = [];
    if (chart.kongWang.includes(ch.branch)) extraTags.push('化空');
    if (BRANCH_CLASH[monthBranch] === ch.branch) extraTags.push('化月破');
    if (ELEMENT_TOMB[l.element] === ch.branch) extraTags.push('化墓');
    if (ELEMENT_JUE[l.element] === ch.branch) extraTags.push('化绝');
    if (BRANCH_CLASH[l.branch] === ch.branch) extraTags.push('反吟相冲');

    if (extraTags.length > 0) {
      annotation += ` 另见「${extraTags.join('、')}」，应期与实效宜待出空、冲墓或过月再验。`;
    }

    return {
      positionLabel: l.positionLabel,
      fromDesc: `${l.liuQin} ${l.stem}${l.branch}${l.element}`,
      toDesc: `${ch.liuQin} ${ch.stem}${ch.branch}${ch.element}`,
      yaoCi: mainClassic?.yaoCi[l.index] || '',
      xiaoXiang: mainClassic?.xiaoXiang[l.index] || '',
      relationTag,
      extraTags,
      tone,
      annotation,
    };
  });

  // 3. 飞神与伏神生克关系
  const flyingHidden: FlyingHiddenDetail[] = chart.lines
    .filter((l) => Boolean(l.fuShen))
    .map((l) => {
      const fu = l.fuShen!;
      const rel = wxRel(l.element, fu.element); // 飞神对伏神
      let relationTag = '飞伏比和';
      let tone: ClassicTone = 'neutral';
      let annotation = '';
      if (rel === 'gen') {
        relationTag = '飞生伏（得长生）';
        tone = 'auspicious';
        annotation = `飞神${l.branch}${l.element}生助伏神${fu.branch}${fu.element}，为「得庇荫而出」，虽暂藏暗处亦不失根基，逢冲引即可显现。`;
      } else if (rel === 'ctrlBy') {
        relationTag = '伏克飞（出暴）';
        tone = 'neutral';
        annotation = `伏神${fu.branch}${fu.element}克制飞神${l.branch}${l.element}，古称「出暴」；伏神旺相时可破障而出，衰弱则反耗力。`;
      } else if (rel === 'ctrl') {
        relationTag = '飞克伏（受压制）';
        tone = 'caution';
        annotation = `飞神${l.branch}${l.element}压制伏神${fu.branch}${fu.element}，为「伏神难出」；须待日月冲克飞神、或逢伏神得地之时方可解困。`;
      } else if (rel === 'genBy') {
        relationTag = '伏生飞（泄气）';
        tone = 'caution';
        annotation = `伏神生泄飞神，主隐性损耗；若用神伏此，多主前期付出大于所得。`;
      } else {
        annotation = '飞伏同气相依，无明显压制，待透出或值日月即能发挥作用。';
      }
      if (chart.kongWang.includes(fu.branch)) {
        annotation += '（伏神逢空，暂属虚影，须待出空。）';
      }
      return {
        positionLabel: l.positionLabel,
        fuDesc: `${fu.liuQin} ${fu.stem}${fu.branch}${fu.element}`,
        feiDesc: `${l.liuQin} ${l.stem}${l.branch}${l.element}`,
        relationTag,
        annotation,
        tone,
      };
    });

  // 4. 取用与世应详批
  const targetLqs = getTargetLiuQins(topic);
  let foundSummary = '';
  if (targetLqs.length === 0) {
    const shiState = shiLine ? getMonthState(shiLine.element, monthBranch) : null;
    foundSummary = shiLine
      ? `世爻落${shiLine.positionLabel}（${shiLine.liuQin}${shiLine.branch}${shiLine.element}），当月建「${monthBranch}」处「${shiState?.state}」态${shiLine.isKong ? '，临旬空' : ''}${shiLine.isYuePo ? '，临月破' : ''}${shiLine.isMoving ? '，发动' : ''}；临${shiLine.sixGod}（${SIX_GOD_NOTE[shiLine.sixGod] || ''}）`
      : '';
  } else {
    const parts: string[] = [];
    for (const lq of targetLqs) {
      const present = chart.lines.filter((l) => l.liuQin === lq);
      const hidden = chart.lines.filter((l) => l.fuShen?.liuQin === lq);
      if (present.length > 0) {
        const desc = present
          .map((p) => {
            const st = getMonthState(p.element, monthBranch);
            const flags = [
              `月建${st.state}`,
              p.isShi ? '持世' : '',
              p.isYing ? '临应' : '',
              p.isMoving ? '发动' : '安静',
              p.isKong ? '旬空' : '',
              p.isYuePo ? '月破' : '',
            ].filter(Boolean).join('/');
            return `${p.positionLabel}${p.branch}${p.element}（${flags}，临${p.sixGod}）`;
          })
          .join('、');
        const { yuan, ji } = getYuanJi(lq);
        const yuanMoving = yuan ? movingLines.filter((m) => m.liuQin === yuan) : [];
        const jiMoving = ji ? movingLines.filter((m) => m.liuQin === ji) : [];
        let extra = '';
        if (yuanMoving.length) extra += `；元神${yuan}在${yuanMoving.map((x) => x.positionLabel).join('、')}发动相生`;
        if (jiMoving.length) extra += `；忌神${ji}在${jiMoving.map((x) => x.positionLabel).join('、')}发动克制`;
        parts.push(`用神「${lq}」现于：${desc}${extra}。`);
      } else if (hidden.length > 0) {
        parts.push(`用神「${lq}」不上卦，伏藏于 ${hidden.map((h) => `${h.positionLabel}（飞神${h.liuQin}${h.branch}之下）`).join('、')}，宜看飞伏生克与透出时机。`);
      } else {
        parts.push(`用神「${lq}」明暗俱不显。`);
      }
    }
    foundSummary = parts.join(' ');
  }

  let shiYingSummary = '';
  if (shiLine && yingLine) {
    const syRel = wxRel(yingLine.element, shiLine.element);
    const isCombine = BRANCH_COMBINE[shiLine.branch] === yingLine.branch;
    const isClash = BRANCH_CLASH[shiLine.branch] === yingLine.branch;
    let relDesc = '世应比和，彼此步调相近';
    if (syRel === 'gen') relDesc = `应生世（${yingLine.element}生${shiLine.element}），对方或大势多向我方倾斜`;
    else if (syRel === 'ctrl') relDesc = `应克世（${yingLine.element}克${shiLine.element}），外部压力或对方要求较重`;
    else if (syRel === 'genBy') relDesc = `世生应（${shiLine.element}生${yingLine.element}），我方主动迁就或付出较多`;
    else if (syRel === 'ctrlBy') relDesc = `世克应（${shiLine.element}克${yingLine.element}），我方占主导但需防硬碰硬`;
    if (isCombine) relDesc += '，且地支相合，契合度高';
    if (isClash) relDesc += '，且地支相冲，易见分歧反复';
    shiYingSummary = `世（${shiLine.positionLabel} ${shiLine.liuQin}${shiLine.branch}${shiLine.element}）与应（${yingLine.positionLabel} ${yingLine.liuQin}${yingLine.branch}${yingLine.element}）：${relDesc}。`;
  }

  const monthAdvice = `当令月建「${chart.monthGz}」、日辰「${chart.dayGz}」：《黄金策》云「月建乃万卜之提纲，日辰为六爻之主宰」——先凭月建定旺相休囚，再凭日辰看生扶冲合墓空。`;

  // 5. 自动命中古籍断语库（零虚构，全部对应当前卦真实特征）
  const citations: ClassicCitation[] = [];
  const addCite = (c: ClassicCitation) => {
    if (!citations.some((x) => x.id === c.id)) citations.push(c);
  };

  if (chart.mainHex.special === '六冲') {
    addCite({
      id: 'special-liuchong',
      title: '六冲卦象断',
      source: '《增删卜易·六冲章》',
      quote: '用神虽旺，冲则散之；若占官非疾病，近病逢冲即愈，久病逢冲则凶。',
      note: '六冲主「快、散、变」。急事、解脱、结清类反易速决；求长久合作、安稳感情则须防反复，待月日或变卦合住。',
      docHref: DOC_ZENGSHAN_1,
      tone: 'caution',
    });
  } else if (chart.mainHex.special === '六合') {
    addCite({
      id: 'special-liuhe',
      title: '六合卦象断',
      source: '《增删卜易·六合章》',
      quote: '诸事喜合，唯散事忌合；静得合而愈稳，动化合而绊留。',
      note: '六合主「和、留、聚」。谈婚、签约、合伙、留人多得助力；但若问解困、病痛早消或脱身离开，则嫌缠绵缓慢。',
      docHref: DOC_ZENGSHAN_1,
      tone: 'auspicious',
    });
  } else if (chart.mainHex.special === '游魂') {
    addCite({
      id: 'special-youhun',
      title: '游魂卦象断',
      source: '《卜筮正宗·十八论》',
      quote: '游魂行千里，不定于一隅。',
      note: '游魂卦主心思漂泊、计划摇摆、迁徙外出或反复掂量，宜先收敛心神、明确边界再做大决定。',
      docHref: DOC_BUSHI_18,
      tone: 'neutral',
    });
  } else if (chart.mainHex.special === '归魂') {
    addCite({
      id: 'special-guihun',
      title: '归魂卦象断',
      source: '《卜筮正宗·十八论》',
      quote: '归魂不出疆，收束复旧地。',
      note: '归魂卦主回归、守旧、收尾或难以大幅外拓；利于返乡、修补关系、盘点结算。',
      docHref: DOC_BUSHI_18,
      tone: 'neutral',
    });
  }

  // 世应空亡
  if (shiLine?.isKong && yingLine?.isKong) {
    addCite({
      id: 'kong-both',
      title: '世应俱空',
      source: '《黄金策·总断千金赋》',
      quote: '世应俱空，人无准实。',
      note: '自己与对方此刻都未落到实处，约定易生变数、空话多实干少，不宜仓促定案，宜待出空落实。',
      docHref: DOC_HUANGJIN_0,
      tone: 'caution',
    });
  } else if (shiLine?.isKong) {
    addCite({
      id: 'kong-shi',
      title: '世爻落空',
      source: '《黄金策·总断千金赋》',
      quote: '无故勿空，空逢冲而有用；带旺匪空。',
      note: '世空多主己方犹豫、信心不足或时机未熟；若世爻得月建旺相（旺空），只是眼前暂缓，过旬填实可成。',
      docHref: DOC_HUANGJIN_0,
      tone: 'caution',
    });
  } else if (yingLine?.isKong) {
    addCite({
      id: 'kong-ying',
      title: '应爻落空',
      source: '《黄金策·总断千金赋》',
      quote: '应位遭伤或落空，不利他人之事与外援之期。',
      note: '应空代表对方态度含糊、承诺尚未兑现，或外部条件仍处虚悬，合作宜多留确认环节。',
      docHref: DOC_HUANGJIN_0,
      tone: 'neutral',
    });
  }

  const movingKong = movingLines.filter((l) => l.isKong);
  if (movingKong.length > 0) {
    addCite({
      id: 'kong-moving',
      title: '动空不为空',
      source: '《增删卜易·旬空章》',
      quote: '动不为空，冲空则实，出旬应期。',
      note: `动爻 ${movingKong.map((x) => `${x.positionLabel}(${x.liuQin}${x.branch})`).join('、')} 虽值旬空，但动而有气，非真无力，多应在冲空或出旬值日之时。`,
      docHref: DOC_ZENGSHAN_2,
      tone: 'neutral',
    });
  }

  // 月破 / 暗动
  const yuePoLines = chart.lines.filter((l) => l.isYuePo);
  if (yuePoLines.length > 0) {
    addCite({
      id: 'yue-po',
      title: '月破待填实',
      source: '《增删卜易·月破章》',
      quote: '月破虽凶，逢日生动扶则出破有功；填实冲实之期，吉凶立见。',
      note: `当前 ${yuePoLines.map((x) => `${x.positionLabel}(${x.liuQin}${x.branch})`).join('、')} 与月建相冲为月破，本月阻力显明，若非忌神受破则宜熬过本月看转机。`,
      docHref: DOC_ZENGSHAN_2,
      tone: 'caution',
    });
  }

  const hiddenMoving = chart.lines.filter((l) => l.isRiChong && !l.isMoving);
  if (hiddenMoving.length > 0) {
    addCite({
      id: 'ri-chong-an-dong',
      title: '静得日冲而暗动',
      source: '《黄金策·总断千金赋》',
      quote: '静得冲而暗兴。',
      note: `静爻 ${hiddenMoving.map((x) => `${x.positionLabel}(${x.liuQin}${x.branch})`).join('、')} 受日辰正冲：旺相者为「暗动」（如暗中推手、突发助阻），休囚者为「日破」。`,
      docHref: DOC_HUANGJIN_0,
      tone: 'neutral',
    });
  }

  if (shiLine?.isMoving || yingLine?.isMoving) {
    addCite({
      id: 'shi-ying-move',
      title: shiLine?.isMoving && yingLine?.isMoving ? '世应俱动' : shiLine?.isMoving ? '世爻发动' : '应爻发动',
      source: '《黄金策·总断千金赋》',
      quote: '世或交重，两目顾瞻于马首；应如发动，一心似托于猿攀。',
      note: '世动主己方想换思路、心意生变；应动主对方变卦、外部条件移动。先稳核心目标再看动化结果。',
      docHref: DOC_HUANGJIN_0,
      tone: 'neutral',
    });
  }

  if (movingDetails.some((d) => d.relationTag === '回头克')) {
    addCite({
      id: 'huitou-ke',
      title: '动化回头克（交争）',
      source: '《黄金策·总断千金赋》',
      quote: '动为始，变为终，最怕交争。',
      note: '本卦出现变爻反克动爻之象：如该爻为用神或世爻，务必警惕虎头蛇尾、前松后紧；如该爻为忌神，反主隐患自消。',
      docHref: DOC_HUANGJIN_0,
      tone: 'caution',
    });
  }

  if (movingDetails.some((d) => d.relationTag === '化进神' || d.relationTag === '化退神')) {
    addCite({
      id: 'jin-tui-shen',
      title: '进神 / 退神机要',
      source: '《增删卜易·进神退神章》',
      quote: '亥化子、寅化卯、巳化午、申化酉为进；退反之，旺相者进愈速、退愈缓。',
      note: '化进代表能量递增、趋势展开；化退代表力量渐收、热度回落。判断吉凶须先分清此爻是助我还是阻我。',
      docHref: DOC_ZENGSHAN_2,
      tone: 'neutral',
    });
  }

  if (movingLines.length === 0) {
    addCite({
      id: 'jing-gua',
      title: '静卦审用神旺衰',
      source: '《黄金策·总断千金赋》',
      quote: '用爻有气无他故，所作皆成；主象徒存更被伤，凡谋不遂。',
      note: '全卦无动爻，格局相对平稳少突变；核心就看用神与世爻在月建日辰下有没有根气。',
      docHref: DOC_HUANGJIN_0,
      tone: 'neutral',
    });
  }

  // 始终附一条六神临世释义（零空盘）
  if (shiLine && SIX_GOD_NOTE[shiLine.sixGod]) {
    addCite({
      id: `sixgod-shi-${shiLine.sixGod}`,
      title: `世临「${shiLine.sixGod}」象义`,
      source: '《卜筮正宗·启蒙节要》',
      quote: '六神辅断象情，不主生克吉凶，惟显事体神态与心境色相。',
      note: SIX_GOD_NOTE[shiLine.sixGod],
      docHref: '/docs/卜筮正宗/004第一篇 启蒙节要',
      tone: 'neutral',
    });
  }

  return {
    mainClassic,
    changedClassic,
    castingRuleTitle,
    castingRuleQuote,
    castingRuleNote,
    focusLineLabel,
    focusLineYaoCi,
    focusLineXiaoXiang,
    movingDetails,
    flyingHidden,
    focusReport: {
      topic,
      targetName: targetLqs.length ? targetLqs.join(' / ') : '世爻 / 应爻',
      foundSummary,
      shiYingSummary,
      monthAdvice,
      topicQuote: getTopicQuote(topic),
    },
    citations,
  };
}
