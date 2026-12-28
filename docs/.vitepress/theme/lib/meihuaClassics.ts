import type { MeiHuaResult } from './meihua';
import { getHexagramClassicByCode, getMonthState } from './liuyaoClassics';
import type { HexagramClassic } from './hexagramClassics';
import type { WuXing } from './liuyao';

export interface TrigramImagery {
  name: string;
  nature: string;
  element: WuXing;
  weather: string;
  place: string;
  people: string;
  affairs: string;
  body: string;
  time: string;
  animals: string;
  objects: string;
  shengTi: string;
  keTi: string;
}

/** 源出馆藏《梅花易数·卷一·八卦万物属类》与《卷二·体用总诀》 */
export const TRIGRAM_IMAGERY: Record<string, TrigramImagery> = {
  乾: {
    name: '乾',
    nature: '天',
    element: '金',
    weather: '天、冰、雹、霰',
    place: '西北方、京都、大郡、高亢之所',
    people: '君、父、大人、老人、官宦、长者',
    affairs: '刚健武勇、果决、多动少静',
    body: '首、骨、肺',
    time: '秋、戌亥年月日时、一四九数',
    animals: '马、天鹅、狮、象',
    objects: '金玉、宝珠、圆物、刚物、冠、镜',
    shengTi: '乾卦生体：主公门功名之喜、尊长惠送、因官得财或金宝之利。',
    keTi: '乾卦克体：主公事门户之忧、尊长不悦或金谷财宝耗损。',
  },
  兑: {
    name: '兑',
    nature: '泽',
    element: '金',
    weather: '雨泽、新月、星',
    place: '西方、泽、水际、缺池、废井',
    people: '少女、歌者、译人、伶人、说客',
    affairs: '喜悦、口舌、谗毁、饮食交流',
    body: '舌、口喉、肺、痰涎',
    time: '秋八月、酉年月日时、二四九数',
    animals: '羊、泽中之物',
    objects: '金刀、金属、乐器、缺器',
    shengTi: '兑卦生体：主西方之财、喜悦之事、饮食金玉之益或朋友讲习之乐。',
    keTi: '兑卦克体：不利西方，主口舌纷争、言语欺压、饮食生忧或器物毁折。',
  },
  离: {
    name: '离',
    nature: '火',
    element: '火',
    weather: '日、电、虹、霓、霞',
    place: '南方、干亢之地、炉冶、向阳处',
    people: '中女、文人、学者、目疾者',
    affairs: '文书才学、聪明照耀、虚心明辨',
    body: '目、心、上焦',
    time: '夏五月、午年月日时、三二七数',
    animals: '雉、龟、鳖、蟹、螺、蚌',
    objects: '火、书、文、赤色之物、干燥之物',
    shengTi: '离卦生体：主南方之财、文书喜讯、光彩名声或炉冶火业之利。',
    keTi: '离卦克体：主文书忧扰、失火惊险、南方阻滞或心焦目燥。',
  },
  震: {
    name: '震',
    nature: '雷',
    element: '木',
    weather: '雷',
    place: '东方、闹市、大途、竹林、草木茂处',
    people: '长男',
    affairs: '起动、奋发、怒、虚惊、多动少静',
    body: '足、肝、发、声音',
    time: '春三月、卯年月日时、四三八数',
    animals: '龙、蛇',
    objects: '木竹、乐器（竹木类）、花草繁鲜物',
    shengTi: '震卦生体：主山林东方之利、动中有喜、木货交易之益。',
    keTi: '震卦克体：主虚惊不安、心神难宁、突发骚动或东方之失。',
  },
  巽: {
    name: '巽',
    nature: '风',
    element: '木',
    weather: '风',
    place: '东南方、草木茂秀处、花果菜园',
    people: '长女、秀士、山林修道之人',
    affairs: '柔和、不定、传播、利市三倍、进退犹豫',
    body: '肱、股、气、风疾',
    time: '春夏之交、辰巳年月日时、三五八数',
    animals: '鸡、百禽、山林之禽、虫',
    objects: '木香、绳、长直物、竹木、工巧之器',
    shengTi: '巽卦生体：主东南方财利、草木茶果收益、消息流通顺意。',
    keTi: '巽卦克体：防东南方牵扯、反复不定或风波暗耗。',
  },
  坎: {
    name: '坎',
    nature: '水',
    element: '水',
    weather: '月、雨、雪、霜、露',
    place: '北方、江湖、溪涧、泉井、卑湿处',
    people: '中男、江湖客、舟人、流动之人',
    affairs: '险陷低伏、外柔内锐、漂泊流动',
    body: '耳、血、肾',
    time: '冬十一月、子年月日时、一六数',
    animals: '猪、鱼、水中之物',
    objects: '带核之物、弓轮、酒器、水具、液体',
    shengTi: '坎卦生体：主北方之喜、鱼盐酒水文书之利或水边人相助。',
    keTi: '坎卦克体：主险陷阻难、防盗防漏、酒后误事或北方寒湿之忧。',
  },
  艮: {
    name: '艮',
    nature: '山',
    element: '土',
    weather: '云、雾、山岚',
    place: '东北方、山径、丘陵、近山城郭',
    people: '少男、闲人、守成之人',
    affairs: '阻隔、守静、停顿、进退不决、反背',
    body: '手指、骨、鼻、背',
    time: '冬春之交、丑寅年月日时、七五十数',
    animals: '虎、狗、鼠、百兽',
    objects: '土石、瓜果、黄色之物、土中之物',
    shengTi: '艮卦生体：主东北方之财、山田不动产之喜、守成蓄积得利。',
    keTi: '艮卦克体：主诸事中阻多违、田土山林耗失或推进停滞。',
  },
  坤: {
    name: '坤',
    nature: '地',
    element: '土',
    weather: '云阴、雾气',
    place: '西南方、田野、乡里、平地',
    people: '老母、农夫、乡人、众人',
    affairs: '柔顺包容、承载厚稳、偏守成犹豫',
    body: '腹、脾、胃、肉',
    time: '辰戌丑未月、未申年月日时、八五十数',
    animals: '牛、百兽、牝马',
    objects: '方物、柔物、布帛、五谷、瓦器',
    shengTi: '坤卦生体：主田土房产之喜、乡里群众之益、谷帛稳利。',
    keTi: '坤卦克体：主田土失利、小人阴耗、布帛谷物亏空或推进迟缓。',
  },
};

