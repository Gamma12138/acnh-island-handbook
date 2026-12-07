<script setup>
import { RouterLink } from "vue-router";
import { icon } from "../utils/icons.js";
import { activeNpcs, villagers } from "../domain/villagers.js";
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
  <RouterLink v-if="mode === 'archive'" class="archive-return" to="/islanders/npcs">
    <span v-html="icon('arrow', 15)" />返回固定 NPC
  </RouterLink>
  <div v-else class="character-tabs" role="tablist" aria-label="角色类别">
    <RouterLink
      to="/islanders/villagers"
      role="tab"
      :aria-selected="mode === 'villagers'"
      :aria-current="mode === 'villagers' ? 'page' : undefined"
    >
      <span v-html="icon('users', 18)" />岛民<small>{{ villagers.length }}</small>
    </RouterLink>
    <RouterLink
      to="/islanders/today"
      role="tab"
      :aria-selected="mode === 'today' || mode === 'today/turnips'"
      :aria-current="mode === 'today' || mode === 'today/turnips' ? 'page' : undefined"
    >
      <span v-html="icon('sun', 18)" />今日岛务
    </RouterLink>
    <RouterLink
      to="/islanders/npcs"
      role="tab"
      :aria-selected="mode === 'npcs'"
      :aria-current="mode === 'npcs' ? 'page' : undefined"
    >
      <span v-html="icon('user', 18)" />固定 NPC<small>{{ activeNpcs.length }}</small>
    </RouterLink>
    <RouterLink
      to="/islanders/flow/villagers"
      role="tab"
      :aria-selected="mode === 'flow' || mode === 'flow/villagers'"
      :aria-current="mode === 'flow' || mode === 'flow/villagers' ? 'page' : undefined"
    >
      <span v-html="icon('layers', 18)" />解锁流程<small>2</small>
    </RouterLink>
    <RouterLink
      class="character-tab-events"
      to="/islanders/events/festivals"
      role="tab"
      :aria-selected="mode.startsWith('events/')"
      :aria-current="mode.startsWith('events/') ? 'page' : undefined"
    >
      <span v-html="icon('events', 18)" />节日活动/NPC委托<small>{{ requestCount }}</small>
    </RouterLink>
  </div>
</template>
