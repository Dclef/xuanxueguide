import type { IFunctionalAstrolabe, Interaction } from './bazi';
import { detectInteractions, type PillarNode } from './bazi/astro/interactions';
import type { GejuAnalysis } from './bazi/astro/geju';
import { earthlyBranches, heavenlyStems, type FiveElementKey } from './bazi/data';
import { EL_LABEL, EL_SHORT, type MatrixColumn, type ShortElement } from './paiban-helpers';
import { fmtBaziTerm, fmtElShort, fmtInteractionDesc, fmtPillarLabel } from './i18n';

export type RefTermKind = 'tenGod' | 'shenSha' | 'changSheng' | 'naYin';
export type RefVerdictTone = 'good' | 'warn' | 'neutral';

export interface RefLinkItem {
  id: string;
  tag: string;
  tone: 'combine' | 'clash' | 'harm' | 'special';
  desc: string;
  meaning: string;
}

export interface RefChartInsight {
  scopeTitle: string;
  verdictLabel: string;
  verdictTone: RefVerdictTone;
  placementText: string;
  favorabilityText: string;
  gejuLinkText?: string;
  presenceText?: string;
  links: RefLinkItem[];
  actionTip: string;
}

export interface RefInsightInput {
  chart: IFunctionalAstrolabe;
  geju: GejuAnalysis | null;
  natalCols: MatrixColumn[];
  auxCols: MatrixColumn[];
  col: MatrixColumn;
  kind: RefTermKind;
  termKey: string;
  subRole?: '星运' | '自坐' | '藏干' | '透干';
  hiddenStem?: string;
  isEn: boolean;
}

type SlotBucket = 'year' | 'month' | 'day' | 'hour' | 'decadal' | 'yearly' | 'monthly' | 'taiMingShen';

function getSlotBucket(col: MatrixColumn): SlotBucket {
  if (col.key === 'year') return 'year';
  if (col.key === 'month') return 'month';
  if (col.key === 'day') return 'day';
  if (col.key === 'hour') return 'hour';
  if (col.key === 'decadal') return 'decadal';
  if (col.key === 'yearly') return 'yearly';
  if (col.key === 'monthly') return 'monthly';
  return 'taiMingShen';
}

const SLOT_PALACE_ZH: Record<SlotBucket, string> = {
  year: '年柱（祖业、长辈、早年与外部大环境）',
  month: '月柱（事业纲领、父母平台、青年期与核心格局）',
  day: '日柱（夫妻宫、自我内心、中年与亲密关系）',
  hour: '时柱（子女晚年、副业产出、门户归宿）',
  decadal: '大运（十年主旋律、阶段方向与成败基调）',
  yearly: '流年（当年应事触发、外部事件与节奏转折）',
  monthly: '流月（当月气象、短期推进与情绪起伏）',
  taiMingShen: '三垣（胎元/命宫/身宫，先天底色与后天行止）',
};

const SLOT_PALACE_EN: Record<SlotBucket, string> = {
  year: 'Year Pillar (ancestry, elders, early years & outer backdrop)',
  month: 'Month Pillar (career axis, parents, youth & core pattern)',
  day: 'Day Pillar (spouse palace, inner self & midlife)',
  hour: 'Hour Pillar (children, later years, output & legacy)',
  decadal: 'Luck Pillar (10-year main theme, direction & baseline)',
  yearly: 'Annual Pillar (this year’s triggers, events & turning points)',
  monthly: 'Monthly Pillar (this month’s pace, mood & short-term shifts)',
  taiMingShen: 'Three Palaces (Conception/Life/Body innate tone & direction)',
};

