<script setup lang="ts">
import { Solar } from 'lunar-typescript';
import { computed, onMounted, ref } from 'vue';
import { bazi } from '../lib/bazi';
import { heavenlyStems } from '../lib/bazi/data';
import { fmtGz, fmtWeek, useUiLang } from '../lib/i18n';
import { EL_SHORT } from '../lib/paiban-helpers';

interface SavedProfile {
  solarDate: string;
  time: string;
  gender: 'male' | 'female';
  longitude?: number;
  tstEnabled?: boolean;
}

const PROFILE_KEY = 'xx_user_profile_v1';
const { isEn, baziLang, lp, tr } = useUiLang();

const profile = ref<SavedProfile | null>(null);
const modalOpen = ref(false);
const formDate = ref('1995-05-15');
const formTime = ref('10:30');
const formGender = ref<'male' | 'female'>('male');
const toastMsg = ref('');
let toastTimer: number | undefined;

function showToast(msg: string) {
  toastMsg.value = msg;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastMsg.value = '';
  }, 2000);
}

function hourToTimeIndex(hour: number): number {
  if (hour === 0) return 0;
  if (hour === 23) return 12;
  return Math.floor((hour + 1) / 2);
}

const todayInfo = computed(() => {
  const now = new Date();
  const solar = Solar.fromDate(now);
  const lunar = solar.getLunar();
  const month = solar.getMonth();
  const day = solar.getDay();
  const year = solar.getYear();
  const week = solar.getWeekInChinese();
  const lunarStr = `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`;
  const yearGz = lunar.getYearInGanZhi();
  const monthGz = lunar.getMonthInGanZhi();
  const dayGz = lunar.getDayInGanZhi();
  const zhi = lunar.getZhiXing();
  const xiu = lunar.getXiu();
  const yi = lunar.getDayYi().slice(0, 6).join('、') || (isEn.value ? 'All auspicious' : '诸事平顺');
  const ji = lunar.getDayJi().slice(0, 6).join('、') || (isEn.value ? 'None notable' : '无特别禁忌');

  if (isEn.value) {
    const enDate = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return {
      title: `${enDate} · Lunar ${lunarStr}`,
      gzLine: `${fmtWeek(week, true)} · ${fmtGz(yearGz, true)} · ${fmtGz(monthGz, true)} · ${fmtGz(dayGz, true)}`,
      yi,
      ji,
      copyText: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} (${fmtWeek(week, true)}) Lunar ${lunarStr}\n${yearGz} / ${monthGz} / ${dayGz}\nAuspicious (宜): ${yi}\nAvoid (忌): ${ji}`,
    };
  }
  return {
    title: `${month} 月 ${day} 日 · ${lunarStr}`,
    gzLine: `周${week} · ${yearGz}年 ${monthGz}月 ${dayGz}日 · ${zhi}日 · ${xiu}宿`,
    yi,
    ji,
    copyText: `${solar.toYmd()}（周${week}）农历${lunarStr} ${yearGz}年 ${monthGz}月 ${dayGz}日 ${zhi}日 ${xiu}宿\n宜：${yi}\n忌：${ji}`,
  };
});

const personalDay = computed(() => {
  const p = profile.value;
  if (!p) return null;
  try {
    const hh = parseInt((p.time || '12:00').split(':')[0] || '12', 10);
    const chart = bazi.withOptions({
      type: 'solar',
      dateStr: `${p.solarDate} ${p.time}:00`,
      timeIndex: hourToTimeIndex(Number.isFinite(hh) ? hh : 12),
      gender: p.gender,
      language: baziLang.value,
      longitude: p.tstEnabled ? p.longitude : undefined,
      config: { trueSolarTime: Boolean(p.tstEnabled) },
    });
    const hs = chart.horoscope(new Date());
    const elShort = EL_SHORT[heavenlyStems[chart.pillars.day.stemKey].fiveElement];
    const query = new URLSearchParams({
      solar: p.solarDate,
      time: p.time,
      gender: p.gender,
      ...(p.tstEnabled && p.longitude ? { tst: '1', lon: String(p.longitude) } : {}),
    }).toString();
    return {
      chineseDate: chart.chineseDate,
      elClass: `wx-${elShort}`,
      dailyGz: hs.daily.ganZhi,
      dailyGod: hs.daily.tenGod,
      link: `${lp('/paiban')}?${query}`,
    };
  } catch {
    return null;
  }
});

function openModal() {
  if (profile.value) {
    formDate.value = profile.value.solarDate;
    formTime.value = profile.value.time;
    formGender.value = profile.value.gender;
  } else {
    formDate.value = '1995-05-15';
    formTime.value = '10:30';
    formGender.value = 'male';
  }
  modalOpen.value = true;
}

function saveProfile() {
  if (!formDate.value) return;
  const next: SavedProfile = {
    solarDate: formDate.value,
    time: formTime.value || '12:00',
    gender: formGender.value,
  };
  profile.value = next;
  localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
  modalOpen.value = false;
  showToast(tr('档案已保存', 'Profile saved'));
}

function clearProfile() {
  localStorage.removeItem(PROFILE_KEY);
  profile.value = null;
  modalOpen.value = false;
  showToast(tr('已清除档案', 'Profile cleared'));
}

async function copyToday() {
  try {
    await navigator.clipboard.writeText(todayInfo.value.copyText);
    showToast(tr('已复制今日干支', 'Copied today’s Pillars'));
  } catch {
    showToast(tr('无法访问剪贴板', 'Clipboard unavailable'));
  }
}

onMounted(() => {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<SavedProfile>;
      if (typeof p.solarDate === 'string' && typeof p.time === 'string') {
        profile.value = {
          solarDate: p.solarDate,
          time: p.time,
          gender: p.gender === 'female' ? 'female' : 'male',
          longitude: typeof p.longitude === 'number' ? p.longitude : undefined,
          tstEnabled: Boolean(p.tstEnabled),
        };
      }
    }
  } catch {
    // ignore invalid storage
  }
});
</script>

<template>
  <main class="hx-main">
    <section class="hx-banner">
      <svg class="hx-mountains" viewBox="0 0 1200 220" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,180 C120,125 220,155 340,108 C460,62 560,130 690,96 C820,62 940,118 1060,72 C1130,48 1170,70 1200,82 L1200,220 L0,220 Z" fill="var(--sl-color-gray-4)" opacity="0.2" />
        <path d="M0,194 C160,136 290,170 420,138 C550,106 680,156 840,126 C960,102 1090,130 1200,108 L1200,220 L0,220 Z" fill="var(--sl-color-gray-3)" opacity="0.18" />
        <path d="M0,208 C190,168 350,192 540,166 C720,138 900,180 1200,154 L1200,220 L0,220 Z" fill="var(--sl-color-bg)" opacity="0.78" />
      </svg>

      <div class="hx-banner-inner">
        <div class="hx-title-row">
          <h1 class="hx-title">{{ tr('玄学指南', 'Xuanxue Guide') }}</h1>
          <span class="hx-seal-vertical" aria-hidden="true">{{ tr('子平', '八字') }}</span>
        </div>
        <p class="hx-subtitle">{{ tr('命理史论 · 在线排盘 · 经典原文', 'BaZi Theory · Chart Engine · Classical Texts') }}</p>
      </div>
    </section>

    <div class="hx-rule" aria-hidden="true"><span class="hx-diamond"></span></div>

    <section class="hx-entries" :aria-label="tr('核心入口', 'Core sections')">
      <a class="hx-entry-card" :href="lp('/paiban')">
        <span class="hx-entry-top">
          <svg class="hx-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="2"></rect>
            <path d="M7.5 4v16M12 4v16M16.5 4v16"></path>
          </svg>
          <span class="hx-entry-arrow" aria-hidden="true">→</span>
        </span>
        <span class="hx-entry-title">{{ tr('八字排盘', 'BaZi Chart') }}</span>
        <span class="hx-entry-desc">{{ tr('专业细盘 · 真太阳时 · 大运流年', 'Four Pillars · True Solar Time · Luck Cycles') }}</span>
      </a>

      <a class="hx-entry-card" :href="lp('/guide/')">
        <span class="hx-entry-top">
          <svg class="hx-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
          </svg>
          <span class="hx-entry-arrow" aria-hidden="true">→</span>
        </span>
        <span class="hx-entry-title">{{ tr('阅读指南', 'Study Guide') }}</span>
        <span class="hx-entry-desc">{{ tr('史论起源 · 实操断法 · 流程图', 'Origins · Practical Reading · Flowcharts') }}</span>
      </a>

      <a class="hx-entry-card" href="/docs/" target="_self">
        <span class="hx-entry-top">
          <svg class="hx-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"></path>
            <path d="M20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"></path>
          </svg>
          <span class="hx-entry-arrow" aria-hidden="true">→</span>
        </span>
        <span class="hx-entry-title">{{ tr('玄学原文', 'Classical Texts (ZH)') }}</span>
        <span class="hx-entry-desc">{{ tr('山医命相卜经 · 160 余部古籍', '160+ archival Chinese classics') }}</span>
      </a>
    </section>

    <section class="hx-today-card" :aria-label="tr('今日干支历法', 'Today in Chinese Calendar')">
      <img class="hx-watermark" src="/Bagua.svg" alt="" aria-hidden="true" />
      <div class="hx-today-head">
        <div class="hx-today-big">{{ todayInfo.title }}</div>
        <div class="hx-today-gz">{{ todayInfo.gzLine }}</div>
      </div>

      <div class="hx-yiji">
        <div class="hx-yiji-item">
          <span class="hx-yiji-badge is-yi">{{ tr('宜', '宜') }}</span>
          <span class="hx-yiji-text">{{ todayInfo.yi }}</span>
        </div>
        <div class="hx-yiji-item">
          <span class="hx-yiji-badge is-ji">{{ tr('忌', '忌') }}</span>
          <span class="hx-yiji-text">{{ todayInfo.ji }}</span>
        </div>
      </div>

      <div class="hx-today-foot">
        <div class="hx-personal-line">
          <template v-if="personalDay">
            <span :class="personalDay.elClass">{{ personalDay.chineseDate }}</span>
            · {{ tr('个人流日', 'Day Pillar') }} <strong>{{ personalDay.dailyGz }} ({{ personalDay.dailyGod }})</strong>
          </template>
          <template v-else>{{ tr('填写出生档案后可显示个人流日', 'Save a birth profile to view your daily Ten God transit') }}</template>
        </div>
        <div class="hx-today-links">
          <button type="button" class="hx-link-btn" @click="openModal">
            {{ profile ? tr('编辑档案', 'Edit Profile') : tr('填写档案', 'Set Profile') }}
          </button>
          <a v-if="personalDay" class="hx-link-btn" :href="personalDay.link">{{ tr('查看命盘 →', 'View Chart →') }}</a>
          <a class="hx-link-btn" :href="lp('/calendar')">{{ tr('完整万年历 →', 'Calendar →') }}</a>
          <button type="button" class="hx-link-btn" @click="copyToday">{{ tr('复制', 'Copy') }}</button>
        </div>
      </div>
    </section>

    <section class="hx-tools-section" :aria-label="tr('传统术数工具', 'Classical Tools')">
      <div class="hx-section-head">
        <span class="hx-section-title">{{ tr('术数工具', 'Divination & Tools') }}</span>
        <span class="hx-section-sub">{{ tr('纯前端离线推算 · 联动指南与古籍原文', 'Runs locally in browser · no data uploaded') }}</span>
      </div>
      <div class="hx-tools-grid">
        <a class="hx-tool-card" :href="lp('/calendar')">
          <div class="hx-tool-top">
            <span class="hx-tool-seal">历</span>
            <span class="hx-entry-arrow" aria-hidden="true">→</span>
          </div>
          <span class="hx-tool-title">{{ tr('万年历黄历', 'Perpetual Calendar') }}</span>
          <span class="hx-tool-desc">{{ tr('节气宜忌 · 十二时辰 · 个人流日', 'Solar terms · 12 hours · daily transit') }}</span>
        </a>

        <a class="hx-tool-card" :href="lp('/hehun')">
          <div class="hx-tool-top">
            <span class="hx-tool-seal">合</span>
            <span class="hx-entry-arrow" aria-hidden="true">→</span>
          </div>
          <span class="hx-tool-title">{{ tr('八字合婚', 'BaZi Synastry') }}</span>
          <span class="hx-tool-desc">{{ tr('五行互补 · 夫妻宫 · 双人合盘', 'Elements · spouse palace · dual chart') }}</span>
        </a>

        <a class="hx-tool-card" :href="lp('/liuyao')">
          <div class="hx-tool-top">
            <span class="hx-tool-seal">爻</span>
            <span class="hx-entry-arrow" aria-hidden="true">→</span>
          </div>
          <span class="hx-tool-title">{{ tr('六爻纳甲', 'LiuYao Najia') }}</span>
          <span class="hx-tool-desc">{{ tr('铜钱摇卦 · 世应伏神 · 联动卜典', '3-coin cast · Six Gods & Relatives') }}</span>
        </a>

        <a class="hx-tool-card" :href="lp('/meihua')">
          <div class="hx-tool-top">
            <span class="hx-tool-seal">梅</span>
            <span class="hx-entry-arrow" aria-hidden="true">→</span>
          </div>
          <span class="hx-tool-title">{{ tr('梅花易数', 'MeiHua YiShu') }}</span>
          <span class="hx-tool-desc">{{ tr('时间报数测字 · 本互变体用生克', 'Time/number/text · Ti-Yong analysis') }}</span>
        </a>

        <a class="hx-tool-card" :href="lp('/qimen')">
          <div class="hx-tool-top">
            <span class="hx-tool-seal">奇</span>
            <span class="hx-entry-arrow" aria-hidden="true">→</span>
          </div>
          <span class="hx-tool-title">{{ tr('奇门遁甲', 'Qimen Dunjia') }}</span>
          <span class="hx-tool-desc">{{ tr('转盘时家拆补 · 九宫四盘克应', 'Rotating-plate 9 palaces & responses') }}</span>
        </a>

        <a class="hx-tool-card" :href="lp('/liuren')">
          <div class="hx-tool-top">
            <span class="hx-tool-seal">壬</span>
            <span class="hx-entry-arrow" aria-hidden="true">→</span>
          </div>
          <span class="hx-tool-title">{{ tr('大六壬', 'Da Liu Ren') }}</span>
          <span class="hx-tool-desc">{{ tr('天地盘四课三传 · 毕法赋参断', 'Four Lessons, Three Transmissions & Bifa Fu') }}</span>
        </a>

        <a class="hx-tool-card" :href="lp('/chenggu')">
          <div class="hx-tool-top">
            <span class="hx-tool-seal">骨</span>
            <span class="hx-entry-arrow" aria-hidden="true">→</span>
          </div>
          <span class="hx-tool-title">{{ tr('称骨算命', 'Bone Weight') }}</span>
          <span class="hx-tool-desc">{{ tr('袁天罡民俗歌诀 · 四项骨重浅解', 'ChengGu verses & plain gloss') }}</span>
        </a>
      </div>
    </section>

    <div
      v-if="modalOpen"
      class="hx-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hx-m-title"
      @click.self="modalOpen = false"
    >
      <form class="hx-modal" @submit.prevent="saveProfile">
        <h2 id="hx-m-title">{{ tr('我的命造档案', 'My Birth Profile') }}</h2>
        <div class="hx-form-grid">
          <div class="hx-field">
            <label for="hx-m-gender">{{ tr('性别', 'Gender') }}</label>
            <select id="hx-m-gender" v-model="formGender">
              <option value="male">{{ tr('乾造（男）', 'Male (乾造)') }}</option>
              <option value="female">{{ tr('坤造（女）', 'Female (坤造)') }}</option>
            </select>
          </div>
          <div class="hx-field">
            <label for="hx-m-date">{{ tr('公历出生日期', 'Birth Date (Solar)') }}</label>
            <input type="date" id="hx-m-date" v-model="formDate" min="1901-01-01" max="2099-12-31" required />
          </div>
          <div class="hx-field">
            <label for="hx-m-time">{{ tr('出生时间', 'Birth Time') }}</label>
            <input type="time" id="hx-m-time" v-model="formTime" required />
          </div>
        </div>
        <div class="hx-modal-actions">
          <button type="button" class="hx-pill-btn" @click="clearProfile">{{ tr('清除', 'Clear') }}</button>
          <button type="button" class="hx-pill-btn" @click="modalOpen = false">{{ tr('取消', 'Cancel') }}</button>
          <button type="submit" class="hx-pill-btn is-solid">{{ tr('保存', 'Save') }}</button>
        </div>
      </form>
    </div>

    <div class="hx-toast" :class="{ 'is-visible': !!toastMsg }" role="status" aria-live="polite">
      {{ toastMsg }}
    </div>
  </main>
</template>
