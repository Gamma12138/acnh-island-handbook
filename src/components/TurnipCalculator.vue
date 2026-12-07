<script setup>
import { computed, onMounted, ref } from "vue";
import { icon } from "../utils/icons.js";
import SelectMenu from "./SelectMenu.vue";
import {
  SLOT_LABELS,
  TURNIP_PATTERNS,
  emptySave,
  forecastTurnips,
  loadSave,
  saveArchive,
} from "../domain/turnip.js";

const week = ref(emptySave());
const forecast = computed(() => forecastTurnips(week.value));

const prevPatternOptions = [
  { value: "", label: "未知 / 首次记录" },
  ...TURNIP_PATTERNS.map((p) => ({ value: p.id, label: p.label })),
];

const prevPatternValue = computed({
  get: () => week.value.previousPattern ?? "",
  set: (value) => {
    persist({ ...week.value, previousPattern: value || null });
  },
});

function persist(next) {
  try {
    week.value = saveArchive(next);
  } catch {
    week.value = next;
  }
}

function onSundayInput(event) {
  const raw = event.target.value.trim();
  const parsed = raw === "" ? null : Number.parseInt(raw, 10);
  persist({
    ...week.value,
    sundayBuyPrice: Number.isInteger(parsed) && parsed >= 1 && parsed <= 999 ? parsed : null,
  });
}

function onSlotInput(index, event) {
  const raw = event.target.value.trim();
  const parsed = raw === "" ? null : Number.parseInt(raw, 10);
  const prices = [...week.value.prices];
  prices[index] = Number.isInteger(parsed) && parsed >= 1 && parsed <= 999 ? parsed : null;
  persist({ ...week.value, prices });
}

function clearWeek() {
  persist(emptySave());
}

const chartMetrics = computed(() => {
  const slots = forecast.value.slotForecasts;
  const rawMax = Math.max(
    180,
    ...slots.map((s) => Math.max(s.maxPrice, s.observedPrice ?? 0)),
  );
  const step = rawMax > 400 ? 150 : rawMax > 240 ? 100 : 50;
  const yMax = Math.ceil(rawMax / step) * step;
  const width = 680;
  const height = 220;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const xFor = (i) => padL + (i / (slots.length - 1)) * innerW;
  const yFor = (v) => padT + innerH - (v / yMax) * innerH;

  const upperPoints = slots.map((s, i) => `${xFor(i).toFixed(1)},${yFor(s.maxPrice).toFixed(1)}`);
  const lowerPoints = [...slots]
    .reverse()
    .map((s, revI) => {
      const i = slots.length - 1 - revI;
      return `${xFor(i).toFixed(1)},${yFor(s.minPrice).toFixed(1)}`;
    });
  const bandPath =
    forecast.value.isConsistent && slots.length
      ? `M ${upperPoints.join(" L ")} L ${lowerPoints.join(" L ")} Z`
      : "";

  const observedPoints = slots
    .map((s, i) =>
      s.observedPrice != null ? { i, x: xFor(i), y: yFor(s.observedPrice), price: s.observedPrice } : null,
    )
    .filter(Boolean);

  const observedLine = observedPoints.length
    ? observedPoints.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")
    : "";

  const gridLines = [];
  for (let val = 0; val <= yMax; val += step) {
    gridLines.push({ val, y: yFor(val) });
  }
  const dayLabels = [0, 2, 4, 6, 8, 10].map((idx) => ({
    label: SLOT_LABELS[idx].slice(0, 2),
    x: (xFor(idx) + xFor(idx + 1)) / 2,
  }));

  return {
    width,
    height,
    padL,
    padR,
    yMax,
    bandPath,
    observedPoints,
    observedLine,
    gridLines,
    dayLabels,
    xFor,
    yFor,
    slots,
  };
});

const days = [
  { label: "周一", am: 0, pm: 1 },
  { label: "周二", am: 2, pm: 3 },
  { label: "周三", am: 4, pm: 5 },
  { label: "周四", am: 6, pm: 7 },
  { label: "周五", am: 8, pm: 9 },
  { label: "周六", am: 10, pm: 11 },
];

onMounted(() => {
  try {
    week.value = loadSave();
  } catch {
    week.value = emptySave();
  }
});
</script>

