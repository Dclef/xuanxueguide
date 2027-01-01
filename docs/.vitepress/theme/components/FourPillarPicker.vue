<script setup lang="ts">
import { Solar } from 'lunar-typescript';
import { computed, ref } from 'vue';
import { bazi } from '../lib/bazi';
import {
  EARTHLY_BRANCHES,
  HEAVENLY_STEMS,
  earthlyBranches,
  heavenlyStems,
  type EarthlyBranchKey,
  type HeavenlyStemKey,
} from '../lib/bazi/data';
import {
  getFiveRatStem,
  getFiveTigerStem,
  getNaYinKey,
  getXunAndKongWang,
} from '../lib/bazi/utils';
import { t as baziT } from '../lib/bazi/i18n';
import { EL_LABEL, EL_SHORT } from '../lib/paiban-helpers';
import {
  BRANCH_EN_SHORT,
  STEM_EN_SHORT,
  fmtBaziTerm,
  fmtElShort,
} from '../lib/i18n';

type PillarSlot = 'year' | 'month' | 'day' | 'hour';
type PartType = 'stem' | 'branch';

const props = defineProps<{
  year: string;
  month: string;
  day: string;
  hour: string;
  isEn: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:year', v: string): void;
  (e: 'update:month', v: string): void;
  (e: 'update:day', v: string): void;
  (e: 'update:hour', v: string): void;
  (e: 'use-solar', payload: { date: string; time: string; lateCurrent: boolean }): void;
}>();

