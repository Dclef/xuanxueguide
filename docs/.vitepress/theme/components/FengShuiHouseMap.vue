<script setup lang="ts">
import { computed, ref } from 'vue';
import type { DirKey, FengShuiSummary, FlyingStarCell, KuaDirectionItem, WuXingCN } from '../lib/bazi/astro/fengShui';
import { useUiLang } from '../lib/i18n';

const props = defineProps<{
  summary: FengShuiSummary;
}>();

const { tr } = useUiLang();

type ViewMode = '2d' | '3d';
const viewMode = ref<ViewMode>('2d');
const doorDir = ref<DirKey>('S');
const showStars = ref(true);
const showRooms = ref(true);
const rotZ = ref(-28);
const selectedKey = ref<DirKey | 'C'>('SE');

interface RoomCell {
  key: DirKey | 'C';
  dirLabel: string;
  trigram: string;
  element: WuXingCN;
  kua?: KuaDirectionItem;
  star: FlyingStarCell;
  zoneTone: 'golden' | 'good' | 'caution' | 'danger' | 'center';
  roomHint: string;
  isDoor: boolean;
}

const GRID_KEYS: Array<DirKey | 'C'> = ['SE', 'S', 'SW', 'E', 'C', 'W', 'NE', 'N', 'NW'];

const DOOR_OPTIONS: Array<{ key: DirKey; label: string }> = [
  { key: 'S', label: '正南' },
  { key: 'SE', label: '东南' },
  { key: 'E', label: '正东' },
  { key: 'NE', label: '东北' },
  { key: 'N', label: '正北' },
  { key: 'NW', label: '西北' },
  { key: 'W', label: '正西' },
  { key: 'SW', label: '西南' },
];

const kuaByDir = computed(() => {
  const map = new Map<DirKey, KuaDirectionItem>();
  for (const d of props.summary.directions) map.set(d.dir, d);
  return map;
});

const starByDir = computed(() => {
  const map = new Map<DirKey | 'C', FlyingStarCell>();
  for (const c of props.summary.flyingGrid) map.set(c.dir, c);
  return map;
});

const cells = computed<RoomCell[]>(() =>
  GRID_KEYS.map((key) => {
    const star = starByDir.value.get(key)!;
    if (key === 'C') {
      return {
        key: 'C',
        dirLabel: '中宫',
        trigram: '中',
        element: '土',
        star,
        zoneTone: star.starNum === 5 || star.starNum === 2 ? 'danger' : 'center',
        roomHint: '客厅明堂',
        isDoor: false,
      };
    }
    const kua = kuaByDir.value.get(key)!;
    const isHeavySha = star.starNum === 5 || star.starNum === 2;
    let zoneTone: RoomCell['zoneTone'] = kua.isAuspicious ? 'good' : 'caution';
    if (kua.isAuspicious && kua.isFavorableMatch && !isHeavySha) zoneTone = 'golden';
    else if (!kua.isAuspicious && (isHeavySha || kua.star === '绝命')) zoneTone = 'danger';
    else if (isHeavySha) zoneTone = 'caution';

    let roomHint = '过渡/储物';
    if (star.starNum === 5 || star.starNum === 2) roomHint = '宜静少动';
    else if (kua.star === '生气') roomHint = '书房/办公';
    else if (kua.star === '天医') roomHint = '主卧/休养';
    else if (kua.star === '延年') roomHint = '餐厅/客厅';
    else if (kua.star === '伏位') roomHint = '阅读/静坐';
    else if (star.starNum === 4) roomHint = '文昌书桌';
    else if (kua.star === '绝命' || kua.star === '五鬼') roomHint = '卫浴/收纳';

    return {
      key,
      dirLabel: kua.dirLabel,
      trigram: kua.trigram,
      element: kua.element,
      kua,
      star,
      zoneTone,
      roomHint,
      isDoor: doorDir.value === key,
    };
  }),
);

const activeCell = computed(() => cells.value.find((c) => c.key === selectedKey.value) || cells.value[0]);

