<script setup>
import { icon } from "../icons.js";
import npcFlow from "../data/npc-flow.json";
import villagerFlow from "../data/villager-flow.json";

const props = defineProps({
  mode: { type: String, required: true },
});
const tabs = [
  {
    mode: "flow/villagers",
    label: "岛民相处",
    icon: "heart",
    count: villagerFlow.phases.length,
  },
  { mode: "flow", label: "NPC 解锁", icon: "layers", count: npcFlow.phases.length },
];
const activeIndex = tabs.findIndex((tab) => tab.mode === props.mode);
</script>

<template>
  <div
    class="flow-subtabs"
    role="tablist"
    aria-label="解锁流程类别"
    :style="{ '--tab-index': activeIndex }"
  >
    <span class="tab-indicator" aria-hidden="true" />
    <a
      v-for="tab in tabs"
      :key="tab.mode"
      role="tab"
      :aria-selected="mode === tab.mode"
      :aria-current="mode === tab.mode ? 'page' : undefined"
      :href="`#islanders/${tab.mode}`"
    >
      <span v-html="icon(tab.icon, 17)" />
      <span>{{ tab.label }}</span>
      <small>{{ tab.count }}</small>
    </a>
  </div>
</template>