const STEM_CHARS = '甲乙丙丁戊己庚辛壬癸';
const BRANCH_CHARS = '子丑寅卯辰巳午未申酉戌亥';
const ZODIAC_ZH = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
const ZODIAC_EN = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
const MONTH_LABEL_ZH = ['冬月', '腊月', '正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月'];
const MONTH_LABEL_EN = ['M11', 'M12', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10'];
const HOUR_RANGES = ['23-1', '1-3', '3-5', '5-7', '7-9', '9-11', '11-13', '13-15', '15-17', '17-19', '19-21', '21-23'];

const SLOT_ORDER: PillarSlot[] = ['year', 'month', 'day', 'hour'];
const SLOT_META: Record<PillarSlot, { zh: string; en: string; shortZh: string; shortEn: string }> = {
  year: { zh: '年柱', en: 'Year', shortZh: '年', shortEn: 'Yr' },
  month: { zh: '月柱', en: 'Month', shortZh: '月', shortEn: 'Mo' },
  day: { zh: '日柱', en: 'Day', shortZh: '日', shortEn: 'Day' },
  hour: { zh: '时柱', en: 'Hour', shortZh: '时', shortEn: 'Hr' },
};

const activePillar = ref<PillarSlot>('year');
const activePart = ref<PartType>('stem');
const autoLink = ref(true);
const showPaste = ref(false);
const pasteText = ref('');
const pasteError = ref('');

function tr(zh: string, en: string): string {
  return props.isEn ? en : zh;
}

function hourToTimeIndex(hour: number): number {
  if (hour === 0) return 0;
  if (hour === 23) return 12;
  return Math.floor((hour + 1) / 2);
}

function stemCharToKey(ch: string): HeavenlyStemKey | null {
  const idx = STEM_CHARS.indexOf(ch);
  return idx >= 0 ? HEAVENLY_STEMS[idx] : null;
}

function branchCharToKey(ch: string): EarthlyBranchKey | null {
  const idx = BRANCH_CHARS.indexOf(ch);
  return idx >= 0 ? EARTHLY_BRANCHES[idx] : null;
}

function stemKeyToChar(key: HeavenlyStemKey): string {
  return STEM_CHARS[HEAVENLY_STEMS.indexOf(key)];
}

function branchKeyToChar(key: EarthlyBranchKey): string {
  return BRANCH_CHARS[EARTHLY_BRANCHES.indexOf(key)];
}

function isYangStem(key: HeavenlyStemKey): boolean {
  return heavenlyStems[key].yinYang === 'yang';
}

function isYangBranch(key: EarthlyBranchKey): boolean {
  return earthlyBranches[key].yinYang === 'yang';
}

function parseSlot(raw: string) {
  const s = (raw || '').replace(/\s+/g, '');
  let stem = '';
  let branch = '';
  if (s.length >= 1) {
    if (STEM_CHARS.includes(s[0])) stem = s[0];
    else if (BRANCH_CHARS.includes(s[0])) branch = s[0];
  }
  if (s.length >= 2) {
    if (!branch && BRANCH_CHARS.includes(s[1])) branch = s[1];
    else if (!stem && STEM_CHARS.includes(s[1])) stem = s[1];
  }
  const stemKey = stem ? stemCharToKey(stem) : null;
  const branchKey = branch ? branchCharToKey(branch) : null;
  const validParity =
    !stemKey || !branchKey || isYangStem(stemKey) === isYangBranch(branchKey);
  const complete = Boolean(stemKey && branchKey && validParity);
  const naYinZh = complete && stemKey && branchKey ? baziT(getNaYinKey(stemKey, branchKey)) : '';
  const kongWang = complete && stemKey && branchKey ? getXunAndKongWang(stemKey, branchKey).kongWang : null;
  return {
    raw: s,
    stem,
    branch,
    stemKey,
    branchKey,
    validParity,
    complete,
    naYin: naYinZh ? (props.isEn ? fmtBaziTerm(naYinZh, true) : naYinZh) : '',
    kongWang,
  };
}

const parsedSlots = computed(() => ({
  year: parseSlot(props.year),
  month: parseSlot(props.month),
  day: parseSlot(props.day),
  hour: parseSlot(props.hour),
}));

const activeParsed = computed(() => parsedSlots.value[activePillar.value]);

function emitSlot(slot: PillarSlot, value: string) {
  if (slot === 'year') emit('update:year', value);
  else if (slot === 'month') emit('update:month', value);
  else if (slot === 'day') emit('update:day', value);
  else emit('update:hour', value);
}

const expectedMonthStemKey = computed<HeavenlyStemKey | null>(() => {
  const ys = parsedSlots.value.year.stemKey;
  const mb = parsedSlots.value.month.branchKey;
  return ys && mb ? getFiveTigerStem(ys, mb) : null;
});

const expectedHourStemKey = computed<HeavenlyStemKey | null>(() => {
  const ds = parsedSlots.value.day.stemKey;
  const hb = parsedSlots.value.hour.branchKey;
  return ds && hb ? getFiveRatStem(ds, hb) : null;
});

const activeSuggestedStemKey = computed<HeavenlyStemKey | null>(() => {
  if (activePillar.value === 'month') return expectedMonthStemKey.value;
  if (activePillar.value === 'hour') return expectedHourStemKey.value;
  return null;
});

const monthRuleMismatch = computed(() => {
  const exp = expectedMonthStemKey.value;
  const cur = parsedSlots.value.month.stemKey;
  return Boolean(exp && cur && exp !== cur);
});

const hourRuleMismatch = computed(() => {
  const exp = expectedHourStemKey.value;
  const cur = parsedSlots.value.hour.stemKey;
  return Boolean(exp && cur && exp !== cur);
});

const stemItems = computed(() =>
  HEAVENLY_STEMS.map((key, idx) => {
    const ch = STEM_CHARS[idx];
    const meta = heavenlyStems[key];
    const el = EL_SHORT[meta.fiveElement];
    const isYang = meta.yinYang === 'yang';
    const isSuggested = activeSuggestedStemKey.value === key;
    const activeBranch = activeParsed.value.branchKey;
    const parityOk = !activeBranch || isYang === isYangBranch(activeBranch);
    return {
      key,
      ch,
      el,
      isYang,
      isSuggested,
      parityOk,
      sub: props.isEn
        ? `${isYang ? '+' : '−'}${fmtElShort(el, true)}`
        : `${isYang ? '阳' : '阴'}${EL_LABEL[el]}`,
      title: props.isEn
        ? `${STEM_EN_SHORT[ch] || ch} · ${isYang ? 'Yang' : 'Yin'} ${fmtElShort(el, true)}`
        : `${ch}（${isYang ? '阳' : '阴'}${EL_LABEL[el]}）`,
    };
  }),
);

const branchItems = computed(() => {
  const slot = activePillar.value;
  const curStem = activeParsed.value.stemKey;
  const willAutoDeriveStem =
    autoLink.value &&
    ((slot === 'month' && Boolean(parsedSlots.value.year.stemKey)) ||
      (slot === 'hour' && Boolean(parsedSlots.value.day.stemKey)));

  return EARTHLY_BRANCHES.map((key, idx) => {
    const ch = BRANCH_CHARS[idx];
    const meta = earthlyBranches[key];
    const el = EL_SHORT[meta.fiveElement];
    const isYang = meta.yinYang === 'yang';
    const disabled = Boolean(!willAutoDeriveStem && curStem && isYangStem(curStem) !== isYang);
    const derivedStemKey =
      slot === 'month' && parsedSlots.value.year.stemKey && autoLink.value
        ? getFiveTigerStem(parsedSlots.value.year.stemKey, key)
        : slot === 'hour' && parsedSlots.value.day.stemKey && autoLink.value
          ? getFiveRatStem(parsedSlots.value.day.stemKey, key)
          : null;

    let sub = '';
    if (slot === 'month') {
      sub = props.isEn ? MONTH_LABEL_EN[idx] : MONTH_LABEL_ZH[idx];
    } else if (slot === 'hour') {
      sub = HOUR_RANGES[idx];
    } else {
      sub = props.isEn ? ZODIAC_EN[idx] : ZODIAC_ZH[idx];
    }
    const derivedPrefix = derivedStemKey ? stemKeyToChar(derivedStemKey) : '';
    return {
      key,
      ch,
      el,
      isYang,
      disabled,
      sub,
      derivedPrefix,
      title: disabled
        ? tr('阴阳不配（阳干配阳支，阴干配阴支）', 'Parity mismatch (Yang pairs with Yang, Yin with Yin)')
        : derivedPrefix
          ? props.isEn
            ? `${BRANCH_EN_SHORT[ch] || ch} → ${derivedPrefix}${ch}`
            : `点选后按遁直配「${derivedPrefix}${ch}」`
          : props.isEn
            ? `${BRANCH_EN_SHORT[ch] || ch} (${ZODIAC_EN[idx]} · ${fmtElShort(el, true)})`
            : `${ch}（${ZODIAC_ZH[idx]} · ${isYang ? '阳' : '阴'}${EL_LABEL[el]}）`,
    };
  });
});

function selectSlot(slot: PillarSlot, part: PartType) {
  activePillar.value = slot;
  activePart.value = part;
}

function onPickStem(stemKey: HeavenlyStemKey) {
  const slot = activePillar.value;
  const ch = stemKeyToChar(stemKey);
  const curBranchKey = parsedSlots.value[slot].branchKey;
  const keepBranch = curBranchKey && isYangStem(stemKey) === isYangBranch(curBranchKey);
  emitSlot(slot, keepBranch && curBranchKey ? ch + branchKeyToChar(curBranchKey) : ch);

  if (autoLink.value) {
    if (slot === 'year' && parsedSlots.value.month.branchKey) {
      const mb = parsedSlots.value.month.branchKey;
      emitSlot('month', stemKeyToChar(getFiveTigerStem(stemKey, mb)) + branchKeyToChar(mb));
    } else if (slot === 'day' && parsedSlots.value.hour.branchKey) {
      const hb = parsedSlots.value.hour.branchKey;
      emitSlot('hour', stemKeyToChar(getFiveRatStem(stemKey, hb)) + branchKeyToChar(hb));
    }
  }
  activePart.value = 'branch';
}

function onPickBranch(branchKey: EarthlyBranchKey) {
  const slot = activePillar.value;
  const bCh = branchKeyToChar(branchKey);

  if (slot === 'month' && autoLink.value && parsedSlots.value.year.stemKey) {
    const ms = getFiveTigerStem(parsedSlots.value.year.stemKey, branchKey);
    emitSlot('month', stemKeyToChar(ms) + bCh);
    activePillar.value = 'day';
    activePart.value = 'stem';
    return;
  }

  if (slot === 'hour' && autoLink.value && parsedSlots.value.day.stemKey) {
    const hs = getFiveRatStem(parsedSlots.value.day.stemKey, branchKey);
    emitSlot('hour', stemKeyToChar(hs) + bCh);
    return;
  }

  const curStemKey = parsedSlots.value[slot].stemKey;
  if (curStemKey && isYangStem(curStemKey) !== isYangBranch(branchKey)) {
    return;
  }

  if (!curStemKey) {
    emitSlot(slot, bCh);
    activePart.value = 'stem';
    return;
  }

  emitSlot(slot, stemKeyToChar(curStemKey) + bCh);

  if (slot === 'year') {
    activePillar.value = 'month';
    activePart.value = autoLink.value && parsedSlots.value.year.stemKey ? 'branch' : 'stem';
  } else if (slot === 'month') {
    activePillar.value = 'day';
    activePart.value = 'stem';
  } else if (slot === 'day') {
    activePillar.value = 'hour';
    activePart.value = 'branch';
  }
}

function fixMonthByRule() {
  const mb = parsedSlots.value.month.branchKey;
  const exp = expectedMonthStemKey.value;
  if (mb && exp) emitSlot('month', stemKeyToChar(exp) + branchKeyToChar(mb));
}

function fixHourByRule() {
  const hb = parsedSlots.value.hour.branchKey;
  const exp = expectedHourStemKey.value;
  if (hb && exp) emitSlot('hour', stemKeyToChar(exp) + branchKeyToChar(hb));
}

function fillNow() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const c = bazi.withOptions({
    type: 'solar',
    dateStr: `${y}-${m}-${d}`,
    timeIndex: hourToTimeIndex(now.getHours()),
    gender: 'male',
    language: 'zh-CN',
  });
  emitSlot('year', c.pillars.year.ganZhi);
  emitSlot('month', c.pillars.month.ganZhi);
  emitSlot('day', c.pillars.day.ganZhi);
  emitSlot('hour', c.pillars.hour.ganZhi);
}