const doorCell = computed(() => cells.value.find((c) => c.key === doorDir.value));

const doorAdvice = computed(() => {
  const dc = doorCell.value;
  if (!dc || !dc.kua) return '';
  const hasHeavySha = dc.star.starNum === 5 || dc.star.starNum === 2;
  if (dc.kua.isAuspicious && !hasHeavySha) {
    return `入户门在「${dc.dirLabel}」，属本命「${dc.kua.star}」吉方${dc.kua.isFavorableMatch ? '且契合八字喜用' : ''}——门厅保持明亮通风、鞋柜整齐不堆杂物即可聚气。`;
  }
  if (dc.kua.isAuspicious && hasHeavySha) {
    return `入户门在「${dc.dirLabel}」，本属命卦吉方「${dc.kua.star}」，但${props.summary.flyingYear}年逢「${dc.star.starName}」临门——今年门口宜常清净、垫素灰/浅白门垫，少放响铃与红色杂物。`;
  }
  return `入户门在「${dc.dirLabel}」，属本命「${dc.kua.star}」${hasHeavySha ? `且叠流年「${dc.star.starName}」` : ''}——无需焦虑改门，日常做到「门内有玄关缓冲、常亮柔和暖光、常关卫浴门、地面干爽」，主卧与书桌避开该方即可稳妥化解。`;
});

const sceneStyle = computed(() => {
  if (viewMode.value === '2d') return {};
  return {
    transform: `rotateX(55deg) rotateZ(${rotZ.value}deg)`,
  };
});

function elClass(el: WuXingCN): string {
  if (el === '木') return 'wx-wood';
  if (el === '火') return 'wx-fire';
  if (el === '土') return 'wx-earth';
  if (el === '金') return 'wx-metal';
  return 'wx-water';
}
</script>

