<script setup>
import { icon } from "../utils/icons.js";
import eventGuide from "../data/event-guide.json";

defineProps({
  title: { type: String, default: "活动与委托核对" },
});
</script>

<template>
  <section class="npc-flow-sources event-sources" aria-labelledby="event-sources-title">
    <div>
      <span>资料来源</span>
      <h2 id="event-sources-title">{{ title }}</h2>
    </div>
    <div class="npc-flow-source-links">
      <a v-for="source in eventGuide.sources" :key="source.url" :href="source.url" target="_blank" rel="noreferrer">
        {{ source.label }} <span v-html="icon('arrow', 13)" />
      </a>
    </div>
  </section>
</template>
