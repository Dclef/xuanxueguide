import {
  EarthlyBranchKey,
  FIVE_ELEMENTS,
  FiveElementKey,
  HeavenlyStemKey,
  PillarKey,
  TenGodKey,
  earthlyBranches,
  heavenlyStems,
} from '../data';
import { IFunctionalAstrolabe, IFunctionalPillar } from '../data/types';
import { fixIndex } from '../utils';

export type BlindRuleCategory = 'person' | 'pillar' | 'work' | 'tenGod' | 'marriage' | 'interaction' | 'health' | 'shensha';
export type BlindRuleTone = 'auspicious' | 'caution' | 'neutral';

export interface BlindSchoolRuleHit {
  id: string;
  title: string;
  category: BlindRuleCategory;
  categoryLabel: string;
  tone: BlindRuleTone;
  trigger: string;
  verse: string;
  interpretation: string;
  docTitle: string;
  docHref: string;
  guideHref: string;
}

export interface BlindSchoolSummary {
  /** 宾主结构简评（年月为宾，日时为主） */
  guestHostNote: string;
  /** 体用配置简评（比劫印禄为体，财官杀为用，食伤为工具） */
  bodyUseNote: string;
  /** 日柱干支关系（干生支/支生干/干克支/支克干/干支比和） */
  dayPillarRelation: string;
  /** 命中的传统盲派口诀列表 */
  hits: BlindSchoolRuleHit[];
}

const DOC_BASE = '/docs/盲派口诀技法';
const DOC_CH0 = `${DOC_BASE}/000总纲与宾主体用口诀`;
const DOC_CH1 = `${DOC_BASE}/002十神、禄刃与六亲断诀`;
const DOC_CH2 = `${DOC_BASE}/004婚姻与男女命传统歌诀`;
const DOC_CH3 = `${DOC_BASE}/003刑冲合害、暗合与墓库断诀`;
const DOC_CH5 = `${DOC_BASE}/005神煞、日柱与六十甲子纳音歌诀`;
const DOC_CH20 = `${DOC_BASE}/020盲师换维心法与变通断诀`;
const DOC_CH21 = `${DOC_BASE}/021禄刃四宫、墓库真伪与穿破实断诀`;
const DOC_CH22 = `${DOC_BASE}/022富贵层次、财官做功与穷通十辨诀`;
const DOC_CH23 = `${DOC_BASE}/023星宫婚恋、头胎六亲与社交象义诀`;
const DOC_CH25 = `${DOC_BASE}/025按人分类直断：十二类人画像与一眼识人诀`;
const DOC_CH26 = `${DOC_BASE}/026按年月日时直断：四柱宫位铁口百诀`;
const DOC_CH27 = `${DOC_BASE}/027按疾病隐患直断：五脏寒燥与伤痛顺口诀`;
const GUIDE_MANGPAI = '/guide/high/016_mangpai';

const PILLAR_LABEL: Record<PillarKey, string> = {
  year: '年柱',
  month: '月柱',
  day: '日柱',
  hour: '时柱',
};

const TOMB_BRANCHES: EarthlyBranchKey[] = ['chenEarthly', 'xuEarthly', 'chouEarthly', 'weiEarthly'];
const TOMB_ELEMENT: Record<string, { name: string; element: FiveElementKey }> = {
  chenEarthly: { name: '水库（辰）', element: 'waterElement' },
  xuEarthly: { name: '火库（戌）', element: 'fireElement' },
  chouEarthly: { name: '金库（丑）', element: 'metalElement' },
  weiEarthly: { name: '木库（未）', element: 'woodElement' },
};

const LU_BRANCH_MAP: Record<HeavenlyStemKey, EarthlyBranchKey> = {
  jiaHeavenly: 'yinEarthly',
  yiHeavenly: 'maoEarthly',
  bingHeavenly: 'siEarthly',
  dingHeavenly: 'wuEarthly',
  wuHeavenly: 'siEarthly',
  jiHeavenly: 'wuEarthly',
  gengHeavenly: 'shenEarthly',
  xinHeavenly: 'youEarthly',
  renHeavenly: 'haiEarthly',
  guiHeavenly: 'ziEarthly',
};

const KUI_GANG_GZ = new Set(['庚辰', '庚戌', '壬辰', '戊戌']);

const CATEGORY_LABEL: Record<BlindRuleCategory, string> = {
  person: '看人画像',
  pillar: '年月日时',
  work: '做功财官',
  tenGod: '十神六亲',
  marriage: '婚姻宫位',
  interaction: '刑冲穿墓',
  health: '疾病寒燥',
  shensha: '神煞日柱',
};

function hasStemGod(pillars: IFunctionalPillar[], keys: TenGodKey[]): IFunctionalPillar[] {
  return pillars.filter((p) => p.key !== 'day' && keys.includes(p.tenGodKey));
}

function hasMainBranchGod(pillars: IFunctionalPillar[], keys: TenGodKey[]): IFunctionalPillar[] {
  return pillars.filter((p) => {
    const main = p.hiddenStems[0];
    return main && keys.includes(main.tenGodKey);
  });
}

function hasAnyGod(pillars: IFunctionalPillar[], keys: TenGodKey[]): boolean {
  return (
    hasStemGod(pillars, keys).length > 0 ||
    pillars.some((p) => p.hiddenStems.some((h) => keys.includes(h.tenGodKey)))
  );
}

function elementRelation(from: FiveElementKey, to: FiveElementKey): 'same' | 'gen' | 'genBy' | 'ctrl' | 'ctrlBy' {
  const a = FIVE_ELEMENTS.indexOf(from);
  const b = FIVE_ELEMENTS.indexOf(to);
  const diff = fixIndex(b - a, 5);
  if (diff === 0) return 'same';
  if (diff === 1) return 'gen';
  if (diff === 4) return 'genBy';
  if (diff === 2) return 'ctrl';
  return 'ctrlBy';
}

function isFemale(chart: IFunctionalAstrolabe): boolean {
  const g = `${chart.gender}${chart.yinYang}`;
  return g.includes('女') || g.includes('坤') || g.toLowerCase().includes('female');
}

/**
 * 基于 `IFunctionalAstrolabe` 执行传统盲派口诀与结构规则匹配（纯函数，无 UI 依赖）
 */
