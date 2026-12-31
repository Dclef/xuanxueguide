/**
 * 奇门遁甲 · 十干克应、八门九星八神释义与站内古籍索引
 * 数据依据站内《奇门遁甲秘笈大全》《奇门法窍》《奇门遁甲专业知识》整理。
 */

export type QmVerdict = 'auspicious' | 'mixed' | 'inauspicious';

export interface StemResponse {
  name: string;
  nameEn: string;
  verdict: QmVerdict;
  summary: string;
  summaryEn: string;
}

export interface EntityMeta {
  zh: string;
  short: string;
  en: string;
  element: '木' | '火' | '土' | '金' | '水';
  nature: QmVerdict;
  meaning: string;
  meaningEn: string;
}

export interface ClassicRef {
  title: string;
  titleEn: string;
  href: string;
  note: string;
  noteEn: string;
}

export const QIMEN_CLASSICS: ClassicRef[] = [
  {
    title: '《奇门遁甲专业知识》· 定局概说',
    titleEn: 'Qimen Primer · Ju Determination',
    href: '/docs/奇门遁甲专业知识/001第一讲 定局概说',
    note: '阴阳二遁、二十四节气三元局数总表与拆补定局原则。',
    noteEn: 'Yin/Yang Dun tables, 24 solar terms, and ChaiBu yuan rules.',
  },
  {
    title: '《奇门遁甲专业知识》· 奇门诸格',
    titleEn: 'Qimen Primer · Classic Patterns',
    href: '/docs/奇门遁甲专业知识/008第八讲 奇门诸格',
    note: '青龙返首、飞鸟跌穴、三奇得使、九遁、六仪击刑与五不遇时。',
    noteEn: 'Auspicious formations (Nine Escapes, Return of Dragon) and taboos.',
  },
  {
    title: '《奇门遁甲专业知识》· 八门九星八神含义',
    titleEn: 'Qimen Primer · Gates, Stars & Spirits',
    href: '/docs/奇门遁甲专业知识/007第七讲 八门、九星、八神含义',
    note: '人事八门、天时九星与暗助八神的象征取类。',
    noteEn: 'Core symbolism of the 8 Gates, 9 Stars, and 8 Spirits.',
  },
  {
    title: '《奇门遁甲专业知识》· 吉凶断要',
    titleEn: 'Qimen Primer · Judgment Essentials',
    href: '/docs/奇门遁甲专业知识/009第九讲 奇门吉凶断要',
    note: '主客动静、宫位生克与吉凶轻重权衡方法。',
    noteEn: 'Host/guest dynamics, palace interaction, and verdict weighing.',
  },
  {
    title: '《奇门法窍》· 卷一',
    titleEn: 'QiMen FaQiao · Vol. 1',
    href: '/docs/奇门法窍/001卷一',
    note: '清代锡孟翱编次，辨析起例、星门飞布与临局验案。',
    noteEn: 'Qing dynasty reference clarifying plate rotation and real cases.',
  },
  {
    title: '《奇门遁甲秘笈大全》· 总序',
    titleEn: 'Complete Secret Compendium · Preface',
    href: '/docs/奇门遁甲秘笈大全/000《奇门遁甲秘笈大全》总序',
    note: '明代刘伯温托名汇刻三十卷，站内收录最详之奇门总集。',
    noteEn: '30-volume classical compendium held in the texts archive.',
  },
  {
    title: '《奇门遁甲统宗大全》',
    titleEn: 'TongZong Complete Collection',
    href: '/docs/奇门遁甲统宗大全/',
    note: '传统奇门起例、占验分类与古歌诀汇总。',
    noteEn: 'Traditional casting rules, topical readings, and classic verses.',
  },
  {
    title: '《御定奇门宝鉴》',
    titleEn: 'Imperial Qimen Precious Mirror',
    href: '/docs/御定奇门宝鉴/',
    note: '系统辑录奇门义理、格局与占断条目。',
    noteEn: 'Systematically arranged principles, formations, and readings.',
  },
];