function applyPaste() {
  pasteError.value = '';
  const cleaned = pasteText.value.replace(/[\s,，、/·\-年柱月柱日柱时柱:：|]+/g, '');
  if (cleaned.length !== 8) {
    pasteError.value = tr('请输入 8 个干支字符，如：乙亥 辛巳 丙午 癸巳', 'Enter 8 GanZhi characters, e.g. 乙亥 辛巳 丙午 癸巳');
    return;
  }
  const pairs = [0, 2, 4, 6].map((i) => cleaned.slice(i, i + 2));
  const invalid = pairs.find((pair) => !parseSlot(pair).complete);
  if (invalid) {
    pasteError.value = tr(`「${invalid}」不是有效的阴阳相配干支`, `"${invalid}" is not a valid GanZhi pair`);
    return;
  }
  emitSlot('year', pairs[0]);
  emitSlot('month', pairs[1]);
  emitSlot('day', pairs[2]);
  emitSlot('hour', pairs[3]);
  pasteText.value = '';
  showPaste.value = false;
}

const allComplete = computed(() =>
  SLOT_ORDER.every((slot) => parsedSlots.value[slot].complete),
);

const matchedSolarDates = computed(() => {
  if (!allComplete.value) return [];
  try {
    const list = Solar.fromBaZi(
      `${parsedSlots.value.year.stem}${parsedSlots.value.year.branch}`,
      `${parsedSlots.value.month.stem}${parsedSlots.value.month.branch}`,
      `${parsedSlots.value.day.stem}${parsedSlots.value.day.branch}`,
      `${parsedSlots.value.hour.stem}${parsedSlots.value.hour.branch}`,
      2,
      1901,
    );
    return list
      .filter((s) => s.getYear() >= 1901 && s.getYear() <= 2099)
      .map((s) => {
        const date = `${s.getYear()}-${String(s.getMonth()).padStart(2, '0')}-${String(s.getDay()).padStart(2, '0')}`;
        const hh = String(s.getHour()).padStart(2, '0');
        const mm = String(s.getMinute()).padStart(2, '0');
        const branchIdx = hourToTimeIndex(s.getHour()) === 12 ? 0 : hourToTimeIndex(s.getHour());
        const bCh = BRANCH_CHARS[branchIdx] || '子';
        return {
          key: `${date}_${hh}:${mm}`,
          date,
          time: `${hh}:${mm}`,
          lateCurrent: s.getHour() === 23,
          label: props.isEn ? `${date} ${hh}:${mm}` : `${date} ${bCh}时 (${hh}:${mm})`,
        };
      });
  } catch {
    return [];
  }
});

