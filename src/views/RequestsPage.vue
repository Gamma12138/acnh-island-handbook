<script setup>
import "../styles/villagers.css";
import { icon } from "../utils/icons.js";
import { activeNpcs } from "../domain/villagers.js";
import eventGuide from "../data/event-guide.json";
import CharacterHero from "../components/CharacterHero.vue";
import EventTabs from "../components/EventTabs.vue";
import EventSources from "../components/EventSources.vue";
import VillagerBackupDialog from "../components/VillagerBackupDialog.vue";

const assets = import.meta.env.BASE_URL + "assets/";
const npcsById = new Map(activeNpcs.map((row) => [row.id, row]));
const cards = ["Gulliver", "Wisp", "Pascal"].map((nameEn) =>
  activeNpcs.find((row) => row.nameEn === nameEn),
);
const requestCount = eventGuide.requestGroups.reduce(
  (total, group) => total + group.requests.length,
  0,
);

function requestIcon(id) {
  if (id === "medicine") return "heart";
  if (id === "celeste-stars") return "sparkle";
  return "gift";
}

function eventPeople(request) {
  return (request.npcIds ?? [])
    .map((id) => npcsById.get(id))
    .filter(Boolean);
}
</script>

<template>
  <section id="view-islanders" data-character-mode="events/requests" aria-labelledby="islanders-title">
    <CharacterHero
      mode="events/requests"
      kicker="ISLAND REQUEST BOARD"
      title="NPC 委托"
      copy="把特殊来访、岛民日常、季节事件和度假区任务整理成可以照着完成的流程"
      postmark="EVENT BOARD"
      :cards="cards"
    >
      <template #progress>
        <span><span v-html="icon('gift', 16)" />{{ requestCount }} 条委托流程</span>
        <span><span v-html="icon('layers', 16)" />{{ eventGuide.requestGroups.length }} 类来源</span>
      </template>
    </CharacterHero>
    <div class="event-guide-shell">
      <EventTabs mode="events/requests" />
      <div class="request-groups">
        <section
          v-for="group in eventGuide.requestGroups"
          :key="group.id"
          class="request-group"
          :aria-labelledby="`request-group-${group.id}`"
        >
          <header>
            <span>{{ group.eyebrow }}</span>
            <div>
              <h2 :id="`request-group-${group.id}`">{{ group.title }}</h2>
              <p>{{ group.summary }}</p>
            </div>
          </header>
          <div class="request-list">
            <details v-for="request in group.requests" :key="request.id" class="request-card">
              <summary>
                <span class="request-icon" v-html="icon(requestIcon(request.id), 18)" />
                <span class="request-title">
                  <strong>{{ request.title }}</strong>
                  <small>{{ request.trigger }}</small>
                </span>
                <span class="request-reward">{{ request.reward }}</span>
                <i class="chevron" />
              </summary>
              <div class="request-card-body">
                <div class="request-people">
                  <a
                    v-for="npc in eventPeople(request)"
                    :key="npc.id"
                    :href="`#islanders/npcs?npc=${encodeURIComponent(npc.id)}`"
                    :aria-label="`查看${npc.name}的 NPC 档案`"
                  >
                    <img :src="assets + npc.icon" alt="" width="40" height="40" loading="lazy" decoding="async" />
                    <span>{{ npc.name }}</span>
                  </a>
                </div>
                <ol>
                  <li v-for="step in request.steps" :key="step">{{ step }}</li>
                </ol>
              </div>
            </details>
          </div>
        </section>
      </div>
      <EventSources title="NPC 委托条件说明" />
    </div>
    <VillagerBackupDialog />
  </section>
</template>