export const QIMEN_STARS: Record<string, EntityMeta> = {
  天蓬: { zh: '天蓬', short: '蓬', en: 'TianPeng', element: '水', nature: 'inauspicious', meaning: '坎水盗星，主冒险、智慧、谋划与暗中变动；得生旺亦利大项目。', meaningEn: 'Kan Water star of risk, strategy, and covert shifts; resourceful when supported.' },
  天任: { zh: '天任', short: '任', en: 'TianRen', element: '土', nature: 'auspicious', meaning: '艮土吉星，主诚恳笃实、地产农事、稳健守成，百事多吉。', meaningEn: 'Gen Earth auspicious star of steadiness, property, and reliability.' },
  天冲: { zh: '天冲', short: '冲', en: 'TianChong', element: '木', nature: 'auspicious', meaning: '震木雷星，主果敢迅捷、开拓行动、武职与出奇制胜。', meaningEn: 'Zhen Wood star of swift action, courage, and breakthrough initiatives.' },
  天辅: { zh: '天辅', short: '辅', en: 'TianFu', element: '木', nature: 'auspicious', meaning: '巽木文星，主学业文化、师长助力、策划沟通与婚嫁和谐。', meaningEn: 'Xun Wood literary star of learning, mentors, planning, and harmony.' },
  天英: { zh: '天英', short: '英', en: 'TianYing', element: '火', nature: 'mixed', meaning: '离火燥星，主名声文书、礼仪展示、急躁易冲动，宜防口舌火患。', meaningEn: 'Li Fire star of fame, documents, and intensity; mind impatience.' },
  天芮: { zh: '天芮', short: '芮', en: 'TianRui', element: '土', nature: 'inauspicious', meaning: '坤土病星，主问题瑕疵、疾厄迟滞、结交学习（常与天禽同宫）。', meaningEn: 'Kun Earth star of flaws, illness, and study (paired with TianQin).' },
  天禽: { zh: '天禽', short: '禽', en: 'TianQin', element: '土', nature: 'auspicious', meaning: '中宫尊星，主中正平和、统筹调解，寄坤二随天芮同行。', meaningEn: 'Center Earth sovereign star of balance, riding with TianRui from Kun-2.' },
  天柱: { zh: '天柱', short: '柱', en: 'TianZhu', element: '金', nature: 'inauspicious', meaning: '兑金肃星，主口才辩论、破旧立新、惊扰阻隔，宜守正少争。', meaningEn: 'Dui Metal star of rhetoric, disruption, and defense.' },
  天心: { zh: '天心', short: '心', en: 'TianXin', element: '金', nature: 'auspicious', meaning: '乾金医星，主领导统筹、医药谋略、决断力强，大吉之星。', meaningEn: 'Qian Metal auspicious star of leadership, medicine, and clear judgment.' },
};

export const QIMEN_GATES: Record<string, EntityMeta> = {
  休门: { zh: '休门', short: '休', en: 'Rest', element: '水', nature: 'auspicious', meaning: '三吉门之一，主贵人提携、调养休整、洽谈婚姻与公私和合。', meaningEn: 'One of three auspicious gates: mentors, recovery, negotiation, harmony.' },
  生门: { zh: '生门', short: '生', en: 'Life', element: '土', nature: 'auspicious', meaning: '三吉门之一，主生机财源、置业求利、创业兴隆与康复。', meaningEn: 'One of three auspicious gates: growth, wealth, property, vitality.' },
  伤门: { zh: '伤门', short: '伤', en: 'Harm', element: '木', nature: 'inauspicious', meaning: '主竞争冲突、车辆运动、追讨捕捉，须防损伤破耗。', meaningEn: 'Competition, vehicles, debt recovery; beware friction or loss.' },
  杜门: { zh: '杜门', short: '杜', en: 'Delusion', element: '木', nature: 'mixed', meaning: '中平偏隐，主闭塞保密、技术专研、躲避隐匿，不利公开求通。', meaningEn: 'Neutral/hidden gate: secrecy, technical focus, sheltering.' },
  景门: { zh: '景门', short: '景', en: 'Scenery', element: '火', nature: 'mixed', meaning: '中平偏文，主信息文书、宣传考试、热闹虚景，防光影不实。', meaningEn: 'Documents, exams, visibility, media; watch for hollow hype.' },
  死门: { zh: '死门', short: '死', en: 'Death', element: '土', nature: 'inauspicious', meaning: '凶门，主停滞终结、执拗难变、阴宅土地，宜结案了断不宜新谋。', meaningEn: 'Stagnation, endings, land/tombs; favor closure over new starts.' },
  惊门: { zh: '惊门', short: '惊', en: 'Fear', element: '金', nature: 'inauspicious', meaning: '凶门，主惊疑口舌、官司律师、声响演说，防虚惊与纠纷。', meaningEn: 'Anxiety, litigation, speech/sound; watch for disputes or alarms.' },
  开门: { zh: '开门', short: '开', en: 'Open', element: '金', nature: 'auspicious', meaning: '三吉门之一，主开创事业、求职见贵、公开透明与顺畅推进。', meaningEn: 'One of three auspicious gates: career openings, visibility, progress.' },
};

