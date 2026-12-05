<script setup>
import { computed } from "vue";
import { icon } from "../utils/icons.js";
import { kinds, monthLabel, periods } from "../domain/catalog.js";
import ShadowDiagram from "./ShadowDiagram.vue";

const props = defineProps({
  row: { type: Object, required: true },
  donated: { type: Boolean, default: false },
  lazy: { type: Boolean, default: false },
  open: { type: Boolean, default: false },
  hemisphere: { type: String, default: "north" },
  month: { type: Number, default: 0 },
});
const emit = defineEmits(["donate", "toggle"]);

const images = import.meta.env.BASE_URL + "assets/critters/";
const year = computed(() => props.row[props.hemisphere]);
const grouped = computed(() => [...periods(year.value)]);
const schedule = computed(() =>
  props.month
    ? year.value[props.month - 1]
    : grouped.value.map(([schedule]) => schedule).join(" / "),
);
const condition = computed(() =>
  [props.row.place, props.row.weather].filter(Boolean).join(" · "),
);
const number = computed(() => String(props.row.num).padStart(3, "0"));
const hemiName = computed(() =>
  props.hemisphere === "north" ? "北半球" : "南半球",
);
</script>

<template>
  <article class="critter" :class="`critter-${row.kind}`">
    <div class="critter-info">
      <div class="specimen-plate">
        <div class="specimen-copy">
          <span class="specimen-number" :aria-label="`图鉴编号 ${row.num}`">No. {{ number }}</span>
          <div class="specimen-caption">
            <h3>{{ row.name }}</h3>
            <p class="scientific-name" lang="la">{{ row.scientific }}</p>
          </div>
        </div>
        <div class="specimen-art">
          <img
            class="specimen-portrait"
            alt=""
            width="132"
            height="94"
            decoding="async"
            :loading="lazy ? 'lazy' : undefined"
            :src="`${images}portraits/${row.id}.webp`"
          />
        </div>
      </div>
      <dl class="specimen-facts">
        <div>
          <dt><span v-html="icon('location', 16)" />地点</dt>
          <dd>{{ condition }}</dd>
        </div>
        <div>
          <dt><span v-html="icon('clock', 16)" />时段</dt>
          <dd>{{ schedule }}</dd>
        </div>
      </dl>
    </div>
    <div class="critter-tools">
      <label :title="donated ? '取消捐赠记录' : '记录已捐赠'">
        <input
          type="checkbox"
          :data-donate="row.id"
          :aria-label="`${row.name}已捐赠`"
          :checked="donated"
          @change="emit('donate', $event.target.checked)"
        />
        <span class="donation-mark" v-html="icon(donated ? 'checked' : 'museum', 18)" />{{ donated ? "已捐" : "捐赠" }}
      </label>
      <button
        type="button"
        :data-detail="row.id"
        :aria-label="`${row.name}出没详情`"
        :aria-controls="`detail-${row.id}`"
        :aria-expanded="open"
        @click="emit('toggle')"
      >
        详情 <span v-html="icon('down', 16)" />
      </button>
    </div>
    <div class="critter-detail" :id="`detail-${row.id}`" :hidden="!open">
      <strong>{{ hemiName }}出现月份</strong>
      <div class="month-strip">
        <span
          v-for="(available, index) in year"
          :key="index"
          :class="{ available }"
          :aria-label="`${index + 1}月${available ? '出现' : '不出现'}`"
        >{{ index + 1 }}</span>
      </div>
      <p v-for="[schedule, months] in grouped" :key="schedule">
        <b>{{ monthLabel(months) }}</b> · {{ schedule }}
      </p>
      <div v-if="row.shadow || row.speed || row.unlock" class="critter-features">
        <div v-if="row.shadow" class="shadow-feature">
          <ShadowDiagram :row="row" />
          <span>{{ row.kind === "fish" ? "鱼影" : "潜水影" }}示意 <b>{{ row.shadow }}</b></span>
        </div>
        <div v-if="row.speed">
          <span v-html="icon('speed', 17)" />
          <span>移动速度 <b>{{ row.speed }}</b></span>
        </div>
        <div v-if="row.unlock">
          <span v-html="icon('unlock', 17)" />
          <span>解锁条件 <b>累计捕获{{ kinds[row.kind] }} {{ row.unlock }} 次</b></span>
        </div>
      </div>
    </div>
  </article>
</template>