<template>
  <div class="turnip-panel">
    <section class="today-card turnip-inputs-card" aria-labelledby="turnip-input-title">
      <div class="today-card-head">
        <div>
          <h2 id="turnip-input-title">本周报价录入</h2>
          <p>纯本地数学推演，实时收敛 4 种经典价格模型区间</p>
        </div>
        <button type="button" class="today-ghost-btn" @click="clearWeek">
          清空本周
        </button>
      </div>

      <div class="turnip-meta-row">
        <label class="turnip-field">
          <span>周日买入价（90–110）</span>
          <input
            type="number"
            inputmode="numeric"
            min="90"
            max="110"
            placeholder="例如 98"
            :value="week.sundayBuyPrice ?? ''"
            @input="onSundayInput"
          />
        </label>
        <div class="turnip-field">
          <span>上周走势（可选）</span>
          <SelectMenu
            v-model="prevPatternValue"
            :options="prevPatternOptions"
            aria-label="上周大头菜走势"
            class-name="today-select"
          />
        </div>
      </div>

      <div class="turnip-days-grid">
        <div v-for="day in days" :key="day.label" class="turnip-day-box">
          <strong>{{ day.label }}</strong>
          <label>
            <span>上午</span>
            <input
              type="number"
              inputmode="numeric"
              min="1"
              max="999"
              placeholder="AM"
              :aria-label="`${day.label}上午报价`"
              :value="week.prices[day.am] ?? ''"
              @input="onSlotInput(day.am, $event)"
            />
          </label>
          <label>
            <span>下午</span>
            <input
              type="number"
              inputmode="numeric"
              min="1"
              max="999"
              placeholder="PM"
              :aria-label="`${day.label}下午报价`"
              :value="week.prices[day.pm] ?? ''"
              @input="onSlotInput(day.pm, $event)"
            />
          </label>
        </div>
      </div>
    </section>

    <section class="today-card turnip-result-card" aria-labelledby="turnip-result-title">
      <div class="today-card-head">
        <div>
          <h2 id="turnip-result-title">{{ forecast.headline }}</h2>
          <p>{{ forecast.advice }}</p>
        </div>
        <div v-if="forecast.isConsistent" class="turnip-summary-pills">
          <span class="today-pill">保底最低 <strong>{{ forecast.guaranteedMinPrice }}</strong></span>
          <span class="today-pill is-accent">理论最高 <strong>{{ forecast.potentialMaxPrice }}</strong></span>
        </div>
      </div>

      <div v-if="forecast.isConsistent" class="turnip-patterns">
        <div
          v-for="item in forecast.patternForecasts"
          :key="item.pattern"
          class="turnip-pattern-row"
        >
          <div class="turnip-pattern-head">
            <strong>{{ item.label }}</strong>
            <span>{{ Math.round(item.probability * 100) }}%</span>
          </div>
          <div class="turnip-prob-track" aria-hidden="true">
            <span class="turnip-prob-fill" :style="{ width: `${Math.round(item.probability * 100)}%` }" />
          </div>
          <small v-if="item.probability > 0">预期区间 {{ item.minPrice }}–{{ item.maxPrice }} 铃钱</small>
          <small v-else>已排除</small>
        </div>
      </div>

      <div v-if="forecast.isConsistent" class="turnip-chart-wrap">
        <div class="turnip-chart-legend">
          <span><i class="legend-band" />模型预测范围</span>
          <span><i class="legend-obs" />已知实际报价</span>
        </div>
        <svg
          class="turnip-chart"
          :viewBox="`0 0 ${chartMetrics.width} ${chartMetrics.height}`"
          role="img"
          aria-label="本周大头菜价格走势预测图"
        >
          <g v-for="line in chartMetrics.gridLines" :key="line.val">
            <line
              :x1="chartMetrics.padL"
              :x2="chartMetrics.width - chartMetrics.padR"
              :y1="line.y"
              :y2="line.y"
              class="chart-grid"
            />
            <text :x="chartMetrics.padL - 8" :y="line.y + 4" class="chart-axis-y">
              {{ line.val }}
            </text>
          </g>
          <path v-if="chartMetrics.bandPath" :d="chartMetrics.bandPath" class="chart-band" />
          <path v-if="chartMetrics.observedLine" :d="chartMetrics.observedLine" class="chart-obs-line" />
          <circle
            v-for="pt in chartMetrics.observedPoints"
            :key="pt.i"
            :cx="pt.x"
            :cy="pt.y"
            r="4.5"
            class="chart-obs-dot"
          />
          <text
            v-for="day in chartMetrics.dayLabels"
            :key="day.label"
            :x="day.x"
            :y="chartMetrics.height - 10"
            class="chart-axis-x"
          >
            {{ day.label }}
          </text>
        </svg>
      </div>

      <div v-if="forecast.isConsistent" class="turnip-slot-table">
        <div
          v-for="slot in forecast.slotForecasts"
          :key="slot.slotIndex"
          class="turnip-slot-cell"
          :class="{
            'is-observed': slot.observedPrice != null,
            'is-peak': forecast.peakSlots.includes(slot.slotIndex),
          }"
        >
          <span>{{ slot.label }}</span>
          <strong v-if="slot.observedPrice != null">{{ slot.observedPrice }}</strong>
          <strong v-else>{{ slot.minPrice }}–{{ slot.maxPrice }}</strong>
        </div>
      </div>
    </section>
  </div>
</template>
