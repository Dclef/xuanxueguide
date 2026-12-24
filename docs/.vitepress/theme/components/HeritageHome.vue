<script setup lang="ts">
import { Solar } from 'lunar-typescript';
import { computed, onMounted, ref } from 'vue';
import { bazi } from '../lib/bazi';
import { heavenlyStems } from '../lib/bazi/data';
import { EL_SHORT } from '../lib/paiban-helpers';

interface SavedProfile {
  solarDate: string;
  time: string;
  gender: 'male' | 'female';
  longitude?: number;
  tstEnabled?: boolean;
}

const PROFILE_KEY = 'xx_user_profile_v1';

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
  const week = solar.getWeekInChinese();
  const lunarStr = `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`;
  const yearGz = lunar.getYearInGanZhi();
  const monthGz = lunar.getMonthInGanZhi();
  const dayGz = lunar.getDayInGanZhi();
  const zhi = lunar.getZhiXing();
  const xiu = lunar.getXiu();
  const yi = lunar.getDayYi().slice(0, 6).join('、') || '诸事平顺';
  const ji = lunar.getDayJi().slice(0, 6).join('、') || '无特别禁忌';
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
      language: 'zh-CN',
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
      link: `/paiban?${query}`,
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
  showToast('档案已保存');
}

function clearProfile() {
  localStorage.removeItem(PROFILE_KEY);
  profile.value = null;
  modalOpen.value = false;
  showToast('已清除档案');
}