const TEN_GOD_PLACEMENT_ZH: Record<string, Record<SlotBucket, string>> = {
  日主: {
    year: '本盘原点在日干，年柱映照你与祖业、长辈和外部大环境的关系底色。',
    month: '本盘原点在日干，月令决定你得令与否及一生主要发力舞台。',
    day: '日干即命主本人，是全盘十神生克、强弱承重与格局取用的唯一坐标原点。',
    hour: '本盘原点在日干，时柱映照晚景归宿、子息与长期积累成果。',
    decadal: '以日主为坐标，此十年大运直接检验你当前阶段承压与变现能力。',
    yearly: '以日主为坐标，此流年反映外部环境对你的生扶、消耗或考验。',
    monthly: '以日主为坐标，此流月反映短期精力状态与外部节奏。',
    taiMingShen: '三垣辅助观测日主先天禀赋、精神趋向与行止惯性。',
  },
  比肩: {
    year: '早年多得同辈照应或上有兄姊，但也较早养成独立好强、靠自己打拼的心态。',
    month: '月柱建禄或比肩当令，自我意识与专业主见强，事业宜立一技之长，合伙须明责权。',
    day: '日坐比肩，夫妻或核心伙伴关系偏平等独立，各具主见，重边界感但易互不相让。',
    hour: '晚年精力独立、不喜依赖他人，子女亦偏自主；若兼财官护持，老来仍有自立之基。',
    decadal: '这十年主旋律在「独立立业、同辈协作与资源分争」：利深耕专业、搭班子拓盘，也需防合伙拆账、担保借贷与同行内卷。',
    yearly: '今年易出现同辈互动增多、业务分流、合作重谈或自己下场亲力亲为的事件；有财官制化则聚人成事，无制则防破耗争执。',
    monthly: '本月适合独立推进核心事项或与平级伙伴碰头协作，留意人情开销与沟通固执导致的僵持。',
    taiMingShen: '先天底色带自立与竞争气，处事重原则、不爱轻易受制于人。',
  },
  劫财: {
    year: '早年环境多变动竞争，或家中有手足争锋、资金周转起伏之象，养成敢闯应变之性。',
    month: '月柱劫财重在「魄力与竞争」：行动力强、擅社会动员与拓客，但须有官杀管束或食伤引化，方能化锋芒为成就。',
    day: '日支劫财，内心好胜而重义气，感情与搭档相处宜少情绪化硬碰，大额财务建议分账立约。',
    hour: '晚年仍喜社交热闹与折腾新事务，宜提前以稳健资产或置业锁住积蓄，防人情破财。',
    decadal: '这十年重心落在「竞争扩张、人脉博弈与资金进出」：容易出现合伙机会、强行动力跃迁或新赛道冒险，同时也是破耗、被分利与同业抢单的高发期。',
    yearly: '今年容易遭遇突发大额开支、合作分润博弈、竞争加剧或朋友借贷邀约；喜用得助则借势突围，忌神叠旺则重在守财控杠杆、少赌气冒险。',
    monthly: '本月节奏偏快、冲动消费或临时社交开销偏多，合作与投资宜慢半拍核对条款，避免情绪上头拍板。',
    taiMingShen: '骨子里有股不服输的冲劲与江湖义气，若得格局疏导，擅长乱中取胜与资源整合。',
  },
  食神: {
    year: '早年家风偏温和宽松，多具文艺、饮食、审美或手艺天赋，性格底色相对从容。',
    month: '月柱食神最利靠专业才华、技术研发、内容表达或服务口碑安身立命，宜走长期主义路线。',
    day: '日坐食神，内心求安逸有品位，伴侣多温和顾家、懂生活情趣，利感情细水长流。',
    hour: '晚年福气与心态相对舒展，子女多有才艺或孝顺温和，亦主晚景衣食丰足。',
    decadal: '这十年主旋律是「才华输出、积累口碑与稳步生财」：利打磨作品、深耕手艺、内容变现与调养身心，最怕遇偏印（枭神夺食）打断节奏。',
    yearly: '今年灵感与表达欲提升，适合推出作品、拓展副业、考证学习或改善生活品质；亦须防贪图舒适而松懈，或遇偏印之年防计划搁浅。',
    monthly: '本月利于创作、分享、社交聚餐与身心放松，效率来自兴趣驱动，顺势输出容易收获好评。',
    taiMingShen: '自带温和、审美与钻研兴趣的底色，善于用柔韧方式化解冲突。',
  },
  伤官: {
    year: '幼年聪敏好奇、不爱墨守成规，表达欲强，对权威规则自带挑剔和革新视角。',
    month: '月柱伤官主打「破局、创意与尖锐输出」，利设计、技术攻坚、传媒、营销与自由专业，须防锋芒太露引口舌。',
    day: '日坐伤官，内心敏感灵动、要求高，亲密关系里重精神共鸣也易挑剔，多一点赞许少一点冷嘲最安稳。',
    hour: '晚年思想仍活跃前卫，子女聪明有主见但偏个性强，宜给彼此独立空间。',
    decadal: '这十年主旋律是「突破旧框、变革转轨与锐利表达」：极利转型、创业、技术革新与流量破圈，但也易冲撞上级制度（伤官见官），须用财星引通或印星收敛。',
    yearly: '今年变动感与不甘现状的情绪明显，易有跳槽、重构业务、公开表达或对规则不满引发的摩擦；顺势用来升级技能和作品回报很高，硬杠权威则易招是非。',
    monthly: '本月点子多但脾气也偏急，对外发言、职场汇报与合同沟通记得留三分余地。',
    taiMingShen: '内在有强烈的个性与创新冲动，不喜被旧套路束缚。',
  },
  偏财: {
    year: '祖辈或早年接触商业流通、机会波动多，眼界开阔，对市场与人情机会嗅觉敏锐。',
    month: '月柱偏财主「大流通与资源整合」，事业易涉贸易、金融、渠道、项目制或跨界变现，忌比劫争夺无制。',
    day: '日坐偏财，注重实际体验与慷慨情趣，感情里重魅力互动，财务上偏好灵活收益。',
    hour: '晚年仍具备资源统筹或投资眼光，子息多外向善营生；注意量力而行、留足稳健底盘。',
    decadal: '这十年主旋律是「机会放大、商业变现与大进大出」：利开拓新业务、做渠道项目、异地求财与结识贵人，但务必防盲目加杠杆和现金流断档。',
    yearly: '今年偏重项目增量、副业收益、客户拓展与意外机会，人际走动与花销也会同步变多；身强能担则顺势扩盘，身弱则宜落袋为安。',
    monthly: '本月易有新渠道、客户线索或额外进账机会，同时也易随手消费，注意快进快出控回撤。',
    taiMingShen: '行事爽快活络、重机会与实效，天生适合在动态环境里寻路。',
  },
  正财: {
    year: '早年家风重踏实积累、勤俭守信，培养出看重长期安全感与稳定秩序的观念。',
    month: '月柱正财主「稳健经营、主业深耕与合同契约」，利职场薪资攀升、实业经营、财务资产管理等持续复利。',
    day: '日坐正财（男命尤关妻星），重现实承诺与家庭责任，伴侣偏务实顾家，生活讲究落到实处。',
    hour: '晚年积累有序，资产与生活节奏相对安稳踏实，子女亦重责任与规划。',
    decadal: '这十年主旋律是「正道蓄水、置业沉淀与家庭立基」：重心多落在稳定主业、资产配置、婚恋成家或长期经营，最喜官杀护财、食伤生财。',
    yearly: '今年适合夯实本业收入、推进房产/储蓄计划、理顺家庭与财务分工；若遇劫财冲克，留意意外支出或合同履行风险。',
    monthly: '本月利按计划推进收入结算、预算梳理与务实谈判，稳字当头最易见效。',
    taiMingShen: '骨子里看重确定感、信用与投入产出比，做事讲究一步一个脚印。',
  },
  七杀: {
    year: '早年环境多考验、规训严厉或外部压力偏重，反而淬炼出危机意识与抗压骨气。',
    month: '月柱七杀为「重压、决断与魄力」之星，格局得食神制杀或印星化杀则主执掌权责、成大事业；无制则压力偏重。',
    day: '日坐七杀，内心警惕感强、危机雷达敏锐，感情上易遇强势伴侣或张力关系，宜化控制欲为共同目标。',
    hour: '晚年仍有威严与执拗一面，对子女要求偏高；须兼顾血压心血管与规律解压。',
    decadal: '这十年主旋律是「硬仗历练、权责跃迁与高压突围」：外部挑战、KPI、竞争或健康考验显著增多；有食伤制杀或印星化杀，往往正是升职掌权与阶层跃迁的黄金十年！',
    yearly: '今年易面对重大任务、强势对手、考核调整、突发变动或身体劳累；把压力转化为执行力、同时严守底线与体检作息，最易逢凶化吉、破茧而出。',
    monthly: '本月琐碎硬任务与时间紧迫感偏强，抓大放小、别硬撑熬夜，遇冲突保持冷静留证据。',
    taiMingShen: '自带危机感与果断魄力，平时低调，关键时刻反而敢扛重担。',
  },
  正官: {
    year: '家教重规矩体面与名誉声望，早年易得长辈规范引导，看重社会评价与正统路径。',
    month: '月柱正官主「秩序、公信与职业平台」，最利体制机构、大型组织、法务合规、管理晋升与品牌口碑。',
    day: '日坐正官（女命尤关夫星），自律守分、重视伴侣人品与责任感，关系讲究彼此尊重。',
    hour: '晚年注重清誉与规矩，子女多端正守法、能延续门风，退休后亦有稳定体面。',
    decadal: '这十年主旋律是「担责晋升、立名定规与平台背书」：利于考编进修、职级跃升、对接主流资源或建立正规制度；忌伤官无财硬冲引发官非口舌。',
    yearly: '今年易迎来考核晋升、岗位调整、签正式契约或名声曝光的机会，也伴随更明确的规矩约束；顺势守规履责，最易水到渠成。',
    monthly: '本月利于对接领导、推进合规审批、签约定案与打造专业形象，少走擦边球。',
    taiMingShen: '秉性重视秩序、承诺与体面，天生懂得在规则框架内稳步前行。',
  },
  偏印: {
    year: '早年思虑偏早熟细腻，与长辈缘分或成长路径略带疏离独特，易对冷门学问生兴趣。',
    month: '月柱偏印（枭神）主「非主流洞察、独立研究与玄学/科技悟性」，利幕后策研、算法、设计、医学或深度专业。',
    day: '日坐偏印，内心独立喜清静，精神世界丰富，伴侣互动需保留独处充电时间、防冷战多疑。',
    hour: '晚年偏爱独处静思与精神寄托，宜多接触阳光社交，防过度内耗。',
    decadal: '这十年主旋律是「沉淀悟道、冷门深耕与路径转换」：利钻研高门槛技术、转型换赛道、修学考证；若原局食神为用，须重点防范「枭神夺食」引发的停滞、郁闷与健康波动。',
    yearly: '今年适合闭关打磨硬技能、复盘战略或涉足小众领域，外在热闹度下降但内在洞察加深；留意睡眠情绪与食神受克带来的肠胃/节奏打断。',
    monthly: '本月脑洞偏冷门深邃、易想得多做得少，给重要决定设截止线并多晒太阳运动。',
    taiMingShen: '自带敏锐直觉与抽离观察视角，善于看到别人忽略的暗线。',
  },
  正印: {
    year: '早年多得长辈庇护、家境书香或师长提点，心性底色偏温和厚道、注重学识积累。',
    month: '月柱正印为「学识、贵人、资质与庇护」之源，利学历深造、品牌背书、文化教育、法务医疗与长期信誉。',
    day: '日坐正印，内心安稳包容、重精神安全感，伴侣多温柔体贴，善于给你兜底支持。',
    hour: '晚年享清福与精神滋养，子女敦厚孝顺，利于著述传艺、安稳颐养。',
    decadal: '这十年主旋律是「充电积蓄、贵人扶持与名誉稳固」：利于深造考证、拿牌照资质、置业定居或依托大平台发展；身已极旺再逢厚印，则防依赖惰性与行动迟缓。',
    yearly: '今年易得师长/平台/制度支持，适合考学拿证、办手续、做资产安顿与休养生息；少空想多落地，可防机会从指缝溜走。',
    monthly: '本月利于学习输入、请教前辈、处理证件合同与调养精力，顺水推舟心态最舒展。',
    taiMingShen: '底色宽厚仁柔、重视知识与安全感，易得环境贵气滋养。',
  },
};

