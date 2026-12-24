import { Lunar, Solar } from 'lunar-typescript';

/** 传统袁天罡称骨算命 · 60 甲子年骨重（单位：钱，10钱=1两） */
const YEAR_WEIGHT: Record<string, number> = {
  甲子: 12, 乙丑: 9, 丙寅: 6, 丁卯: 7, 戊辰: 12, 己巳: 5, 庚午: 9, 辛未: 8, 壬申: 7, 癸酉: 8,
  甲戌: 15, 乙亥: 9, 丙子: 16, 丁丑: 8, 戊寅: 8, 己卯: 19, 庚辰: 12, 辛巳: 6, 壬午: 8, 癸未: 7,
  甲申: 5, 乙酉: 15, 丙戌: 6, 丁亥: 16, 戊子: 15, 己丑: 7, 庚寅: 9, 辛卯: 12, 壬辰: 10, 癸巳: 7,
  甲午: 15, 乙未: 6, 丙申: 5, 丁酉: 14, 戊戌: 14, 己亥: 9, 庚子: 7, 辛丑: 7, 壬寅: 9, 癸卯: 12,
  甲辰: 8, 乙巳: 7, 丙午: 13, 丁未: 5, 戊申: 14, 己酉: 5, 庚戌: 9, 辛亥: 17, 壬子: 5, 癸丑: 7,
  甲寅: 12, 乙卯: 8, 丙辰: 8, 丁巳: 6, 戊午: 19, 己未: 6, 庚申: 8, 辛酉: 16, 壬戌: 10, 癸亥: 7,
};

/** 农历月骨重（1..12月，单位：钱） */
const MONTH_WEIGHT = [6, 7, 18, 9, 5, 16, 9, 15, 18, 8, 9, 5];

/** 农历日骨重（初一..三十，单位：钱） */
const DAY_WEIGHT = [
  5, 10, 8, 15, 16, 15, 8, 16, 8, 16,
  9, 17, 8, 17, 10, 8, 9, 18, 5, 15,
  10, 9, 8, 9, 15, 18, 7, 8, 16, 6,
];

/** 十二时辰骨重（子..亥，单位：钱） */
const HOUR_WEIGHT = [16, 6, 7, 10, 9, 16, 10, 8, 8, 9, 6, 6];
const HOUR_NAMES = ['子时', '丑时', '寅时', '卯时', '辰时', '巳时', '午时', '未时', '申时', '酉时', '戌时', '亥时'];

interface BoneEntry {
  poem: string;
  note: string;
  level: string;
}