export const QIMEN_SPIRITS: Record<string, EntityMeta & { altYang?: string }> = {
  值符: { zh: '值符', short: '符', en: 'ZhiFu', element: '土', nature: 'auspicious', meaning: '八神之首，禀中央土气，主高层贵人、庇护领头，百恶消散。', meaningEn: 'Chief spirit: top patronage, leadership, protection against misfortune.' },
  腾蛇: { zh: '腾蛇', short: '蛇', en: 'Snake', element: '火', nature: 'inauspicious', meaning: '主虚惊缠绕、怪异多变、梦寐纠结与反复拖延。', meaningEn: 'Entanglement, false alarms, restlessness, changeable conditions.' },
  太阴: { zh: '太阴', short: '阴', en: 'Moon', element: '金', nature: 'auspicious', meaning: '阴佑吉神，主暗中相助、细腻策划、女性贵人与密谋成事。', meaningEn: 'Subtle auspicious aid, careful planning, quiet behind-the-scenes help.' },
  六合: { zh: '六合', short: '合', en: 'Six Harmony', element: '木', nature: 'auspicious', meaning: '护卫吉神，主合作签约、婚姻媒介、多方协调与交易顺利。', meaningEn: 'Partnerships, contracts, marriage, mediation, smooth deals.' },
  白虎: { zh: '白虎', short: '虎', en: 'White Tiger', element: '金', nature: 'inauspicious', altYang: '勾陈', meaning: '刚猛凶神（古法阳遁亦称勾陈），主阻隔压力、病伤争斗与果决雷厉。', meaningEn: 'Fierce force (GouChen in classical Yang Dun): pressure, injury, sharp obstacles.' },
  玄武: { zh: '玄武', short: '玄', en: 'Black Tortoise', element: '水', nature: 'inauspicious', altYang: '朱雀', meaning: '阴私之神（古法阳遁亦称朱雀），主信息模糊、失窃口舌与暗昧不明。', meaningEn: 'Ambiguity/theft (ZhuQue in classical Yang Dun): hidden motives, rumor, loss.' },
  九地: { zh: '九地', short: '地', en: 'Nine Earth', element: '土', nature: 'auspicious', meaning: '柔顺潜藏，主稳扎稳打、蓄力防守、地产长线与静待时机。', meaningEn: 'Steadiness, defense, grounding, long-term patience, real estate.' },
  九天: { zh: '九天', short: '天', en: 'Nine Heaven', element: '金', nature: 'auspicious', meaning: '刚健高远，主进取远行、拓展扬名、主动出击与高瞻远瞩。', meaningEn: 'Expansion, travel, boldness, visibility, proactive momentum.' },
};