const TEN_GOD_PLACEMENT_EN: Record<string, Record<SlotBucket, string>> = {
  日主: {
    year: 'Origin of the chart; the Year Pillar frames your outer backdrop and ancestry.',
    month: 'Origin of the chart; the Month Pillar governs your seasonal backing and main stage.',
    day: 'Your Day Master — the sole coordinate origin for Ten Gods, balance, and pattern.',
    hour: 'Origin of the chart; the Hour Pillar reflects legacy, children, and late-life fruits.',
    decadal: 'Your 10-year Luck Pillar tests how well your Day Master handles pressure and wealth.',
    yearly: 'This Annual Pillar shows how the current year supports, drains, or tests you.',
    monthly: 'This Monthly Pillar sets the short-term pace and energy level.',
    taiMingShen: 'Auxiliary palace revealing innate temperament and subconscious drift.',
  },
  比肩: {
    year: 'Independent early outlook; peer support or siblings shape your foundation.',
    month: 'Strong self-reliance and career ownership; best anchored by a clear specialty.',
    day: 'Equal, independent partnership dynamic; clear boundaries prevent stubborn friction.',
    hour: 'Self-sufficient later life with autonomous children and steady self-reliance.',
    decadal: '10-year theme: self-reliance, peer teamwork & rivalry. Great for mastery; guard profit-splits and guarantees.',
    yearly: 'This year highlights collaborations, peer competition, or hands-on execution; keep agreements explicit.',
    monthly: 'Good month for solo deep work and peer syncs; watch stubbornness and casual spending.',
    taiMingShen: 'Principled, self-driven undertone that resists unnecessary control.',
  },
  劫财: {
    year: 'Competitive early setting that builds boldness and quick adaptability.',
    month: 'High drive and mobilization power; needs Officer/Output regulation to turn bold energy into wins.',
    day: 'Passionate, protective self/spouse palace; separate budgets and avoid heated reactions.',
    hour: 'Socially active later years; lock core savings into durable assets early.',
    decadal: '10-year theme: aggressive expansion, networking & capital churn. Strong upside if favorable; guard losses, splits & impulse bets if excessive.',
    yearly: 'Expect elevated expenses, rivalry, or partnership reshuffles; favor risk limits over ego-driven moves.',
    monthly: 'Fast-paced month with impulse-spend pressure; double-check terms before committing.',
    taiMingShen: 'Competitive, loyal streak that thrives in dynamic resource-brokerage settings.',
  },
  食神: {
    year: 'Warm, appreciative early backdrop nurturing taste, craft, or expression.',
    month: 'Strong fit for skill-led craft, R&D, media, teaching, or service reputation.',
    day: 'Comfort-seeking inner core; harmonious, supportive partner energy.',
    hour: 'Relaxed later life with gentle legacy and creative enjoyment.',
    decadal: '10-year theme: craft output, reputation & sustainable income. Watch Indirect Resource clashing Food.',
    yearly: 'Great year for shipping work, building side income, learning, and well-being.',
    monthly: 'Ideal for creating, sharing, dining, and recharging energy.',
    taiMingShen: 'Gentle, refined undertone solving tension through craft and warmth.',
  },
  伤官: {
    year: 'Curious, sharp early mind inclined to question established rules.',
    month: 'Breakthrough creativity and outspoken flair; strong for design, tech, marketing, or media.',
    day: 'High standards and emotional sensitivity in close bonds; praise balances critique.',
    hour: 'Independent, unconventional late-life mindset and spirited children.',
    decadal: '10-year theme: reinvention, disruption & high-visibility output. Avoid clashing Authority head-on.',
    yearly: 'Restlessness drives career pivots or upgrades; channel sharpness into work, not office friction.',
    monthly: 'Rich ideas paired with a sharper tongue — soften wording in formal talks.',
    taiMingShen: 'Inventive, non-conformist instinct eager to reshape outdated molds.',
  },
  偏财: {
    year: 'Commercial exposure and wide horizons early in life; keen opportunity radar.',
    month: 'Dynamic resource flow, channels, trade, and project-based monetization.',
    day: 'Pragmatic generosity and lively chemistry; favors flexible upside.',
    hour: 'Continued knack for deal flow or investments in later years.',
    decadal: '10-year theme: scaling opportunity, commerce & bigger cash swings. Manage leverage carefully.',
    yearly: 'Fresh leads, side projects, and higher turnover; lock gains if Day Master is weak.',
    monthly: 'Good window for outreach and windfalls; curb reactive spending.',
    taiMingShen: 'Agile, results-first instinct suited to fast-moving arenas.',
  },
  正财: {
    year: 'Steady, savings-minded early culture valuing reliability and trust.',
    month: 'Disciplined core career, operations, contracts, and compounding wealth.',
    day: 'Grounded responsibility in love and household finances.',
    hour: 'Orderly, stable late-life savings and dependable family rhythm.',
    decadal: '10-year theme: compounding core income, property & household stability.',
    yearly: 'Solid year to grow base pay, budget, purchase durable assets, or formalize family plans.',
    monthly: 'Productive for billing, budgeting, and pragmatic negotiations.',
    taiMingShen: 'Security-oriented undertone favoring steady ROI and promises kept.',
  },
  七杀: {
    year: 'Demanding early environment forging resilience and threat awareness.',
    month: 'High-stakes authority and decisiveness; excels with Output/Resource control.',
    day: 'Alert, intense inner world and strong-willed partner dynamic.',
    hour: 'Firm late-life standards; prioritize cardiovascular and stress care.',
    decadal: '10-year theme: pressure, bold execution & rank jumps. Controlled Seven Killings builds major authority.',
    yearly: 'Heavy deadlines, tough rivals, or sudden shifts — protect health while stepping up.',
    monthly: 'Urgent demands spike; prioritize ruthlessly and avoid late-night burnout.',
    taiMingShen: 'Calm under pressure with decisive courage when stakes peak.',
  },
  正官: {
    year: 'Structured, reputation-conscious upbringing honoring formal paths.',
    month: 'Strong institutional fit: management, compliance, leadership, and credibility.',
    day: 'Principled self-discipline and respect-based relationship expectations.',
    hour: 'Orderly legacy, upright descendants, and dignified later years.',
    decadal: '10-year theme: promotion, credentials, reputation & formal backing.',
    yearly: 'Favorable for reviews, licensing, promotions, and formal contracts; stay inside guardrails.',
    monthly: 'Smooth window for approvals, leadership alignment, and signing.',
    taiMingShen: 'Respects order, accountability, and durable institutional standing.',
  },
  偏印: {
    year: 'Early introspection and niche curiosity; slightly independent elder bond.',
    month: 'Specialist insight for research, systems, strategy, medicine, or metaphysics.',
    day: 'Values quiet solitude and mental space inside close relationships.',
    hour: 'Reflective later years; keep sunlight and social ties active.',
    decadal: '10-year theme: niche mastery, pivots & deep study. Guard Food God from being blocked.',
    yearly: 'Great year for quiet skill-building and strategy; monitor mood and disrupted routines.',
    monthly: 'Overthinking risk rises — set decision deadlines and stay physically active.',
    taiMingShen: 'Perceptive, detached observer spotting hidden undercurrents.',
  },
  正印: {
    year: 'Supportive elders, education, and gentle moral grounding early on.',
    month: 'Backing through degrees, mentors, credentials, and trusted platforms.',
    day: 'Warm, reassuring emotional base and supportive partner energy.',
    hour: 'Peaceful, intellectually nourished later years with considerate children.',
    decadal: '10-year theme: learning, mentors, certifications & settling down. Avoid complacency if overly strong.',
    yearly: 'Mentor and platform support arrives; ideal for exams, paperwork, and restoring energy.',
    monthly: 'Favorable for study, advice, formal docs, and rest.',
    taiMingShen: 'Kind, knowledge-loving undertone attracting steady patronage.',
  },
};

