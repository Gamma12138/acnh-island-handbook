<script setup>
import "../styles/villagers.css";
import { icon } from "../utils/icons.js";
import { activeNpcs } from "../domain/villagers.js";
import npcFlow from "../data/npc-flow.json";
import CharacterHero from "../components/CharacterHero.vue";
import FlowTabs from "../components/FlowTabs.vue";
import VillagerBackupDialog from "../components/VillagerBackupDialog.vue";

const assets = import.meta.env.BASE_URL + "assets/";
const npcsById = new Map(activeNpcs.map((row) => [row.id, row]));
const cards = ["Mabel", "Brewster", "Lottie"].map((nameEn) =>
  activeNpcs.find((row) => row.nameEn === nameEn),
);
</script>

<template>
  <section id="view-islanders" data-character-mode="flow" aria-labelledby="islanders-title">
    <CharacterHero
      mode="flow"
      kicker="ISLAND MILESTONES"
      title="NPC 解锁流程"
      copy="从服务处和博物馆出发，沿本体主线、免费更新与快乐家乐园 DLC 看懂谁会何时登场"
      postmark="ROUTE MAP"
      :cards="cards"
    >
      <template #progress>
        <span><span v-html="icon('layers', 16)" />3 段路线</span>
        <span><span v-html="icon('unlock', 16)" />本体 → 免费更新 → DLC</span>
      </template>
    </CharacterHero>
    <FlowTabs mode="flow" />
    <div class="npc-flow-shell">
      <aside class="npc-flow-notice">
        <span class="npc-flow-notice-icon" v-html="icon('layers', 22)" />
        <div>
          <strong>本体免费更新与付费 DLC 要分开看</strong>
          <p>2.0 和 3.0 会随本体免费更新加入；快乐家乐园需要购买 DLC 或持有对应 Expansion Pack 会员，并建立在完整游戏之上</p>
        </div>
        <span class="npc-flow-notice-badge">3 条路线</span>
      </aside>
      <div class="npc-flow-board">
        <section
          v-for="(phase, phaseIndex) in npcFlow.phases"
          :key="phase.id"
          class="npc-flow-phase"
          :class="`phase-${phase.id}`"
          :aria-labelledby="`flow-phase-${phase.id}`"
        >
          <header class="npc-flow-phase-head">
            <span class="npc-flow-phase-index" aria-hidden="true">0{{ phaseIndex + 1 }}</span>
            <div>
              <small>{{ phase.eyebrow }}</small>
              <h2 :id="`flow-phase-${phase.id}`">{{ phase.title }}</h2>
              <p>{{ phase.summary }}</p>
            </div>
          </header>
          <ol class="npc-flow-steps">
            <li
              v-for="(step, stepIndex) in phase.steps"
              :key="step.id"
              class="npc-flow-step"
              :id="`flow-${step.id}`"
            >
              <span class="npc-flow-step-number" aria-hidden="true">{{ String(stepIndex + 1).padStart(2, "0") }}</span>
              <div class="npc-flow-step-body">
                <div class="npc-flow-step-head">
                  <h3>{{ step.title }}</h3>
                  <span v-if="step.version" class="npc-flow-version">Ver. {{ step.version }}</span>
                </div>
                <p>{{ step.condition }}</p>
                <div class="npc-flow-people" :aria-label="`${step.title}相关 NPC`">
                  <template v-for="npcId in step.npcIds" :key="npcId">
                    <a
                      v-if="npcsById.get(npcId)"
                      class="npc-flow-person"
                      :href="`#islanders/npcs?npc=${encodeURIComponent(npcId)}`"
                      :aria-label="`查看${npcsById.get(npcId).name}的固定 NPC 档案`"
                    >
                      <img :src="assets + npcsById.get(npcId).icon" alt="" width="72" height="72" loading="lazy" decoding="async" />
                      <span>
                        <strong>{{ npcsById.get(npcId).name }}</strong>
                        <small lang="en">{{ npcsById.get(npcId).nameEn }}</small>
                      </span>
                      <span v-html="icon('arrow', 13)" />
                    </a>
                  </template>
                </div>
              </div>
            </li>
          </ol>
        </section>
      </div>
      <section class="npc-flow-sources" aria-labelledby="npc-flow-sources-title">
        <div>
          <span>资料来源</span>
          <h2 id="npc-flow-sources-title">解锁条件核对</h2>
        </div>
        <div class="npc-flow-source-links">
          <a v-for="source in npcFlow.sources" :key="source.url" :href="source.url" target="_blank" rel="noreferrer">
            {{ source.label }} <span v-html="icon('arrow', 13)" />
          </a>
        </div>
      </section>
    </div>
    <VillagerBackupDialog />
  </section>
</template>
