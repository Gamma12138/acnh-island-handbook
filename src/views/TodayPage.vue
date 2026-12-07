<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import "../styles/villagers.css";
import "../styles/today.css";
import eventGuide from "../data/event-guide.json";
import { icon } from "../utils/icons.js";
import {
  MAX_RESIDENTS,
  loadSave as loadIslandersSave,
  storageKey as islandersStorageKey,
  villagers,
} from "../domain/villagers.js";
import {
  critters,
  loadSave as loadMuseumSave,
  saveArchive as saveMuseumArchive,
  storageKey as museumStorageKey,
} from "../domain/museum.js";
import {
  birthdayStorageKey,
  loadPlayerBirthday,
} from "../domain/birthday.js";
import { computeTodayDashboard } from "../domain/today-dashboard.js";
import CharacterTabs from "../components/CharacterTabs.vue";
import TurnipCalculator from "../components/TurnipCalculator.vue";
import VillagerBackupDialog from "../components/VillagerBackupDialog.vue";

const props = defineProps({
  subMode: { type: String, default: "dashboard" },
});

const assets = import.meta.env.BASE_URL + "assets/";
const now = ref(new Date());
const islandersSave = ref(loadIslandersSave());
const museumSave = ref(loadMuseumSave());
const playerBirthday = ref(loadPlayerBirthday());
let hourTimer = null;

function refreshAll() {
  now.value = new Date();
  try {
    islandersSave.value = loadIslandersSave();
  } catch {
    // keep current
  }
  try {
    museumSave.value = loadMuseumSave();
  } catch {
    // keep current
  }
  playerBirthday.value = loadPlayerBirthday();
}

const dashboard = computed(() =>
  computeTodayDashboard({
    now: now.value,
    hemisphere: museumSave.value.hemisphere,
    residentIds: islandersSave.value.residents ?? [],
    playerBirthday: playerBirthday.value,
    donatedCritterIds: new Set(museumSave.value.donated.critters),
    villagers,
    critters,
    eventGuide,
  }),
);