const SHENSHA_TIPS_ZH: Record<string, Partial<Record<'transit' | 'natal', string>>> = {
  驿马: {
    transit: '落在岁运多主变动迁移：出差远行、跳槽转岗、换城搬家、业务外拓或车辆购置频率上升；动中生财还是劳而无功，取决于该支是否为喜神。',
    natal: '原局带驿马主心向远方、一生多走动变化；落年月多早年离乡发展，落日时多配偶/晚年涉异地或频繁奔波。',
  },
  桃花: {
    transit: '落在岁运主异性缘、人脉曝光与审美社交升温；单身利结缘，有伴者须守边界，行业涉传媒/演艺/销售者亦可转化为人气财。',
    natal: '原局带桃花主外貌气质或情感感染力出众；年月为墙内桃花重家庭韵味，日时则多社交吸引力与感情议题。',
  },
  咸池: {
    transit: '落在岁运主社交与情感吸引力增强，兼防烂桃花与享乐破财，重在清醒筛选。',
    natal: '原局咸池主重情重美感，宜化魅力为口碑与人缘资产。',
  },
  天乙贵人: {
    transit: '落在岁运主逢难有解、易得长辈/上司/关键人拉一把，重要转折宜主动寻求前辈与正规平台助力。',
    natal: '原局带天乙贵人主人生遇险多有转机缓冲；逢冲破则贵力打折，仍以格局用神为本。',
  },
  羊刃: {
    transit: '落在岁运主刚猛决断与执行力陡升，同时也易急躁争斗、破财或意外跌撞；宜主动体检、运动泄火、慎签对赌。',
    natal: '原局带羊刃主骨气硬、好胜心强；有官杀制刃多成大器，无制且逢冲则防刚极易折。',
  },
  文昌贵人: {
    transit: '落在岁运利考试、考证、进修、写作发表与合同文书，思路清晰度与学习吸收力明显提升。',
    natal: '原局带文昌主聪颖好学、文笔表达与资质积累有优势。',
  },
  禄神: {
    transit: '落在岁运主正职收入、资源实得与行动力落袋增强；忌逢冲刑破禄引发收入中断或健康耗损。',
    natal: '原局禄神主靠自身本事挣得实在供养；最喜稳固得生，最怕孤立无护又逢正冲。',
  },
  华盖: {
    transit: '落在岁运主喜静独思，利于钻研专业、艺术创作、哲学玄学或宗教修心；社交热度略降，宜防孤僻内耗。',
    natal: '原局华盖主悟性高、精神世界独立，偏爱有深度的事与人。',
  },
  空亡: {
    transit: '落在岁运主该柱事项易「先虚后实」或延迟兑现，期待值宜放平；逢合逢冲则「填实」发力。',
    natal: '原局空亡提示该宫位六亲缘分或现实期待略带落差，但也常化为超脱与洞察力；喜忌同参。',
  },
  将星: {
    transit: '落在岁运利牵头担纲、带团队、立权威与考评出头，宜顺势承担核心职责。',
    natal: '原局将星主骨子里带统筹气场与不甘人后的领导潜质。',
  },
  孤辰: {
    transit: '落在岁运主独立感与心理距离拉大，适合独处深耕，感情上多一点主动表达更融洽。',
    natal: '原局带孤辰主重个人空间、独立自处能力强。',
  },
  寡宿: {
    transit: '落在岁运主内心易生寂寥或与亲近之人步调不一，多沟通少闷在心里。',
    natal: '原局带寡宿主感情里重精神契合，不爱流于表面的热闹。',
  },
  红鸾: {
    transit: '落在岁运主喜庆人缘、婚恋契机或添丁置业等欢欣事项升温。',
    natal: '原局带红鸾主气质讨喜、人缘亲和，利婚恋与审美事业。',
  },
  天喜: {
    transit: '落在岁运主情绪明亮、喜事临门或化解积郁，利聚会、婚庆与合作破冰。',
    natal: '原局天喜主性格开朗豁达、遇事多留乐观余地。',
  },
  劫煞: {
    transit: '落在岁运防突发破耗、计划被打断或急躁误事；若为喜神受用则主雷厉风行、敢搏大局。',
    natal: '原局劫煞主处事敏锐果敢、临机应变快，忌与七杀羊刃叠冲无制。',
  },
  亡神: {
    transit: '落在岁运易心神劳碌、卷入复杂博弈或信息误差；重要决策宜多方核实留痕。',
    natal: '原局亡神主城府思虑深，善谋划但也易精神紧绷。',
  },
  灾煞: {
    transit: '落在岁运宜留意出行安全、运动防护与情绪克制，避免高风险冒险。',
    natal: '原局灾煞多提示行事谨防突发意外，宜以稳健习惯与保险缓冲。',
  },
  词馆: {
    transit: '落在岁运利文书、答辩、演讲、作品发表与学术资质晋升。',
    natal: '原局带词馆主文字表达与专业论述天赋突出。',
  },
  学堂: {
    transit: '落在岁运利进修培训、职称考核与名师指点。',
    natal: '原局学堂主悟性好、易在专业领域持续积累口碑。',
  },
  太极贵人: {
    transit: '落在岁运主直觉感悟增强，利于复盘规划、研究规律或接触传统文化。',
    natal: '原局太极贵人主善究根理、做事有始有终。',
  },
  阴阳差错: {
    transit: '落在岁运易在亲密关系、家庭沟通或合作预期上出现微妙错位，坦诚对齐预期最关键。',
    natal: '原局带阴阳差错提示婚恋与婆媳/岳家沟通需多一分耐心与包容，勿急下定论。',
  },
};

const NA_YIN_EL_MAP: Record<string, ShortElement> = {
  木: 'wood',
  火: 'fire',
  土: 'earth',
  金: 'metal',
  水: 'water',
};

const EL_GENERATES: Record<ShortElement, ShortElement> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

const EL_CONTROLS: Record<ShortElement, ShortElement> = {
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
  metal: 'wood',
};