<template>
  <div class="fsm-wrap" :aria-label="tr('房屋方位示意图（静态 2D / 3D）', 'Static 2D/3D house orientation map')">
    <div class="fsm-toolbar">
      <div class="fsm-seg" role="tablist" :aria-label="tr('示意图视角', 'Map view mode')">
        <button type="button" class="fsm-seg-btn" :class="{ 'is-active': viewMode === '2d' }" @click="viewMode = '2d'">
          {{ tr('2D 户型图', '2D Plan') }}
        </button>
        <button type="button" class="fsm-seg-btn" :class="{ 'is-active': viewMode === '3d' }" @click="viewMode = '3d'">
          {{ tr('3D 沙盘', '3D Model') }}
        </button>
      </div>

      <div class="fsm-controls">
        <label class="fsm-select-lbl">
          <span>{{ tr('入户门', 'Door') }}</span>
          <select v-model="doorDir">
            <option v-for="opt in DOOR_OPTIONS" :key="opt.key" :value="opt.key">{{ opt.label }}</option>
          </select>
        </label>
        <button type="button" class="fsm-toggle" :class="{ 'is-on': showStars }" @click="showStars = !showStars">
          {{ tr('飞星', 'Stars') }}
        </button>
        <button type="button" class="fsm-toggle" :class="{ 'is-on': showRooms }" @click="showRooms = !showRooms">
          {{ tr('布局', 'Rooms') }}
        </button>
        <template v-if="viewMode === '3d'">
          <button type="button" class="fsm-rot-btn" :title="tr('向左旋转', 'Rotate left')" @click="rotZ -= 45">⟲</button>
          <button type="button" class="fsm-rot-btn" :title="tr('复位视角', 'Reset')" @click="rotZ = -28">{{ tr('复位', 'Reset') }}</button>
          <button type="button" class="fsm-rot-btn" :title="tr('向右旋转', 'Rotate right')" @click="rotZ += 45">⟳</button>
        </template>
      </div>
    </div>

    <p class="fsm-hint">
      {{ tr('纯静态绘制（零 WebGL 零加载）· 传统洛书「上南下北、左东右西」· 点击任意宫格查看该方位调候建议', 'Pure static 2D/CSS-3D schematic · South on top, North on bottom · Click any sector for tips') }}
    </p>

    <div class="fsm-stage" :class="{ 'is-3d': viewMode === '3d' }">
      <div class="fsm-compass-edge is-top">{{ tr('南 · 离（火）', 'South (S)') }}</div>
      <div class="fsm-compass-edge is-bottom">{{ tr('北 · 坎（水）', 'North (N)') }}</div>
      <div class="fsm-compass-edge is-left">{{ tr('东', 'E') }}</div>
      <div class="fsm-compass-edge is-right">{{ tr('西', 'W') }}</div>

      <div class="fsm-scene" :class="{ 'is-3d': viewMode === '3d' }" :style="sceneStyle">
        <!-- 3D 底座厚度与半透明 cutaway 低矮外墙 -->
        <template v-if="viewMode === '3d'">
          <div class="fsm-plinth is-front"></div>
          <div class="fsm-plinth is-back"></div>
          <div class="fsm-plinth is-left"></div>
          <div class="fsm-plinth is-right"></div>
          <div class="fsm-wall is-north"></div>
          <div class="fsm-wall is-south"></div>
          <div class="fsm-wall is-east"></div>
          <div class="fsm-wall is-west"></div>
        </template>

        <div class="fsm-plan">
          <button
            v-for="cell in cells"
            :key="cell.key"
            type="button"
            class="fsm-room"
            :class="[`zone-${cell.zoneTone}`, { 'is-selected': selectedKey === cell.key, 'is-door': cell.isDoor }]"
            @click="selectedKey = cell.key"
          >
            <div class="fsm-room-top">
              <span class="fsm-room-dir">{{ cell.dirLabel }}</span>
              <span v-if="cell.isDoor" class="fsm-door-chip">{{ tr('门', 'D') }}</span>
              <span v-else-if="cell.kua?.isAuspicious && cell.kua?.isFavorableMatch && cell.zoneTone === 'golden'" class="fsm-star-mark" :title="tr('命卦与喜用双合', 'Golden overlap')">★</span>
            </div>

            <div class="fsm-room-mid">
              <strong v-if="cell.kua" class="fsm-kua-star">{{ cell.kua.star }}</strong>
              <strong v-else class="fsm-kua-star">{{ tr('中宫', 'Center') }}</strong>
              <span v-if="showStars" class="fsm-fly-badge" :class="`fly-${cell.star.tone}`">
                {{ cell.star.starNum }}{{ cell.star.starName.slice(1, 2) }}
              </span>
            </div>

            <div v-if="showRooms" class="fsm-room-hint">{{ cell.roomHint }}</div>
            <div v-if="viewMode === '3d' && cell.isDoor" class="fsm-door-pillar" aria-hidden="true">{{ tr('入户门', 'Door') }}</div>
          </button>
        </div>
      </div>
    </div>

    <div class="fsm-legend">
      <span class="fsm-leg"><i class="dot-golden"></i>{{ tr('黄金位（吉∩喜用）', 'Golden (Good+Fav)') }}</span>
      <span class="fsm-leg"><i class="dot-good"></i>{{ tr('命卦吉方', 'Auspicious') }}</span>
      <span class="fsm-leg"><i class="dot-caution"></i>{{ tr('平/留意位', 'Caution') }}</span>
      <span class="fsm-leg"><i class="dot-danger"></i>{{ tr('宜静忌动（绝命/五黄/二黑）', 'Keep Quiet (Sha/5/2)') }}</span>
    </div>

    <!-- 入户门自查 + 选中宫格详情 -->
    <div class="fsm-readout">
      <p class="fsm-door-msg"><strong>{{ tr('入户门自查：', 'Door Check: ') }}</strong>{{ doorAdvice }}</p>
      <div class="fsm-sel-box">
        <div class="fsm-sel-head">
          <strong>
            {{ activeCell.dirLabel }} · {{ activeCell.trigram }}（<span :class="elClass(activeCell.element)">{{ activeCell.element }}</span>）
          </strong>
          <span v-if="activeCell.kua" class="xt-badge" :class="activeCell.kua.isAuspicious ? 'is-good' : 'is-warn'">
            {{ tr('八宅：', 'Kua: ') }}{{ activeCell.kua.star }}
          </span>
          <span class="xt-badge" :class="activeCell.star.tone === 'auspicious' ? 'is-good' : activeCell.star.tone === 'caution' ? 'is-warn' : 'is-gold'">
            {{ summary.flyingYear }}{{ tr('飞星：', ' Star: ') }}{{ activeCell.star.starName }}
          </span>
          <span class="fsm-sel-room">{{ tr('建议：', 'Use: ') }}{{ activeCell.roomHint }}</span>
        </div>
        <p v-if="activeCell.kua" class="fsm-sel-desc">{{ activeCell.kua.tip }}</p>
        <p class="fsm-sel-desc"><strong>{{ tr('流年调和：', 'Annual Tip: ') }}</strong>{{ activeCell.star.meaning }}；{{ activeCell.star.remedy }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fsm-wrap {
  margin-top: 0.9rem;
  padding: 0.85rem 0.95rem;
  border-radius: 0.65rem;
  border: 1px solid var(--xx-border);
  background: var(--sl-color-bg);
}

.fsm-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 0.75rem;
}

