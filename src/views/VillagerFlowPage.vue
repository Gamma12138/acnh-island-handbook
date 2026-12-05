<script setup>
import "../styles/villagers.css";
import { RouterLink } from "vue-router";
import { icon } from "../utils/icons.js";
import { villagers } from "../domain/villagers.js";
import villagerFlow from "../data/villager-flow.json";
import CharacterHero from "../components/CharacterHero.vue";
import FlowTabs from "../components/FlowTabs.vue";
import VillagerBackupDialog from "../components/VillagerBackupDialog.vue";

const assets = import.meta.env.BASE_URL + "assets/";
const caseVillager = villagers.find((row) => row.id === villagerFlow.caseVillagerId);
const cards = villagerFlow.heroVillagerIds
  .map((id) => villagers.find((row) => row.id === id))
  .filter(Boolean);
</script>

<template>
  <section id="view-islanders" data-character-mode="flow/villagers" aria-labelledby="islanders-title">
    <CharacterHero
      mode="flow/villagers"
      kicker="NEIGHBOR FRIENDSHIP ROUTE"
      title="岛民相处流程"
      copy="从初次搬入、每日问候和送礼开始，沿好感门槛一路理解岛民请求、专属互动与照片判定"
      postmark="FRIENDSHIP ROUTE"
      :cards="cards"
    >
      <template #progress>
        <span><span v-html="icon('heart', 16)" />{{ villagerFlow.phases.length }} 个相处阶段</span>
        <span><span v-html="icon('gift', 16)" />30 点解锁送礼</span>
        <span><span v-html="icon('camera', 16)" />150 点开始有照片</span>
      </template>
    </CharacterHero>
    <FlowTabs mode="flow/villagers" />
    <div class="villager-flow-shell">
      <section class="villager-flow-lead" aria-labelledby="villager-flow-lead-title">
        <div class="villager-flow-lead-copy">
          <span><span v-html="icon('heart', 17)" />RELATIONSHIP BASICS</span>
          <h2 id="villager-flow-lead-title">{{ villagerFlow.intro.title }}</h2>
          <p>{{ villagerFlow.intro.summary }}</p>
          <ol>
            <li v-for="(item, index) in villagerFlow.dailyRoutine" :key="item.title">
              <span aria-hidden="true">{{ String(index + 1).padStart(2, "0") }}</span>
              <div>
                <strong>{{ item.title }}</strong>
                <p>{{ item.detail }}</p>
              </div>
            </li>
          </ol>
        </div>
        <aside v-if="caseVillager" class="villager-flow-case" aria-labelledby="villager-flow-case-title">
          <figure>
            <img :src="assets + caseVillager.photo" :alt="`${caseVillager.name}的照片素材`" width="640" height="640" loading="lazy" decoding="async" />
            <figcaption><span v-html="icon('camera', 14)" />关系走到照片阶段后，最终获得的就是这类居民照片</figcaption>
          </figure>
          <div class="villager-flow-case-copy">
            <span class="villager-flow-case-kicker">EXAMPLE NEIGHBOR</span>
            <h2 id="villager-flow-case-title">{{ caseVillager.name }}<small lang="en">{{ caseVillager.nameEn }}</small></h2>
            <p>{{ caseVillager.personality }} · {{ caseVillager.hobby }} · {{ caseVillager.species }}</p>
            <dl>
              <div><dt>生日</dt><dd>{{ caseVillager.birthday }}</dd></div>
              <div><dt>偏好颜色</dt><dd>{{ caseVillager.colors.join(" / ") }}</dd></div>
              <div><dt>偏好风格</dt><dd>{{ caseVillager.styles.join(" / ") }}</dd></div>
              <div><dt>喜欢的歌</dt><dd>{{ caseVillager.favoriteSong }}</dd></div>
            </dl>
            <RouterLink to="/islanders/villagers">在岛民图鉴查看{{ caseVillager.name }} <span v-html="icon('arrow', 13)" /></RouterLink>
          </div>
        </aside>
      </section>

      <section class="villager-flow-route" aria-labelledby="villager-flow-route-title">
        <header class="villager-flow-section-head">
          <div>
            <span><span v-html="icon('layers', 16)" />FIVE PHASES</span>
            <h2 id="villager-flow-route-title">岛民从相识到照片的完整流程</h2>
          </div>
          <p>同一位岛民的好感独立计算。下面的例子以古乃欣说明，但礼物偏好需要按每位居民自己的资料调整</p>
        </header>
        <div class="villager-flow-board">
          <article
            v-for="phase in villagerFlow.phases"
            :key="phase.id"
            class="villager-flow-phase"
            :class="`phase-${phase.id}`"
          >
            <header>
              <span aria-hidden="true">{{ phase.number }}</span>
              <div>
                <h3>{{ phase.title }}</h3>
                <p>{{ phase.summary }}</p>
              </div>
            </header>
            <ul>
              <li v-for="step in phase.steps" :key="step.title">
                <strong>{{ step.title }}</strong>
                <p>{{ step.detail }}</p>
              </li>
            </ul>
            <p class="villager-flow-case-note"><span>古乃欣</span>{{ phase.caseNote }}</p>
          </article>
        </div>
      </section>

      <section class="villager-friendship-stages" aria-labelledby="villager-friendship-stages-title">
        <header class="villager-flow-section-head">
          <div>
            <span><span v-html="icon('unlock', 16)" />FRIENDSHIP LEVELS</span>
            <h2 id="villager-friendship-stages-title">好感门槛与解锁互动</h2>
          </div>
          <p>好感范围是 0–255。照片从 150 点开始出现概率，255 点也不是保底</p>
        </header>
        <div class="villager-stage-track">
          <article v-for="stage in villagerFlow.stages" :key="stage.score">
            <span>{{ stage.score }}</span>
            <small>{{ stage.range }}</small>
            <h3>{{ stage.title }}</h3>
            <p>{{ stage.detail }}</p>
          </article>
        </div>
      </section>

      <section class="villager-gift-guide" aria-labelledby="villager-gift-guide-title">
        <header class="villager-flow-section-head">
          <div>
            <span><span v-html="icon('gift', 16)" />GIFT POINTS</span>
            <h2 id="villager-gift-guide-title">送礼好感度机制</h2>
          </div>
          <p>达到 30 点后每天送一次。基础分、包装和价值加成会相加，但无需把每日礼物变成昂贵收藏品消耗</p>
        </header>
        <div class="villager-gift-rules">
          <article v-for="gift in villagerFlow.gifts" :key="gift.label">
            <div>
              <h3>{{ gift.label }}</h3>
              <strong>{{ gift.score }}</strong>
            </div>
            <p>{{ gift.detail }}</p>
          </article>
        </div>
        <aside class="villager-gift-caution">
          <div>
            <span><span v-html="icon('help', 17)" />会降低好感的做法</span>
            <h3>不要用负面互动换进度</h3>
          </div>
          <ul>
            <li v-for="item in villagerFlow.cautions" :key="item">{{ item }}</li>
          </ul>
        </aside>
      </section>

      <section class="npc-flow-sources" aria-labelledby="villager-flow-sources-title">
        <div>
          <span>资料来源</span>
          <h2 id="villager-flow-sources-title">好感与搬入机制核对</h2>
        </div>
        <div class="npc-flow-source-links">
          <a v-for="source in villagerFlow.sources" :key="source.url" :href="source.url" target="_blank" rel="noreferrer">
            {{ source.label }} <span v-html="icon('arrow', 13)" />
          </a>
        </div>
      </section>
    </div>
    <VillagerBackupDialog />
  </section>
</template>