const trayHint = computed(() => {
  const slot = activePillar.value;
  const cur = activeParsed.value;
  const slotName = props.isEn ? SLOT_META[slot].en : SLOT_META[slot].zh;

  if (slot === 'month' && autoLink.value && parsedSlots.value.year.stemKey) {
    const ys = parsedSlots.value.year.stem;
    if (activePart.value === 'branch') {
      return tr(
        `正在选${slotName} · 点地支即按五虎遁（年干${ys}）直配月干`,
        `Picking ${slotName} Branch · auto-derives stem via Year Stem ${ys}`,
      );
    }
    if (expectedMonthStemKey.value) {
      const expCh = stemKeyToChar(expectedMonthStemKey.value);
      return tr(
        `按年干「${ys}」五虎遁，${cur.branch}月正配「${expCh}」`,
        `By Five Tigers from ${ys}, ${cur.branch} Month uses "${expCh}"`,
      );
    }
  }
  if (slot === 'hour' && autoLink.value && parsedSlots.value.day.stemKey) {
    const ds = parsedSlots.value.day.stem;
    if (activePart.value === 'branch') {
      return tr(
        `正在选${slotName} · 点地支即按五鼠遁（日干${ds}）直配时干`,
        `Picking ${slotName} Branch · auto-derives stem via Day Stem ${ds}`,
      );
    }
    if (expectedHourStemKey.value) {
      const expCh = stemKeyToChar(expectedHourStemKey.value);
      return tr(
        `按日干「${ds}」五鼠遁，${cur.branch}时正配「${expCh}」`,
        `By Five Rats from ${ds}, ${cur.branch} Hour uses "${expCh}"`,
      );
    }
  }
  if (activePart.value === 'branch' && cur.stemKey) {
    return isYangStem(cur.stemKey)
      ? tr(`正在选${slotName}地支 · 阳干「${cur.stem}」配阳支`, `Picking ${slotName} Branch · Yang stem pairs with Yang branch`)
      : tr(`正在选${slotName}地支 · 阴干「${cur.stem}」配阴支`, `Picking ${slotName} Branch · Yin stem pairs with Yin branch`);
  }
  return activePart.value === 'stem'
    ? tr(`正在选${slotName}天干`, `Picking ${slotName} Heavenly Stem`)
    : tr(`正在选${slotName}地支`, `Picking ${slotName} Earthly Branch`);
});