const TEN_GOD_PARTY: Record<string, 'same' | 'opp' | 'self'> = {
  日主: 'self',
  比肩: 'same',
  劫财: 'same',
  偏印: 'same',
  正印: 'same',
  食神: 'opp',
  伤官: 'opp',
  偏财: 'opp',
  正财: 'opp',
  七杀: 'opp',
  正官: 'opp',
};

function gejuInteractionNote(geju: GejuAnalysis | null, tenGod: string, isEn: boolean): string | undefined {
  if (!geju || !tenGod || tenGod === '日主') return undefined;
  const gName = geju.primary.name;
  const map: Array<{ match: RegExp; god: string; zh: string; en: string }> = [
    { match: /正官格/, god: '伤官', zh: `本盘立「${gName}」，再见伤官易成「伤官见官」，防职场口舌、规矩冲突；有财星通关则缓。`, en: `Pattern is ${geju.primary.nameEn}; Hurting Officer risks clashing Direct Officer unless bridged by Wealth.` },
    { match: /正官格/, god: '正财', zh: `本盘立「${gName}」，正财生官相神得力，利踏实积累并托举职位与信用。`, en: `Pattern is ${geju.primary.nameEn}; Direct Wealth supports Officer, strengthening career standing.` },
    { match: /正官格/, god: '偏财', zh: `本盘立「${gName}」，偏财生官可扩资源渠道，提升格局承载力。`, en: `Pattern is ${geju.primary.nameEn}; Indirect Wealth feeds Officer and expands scope.` },
    { match: /七杀格|偏官格/, god: '食神', zh: `本盘立「${gName}」，食神制杀大为有情，能将压力与竞争转化为实权与专业声望。`, en: `Pattern is ${geju.primary.nameEn}; Eating God tames Seven Killings into decisive authority.` },
    { match: /七杀格|偏官格/, god: '正印', zh: `本盘立「${gName}」，正印化杀（杀印相生），利借平台、资质与贵人承压晋升。`, en: `Pattern is ${geju.primary.nameEn}; Direct Resource transforms pressure into credentials & support.` },
    { match: /七杀格|偏官格/, god: '偏财', zh: `本盘立「${gName}」，财党七杀易加重外部压力，须兼看身强与印食护佑。`, en: `Pattern is ${geju.primary.nameEn}; Wealth fuels Seven Killings, raising external pressure.` },
    { match: /偏财格|正财格/, god: '劫财', zh: `本盘立「${gName}」，劫财为格之忌神（劫财夺财），无官杀制伏则须防合伙分利与资金外耗。`, en: `Pattern is ${geju.primary.nameEn}; Rob Wealth competes directly with Wealth — guard capital & splits.` },
    { match: /偏财格|正财格/, god: '比肩', zh: `本盘立「${gName}」，比肩分财；身弱可借力担财，身强则防争利与意外破耗。`, en: `Pattern is ${geju.primary.nameEn}; Friend shares Wealth — helpful if weak, competitive if strong.` },
    { match: /偏财格|正财格/, god: '食神', zh: `本盘立「${gName}」，食神生财源头活水，利靠专业作品或服务持续扩大收益。`, en: `Pattern is ${geju.primary.nameEn}; Eating God feeds Wealth, creating sustainable output.` },
    { match: /食神格/, god: '偏印', zh: `本盘立「${gName}」，偏印克食易触发「枭神夺食」，谨防节奏中断、心情低落或健康起伏。`, en: `Pattern is ${geju.primary.nameEn}; Indirect Resource blocks Eating God — guard pacing & mood.` },
    { match: /伤官格/, god: '正官', zh: `本盘立「${gName}」，逢正官易生「伤官见官」冲突，忌硬顶规矩与权威，宜先以财星疏通。`, en: `Pattern is ${geju.primary.nameEn}; Direct Officer triggers friction with Hurting Officer — bridge via Wealth.` },
    { match: /伤官格/, god: '正印', zh: `本盘立「${gName}」，伤官佩印贵气增显，收锋芒于学识资质，利高阶专业跃升。`, en: `Pattern is ${geju.primary.nameEn}; Resource refines Hurting Officer into scholarly prestige.` },
    { match: /建禄格|月劫格/, god: '正官', zh: `本盘立「${gName}」，禄劫最喜正官立规成格，能将一身冲劲约束为事业建树。`, en: `Pattern is ${geju.primary.nameEn}; Direct Officer disciplines strong self-energy into career gains.` },
    { match: /建禄格|月劫格/, god: '七杀', zh: `本盘立「${gName}」，逢七杀（有食制更佳）可激发出担当与突破力。`, en: `Pattern is ${geju.primary.nameEn}; Seven Killings channels strong self-energy into breakthroughs.` },
    { match: /建禄格|月劫格/, god: '劫财', zh: `本盘立「${gName}」，再见劫财则比劫愈盛，最需官杀制比或食伤泄秀生财。`, en: `Pattern is ${geju.primary.nameEn}; more Rob Wealth heightens rivalry — seek Officer or Output.` },
  ];
  const hit = map.find((m) => m.match.test(gName) && m.god === tenGod);
  return hit ? (isEn ? hit.en : hit.zh) : undefined;
}

function climateNote(monthBranchKey: string, colElList: ShortElement[], isEn: boolean): string | undefined {
  const isWinter = monthBranchKey === 'haiEarthly' || monthBranchKey === 'ziEarthly' || monthBranchKey === 'chouEarthly';
  const isSummer = monthBranchKey === 'siEarthly' || monthBranchKey === 'wuEarthly' || monthBranchKey === 'weiEarthly';
  if (isWinter && colElList.includes('fire')) {
    return isEn
      ? 'Climate bonus: Winter chart receives warming Fire energy.'
      : '调候加分：冬月生盘寒重，此柱带火气暖局，体感与机会往往更舒展。';
  }
  if (isSummer && colElList.includes('water')) {
    return isEn
      ? 'Climate bonus: Summer chart receives cooling Water energy.'
      : '调候加分：夏月生盘燥热，此柱带水气润局，能降温解压、理顺秩序。';
  }
  return undefined;
}

function palaceHitHint(otherKeys: string[], isEn: boolean): string {
  const hits: string[] = [];
  if (otherKeys.includes('year')) hits.push(isEn ? 'Year (elders/backdrop)' : '年柱（祖业长辈/外部环境）');
  if (otherKeys.includes('month')) hits.push(isEn ? 'Month (career/platform)' : '月柱（事业平台/核心格局）');
  if (otherKeys.includes('day')) hits.push(isEn ? 'Day (spouse/self)' : '日柱（夫妻宫/自身状态）');
  if (otherKeys.includes('hour')) hits.push(isEn ? 'Hour (children/legacy)' : '时柱（子女晚年/副业产出）');
  if (otherKeys.includes('decadal')) hits.push(isEn ? 'Luck Pillar' : '大运（十年主线）');
  if (otherKeys.includes('yearly')) hits.push(isEn ? 'Annual Pillar' : '流年（当年事件）');
  if (otherKeys.includes('monthly')) hits.push(isEn ? 'Monthly Pillar' : '流月（当月节奏）');
  return hits.join(isEn ? ', ' : '、');
}

function classifyInteractionTone(typeKey: string): RefLinkItem['tone'] {
  if (typeKey === 'suiYunBingLin' || typeKey === 'tianKeDiChong') return 'special';
  if (typeKey.includes('Clash')) return 'clash';
  if (typeKey.includes('Combine') || typeKey.includes('Triple') || typeKey.includes('Directional')) return 'combine';
  return 'harm';
}