/** 十干克应（天盘干 + 地盘干，全 81 组） */
export const STEM_RESPONSES: Record<string, StemResponse> = {
  // 戊
  戊戊: { name: '伏吟', nameEn: 'FuYin (Still)', verdict: 'mixed', summary: '凡事闭塞停滞，宜守静待机，忌盲动。', summaryEn: 'Stagnant and quiet; hold position rather than forcing action.' },
  戊乙: { name: '青龙和会', nameEn: 'Dragon Harmony', verdict: 'auspicious', summary: '门吉事吉，门凶事凶；利合作统筹。', summaryEn: 'Favorable with good gates; supports cooperative plans.' },
  戊丙: { name: '青龙返首', nameEn: 'Dragon Returns', verdict: 'auspicious', summary: '大吉之格，百事可为；若遇击刑、门迫则吉事反凶。', summaryEn: 'Top auspicious formation unless afflicted by punishment or pressed gate.' },
  戊丁: { name: '青龙耀明', nameEn: 'Dragon Shines', verdict: 'auspicious', summary: '利谒贵求名、文书推进，忌入墓受迫。', summaryEn: 'Good for seeking patrons and recognition; avoid grave or oppression.' },
  戊己: { name: '贵人入狱', nameEn: 'Noble Imprisoned', verdict: 'inauspicious', summary: '公私皆不利，资金与事务易受困阻。', summaryEn: 'Unfavorable publicly and privately; plans get trapped.' },
  戊庚: { name: '值符飞宫', nameEn: 'Chief Leaves Palace', verdict: 'inauspicious', summary: '吉事不吉，凶事更凶，主变动移位、难稳。', summaryEn: 'Disruptive displacement; favors change of place over staying put.' },
  戊辛: { name: '青龙折足', nameEn: 'Dragon Injured Foot', verdict: 'inauspicious', summary: '吉门有生助尚可勉强，凶门招灾失财足疾。', summaryEn: 'Setback and expense; tolerable only with strong supportive gates.' },
  戊壬: { name: '青龙入天牢', nameEn: 'Dragon in Sky Prison', verdict: 'inauspicious', summary: '阴阳皆不利，事务拖延受制。', summaryEn: 'Restricted and delayed for all sides.' },
  戊癸: { name: '青龙华盖', nameEn: 'Dragon Canopy', verdict: 'mixed', summary: '吉门招福，凶门多灾，宜借贵势化阻。', summaryEn: 'Mixed; auspicious gates bring reward, ill gates bring trouble.' },

  // 乙
  乙戊: { name: '阴害阳门', nameEn: 'Yin Harms Yang', verdict: 'mixed', summary: '利阴不利阳，门逢凶则破财伤人。', summaryEn: 'Favors quiet or yin matters; harsh gates bring expense.' },
  乙乙: { name: '日奇伏吟', nameEn: 'Yi FuYin', verdict: 'mixed', summary: '宜静守安常，不宜求名逐利。', summaryEn: 'Stay steady and modest; avoid chasing bold gains.' },
  乙丙: { name: '奇仪顺遂', nameEn: 'Smooth Oddities', verdict: 'auspicious', summary: '吉星利迁职晋升，凶星防夫妻失和。', summaryEn: 'Smooth advancement with good stars; watch relationship friction.' },
  乙丁: { name: '奇仪相佐', nameEn: 'Mutual Oddities', verdict: 'auspicious', summary: '最利文书契约、策划协作，百事多吉。', summaryEn: 'Excellent for documents, planning, and collaboration.' },
  乙己: { name: '日奇入墓', nameEn: 'Yi Enters Grave', verdict: 'inauspicious', summary: '被土暗昧迟滞，得开门冲开方可转吉。', summaryEn: 'Dimmed and stalled unless cleared by Open Gate.' },
  乙庚: { name: '日奇被刑', nameEn: 'Yi Punished', verdict: 'inauspicious', summary: '争讼破财，夫妻不和，合中有争。', summaryEn: 'Disputes, expense, or marital discord within partnership.' },
  乙辛: { name: '青龙逃走', nameEn: 'Dragon Flees', verdict: 'inauspicious', summary: '主离去、散财、婚恋难成，宜避锋芒。', summaryEn: 'Departure, loss, or breakdown; step back from conflict.' },
  乙壬: { name: '日奇入地', nameEn: 'Yi Enters Earth', verdict: 'inauspicious', summary: '尊卑失序，官讼是非，进退两难。', summaryEn: 'Confused hierarchy and nagging disputes.' },
  乙癸: { name: '华盖逢星', nameEn: 'Canopy Meets Star', verdict: 'mixed', summary: '宜遁迹隐修、低调筹谋，不利强出。', summaryEn: 'Best for retreating, study, and quiet preparation.' },

  // 丙
  丙戊: { name: '飞鸟跌穴', nameEn: 'Bird Falls in Nest', verdict: 'auspicious', summary: '大吉之格，百事洞彻顺遂，事半功倍。', summaryEn: 'Top auspicious formation: effortless alignment and smooth outcome.' },
  丙乙: { name: '日月并行', nameEn: 'Sun & Moon Together', verdict: 'auspicious', summary: '公私皆吉，阴阳协调，合作明亮。', summaryEn: 'Balanced and harmonious for public and private affairs.' },
  丙丙: { name: '月奇悖师', nameEn: 'Bing Contradiction', verdict: 'inauspicious', summary: '文书逼迫，破耗遗失，防急躁惹乱。', summaryEn: 'Document snags, carelessness, and chaotic impatience.' },
  丙丁: { name: '星奇朱雀', nameEn: 'Star & Vermilion', verdict: 'auspicious', summary: '贵人文书吉利，常人平静顺畅。', summaryEn: 'Auspicious paperwork and news from patrons.' },
  丙己: { name: '火悖入刑', nameEn: 'Fire Enters Penalty', verdict: 'inauspicious', summary: '文书不行，易惹口舌牵连与刑责。', summaryEn: 'Blocked documents and legal/interpersonal entanglement.' },
  丙庚: { name: '荧入太白', nameEn: 'Mars Enters Venus', verdict: 'mixed', summary: '贼必自退，利主不利客，宜守避冲。', summaryEn: 'Favors defense and patience; challengers recede.' },
  丙辛: { name: '谋事就成', nameEn: 'Plans Succeed', verdict: 'auspicious', summary: '合化有益，谋望渐成，占病不凶。', summaryEn: 'Productive union; steady completion and mild outlook.' },
  丙壬: { name: '火入天罗', nameEn: 'Fire in Sky Net', verdict: 'inauspicious', summary: '客不利，是非颇多，谨防激化矛盾。', summaryEn: 'Adverse for initiators; tangled disputes.' },
  丙癸: { name: '华盖悖师', nameEn: 'Canopy Disrupted', verdict: 'inauspicious', summary: '阴人害事，灾晦频生，防暗中耗损。', summaryEn: 'Hidden disruption or unexpected setbacks.' },

  // 丁
  丁戊: { name: '青龙转光', nameEn: 'Dragon Turns Bright', verdict: 'auspicious', summary: '官人升迁，常人威昌，渐入佳境。', summaryEn: 'Rising clarity, promotion, and brighter prospects.' },
  丁乙: { name: '人遁吉格', nameEn: 'Human Escape', verdict: 'auspicious', summary: '玉女奇生，贵人加官，利婚恋求贤。', summaryEn: 'Warm aid, romance, talent, and fortunate counsel.' },
  丁丙: { name: '星随月转', nameEn: 'Star Follows Moon', verdict: 'mixed', summary: '贵人高升，常人须防乐极生悲。', summaryEn: 'Strong boost for seniors; ordinary seekers guard against excess.' },
  丁丁: { name: '星奇伏吟', nameEn: 'Ding FuYin', verdict: 'auspicious', summary: '奇入太阴，文书即至，喜事遂心。', summaryEn: 'Favorable messages and quiet fulfillment.' },
  丁己: { name: '火入勾陈', nameEn: 'Fire in GouChen', verdict: 'inauspicious', summary: '奸私仇冤，易因私情暗事生波折。', summaryEn: 'Private entanglements, resentment, or messy rumors.' },
  丁庚: { name: '年月日时格', nameEn: 'Blocked Message', verdict: 'mixed', summary: '文书阻隔，但行人多归，宜耐心沟通。', summaryEn: 'Paperwork stalled, though travelers return.' },
  丁辛: { name: '朱雀入狱', nameEn: 'Vermilion in Jail', verdict: 'mixed', summary: '罪人释囚，官人失位，利解困不利守权。', summaryEn: 'Relief for the trapped, setback for those in power.' },
  丁壬: { name: '五神互合', nameEn: 'Five Spirits Unite', verdict: 'auspicious', summary: '贵人恩诏，讼狱公平，合作有成。', summaryEn: 'Fair settlements, goodwill, and fruitful agreements.' },
  丁癸: { name: '朱雀投江', nameEn: 'Vermilion Drowns', verdict: 'inauspicious', summary: '文书口舌俱消，音信沉溺，防落空。', summaryEn: 'News vanishes, proposals sink without reply.' },

  // 己
  己戊: { name: '犬遇青龙', nameEn: 'Dog Meets Dragon', verdict: 'mixed', summary: '门吉谋望遂意，门凶枉劳心力。', summaryEn: 'Good gates fulfill aims; ill gates waste effort.' },
  己乙: { name: '墓神不明', nameEn: 'Grave Obscured', verdict: 'mixed', summary: '地户逢星，宜静养遁藏，静候拨云。', summaryEn: 'Foggy outlook; lie low until clarity returns.' },
  己丙: { name: '火悖地户', nameEn: 'Fire Disturbs Earth', verdict: 'inauspicious', summary: '彼此猜忌怨恨，须防口舌私怨。', summaryEn: 'Mutual suspicion and heated private friction.' },
  己丁: { name: '朱雀入墓', nameEn: 'Vermilion in Grave', verdict: 'mixed', summary: '文书词讼先曲后直，初阻后通。', summaryEn: 'Roundabout paperwork or dispute that clarifies later.' },
  己己: { name: '地户逢鬼', nameEn: 'Earth Gate Demon', verdict: 'inauspicious', summary: '病灾拖延，百事不遂，忌新谋大事。', summaryEn: 'Persistent stagnation or illness; postpone big moves.' },
  己庚: { name: '刑格返名', nameEn: 'Penalty Backfires', verdict: 'inauspicious', summary: '词讼先动者不利，宜退守省察。', summaryEn: 'Whoever pushes conflict first loses ground.' },
  己辛: { name: '游魂入墓', nameEn: 'Wandering Soul', verdict: 'inauspicious', summary: '思绪恍惚，防小人暗算与误判。', summaryEn: 'Confusion, vulnerability to hidden detraction.' },
  己壬: { name: '地网高张', nameEn: 'Earth Net Raised', verdict: 'inauspicious', summary: '暗昧缠绕，防范失误与纠葛。', summaryEn: 'Tangled webs and lapses in judgment.' },
  己癸: { name: '地刑玄武', nameEn: 'Earth Penalty Tortoise', verdict: 'inauspicious', summary: '疾病困顿、词讼囚厄，宜求安守正。', summaryEn: 'Health strain or severe bottleneck; keep conservative.' },

  // 庚
  庚戊: { name: '天乙伏宫', nameEn: 'Chief Submerged', verdict: 'inauspicious', summary: '百事难谋，主破财受制或换位不安。', summaryEn: 'Unfavorable shift; resources or role come under pressure.' },
  庚乙: { name: '太白蓬星', nameEn: 'Venus Meets Peng', verdict: 'mixed', summary: '退吉进凶，宜和缓协商不宜硬碰。', summaryEn: 'Retreat is safe, pushing forward hurts.' },
  庚丙: { name: '太白入荧', nameEn: 'Venus Enters Mars', verdict: 'inauspicious', summary: '利客不利主，防外部逼迫与损失。', summaryEn: 'Favors bold challengers; defenders face strain.' },
  庚丁: { name: '亭亭之格', nameEn: 'TingTing Conflict', verdict: 'mixed', summary: '易因私情隐事惹是非，门吉有救。', summaryEn: 'Tensions over private matters; good gates mitigate.' },
  庚己: { name: '刑格', nameEn: 'Penalty Grid', verdict: 'inauspicious', summary: '官司受刑，求谋破财或健康受损。', summaryEn: 'Legal penalties, expense, or physical strain.' },
  庚庚: { name: '太白同宫', nameEn: 'Twin Venus Battle', verdict: 'inauspicious', summary: '战格冲克，官灾横祸，内部互耗。', summaryEn: 'Direct clash and internal friction.' },
  庚辛: { name: '白虎干格', nameEn: 'Tiger Dry Clash', verdict: 'inauspicious', summary: '远行与求财皆凶，防意外阻损。', summaryEn: 'Unfavorable for travel or aggressive ventures.' },
  庚壬: { name: '小格（移荡）', nameEn: 'Minor Grid', verdict: 'inauspicious', summary: '远行迷失，变动不定，音信难通。', summaryEn: 'Unsettled wandering, unclear directions, missed signals.' },
  庚癸: { name: '大格', nameEn: 'Major Grid', verdict: 'inauspicious', summary: '行人未至，舟车损阻，不宜急动。', summaryEn: 'Major stoppage, delayed travel, mechanical snags.' },

  // 辛
  辛戊: { name: '困龙被伤', nameEn: 'Trapped Dragon', verdict: 'inauspicious', summary: '破财官非，屈抑守分尚可保身。', summaryEn: 'Loss and constraint; patience avoids deeper damage.' },
  辛乙: { name: '白虎猖狂', nameEn: 'Tiger Rampages', verdict: 'inauspicious', summary: '远行多殃，尊长不利，防突变折损。', summaryEn: 'Turbulent disruption, harsh for travel or elders.' },
  辛丙: { name: '干合悖师', nameEn: 'Union Turns Awry', verdict: 'mixed', summary: '易因财致讼，利益分配需白纸黑字。', summaryEn: 'Partnership disputes over money; clarify terms.' },
  辛丁: { name: '狱神得奇', nameEn: 'Captive Gains Odd', verdict: 'auspicious', summary: '经商获利，困局得释，峰回路转。', summaryEn: 'Unexpected relief and strong trading opportunity.' },
  辛己: { name: '入狱自刑', nameEn: 'Self-Penalty', verdict: 'inauspicious', summary: '内部背离，理难急伸，宜自查修正。', summaryEn: 'Internal betrayal or self-inflicted delay.' },
  辛庚: { name: '白虎出力', nameEn: 'Tiger Exerts Force', verdict: 'inauspicious', summary: '主客相残，宜逊让化解，切忌硬刚。', summaryEn: 'Mutual harm in combat; yielding resolves best.' },
  辛辛: { name: '伏吟天庭', nameEn: 'Heaven Court Still', verdict: 'inauspicious', summary: '公废私就，宜防自招过失。', summaryEn: 'Stuck in errors of one’s own making.' },
  辛壬: { name: '凶蛇入狱', nameEn: 'Snake Enters Jail', verdict: 'inauspicious', summary: '争执不息，先动失理，宜冷静缓议。', summaryEn: 'Escalating feud; moving first puts you at fault.' },
  辛癸: { name: '天牢华盖', nameEn: 'Prison Canopy', verdict: 'inauspicious', summary: '日月失明，误入天网，动辄乖张。', summaryEn: 'Blind spots and snares; avoid rushing.' },

  // 壬
  壬戊: { name: '小蛇化龙', nameEn: 'Snake Becomes Dragon', verdict: 'auspicious', summary: '渐显生机与突破，利孕育、转型与进取。', summaryEn: 'Breakthrough growth, transformation, promising new starts.' },
  壬乙: { name: '小蛇得势', nameEn: 'Snake Gains Sway', verdict: 'auspicious', summary: '柔中带进，男子通达、女子柔顺。', summaryEn: 'Adaptable progress and smooth influence.' },
  壬丙: { name: '水蛇入火', nameEn: 'Water Snake in Fire', verdict: 'inauspicious', summary: '官灾是非缠绕，防急火冲动。', summaryEn: 'Escalating disputes and regulatory trouble.' },
  壬丁: { name: '干合蛇刑', nameEn: 'Snake Combined', verdict: 'mixed', summary: '文书牵连，贵人匆忙，防口头承诺生变。', summaryEn: 'Busy paperwork with hasty patrons; verify commitments.' },
  壬己: { name: '反吟蛇刑', nameEn: 'Reversed Snake', verdict: 'inauspicious', summary: '词讼理屈，顺守避险，不宜逆势。', summaryEn: 'Legal weakness; defensiveness beats confrontation.' },
  壬庚: { name: '太白擒蛇', nameEn: 'Venus Catches Snake', verdict: 'mixed', summary: '刑狱公平，立剖邪正，利明辨是非。', summaryEn: 'Clear judgment separates right from wrong.' },
  壬辛: { name: '腾蛇相缠', nameEn: 'Snakes Entangled', verdict: 'inauspicious', summary: '虽得奇门难安，谋事须防欺瞒。', summaryEn: 'Entangled plans; watch for subtle deceit.' },
  壬壬: { name: '蛇入地罗', nameEn: 'Snake in Earth Net', verdict: 'inauspicious', summary: '内外缠绕牵绊，门吉方能解脱。', summaryEn: 'Tangled both inside and out; good gates relieve.' },
  壬癸: { name: '幼女奸淫', nameEn: 'Hidden Indulgence', verdict: 'inauspicious', summary: '防暗中私情与流言；门吉星凶或反有小利。', summaryEn: 'Hidden scandal or gossip; mind boundaries.' },

  // 癸
  癸戊: { name: '天乙会合', nameEn: 'Noble Meeting', verdict: 'mixed', summary: '吉门财喜婚姻，凶门逼迫是非。', summaryEn: 'Good gates bring wealth/harmony; bad gates bring pressure.' },
  癸乙: { name: '华盖逢星', nameEn: 'Canopy Star', verdict: 'mixed', summary: '贵人禄位，常人平安，宜潜修等待。', summaryEn: 'Steady and quiet; favorable for behind-the-scenes study.' },
  癸丙: { name: '华盖悖师', nameEn: 'Canopy Clashes', verdict: 'inauspicious', summary: '贵贱多碍，易生反覆。', summaryEn: 'Frequent reversals and awkward delays.' },
  癸丁: { name: '腾蛇夭矫', nameEn: 'Snake Writhes', verdict: 'inauspicious', summary: '文书官司口舌不断，防火患误传。', summaryEn: 'Turbulent paperwork, rumors, and heated disputes.' },
  癸己: { name: '华盖地户', nameEn: 'Canopy Earth Gate', verdict: 'inauspicious', summary: '音信皆阻，宜躲灾避锋芒。', summaryEn: 'Blocked communications; stay sheltered.' },
  癸庚: { name: '太白入网', nameEn: 'Venus in Net', verdict: 'inauspicious', summary: '以暴争讼，自招责罚，忌激进。', summaryEn: 'Aggressive moves backfire into liability.' },
  癸辛: { name: '网盖天牢', nameEn: 'Net Over Prison', verdict: 'inauspicious', summary: '占病占讼皆不利，宜求静守正。', summaryEn: 'Heavy constraint; avoid litigation and risk.' },
  癸壬: { name: '复见腾蛇', nameEn: 'Snake Again', verdict: 'inauspicious', summary: '旧事重演，反复不定，难保长久。', summaryEn: 'Recurring issues and instability.' },
  癸癸: { name: '天网四张', nameEn: 'Sky Net Four Sides', verdict: 'inauspicious', summary: '行阻事困；坎1至巽4网低可匍匐而出，中5至离9网高难出。', summaryEn: 'All-around snare; low net (Palaces 1–4) allows quiet exit, high net (5–9) warns against moving.' },
};
