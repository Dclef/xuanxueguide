/**
 * 大六壬 · 十二月将、十二天将、站内古籍索引与《毕法赋》一百法全目
 * 一百法句文直接自站内 docs/毕法赋/000毕法赋.md 核校收录。
 */

export interface GeneralMeta {
  zh: string;
  short: string;
  en: string;
  nature: 'auspicious' | 'mixed' | 'inauspicious';
  element: '木' | '火' | '土' | '金' | '水';
  meaning: string;
  meaningEn: string;
}

export interface BifaLaw {
  id: number;
  num: string;
  verse: string;
}

export interface LiurenClassicRef {
  title: string;
  titleEn: string;
  href: string;
  note: string;
  noteEn: string;
}

export const LIUREN_CLASSICS: LiurenClassicRef[] = [
  { title: '《毕法赋》一百法全本', titleEn: 'Bifa Fu · 100 Laws', href: '/docs/毕法赋/000毕法赋', note: '宋代凌福之传，大六壬断课纲领一百法。', noteEn: 'Complete 100 foundational judgment laws of Da Liu Ren.' },
  { title: '《六壬大全》· 卷一 起例', titleEn: 'LiuRen DaQuan · Vol. 1 Rules', href: '/docs/六壬大全/001巻一 起例', note: '十干寄宫、九宗门起课法与神煞总目。', noteEn: 'Stem lodging, Nine Methods of transmission, and symbolic stars.' },
  { title: '《六壬大全》· 卷二 神将释', titleEn: 'LiuRen DaQuan · Vol. 2 Generals', href: '/docs/六壬大全/002卷二 神将释', note: '十二月将与十二天将类象吉凶详解。', noteEn: 'Meanings of the 12 Month Generals and 12 Celestial Generals.' },
  { title: '《六壬大全》· 卷十一 《毕法赋》上', titleEn: 'LiuRen DaQuan · Bifa Fu (Part 1)', href: '/docs/六壬大全/011巻十一 《毕法赋》上', note: '《六壬大全》所收毕法赋详解上卷。', noteEn: 'Detailed commentary on the first half of Bifa Fu.' },
  { title: '《注解大六壬指南》· 心印赋', titleEn: 'LiuRen ZhiNan · XinYin Fu', href: '/docs/注解大六壬指南/002卷一 注释大六壬心印赋', note: '陈公献经典课例指南与心印赋注解。', noteEn: 'Annotated XinYin Fu with classical case insights.' },
  { title: '《大六壬断案》', titleEn: 'Da Liu Ren Case Judgments', href: '/docs/大六壬断案/', note: '宋代邵彦和经典断案实录。', noteEn: 'Famous classical divination cases by Shao Yanhe.' },
  { title: '《六壬粹言》', titleEn: 'LiuRen CuiYan', href: '/docs/六壬粹言/', note: '清代刘赤江辑，条理简明便于入门查考。', noteEn: 'Clear Qing dynasty synthesis of LiuRen practice.' },
  { title: '《六壬基本知识》', titleEn: 'LiuRen Fundamentals', href: '/docs/六壬基本知识/000六壬学起源及基本认识', note: '六壬学源流、名称由来与推演机理。', noteEn: 'Origins, naming, and mechanics of Da Liu Ren.' },
];

export const MONTH_GENERAL_META: Record<string, { name: string; nameEn: string; jieQi: string }> = {
  亥: { name: '登明', nameEn: 'DengMing', jieQi: '雨水' },
  戌: { name: '河魁', nameEn: 'HeKui', jieQi: '春分' },
  酉: { name: '从魁', nameEn: 'CongKui', jieQi: '谷雨' },
  申: { name: '传送', nameEn: 'ChuanSong', jieQi: '小满' },
  未: { name: '小吉', nameEn: 'XiaoJi', jieQi: '夏至' },
  午: { name: '胜光', nameEn: 'ShengGuang', jieQi: '大暑' },
  巳: { name: '太乙', nameEn: 'TaiYi', jieQi: '处暑' },
  辰: { name: '天罡', nameEn: 'TianGang', jieQi: '秋分' },
  卯: { name: '太冲', nameEn: 'TaiChong', jieQi: '霜降' },
  寅: { name: '功曹', nameEn: 'GongCao', jieQi: '小雪' },
  丑: { name: '大吉', nameEn: 'DaJi', jieQi: '冬至' },
  子: { name: '神后', nameEn: 'ShenHou', jieQi: '大寒' },
};