function interactionShortTag(it: Interaction, isEn: boolean): string {
  const mapZh: Record<string, string> = {
    suiYunBingLin: '岁运并临',
    tianKeDiChong: '天克地冲',
    stemCombine: '天干合',
    stemClash: '天干冲',
    branchSixCombine: '六合',
    branchHalfCombine: '半合',
    branchTripleCombine: '三合',
    branchDirectionalCombine: '三会',
    branchClash: '六冲',
    branchHarm: '六害',
    branchBreak: '六破',
    branchPunishment: '相刑',
    branchSelfPunishment: '自刑',
    branchHiddenCombine: '暗合',
  };
  const mapEn: Record<string, string> = {
    suiYunBingLin: 'Same Luck/Yr',
    tianKeDiChong: 'Full Clash',
    stemCombine: 'Stem 合',
    stemClash: 'Stem 冲',
    branchSixCombine: '6-Combine',
    branchHalfCombine: 'Half-Comb',
    branchTripleCombine: '3-Combine',
    branchDirectionalCombine: 'Seasonal',
    branchClash: 'Clash',
    branchHarm: 'Harm',
    branchBreak: 'Break',
    branchPunishment: 'Punish',
    branchSelfPunishment: 'Self-Pun.',
    branchHiddenCombine: 'Hidden',
  };
  return isEn ? mapEn[it.typeKey] || it.type : mapZh[it.typeKey] || it.type;
}

function interactionMeaning(it: Interaction, otherKeys: string[], isEn: boolean): string {
  const palaceStr = palaceHitHint(otherKeys, isEn);
  if (it.typeKey === 'suiYunBingLin') {
    return isEn
      ? 'Luck & Annual pillars match — major amplification of that pillar’s Ten God & palace themes.'
      : '大运与流年干支完全重叠，该柱十神与宫位事项显著放大，顺逆皆易见分水岭。';
  }
  if (it.typeKey === 'tianKeDiChong') {
    return isEn
      ? `Both stem and branch clash ${palaceStr} — strong restructuring energy; keep buffers.`
      : `天干地支同时冲克${palaceStr}，属强变动信号，宜主动调整布局、留足缓冲。`;
  }
  if (it.typeKey.includes('Clash')) {
    return isEn
      ? `Activates / shakes ${palaceStr} — movement, change, or tension.`
      : `冲动${palaceStr}，多主变动、调整、搬迁或观点碰撞。`;
  }
  if (it.typeKey.includes('Combine') || it.typeKey.includes('Triple') || it.typeKey.includes('Directional')) {
    return isEn
      ? `Links / binds with ${palaceStr} — cooperation, ties, or energy shift.`
      : `牵合${palaceStr}，多主合作结缘、牵绊落地或五行力量向合化方向集中。`;
  }
  return isEn
    ? `Creates subtle friction with ${palaceStr} — mind hidden details and communication.`
    : `与${palaceStr}生刑害破，易有隐性摩擦、计划微折或细节误会，宜留余地。`;
}

function naYinRelation(srcNy: string, dstNy: string, dstLabel: string, isEn: boolean): string | null {
  const sEl = NA_YIN_EL_MAP[srcNy.slice(-1)];
  const dEl = NA_YIN_EL_MAP[dstNy.slice(-1)];
  if (!sEl || !dEl) return null;
  if (sEl === dEl) {
    return isEn
      ? `Same NaYin element (${fmtElShort(sEl, true)}) as ${dstLabel} (${dstNy}) — resonant tone.`
      : `与${dstLabel}「${dstNy}」纳音同气（同属${EL_LABEL[sEl]}），气质相投、同频助推。`;
  }
  if (EL_GENERATES[sEl] === dEl) {
    return isEn
      ? `Feeds ${dstLabel} (${dstNy}): ${fmtElShort(sEl, true)} → ${fmtElShort(dEl, true)} — supportive.`
      : `生扶${dstLabel}「${dstNy}」（${EL_LABEL[sEl]}生${EL_LABEL[dEl]}），带滋养与托举之象。`;
  }
  if (EL_GENERATES[dEl] === sEl) {
    return isEn
      ? `Supported by ${dstLabel} (${dstNy}): ${fmtElShort(dEl, true)} → ${fmtElShort(sEl, true)}.`
      : `得${dstLabel}「${dstNy}」相生（${EL_LABEL[dEl]}生${EL_LABEL[sEl]}），易获环境承接。`;
  }
  if (EL_CONTROLS[sEl] === dEl) {
    return isEn
      ? `Controls ${dstLabel} (${dstNy}): ${fmtElShort(sEl, true)} ⚔ ${fmtElShort(dEl, true)} — assertive.`
      : `克制${dstLabel}「${dstNy}」（${EL_LABEL[sEl]}克${EL_LABEL[dEl]}），推进力强但需防偏硬。`;
  }
  return isEn
    ? `Checked by ${dstLabel} (${dstNy}): ${fmtElShort(dEl, true)} ⚔ ${fmtElShort(sEl, true)} — pressure/restraint.`
    : `受${dstLabel}「${dstNy}」所克（${EL_LABEL[dEl]}克${EL_LABEL[sEl]}），略感约束磨砺。`;
}