const hemiLabel = computed(() =>
  museumSave.value.hemisphere === "south" ? "南半球" : "北半球",
);
const dateHeading = computed(() => {
  const d = now.value;
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 · ${String(d.getHours()).padStart(2, "0")}:00`;
});

function quickDonateCritter(critterId) {
  const latest = loadMuseumSave();
  if (latest.donated.critters.includes(critterId)) return;
  museumSave.value = saveMuseumArchive({
    ...latest,
    donated: {
      ...latest.donated,
      critters: [...latest.donated.critters, critterId],
    },
  });
}

function onStorage(event) {
  if (
    event.key === null ||
    event.key === islandersStorageKey ||
    event.key === museumStorageKey ||
    event.key === birthdayStorageKey
  ) {
    refreshAll();
  }
}

onMounted(() => {
  refreshAll();
  window.addEventListener("storage", onStorage);
  hourTimer = window.setInterval(() => {
    now.value = new Date();
  }, 60_000);
});

onBeforeUnmount(() => {
  window.removeEventListener("storage", onStorage);
  if (hourTimer) window.clearInterval(hourTimer);
});
</script>

<template>
  <section id="view-islanders" data-character-mode="today" aria-labelledby="today-title">
    <div class="character-hero today-hero">
      <div class="character-hero-copy">
        <span class="character-kicker">DAILY ISLAND BRIEFING</span>
        <h1 id="today-title">今日岛务</h1>
        <p>汇总现居邻居送礼速查、近期生日倒计时、此刻未捐生物、当季活动与每周大头菜走势</p>
        <div class="character-hero-progress">
          <span><span v-html="icon('calendar', 16)" />{{ dateHeading }}</span>
          <span><span v-html="icon('sun', 16)" />{{ hemiLabel }}</span>
          <span><span v-html="icon('home', 16)" />现居 <strong>{{ dashboard.residentVillagers.length }} / {{ MAX_RESIDENTS }}</strong></span>
        </div>
      </div>
      <div class="today-hero-board" aria-label="今日概览">
        <div class="today-hero-stat">
          <span>近期生日</span>
          <strong>{{ dashboard.birthdayHighlights.length }} 位</strong>
        </div>
        <div class="today-hero-stat">
          <span>此刻未捐生物</span>
          <strong>{{ dashboard.urgentCatchableNowCount }} 种</strong>
        </div>
        <div class="today-hero-stat" :class="{ 'is-warn': dashboard.urgentLeavingSoonCount > 0 }">
          <span>下月即将退场</span>
          <strong>{{ dashboard.urgentLeavingSoonCount }} 种</strong>
        </div>
        <div class="today-hero-stat">
          <span>进行中活动</span>
          <strong>{{ dashboard.liveFestivals.length + dashboard.liveShoppingEvents.length }} 项</strong>
        </div>
      </div>
      <CharacterTabs mode="today" />
    </div>

    <div class="today-subtabs" role="tablist" aria-label="今日岛务功能">
      <RouterLink
        to="/islanders/today"
        role="tab"
        :aria-selected="subMode !== 'turnips'"
        :aria-current="subMode !== 'turnips' ? 'page' : undefined"
      >
        <span v-html="icon('sun', 16)" />今日待办
      </RouterLink>
      <RouterLink
        to="/islanders/today/turnips"
        role="tab"
        :aria-selected="subMode === 'turnips'"
        :aria-current="subMode === 'turnips' ? 'page' : undefined"
      >
        <span v-html="icon('chart', 16)" />大头菜预测
      </RouterLink>
    </div>

    <TurnipCalculator v-if="subMode === 'turnips'" />

    <div v-else class="today-grid">
      <section class="today-card today-card-wide" aria-labelledby="today-residents-title">
        <div class="today-card-head">
          <div>
            <h2 id="today-residents-title">现居邻居送礼速查</h2>
            <p>已标记 {{ dashboard.residentVillagers.length }} / {{ MAX_RESIDENTS }} 位现居岛民</p>
          </div>
          <RouterLink class="today-ghost-btn" to="/islanders/villagers">
            管理现居岛民
          </RouterLink>
        </div>

        <div v-if="dashboard.residentGiftGuides.length" class="resident-gift-strip">
          <RouterLink
            v-for="guide in dashboard.residentGiftGuides"
            :key="guide.villager.id"
            class="resident-gift-item"
            :to="{ path: '/islanders/villagers', query: { villager: guide.villager.id } }"
          >
            <img
              :src="assets + guide.villager.icon"
              :alt="guide.villager.name"
              width="52"
              height="52"
              decoding="async"
            />
            <div class="resident-gift-copy">
              <strong>{{ guide.villager.name }}</strong>
              <small>{{ guide.villager.personality }} · {{ guide.villager.birthday }}</small>
              <p><span>偏好颜色</span>{{ guide.colorsSummary }}</p>
              <p><span>偏好风格</span>{{ guide.stylesSummary }}</p>
            </div>
          </RouterLink>
        </div>
        <p v-else class="today-empty-note">
          尚未标记现居邻居。前往「岛民」页点击卡片上的「现居」即可把岛上最多 10 位邻居置顶到这里
        </p>
        <p v-if="dashboard.residentGiftGuides.length" class="today-safe-hint">
          安全送礼提示：包装后的非特产水果、大化石或铁壁挂灯可稳涨好感且不改变家中陈设
        </p>
      </section>

      <section class="today-card" aria-labelledby="today-birthdays-title">
        <div class="today-card-head">
          <div>
            <h2 id="today-birthdays-title">近期生日提醒</h2>
            <p>现居邻居提前 30 天置顶提醒，其余岛民展示 14 天内</p>
          </div>
          <RouterLink class="today-ghost-btn" to="/islanders/events/birthdays">
            生日日历
          </RouterLink>
        </div>
        <ul v-if="dashboard.birthdayHighlights.length" class="today-birthday-list">
          <li v-for="item in dashboard.birthdayHighlights.slice(0, 8)" :key="item.id">
            <RouterLink
              :to="item.villager ? { path: '/islanders/villagers', query: { villager: item.villager.id } } : '/islanders/events/birthdays'"
              class="today-birthday-row"
            >
              <img
                v-if="item.icon"
                :src="assets + item.icon"
                :alt="item.title"
                width="36"
                height="36"
                decoding="async"
              />
              <span v-else class="today-player-badge" v-html="icon('cake', 18)" />
              <div class="today-birthday-meta">
                <strong>
                  {{ item.title }}
                  <em v-if="item.isResident" class="today-mini-tag">现居</em>
                  <em v-else-if="item.isPlayer" class="today-mini-tag is-accent">玩家</em>
                </strong>
                <small>{{ item.month }} 月 {{ item.day }} 日</small>
              </div>
              <span class="today-countdown" :class="{ 'is-today': item.daysUntil === 0 }">
                {{ item.daysUntil === 0 ? "今天" : `${item.daysUntil} 天后` }}
              </span>
            </RouterLink>
          </li>
        </ul>
        <p v-else class="today-empty-note">近期 14 天内暂无生日提醒</p>
      </section>

      <section class="today-card" aria-labelledby="today-events-title">
        <div class="today-card-head">
          <div>
            <h2 id="today-events-title">当季进行中活动</h2>
            <p>按当前日期与{{ hemiLabel }}自动筛选</p>
          </div>
          <RouterLink class="today-ghost-btn" to="/islanders/events/festivals">
            全部活动
          </RouterLink>
        </div>
        <div
          v-if="dashboard.liveFestivals.length || dashboard.liveShoppingEvents.length"
          class="today-events-list"
        >
          <div v-for="fest in dashboard.liveFestivals" :key="fest.id" class="today-event-row">
            <span class="today-mini-tag is-accent">节日</span>
            <div>
              <strong>{{ fest.name }}</strong>
              <small>{{ fest.summary }}</small>
            </div>
          </div>
          <div v-for="shop in dashboard.liveShoppingEvents" :key="shop.id" class="today-event-row">
            <span class="today-mini-tag">Nook 商店</span>
            <div>
              <strong>{{ shop.name }}</strong>
              <small>{{ shop.items?.map((i) => i.name).join("、") }}</small>
            </div>
          </div>
        </div>
        <p v-else class="today-empty-note">今天暂无进行中的节日或 Nook Shopping 季节限定</p>
      </section>

      <section class="today-card today-card-wide" aria-labelledby="today-critters-title">
        <div class="today-card-head">
          <div>
            <h2 id="today-critters-title">此刻可抓且未捐赠生物</h2>
            <p>
              当前时段可抓 {{ dashboard.urgentCatchableNowCount }} 种未捐生物，其中
              <strong>{{ dashboard.urgentLeavingSoonCount }}</strong> 种下月即将退场
            </p>
          </div>
          <RouterLink class="today-ghost-btn" to="/museum">
            打开生物图鉴
          </RouterLink>
        </div>
        <div v-if="dashboard.urgentCritters.length" class="today-critter-grid">
          <article
            v-for="item in dashboard.urgentCritters.slice(0, 12)"
            :key="item.critter.id"
            class="today-critter-item"
            :class="{ 'is-leaving': item.leavingSoon }"
          >
            <img
              :src="`${assets}critters/${item.critter.id}.webp`"
              :alt="item.critter.name"
              width="48"
              height="48"
              decoding="async"
            />
            <div class="today-critter-copy">
              <strong>
                {{ item.critter.name }}
                <em v-if="item.leavingSoon" class="today-mini-tag is-warn">下月离开</em>
              </strong>
              <small>{{ item.kindLabel }} · {{ item.critter.place || "海域" }} · {{ item.monthSchedule }}</small>
            </div>
            <button
              type="button"
              class="today-donate-btn"
              @click="quickDonateCritter(item.critter.id)"
            >
              已捐赠
            </button>
          </article>
        </div>
        <p v-else class="today-empty-note">当前时段没有尚未捐赠的生物，太棒了</p>
      </section>
    </div>

    <VillagerBackupDialog @restore="refreshAll" />
  </section>
</template>
