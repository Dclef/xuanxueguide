<script setup lang="ts">
import { Lunar, Solar } from 'lunar-typescript';
import { computed, onMounted, ref } from 'vue';
import { bazi } from '../lib/bazi';
import { TRIPLE_COMBINES, earthlyBranches } from '../lib/bazi/data';

interface SavedProfile {
  solarDate: string;
  time: string;
  gender: 'male' | 'female';
  longitude?: number;
  tstEnabled?: boolean;
}

interface DayCell {
  ymd: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  lunarText: string;
  festival: string;
  jieQi: string;
  dayGz: string;
  isWeekend: boolean;
}

const PROFILE_KEY = 'xx_user_profile_v1';
const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

const now = new Date();
const viewYear = ref(now.getFullYear());
const viewMonth = ref(now.getMonth() + 1);
const selectedYmd = ref(
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
);

// 下方工具视图切换（避免十二时辰与日期换算长距离垂直堆叠）
const lowerTab = ref<'hours' | 'convert'>('hours');

// 公历⇄农历换算表单
const convMode = ref<'s2l' | 'l2s'>('s2l');
const convSolar = ref(selectedYmd.value);
const convLunarYear = ref(now.getFullYear());
const convLunarMonth = ref(1);
const convLunarDay = ref(1);
const convLunarLeap = ref(false);
const convResult = ref('');

const profile = ref<SavedProfile | null>(null);

function formatYmd(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function parseYmd(ymd: string): [number, number, number] {
  const [y, m, d] = ymd.split('-').map((v) => parseInt(v, 10));
  return [y || now.getFullYear(), m || 1, d || 1];
}

const todayYmd = formatYmd(now.getFullYear(), now.getMonth() + 1, now.getDate());

const calendarCells = computed<DayCell[]>(() => {
  const y = viewYear.value;
  const m = viewMonth.value;
  const firstDay = new Date(y, m - 1, 1);
  // 周一为第一列: Mon=0..Sun=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(y, m, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells: DayCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dt = new Date(y, m - 1, 1 - startOffset + i);
    const cy = dt.getFullYear();
    const cm = dt.getMonth() + 1;
    const cd = dt.getDate();
    const ymd = formatYmd(cy, cm, cd);
    const solar = Solar.fromYmd(cy, cm, cd);
    const lunar = solar.getLunar();
    const jieQi = lunar.getJieQi() || '';
    const fests = [...lunar.getFestivals(), ...solar.getFestivals()];
    const festival = fests[0] || '';
    const lunarDay = lunar.getDayInChinese();
    const lunarText = lunarDay === '初一' ? `${lunar.getMonthInChinese()}月` : lunarDay;
    const wd = dt.getDay();
    cells.push({
      ymd,
      day: cd,
      inMonth: cm === m && cy === y,
      isToday: ymd === todayYmd,
      isSelected: ymd === selectedYmd.value,
      lunarText,
      festival,
      jieQi,
      dayGz: lunar.getDayInGanZhi(),
      isWeekend: wd === 0 || wd === 6,
    });
  }
  return cells;
});