.fsm-seg {
  display: inline-flex;
  padding: 0.16rem;
  border-radius: 999px;
  background: var(--xx-surface-soft);
  border: 1px solid var(--xx-border);
}

.fsm-seg-btn {
  padding: 0.28rem 0.72rem;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--sl-color-gray-2);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}

.fsm-seg-btn.is-active {
  background: var(--xx-seal);
  color: #fffaf4;
}

.fsm-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.36rem;
}

.fsm-select-lbl {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.75rem;
  color: var(--sl-color-gray-2);
}

.fsm-select-lbl select {
  height: 1.78rem;
  padding: 0 0.42rem;
  border-radius: 0.38rem;
  border: 1px solid var(--xx-border-strong);
  background: var(--xx-surface);
  color: var(--sl-color-white);
  font-size: 0.76rem;
}

.fsm-toggle,
.fsm-rot-btn {
  height: 1.78rem;
  padding: 0 0.55rem;
  border-radius: 0.38rem;
  border: 1px solid var(--xx-border);
  background: var(--xx-surface);
  color: var(--sl-color-gray-2);
  font-size: 0.74rem;
  font-weight: 600;
  cursor: pointer;
}

.fsm-toggle.is-on {
  border-color: var(--xx-gold);
  background: var(--xx-gold-soft);
  color: var(--xx-gold);
}

.fsm-hint {
  margin: 0.45rem 0 0;
  font-size: 0.73rem;
  color: var(--sl-color-gray-3);
}

.fsm-stage {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 0.6rem;
  padding: 1.9rem 1.85rem;
  border-radius: 0.58rem;
  background: radial-gradient(circle at 50% 45%, var(--xx-surface-soft), transparent 78%);
  overflow: hidden;
}

.fsm-stage.is-3d {
  perspective: 920px;
  padding: 3.1rem 1.2rem 3.4rem;
  overflow: visible;
  min-height: 22rem;
}

.fsm-compass-edge {
  position: absolute;
  font-family: var(--font-serif);
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--xx-gold);
  letter-spacing: 0.08em;
  pointer-events: none;
}

.fsm-compass-edge.is-top {
  top: 0.55rem;
  left: 50%;
  transform: translateX(-50%);
}

.fsm-compass-edge.is-bottom {
  bottom: 0.55rem;
  left: 50%;
  transform: translateX(-50%);
}

.fsm-compass-edge.is-left {
  left: 0.62rem;
  top: 50%;
  transform: translateY(-50%);
}

.fsm-compass-edge.is-right {
  right: 0.62rem;
  top: 50%;
  transform: translateY(-50%);
}