export interface MeiHuaQuote {
  id: string;
  title: string;
  source: string;
  quote: string;
  note: string;
  docHref: string;
}

export interface MeiHuaClassicAnalysis {
  mainClassic: HexagramClassic | null;
  mutualClassic: HexagramClassic | null;
  changedClassic: HexagramClassic | null;
  movingYaoCi: string;
  movingXiaoXiang: string;
  monthBranch: string;
  tiState: '旺' | '相' | '休' | '囚' | '死';
  yongState: '旺' | '相' | '休' | '囚' | '死';
  tiStrong: boolean;
  seasonNote: string;
  tiImagery: TrigramImagery;
  yongImagery: TrigramImagery;
  interactionClassicNote: string;
  quotes: MeiHuaQuote[];
}

const DOC_MEIHUA_1 = '/docs/梅花易数/002卷一';
const DOC_MEIHUA_2 = '/docs/梅花易数/003卷二';

export function analyzeMeiHuaClassics(result: MeiHuaResult): MeiHuaClassicAnalysis {
  const mainClassic = getHexagramClassicByCode(result.main.hex.code);
  const mutualClassic = getHexagramClassicByCode(result.mutual.hex.code);
  const changedClassic = getHexagramClassicByCode(result.changed.hex.code);

  const movingIdx = Math.max(0, Math.min(5, result.movingYao - 1));
  const movingYaoCi = mainClassic?.yaoCi[movingIdx] || '';
  const movingXiaoXiang = mainClassic?.xiaoXiang[movingIdx] || '';

  // 从 ganZhiLine "甲辰年 丙寅月 ..." 中取月支
  const mMatch = result.ganZhiLine.match(/([甲乙丙丁戊己庚辛壬癸])([子丑寅卯辰巳午未申酉戌亥])月/);
  const monthBranch = mMatch ? mMatch[2] : '子';

  const tiSt = getMonthState(result.main.ti.element, monthBranch);
  const yongSt = getMonthState(result.main.yong.element, monthBranch);

  let seasonNote = '';
  if (tiSt.isStrong && result.main.relation === '用克体') {
    seasonNote = `体卦${result.main.ti.name}（${result.main.ti.element}）当「${monthBranch}」月处「${tiSt.state}」态（卦气盛），虽遭用卦相克亦较能扛住，缓冲后犹有转圜。`;
  } else if (!tiSt.isStrong && result.main.relation === '用克体') {
    seasonNote = `体卦${result.main.ti.name}（${result.main.ti.element}）当「${monthBranch}」月处「${tiSt.state}」态（卦气衰），又逢用克，阻力倍显，尤宜敛锋静守。`;
  } else if (!tiSt.isStrong && result.main.relation === '用生体') {
    seasonNote = `虽得用生体，但体卦当「${monthBranch}」月处「${tiSt.state}」态，眼下力道未足，须待体卦当旺月日方能充分受惠。`;
  } else if (tiSt.isStrong) {
    seasonNote = `体卦${result.main.ti.name}（${result.main.ti.element}）当「${monthBranch}」月处「${tiSt.state}」态，自身气盛能担事，顺势落实易出成果。`;
  } else {
    seasonNote = `体卦${result.main.ti.name}（${result.main.ti.element}）当「${monthBranch}」月处「${tiSt.state}」态，宜借互变助益或量力推进，切忌急进透支。`;
  }

  const tiImagery = TRIGRAM_IMAGERY[result.main.ti.name];
  const yongImagery = TRIGRAM_IMAGERY[result.main.yong.name];

  let interactionClassicNote = '';
  if (result.main.relation === '用生体') {
    interactionClassicNote = yongImagery.shengTi;
  } else if (result.main.relation === '用克体') {
    interactionClassicNote = yongImagery.keTi;
  } else if (result.main.relation === '体用比和') {
    interactionClassicNote = `体（${result.main.ti.name}）与用（${result.main.yong.name}）同属${result.main.ti.element}，古诀称「比和则百事顺遂」，可并参两卦物象共寻助力。`;
  } else if (result.main.relation === '体生用') {
    interactionClassicNote = `体生用为「泄气」（如投入精力、财物或迁就对方），宜结合互变卦是否生扶体卦来判断先耗后得还是徒劳。`;
  } else {
    interactionClassicNote = `体克用为「诸事可成而迟」，主动掌控但需耗时耗力；参考用卦${yongImagery.name}象可知发力方向与应对对象。`;
  }

  const quotes: MeiHuaQuote[] = [
    {
      id: 'mh-zongjue',
      title: '体用本互变总纲',
      source: '《梅花易数·卷二·体用总诀》',
      quote: '体卦为主，用卦为事，互卦为事之中间，变卦为事之终。体克用，诸事吉；用克体，诸事凶；体生用，有耗失之患；用生体，有进益之喜；体用比和，则百事顺遂。',
      note: '梅花易数断事不单看本卦：本卦看当下起点、互卦看过程牵扯、变卦看最终落点，配合月令旺衰定轻重。',
      docHref: DOC_MEIHUA_2,
    },
    {
      id: 'mh-season',
      title: '四时卦气旺衰',
      source: '《梅花易数·卷一·卦气旺/衰》',
      quote: '震巽木旺于春，离火旺于夏，乾兑金旺于秋，坎水旺于冬，坤艮土旺于辰戌丑未月。',
      note: '体党多（互变同气）则体势盛，再得月令旺相更能扛压；反之冬月占震、夏月占乾，不可机械硬断，须「以理变通」。',
      docHref: DOC_MEIHUA_1,
    },
    {
      id: 'mh-lunli',
      title: '占卜兼参易辞与常理',
      source: '《梅花易数·卷二·占卜总决/论理诀》',
      quote: '先看《周易》爻辞以断吉凶，次看卦之体用以论五行生克；数说当也，必以理论之而后备。',
      note: '不可只看“克/生”两字死套吉凶，要把动爻《周易》爻辞、当前季节时势与现实条件合参，才合“心易”本旨。',
      docHref: DOC_MEIHUA_2,
    },
  ];

  if (result.main.hex.name === '乾' || result.main.hex.name === '坤') {
    quotes.push({
      id: 'mh-qiankun-hu',
      title: '乾坤无互特例',
      source: '《梅花易数·卷一·互卦起例》',
      quote: '乾坤无互，互其变卦。',
      note: '纯乾、纯坤六爻纯阳纯阴，其本卦互卦仍是乾坤本身；古法多参看「变卦」所出之互卦以察中段转折。',
      docHref: DOC_MEIHUA_1,
    });
  }

  return {
    mainClassic,
    mutualClassic,
    changedClassic,
    movingYaoCi,
    movingXiaoXiang,
    monthBranch,
    tiState: tiSt.state,
    yongState: yongSt.state,
    tiStrong: tiSt.isStrong,
    seasonNote,
    tiImagery,
    yongImagery,
    interactionClassicNote,
    quotes,
  };
}