export function buildRefChartInsight(input: RefInsightInput): RefChartInsight {
  const { chart, geju, natalCols, auxCols, col, kind, termKey, subRole, hiddenStem, isEn } = input;
  const bucket = getSlotBucket(col);
  const colLabelDisp = isEn ? fmtPillarLabel(col.label, true) : col.label;
  const gz = `${col.stem}${col.branch}`;
  const isTransit = bucket === 'decadal' || bucket === 'yearly' || bucket === 'monthly';
  const dmStrength = chart.fiveElements.strengthKey;
  const samePct = chart.fiveElements.samePartyScore.toFixed(1);
  const strengthText = isEn ? fmtBaziTerm(chart.fiveElements.strength, true) : chart.fiveElements.strength;
  const stemEl = EL_SHORT[heavenlyStems[col.stemKey].fiveElement];
  const branchEl = EL_SHORT[earthlyBranches[col.branchKey].fiveElement];
  const monthBranchKey = chart.pillars.month.branchKey;
  const favEls = chart.fiveElements.favorableElements;
  const colEls: ShortElement[] = [stemEl, branchEl];
  const climate = climateNote(monthBranchKey, colEls, isEn);

  // Build pillar nodes for live linkage targeting THIS column
  const allCols = [...natalCols, ...auxCols.filter((a) => !natalCols.some((n) => n.key === a.key))];
  const seenKeys = new Set<string>();
  const nodes: PillarNode[] = [];
  for (const item of allCols) {
    if (seenKeys.has(item.key)) continue;
    seenKeys.add(item.key);
    nodes.push({
      key: item.key,
      label: isEn ? fmtPillarLabel(item.label, true) : item.label,
      stemKey: item.stemKey,
      branchKey: item.branchKey,
    });
  }
  const INTER_PRIORITY: Record<string, number> = {
    suiYunBingLin: 100,
    tianKeDiChong: 95,
    branchClash: 85,
    branchTripleCombine: 80,
    branchDirectionalCombine: 78,
    branchSixCombine: 74,
    stemClash: 68,
    stemCombine: 65,
    branchHalfCombine: 55,
    branchPunishment: 45,
    branchSelfPunishment: 42,
    branchHarm: 35,
    branchBreak: 30,
    branchHiddenCombine: 20,
  };

  const allInteractions = detectInteractions(nodes);
  const myInteractions = allInteractions
    .filter((it) => it.pillars.includes(col.key))
    .sort((a, b) => (INTER_PRIORITY[b.typeKey] ?? 10) - (INTER_PRIORITY[a.typeKey] ?? 10))
    .slice(0, 6);

  const links: RefLinkItem[] = myInteractions.map((it, idx) => {
    const otherKeys = it.pillars.filter((pk) => pk !== col.key);
    return {
      id: `${it.typeKey}_${idx}_${it.pillars.join('-')}`,
      tag: interactionShortTag(it, isEn),
      tone: classifyInteractionTone(it.typeKey),
      desc: fmtInteractionDesc(it.description, isEn),
      meaning: interactionMeaning(it, otherKeys, isEn),
    };
  });

  // Same Ten God distribution across chart (natal + active transits)
  let presenceText: string | undefined;
  let placementText = '';
  let verdictLabel = isEn ? 'Reference' : '辅参';
  let verdictTone: RefVerdictTone = 'neutral';
  let favorabilityText = '';
  let gejuLinkText: string | undefined;
  let actionTip = '';

  if (kind === 'tenGod') {
    const isHidden = subRole === '藏干';
    const basePlacement = (isEn ? TEN_GOD_PLACEMENT_EN : TEN_GOD_PLACEMENT_ZH)[termKey]?.[bucket]
      ?? (isEn ? `Located in ${SLOT_PALACE_EN[bucket]}.` : `落于${SLOT_PALACE_ZH[bucket]}。`);
    placementText = isHidden
      ? isEn
        ? `Hidden in branch (${hiddenStem || col.branch}) · ${basePlacement}`
        : `藏于地支（${hiddenStem || col.branch}）· 多主内在倾向与伏机：${basePlacement}`
      : isEn
        ? `Manifest on stem · ${basePlacement}`
        : `显透天干 · 主外在显象与直接应事：${basePlacement}`;

    const party = TEN_GOD_PARTY[termKey] ?? 'opp';
    const targetEl = isHidden && hiddenStem
      ? (() => {
          const hsObj = col.hiddenStems.find((h) => h.heavenlyStem === hiddenStem);
          return hsObj ? EL_SHORT[hsObj.elementKey] : branchEl;
        })()
      : stemEl;
    const targetElZh = EL_LABEL[targetEl];
    const targetElEn = fmtElShort(targetEl, true);
    const inFav = favEls.includes(targetElZh);

    if (termKey === '日主') {
      verdictLabel = isEn ? 'Core Origin' : '命盘原点';
      verdictTone = 'neutral';
      favorabilityText = isEn
        ? `Current balance: ${strengthText} (Same party ${samePct}%). Favorable ref: ${favEls.map((e) => fmtBaziTerm(e, true)).join(', ') || 'Balanced'}.`
        : `本盘当前定性：${strengthText}（同党 ${samePct}%），五行喜用参考：${favEls.join('、') || '中和'}。`;
    } else if (dmStrength === 'strong') {
      if (party === 'same') {
        verdictLabel = isEn ? 'Caution · Over-Strong' : '偏忌 · 过旺需泄制';
        verdictTone = 'warn';
        favorabilityText = isEn
          ? `Day Master is strong (${samePct}%). Adding ${targetElEn} (${fmtBaziTerm(termKey, true)}) pushes excess — guard overconfidence, rivalry, or capital drain.`
          : `本盘日主${strengthText}（同党 ${samePct}%），再遇${targetElZh}性「${termKey}」助身，容易旺而无制；需借官杀约束或食伤泄秀。`;
      } else {
        verdictLabel = inFav
          ? (isEn ? 'Favorable · Outlet' : '偏喜 · 宣泄平衡')
          : (isEn ? 'Helpful · Balance' : '偏喜 · 异党调平');
        verdictTone = 'good';
        favorabilityText = isEn
          ? `Day Master is strong (${samePct}%). ${targetElEn} (${fmtBaziTerm(termKey, true)}) usefully releases or checks excess energy.`
          : `本盘日主${strengthText}（同党 ${samePct}%），此「${termKey}」（${targetElZh}）属异党泄耗克制，正合疏导旺气、承接财官之用。`;
      }
    } else if (dmStrength === 'weak') {
      if (party === 'same') {
        verdictLabel = isEn ? 'Favorable · Support' : '偏喜 · 帮身扶气';
        verdictTone = 'good';
        favorabilityText = isEn
          ? `Day Master is weak (${samePct}%). ${targetElEn} (${fmtBaziTerm(termKey, true)}) adds timely backing and resilience.`
          : `本盘日主${strengthText}（同党 ${samePct}%），此「${termKey}」（${targetElZh}）属同党帮扶，能补足承压底气、助你担起财官。`;
      } else {
        verdictLabel = isEn ? 'Caution · Draining' : '偏忌 · 泄耗承压';
        verdictTone = 'warn';
        favorabilityText = isEn
          ? `Day Master is weak (${samePct}%). Extra ${targetElEn} (${fmtBaziTerm(termKey, true)}) increases load — lean on allies, mentors, and pacing.`
          : `本盘日主${strengthText}（同党 ${samePct}%），再逢${targetElZh}性「${termKey}」泄耗或克制，负担感易升；宜借印比平台护身、量力而行。`;
      }
    } else {
      verdictLabel = inFav ? (isEn ? 'Lean Favorable' : '中性偏喜') : (isEn ? 'Context-Dependent' : '视组合定喜忌');
      verdictTone = inFav ? 'good' : 'neutral';
      favorabilityText = isEn
        ? `Day Master is balanced (${samePct}%). Favorable ref: ${favEls.map((e) => fmtBaziTerm(e, true)).join(', ') || 'Balanced'}. Judge alongside live interactions below.`
        : `本盘日主${strengthText}（同党 ${samePct}%），喜用参考：${favEls.join('、') || '中和'}；此星吉凶高度依赖下方与原局、岁运的合冲联动。`;
    }

    if (climate) favorabilityText = `${favorabilityText} ${climate}`;
    gejuLinkText = gejuInteractionNote(geju, termKey, isEn);

    // Count occurrences of this Ten God across natal + active transit pillars
    const spots: string[] = [];
    for (const c of natalCols) {
      const cName = isEn ? fmtPillarLabel(c.label, true) : c.label;
      if (c.tenGod === termKey) spots.push(isEn ? `${cName} stem` : `${cName}干`);
      if (c.hiddenStems.some((h) => h.tenGod === termKey)) spots.push(isEn ? `${cName} hidden` : `${cName}藏`);
    }
    const transitHits: string[] = [];
    for (const c of auxCols) {
      if (c.key === 'shenGong' || c.key === 'mingGong' || c.key === 'taiYuan') continue;
      if (c.key === col.key && !isHidden) continue;
      const cName = isEn ? fmtPillarLabel(c.label, true) : c.label;
      if (c.tenGod === termKey) transitHits.push(isEn ? `${cName} stem` : `${cName}干`);
    }
    if (spots.length || transitHits.length) {
      const allSpots = [...spots, ...transitHits];
      const dupNote = allSpots.length >= 2
        ? isEn
          ? ' — repeated presence amplifies this theme.'
          : '，叠见放大该星议题。'
        : '';
      presenceText = isEn
        ? `Also appears at ${allSpots.join(', ')}${dupNote}`
        : `另见于 ${allSpots.join('、')}${dupNote}`;
    } else {
      presenceText = isEn
        ? 'No duplicate appearance in the 4 natal pillars (distinct trigger).'
        : '原局四柱未见同星透藏，属独立显发信号。';
    }

    const firstHit = myInteractions[0];
    const hitPalace = firstHit ? palaceHitHint(firstHit.pillars.filter((pk) => pk !== col.key), isEn) : '';
    if (verdictTone === 'warn') {
      actionTip = isEn
        ? `Action tip: ${isTransit ? 'Pace commitments' : 'Build guardrails around'} ${fmtBaziTerm(termKey, true)} themes${hitPalace ? `, especially where linked to ${hitPalace}` : ''}.`
        : `实务提示：${isTransit ? '此阶段' : '原局此位'}对「${termKey}」宜偏稳健风控${hitPalace ? `，重点留心其联动到的${hitPalace}` : ''}，遇冲动决策先缓一拍核对边界。`;
    } else if (verdictTone === 'good') {
      actionTip = isEn
        ? `Action tip: Lean into ${fmtBaziTerm(termKey, true)} opportunities${hitPalace ? ` connected to ${hitPalace}` : ''}; put momentum into measurable output.`
        : `实务提示：可顺势放大「${termKey}」的积极面向${hitPalace ? `，尤其把握其联动到的${hitPalace}` : ''}，把机会落到实际成果与契约上。`;
    } else {
      actionTip = isEn
        ? `Action tip: Read this ${colLabelDisp} (${gz}) together with the live interactions below and overall Monthly Command.`
        : `实务提示：${colLabelDisp}（${gz}）之吉凶非单字可定，请结合下方干支联动与本盘格局喜忌综合落判。`;
    }
  } else if (kind === 'shenSha') {
    const entry = SHENSHA_TIPS_ZH[termKey];
    placementText = isEn
      ? `Placed on ${SLOT_PALACE_EN[bucket]} (${gz}). Auxiliary stars refine tone and event flavor.`
      : `落于${SLOT_PALACE_ZH[bucket].replace('（', `（${gz} · `)}。${entry ? (isTransit ? entry.transit : entry.natal) : '神煞属辅参之象，落在原局定一生偏性，落在岁运主对应阶段的事件触发色彩。'}`;
    verdictLabel = isTransit ? (isEn ? 'Transit Cue' : '岁运触发象') : (isEn ? 'Natal Cue' : '原局辅参象');
    verdictTone = 'neutral';
    favorabilityText = isEn
      ? `Read alongside pillar stem/branch element (${fmtElShort(stemEl, true)}/${fmtElShort(branchEl, true)}) and ${strengthText} (${samePct}%).${climate ? ` ${climate}` : ''}`
      : `须随所附柱位（${EL_LABEL[stemEl]}${EL_LABEL[branchEl]}）喜忌而变：本盘${strengthText}（同党 ${samePct}%），喜神所临之神煞多显助力，忌神所临则防过犹不及。${climate ? ` ${climate}` : ''}`;
    actionTip = isEn
      ? 'Action tip: Never judge fortune by a single auxiliary star — check Pattern and clashes below first.'
      : '实务提示：勿以单颗神煞直断吉凶；若同柱同时逢下方冲刑，则该神煞象意更易显化为具体事件。';
  } else if (kind === 'changSheng') {
    const isSelf = subRole === '自坐';
    placementText = isSelf
      ? isEn
        ? `Self-sitting stage of ${colLabelDisp} (${col.stem} over ${col.branch}) — reflects whether this pillar’s own stem has real root support.`
        : `${colLabelDisp}「自坐」看本柱天干${col.stem}坐在地支${col.branch}上的底气：生旺（长生/临官/帝旺）说明此柱根稳力足；死绝墓说明天干偏虚、气势易被支下牵制。`
      : isEn
        ? `Day Master (${chart.dayMaster}) growth stage over ${colLabelDisp} branch ${col.branch} — gauges vitality & resilience during this ${isTransit ? 'cycle' : 'life domain'}.`
        : `「星运」看日主${chart.dayMaster}在${colLabelDisp}地支${col.branch}的气数旺衰：${isTransit ? '此阶段能量舒张还是内收，可配合干支喜忌判断抗压度。' : `对应${SLOT_PALACE_ZH[bucket]}的根气支撑强弱。`}`;
    const strongStages = new Set(['长生', '冠带', '临官', '帝旺']);
    const lowStages = new Set(['病', '死', '墓', '绝']);
    if (strongStages.has(termKey)) {
      verdictLabel = dmStrength === 'strong' ? (isEn ? 'Strong · Mind Excess' : '气旺 · 防过刚') : (isEn ? 'Vibrant Support' : '气旺 · 得助');
      verdictTone = dmStrength === 'strong' ? 'neutral' : 'good';
    } else if (lowStages.has(termKey)) {
      verdictLabel = dmStrength === 'strong' ? (isEn ? 'Grounded / Restrained' : '气收 · 宜敛藏') : (isEn ? 'Low Energy · Pace' : '气弱 · 宜蓄养');
      verdictTone = dmStrength === 'weak' ? 'warn' : 'neutral';
    } else {
      verdictLabel = isEn ? 'Transitional' : '过渡蓄势';
      verdictTone = 'neutral';
    }
    favorabilityText = isEn
      ? `Chart balance is ${strengthText} (${samePct}%). Growth stage modifies strength — it does not override Pattern.`
      : `本盘定性为${strengthText}（同党 ${samePct}%）。十二长生用以辨气势盛衰与根基虚实，不单独逆转格局喜忌。`;
    actionTip = isEn
      ? 'Action tip: Watch whether this branch clashes or combines with the natal pillars below.'
      : '实务提示：若该柱地支同时被下方合冲刑破，长生旺衰状态亦会随合化或冲动而发生动态转化。';
  } else {
    // naYin
    placementText = isEn
      ? `${colLabelDisp} (${gz}) carries NaYin "${fmtBaziTerm(termKey, true)}", coloring temperament and environmental texture in ${SLOT_PALACE_EN[bucket]}.`
      : `${colLabelDisp}（${gz}）纳音「${termKey}」，落于${SLOT_PALACE_ZH[bucket]}，作气象音韵与行止风格辅参。`;
    const dayCol = natalCols.find((n) => n.key === 'day');
    const yearCol = natalCols.find((n) => n.key === 'year');
    const rels: string[] = [];
    if (dayCol && dayCol.key !== col.key) {
      const r = naYinRelation(termKey, dayCol.naYin, isEn ? 'Day NaYin' : '日柱纳音', isEn);
      if (r) rels.push(r);
    }
    if (yearCol && yearCol.key !== col.key) {
      const r = naYinRelation(termKey, yearCol.naYin, isEn ? 'Year NaYin' : '年柱纳音', isEn);
      if (r) rels.push(r);
    }
    favorabilityText = rels.join(isEn ? ' ' : '') || (isEn ? 'Compare with Day and Year NaYin as secondary context.' : '纳音重在对比日柱、年柱纳音生克，作环境与性情辅助参考。');
    verdictLabel = isEn ? 'NaYin Texture' : '纳音辅参';
    verdictTone = 'neutral';
    actionTip = isEn
      ? 'Action tip: Classic NaYin complements ZiPing stem-branch analysis — weigh live interactions below first.'
      : '实务提示：子平法以正五行十神与月令格局为主，纳音生克多用来体察外在氛围、气场兼容与古籍象喻。';
  }

  return {
    scopeTitle: isEn
      ? `${colLabelDisp} (${gz}) · Live Chart Linkage`
      : `${colLabelDisp}（${gz}）· 本盘落位与联动`,
    verdictLabel,
    verdictTone,
    placementText,
    favorabilityText,
    gejuLinkText,
    presenceText,
    links,
    actionTip,
  };
}