.fsm-scene {
  position: relative;
  width: 100%;
  max-width: 24.5rem;
  aspect-ratio: 1 / 1;
  transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
  transform-style: preserve-3d;
}

.fsm-scene.is-3d {
  max-width: 18.5rem;
}

.fsm-plan {
  position: relative;
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-template-rows: repeat(3, minmax(0, 1fr));
  gap: 3px;
  padding: 4px;
  border: 3px solid var(--xx-border-strong);
  border-radius: 0.32rem;
  background: var(--xx-border-strong);
  box-sizing: border-box;
  transform-style: preserve-3d;
}

.fsm-scene.is-3d .fsm-plan {
  box-shadow: 0 18px 34px rgba(0, 0, 0, 0.2);
}

/* 3D 底座厚度（下沉 16px）与低矮切面外墙（立起 26px） */
.fsm-plinth {
  position: absolute;
  pointer-events: none;
  background: color-mix(in srgb, var(--xx-border-strong) 82%, #3a2e22);
}

.fsm-plinth.is-front {
  left: 0;
  right: 0;
  bottom: 0;
  height: 14px;
  transform-origin: bottom;
  transform: rotateX(-90deg);
}

.fsm-plinth.is-back {
  left: 0;
  right: 0;
  top: 0;
  height: 14px;
  transform-origin: top;
  transform: rotateX(90deg);
}

.fsm-plinth.is-left {
  top: 0;
  bottom: 0;
  left: 0;
  width: 14px;
  transform-origin: left;
  transform: rotateY(-90deg);
}

.fsm-plinth.is-right {
  top: 0;
  bottom: 0;
  right: 0;
  width: 14px;
  transform-origin: right;
  transform: rotateY(90deg);
}

.fsm-wall {
  position: absolute;
  pointer-events: none;
  background: linear-gradient(to top, color-mix(in srgb, var(--xx-gold) 36%, var(--xx-surface)), color-mix(in srgb, var(--xx-surface) 45%, transparent));
  border: 1px solid color-mix(in srgb, var(--xx-gold) 45%, var(--xx-border-strong));
  opacity: 0.72;
}

.fsm-wall.is-south {
  left: 0;
  right: 0;
  top: 0;
  height: 24px;
  transform-origin: top;
  transform: rotateX(-90deg);
}

.fsm-wall.is-north {
  left: 0;
  right: 0;
  bottom: 0;
  height: 24px;
  transform-origin: bottom;
  transform: rotateX(90deg);
}

.fsm-wall.is-east {
  top: 0;
  bottom: 0;
  left: 0;
  width: 24px;
  transform-origin: left;
  transform: rotateY(90deg);
}

.fsm-wall.is-west {
  top: 0;
  bottom: 0;
  right: 0;
  width: 24px;
  transform-origin: right;
  transform: rotateY(-90deg);
}

.fsm-room {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 0.45rem 0.42rem;
  border: 1px solid transparent;
  border-radius: 0.16rem;
  text-align: left;
  cursor: pointer;
  color: var(--sl-color-white);
  background: var(--xx-surface);
  transition: filter 0.15s ease, box-shadow 0.15s ease;
  transform-style: preserve-3d;
}

.fsm-room:hover {
  filter: brightness(0.97);
}

.fsm-room.is-selected {
  box-shadow: inset 0 0 0 2.5px var(--xx-seal);
  z-index: 2;
}

.fsm-room.zone-golden {
  background: color-mix(in srgb, var(--xx-gold) 22%, var(--xx-surface));
}

.fsm-room.zone-good {
  background: color-mix(in srgb, var(--xx-auspicious-bg) 115%, var(--xx-surface));
}

.fsm-room.zone-caution {
  background: color-mix(in srgb, var(--xx-gold-soft) 95%, var(--xx-surface));
}

.fsm-room.zone-danger {
  background: color-mix(in srgb, var(--xx-seal-soft) 130%, var(--xx-surface));
}

.fsm-room.zone-center {
  background: var(--xx-surface-soft);
}

.fsm-room.is-door {
  outline: 2px dashed var(--xx-seal);
  outline-offset: -4px;
}

.fsm-room-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.2rem;
  width: 100%;
}