export function matchBlindSchool(chart: IFunctionalAstrolabe): BlindSchoolSummary {
  const hits: BlindSchoolRuleHit[] = [];
  const pillars = chart.pillarList;
  if (pillars.length < 4) {
    return {
      guestHostNote: '四柱不完整，暂无法分析宾主与做功结构。',
      bodyUseNote: '',
      dayPillarRelation: '',
      hits,
    };
  }

  const [yP, mP, dP, hP] = [chart.pillars.year, chart.pillars.month, chart.pillars.day, chart.pillars.hour];
  const female = isFemale(chart);
  const interactions = chart.interactions || [];

  const pushHit = (rule: Omit<BlindSchoolRuleHit, 'categoryLabel' | 'guideHref'> & { guideHref?: string }) => {
    if (hits.some((h) => h.id === rule.id)) return;
    hits.push({
      ...rule,
      categoryLabel: CATEGORY_LABEL[rule.category],
      guideHref: rule.guideHref || GUIDE_MANGPAI,
    });
  };

  // --- 0. 宾主与体用概览 ---
  const hostMainGods = [dP.hiddenStems[0]?.tenGod, hP.tenGod, hP.hiddenStems[0]?.tenGod].filter(Boolean);
  const guestMainGods = [yP.tenGod, mP.tenGod, mP.hiddenStems[0]?.tenGod].filter(Boolean);
  const hostHasCaiGuan =
    hasMainBranchGod([dP, hP], ['zhengCai', 'pianCai', 'zhengGuan', 'qiSha']).length > 0 ||
    hasStemGod([hP], ['zhengCai', 'pianCai', 'zhengGuan', 'qiSha']).length > 0;
  const hostHasBody =
    hasMainBranchGod([dP, hP], ['biJian', 'jieCai', 'zhengYin', 'pianYin']).length > 0 ||
    hasStemGod([hP], ['biJian', 'jieCai', 'zhengYin', 'pianYin']).length > 0;

  const guestHostNote = `宾位（年月）显象为「${guestMainGods.join(' / ')}」，主位（日时）显象为「${hostMainGods.join(' / ')}」。${
    hostHasCaiGuan && hostHasBody
      ? '主位兼见体神与财官之用，属于根基与目标俱落主位之象。'
      : hostHasCaiGuan
        ? '财官之用落入主位，若日主有根气或印比护持，主资源较易归己掌控。'
        : '主位偏重比印或食伤体神，宜借合、制、化之法引动宾位财官为我所用。'
  }`;

  const bodyUseNote = `日主${chart.dayMaster}（${chart.fiveElements.strength}），同党 ${chart.fiveElements.samePartyScore}% / 异党 ${chart.fiveElements.oppositePartyScore}%。喜用参考：${chart.fiveElements.favorableElements.join('、') || '中和平衡'}。`;

  // 日柱干支关系
  const dayStemEl = heavenlyStems[dP.stemKey].fiveElement;
  const dayBranchEl = earthlyBranches[dP.branchKey].fiveElement;
  const dayRel = elementRelation(dayStemEl, dayBranchEl);
  const dayRelMap: Record<typeof dayRel, { label: string; verse: string; desc: string }> = {
    gen: {
      label: '干生支（日主生坐支）',
      verse: '干生支者多付出，食伤泄秀情意舒。',
      desc: '日干生助日支，主对家庭或伴侣付出较多，才思外显、表达直率。',
    },
    genBy: {
      label: '支生干（坐支生日主）',
      verse: '支生干者得护持，印绶相扶根基实。',
      desc: '日支反生日干，夫妻宫多有包容照应之力，遇事较易得内助与缓冲。',
    },
    ctrl: {
      label: '干克支（日主克坐支）',
      verse: '干克支者性情刚，日坐财星掌主张。',
      desc: '日干克制坐支，多主自坐财位、做事有主见，相处宜留余地少强势。',
    },
    ctrlBy: {
      label: '支克干（坐支克日主）',
      verse: '支克干者压力滋，官杀坐宫须自持。',
      desc: '日支克制日干，自坐官杀约束，自律与责任感强，但内心易承压。',
    },
    same: {
      label: '干支比和（同气自旺）',
      verse: '干支比和自坐旺，独立主见少依随。',
      desc: '日主干支五行同气，独立自主、意志坚定，但婚恋合作须防各执己见。',
    },
  };
  const dayPillarRelation = `${dP.ganZhi}日 · ${dayRelMap[dayRel].label}`;

  // --- 1. 禄神与建禄 / 归禄 / 禄神逢冲穿 ---
  const luBranch = LU_BRANCH_MAP[dP.stemKey];
  const luPillars = pillars.filter((p) => p.branchKey === luBranch);
  if (luPillars.length > 0) {
    const luKeys = luPillars.map((p) => p.key);
    const luLabels = luPillars.map((p) => `${PILLAR_LABEL[p.key]}(${p.earthlyBranch})`).join('、');
    const luHarms = interactions.filter(
      (i) => i.typeKey === 'branchHarm' && i.pillars.some((pk) => luKeys.includes(pk as PillarKey)),
    );
    const luClashes = interactions.filter(
      (i) => i.typeKey === 'branchClash' && i.pillars.some((pk) => luKeys.includes(pk as PillarKey)),
    );
    if (luHarms.length > 0) {
      pushHit({
        id: 'lu-harm',
        title: '禄神逢穿',
        category: 'interaction',
        tone: 'caution',
        trigger: `${luLabels}为日主禄神，原局见地支六穿（${luHarms[0].targets.join('')}相穿）`,
        verse: '穿倒禄神防损寿，暗伤根基最难防。',
        interpretation: '盲派以禄为身体与衣食根基，禄神受穿宜多留意劳逸平衡、健康保养与合作防小人。',
        docTitle: '《盲派口诀技法 · 刑冲合害、暗合与墓库断诀》',
        docHref: DOC_CH3,
      });
    } else if (luClashes.length > 0) {
      pushHit({
        id: 'lu-clash',
        title: '禄神逢冲',
        category: 'work',
        tone: 'caution',
        trigger: `${luLabels}为日主禄神，原局见地支六冲（${luClashes[0].targets.join('')}相冲）`,
        verse: '建禄归禄怕见冲，最喜财官顺气通。',
        interpretation: '禄位逢冲多主奔波变动、不易久居一处，须看大运有无合解护禄。',
        docTitle: '《盲派口诀技法 · 总纲与宾主体用口诀》',
        docHref: DOC_CH0,
      });
    } else if (luKeys.includes('year') || luKeys.includes('month') || luKeys.includes('day') || luKeys.includes('hour')) {
      const isWeak = chart.fiveElements.strength.includes('弱') || chart.fiveElements.samePartyScore < 45;
      const pk = luKeys.includes('hour') ? 'hour' : luKeys.includes('month') ? 'month' : luKeys.includes('day') ? 'day' : 'year';
      const luInfo: Record<string, { title: string; verse: string; desc: string }> = {
        year: isWeak
          ? {
              title: '年上背禄（身弱得荫）',
              verse: '年上背禄分强弱，身弱逢禄得先荫。',
              desc: '身弱而禄在年支，早年环境多有长辈或原生家庭托举，起步相对平稳。',
            }
          : {
              title: '年上背禄（身强离乡）',
              verse: '身强背井去外闯，祖屋留着守不住。',
              desc: '身强禄重在年支，多主早年不愿守旧、离乡白手打拼更能打开局面。',
            },
        month: isWeak
          ? {
              title: '月令建禄（身弱得助）',
              verse: '月令建禄看帮拖，身弱同辈把你撑。',
              desc: '身弱月令坐禄，手足、同学或同僚往往是关键帮手，借势协作事半功倍。',
            }
          : {
              title: '月令建禄（身强防拖）',
              verse: '月令建禄分强弱，身强兄弟多牵缠。',
              desc: '身强月令建禄，竞争与分利不少，合伙或借钱宜白纸黑字守边界。',
            },
        day: isWeak
          ? {
              title: '日坐专禄（根基稳实）',
              verse: '身弱专禄自身稳，扛压定力比人强。',
              desc: '日支自带禄根，内心踏实、遇事能扛住不散，最喜再逢财官顺气做功。',
            }
          : {
              title: '日坐专禄（性刚宜柔）',
              verse: '日坐专禄主独立，惟防夫妻少软言。',
              desc: '自主强势、不爱听劝，若无食伤财官疏导，相处中多留几分软话更好走。',
            },
        hour: isWeak
          ? {
              title: '时柱归禄（先苦后甜）',
              verse: '身弱归禄晚年发，大器晚成福绵延。',
              desc: '时柱归禄护身，后劲极足，越往中晚年积累越稳、衣食归宿越厚。',
            }
          : {
              title: '时柱归禄（防孤宜泄）',
              verse: '身强归禄无泄处，晚境宜防太孤偏。',
              desc: '体神偏旺落时柱，宜靠食伤才华或财官目标往外疏通，别闷头单干。',
            },
      };
      pushHit({
        id: `lu-${pk}-${isWeak ? 'weak' : 'strong'}`,
        title: luInfo[pk].title,
        category: 'pillar',
        tone: isWeak ? 'auspicious' : 'neutral',
        trigger: `${luLabels}见日主禄神（${chart.fiveElements.strength}，同党 ${chart.fiveElements.samePartyScore}%），且无冲无穿`,
        verse: luInfo[pk].verse,
        interpretation: luInfo[pk].desc,
        docTitle: '《盲派口诀技法 · 卷 026 四柱宫位 / 卷 021 禄刃四宫》',
        docHref: DOC_CH26,
      });
    }
  }

  // --- 2. 羊刃与羊刃驾杀 ---
  const yangRenPillars = pillars.filter((p) => p.shenSha.some((s) => s.key === 'yangRen'));
  const qiShaExposed = hasStemGod(pillars, ['qiSha']);
  if (yangRenPillars.length > 0) {
    if (qiShaExposed.length > 0) {
      pushHit({
        id: 'yangren-jiashe',
        title: '羊刃驾杀',
        category: 'work',
        tone: 'auspicious',
        trigger: `${yangRenPillars.map((p) => PILLAR_LABEL[p.key]).join('、')}见羊刃，且${qiShaExposed.map((p) => PILLAR_LABEL[p.key]).join('、')}透七杀`,
        verse: '羊刃驾杀威权显，英雄豪迈敢当先。',
        interpretation: '刚健与权谋相配，行动力与抗压能力突出，适合在竞争或管理领域担当要职。',
        docTitle: '《盲派口诀技法 · 总纲与宾主体用口诀》',
        docHref: DOC_CH0,
      });
    } else if (yangRenPillars.some((p) => p.key === 'day')) {
      pushHit({
        id: 'day-yangren',
        title: '日坐羊刃',
        category: 'marriage',
        tone: 'caution',
        trigger: `日支${dP.earthlyBranch}带羊刃临夫妻宫`,
        verse: '日坐羊刃心性急，夫妻口角莫相煎。',
        interpretation: '性格果决直爽、不喜受约束，亲密关系中宜放缓语速、避免意气之争。',
        docTitle: '《盲派口诀技法 · 婚姻与男女命传统歌诀》',
        docHref: DOC_CH2,
      });
    }
  }

  // --- 3. 食神生财 / 食神制杀 / 枭神夺食 ---
  const hasShiShen = hasStemGod(pillars, ['shiShen']).length > 0 || hasMainBranchGod(pillars, ['shiShen']).length > 0;
  const hasPianYin = hasStemGod(pillars, ['pianYin']).length > 0 || hasMainBranchGod(pillars, ['pianYin']).length > 0;
  const hasCai = hasStemGod(pillars, ['zhengCai', 'pianCai']).length > 0 || hasMainBranchGod(pillars, ['zhengCai', 'pianCai']).length > 0;
  const hasSha = hasStemGod(pillars, ['qiSha']).length > 0 || hasMainBranchGod(pillars, ['qiSha']).length > 0;

  if (hasShiShen && hasPianYin && !hasCai) {
    pushHit({
      id: 'xiao-duoshi',
      title: '闷声憋屈型（枭神压食无财救）',
      category: 'person',
      tone: 'caution',
      trigger: '原局显见偏印（枭神）压制食神，且缺透干/本气财星制枭通关',
      verse: '枭神压食闷葫芦，心里翻江倒海哭。',
      interpretation: '想得多、咽得多，爱钻牛角尖；靠实在行动（财星）把想法落地才能破开内耗。',
      docTitle: '《盲派口诀技法 · 卷 025 按人分类直断》',
      docHref: DOC_CH25,
    });
  } else if (hasShiShen && hasCai) {
    pushHit({
      id: 'shishen-shengcai',
      title: '食神生财',
      category: 'work',
      tone: 'auspicious',
      trigger: '原局食神与财星相见，气机流通有情',
      verse: '食神温和福禄厚，食神生财衣食丰。',
      interpretation: '擅长凭专业技艺、创意口碑或稳健经营生财，属于细水长流、务实积累的做功路径。',
      docTitle: '《盲派口诀技法 · 总纲与宾主体用口诀》',
      docHref: DOC_CH0,
    });
  }

  if (hasShiShen && hasSha) {
    pushHit({
      id: 'shishen-zhisha',
      title: '食神制杀',
      category: 'work',
      tone: 'auspicious',
      trigger: '原局食神与七杀并见，以柔克刚成做功之势',
      verse: '食神生财制杀强，七杀有制化为权。',
      interpretation: '善于用谋略、技术与沟通化解难题压力，遇挑战反能显露才干与担当。',
      docTitle: '《盲派口诀技法 · 总纲与宾主体用口诀》',
      docHref: DOC_CH0,
    });
  }

  // --- 4. 伤官佩印 / 伤官见官 ---
  const hasShangGuan = hasStemGod(pillars, ['shangGuan']).length > 0 || hasMainBranchGod(pillars, ['shangGuan']).length > 0;
  const hasZhengGuan = hasStemGod(pillars, ['zhengGuan']).length > 0 || hasMainBranchGod(pillars, ['zhengGuan']).length > 0;
  const hasYin = hasStemGod(pillars, ['zhengYin', 'pianYin']).length > 0 || hasMainBranchGod(pillars, ['zhengYin', 'pianYin']).length > 0;

  if (hasShangGuan && hasYin) {
    pushHit({
      id: 'shangguan-peiyin',
      title: '伤官佩印',
      category: 'work',
      tone: 'auspicious',
      trigger: '原局伤官见印星制约护持',
      verse: '伤官佩印名声远，伤官聪慧傲公卿。',
      interpretation: '才华锐气得学识修养收敛平衡，利于学术、专业研发、文教与权威资质路线。',
      docTitle: '《盲派口诀技法 · 十神、禄刃与六亲断诀》',
      docHref: DOC_CH1,
    });
  } else if (hasShangGuan && hasZhengGuan && !hasCai) {
    pushHit({
      id: 'shangguan-jianguan',
      title: '伤官见官（缺财印通关）',
      category: 'tenGod',
      tone: 'caution',
      trigger: '原局显见伤官与正官交锋，且少财印居中通关',
      verse: '伤官见官须看印，无印通关口舌频。',
      interpretation: '思维独立、不喜墨守成规，职场或体制中须注意沟通分寸，以实绩与礼节化解摩擦。',
      docTitle: '《盲派口诀技法 · 总纲与宾主体用口诀》',
      docHref: DOC_CH0,
    });
  }

  // --- 5. 官杀混杂 / 比劫争财 / 财星坏印 ---
  if (hasZhengGuan && hasSha) {
    pushHit({
      id: 'guansha-hunza',
      title: '官杀混杂',
      category: 'tenGod',
      tone: 'neutral',
      trigger: '原局正官与七杀并显',
      verse: '官杀混杂须取清，去留舒配见真章。',
      interpretation: '目标多元、压力与机会并存，宜聚焦主线方向（合留其一或印化食制），切忌多线分散。',
      docTitle: '《盲派口诀技法 · 十神、禄刃与六亲断诀》',
      docHref: DOC_CH1,
    });
  }

  const biJieCount =
    hasStemGod(pillars, ['biJian', 'jieCai']).length + hasMainBranchGod(pillars, ['biJian', 'jieCai']).length;
  if (biJieCount >= 3 && hasCai && !hasShiShen && !hasShangGuan) {
    pushHit({
      id: 'bijie-zhengcai',
      title: '比劫重重争财',
      category: 'tenGod',
      tone: 'caution',
      trigger: `原局比劫显见 ${biJieCount} 处且见财星、缺食伤通关`,
      verse: '比劫成群财无护，一生财帛易分张。',
      interpretation: '人缘广但易为朋友或合作分利破耗，财务管理宜公私分明，慎做担保或盲目合伙。',
      docTitle: '《盲派口诀技法 · 十神、禄刃与六亲断诀》',
      docHref: DOC_CH1,
    });
  }

  // --- 6. 地支六穿（六害） ---
  const harms = interactions.filter((i) => i.typeKey === 'branchHarm');
  if (harms.length > 0) {
    const involvesDay = harms.some((h) => h.pillars.includes('day'));
    const desc = harms.map((h) => h.targets.join('')).join('、');
    pushHit({
      id: 'branch-harm',
      title: involvesDay ? '六穿入夫妻宫' : '原局见地支六穿',
      category: 'interaction',
      tone: 'caution',
      trigger: `地支构成六穿：${desc}${involvesDay ? '（涉及日支夫妻宫）' : ''}`,
      verse: involvesDay
        ? '盲师重穿甚于冲，穿坏夫妻情意凉。'
        : '盲师重穿甚于冲，暗伤根基最难防；穿去忌神亦做功，细辨宾主莫盲从。',
      interpretation: involvesDay
        ? '日支受穿易在亲密关系中积压隐性误会，宜多坦诚沟通、避免冷战与猜忌。'
        : '六穿代表暗中消耗或突发掣肘，若穿中忌神反成去病，若穿中体神则需防细节疏漏。',
      docTitle: '《盲派口诀技法 · 刑冲合害、暗合与墓库断诀》',
      docHref: DOC_CH3,
    });
  }

  // --- 7. 地支六冲与宫位冲动 ---
  const clashes = interactions.filter((i) => i.typeKey === 'branchClash');
  if (clashes.length > 0) {
    const dayClashed = clashes.some((c) => c.pillars.includes('day'));
    const ymClashed = clashes.some((c) => c.pillars.includes('year') && c.pillars.includes('month'));
    const desc = clashes.map((c) => c.targets.join('')).join('、');
    pushHit({
      id: 'branch-clash',
      title: dayClashed ? '日支逢冲' : ymClashed ? '年月相冲' : '原局见地支六冲',
      category: dayClashed ? 'marriage' : 'interaction',
      tone: 'neutral',
      trigger: `地支构成六冲：${desc}`,
      verse: dayClashed
        ? '最怕日支逢冲克，婚缘波折难久全；原局有冲待合来。'
        : ymClashed
          ? '年冲月令离乡井，冲去忌神反为福。'
          : '冲去忌神反为福，冲破用神祸无穷。',
      interpretation: dayClashed
        ? '夫妻宫逢冲主居所或感情节奏易变动，双方各自保留适度空间、遇岁运合解则转稳。'
        : ymClashed
          ? '早年生活或发展多离开出生地，向外开拓往往更能打开局面。'
          : '六冲主动象与变革，冲忌神则去病发越，冲用神则需以合通关化解。',
      docTitle: '《盲派口诀技法 · 刑冲合害、暗合与墓库断诀》',
      docHref: DOC_CH3,
    });
  }

  // --- 8. 地支三刑 ---
  const punishes = interactions.filter((i) => i.typeKey === 'branchPunish');
  if (punishes.length > 0) {
    const desc = punishes.map((p) => p.targets.join('')).join('、');
    pushHit({
      id: 'branch-punish',
      title: '原局见地支相刑',
      category: 'interaction',
      tone: 'caution',
      trigger: `地支构成相刑：${desc}`,
      verse: '有贵解刑化险夷，无制逢岁防病灾。',
      interpretation: '相刑主内心纠结、规则磨合或劳碌折腾，行事宜重合规守约、戒骄戒躁。',
      docTitle: '《盲派口诀技法 · 刑冲合害、暗合与墓库断诀》',
      docHref: DOC_CH3,
    });
  }

  // --- 9. 墓库与开库 ---
  const tombPillars = pillars.filter((p) => TOMB_BRANCHES.includes(p.branchKey));
  if (tombPillars.length > 0) {
    const tombClashed = clashes.some((c) =>
      c.pillars.some((pk) => tombPillars.some((tp) => tp.key === pk)),
    );
    const tombNames = tombPillars.map((p) => `${PILLAR_LABEL[p.key]}${TOMB_ELEMENT[p.branchKey].name}`).join('、');
    pushHit({
      id: 'tomb-vault',
      title: tombClashed ? '四墓库逢冲开库' : '原局带四墓库',
      category: 'interaction',
      tone: tombClashed ? 'auspicious' : 'neutral',
      trigger: `${tombNames}${tombClashed ? '，且原局逢冲开库' : '（原局未冲，待岁运刑冲引动）'}`,
      verse: tombClashed
        ? '辰戌丑未四墓冲，库开财官各显功；身弱逢冲库难担，反主破耗与灾殃。'
        : '墓库不开如锁闭，逢冲逢刑始发扬。',
      interpretation: tombClashed
        ? '原局已有冲开墓库之象，身强能担者易在财官积累上见突破，身弱者须先固根本。'
        : '主善于蓄积与沉淀资源，平时偏内敛，逢岁运刑冲开库之年常有阶段性跃迁。',
      docTitle: '《盲派口诀技法 · 刑冲合害、暗合与墓库断诀》',
      docHref: DOC_CH3,
    });
  }

  // --- 10. 伏吟（两柱地支或干支完全相同） ---
  const fuyinPairs: string[] = [];
  for (let i = 0; i < pillars.length; i++) {
    for (let j = i + 1; j < pillars.length; j++) {
      if (pillars[i].ganZhi === pillars[j].ganZhi) {
        fuyinPairs.push(`${PILLAR_LABEL[pillars[i].key]}与${PILLAR_LABEL[pillars[j].key]}同见「${pillars[i].ganZhi}」`);
      }
    }
  }
  if (fuyinPairs.length > 0) {
    pushHit({
      id: 'fuyin-natal',
      title: '原局干支伏吟',
      category: 'interaction',
      tone: 'neutral',
      trigger: fuyinPairs.join('；'),
      verse: '反吟伏吟泣淋淋，若逢喜用伏吟地，反主重逢双喜临。',
      interpretation: '伏吟主重复、延续与加深，遇喜用则加倍得力，遇忌神则同一类课题易反复出现。',
      docTitle: '《盲派口诀技法 · 刑冲合害、暗合与墓库断诀》',
      docHref: DOC_CH3,
    });
  }

  // --- 11. 四柱纯阳 / 四柱纯阴 ---
  const allYang = pillars.every(
    (p) => heavenlyStems[p.stemKey].yinYang === 'yang' && earthlyBranches[p.branchKey].yinYang === 'yang',
  );
  const allYin = pillars.every(
    (p) => heavenlyStems[p.stemKey].yinYang === 'yin' && earthlyBranches[p.branchKey].yinYang === 'yin',
  );
  if (allYang || allYin) {
    pushHit({
      id: allYang ? 'pure-yang' : 'pure-yin',
      title: allYang ? '四柱纯阳' : '四柱纯阴',
      category: 'work',
      tone: 'neutral',
      trigger: allYang ? '四柱天干地支八字皆属阳' : '四柱天干地支八字皆属阴',
      verse: '四柱纯阳心性刚，四柱纯阴意深藏。',
      interpretation: allYang
        ? '行事光明磊落、魄力足，但性格偏刚直，处世与婚恋宜多几分柔和包容。'
        : '心思细腻沉静、耐力与洞察力强，遇事宜适度敞开心扉、避免过度内敛。',
      docTitle: '《盲派口诀技法 · 总纲与宾主体用口诀》',
      docHref: DOC_CH0,
    });
  }

  // --- 12. 婚姻宫十神与神煞（阴阳差错 / 孤鸾 / 日支空亡 / 坐正财正官） ---
  const dayMainGod = dP.hiddenStems[0]?.tenGodKey;
  if (!female && dayMainGod === 'zhengCai') {
    pushHit({
      id: 'male-day-zhengcai',
      title: '男命日坐正财',
      category: 'marriage',
      tone: 'auspicious',
      trigger: `乾造日支${dP.earthlyBranch}本气为正财，妻星得正位`,
      verse: '日坐正财得内助，贤妻持家百事安。',
      interpretation: '妻星坐夫妻宫正位，只要原局无重冲穿克，多主配偶务实顾家、情感稳定。',
      docTitle: '《盲派口诀技法 · 婚姻与男女命传统歌诀》',
      docHref: DOC_CH2,
    });
  } else if (female && dayMainGod === 'zhengGuan') {
    pushHit({
      id: 'female-day-zhengguan',
      title: '女命日坐正官',
      category: 'marriage',
      tone: 'auspicious',
      trigger: `坤造日支${dP.earthlyBranch}本气为正官，夫星得正位`,
      verse: '日坐正官夫贵显，清纯一位最安稳。',
      interpretation: '夫星坐夫妻宫正位，择偶重责任与规矩，若无伤官重克，多主家道端稳。',
      docTitle: '《盲派口诀技法 · 婚姻与男女命传统歌诀》',
      docHref: DOC_CH2,
    });
  }

  const hasYinYangChaCuo = dP.shenSha.some((s) => s.key === 'yinYangChaCuo');
  const hasGuLuan = dP.shenSha.some((s) => s.key === 'guLuan');
  if (hasYinYangChaCuo || hasGuLuan) {
    const names = [hasYinYangChaCuo ? '阴阳差错' : '', hasGuLuan ? '孤鸾煞' : ''].filter(Boolean).join('、');
    pushHit({
      id: 'marriage-sha',
      title: `日柱带${names}`,
      category: 'marriage',
      tone: 'caution',
      trigger: `日柱${dP.ganZhi}临${names}`,
      verse: '阴阳差错日柱逢，婚前婚后多磨锋；凡遇此等婚姻煞，宜迟婚配莫匆匆。',
      interpretation: '传统盲派提示婚恋磨合期较长或易与伴侣家境观念有别，重在充分了解、不宜仓促定缘。',
      docTitle: '《盲派口诀技法 · 婚姻与男女命传统歌诀》',
      docHref: DOC_CH2,
    });
  }

  // --- 13. 魁罡 / 华盖 / 天乙贵人 / 日柱干支关系兜底 ---
  if (KUI_GANG_GZ.has(dP.ganZhi)) {
    pushHit({
      id: 'kuigang-day',
      title: '日临魁罡',
      category: 'shensha',
      tone: 'auspicious',
      trigger: `日柱为${dP.ganZhi}（四魁罡之一）`,
      verse: '魁罡四日庚辰戌，壬辰庚戌性刚方；聪明果断掌威权，最忌刑冲与破伤。',
      interpretation: '性格刚毅果敢、是非分明，颇具决断与统御气度，最宜成势不破、忌刑冲杂乱。',
      docTitle: '《盲派口诀技法 · 神煞、日柱与六十甲子纳音歌诀》',
      docHref: DOC_CH5,
    });
  }

  const tianYiPillars = pillars.filter((p) => p.shenSha.some((s) => s.key === 'tianYiGuiRen'));
  if (tianYiPillars.length > 0) {
    pushHit({
      id: 'tianyi-guiren',
      title: '天乙贵人入命',
      category: 'shensha',
      tone: 'auspicious',
      trigger: `${tianYiPillars.map((p) => PILLAR_LABEL[p.key]).join('、')}带天乙贵人`,
      verse: '天乙贵人最尊崇，逢凶化吉贵人逢。',
      interpretation: '关键节点易遇前辈、师友或外力相助，逢刑冲亦能得一定缓冲化解。',
      docTitle: '《盲派口诀技法 · 神煞、日柱与六十甲子纳音歌诀》',
      docHref: DOC_CH5,
    });
  }

  const huaGaiPillars = pillars.filter((p) => p.shenSha.some((s) => s.key === 'huaGai'));
  if (huaGaiPillars.length > 0) {
    pushHit({
      id: 'huagai-star',
      title: '华盖临命',
      category: 'shensha',
      tone: 'neutral',
      trigger: `${huaGaiPillars.map((p) => PILLAR_LABEL[p.key]).join('、')}带华盖`,
      verse: '华盖临命好清静，艺文宗教悟性长。',
      interpretation: '审美、文史、哲学或专研悟性较佳，喜独处深思，适合深耕专业与精神创作。',
      docTitle: '《盲派口诀技法 · 神煞、日柱与六十甲子纳音歌诀》',
      docHref: DOC_CH5,
    });
  }

  // 始终附带一条日柱干支关系基础诀，确保任何命盘都有明确盲派日柱切入点
  pushHit({
    id: `day-rel-${dayRel}`,
    title: `日柱${dayRelMap[dayRel].label}`,
    category: 'shensha',
    tone: 'neutral',
    trigger: `日柱${dP.ganZhi}：天干${dP.heavenlyStem}（${dP.stemElement}）与地支${dP.earthlyBranch}（${dP.branchElement}）`,
    verse: dayRelMap[dayRel].verse,
    interpretation: dayRelMap[dayRel].desc,
    docTitle: '《盲派口诀技法 · 神煞、日柱与六十甲子纳音歌诀》',
    docHref: DOC_CH5,
  });

  // --- 14. 看人画像（卷 025 · 接地气顺口直断） ---
  const isWeakDM = chart.fiveElements.strength.includes('弱') || chart.fiveElements.samePartyScore < 45;
  const caiPillars = [...hasStemGod(pillars, ['zhengCai', 'pianCai']), ...hasMainBranchGod(pillars, ['zhengCai', 'pianCai'])];
  const uniqueCaiCount = new Set(caiPillars.map((p) => p.key)).size;
  const yinCount =
    hasStemGod(pillars, ['zhengYin', 'pianYin']).length + hasMainBranchGod(pillars, ['zhengYin', 'pianYin']).length;

  if (hasSha && !hasShiShen && !hasYin) {
    pushHit({
      id: 'person-qisha-raw',
      title: '暴躁硬刚型（七杀无制无化）',
      category: 'person',
      tone: 'caution',
      trigger: '原局显见七杀，缺食神制杀亦缺印星化杀',
      verse: '七杀无制性如雷，话不投机便翻脸。',
      interpretation: '骨头硬、急脾气，遇事爱顶着干。顺毛摸啥都好谈，硬刚最容易翻车吃亏。',
      docTitle: '《盲派口诀技法 · 卷 025 按人分类直断》',
      docHref: DOC_CH25,
    });
  }

  if (hasShangGuan && !hasYin) {
    pushHit({
      id: 'person-shangguan-raw',
      title: '聪明刺头型（伤官透旺无印）',
      category: 'person',
      tone: 'neutral',
      trigger: '原局显见伤官而少印星收束',
      verse: '伤官露头嘴像刀，一眼戳穿他人丑。',
      interpretation: '脑子活、点子快、烦死板规矩；有财引出去就能赚钱，没财没印容易光嘴硬惹是非。',
      docTitle: '《盲派口诀技法 · 卷 025 按人分类直断》',
      docHref: DOC_CH25,
    });
  }

  if (isWeakDM && uniqueCaiCount >= 2 && biJieCount === 0) {
    pushHit({
      id: 'person-wealth-weak',
      title: '过手财神 / 富屋贫人象',
      category: 'person',
      tone: 'caution',
      trigger: `日主偏弱（同党 ${chart.fiveElements.samePartyScore}%），财星显见 ${uniqueCaiCount} 柱且缺比劫帮身`,
      verse: '满盘皆财身子薄，经手百万口袋空。',
      interpretation: '机会看得见、流水也过得大，但身弱难留财、上杠杆易累垮，最宜稳攒底钱少硬扛。',
      docTitle: '《盲派口诀技法 · 卷 025 按人分类直断》',
      docHref: DOC_CH25,
    });
  }

  if (yinCount >= 3 && !hasCai) {
    pushHit({
      id: 'person-yin-heavy',
      title: '重印依赖象（印旺无财）',
      category: 'person',
      tone: 'neutral',
      trigger: `原局显见印星 ${yinCount} 处且缺明财疏印`,
      verse: '重重印绶堆满身，道理一堆懒流汗。',
      interpretation: '重面子、爱找稳妥靠山、想得美但启动慢；多拿现实结果倒逼自己动手才长本事。',
      docTitle: '《盲派口诀技法 · 卷 025 按人分类直断》',
      docHref: DOC_CH25,
    });
  }

  if (hasStemGod(pillars, ['jieCai', 'pianCai']).length >= 2) {
    pushHit({
      id: 'person-jiecai-piancai',
      title: '人场圆滑型（劫财/偏财高透）',
      category: 'person',
      tone: 'neutral',
      trigger: `天干透出 ${hasStemGod(pillars, ['jieCai', 'pianCai']).length} 处劫财或偏财`,
      verse: '劫财高透笑脸迎，嘴甜心算账本精。',
      interpretation: '很会攒局看脸色，机会抓得快；谈合作时先把账目和权责写清楚再喊兄弟。',
      docTitle: '《盲派口诀技法 · 卷 025 按人分类直断》',
      docHref: DOC_CH25,
    });
  }

  if (uniqueCaiCount === 1 && !hasShangGuan && !hasShiShen && biJieCount <= 1) {
    pushHit({
      id: 'person-unique-wealth',
      title: '独财清纯能聚财',
      category: 'work',
      tone: 'auspicious',
      trigger: '原局显见独一位财星，且少比劫直夺',
      verse: '独财清纯能聚宝，群财叠见反难收。',
      interpretation: '财星不杂乱、聚焦主业就能稳稳积累；忌贪多同时铺一堆摊子。',
      docTitle: '《盲派口诀技法 · 卷 022 富贵层次与财官做功》',
      docHref: DOC_CH22,
    });
  }

  // --- 15. 年月日时四柱与换维法则（卷 020 / 021 / 026） ---
  const hourOfficerOrSha =
    hasStemGod([hP], ['zhengGuan', 'qiSha']).length > 0 || hasMainBranchGod([hP], ['zhengGuan', 'qiSha']).length > 0;
  if (hourOfficerOrSha && hasStemGod([yP, mP], ['zhengGuan', 'qiSha']).length === 0) {
    pushHit({
      id: 'pillar-hour-single-officer',
      title: '时上一位官/杀清纯',
      category: 'pillar',
      tone: 'auspicious',
      trigger: `时柱（${hP.ganZhi}）独显官杀，年月天干无混杂`,
      verse: '时上一位官或杀，晚发实权稳如礁。',
      interpretation: '属于后劲发力型，早年蓄势磨性，中后期反易握住实在话语权或专业口碑。',
      docTitle: '《盲派口诀技法 · 卷 026 四柱宫位铁口百诀》',
      docHref: DOC_CH26,
    });
  }

  const hasSpouseStar = female
    ? hasAnyGod(pillars, ['zhengGuan', 'qiSha'])
    : hasAnyGod(pillars, ['zhengCai', 'pianCai']);
  if (!hasSpouseStar) {
    pushHit({
      id: 'pillar-no-spouse-star',
      title: female ? '原局无显官，转看夫宫' : '原局无显财，转看妻宫',
      category: 'marriage',
      tone: 'neutral',
      trigger: female ? '四柱干支藏干均无官杀' : '四柱干支藏干均无正偏财',
      verse: '原局无财宫为主，女命无官亦同论。',
      interpretation: '无星不是没缘分，而是换维改以日支夫妻宫为核心看相处质量，缘分往往更慢热。',
      docTitle: '《盲派口诀技法 · 卷 023 星宫婚恋与六亲》',
      docHref: DOC_CH23,
    });
  }

  if (hasSha && hasYin && (hasMainBranchGod([dP, hP], ['zhengYin', 'pianYin', 'qiSha']).length > 0 || hasStemGod([hP], ['zhengYin', 'pianYin', 'qiSha']).length > 0)) {
    pushHit({
      id: 'work-shayin-hutong',
      title: '杀印互通入主位',
      category: 'work',
      tone: 'auspicious',
      trigger: '原局七杀与印星并显，且气机落入日时主位',
      verse: '杀印互通入日时，文武兼修路宽遥。',
      interpretation: '压力能转化成资历与统筹本事，利于考证深造、管理治理或扛硬活出头。',
      docTitle: '《盲派口诀技法 · 卷 022 富贵层次与财官做功》',
      docHref: DOC_CH22,
    });
  }

  if (yangRenPillars.length > 0 && qiShaExposed.length > 0 && hasYin) {
    pushHit({
      id: 'work-blade-kill-yin',
      title: '刃杀兼印（盲派与子平辨析）',
      category: 'work',
      tone: 'neutral',
      trigger: '原局同时出现羊刃、透出七杀与印星',
      verse: '盲师忌印居中隔，子平调候看全局。',
      interpretation: '部分盲师忌印泄杀再助刃刚，子平则看身强身弱权衡；总要防情绪刚硬、先分清压力源头。',
      docTitle: '《盲派口诀技法 · 卷 021 禄刃四宫与墓库穿破》',
      docHref: DOC_CH21,
    });
  }

  const branchSet = new Set(pillars.map((p) => p.branchKey));
  if (branchSet.has('ziEarthly') && branchSet.has('chouEarthly')) {
    const scores = chart.fiveElements.scores;
    const isWaterStrong = scores.water >= scores.earth + 8;
    pushHit({
      id: 'work-zichou-shift',
      title: isWaterStrong ? '子丑偏「会水」势' : '子丑偏「合土」势',
      category: 'work',
      tone: 'neutral',
      trigger: `原局见子与丑（水 ${scores.water} 分 / 土 ${scores.earth} 分）`,
      verse: '子丑休僵叫合土，先看水势厚与薄。',
      interpretation: isWaterStrong
        ? '局中水势偏厚，子丑莫死背合土，应顺水势作会水寒湿参考。'
        : '土气得帮扶，子丑可优先按合土参详，仍须结合月令寒暖定真假。',
      docTitle: '《盲派口诀技法 · 卷 020 盲师换维心法》',
      docHref: DOC_CH20,
    });
  }
  if (branchSet.has('wuEarthly') && branchSet.has('weiEarthly')) {
    const scores = chart.fiveElements.scores;
    const isFireStrong = scores.fire >= scores.earth + 8;
    pushHit({
      id: 'work-wuwei-shift',
      title: isFireStrong ? '午未偏「会火」势' : '午未偏「合土」势',
      category: 'work',
      tone: 'neutral',
      trigger: `原局见午与未（火 ${scores.fire} 分 / 土 ${scores.earth} 分）`,
      verse: '午未亦同斯理看，火旺成炎土旺胶。',
      interpretation: isFireStrong
        ? '局中火势偏炎，午未易随火化燥，注意调候润局。'
        : '土重火缓，午未多作合土参看，兼顾燥湿平衡。',
      docTitle: '《盲派口诀技法 · 卷 020 盲师换维心法》',
      docHref: DOC_CH20,
    });
  }

  const yiMaPillars = pillars.filter((p) => p.shenSha.some((s) => s.key === 'yiMa' || s.name.includes('驿马')));
  if (yiMaPillars.length > 0 && clashes.some((c) => c.pillars.some((pk) => yiMaPillars.some((yp) => yp.key === pk)))) {
    pushHit({
      id: 'pillar-yima-clash',
      title: '驿马逢冲动迁象',
      category: 'pillar',
      tone: 'neutral',
      trigger: `${yiMaPillars.map((p) => PILLAR_LABEL[p.key]).join('、')}临驿马且原局见冲`,
      verse: '驿马逢冲跑得急，车马路口慢三分。',
      interpretation: '主出差、搬迁、外地或跨城发展机会多；出行常备留足余量、切忌疲劳赶路。',
      docTitle: '《盲派口诀技法 · 卷 027 疾病隐患与伤痛顺口诀》',
      docHref: DOC_CH27,
    });
  }

  // --- 16. 按疾病寒燥隐患直断提示（卷 027 · 民俗参考，绝非诊断） ---
  const sc = chart.fiveElements.scores;
  if (sc.fire + sc.earth >= 58 && sc.water <= 12) {
    pushHit({
      id: 'health-dry-hot',
      title: '火炎土燥缺水润',
      category: 'health',
      tone: 'caution',
      trigger: `加权火 ${sc.fire} + 土 ${sc.earth} 偏旺，水仅 ${sc.water} 分`,
      verse: '火炎土燥熬干血，口干舌燥失眠忙。',
      interpretation: '传统象法提示易上火、熬夜焦躁或干眼咽痛，平时少辣多喝水、定期体检（非医学诊断）。',
      docTitle: '《盲派口诀技法 · 卷 027 疾病隐患顺口诀》',
      docHref: DOC_CH27,
    });
  }
  if (sc.metal + sc.water >= 58 && sc.fire <= 12) {
    pushHit({
      id: 'health-cold-wet',
      title: '金寒水冷缺火温',
      category: 'health',
      tone: 'caution',
      trigger: `加权金 ${sc.metal} + 水 ${sc.water} 偏旺，火仅 ${sc.fire} 分`,
      verse: '金寒水冷无火照，手脚冰凉气血薄。',
      interpretation: '传统象法提示畏寒、循环偏慢或易犯鼻炎咳喘，注意保暖防寒与规律运动（非医学诊断）。',
      docTitle: '《盲派口诀技法 · 卷 027 疾病隐患顺口诀》',
      docHref: DOC_CH27,
    });
  }
  if (sc.metal >= 36 && sc.wood <= 14) {
    pushHit({
      id: 'health-metal-wood',
      title: '金多伐木（肝胆筋骨提示）',
      category: 'health',
      tone: 'caution',
      trigger: `加权金 ${sc.metal} 分偏旺，木仅 ${sc.wood} 分偏弱`,
      verse: '金多伐木肝胆伤，筋骨紧绷易抽痛。',
      interpretation: '传统象法提醒留意肩颈腰背劳损、用眼疲劳与少熬夜喝酒（非医学诊断）。',
      docTitle: '《盲派口诀技法 · 卷 027 疾病隐患顺口诀》',
      docHref: DOC_CH27,
    });
  }
  if (sc.wood >= 36 && sc.earth <= 14) {
    pushHit({
      id: 'health-wood-earth',
      title: '木旺克土（脾胃提示）',
      category: 'health',
      tone: 'caution',
      trigger: `加权木 ${sc.wood} 分偏旺，土仅 ${sc.earth} 分偏弱`,
      verse: '木旺克土胃先哭，胀气反酸吃不香。',
      interpretation: '传统象法提醒三餐按点、少生冷暴饮暴食，压力大时先护好肠胃（非医学诊断）。',
      docTitle: '《盲派口诀技法 · 卷 027 疾病隐患顺口诀》',
      docHref: DOC_CH27,
    });
  }
  if (sc.water >= 40 && sc.earth <= 16) {
    pushHit({
      id: 'health-water-earth',
      title: '水多土荡（湿滞提示）',
      category: 'health',
      tone: 'caution',
      trigger: `加权水 ${sc.water} 分偏旺，土仅 ${sc.earth} 分偏弱`,
      verse: '水多土荡腹泻频，四肢沉重湿气困。',
      interpretation: '传统象法提醒少贪冰饮生冷、多出汗活动，身体不适及时就医（非医学诊断）。',
      docTitle: '《盲派口诀技法 · 卷 027 疾病隐患顺口诀》',
      docHref: DOC_CH27,
    });
  }
  if (clashes.some((c) => (c.targets.includes('辰') && c.targets.includes('戌')) || (c.targets.includes('丑') && c.targets.includes('未')))) {
    pushHit({
      id: 'health-tomb-clash',
      title: '辰戌 / 丑未冲（脾胃代谢提示）',
      category: 'health',
      tone: 'caution',
      trigger: '原局见四土库对冲',
      verse: '辰戌乱冲胃翻江，丑戌未刑四肢僵。',
      interpretation: '传统象法提醒关注肠胃消化、饮食规律与关节养护，真有不适请遵医嘱排查。',
      docTitle: '《盲派口诀技法 · 卷 027 疾病隐患顺口诀》',
      docHref: DOC_CH27,
    });
  }

  // --- 17. 盲派独门精断补充（干禄半禄 / 六合暗伤 / 合解穿 / 七破 / 三类冲 / 婚恋排行） ---
  // (a) 半个禄（丁未、己丑、癸丑）& 无财以禄当财
  if (
    (dP.stemKey === 'dingHeavenly' && branchSet.has('weiEarthly')) ||
    (dP.stemKey === 'jiHeavenly' && branchSet.has('chouEarthly')) ||
    (dP.stemKey === 'guiHeavenly' && branchSet.has('chouEarthly'))
  ) {
    pushHit({
      id: 'lu-half',
      title: '日主带「半个禄」',
      category: 'pillar',
      tone: 'auspicious',
      trigger: `日干${dP.heavenlyStem}见地支${dP.stemKey === 'dingHeavenly' ? '未' : '丑'}`,
      verse: '丁未己丑与癸丑，半个禄神也有根。',
      interpretation: '传统盲派以丁见未、己见丑、癸见丑为半禄，较全盘无禄稳实得多，自带退路与帮衬。',
      docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》',
      docHref: DOC_CH21,
    });
  }
  if (!hasAnyGod(pillars, ['zhengCai', 'pianCai']) && luPillars.length > 0) {
    const luYear = luPillars.some((p) => p.key === 'year');
    pushHit({
      id: 'lu-as-wealth',
      title: '无财以禄当财',
      category: 'work',
      tone: 'neutral',
      trigger: `四柱藏透均无明财，以${luPillars.map((p) => `${PILLAR_LABEL[p.key]}(${p.earthlyBranch})`).join('、')}禄神作财看`,
      verse: '八字不见财星现，直把禄神当财看。',
      interpretation: luYear
        ? '禄落年柱，偏重异地或远方资源求财；凭自身手艺与位置变现。'
        : '以自身时间、技能和工位立身生财，护禄不冲穿即能稳赚。',
      docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》',
      docHref: DOC_CH21,
    });
  }

  // (b) 六合三对「暗伤」（寅亥灭丙、辰酉铲乙、巳申两败俱伤）
  if (branchSet.has('yinEarthly') && branchSet.has('haiEarthly')) {
    pushHit({
      id: 'combine-injury-yinhai',
      title: '寅亥合（暗伤丙火）',
      category: 'interaction',
      tone: 'neutral',
      trigger: '原局同见寅与亥',
      verse: '寅亥破合好带坏，亥中壬水灭寅丙。',
      interpretation: '表面相合实则暗熄寅中丙火；若丙火作关键用神或食伤子星，留意后劲损耗。',
      docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》',
      docHref: DOC_CH21,
    });
  }
  if (branchSet.has('chenEarthly') && branchSet.has('youEarthly')) {
    pushHit({
      id: 'combine-injury-chenyou',
      title: '辰酉合（铲断乙木）',
      category: 'interaction',
      tone: 'neutral',
      trigger: '原局同见辰与酉',
      verse: '辰酉暗合藏金刃，铲断辰中乙木根。',
      interpretation: '辰中乙木受酉金暗伤；木作印星、财星或肝胆象时尤需留心。',
      docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》',
      docHref: DOC_CH21,
    });
  }
  if (branchSet.has('siEarthly') && branchSet.has('shenEarthly')) {
    pushHit({
      id: 'combine-injury-sishen',
      title: '巳申合（两败俱伤）',
      category: 'interaction',
      tone: 'neutral',
      trigger: '原局同见巳与申',
      verse: '巳申刑合吵不休，火克申金水灭丙。',
      interpretation: '看似合拢实则互耗，哪一方更旺哪一方胜；若紧邻申亥穿则能绊申解穿。',
      docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》',
      docHref: DOC_CH21,
    });
  }

  // (c) 六合解穿提醒
  const resolveNotes: string[] = [];
  if (branchSet.has('shenEarthly') && branchSet.has('haiEarthly') && (branchSet.has('siEarthly') || branchSet.has('ziEarthly'))) {
    resolveNotes.push(`申亥穿见${branchSet.has('siEarthly') ? '巳申' : '申子'}合解`);
  }
  if (branchSet.has('yinEarthly') && branchSet.has('siEarthly') && (branchSet.has('chouEarthly') || branchSet.has('haiEarthly'))) {
    resolveNotes.push(`寅巳穿见${branchSet.has('chouEarthly') ? '丑巳' : '寅亥'}合解`);
  }
  if (branchSet.has('youEarthly') && branchSet.has('xuEarthly') && (branchSet.has('chenEarthly') || branchSet.has('maoEarthly'))) {
    resolveNotes.push(`酉戌穿见${branchSet.has('chenEarthly') ? '辰酉' : '卯戌'}合解`);
  }
  if (resolveNotes.length > 0) {
    pushHit({
      id: 'combine-resolves-pierce',
      title: '原局见「六合解穿」',
      category: 'interaction',
      tone: 'auspicious',
      trigger: resolveNotes.join('；'),
      verse: '相邻六合能解穿，祸减三分不换象。',
      interpretation: '穿虽狠烈但有合绊缓冲，杀伤力与男女换相倾向均明显下降（须核是否紧贴）。',
      docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》',
      docHref: DOC_CH21,
    });
  }

  // (d) 盲派七破（突出卯午破、戌巳破等）
  const sevenBreaks: Array<[EarthlyBranchKey, EarthlyBranchKey, string, string]> = [
    ['maoEarthly', 'wuEarthly', '卯午破', '卯不生午反破午，防损午火用神或财气'],
    ['xuEarthly', 'siEarthly', '戌巳破', '暗损巳禄或巳宫，须防突发耗散与波折'],
    ['wuEarthly', 'youEarthly', '午酉破', '破酉金子星或官星，亦须防细节摩擦'],
    ['weiEarthly', 'shenEarthly', '未申破', '出行与沟通宜留余地，慎防小损耗'],
  ];
  for (const [b1, b2, label, desc] of sevenBreaks) {
    if (branchSet.has(b1) && branchSet.has(b2)) {
      pushHit({
        id: `break-${label}`,
        title: `原局见${label}`,
        category: 'interaction',
        tone: 'neutral',
        trigger: `四柱地支同见${label.slice(0, 2)}`,
        verse: '七破暗耗不如冲，细节漏处最费功。',
        interpretation: desc,
        docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》',
        docHref: DOC_CH21,
      });
    }
  }

  // (e) 三类六冲分类 & 六冲主病
  if (clashes.length > 0) {
    const clashText = clashes.map((c) => c.targets.join('')).join('、');
    const isRes = clashes.some((c) => (c.targets.includes('子') && c.targets.includes('午')) || (c.targets.includes('卯') && c.targets.includes('酉')));
    const isJob = clashes.some((c) => (c.targets.includes('辰') && c.targets.includes('戌')) || (c.targets.includes('丑') && c.targets.includes('未')));
    const isBoth = clashes.some((c) => (c.targets.includes('寅') && c.targets.includes('申')) || (c.targets.includes('巳') && c.targets.includes('亥')));
    const clashType = isBoth ? '职业 + 居地双冲' : isJob && isRes ? '地域与职业俱冲' : isJob ? '职业冲（换岗开库）' : '地域冲（搬迁流动）';
    pushHit({
      id: 'clash-category',
      title: `六冲定性：${clashType}`,
      category: 'pillar',
      tone: 'neutral',
      trigger: `原局见 ${clashText}`,
      verse: '子午卯酉地域冲，辰戌丑未工作动，寅申巳亥两头换。',
      interpretation: '不同地支冲动的领域不同：子午卯酉多变环境居所，辰戌丑未多变行业岗位，寅申巳亥常居业同变。',
      docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》',
      docHref: DOC_CH21,
    });
  }

  // (f) 戌/卯田土方向铁律
  const xuIdx = pillars.findIndex((p) => p.branchKey === 'xuEarthly');
  const maoIdx = pillars.findIndex((p) => p.branchKey === 'maoEarthly');
  if (xuIdx !== -1 && maoIdx !== -1) {
    const xuFirst = xuIdx < maoIdx;
    pushHit({
      id: 'xumao-direction',
      title: xuFirst ? '戌在前、卯在后（离祖走他乡）' : '卯在前、戌在后（广置田园）',
      category: 'pillar',
      tone: xuFirst ? 'neutral' : 'auspicious',
      trigger: `${PILLAR_LABEL[pillars[xuIdx].key]}见戌、${PILLAR_LABEL[pillars[maoIdx].key]}见卯`,
      verse: xuFirst ? '戌在前来卯在后，田土破败走他乡。' : '卯在前来戌在后，广置田园宽敞屋。',
      interpretation: xuFirst ? '传统指早年难守原地产、多外出闯荡立业。' : '传统利不动产积累与安居置业。',
      docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》',
      docHref: DOC_CH21,
    });
  }

  // (g) 水中捞月（六自合日柱）
  const SELF_COMBINE_SPOUSE = new Set(['戊子', '壬午', '己亥', '丁亥', '辛巳', '癸巳']);
  if (SELF_COMBINE_SPOUSE.has(dP.ganZhi)) {
    const hasPianMix = female
      ? hasAnyGod(pillars, ['qiSha']) && hasAnyGod(pillars, ['zhengGuan'])
      : hasAnyGod(pillars, ['pianCai']) && hasAnyGod(pillars, ['zhengCai']);
    pushHit({
      id: 'marriage-self-combine',
      title: hasPianMix ? '水中捞月象（自合兼偏星）' : '日坐正星自合',
      category: 'marriage',
      tone: hasPianMix ? 'caution' : 'neutral',
      trigger: `日柱${dP.ganZhi}属六组日坐正星自合之一${hasPianMix ? '，且偏正星并现' : ''}`,
      verse: '日坐正星暗自合，偏星透扰水中月。',
      interpretation: hasPianMix
        ? '对感情理想度高、挑剔或易遇拉锯，不宜仓促凑合，须等星宫明朗。'
        : '日干支自合紧密，重内在契合；只要无偏星冲穿扰局，感情专一稳固。',
      docTitle: '《盲派口诀技法 · 卷 023 婚姻与合婚》',
      docHref: DOC_CH23,
    });
  }

  // (h) 天干五合夫妻相处（日干合邻干）
  const STEM_PAIR_DESC: Record<string, string> = {
    '甲己': '甲己合：传统主夫多迁就妻。',
    '己甲': '甲己合：传统主夫多迁就妻。',
    '乙庚': '乙庚合：传统主妻多迁就夫。',
    '庚乙': '乙庚合：传统主妻多迁就夫。',
    '丙辛': '丙辛合：双方性刚，易针锋相对互不服软。',
    '辛丙': '丙辛合：双方性刚，易针锋相对互不服软。',
    '戊癸': '戊癸合：传统主伴侣年龄差易偏大。',
    '癸戊': '戊癸合：传统主伴侣年龄差易偏大。',
  };
  const adjStems = [mP.heavenlyStem, hP.heavenlyStem];
  for (const st of adjStems) {
    const desc = STEM_PAIR_DESC[`${dP.heavenlyStem}${st}`];
    if (desc) {
      pushHit({
        id: `day-stem-combine-${dP.heavenlyStem}${st}`,
        title: `日干${dP.heavenlyStem}${st}相合`,
        category: 'marriage',
        tone: 'neutral',
        trigger: `日干${dP.heavenlyStem}与紧邻天干${st}构成五合`,
        verse: '甲己夫让乙庚妻，丙辛顶牛戊癸差岁。',
        interpretation: desc,
        docTitle: '《盲派口诀技法 · 卷 023 婚姻与合婚》',
        docHref: DOC_CH23,
      });
      break;
    }
  }

  // (i) 日支推排行「长生顺逆四诀」
  const ORDINAL_MAP: Record<string, string> = {
    '丙寅': '阳干阳生（丙寅）→ 传统多为老大',
    '戊寅': '阳干阳生（戊寅）→ 传统多为老大',
    '壬申': '阳干阳生（壬申）→ 传统多为老大',
    '丙申': '阳干冲生（丙申）→ 多为老大或折损兄缘',
    '戊申': '阳干冲生（戊申）→ 多为老大或折损兄缘',
    '壬寅': '阳干冲生（壬寅）→ 多为老大或折损兄缘',
    '庚辰': '阳干阴生逆数（庚辰）→ 传统多为老大',
    '丁酉': '阴干阴生（丁酉）→ 无刑冲多为老大',
    '己酉': '阴干阴生（己酉）→ 无刑冲多为老大',
    '癸卯': '阴干阴生（癸卯）→ 无刑冲多为老大',
    '乙未': '阴干阳生顺数（乙未）→ 传统多为老大',
    '辛丑': '阴干阳生顺数（辛丑）→ 传统多为老大',
  };
  if (ORDINAL_MAP[dP.ganZhi]) {
    pushHit({
      id: 'sibling-ordinal-verse',
      title: '日柱排行诀（长生顺逆）',
      category: 'tenGod',
      tone: 'neutral',
      trigger: `日柱为 ${dP.ganZhi}`,
      verse: '阳干阳生必为大，阳干阴生须逆数；阴干阴生大定准，阴干阳生顺数出。',
      interpretation: `${ORDINAL_MAP[dP.ganZhi]}（仅作旧时多子家庭民俗参考）。`,
      docTitle: '《盲派口诀技法 · 卷 023 婚姻与父母兄弟》',
      docHref: DOC_CH23,
    });
  }

  // (j) 金见水沉 & 天罗地网（合规提示）
  if (dP.stemElement === '金' && luPillars.length > 0 && sc.water >= 38) {
    pushHit({
      id: 'risk-metal-water-sink',
      title: '金见水沉（合规与情绪警醒）',
      category: 'health',
      tone: 'caution',
      trigger: `金日主有禄刃且水势偏旺（水 ${sc.water} 分）`,
      verse: '金见水沉须守矩，水旺年月慎风波。',
      interpretation: '传统提示水旺之年易心绪低沉、遇官非或程序疏漏，大事白纸黑字守规矩。',
      docTitle: '《盲派口诀技法 · 卷 022 贫命与牢狱四门》',
      docHref: DOC_CH22,
    });
  }
  if ((branchSet.has('xuEarthly') && branchSet.has('haiEarthly')) || (branchSet.has('chenEarthly') && branchSet.has('siEarthly'))) {
    pushHit({
      id: 'risk-tianluo-diwang',
      title: '天罗地网入局（戌亥 / 辰巳）',
      category: 'health',
      tone: 'neutral',
      trigger: branchSet.has('xuEarthly') && branchSet.has('haiEarthly') ? '地支同见戌与亥（天罗）' : '地支同见辰与巳（地网）',
      verse: '天罗地网喜透清，最忌刑冲叠败运。',
      interpretation: '传统象法主易遇规则束缚、合同扯皮或思想困顿；行事守底线、少钻空子即可化解。',
      docTitle: '《盲派口诀技法 · 卷 022 贫命与牢狱四门》',
      docHref: DOC_CH22,
    });
  }

  // 校验一下是否缺显性财官印等提示（不喧宾夺主）
  void hasAnyGod;

  return {
    guestHostNote,
    bodyUseNote,
    dayPillarRelation,
    hits,
  };
}