/** 传统公版称骨歌诀（21钱=二两一钱 ~ 71钱=七两一钱） */
const BONE_VERSES: Record<number, BoneEntry> = {
  21: { poem: '短命非业谓大空，平生灾难事重重，凶祸频临陷逆境，终世困苦事不成。', note: '早年波折偏多，宜脚踏实地、修身蓄德，循序化解逆境。', level: '历练修心' },
  22: { poem: '身寒骨冷苦伶仃，此命推来行乞人，劳劳碌碌无度日，终年打拱过平生。', note: '起步清寒、凡事靠己，习得一技之长方能安身立命。', level: '白手苦修' },
  23: { poem: '此命推来骨肉轻，求谋做事事难成，妻儿兄弟应难许，别处他乡作散人。', note: '祖业难靠、宜向外埠发展，自立自强反有转机。', level: '远行自立' },
  24: { poem: '此命推来福禄无，门庭困苦总难荣，六亲骨肉皆无靠，流浪他乡作老翁。', note: '亲缘淡薄、早年辛劳，宜稳健谋生、远离投机。', level: '稳守自立' },
  25: { poem: '此命推来祖业微，门庭营度似稀奇，六亲骨肉如冰炭，一世勤劳自把持。', note: '一切需靠勤勉自持，踏实积累可保衣食无虞。', level: '勤勉自持' },
  26: { poem: '平生衣禄苦中求，独自营谋事不休，离祖出门宜早计，晚来衣禄自无忧。', note: '早年奔波离乡谋生，中年后渐入佳境、晚景转安。', level: '先苦后甘' },
  27: { poem: '一生作事少商量，难靠祖宗作主张，独马单枪空做去，早年晚岁总无长。', note: '主见偏强、凡事亲力亲为，宜广纳善言、借力合作。', level: '借力破局' },
  28: { poem: '一生行事似飘蓬，祖宗产业在梦中，若不过房改名姓，也当移徒二三通。', note: '变动迁移较多，适应环境变化反成自身优势。', level: '变动求通' },
  29: { poem: '初年运限未曾亨，纵有功名在后成，须过四旬才可立，移居改姓始为良。', note: '大器晚成之象，早岁磨砺积淀，不惑之后渐立根基。', level: '中晚发迹' },
  30: { poem: '劳劳碌碌苦中求，东奔西走何日休，若使终身勤与俭，老来稍可免忧愁。', note: '奔波勤劳，守俭储蓄、稳步规划可保晚年安稳。', level: '勤俭安晚' },
  31: { poem: '忙忙碌碌苦中求，何日云开见日头，难得祖基家可立，中年衣食渐无忧。', note: '前半生辛劳耕耘，中年运开后家业渐成。', level: '中年转泰' },
  32: { poem: '初年运蹇事难谋，渐有财源如水流，到得中年衣食旺，那时名利一齐收。', note: '先抑后扬，中年以后财源与口碑同步稳步提升。', level: '先抑后扬' },
  33: { poem: '早年做事事难成，百计徒劳枉费心，半世自如流水去，后来运到得黄金。', note: '早岁多试错，沉心深耕至后运方见丰厚回报。', level: '厚积晚成' },
  34: { poem: '此命福气果如何，僧道门中衣禄多，离祖出家方为妙，朝晚拜佛念弥陀。', note: '性喜清静思考，适合专研文化、教育、研究或公益领域。', level: '清净修身' },
  35: { poem: '生平福量不周全，祖业根基觉少传，营事生涯宜守旧，时来衣食胜从前。', note: '重守成与稳扎稳打，待时运契合生活自有起色。', level: '守正待时' },
  36: { poem: '不须劳碌过平生，独自成家福不轻，早有福星常照命，任君行去百般成。', note: '白手成家而自带贵人缘，踏实前行多能水到渠成。', level: '自立福轻' },
  37: { poem: '此命般般事不成，弟兄少力自孤行，虽然祖业须微有，来得明时去不明。', note: '亲友助力有限，重在管好财务收支、量入为出。', level: '自力理财' },
  38: { poem: '一身骨肉最清高，早入簧门姓氏标，待到年将三十六，蓝衫脱去换红袍。', note: '读书清雅、有才名之象，而立之后迎来跃升契机。', level: '文名渐显' },
  39: { poem: '此命终身运不通，劳劳作事尽皆空，苦心竭力成家计，到得那时在梦中。', note: '切忌好高骛远与盲目冒进，务实小步积累方为上策。', level: '务实避险' },
  40: { poem: '平生衣禄是绵长，件件心中自主张，前面风霜多受过，后来必定享安康。', note: '独立主见强，历经前期风霜后终得安康绵长之福。', level: '衣禄绵长' },
  41: { poem: '此命推来事不同，为人能干异凡庸，中年还有逍遥福，不比前时运未通。', note: '才干出众、行事有章法，中年之后越发顺心自在。', level: '才干中兴' },
  42: { poem: '得宽怀处且宽怀，何用双眉皱不开，若使中年命运济，那时名利一起来。', note: '心态放宽少焦虑，中年时来运转名利兼收。', level: '宽怀得福' },
  43: { poem: '为人心性最聪明，作事轩昂近贵人，衣禄一生天数定，不须劳碌过平生。', note: '聪慧豁达、易得长辈或贵人提携，一生衣禄安稳。', level: '聪慧近贵' },
  44: { poem: '来事由天莫苦求，须知福禄胜前途，当年财帛难如意，晚景欣然便不忧。', note: '早年钱财聚散较频，晚景丰足欣然、顺遂无忧。', level: '晚景欣然' },
  45: { poem: '名利推来竟若何，前番辛苦后奔波，命中难养男和女，骨肉扶持也不多。', note: '一生重在自身奋斗与身心调养，凡事看得开更自在。', level: '勤勉自足' },
  46: { poem: '东西南北尽皆通，出姓移居更觉隆，衣禄无穷无数定，中年晚景一般同。', note: '四方通达、利于跨城或海外发展，中晚年安泰丰足。', level: '四方通达' },
  47: { poem: '此命推来旺末年，妻荣子贵自怡然，平生原有滔滔福，财源滚滚似水源。', note: '越到后半程越见兴旺，家庭和睦、财源绵长。', level: '末年兴旺' },
  48: { poem: '初年运道未曾通，几许蹉跎命亦穷，兄弟六亲无依靠，一生事业晚来整。', note: '早年蹉跎自立，中年后逐步理顺事业版图。', level: '晚来整业' },
  49: { poem: '此命推来福不轻，自成自立显门庭，从来富贵人钦敬，使婢差奴过一生。', note: '格局清朗、自立显达，凭借实绩赢得社会声望。', level: '自立显达' },
  50: { poem: '为利为名终日劳，中年福禄也多遭，老来是有财星照，不比前番目下高。', note: '前半生勤勉求进，中晚年财星照拂、稳步攀升。', level: '中晚财旺' },
  51: { poem: '一世荣华事事通，不须劳碌自亨通，弟兄叔侄皆如意，家业成时福禄宏。', note: '顺遂通达、亲族和睦，家业基础扎实。', level: '事事亨通' },
  52: { poem: '一世亨通事事能，不须劳思自然能，宗族欣然心皆好，家业丰亨自称心。', note: '才思通达、行事得心应手，家庭事业皆称心。', level: '丰亨称心' },
  53: { poem: '此格推来气象真，兴家发达在其中，一生福禄安排定，却是人间一富翁。', note: '气象宽厚、善于兴家聚财，一生衣禄充盈。', level: '兴家富足' },
  54: { poem: '此命推来厚且清，诗书满腹看功成，丰衣足食自然稳，正是人间有福人。', note: '学养深厚、格局清正，凭学识与专业成名立业。', level: '清厚功成' },
  55: { poem: '走马扬鞭争利名，少年作事费筹论，一朝福禄源源至，富贵荣华显六亲。', note: '少年锐意进取、多方筹谋，时机成熟后声势大展。', level: '策马荣显' },
  56: { poem: '此格推来礼义通，一身福禄用无穷，甜酸苦辣皆尝过，财源滚滚稳且丰。', note: '明礼重义、历经世事而愈见沉稳，财禄丰厚。', level: '礼义丰禄' },
  57: { poem: '福禄盈盈万事全，一生荣耀显双亲，名扬威震人钦敬，处世逍遥似遇春。', note: '福禄圆满、声誉卓著，处世从容自带气象。', level: '福禄盈满' },
  58: { poem: '平生福禄自然来，名利兼全福寿偕，雁塔题名为贵客，紫袍金带走金阶。', note: '科甲文名与事业地位兼美，福寿双全之格。', level: '名利双全' },
  59: { poem: '细推此格妙且清，必定才高礼义通，甲第之中应有分，扬鞭走马显威荣。', note: '才高明礼、学业仕途或专业建树颇具潜力。', level: '才高显荣' },
  60: { poem: '一朝金榜快题名，显祖荣宗立大功，衣禄定然原裕足，田园财帛更丰隆。', note: '金榜扬名、建功立业，家业财帛丰隆充裕。', level: '金榜丰隆' },
  61: { poem: '不作朝中金榜客，定为世上大财翁，聪明天赋经书熟，名显高科自是荣。', note: '天资聪颖、文武经商皆具大才，声望与财富兼得。', level: '大才显达' },
  62: { poem: '此命生来福不穷，读书必定显亲荣，紫衣金带为卿相，富贵荣华皆可同。', note: '读书成器、气度不凡，易居高位担重任。', level: '高位荣显' },
  63: { poem: '命主为官福禄长，得来富贵定非常，名题金塔传金榜，大显威风天下扬。', note: '组织统御力突出，名望与福禄绵长。', level: '威名远扬' },
  64: { poem: '此格威权不可当，紫袍金带坐高堂，荣华富贵谁能及，积玉堆金满储仓。', note: '气势威严、担当大任，资源汇聚丰厚。', level: '威权丰厚' },
  65: { poem: '细推此命福不轻，安国安邦极品人，文绣雕梁政事广，威声照耀四方闻。', note: '胸怀大局、经世济民之格，影响力广远。', level: '经世大格' },
  66: { poem: '此格人间一福人，堆金积玉满堂春，从来富贵由天定，正笏垂绅谒圣君。', note: '福泽深厚、德望兼修，万事自有贵气相随。', level: '厚德满春' },
  67: { poem: '此命生来福自宏，田园家业最高隆，平生衣禄丰盈足，一世荣华万事通。', note: '福量宏大、家业兴隆，一生从容丰盈。', level: '宏福丰隆' },
  68: { poem: '富贵由天莫苦求，万金家计不须谋，如今不比前翻事，祖业根基千古留。', note: '根基厚重、气运自成，守成与开拓皆得天时。', level: '厚基长盛' },
  69: { poem: '君是人间衣禄星，一生富贵众人钦，总然衣禄由天定，安享荣华过一生。', note: '衣禄丰沛、声望服众，顺势修德可享长久荣华。', level: '衣禄福星' },
  70: { poem: '此命推来福不轻，何须愁虑苦劳心，一生天定衣与禄，富贵荣华主一生。', note: '格局清贵宽宏，少劳心而多成事。', level: '清贵宽宏' },
  71: { poem: '此命生成大不同，公侯卿相在其中，一生自有逍遥福，富贵荣华极品隆。', note: '极盛之格，唯须居安思危、以谦德载厚福。', level: '极品厚福' },
};

