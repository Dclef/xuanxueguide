<script setup lang="ts">
import { Lunar, LunarYear } from 'lunar-typescript';
import { computed, watch } from 'vue';
import { fmtGz } from '../lib/i18n';

const props = withDefaults(
  defineProps<{
    year: number;
    month: number;
    day: number;
    leap: boolean;
    isEn: boolean;
    minYear?: number;
    maxYear?: number;
    idPrefix?: string;
    showPreview?: boolean;
    compact?: boolean;
  }>(),
  {
    minYear: 1901,
    maxYear: 2099,
    idPrefix: 'ld',
    showPreview: true,
    compact: false,
  },
);

const emit = defineEmits<{
  (e: 'update:year', v: number): void;
  (e: 'update:month', v: number): void;
  (e: 'update:day', v: number): void;
  (e: 'update:leap', v: boolean): void;
}>();

const MONTH_ZH = ['', '正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
const ZODIAC_ZH = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
const ZODIAC_EN = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
const DAY_ZH = [
  '',
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

interface YearMeta {
  year: number;
  gz: string;
  leapMonth: number;
  zodiacIdx: number;
}

const yearCache = new Map<number, YearMeta>();
function getYearMeta(y: number): YearMeta {
  let cached = yearCache.get(y);
  if (!cached) {
    const ly = LunarYear.fromYear(y);
    cached = {
      year: y,
      gz: ly.getGanZhi(),
      leapMonth: ly.getLeapMonth(),
      zodiacIdx: (((y - 4) % 12) + 12) % 12,
    };
    yearCache.set(y, cached);
  }
  return cached;
}

function tr(zh: string, en: string): string {
  return props.isEn ? en : zh;
}

const clampedYear = computed(() => {
  const y = Number.isFinite(props.year) ? Math.round(props.year) : 1995;
  return Math.min(props.maxYear, Math.max(props.minYear, y));
});

const yearOptions = computed(() => {
  const out: Array<{ value: number; label: string }> = [];
  for (let y = props.minYear; y <= props.maxYear; y += 1) {
    const meta = getYearMeta(y);
    if (props.isEn) {
      const leapTxt = meta.leapMonth ? ` · Leap M${meta.leapMonth}` : '';
      out.push({
        value: y,
        label: props.compact
          ? `${y} ${ZODIAC_EN[meta.zodiacIdx]}${meta.leapMonth ? ` (L${meta.leapMonth})` : ''}`
          : `${y} ${fmtGz(meta.gz, true)} · ${ZODIAC_EN[meta.zodiacIdx]}${leapTxt}`,
      });
    } else {
      const leapTxt = meta.leapMonth ? ` · 闰${MONTH_ZH[meta.leapMonth]}` : '';
      out.push({
        value: y,
        label: props.compact
          ? `${y} ${meta.gz}年${meta.leapMonth ? ` (闰${meta.leapMonth}月)` : ''}`
          : `${y} ${meta.gz}年（${ZODIAC_ZH[meta.zodiacIdx]}${leapTxt}）`,
      });
    }
  }
  return out;
});

interface MonthOpt {
  value: number; // positive 1..12, negative -1..-12 for leap
  monthAbs: number;
  isLeap: boolean;
  days: number;
  label: string;
}

const monthOptions = computed<MonthOpt[]>(() => {
  const y = clampedYear.value;
  try {
    const ly = LunarYear.fromYear(y);
    return ly
      .getMonths()
      .filter((m) => m.getYear() === y)
      .map((m) => {
        const rawM = m.getMonth();
        const isLeap = rawM < 0;
        const abs = Math.abs(rawM);
        const days = m.getDayCount();
        const label = props.isEn
          ? `${isLeap ? `Leap M${abs}` : `Month ${abs}`} (${days}d)`
          : `${isLeap ? `闰${MONTH_ZH[abs]}` : MONTH_ZH[abs]}（${days >= 30 ? '大' : '小'}${days}天）`;
        return { value: rawM, monthAbs: abs, isLeap, days, label };
      });
  } catch {
    return Array.from({ length: 12 }, (_, i) => {
      const abs = i + 1;
      return {
        value: abs,
        monthAbs: abs,
        isLeap: false,
        days: 30,
        label: props.isEn ? `Month ${abs}` : MONTH_ZH[abs],
      };
    });
  }
});

const selectedMonthValue = computed(() => {
  const candidate = props.leap ? -Math.abs(props.month) : Math.abs(props.month);
  const exists = monthOptions.value.some((m) => m.value === candidate);
  if (exists) return candidate;
  const fallback = monthOptions.value.find((m) => m.monthAbs === Math.abs(props.month) && !m.isLeap);
  return fallback ? fallback.value : monthOptions.value[0]?.value ?? 1;
});

const currentMonthMeta = computed(
  () => monthOptions.value.find((m) => m.value === selectedMonthValue.value) ?? monthOptions.value[0],
);

const dayOptions = computed(() => {
  const maxD = currentMonthMeta.value?.days ?? 30;
  return Array.from({ length: maxD }, (_, i) => {
    const d = i + 1;
    return {
      value: d,
      label: props.isEn ? `Day ${d}` : `${DAY_ZH[d]}（${d}）`,
    };
  });
});

const solarPreview = computed(() => {
  if (!props.showPreview) return '';
  try {
    const lunar = Lunar.fromYmd(clampedYear.value, selectedMonthValue.value, Math.min(props.day, currentMonthMeta.value?.days ?? 30));
    const solar = lunar.getSolar();
    return props.isEn
      ? `Solar: ${solar.toYmd()}`
      : `对应公历 ${solar.toYmd()}`;
  } catch {
    return '';
  }
});

function sanitizeForYearOrMonth() {
  const candidate = props.leap ? -Math.abs(props.month) : Math.abs(props.month);
  const match = monthOptions.value.find((m) => m.value === candidate);
  if (!match) {
    const reg = monthOptions.value.find((m) => m.monthAbs === Math.abs(props.month) && !m.isLeap) ?? monthOptions.value[0];
    if (reg) {
      if (props.month !== reg.monthAbs) emit('update:month', reg.monthAbs);
      if (props.leap !== reg.isLeap) emit('update:leap', reg.isLeap);
      if (props.day > reg.days) emit('update:day', reg.days);
    }
  } else if (props.day > match.days) {
    emit('update:day', match.days);
  }
  if (props.day < 1) emit('update:day', 1);
}

watch(() => [props.year, props.month, props.leap, props.day], sanitizeForYearOrMonth);

function onYearChange(e: Event) {
  const y = Number((e.target as HTMLSelectElement).value);
  emit('update:year', y);
  // Immediately clamp leap/day against the newly selected year
  try {
    const ly = LunarYear.fromYear(y);
    const ms = ly.getMonths().filter((m) => m.getYear() === y);
    const candidate = props.leap ? -Math.abs(props.month) : Math.abs(props.month);
    const found = ms.find((m) => m.getMonth() === candidate);
    if (!found && props.leap) {
      emit('update:leap', false);
    }
    const effective = found ?? ms.find((m) => m.getMonth() === Math.abs(props.month)) ?? ms[0];
    if (effective && props.day > effective.getDayCount()) {
      emit('update:day', effective.getDayCount());
    }
  } catch {
    // ignore
  }
}

function onMonthChange(e: Event) {
  const raw = Number((e.target as HTMLSelectElement).value);
  const meta = monthOptions.value.find((m) => m.value === raw);
  if (!meta) return;
  emit('update:month', meta.monthAbs);
  emit('update:leap', meta.isLeap);
  if (props.day > meta.days) {
    emit('update:day', meta.days);
  }
}

function onDayChange(e: Event) {
  emit('update:day', Number((e.target as HTMLSelectElement).value));
}
</script>

<template>
  <div class="ld-picker" :class="{ 'is-compact': compact }">
    <div class="ld-fields">
      <div class="ld-field ld-field-year">
        <label :for="`${idPrefix}-ly`">{{ tr('农历年', 'Lunar Year') }}</label>
        <select :id="`${idPrefix}-ly`" class="ld-select" :value="clampedYear" @change="onYearChange">
          <option v-for="o in yearOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </div>

      <div class="ld-field ld-field-month">
        <label :for="`${idPrefix}-lm`">{{ tr('农历月（含闰月）', 'Month (incl. Leap)') }}</label>
        <select :id="`${idPrefix}-lm`" class="ld-select" :value="selectedMonthValue" @change="onMonthChange">
          <option v-for="o in monthOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </div>

      <div class="ld-field ld-field-day">
        <label :for="`${idPrefix}-ld`">{{ tr('农历日', 'Day') }}</label>
        <select :id="`${idPrefix}-ld`" class="ld-select" :value="Math.min(day, currentMonthMeta?.days ?? 30)" @change="onDayChange">
          <option v-for="o in dayOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </div>

      <slot name="extra" />
    </div>

    <div v-if="solarPreview" class="ld-preview">
      <span>{{ solarPreview }}</span>
    </div>
  </div>
</template>

<style scoped>
.ld-picker {
  display: flex;
  flex-direction: column;
  gap: 0.34rem;
  min-width: 0;
  width: 100%;
}

.ld-fields {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.55rem;
}

.ld-field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  min-width: 0;
}

.ld-field label {
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--sl-color-gray-2);
  white-space: nowrap;
}