.fsm-room-dir {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--sl-color-gray-2);
}

.fsm-door-chip {
  display: inline-grid;
  place-items: center;
  padding: 0 0.26rem;
  height: 1.05rem;
  border-radius: 0.2rem;
  background: var(--xx-seal);
  color: #fffaf4;
  font-size: 0.64rem;
  font-weight: 700;
}

.fsm-star-mark {
  color: var(--xx-gold);
  font-size: 0.85rem;
  line-height: 1;
}

.fsm-room-mid {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.14rem;
  width: 100%;
}

.fsm-kua-star {
  font-family: var(--font-serif);
  font-size: 1.05rem;
  line-height: 1.15;
  color: var(--sl-color-white);
}

.fsm-fly-badge {
  font-size: 0.64rem;
  font-weight: 700;
  padding: 0.04rem 0.34rem;
  border-radius: 999px;
  background: var(--xx-surface);
  border: 1px solid var(--xx-border);
  color: var(--sl-color-gray-2);
}

.fsm-fly-badge.fly-auspicious {
  color: var(--xx-auspicious);
  border-color: color-mix(in srgb, var(--xx-auspicious) 45%, transparent);
}

.fsm-fly-badge.fly-caution {
  color: var(--xx-seal);
  border-color: color-mix(in srgb, var(--xx-seal) 45%, transparent);
}

.fsm-room-hint {
  font-size: 0.66rem;
  color: var(--sl-color-gray-2);
  text-align: center;
  width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fsm-door-pillar {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%) translateZ(26px) rotateX(-55deg);
  padding: 0.12rem 0.38rem;
  border-radius: 0.28rem;
  background: var(--xx-seal);
  color: #fffaf4;
  font-size: 0.65rem;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.25);
  pointer-events: none;
}

.fsm-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4rem 0.9rem;
  margin-top: 0.6rem;
  font-size: 0.72rem;
  color: var(--sl-color-gray-2);
}

.fsm-leg {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}

.fsm-leg i {
  display: inline-block;
  width: 0.72rem;
  height: 0.72rem;
  border-radius: 0.18rem;
  border: 1px solid var(--xx-border-strong);
}

.dot-golden {
  background: color-mix(in srgb, var(--xx-gold) 35%, var(--xx-surface));
}

.dot-good {
  background: var(--xx-auspicious-bg);
}

.dot-caution {
  background: var(--xx-gold-soft);
}

.dot-danger {
  background: var(--xx-seal-soft);
}

.fsm-readout {
  margin-top: 0.72rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.fsm-door-msg {
  margin: 0;
  padding: 0.56rem 0.72rem;
  border-radius: 0.48rem;
  background: var(--xx-surface-soft);
  font-size: 0.79rem;
  line-height: 1.56;
  color: var(--sl-color-gray-1);
}

.fsm-sel-box {
  padding: 0.62rem 0.76rem;
  border-radius: 0.48rem;
  border: 1px solid var(--xx-border);
  background: var(--xx-surface);
}

.fsm-sel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.55rem;
  font-size: 0.82rem;
  margin-bottom: 0.25rem;
}

.fsm-sel-room {
  font-size: 0.75rem;
  color: var(--sl-color-gray-2);
  font-weight: 600;
}

.fsm-sel-desc {
  margin: 0.18rem 0 0;
  font-size: 0.78rem;
  line-height: 1.56;
  color: var(--sl-color-gray-2);
}

@media (max-width: 520px) {
  .fsm-stage {
    padding: 1.75rem 1.15rem;
  }

  .fsm-stage.is-3d {
    padding: 2.5rem 0.5rem 2.7rem;
    min-height: 16.5rem;
  }

  .fsm-scene.is-3d {
    max-width: 14.5rem;
  }

  .fsm-kua-star {
    font-size: 0.9rem;
  }

  .fsm-room {
    padding: 0.32rem 0.26rem;
  }
}
</style>