const selectedDetail = computed(() => {
  const [y, m, d] = parseYmd(selectedYmd.value);
  const solar = Solar.fromYmd(y, m, d);
  const lunar = solar.getLunar();
  const times = lunar.getTimes().slice(0, 12).map((t) => ({
    gz: t.getGanZhi(),
    zhi: t.getZhi(),
    range: `${t.getMinHm()}–${t.getMaxHm()}`,
    tianShen: t.getTianShen(),
    luck: t.getTianShenLuck(),
    chong: t.getChongDesc(),
    yi: t.getYi().slice(0, 3).join('、') || '无',
  }));

  return {
    ymd: selectedYmd.value,
    solarTitle: `${y} 年 ${m} 月 ${d} 日`,
    week: `星期${solar.getWeekInChinese()}`,
    xingZuo: `${solar.getXingZuo()}座`,
    lunarTitle: `农历 ${lunar.getYearInChinese()}年 ${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    yearGz: `${lunar.getYearInGanZhi()}年（${lunar.getYearShengXiao()}）`,
    monthGz: `${lunar.getMonthInGanZhi()}月`,
    dayGz: `${lunar.getDayInGanZhi()}日`,
    dayNaYin: lunar.getDayNaYin(),
    zhiXing: `${lunar.getZhiXing()}执位`,
    tianShen: `${lunar.getDayTianShen()}（${lunar.getDayTianShenType()} · ${lunar.getDayTianShenLuck()}）`,
    tianShenLuck: lunar.getDayTianShenLuck(),
    xiu: `${lunar.getXiu()}${lunar.getZheng()}${lunar.getAnimal()}（${lunar.getXiuLuck()}）`,
    chongSha: `冲${lunar.getDayChongDesc()} · 煞${lunar.getDaySha()}`,
    pengZu: `${lunar.getPengZuGan()}；${lunar.getPengZuZhi()}`,
    taiShen: lunar.getDayPositionTai(),
    caiShen: lunar.getDayPositionCaiDesc(),
    xiShen: lunar.getDayPositionXiDesc(),
    fuShen: lunar.getDayPositionFuDesc(),
    yangGui: lunar.getDayPositionYangGuiDesc(),
    yi: lunar.getDayYi(),
    ji: lunar.getDayJi(),
    jiShen: lunar.getDayJiShen(),
    xiongSha: lunar.getDayXiongSha(),
    jieQi: lunar.getJieQi(),
    prevJieQi: `${lunar.getPrevJieQi(true).getName()}（${lunar.getPrevJieQi(true).getSolar().toYmd()}）`,
    nextJieQi: `${lunar.getNextJieQi(true).getName()}（${lunar.getNextJieQi(true).getSolar().toYmd()}）`,
    times,
  };
});

function hourToTimeIndex(hour: number): number {
  if (hour === 0) return 0;
  if (hour === 23) return 12;
  return Math.floor((hour + 1) / 2);
}

const personalTransit = computed(() => {
  const p = profile.value;
  if (!p) return null;
  try {
    const hh = parseInt((p.time || '12:00').split(':')[0] || '12', 10);
    const chart = bazi.withOptions({
      type: 'solar',
      dateStr: `${p.solarDate} ${p.time}:00`,
      timeIndex: hourToTimeIndex(Number.isFinite(hh) ? hh : 12),
      gender: p.gender,
      language: 'zh-CN',
      longitude: p.tstEnabled ? p.longitude : undefined,
      config: { trueSolarTime: Boolean(p.tstEnabled) },
    });
    const horo = chart.horoscope(selectedYmd.value, 6);
    const natalDayBranchKey = chart.pillars.day.branchKey;
    const natalDayBranch = earthlyBranches[natalDayBranchKey];
    const dailyBranchKey = horo.daily.branchKey;
    const isTriple =
      natalDayBranchKey !== dailyBranchKey &&
      TRIPLE_COMBINES.some(
        (tc) => tc.branches.includes(natalDayBranchKey) && tc.branches.includes(dailyBranchKey),
      );
    let dayBranchRel = '平稳无刑冲';
    if (natalDayBranch.sixCombine.branch === dailyBranchKey) dayBranchRel = '与日支六合（气机顺遂）';
    else if (natalDayBranch.clash === dailyBranchKey) dayBranchRel = '与日支六冲（防变动急躁）';
    else if (natalDayBranch.harm === dailyBranchKey) dayBranchRel = '与日支六穿（沟通宜留白）';
    else if (isTriple) dayBranchRel = '与日支半合（助力增强）';

    return {
      natal: chart.chineseDate,
      dayMaster: `${chart.dayMaster}${chart.dayMasterElement}（${chart.fiveElements.strength}）`,
      dailyGz: horo.daily.ganZhi,
      dailyGod: horo.daily.tenGod,
      monthlyGz: horo.monthly.ganZhi,
      dayBranchRel,
      paibanLink: `/paiban?solar=${encodeURIComponent(p.solarDate)}&time=${encodeURIComponent(p.time)}&gender=${p.gender}`,
    };
  } catch {
    return null;
  }
});

function prevMonth() {
  if (viewMonth.value === 1) {
    viewYear.value -= 1;
    viewMonth.value = 12;
  } else {
    viewMonth.value -= 1;
  }
}

function nextMonth() {
  if (viewMonth.value === 12) {
    viewYear.value += 1;
    viewMonth.value = 1;
  } else {
    viewMonth.value += 1;
  }
}

function goToday() {
  viewYear.value = now.getFullYear();
  viewMonth.value = now.getMonth() + 1;
  selectedYmd.value = todayYmd;
}

function selectCell(cell: DayCell) {
  selectedYmd.value = cell.ymd;
  const [y, m] = parseYmd(cell.ymd);
  viewYear.value = y;
  viewMonth.value = m;
}

function runConvert() {
  try {
    if (convMode.value === 's2l') {
      const [y, m, d] = parseYmd(convSolar.value);
      const solar = Solar.fromYmd(y, m, d);
      const lunar = solar.getLunar();
      convResult.value = `公历 ${solar.toYmd()} 对应农历 ${lunar.getYearInChinese()}年 ${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}（${lunar.getYearInGanZhi()}年 ${lunar.getMonthInGanZhi()}月 ${lunar.getDayInGanZhi()}日）`;
      selectedYmd.value = solar.toYmd();
      viewYear.value = y;
      viewMonth.value = m;
    } else {
      const mVal = convLunarLeap.value ? -Math.abs(convLunarMonth.value) : Math.abs(convLunarMonth.value);
      const lunar = Lunar.fromYmd(convLunarYear.value, mVal, convLunarDay.value);
      const solar = lunar.getSolar();
      convResult.value = `农历 ${lunar.getYearInChinese()}年 ${lunar.getMonthInChinese()}月${lunar.getDayInChinese()} 对应公历 ${solar.toYmd()}（星期${solar.getWeekInChinese()}）`;
      selectedYmd.value = solar.toYmd();
      viewYear.value = solar.getYear();
      viewMonth.value = solar.getMonth();
    }
  } catch (err) {
    convResult.value = `日期转换失败，请检查输入的年月与闰月是否存在（${err instanceof Error ? err.message : '无效日期'}）`;
  }
}

onMounted(() => {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProfile>;
      if (parsed.solarDate && parsed.time) {
        profile.value = {
          solarDate: parsed.solarDate,
          time: parsed.time,
          gender: parsed.gender === 'female' ? 'female' : 'male',
          longitude: typeof parsed.longitude === 'number' ? parsed.longitude : undefined,
          tstEnabled: Boolean(parsed.tstEnabled),
        };
      }
    }
  } catch {
    // ignore storage errors
  }
});
</script>

<template>
  <main class="xt-wrap">
    <header class="xt-header">
      <div>
        <div class="xt-title-row">
          <span class="xt-seal">历法</span>
          <h1 class="xt-title">万年历与每日黄历</h1>
        </div>
        <p class="xt-subtitle">干支历法 · 二十四节气 · 十二时辰吉凶 · 结合个人生辰流日</p>
      </div>
      <div class="xt-header-links">
        <a class="xt-btn" href="/paiban">八字排盘 →</a>
        <a class="xt-btn" href="/hehun">八字合婚 →</a>
      </div>
    </header>

    <div class="cal-layout">
      <!-- 左侧：月历网格 -->
      <section class="xt-card cal-grid-card" aria-label="万年历月历">
        <div class="cal-toolbar">
          <div class="cal-nav-btns">
            <button type="button" class="xt-btn cal-arrow-btn" aria-label="上月" @click="prevMonth">‹</button>
            <div class="cal-ym-pick">
              <input v-model.number="viewYear" type="number" min="1900" max="2100" aria-label="年份" />
              <span>年</span>
              <select v-model.number="viewMonth" aria-label="月份">
                <option v-for="m in 12" :key="m" :value="m">{{ m }} 月</option>
              </select>
            </div>
            <button type="button" class="xt-btn cal-arrow-btn" aria-label="下月" @click="nextMonth">›</button>
          </div>
          <button type="button" class="xt-btn is-primary cal-today-btn" @click="goToday">今</button>
        </div>

        <div class="cal-weekdays">
          <span v-for="w in WEEKDAYS" :key="w" :class="{ 'is-wk': w === '六' || w === '日' }">周{{ w }}</span>
        </div>

        <div class="cal-days">
          <button
            v-for="cell in calendarCells"
            :key="cell.ymd"
            type="button"
            class="cal-cell"
            :class="{
              'is-out': !cell.inMonth,
              'is-today': cell.isToday,
              'is-selected': cell.isSelected,
              'is-weekend': cell.isWeekend,
            }"
            @click="selectCell(cell)"
          >
            <span class="cal-solar">{{ cell.day }}</span>
            <span class="cal-lunar" :class="{ 'is-term': Boolean(cell.jieQi), 'is-fest': Boolean(cell.festival) }">
              {{ cell.jieQi || cell.festival || cell.lunarText }}
            </span>
            <span class="cal-gz">{{ cell.dayGz }}</span>
          </button>
        </div>

        <div class="cal-jieqi-bar">
          <span>上一节气：<strong>{{ selectedDetail.prevJieQi }}</strong></span>
          <span>下一节气：<strong>{{ selectedDetail.nextJieQi }}</strong></span>
        </div>
      </section>

      <!-- 右侧：选中日期黄历详情 -->
      <section class="xt-card cal-detail-card" aria-label="当日黄历详情">
        <div class="cal-hero">
          <div>
            <div class="cal-hero-date">{{ selectedDetail.solarTitle }} · {{ selectedDetail.week }}</div>
            <div class="cal-hero-lunar">{{ selectedDetail.lunarTitle }} · {{ selectedDetail.xingZuo }}</div>
            <div class="cal-hero-gz">
              {{ selectedDetail.yearGz }} · {{ selectedDetail.monthGz }} · <strong>{{ selectedDetail.dayGz }}</strong>（{{ selectedDetail.dayNaYin }}）
            </div>
          </div>
          <div class="cal-hero-badges">
            <span class="xt-badge is-gold">{{ selectedDetail.zhiXing }}</span>
            <span class="xt-badge" :class="selectedDetail.tianShenLuck === '吉' ? 'is-good' : 'is-warn'">
              {{ selectedDetail.tianShen }}
            </span>
          </div>
        </div>

        <!-- 个人流日联动 -->
        <div class="cal-personal-box">
          <template v-if="personalTransit">
            <div class="cal-p-top">
              <strong>个人流日联动</strong>
              <a :href="personalTransit.paibanLink">查看命盘 →</a>
            </div>
            <p class="cal-p-line">
              本命 <code>{{ personalTransit.natal }}</code>（{{ personalTransit.dayMaster }}）
            </p>
            <p class="cal-p-line">
              当日流日 <strong>{{ personalTransit.dailyGz }}（{{ personalTransit.dailyGod }}）</strong> · {{ personalTransit.dayBranchRel }}
            </p>
          </template>
          <template v-else>
            <div class="cal-p-top">
              <strong>个人流日联动</strong>
              <a href="/paiban">去排盘设为档案 →</a>
            </div>
            <p class="cal-p-line">保存出生档案后，此处自动显示当日流日十神与日支冲合。</p>
          </template>
        </div>

        <!-- 宜忌 -->
        <div class="cal-yiji">
          <div class="cal-yiji-row">
            <span class="hx-yiji-badge is-yi">宜</span>
            <span>{{ selectedDetail.yi.join('、') || '诸事平顺' }}</span>
          </div>
          <div class="cal-yiji-row">
            <span class="hx-yiji-badge is-ji">忌</span>
            <span>{{ selectedDetail.ji.join('、') || '无特别禁忌' }}</span>
          </div>
        </div>

        <!-- 关键黄历要素（极简无框分隔） -->
        <div class="cal-meta-grid">
          <div class="cal-meta-item"><span>冲煞</span><strong>{{ selectedDetail.chongSha }}</strong></div>
          <div class="cal-meta-item"><span>二十八宿</span><strong>{{ selectedDetail.xiu }}</strong></div>
          <div class="cal-meta-item"><span>财 / 喜 / 福神</span><strong>{{ selectedDetail.caiShen }} · {{ selectedDetail.xiShen }} · {{ selectedDetail.fuShen }}</strong></div>
          <div class="cal-meta-item"><span>胎神占方</span><strong>{{ selectedDetail.taiShen }}</strong></div>
        </div>

        <details class="xt-disclosure">
          <summary>彭祖百忌与吉神凶煞</summary>
          <div class="xt-disclosure-body cal-meta-grid" style="margin-top:0.25rem">
            <div class="cal-meta-item is-full"><span>彭祖百忌</span><strong>{{ selectedDetail.pengZu }}</strong></div>
            <div class="cal-meta-item is-full"><span>吉神宜趋</span><strong>{{ selectedDetail.jiShen.join('、') || '无' }}</strong></div>
            <div class="cal-meta-item is-full"><span>凶煞宜忌</span><strong>{{ selectedDetail.xiongSha.join('、') || '无' }}</strong></div>
          </div>
        </details>
      </section>
    </div>

    <!-- 下方工具区：分页签切换，杜绝垂直堆叠 -->
    <section class="xt-card cal-lower-card" aria-label="时辰吉凶与日期换算">
      <div class="xt-card-head">
        <div class="xt-seg-group" role="tablist" aria-label="历法附表切换">
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': lowerTab === 'hours' }" @click="lowerTab = 'hours'">十二时辰吉凶</button>
          <button type="button" class="xt-seg-btn" :class="{ 'is-active': lowerTab === 'convert' }" @click="lowerTab = 'convert'">公历 ⇄ 农历换算</button>
        </div>
        <span v-if="lowerTab === 'hours'" class="cal-lower-date">{{ selectedDetail.ymd }}</span>
      </div>

      <div v-if="lowerTab === 'hours'" class="cal-hours-grid">
        <div v-for="t in selectedDetail.times" :key="t.gz" class="cal-hour-cell">
          <div class="cal-hour-top">
            <strong>{{ t.zhi }}时 · {{ t.gz }}</strong>
            <span class="cal-luck-tag" :class="t.luck === '吉' ? 'is-good' : 'is-warn'">{{ t.luck }}</span>
          </div>
          <div class="cal-hour-range">{{ t.range }} · {{ t.tianShen }}</div>
          <div class="cal-hour-yi">宜：{{ t.yi }}</div>
        </div>
      </div>

      <div v-else>
        <div class="cal-conv-mode">
          <button type="button" class="xt-btn" :class="{ 'is-primary': convMode === 's2l' }" @click="convMode = 's2l'">公历转农历</button>
          <button type="button" class="xt-btn" :class="{ 'is-primary': convMode === 'l2s' }" @click="convMode = 'l2s'">农历转公历</button>
        </div>

        <div v-if="convMode === 's2l'" class="xt-form-row">
          <div class="xt-field">
            <label for="conv-solar">公历日期</label>
            <input id="conv-solar" v-model="convSolar" type="date" />
          </div>
          <button type="button" class="xt-btn is-primary" @click="runConvert">换算并定位日历</button>
        </div>
        <div v-else class="xt-form-row">
          <div class="xt-field">
            <label for="conv-ly">农历年</label>
            <input id="conv-ly" v-model.number="convLunarYear" type="number" min="1900" max="2100" />
          </div>
          <div class="xt-field">
            <label for="conv-lm">农历月</label>
            <input id="conv-lm" v-model.number="convLunarMonth" type="number" min="1" max="12" />
          </div>
          <div class="xt-field">
            <label for="conv-ld">农历日</label>
            <input id="conv-ld" v-model.number="convLunarDay" type="number" min="1" max="30" />
          </div>
          <div class="xt-field">
            <label for="conv-leap">闰月</label>
            <select id="conv-leap" v-model="convLunarLeap">
              <option :value="false">平月</option>
              <option :value="true">闰月</option>
            </select>
          </div>
          <button type="button" class="xt-btn is-primary" @click="runConvert">换算并定位日历</button>
        </div>
        <p v-if="convResult" class="cal-conv-res">{{ convResult }}</p>
      </div>
    </section>

    <p class="xt-note">历法与节气采用纯前端离线推算，黄历宜忌仅供传统文化学习与民俗参考。</p>
  </main>
</template>

<style scoped>
.cal-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 0.95rem;
  align-items: start;
}

.cal-toolbar {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.45rem;
  margin-bottom: 0.75rem;
}

.cal-nav-btns {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 0.34rem;
  min-width: 0;
}

.cal-arrow-btn {
  min-height: 2.15rem;
  width: 2.15rem;
  padding: 0;
  font-size: 1.05rem;
  flex-shrink: 0;
}

.cal-today-btn {
  min-height: 2.15rem;
  padding: 0 0.72rem;
  font-family: var(--font-serif);
  flex-shrink: 0;
}

.cal-ym-pick {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-family: var(--font-serif);
  font-weight: 700;
  font-size: 0.88rem;
}

.cal-ym-pick input {
  width: 4.3rem;
  height: 2.15rem;
  padding: 0 0.3rem;
  border-radius: 0.45rem;
  border: 1px solid var(--xx-border-strong);
  background: var(--sl-color-bg);
  color: var(--sl-color-white);
  text-align: center;
  font-family: inherit;
  font-variant-numeric: tabular-nums;
}

.cal-ym-pick select {
  min-width: 4.1rem;
  height: 2.15rem;
  padding: 0 0.38rem;
  border-radius: 0.45rem;
  border: 1px solid var(--xx-border-strong);
  background: var(--sl-color-bg);
  color: var(--sl-color-white);
  font-family: inherit;
}

.cal-weekdays {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  text-align: center;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--sl-color-gray-3);
  padding-bottom: 0.42rem;
  border-bottom: 1px dashed var(--xx-border);
}

.cal-weekdays .is-wk {
  color: var(--xx-seal);
}

.cal-days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0.24rem;
  margin-top: 0.45rem;
}

.cal-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.08rem;
  padding: 0.4rem 0.12rem;
  border-radius: 0.48rem;
  border: 1px solid transparent;
  background: transparent;
  color: var(--sl-color-white);
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease;
}

.cal-cell:hover {
  background: var(--xx-surface-soft);
  border-color: var(--xx-border-strong);
}

.cal-cell.is-out {
  opacity: 0.34;
}

.cal-cell.is-weekend .cal-solar {
  color: var(--xx-seal);
}

.cal-cell.is-today {
  border-color: var(--xx-gold);
  background: var(--xx-gold-soft);
}

.cal-cell.is-selected {
  background: var(--xx-seal);
  border-color: var(--xx-seal);
  color: #fffaf4;
}

.cal-cell.is-selected .cal-solar,
.cal-cell.is-selected .cal-lunar,
.cal-cell.is-selected .cal-gz {
  color: #fffaf4 !important;
}

.cal-solar {
  font-size: 0.94rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.cal-lunar {
  font-size: 0.67rem;
  color: var(--sl-color-gray-2);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cal-lunar.is-term {
  color: var(--xx-auspicious);
  font-weight: 700;
}

.cal-lunar.is-fest {
  color: var(--xx-seal);
  font-weight: 600;
}

.cal-gz {
  font-size: 0.62rem;
  color: var(--sl-color-gray-3);
}

.cal-jieqi-bar {
  margin-top: 0.72rem;
  padding-top: 0.6rem;
  border-top: 1px dashed var(--xx-border);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.3rem 0.8rem;
  font-size: 0.75rem;
  color: var(--sl-color-gray-2);
}

.cal-hero {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.5rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px dashed var(--xx-border);
}

.cal-hero-date {
  font-family: var(--font-serif);
  font-size: 1.18rem;
  font-weight: 700;
  color: var(--xx-seal);
}

.cal-hero-lunar {
  margin-top: 0.16rem;
  font-size: 0.84rem;
  color: var(--sl-color-gray-1);
}

.cal-hero-gz {
  margin-top: 0.18rem;
  font-size: 0.8rem;
  color: var(--sl-color-gray-2);
}

.cal-hero-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  align-items: flex-start;
}

.cal-personal-box {
  margin-top: 0.72rem;
  padding: 0.66rem 0.82rem;
  border-radius: 0.55rem;
  background: var(--xx-surface-soft);
  font-size: 0.8rem;
}

.cal-p-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.22rem;
}

.cal-p-top a {
  color: var(--xx-seal);
  font-weight: 600;
  text-decoration: none;
}

.cal-p-line {
  margin: 0.14rem 0;
  line-height: 1.5;
}

.cal-yiji {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  margin-top: 0.78rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px dashed var(--xx-border);
}

.cal-yiji-row {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  font-size: 0.83rem;
  line-height: 1.55;
}

.cal-meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.65rem 0.9rem;
  margin-top: 0.75rem;
}

.cal-meta-item {
  display: flex;
  flex-direction: column;
  gap: 0.12rem;
}

.cal-meta-item.is-full {
  grid-column: 1 / -1;
}

.cal-meta-item span {
  font-size: 0.72rem;
  color: var(--sl-color-gray-3);
}

.cal-meta-item strong {
  font-size: 0.81rem;
  font-weight: 600;
  color: var(--sl-color-white);
  line-height: 1.48;
}

.cal-lower-card {
  margin-top: 0.95rem;
}

.cal-lower-date {
  font-size: 0.78rem;
  color: var(--sl-color-gray-3);
  font-variant-numeric: tabular-nums;
}

.cal-hours-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.55rem;
}

.cal-hour-cell {
  padding: 0.56rem 0.68rem;
  border-radius: 0.52rem;
  background: var(--xx-surface-soft);
}

.cal-hour-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.28rem;
  font-size: 0.82rem;
}

.cal-luck-tag {
  font-size: 0.68rem;
  padding: 0.06rem 0.36rem;
  border-radius: 999px;
  font-weight: 600;
}

.cal-luck-tag.is-good {
  background: var(--xx-auspicious-bg);
  color: var(--xx-auspicious);
}

.cal-luck-tag.is-warn {
  background: var(--xx-inauspicious-bg);
  color: var(--xx-inauspicious);
}

.cal-hour-range {
  margin-top: 0.18rem;
  font-size: 0.72rem;
  color: var(--sl-color-gray-3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cal-hour-yi {
  margin-top: 0.22rem;
  font-size: 0.73rem;
  color: var(--sl-color-gray-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cal-conv-mode {
  display: inline-flex;
  gap: 0.45rem;
  margin-bottom: 0.8rem;
}

.cal-conv-res {
  margin: 0.75rem 0 0;
  padding: 0.62rem 0.8rem;
  border-radius: 0.5rem;
  background: var(--xx-surface-soft);
  font-size: 0.84rem;
  line-height: 1.55;
  color: var(--sl-color-white);
}

@media (max-width: 900px) {
  .cal-layout {
    grid-template-columns: 1fr;
  }

  .cal-hours-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .cal-hours-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.46rem;
  }

  .cal-lower-date {
    display: none;
  }
}
</style>