async function copyToday() {
  try {
    await navigator.clipboard.writeText(todayInfo.value.copyText);
    showToast('已复制今日干支');
  } catch {
    showToast('无法访问剪贴板');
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
          <h1 class="hx-title">玄学指南</h1>
          <span class="hx-seal-vertical" aria-hidden="true">子平</span>
        </div>
        <p class="hx-subtitle">命理史论 · 在线排盘 · 经典原文</p>
      </div>
    </section>

    <div class="hx-rule" aria-hidden="true"><span class="hx-diamond"></span></div>

    <section class="hx-entries" aria-label="核心入口">
      <a class="hx-entry-card" href="/paiban">
        <span class="hx-entry-top">
          <svg class="hx-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="2"></rect>
            <path d="M7.5 4v16M12 4v16M16.5 4v16"></path>
          </svg>
          <span class="hx-entry-arrow" aria-hidden="true">→</span>
        </span>
        <span class="hx-entry-title">八字排盘</span>
        <span class="hx-entry-desc">专业细盘 · 真太阳时 · 大运流年</span>
      </a>

      <a class="hx-entry-card" href="/guide/">
        <span class="hx-entry-top">
          <svg class="hx-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
          </svg>
          <span class="hx-entry-arrow" aria-hidden="true">→</span>
        </span>
        <span class="hx-entry-title">阅读指南</span>
        <span class="hx-entry-desc">史论起源 · 实操断法 · 流程图</span>
      </a>

      <a class="hx-entry-card" href="/docs/" target="_self">
        <span class="hx-entry-top">
          <svg class="hx-card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"></path>
            <path d="M20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"></path>
          </svg>
          <span class="hx-entry-arrow" aria-hidden="true">→</span>
        </span>
        <span class="hx-entry-title">玄学原文</span>
        <span class="hx-entry-desc">山医命相卜经 · 160 余部古籍</span>
      </a>
    </section>

    <section class="hx-today-card" aria-label="今日干支历法">
      <img class="hx-watermark" src="/Bagua.svg" alt="" aria-hidden="true" />
      <div class="hx-today-head">
        <div class="hx-today-big">{{ todayInfo.title }}</div>
        <div class="hx-today-gz">{{ todayInfo.gzLine }}</div>
      </div>

      <div class="hx-yiji">
        <div class="hx-yiji-item">
          <span class="hx-yiji-badge is-yi">宜</span>
          <span class="hx-yiji-text">{{ todayInfo.yi }}</span>
        </div>
        <div class="hx-yiji-item">
          <span class="hx-yiji-badge is-ji">忌</span>
          <span class="hx-yiji-text">{{ todayInfo.ji }}</span>
        </div>
      </div>

      <div class="hx-today-foot">
        <div class="hx-personal-line">
          <template v-if="personalDay">
            <span :class="personalDay.elClass">{{ personalDay.chineseDate }}</span>
            · 个人流日 <strong>{{ personalDay.dailyGz }}（{{ personalDay.dailyGod }}）</strong>
          </template>
          <template v-else>填写出生档案后可显示个人流日</template>
        </div>
        <div class="hx-today-links">
          <button type="button" class="hx-link-btn" @click="openModal">
            {{ profile ? '编辑档案' : '填写档案' }}
          </button>
          <a v-if="personalDay" class="hx-link-btn" :href="personalDay.link">查看命盘 →</a>
          <a class="hx-link-btn" href="/calendar">完整万年历 →</a>
          <button type="button" class="hx-link-btn" @click="copyToday">复制</button>
        </div>
      </div>
    </section>

    <section class="hx-tools-section" aria-label="传统术数工具">
      <div class="hx-section-head">
        <span class="hx-section-title">术数工具</span>
        <span class="hx-section-sub">纯前端离线推算 · 联动指南与古籍原文</span>
      </div>
      <div class="hx-tools-grid">
        <a class="hx-tool-card" href="/calendar">
          <div class="hx-tool-top">
            <span class="hx-tool-seal">历</span>
            <span class="hx-entry-arrow" aria-hidden="true">→</span>
          </div>
          <span class="hx-tool-title">万年历黄历</span>
          <span class="hx-tool-desc">节气宜忌 · 十二时辰 · 个人流日</span>
        </a>

        <a class="hx-tool-card" href="/hehun">
          <div class="hx-tool-top">
            <span class="hx-tool-seal">合</span>
            <span class="hx-entry-arrow" aria-hidden="true">→</span>
          </div>
          <span class="hx-tool-title">八字合婚</span>
          <span class="hx-tool-desc">五行互补 · 夫妻宫 · 双人合盘</span>
        </a>

        <a class="hx-tool-card" href="/liuyao">
          <div class="hx-tool-top">
            <span class="hx-tool-seal">爻</span>
            <span class="hx-entry-arrow" aria-hidden="true">→</span>
          </div>
          <span class="hx-tool-title">六爻纳甲</span>
          <span class="hx-tool-desc">铜钱摇卦 · 世应伏神 · 联动卜典</span>
        </a>

        <a class="hx-tool-card" href="/meihua">
          <div class="hx-tool-top">
            <span class="hx-tool-seal">梅</span>
            <span class="hx-entry-arrow" aria-hidden="true">→</span>
          </div>
          <span class="hx-tool-title">梅花易数</span>
          <span class="hx-tool-desc">时间报数测字 · 本互变体用生克</span>
        </a>

        <a class="hx-tool-card" href="/chenggu">
          <div class="hx-tool-top">
            <span class="hx-tool-seal">骨</span>
            <span class="hx-entry-arrow" aria-hidden="true">→</span>
          </div>
          <span class="hx-tool-title">称骨算命</span>
          <span class="hx-tool-desc">袁天罡民俗歌诀 · 四项骨重浅解</span>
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
        <h2 id="hx-m-title">我的命造档案</h2>
        <div class="hx-form-grid">
          <div class="hx-field">
            <label for="hx-m-gender">性别</label>
            <select id="hx-m-gender" v-model="formGender">
              <option value="male">乾造（男）</option>
              <option value="female">坤造（女）</option>
            </select>
          </div>
          <div class="hx-field">
            <label for="hx-m-date">公历出生日期</label>
            <input type="date" id="hx-m-date" v-model="formDate" min="1901-01-01" max="2099-12-31" required />
          </div>
          <div class="hx-field">
            <label for="hx-m-time">出生时间</label>
            <input type="time" id="hx-m-time" v-model="formTime" required />
          </div>
        </div>
        <div class="hx-modal-actions">
          <button type="button" class="hx-pill-btn" @click="clearProfile">清除</button>
          <button type="button" class="hx-pill-btn" @click="modalOpen = false">取消</button>
          <button type="submit" class="hx-pill-btn is-solid">保存</button>
        </div>
      </form>
    </div>

    <div class="hx-toast" :class="{ 'is-visible': !!toastMsg }" role="status" aria-live="polite">
      {{ toastMsg }}
    </div>
  </main>
</template>