function elClass(el: string): string {
  return `wx-${el}`;
}

function stemElClass(stemKey: HeavenlyStemKey | null): string {
  return stemKey ? elClass(EL_SHORT[heavenlyStems[stemKey].fiveElement]) : '';
}

function branchElClass(branchKey: EarthlyBranchKey | null): string {
  return branchKey ? elClass(EL_SHORT[earthlyBranches[branchKey].fiveElement]) : '';
}
</script>

<template>
  <div class="pb-fpp" :class="{ 'is-en': isEn }">
    <!-- Left / Top: 4 clickable pillar cards -->
    <div class="pb-fpp-pillars" role="group" :aria-label="tr('四柱干支选择器', 'Four Pillars Selector')">
      <div
        v-for="slot in SLOT_ORDER"
        :key="slot"
        class="pb-fpp-col"
        :class="{
          'is-active': activePillar === slot,
          'is-incomplete': !parsedSlots[slot].complete,
          'is-day': slot === 'day',
        }"
      >
        <div class="pb-fpp-col-head">
          <span>{{ tr(SLOT_META[slot].zh, SLOT_META[slot].en) }}</span>
          <em v-if="slot === 'day'" class="pb-fpp-dm-tag">{{ tr('日主', 'DM') }}</em>
        </div>

        <button
          type="button"
          class="pb-fpp-cell pb-fpp-cell-stem"
          :class="[
            stemElClass(parsedSlots[slot].stemKey),
            { 'is-focused': activePillar === slot && activePart === 'stem', 'is-empty': !parsedSlots[slot].stem },
          ]"
          :aria-pressed="activePillar === slot && activePart === 'stem'"
          :aria-label="tr(`${SLOT_META[slot].zh}天干 ${parsedSlots[slot].stem || '未选'}`, `${SLOT_META[slot].en} Stem ${parsedSlots[slot].stem || 'empty'}`)"
          @click="selectSlot(slot, 'stem')"
        >
          <span>{{ parsedSlots[slot].stem || tr('干', 'S') }}</span>
        </button>

        <button
          type="button"
          class="pb-fpp-cell pb-fpp-cell-branch"
          :class="[
            branchElClass(parsedSlots[slot].branchKey),
            { 'is-focused': activePillar === slot && activePart === 'branch', 'is-empty': !parsedSlots[slot].branch },
          ]"
          :aria-pressed="activePillar === slot && activePart === 'branch'"
          :aria-label="tr(`${SLOT_META[slot].zh}地支 ${parsedSlots[slot].branch || '未选'}`, `${SLOT_META[slot].en} Branch ${parsedSlots[slot].branch || 'empty'}`)"
          @click="selectSlot(slot, 'branch')"
        >
          <span>{{ parsedSlots[slot].branch || tr('支', 'B') }}</span>
        </button>

        <div class="pb-fpp-col-foot">
          <span
            v-if="parsedSlots[slot].complete"
            class="pb-fpp-nayin"
            :title="parsedSlots[slot].kongWang ? tr(`纳音：${parsedSlots[slot].naYin} · 旬空：${parsedSlots[slot].kongWang?.join('')}`, `${parsedSlots[slot].naYin} · Void: ${parsedSlots[slot].kongWang?.join('')}`) : parsedSlots[slot].naYin"
          >{{ parsedSlots[slot].naYin }}</span>
          <span v-else class="pb-fpp-warn">{{ !parsedSlots[slot].stem ? tr('选天干', 'Stem') : tr('选地支', 'Branch') }}</span>
        </div>
      </div>
    </div>

    <!-- Right / Bottom: tactile stem & branch selector tray -->
    <div class="pb-fpp-tray">
      <div class="pb-fpp-toolbar">
        <span class="pb-fpp-hint">{{ trayHint }}</span>
        <div class="pb-fpp-actions">
          <label class="pb-fpp-link-toggle" :title="tr('按年干五虎遁推月干、日干五鼠遁推时干', 'Auto-derive Month stem (Five Tigers) & Hour stem (Five Rats)')">
            <input v-model="autoLink" type="checkbox" />
            <span>{{ tr('五虎五鼠联动', 'Auto-derive') }}</span>
          </label>
          <button type="button" class="pb-fpp-mini-btn" @click="fillNow">{{ tr('填入此刻', 'Now') }}</button>
          <button type="button" class="pb-fpp-mini-btn" :aria-pressed="showPaste" @click="showPaste = !showPaste">{{ tr('粘贴', 'Paste') }}</button>
        </div>
      </div>

      <div v-if="showPaste" class="pb-fpp-paste-row">
        <input
          v-model="pasteText"
          type="text"
          class="pb-input pb-fpp-paste-input"
          :placeholder="tr('粘贴四柱，例如：乙亥 辛巳 丙午 癸巳', 'Paste 4 pillars, e.g. 乙亥 辛巳 丙午 癸巳')"
          @keydown.enter.prevent="applyPaste"
        />
        <button type="button" class="pb-fpp-mini-btn is-primary" @click="applyPaste">{{ tr('填入', 'Apply') }}</button>
        <span v-if="pasteError" class="pb-fpp-paste-err">{{ pasteError }}</span>
      </div>

      <!-- Heavenly Stems row -->
      <div class="pb-fpp-grid-row" :class="{ 'is-row-active': activePart === 'stem' }">
        <button
          type="button"
          class="pb-fpp-row-label"
          :class="{ 'is-active': activePart === 'stem' }"
          @click="activePart = 'stem'"
        >
          {{ tr('天干', 'Stems') }}
        </button>
        <div class="pb-fpp-grid pb-fpp-stems">
          <button
            v-for="item in stemItems"
            :key="item.key"
            type="button"
            class="pb-fpp-chip"
            :class="[
              `is-wx-${item.el}`,
              {
                'is-selected': activeParsed.stemKey === item.key,
                'is-suggested': item.isSuggested && activeParsed.stemKey !== item.key,
              },
            ]"
            :title="item.title"
            :aria-pressed="activeParsed.stemKey === item.key"
            @click="onPickStem(item.key)"
          >
            <span v-if="item.isSuggested" class="pb-fpp-dun-dot">{{ tr('遁', '·') }}</span>
            <span class="pb-fpp-chip-glyph">{{ item.ch }}</span>
            <span class="pb-fpp-chip-sub">{{ item.sub }}</span>
          </button>
        </div>
      </div>

      <!-- Earthly Branches row -->
      <div class="pb-fpp-grid-row" :class="{ 'is-row-active': activePart === 'branch' }">
        <button
          type="button"
          class="pb-fpp-row-label"
          :class="{ 'is-active': activePart === 'branch' }"
          @click="activePart = 'branch'"
        >
          {{ tr('地支', 'Branches') }}
        </button>
        <div class="pb-fpp-grid pb-fpp-branches">
          <button
            v-for="item in branchItems"
            :key="item.key"
            type="button"
            class="pb-fpp-chip"
            :class="[
              `is-wx-${item.el}`,
              {
                'is-selected': activeParsed.branchKey === item.key,
                'is-dimmed': item.disabled,
              },
            ]"
            :disabled="item.disabled"
            :title="item.title"
            :aria-pressed="activeParsed.branchKey === item.key"
            @click="onPickBranch(item.key)"
          >
            <span v-if="item.derivedPrefix" class="pb-fpp-derived">{{ item.derivedPrefix }}</span>
            <span class="pb-fpp-chip-glyph">{{ item.ch }}</span>
            <span class="pb-fpp-chip-sub">{{ item.sub }}</span>
          </button>
        </div>
      </div>

      <!-- Rule mismatch warnings + reverse solar date lookup -->
      <div v-if="monthRuleMismatch || hourRuleMismatch" class="pb-fpp-notices">
        <span v-if="monthRuleMismatch && expectedMonthStemKey" class="pb-fpp-notice">
          {{ tr(`月柱非五虎遁正排（应配「${stemKeyToChar(expectedMonthStemKey)}${parsedSlots.month.branch}」）`, `Month deviates from Five Tigers (expected "${stemKeyToChar(expectedMonthStemKey)}${parsedSlots.month.branch}")`) }}
          <button type="button" class="pb-fpp-link-btn" @click="fixMonthByRule">{{ tr('按遁修正', 'Fix') }}</button>
        </span>
        <span v-if="hourRuleMismatch && expectedHourStemKey" class="pb-fpp-notice">
          {{ tr(`时柱非五鼠遁正排（应配「${stemKeyToChar(expectedHourStemKey)}${parsedSlots.hour.branch}」）`, `Hour deviates from Five Rats (expected "${stemKeyToChar(expectedHourStemKey)}${parsedSlots.hour.branch}")`) }}
          <button type="button" class="pb-fpp-link-btn" @click="fixHourByRule">{{ tr('按遁修正', 'Fix') }}</button>
        </span>
      </div>

      <div v-if="allComplete" class="pb-fpp-match-bar">
        <template v-if="matchedSolarDates.length">
          <span class="pb-fpp-match-lbl">{{ tr('反查公历', 'Solar Match') }}:</span>
          <button
            v-for="m in matchedSolarDates"
            :key="m.key"
            type="button"
            class="pb-fpp-match-pill"
            :title="tr('点击切为公历排盘，可查看完整大运与流年', 'Switch to Solar mode to view Luck Pillars & Annuals')"
            @click="emit('use-solar', { date: m.date, time: m.time, lateCurrent: m.lateCurrent })"
          >
            {{ m.label }} ↗
          </button>
        </template>
        <span v-else class="pb-fpp-match-empty">
          {{ tr('1901–2099 年间无对应公历时刻（古例或非正排仍可直接起盘）', 'No matching solar date in 1901–2099 (direct Four-Pillar charting still works)') }}
        </span>
      </div>
    </div>
  </div>
</template>
