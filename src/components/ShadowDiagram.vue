<script setup>
import { computed } from "vue";

const props = defineProps({
  row: { type: Object, required: true },
});

const shadowSizes = {
  特小: 0.34,
  小: 0.47,
  中: 0.6,
  大: 0.74,
  特大: 0.87,
  巨大: 1,
  细长: 0.94,
  "特大（有背鳍）": 0.87,
};

const scale = computed(() => shadowSizes[props.row.shadow] ?? 0.6);
const body = computed(() => {
  if (props.row.kind === "sea") {
    return '<circle r="20"/><g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="18" cy="-15" r="3"/><circle cx="23" cy="-21" r="2"/></g>';
  }
  if (props.row.shadow === "细长") {
    return '<path d="M-35 6Q-28-8-7-4T35-3Q23 6 4 3T-35 6Z"/>';
  }
  return '<path d="M-32 0C-30-12-8-15 10-8L21-2 33-8 29 0 33 8 21 2 10 8C-8 15-30 12-32 0Z"/>';
});
const fin = computed(() =>
  props.row.shadow.includes("背鳍") ? '<path d="m-6-8 10-12 2 15Z"/>' : "",
);
</script>

<template>
  <svg class="shadow-diagram" aria-hidden="true" viewBox="0 0 84 46">
    <g fill="currentColor" :transform="`translate(42 23) scale(${scale})`">
      <g v-html="body" />
      <g v-if="fin" v-html="fin" />
    </g>
  </svg>
</template>