export interface ChengGuResult {
  lunarLabel: string;
  yearGz: string;
  yearWeight: number;
  monthWeight: number;
  dayWeight: number;
  hourName: string;
  hourWeight: number;
  totalQian: number;
  totalLabel: string;
  poem: string;
  note: string;
  level: string;
}

export function formatWeight(qian: number): string {
  const liang = Math.floor(qian / 10);
  const rem = qian % 10;
  if (liang === 0) return `${rem} 钱`;
  if (rem === 0) return `${liang} 两`;
  return `${liang} 两 ${rem} 钱`;
}

export function calcChengGuFromSolar(solarDate: string, hour: number): ChengGuResult {
  const [y, m, d] = solarDate.split('-').map((n) => parseInt(n, 10));
  const solar = Solar.fromYmd(y || 1995, m || 5, d || 15);
  const lunar = solar.getLunar();
  return calcChengGuFromLunarObj(lunar, hour);
}

export function calcChengGuFromLunar(year: number, month: number, day: number, isLeap: boolean, hour: number): ChengGuResult {
  const lunar = Lunar.fromYmd(year, isLeap ? -Math.abs(month) : Math.abs(month), day);
  return calcChengGuFromLunarObj(lunar, hour);
}

function calcChengGuFromLunarObj(lunar: Lunar, hour: number): ChengGuResult {
  // 传统称骨按农历正月初一换年干支
  const yearGz = lunar.getYearInGanZhi();
  const lunarMonth = Math.min(12, Math.max(1, Math.abs(lunar.getMonth())));
  const lunarDay = Math.min(30, Math.max(1, lunar.getDay()));
  const hIdx = Math.floor((((hour % 24) + 24) % 24 + 1) / 2) % 12;

  const yearWeight = YEAR_WEIGHT[yearGz] ?? 8;
  const monthWeight = MONTH_WEIGHT[lunarMonth - 1] ?? 8;
  const dayWeight = DAY_WEIGHT[lunarDay - 1] ?? 8;
  const hourWeight = HOUR_WEIGHT[hIdx] ?? 8;

  const totalQian = yearWeight + monthWeight + dayWeight + hourWeight;
  const clamped = Math.max(21, Math.min(71, totalQian));
  const entry = BONE_VERSES[clamped] || BONE_VERSES[40];

  return {
    lunarLabel: `农历 ${yearGz}年 ${lunar.getMonthInChinese()}月${lunar.getDayInChinese()} ${HOUR_NAMES[hIdx]}`,
    yearGz,
    yearWeight,
    monthWeight,
    dayWeight,
    hourName: HOUR_NAMES[hIdx],
    hourWeight,
    totalQian,
    totalLabel: formatWeight(totalQian),
    poem: entry.poem,
    note: entry.note,
    level: entry.level,
  };
}
