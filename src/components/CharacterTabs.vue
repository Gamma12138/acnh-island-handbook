<script setup>
import { icon } from "../icons.js";
import { activeNpcs, villagers } from "../villager-store.js";
import eventGuide from "../data/event-guide.json";

defineProps({
  mode: { type: String, required: true },
});

const requestCount = eventGuide.requestGroups.reduce(
  (total, group) => total + group.requests.length,
  0,
);
</script>

<template>
  <a v-if="mode === 'archive'" class="archive-return" href="#islanders/npcs">
    <span v-html="icon('arrow', 15)" />返回固定 NPC
  </a>
  <div v-else class="character-tabs" role="tablist" aria-label="角色类别">
    <a
      role="tab"
      :aria-selected="mode === 'villagers'"
      :aria-current="mode === 'villagers' ? 'page' : 'false'"
      href="#islanders/villagers"
    >
      <span v-html="icon('users', 18)" />岛民<small>{{ villagers.length }}</small>
    </a>
    <a
      role="tab"
      :aria-selected="mode === 'npcs'"
      :aria-current="mode === 'npcs' ? 'page' : 'false'"
      href="#islanders/npcs"
    >
      <span v-html="icon('user', 18)" />固定 NPC<small>{{ activeNpcs.length }}</small>
    </a>
    <a
      role="tab"
      :aria-selected="mode === 'flow' || mode === 'flow/villagers'"
      :aria-current="mode === 'flow' || mode === 'flow/villagers' ? 'page' : 'false'"
      href="#islanders/flow/villagers"
    >
      <span v-html="icon('layers', 18)" />解锁流程<small>2</small>
    </a>
    <a
      class="character-tab-events"
      role="tab"
      :aria-selected="mode.startsWith('events/')"
      :aria-current="mode.startsWith('events/') ? 'page' : 'false'"
      href="#islanders/events/festivals"
    >
      <span v-html="icon('events', 18)" />节日活动/NPC委托<small>{{ requestCount }}</small>
    </a>
  </div>
</template>
