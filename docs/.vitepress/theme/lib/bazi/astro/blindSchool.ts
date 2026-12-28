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
const DOC_CH24 = `${DOC_BASE}/024学业迁动、康健防患与风险自查诀`;
const DOC_CH25 = `${DOC_BASE}/025按人分类直断：十二类人画像与一眼识人诀`;
const DOC_CH26 = `${DOC_BASE}/026按年月日时直断：四柱宫位铁口百诀`;
const DOC_CH27 = `${DOC_BASE}/027按疾病隐患直断：五脏寒燥与伤痛顺口诀`;
const DOC_CH28 = `${DOC_BASE}/028六十纳音现代取象、一掌经与十二字秘诀`;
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

  // --- 18. 全量分类口诀引擎（四柱十神40诀 / 六穿逐对 / 六冲主病 / 三刑 / 盖头截脚 / 三逢 / 父母 / 枭夺五灾 / 牙疤 / 童子 / 追魂 / 学科 / 财库） ---
  // (1) 年/月/日/时 × 十神 40 诀（任何命盘必然精准命中 4 条核心宫位口诀）
  const YEAR_STEM_VERSE: Partial<Record<TenGodKey, [string, string]>> = {
    biJian: ['年透比肩家门闹，手足同辈分资源。', '早年环境多同辈竞争，独立意识养成早。'],
    jieCai: ['年透劫财祖财散，离家自闯方见宽。', '早年难靠现成家底，自己挣的最踏实。'],
    shiShen: ['年透食神童福厚，嘴馋爱乐少吃苦。', '幼年衣食较安逸，性情温和有口福。'],
    shangGuan: ['年透伤官性倔强，童年叛逆难管束。', '小时候聪明有主见，不爱死听长辈指挥。'],
    pianCai: ['年透偏财爸爱闯，早年钱财起落响。', '原生家庭多流动或父亲外向能干。'],
    zhengCai: ['年透正财家风俭，算计踏实不铺张。', '从小家教务实重勤俭，金钱观成型早。'],
    qiSha: ['年透七杀童年紧，环境多变靠早熟。', '早年管教严或经历起伏，扛事能力练得早。'],
    zhengGuan: ['年透正官家有规，早年严管少撒野。', '长辈重体面守规矩，早年循规蹈矩。'],
    pianYin: ['年透偏印性早孤，心里藏事早懂人。', '幼年偏敏感爱独处，领悟力早熟。'],
    zhengYin: ['年透正印书香气，长辈疼爱护得深。', '幼年多得长辈照拂，重礼节与读书环境。'],
  };
  const MONTH_MAIN_VERSE: Partial<Record<TenGodKey, [string, string]>> = {
    biJian: ['月令比肩分强弱，身强竞争身弱帮。', '青年阶段手足与同僚影响权重极高。'],
    jieCai: ['月令劫财敢拼抢，财无官护防分账。', '二十多岁冲劲足，合伙合作须先立规矩。'],
    shiShen: ['月令食神不急躁，口碑手艺慢慢熬。', '青年期适合磨专业、攒作品，忌急功近利。'],
    shangGuan: ['月令伤官最难管，青年频频跳槽换。', '才华尖锐不喜受束，有财印方能落成大器。'],
    pianCai: ['月令偏财人脉热，二十多岁敢折腾。', '早期就接触商业市场与流动机会。'],
    zhengCai: ['月令正财早挣钱，勤俭稳步存底钱。', '青年踏实务工经商，看重稳定进账。'],
    qiSha: ['月令七杀无制化，三十之前苦打拼。', '青年期外部压力大，扛过去才见大格局。'],
    zhengGuan: ['月令正官看清纯，青年容易进大院。', '三十前后平台底子稳，利规范组织晋升。'],
    pianYin: ['月令偏印走偏门，冷门手艺吃得开。', '不走寻常路，专研技术或特色赛道更出挑。'],
    zhengYin: ['月令正印爱稳妥，靠学历靠老平台。', '青年期重口碑资质与师门平台托举。'],
  };
  const DAY_MAIN_VERSE: Partial<Record<TenGodKey, [string, string]>> = {
    biJian: ['日坐比肩抢主导，伴侣像个铁哥们。', '平等自立，吵架各不相让最需多沟通。'],
    jieCai: ['日坐劫财心性急，财星无护夫妻争。', '自尊心强且用钱偏随性，财务宜提前约定。'],
    shiShen: ['日坐食神爱享福，肚子圆润脾气舒。', '重生活滋味与情绪价值，伴侣性格相对温和。'],
    shangGuan: ['日坐伤官嘴厉害，对谁都好偏嘴毒。', '眼光挑剔，亲密关系最忌刀子嘴伤情。'],
    pianCai: ['日坐偏财心活泛，钱爱流动花得宽。', '务实之外带点浪漫与商业嗅觉。'],
    zhengCai: ['日坐正财娶务实，兜里有钱心才安。', '看重稳定持家，无冲穿多主感情踏实。'],
    qiSha: ['日坐七杀像抱虎，睡眠浅来神经紧。', '伴侣偏强势或内心自律承压，需留透气空间。'],
    zhengGuan: ['日坐正官重体面，伴侣守规管得严。', '择偶重责任与人品，相处端正有礼。'],
    pianYin: ['日坐偏印话不多，一半清醒一半冷。', '内心独处需求高，不喜伴侣过度聒噪。'],
    zhengYin: ['日坐正印爱躺平，最喜有人哄着行。', '夫妻宫多包容照应，但也须防过度依赖。'],
  };
  const HOUR_STEM_VERSE: Partial<Record<TenGodKey, [string, string]>> = {
    biJian: ['时透比肩晚不闲，防为同辈借钱烦。', '收尾期独立性强，财务仍须守紧底线。'],
    jieCai: ['时透劫财财难守，老了防破防借钱。', '晚景宜配置稳健资产，忌晚年冲动担保。'],
    shiShen: ['时透食神口福好，子孙绕膝心态松。', '后程舒缓安逸，重生活品质与长线口碑。'],
    shangGuan: ['时透伤官晚不服，嘴硬操心闲不住。', '年纪大了仍爱表达折腾，给子女留空间更和睦。'],
    pianCai: ['时透偏财爱折腾，五十还在看风口。', '中晚年财路仍活泛，注意见好就收。'],
    zhengCai: ['时透正财会攒底，老来手头有余粮。', '前半程铺垫不白忙，晚年现金流稳妥。'],
    qiSha: ['时透七杀晚掌权，亦防劳心担硬活。', '后劲足能压场，注意作息别硬扛。'],
    zhengGuan: ['时透正官晚稳重，声望体面压得住。', '中晚年重名声与规则，做事稳当。'],
    pianYin: ['时透偏印爱清静，好读冷书独处多。', '晚境精神世界丰富，喜研究深学问。'],
    zhengYin: ['时透正印有福荫，晚年清闲少奔波。', '收尾稳妥，多得人照应与清誉。'],
  };
  const addPillarGod = (id: string, title: string, key: TenGodKey | undefined, dict: Partial<Record<TenGodKey, [string, string]>>, trigger: string, cat: BlindRuleCategory) => {
    const entry = key ? dict[key] : undefined;
    if (!entry) return;
    pushHit({ id, title, category: cat, tone: 'neutral', trigger, verse: entry[0], interpretation: entry[1], docTitle: '《盲派口诀技法 · 卷 026 四柱宫位百诀》', docHref: DOC_CH26 });
  };
  addPillarGod(`y-god-${yP.tenGodKey}`, `年透${yP.tenGod}（1–16岁）`, yP.tenGodKey, YEAR_STEM_VERSE, `年干 ${yP.heavenlyStem}（${yP.tenGod}）`, 'pillar');
  addPillarGod(`m-god-${mP.hiddenStems[0]?.tenGodKey}`, `月令${mP.hiddenStems[0]?.tenGod}（17–32岁）`, mP.hiddenStems[0]?.tenGodKey, MONTH_MAIN_VERSE, `月支 ${mP.earthlyBranch} 本气（${mP.hiddenStems[0]?.tenGod}）`, 'pillar');
  addPillarGod(`d-god-${dayMainGod}`, `日坐${dP.hiddenStems[0]?.tenGod}（夫妻宫/33–48岁）`, dayMainGod, DAY_MAIN_VERSE, `日支 ${dP.earthlyBranch} 本气（${dP.hiddenStems[0]?.tenGod}）`, 'marriage');
  addPillarGod(`h-god-${hP.tenGodKey}`, `时透${hP.tenGod}（49–64岁）`, hP.tenGodKey, HOUR_STEM_VERSE, `时干 ${hP.heavenlyStem}（${hP.tenGod}）`, 'pillar');

  // (2) 六穿逐对精断（6 对）
  const PIERCE_PAIRS: Array<[EarthlyBranchKey, EarthlyBranchKey, string, string, string]> = [
    ['ziEarthly', 'weiEarthly', '子未穿', '子未相穿土浊水，暗伤印母或脾胃。', '传统重未穿子印/伤官；若水泛为病则反成去病。'],
    ['chouEarthly', 'wuEarthly', '丑午穿', '丑午暗耗火煎熬，小心背刺与肚腹。', '传统主隐性劳累或暗中角力；火过炎时丑土亦能止燥。'],
    ['yinEarthly', 'siEarthly', '寅巳穿', '寅巳无恩刑又穿，忙中出错惹文书。', '易引动寅巳申三刑；涉及子星须防男女换相（合可解）。'],
    ['maoEarthly', 'chenEarthly', '卯辰穿', '卯辰暗伤水库根，边界模糊易内耗。', '防暗中侵耗或腰脚不适；水土泛滥时卯木疏土亦有功。'],
    ['shenEarthly', 'haiEarthly', '申亥穿', '申亥穿金泄水急，防破财官与伤母缘。', '付出与回报易失衡；若局有巳申/申子合则减轻。'],
    ['youEarthly', 'xuEarthly', '酉戌穿', '酉戌燥火脆金刀，言辞锋利防是非。', '戌火库穿酉官禄；若有辰酉合护酉或卯戌绊戌则反转。'],
  ];
  for (const [b1, b2, label, verse, desc] of PIERCE_PAIRS) {
    if (branchSet.has(b1) && branchSet.has(b2)) {
      pushHit({ id: `pierce-${label}`, title: `穿宫细断：${label}`, category: 'interaction', tone: 'caution', trigger: `地支同见 ${label.slice(0, 2)}`, verse, interpretation: desc, docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》', docHref: DOC_CH21 });
    }
  }

  // (3) 六冲主病（6 对）
  const CLASH_ILLNESS: Array<[string, string, string, string, string]> = [
    ['子', '午', '子午冲（心肾血压提示）', '子午正冲水火激，血压眠浅尿浊防。', '传统象法留意心肾循环、冷热起伏与睡眠节律（非医学诊断）。'],
    ['卯', '酉', '卯酉冲（胆胃/门户提示）', '卯酉门户正对着，外伤划口胆胃酸。', '传统留意磕碰剐蹭、肠胃与妇产科保健（非医学诊断）。'],
    ['寅', '申', '寅申冲（肝胆筋骨提示）', '寅申相冲金砍木，筋骨四肢防磕碰。', '传统留意肝胆、咽干眩晕、肩腿劳损与出行慢行。'],
    ['巳', '亥', '巳亥冲（肝肾心脑提示）', '巳亥水火顶牛战，心肾失衡夜难眠。', '传统留意血糖代谢、胃炎与作息失调（非医学诊断）。'],
    ['辰', '戌', '辰戌冲（头胃皮泌提示）', '辰戌冲开头胃闹，失眠皮痒排尿查。', '传统留意肠胃、头项紧绷与皮肤过敏（非医学诊断）。'],
    ['丑', '未', '丑未冲（脾胃肺胀提示）', '丑未对冲脾肺滞，腹胀痰喘关节酸。', '传统留意消化规律与寒湿关节养护（非医学诊断）。'],
  ];
  for (const [b1, b2, title, verse, desc] of CLASH_ILLNESS) {
    if (clashes.some((c) => c.targets.includes(b1) && c.targets.includes(b2))) {
      pushHit({ id: `clash-ill-${b1}${b2}`, title, category: 'health', tone: 'caution', trigger: `原局构成 ${b1}${b2} 相冲`, verse, interpretation: desc, docTitle: '《盲派口诀技法 · 卷 027 疾病隐患顺口诀》', docHref: DOC_CH27 });
    }
  }

  // (4) 三刑逐组精断
  if (branchSet.has('yinEarthly') && branchSet.has('siEarthly') && branchSet.has('shenEarthly')) {
    pushHit({ id: 'punish-yinsishen', title: '寅巳申无恩三刑全', category: 'interaction', tone: 'caution', trigger: '地支寅、巳、申三字齐聚', verse: '寅巳申刑动迁多，骨肉劳神防剐蹭。', interpretation: '传统主奔波、合作扯皮与肢体交通警醒；遇事合规慢三分。', docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》', docHref: DOC_CH21 });
  }
  if (branchSet.has('chouEarthly') && branchSet.has('xuEarthly') && branchSet.has('weiEarthly')) {
    pushHit({ id: 'punish-chouxuwei', title: '丑戌未持势三刑全', category: 'interaction', tone: 'caution', trigger: '地支丑、戌、未三字齐聚', verse: '丑戌未刑固执磨，脾胃四肢暗里耗。', interpretation: '土气郁结易固执拉锯，有时反作土旺开库论，留意肠胃与关节。', docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》', docHref: DOC_CH21 });
  }
  if (branchSet.has('ziEarthly') && branchSet.has('maoEarthly')) {
    pushHit({ id: 'punish-zimao', title: '子卯无礼相刑', category: 'interaction', tone: 'caution', trigger: '地支同见子与卯', verse: '子卯无礼少分寸，顶撞长辈惹是非。', interpretation: '情绪上头易失礼节分寸，与长辈或亲密人相处留缓冲。', docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》', docHref: DOC_CH21 });
  }

  // (5) 盖头 / 截脚 / 干支顺生计数
  let gaitouCnt = 0;
  let jiejiaoCnt = 0;
  for (const p of pillars) {
    const rel = elementRelation(heavenlyStems[p.stemKey].fiveElement, earthlyBranches[p.branchKey].fiveElement);
    if (rel === 'ctrl') gaitouCnt++;
    else if (rel === 'ctrlBy') jiejiaoCnt++;
  }
  if (gaitouCnt >= 3) {
    pushHit({ id: 'gaitou-heavy', title: `盖头偏多（${gaitouCnt} 柱干克支）`, category: 'pillar', tone: 'caution', trigger: `四柱中有 ${gaitouCnt} 柱天干克地支`, verse: '三柱盖头上克下，防犯官非伤妻儿。', interpretation: '上下气机顶撞，外强内耗；遇事收锋芒、重程序留痕。', docTitle: '《盲派口诀技法 · 卷 020 断命三步与暗语总诀》', docHref: DOC_CH20 });
  }
  if (jiejiaoCnt >= 3) {
    pushHit({ id: 'jiejiao-heavy', title: `截脚偏多（${jiejiaoCnt} 柱支克干）`, category: 'pillar', tone: 'caution', trigger: `四柱中有 ${jiejiaoCnt} 柱地支克天干`, verse: '三柱截脚下克上，暗防小人拖后腿。', interpretation: '底层阻力较重，推进计划多做备用方案与书面约定。', docTitle: '《盲派口诀技法 · 卷 020 断命三步与暗语总诀》', docHref: DOC_CH20 });
  }

  // (6) 干支三逢（十天干 + 十二地支）
  const stemCounts: Record<string, number> = {};
  const branchCounts: Record<string, number> = {};
  for (const p of pillars) {
    stemCounts[p.heavenlyStem] = (stemCounts[p.heavenlyStem] || 0) + 1;
    branchCounts[p.earthlyBranch] = (branchCounts[p.earthlyBranch] || 0) + 1;
  }
  const TRIPLE_STEM: Record<string, string> = { 甲: '三甲显贵有骨气', 乙: '三乙心思隐事多', 丙: '三丙火旺防伤母', 丁: '三丁操心防手足', 戊: '三戊多离祖外闯', 己: '三己别亲分家早', 庚: '三庚置业有刚毅', 辛: '三辛寿长性清硬', 壬: '三壬求富须防散', 癸: '三癸防火兼肾寒' };
  const TRIPLE_BRANCH: Record<string, string> = { 子: '三子婚缘多反复', 丑: '三丑偏孤易重婚', 寅: '三寅独硬防孤劳', 卯: '三卯性冲防意外', 辰: '三辰好斗或好静', 巳: '三巳刑害多奔波', 午: '三午火炎防婚伤', 未: '三未孤闷房易空', 申: '三申奔波防伤足', 酉: '三酉冷傲独居倾向', 戌: '三戌讼争多是非', 亥: '三亥深藏多独处' };
  for (const [s, cnt] of Object.entries(stemCounts)) {
    if (cnt >= 3 && TRIPLE_STEM[s]) {
      pushHit({ id: `triple-stem-${s}`, title: `天干三逢「${s}」`, category: 'pillar', tone: 'neutral', trigger: `四柱天干出现 ${cnt} 个「${s}」`, verse: `${TRIPLE_STEM[s]}。`, interpretation: '单一五行气势过聚，重点盯它克谁冲谁、有没有泄口。', docTitle: '《盲派口诀技法 · 卷 020 断命三步与暗语总诀》', docHref: DOC_CH20 });
    }
  }
  for (const [b, cnt] of Object.entries(branchCounts)) {
    if (cnt >= 3 && TRIPLE_BRANCH[b]) {
      pushHit({ id: `triple-branch-${b}`, title: `地支三逢「${b}」`, category: 'pillar', tone: 'neutral', trigger: `四柱地支出现 ${cnt} 个「${b}」`, verse: `${TRIPLE_BRANCH[b]}。`, interpretation: '同支堆叠主某类课题反复加重，喜冲解或顺势引化。', docTitle: '《盲派口诀技法 · 卷 020 断命三步与暗语总诀》', docHref: DOC_CH20 });
    }
  }

  // (7) 父母先亡极简诀（月令克年干/年支）& 财坐印损母
  const mEl = earthlyBranches[mP.branchKey].fiveElement;
  const yStemRel = elementRelation(mEl, heavenlyStems[yP.stemKey].fiveElement);
  const yBranchRel = elementRelation(mEl, earthlyBranches[yP.branchKey].fiveElement);
  if (yStemRel === 'ctrl' || yBranchRel === 'ctrl') {
    pushHit({
      id: 'parents-month-ctrl-year',
      title: yStemRel === 'ctrl' && yBranchRel === 'ctrl' ? '提纲克年（父母宫承压）' : yStemRel === 'ctrl' ? '月令克年干（父宫承压）' : '月令克年支（母宫承压）',
      category: 'tenGod',
      tone: 'caution',
      trigger: `月令${mP.earthlyBranch}（${mP.branchElement}）克制${yStemRel === 'ctrl' ? `年干${yP.heavenlyStem}` : ''}${yStemRel === 'ctrl' && yBranchRel === 'ctrl' ? '与' : ''}${yBranchRel === 'ctrl' ? `年支${yP.earthlyBranch}` : ''}`,
      verse: '年干为父年支母，月令克谁谁先防。',
      interpretation: '传统极简先亡诀提示多关心对应长辈健康与早年沟通（仅作民俗参考）。',
      docTitle: '《盲派口诀技法 · 卷 023 婚姻与父母兄弟》',
      docHref: DOC_CH23,
    });
  }

  // (8) 枭神夺食按五行 5 灾细分
  if (hasShiShen && hasPianYin) {
    const stemShi = hasStemGod(pillars, ['shiShen'])[0];
    const branchShi = hasMainBranchGod(pillars, ['shiShen'])[0];
    const shiEl = stemShi ? heavenlyStems[stemShi.stemKey].fiveElement : branchShi?.hiddenStems[0]?.elementKey;
    const xiaoPair: Record<string, [string, string]> = {
      woodElement: ['金夺木（肢头外伤提示）', '金枭夺木食，多留意四肢手足与头部磕碰。'],
      earthElement: ['木夺土（胸腹脾胃提示）', '木枭夺土食，留意胸腹脾胃与饮食规律。'],
      waterElement: ['土夺水（出行跌坠提示）', '土枭夺水食，赶路驾车慢三分、谨防滑跌。'],
      fireElement: ['水夺火（水湿心火提示）', '水枭夺火食，留意水湿险情、熬夜与心血保养。'],
      metalElement: ['火夺金（烫灼骨伤提示）', '火枭夺金食，厨房电器小心灼烫与骨折防护。'],
    };
    if (shiEl && xiaoPair[shiEl]) {
      pushHit({ id: `xiao-el-${shiEl}`, title: `枭夺食细分：${xiaoPair[shiEl][0]}`, category: 'health', tone: 'caution', trigger: '原局偏印与食神并见，按食神五行定象', verse: '枭夺五行灾各异，防患未然先体检。', interpretation: `${xiaoPair[shiEl][1]}（非医学诊断）。`, docTitle: '《盲派口诀技法 · 卷 027 疾病隐患顺口诀》', docHref: DOC_CH27 });
    }
  }

  // (9) 牙齿蛀损（金作食神临空亡）
  const dayKong = chart.kongWang?.day || [];
  const shiGoldEmpty = pillars.some((p) => p.hiddenStems[0]?.tenGodKey === 'shiShen' && earthlyBranches[p.branchKey].fiveElement === 'metalElement' && dayKong.includes(p.earthlyBranch));
  if (shiGoldEmpty) {
    pushHit({ id: 'health-tooth-empty', title: '金食神落空（护牙提示）', category: 'health', tone: 'neutral', trigger: `日旬空 ${dayKong.join('')}，金食神坐空`, verse: '庚辛申酉代表牙，金食落空防蛀损。', interpretation: '传统象法提醒按时洁牙与口腔检查（趣味参考）。', docTitle: '《盲派口诀技法 · 卷 027 疾病隐患顺口诀》', docHref: DOC_CH27 });
  }

  // (10) 童子命口诀查法（春秋寅子贵，冬夏卯未辰；金木马卯合，水火鸡犬多，土命逢辰巳）
  const mBr = mP.earthlyBranch;
  const isSpringAutumn = ['寅', '卯', '辰', '申', '酉', '戌'].includes(mBr);
  const ny = yP.naYin || '';
  const seasonTargets = isSpringAutumn ? ['寅', '子'] : ['卯', '未', '辰'];
  const nyTargets = /[金木]/.test(ny) ? ['午', '卯'] : /[水火]/.test(ny) ? ['酉', '戌'] : ['辰', '巳'];
  const tongziTargets = new Set([...seasonTargets, ...nyTargets]);
  if (tongziTargets.has(dP.earthlyBranch) || tongziTargets.has(hP.earthlyBranch)) {
    pushHit({ id: 'shensha-tongzi', title: '传统「童子」符号查得', category: 'shensha', tone: 'neutral', trigger: `月令${mBr} / 年纳音${ny}，日时支${dP.earthlyBranch}/${hP.earthlyBranch}命中查表`, verse: '春秋寅子贵，冬夏卯未辰；金木马卯合，水火鸡犬多，土命逢辰巳。', interpretation: '民间旧俗常视作心思敏感、早年慢热或婚缘偏晚之符号（仅供民俗文化查考）。', docTitle: '《盲派口诀技法 · 卷 028 纳音一掌经与十二字》', docHref: DOC_CH28 });
  }

  // (11) 学业学科干支密码
  const subjHits: string[] = [];
  if (['庚', '申', '戌', '亥'].some((c) => pillars.some((p) => p.heavenlyStem === c || p.earthlyBranch === c)) && (sc.metal + sc.water >= 38)) subjHits.push('数理计算（庚申戌亥）');
  if (branchSet.has('shenEarthly') && branchSet.has('ziEarthly') && branchSet.has('chenEarthly')) subjHits.push('化学化工（申子辰）');
  if ((branchSet.has('shenEarthly') || branchSet.has('youEarthly')) && branchSet.has('chouEarthly')) subjHits.push('法律法务（申酉+丑）');
  if ((branchSet.has('yinEarthly') || branchSet.has('maoEarthly')) && sc.fire >= 22) subjHits.push('文史表达（寅卯+火）');
  if (subjHits.length > 0) {
    pushHit({ id: 'study-subject-code', title: '学科倾向干支密码', category: 'person', tone: 'auspicious', trigger: subjHits.join('、'), verse: '金水偏理木火文，申子辰化丑金法。', interpretation: `原局五行与地支组合偏契合：${subjHits.join('、')}。`, docTitle: '《盲派口诀技法 · 卷 024 学业体貌与应期》', docHref: DOC_CH24 });
  }

  // (12) 男藏财/女露财 & 丑戌开库/卯戌闭库 & 追魂铲度
  const stemCaiCount = hasStemGod(pillars, ['zhengCai', 'pianCai']).length;
  const branchCaiCount = pillars.filter((p) => p.hiddenStems.some((h) => h.tenGodKey === 'zhengCai' || h.tenGodKey === 'pianCai')).length;
  if (!female && stemCaiCount === 0 && branchCaiCount >= 1) {
    pushHit({ id: 'wealth-male-hidden', title: '男命藏财能守底', category: 'work', tone: 'auspicious', trigger: '乾造天干不露财，地支暗藏财星', verse: '男藏财来女露财，暗里攒底不漏光。', interpretation: '传统诀指不爱显摆铺张，实际存钱与抗风险底盘更厚。', docTitle: '《盲派口诀技法 · 卷 022 富命官命与贫命》', docHref: DOC_CH22 });
  } else if (female && stemCaiCount >= 1) {
    pushHit({ id: 'wealth-female-exposed', title: '女命透财路子宽', category: 'work', tone: 'auspicious', trigger: `坤造天干明透 ${stemCaiCount} 处财星`, verse: '男藏财来女露财，女越露来财越活。', interpretation: '传统诀指财气外显、商业直觉敏锐、机会多，重在防花销大。', docTitle: '《盲派口诀技法 · 卷 022 富命官命与贫命》', docHref: DOC_CH22 });
  }
  if (branchSet.has('chouEarthly') && branchSet.has('xuEarthly')) {
    pushHit({ id: 'vault-chouxu-open', title: '丑戌刑开库', category: 'interaction', tone: 'neutral', trigger: '原局同见丑与戌', verse: '丑戌刑开库吐财，身强方承大进出。', interpretation: '既主土气激荡与财库流动，也须防固执纠缠与胃肠关节累。', docTitle: '《盲派口诀技法 · 卷 022 富命官命与贫命》', docHref: DOC_CH22 });
  }
  if (branchSet.has('maoEarthly') && branchSet.has('xuEarthly')) {
    pushHit({ id: 'vault-maoxu-close', title: '卯戌合闭火/财库', category: 'interaction', tone: 'neutral', trigger: '原局同见卯与戌', verse: '卯戌合闭库门锁，逢冲脱合始吐露。', interpretation: '若库藏财官，平时易被绊住未显，待冲年或脱合时打开。', docTitle: '《盲派口诀技法 · 卷 021 禄刃与穿破墓库》', docHref: DOC_CH21 });
  }

  // (13) 趣味体征与饮酒/改名标签
  if ((branchSet.has('youEarthly') && branchSet.has('haiEarthly')) || (branchSet.has('ziEarthly') && branchSet.has('youEarthly')) || ['戊寅', '甲午', '戊申', '甲子'].includes(dP.ganZhi)) {
    pushHit({ id: 'trait-drink', title: '传统「好小酌」趣象', category: 'person', tone: 'neutral', trigger: `命中酉亥/子酉或${dP.ganZhi}日`, verse: '酒逢知己聊痛快，肝胃熬夜莫贪杯。', interpretation: '传统趣味标签指爱交友小酌放松，注意护肝控量即可。', docTitle: '《盲派口诀技法 · 卷 024 学业体貌与应期》', docHref: DOC_CH24 });
  }

  // (14) 追魂铲度大运关口提示（按年干查）
  const ZHUI_CHAN: Record<string, string> = {
    甲: '追未申 / 铲丑寅', 己: '追未申 / 铲丑寅',
    乙: '追卯辰 / 铲酉戌', 庚: '追卯辰 / 铲酉戌',
    丙: '追寅丑 / 铲申未', 辛: '追寅丑 / 铲申未',
    丁: '追亥子 / 铲申未', 壬: '追亥子 / 铲申未',
    戊: '追酉戌 / 铲巳午', 癸: '追酉戌 / 铲巳午',
  };
  if (ZHUI_CHAN[yP.heavenlyStem]) {
    pushHit({ id: 'luck-zhuihun-chan', title: '大运关口参考（追/铲支）', category: 'shensha', tone: 'neutral', trigger: `年干 ${yP.heavenlyStem} → ${ZHUI_CHAN[yP.heavenlyStem]}`, verse: '大运行至追铲地，逢杀逢刃稳步过。', interpretation: '传统岁运备查口诀：行至对应大运且流年叠见七杀/羊刃/冲刑时宜保守稳进。', docTitle: '《盲派口诀技法 · 卷 024 学业体貌与应期》', docHref: DOC_CH24 });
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
