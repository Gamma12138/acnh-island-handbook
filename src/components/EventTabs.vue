<script setup>
import { RouterLink } from "vue-router";
import { icon } from "../utils/icons.js";
import eventGuide from "../data/event-guide.json";
import { villagers } from "../domain/villagers.js";

const props = defineProps({
  mode: { type: String, required: true },
});
const requestCount = eventGuide.requestGroups.reduce(
  (total, group) => total + group.requests.length,
  0,
);
const tabs = [
  {
    mode: "events/festivals",
    to: "/islanders/events/festivals",
    label: "节日活动",
    icon: "calendar",
    count: eventGuide.festivals.length + eventGuide.shoppingEvents.length,
  },
  {
    mode: "events/requests",
    to: "/islanders/events/requests",
    label: "NPC 委托",
    icon: "gift",
    count: requestCount,
  },
  {
    mode: "events/birthdays",
    to: "/islanders/events/birthdays",
    label: "生日日历",
    icon: "cake",
    count: villagers.length,
  },
];
const activeIndex = tabs.findIndex((tab) => tab.mode === props.mode);
</script>

<template>
  <div
    class="event-subtabs"
    role="tablist"
    aria-label="节日活动、NPC 委托与生日日历"
    :style="{ '--tab-index': activeIndex }"
  >
    <span class="tab-indicator" aria-hidden="true" />
    <RouterLink
      v-for="tab in tabs"
      :key="tab.mode"
      :to="tab.to"
      role="tab"
      :aria-selected="mode === tab.mode"
      :aria-current="mode === tab.mode ? 'page' : undefined"
    >
      <span v-html="icon(tab.icon, 17)" />
      <span>{{ tab.label }}</span>
      <small>{{ tab.count }}</small>
    </RouterLink>
  </div>
</template>