.ld-select {
  height: 2.2rem;
  padding: 0 0.58rem;
  border-radius: 0.42rem;
  border: 1px solid var(--xx-border-strong);
  background: var(--sl-color-bg);
  color: var(--sl-color-white);
  font-family: inherit;
  font-size: 0.84rem;
  font-variant-numeric: tabular-nums;
  max-width: 100%;
}

.ld-select:focus {
  outline: none;
  border-color: var(--xx-seal);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--xx-seal) 20%, transparent);
}

.ld-field-year .ld-select {
  min-width: 11.4rem;
}

.ld-field-month .ld-select {
  min-width: 8.6rem;
}

.ld-field-day .ld-select {
  min-width: 6.2rem;
}

.ld-picker.is-compact .ld-fields {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  gap: 0.5rem;
}

.ld-picker.is-compact .ld-field-year,
.ld-picker.is-compact .ld-fields :deep(> .xt-field) {
  grid-column: 1 / -1;
}

.ld-picker.is-compact .ld-select {
  width: 100%;
  min-width: 0;
}

.ld-preview {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  font-size: 0.72rem;
  color: var(--sl-color-gray-2);
  background: var(--xx-surface-soft);
  border: 1px solid var(--xx-border);
  border-radius: 999px;
  padding: 0.12rem 0.55rem;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 680px) {
  .ld-fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.52rem;
  }

  .ld-field-year {
    grid-column: 1 / -1;
  }

  .ld-select {
    width: 100%;
    min-width: 0 !important;
  }

  .ld-fields :deep(> .pb-field),
  .ld-fields :deep(> .xt-field) {
    grid-column: 1 / -1;
  }
}
</style>