export const CELESTIAL_GENERALS: Record<string, GeneralMeta> = {
  贵人: { zh: '贵人', short: '贵', en: 'Nobleman', nature: 'auspicious', element: '土', meaning: '天乙贵人，百神之主，主提携化解、尊长助力与权威。', meaningEn: 'Chief auspicious general: patronage, resolution, authority.' },
  腾蛇: { zh: '腾蛇', short: '蛇', en: 'Snake', nature: 'inauspicious', element: '火', meaning: '主惊恐怪异、虚诈缠绕、反复焦虑与火灾之象。', meaningEn: 'Startling shifts, anxiety, entanglement, false alarms.' },
  朱雀: { zh: '朱雀', short: '雀', en: 'Vermilion Bird', nature: 'mixed', element: '火', meaning: '主文书信息、口舌争辩、考试宣传，旺则喜信、衰则口舌。', meaningEn: 'Messages, documents, exams, speech; gossip when afflicted.' },
  六合: { zh: '六合', short: '合', en: 'Six Harmony', nature: 'auspicious', element: '木', meaning: '主合作成交、婚姻媒介、和解亲睦与私密交易。', meaningEn: 'Marriage, contracts, mediation, harmony, agreements.' },
  勾陈: { zh: '勾陈', short: '勾', en: 'GouChen', nature: 'inauspicious', element: '土', meaning: '主拖延牵绊、争斗田土、官非滞留与旧事重提。', meaningEn: 'Delays, disputes, property friction, stubborn entanglements.' },
  青龙: { zh: '青龙', short: '龙', en: 'Azure Dragon', nature: 'auspicious', element: '木', meaning: '第一财喜吉神，主喜庆迁升、财禄丰隆与君子相助。', meaningEn: 'Top auspicious general of wealth, joy, and promotion.' },
  天空: { zh: '天空', short: '空', en: 'Sky Void', nature: 'mixed', element: '土', meaning: '主虚妄落空、文书空谈、中介仆役与宗教超脱。', meaningEn: 'Emptiness, hollow promises, intermediaries, detachment.' },
  白虎: { zh: '白虎', short: '虎', en: 'White Tiger', nature: 'inauspicious', element: '金', meaning: '主急迫刚猛、病伤血光、丧服阻隔与强势压力。', meaningEn: 'Urgency, injury, severe pressure, bold confrontation.' },
  太常: { zh: '太常', short: '常', en: 'TaiChang', nature: 'auspicious', element: '土', meaning: '主衣食宴会、赏赐喜庆、礼仪长辈与平顺稳定。', meaningEn: 'Feasts, comfort, gifts, steady harmony, nourishment.' },
  玄武: { zh: '玄武', short: '玄', en: 'Black Tortoise', nature: 'inauspicious', element: '水', meaning: '主暗昧隐匿、失窃欺瞒、私情流动与真假难辨。', meaningEn: 'Hidden motives, deception, theft, ambiguity, covert flow.' },
  太阴: { zh: '太阴', short: '阴', en: 'TaiYin', nature: 'auspicious', element: '金', meaning: '阴佑吉神，主暗中相助、女性贵人、精细谋划与隐秘成事。', meaningEn: 'Discreet protection, careful strategy, quiet female aid.' },
  天后: { zh: '天后', short: '后', en: 'Empress', nature: 'auspicious', element: '水', meaning: '恩泽吉神，主慈护阴庇、婚恋家宅、女性长辈与暗福。', meaningEn: 'Grace, domestic shelter, marriage, gentle support.' },
};

export const BIFA_100: BifaLaw[] = [
  { id: 1, num: '第一法', verse: '前后引从升迁吉' },
  { id: 2, num: '第二法', verse: '首尾相见始终宜' },
  { id: 3, num: '第三法', verse: '帘幕贵人高甲第' },
  { id: 4, num: '第四法', verse: '催官使者赴官期' },
  { id: 5, num: '第五法', verse: '六阳数足须公用' },
  { id: 6, num: '第六法', verse: '六阴相继尽昏迷' },
  { id: 7, num: '第七法', verse: '旺禄临身徒妄作' },
  { id: 8, num: '第八法', verse: '权摄不正禄临支' },
  { id: 9, num: '第九法', verse: '避难逃生须弃旧' },
  { id: 10, num: '第十法', verse: '朽木难雕别作为' },
  { id: 11, num: '第十一法', verse: '众鬼虽彰全不畏' },
  { id: 12, num: '第十二法', verse: '虽忧狐假虎威仪' },
  { id: 13, num: '第十三法', verse: '鬼贼当时无畏忌' },
  { id: 14, num: '第十四法', verse: '传财太旺反财亏' },
  { id: 15, num: '第十五法', verse: '脱上逢脱防虚诈' },
  { id: 16, num: '第十六法', verse: '空上乘空事莫追' },
  { id: 17, num: '第十七法', verse: '进茹空亡宜退步' },
  { id: 18, num: '第十八法', verse: '踏脚空亡进用宜' },
  { id: 19, num: '第十九法', verse: '胎财生气妻怀孕' },
  { id: 20, num: '第二十法', verse: '胎财死气损胎推' },
  { id: 21, num: '第二十一法', verse: '交车相合交关利' },
  { id: 22, num: '第二十二法', verse: '上下皆合两心齐' },
  { id: 23, num: '第二十三法', verse: '彼求我事支传干' },
  { id: 24, num: '第二十四法', verse: '我求彼事干传支' },
  { id: 25, num: '第二十五法', verse: '金日逢丁凶祸动' },
  { id: 26, num: '第二十六法', verse: '水日逢丁财动之' },
  { id: 27, num: '第二十七法', verse: '传财化鬼财休觅' },
  { id: 28, num: '第二十八法', verse: '传鬼化财钱险危' },
  { id: 29, num: '第二十九法', verse: '眷属丰盈居狭宅' },
  { id: 30, num: '第三十法', verse: '屋宅宽广致人衰' },
  { id: 31, num: '第三十一法', verse: '三传递生人举荐' },
  { id: 32, num: '第三十二法', verse: '三传互克众人欺' },
  { id: 33, num: '第三十三法', verse: '有始无终难变易' },
  { id: 34, num: '第三十四法', verse: '苦去甘来乐里悲' },
  { id: 35, num: '第三十五法', verse: '人宅受脱俱招盗' },
  { id: 36, num: '第三十六法', verse: '干支皆败事倾颓' },
  { id: 37, num: '第三十七法', verse: '末助初兮三等讼' },
  { id: 38, num: '第三十八法', verse: '闭口卦体两般推' },
  { id: 39, num: '第三十九法', verse: '太阳照武宜擒贼' },
  { id: 40, num: '第四十法', verse: '后合占婚岂用媒' },
  { id: 41, num: '第四十一法', verse: '富贵干支逢禄马' },
  { id: 42, num: '第四十二法', verse: '尊崇传内遇三奇' },
  { id: 43, num: '第四十三法', verse: '害贵讼直作曲断' },
  { id: 44, num: '第四十四法', verse: '课传俱贵转无依' },
  { id: 45, num: '第四十五法', verse: '昼夜贵加求两贵' },
  { id: 46, num: '第四十六法', verse: '贵人差迭事参差' },
  { id: 47, num: '第四十七法', verse: '贵虽在狱宜临干' },
  { id: 48, num: '第四十八法', verse: '鬼乘天乙乃神祗' },
  { id: 49, num: '第四十九法', verse: '两贵受克难干贵' },
  { id: 50, num: '第五十法', verse: '二贵皆空虚喜期' },
  { id: 51, num: '第五十一法', verse: '魁度天门关隔定' },
  { id: 52, num: '第五十三法', verse: '罡塞鬼户任谋为' },
  { id: 53, num: '第五十三法', verse: '两蛇夹墓凶难免' },
  { id: 54, num: '第五十四法', verse: '虎视逢虎力难施' },
  { id: 55, num: '第五十五法', verse: '所谋多拙逢网罗' },
  { id: 56, num: '第五十六法', verse: '天网自裹己招非' },
  { id: 57, num: '第五十七法', verse: '费有余而得不足' },
  { id: 58, num: '第五十八法', verse: '用破身心无所归' },
  { id: 59, num: '第五十九法', verse: '华盖覆日人昏晦' },
  { id: 60, num: '第六十法', verse: '太阳射宅屋光辉' },
  { id: 61, num: '第六十一法', verse: '干乘墓虎无占病' },
  { id: 62, num: '第六十二法', verse: '支乘墓虎有伏尸' },
  { id: 63, num: '第六十三法', verse: '彼此全伤防两损' },
  { id: 64, num: '第六十四法', verse: '夫妇芜淫各有私' },
  { id: 65, num: '第六十五法', verse: '干墓并关人宅废' },
  { id: 66, num: '第六十六法', verse: '支坟财并旅程稽' },
  { id: 67, num: '第六十七法', verse: '受虎克神为病症' },
  { id: 68, num: '第六十八法', verse: '制鬼之位乃良医' },
  { id: 69, num: '第六十九法', verse: '虎乘遁鬼殃非浅' },
  { id: 70, num: '第七十法', verse: '鬼临三四讼灾随' },
  { id: 71, num: '第七十一法', verse: '病符克宅全家患' },
  { id: 72, num: '第七十二法', verse: '丧吊全逢挂缟衣' },
  { id: 73, num: '第七十三法', verse: '前后逼迫难进退' },
  { id: 74, num: '第七十四法', verse: '空空如也事休追' },
  { id: 75, num: '第七十五法', verse: '宾主不投刑在上' },
  { id: 76, num: '第七十六法', verse: '彼此猜忌害相随' },
  { id: 77, num: '第七十七法', verse: '互生俱生凡事益' },
  { id: 78, num: '第七十八法', verse: '互旺皆旺坐谋宜' },
  { id: 79, num: '第七十九法', verse: '干支值绝凡谋决' },
  { id: 80, num: '第八十法', verse: '人宅皆死各衰羸' },
  { id: 81, num: '第八十一法', verse: '传墓入墓分憎爱' },
  { id: 82, num: '第八十二法', verse: '不行传者考初时' },
  { id: 83, num: '第八十三法', verse: '万事喜忻三六合' },
  { id: 84, num: '第八十四法', verse: '合中犯杀蜜中砒' },
  { id: 85, num: '第八十五法', verse: '初遭夹克不由己' },
  { id: 86, num: '第八十六法', verse: '将逢内战所谋危' },
  { id: 87, num: '第八十七法', verse: '人宅坐墓甘招晦' },
  { id: 88, num: '第八十八法', verse: '干支乘墓各昏迷' },
  { id: 89, num: '第八十九法', verse: '任信丁马须言动' },
  { id: 90, num: '第九十法', verse: '来去俱空岂动宜' },
  { id: 91, num: '第九十一法', verse: '虎临干鬼凶速速' },
  { id: 92, num: '第九十二法', verse: '龙加生气吉迟迟' },
  { id: 93, num: '第九十三法', verse: '妄用三传灾福异' },
  { id: 94, num: '第九十四法', verse: '喜惧空亡乃妙机' },
  { id: 95, num: '第九十五法', verse: '六爻现卦防其克' },
  { id: 96, num: '第九十六法', verse: '旬内空亡逐类推' },
  { id: 97, num: '第九十七法', verse: '所筮不入仍凭类' },
  { id: 98, num: '第九十八法', verse: '非占现类勿言之' },
  { id: 99, num: '第九十九法', verse: '常问不应逢吉象' },
  { id: 100, num: '第一百法', verse: '已灾凶逃返无疑' },
];
