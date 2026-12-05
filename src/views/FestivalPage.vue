<script setup>
import { computed, ref } from "vue";
import "../styles/villagers.css";
import { icon } from "../utils/icons.js";
import eventGuide from "../data/event-guide.json";
import { activeNpcs } from "../domain/villagers.js";
import {
  eventRangesForBothHemispheres,
  formatRange,
  rangeContains,
  rangesIntersectMonth,
} from "../utils/event-calendar.js";
import CharacterHero from "../components/CharacterHero.vue";
import EventTabs from "../components/EventTabs.vue";
import EventSources from "../components/EventSources.vue";
import VillagerBackupDialog from "../components/VillagerBackupDialog.vue";

const assets = import.meta.env.BASE_URL + "assets/";
const now = new Date();
const currentYear = now.getFullYear();
const currentMonth = now.getMonth() + 1;
const npcsById = new Map(activeNpcs.map((row) => [row.id, row]));
const shoppingById = new Map(
  eventGuide.shoppingItems.map((item) => [item.id, item]),
);
const itemTypeLabels = {
  all: "全部",
  furniture: "家具",
  clothing: "服饰",
  interior: "室内",
  tool: "工具",
  other: "其他",
};
const festivalMonth = ref("all");
const shoppingMonth = ref(String(currentMonth));
const shoppingType = ref("all");
const cards = ["Pavé", "Jack", "Jingle"].map((nameEn) =>
  activeNpcs.find((row) => row.nameEn === nameEn),
);

function rangesFor(event) {
  const { northern, southern } = eventRangesForBothHemispheres(
    event,
    currentYear,
  );
  return [...northern, ...southern];
}

function rangesText(ranges) {
  return ranges.map((range) => formatRange(range.start, range.end, currentYear)).join(" · ");
}

function eventDate(event) {
  const { northern, southern } = eventRangesForBothHemispheres(
    event,
    currentYear,
  );
  const northText = rangesText(northern);
  const southText = rangesText(southern);
  return { northText, southText, same: northText === southText };
}

function status(event) {
  const ranges = rangesFor(event);
  if (ranges.some((range) => rangeContains(range, now))) {
    return { className: "is-live", label: "进行中" };
  }
  if (
    ranges.some(
      (range) =>
        range.start.getFullYear() === currentYear && range.start >= now,
    )
  ) {
    return { className: "is-upcoming", label: "即将开始" };
  }
  return { className: "is-ended", label: "今年已结束" };
}

const filteredFestivals = computed(() =>
  eventGuide.festivals.filter((event) => {
    if (festivalMonth.value === "all") return true;
    return rangesIntersectMonth(
      rangesFor(event),
      currentYear,
      Number(festivalMonth.value),
    );
  }),
);

const filteredShopping = computed(() => {
  const month =
    shoppingMonth.value === "all" ? null : Number(shoppingMonth.value);
  return eventGuide.shoppingEvents.filter((event) => {
    const inMonth =
      month === null ||
      rangesIntersectMonth(rangesFor(event), currentYear, month);
    const hasType =
      shoppingType.value === "all" ||
      event.itemIds.some(
        (id) => shoppingById.get(id)?.type === shoppingType.value,
      );
    return inMonth && hasType;
  });
});

const visibleItemCount = computed(() => {
  const ids = new Set(
    filteredShopping.value.flatMap((event) =>
      event.itemIds.filter(
        (id) =>
          shoppingType.value === "all" ||
          shoppingById.get(id)?.type === shoppingType.value,
      ),
    ),
  );
  return ids.size;
});

function shoppingItems(event) {
  return event.itemIds
    .map((id) => shoppingById.get(id))
    .filter(Boolean)
    .filter(
      (item) =>
        shoppingType.value === "all" || item.type === shoppingType.value,
    );
}

function itemIcon(type) {
  if (type === "clothing") return "heart";
  if (type === "interior") return "home";
  if (type === "tool") return "ticket";
  if (type === "other") return "gift";
  return "food";
}

function eventPeople(event) {
  return (event.npcIds ?? [])
    .map((id) => npcsById.get(id))
    .filter(Boolean);
}
</script>

<template>
  <section id="view-islanders" data-character-mode="events/festivals" aria-labelledby="islanders-title">
    <CharacterHero
      mode="events/festivals"
      kicker="ISLAND EVENT CALENDAR"
      title="节日活动"
      copy="按小岛日期查看重点节日，再把 Nook Shopping 的全年季节档期收进同一张活动日历"
      postmark="EVENT BOARD"
      :cards="cards"
    >
      <template #progress>
        <span><span v-html="icon('calendar', 16)" />{{ eventGuide.festivals.length }} 个重点活动</span>
        <span><span v-html="icon('gift', 16)" />{{ eventGuide.shoppingEvents.length }} 档季节商品</span>
        <span><span v-html="icon('ticket', 16)" />{{ currentYear }} 年自动排期</span>
      </template>
    </CharacterHero>
    <div class="event-guide-shell">
      <EventTabs mode="events/festivals" />

      <section class="festival-section" aria-labelledby="festival-focus-title">
        <div class="event-section-head">
          <div><h2 id="festival-focus-title">重点活动</h2></div>
          <p id="festival-focus-count" aria-live="polite">
            {{ festivalMonth === "all" ? `${filteredFestivals.length} 个活动` : `${festivalMonth} 月 ${filteredFestivals.length} 个活动` }}
          </p>
        </div>
        <div class="event-month-strip" aria-label="节日月份筛选">
          <button
            type="button"
            data-month="all"
            :aria-pressed="festivalMonth === 'all'"
            @click="festivalMonth = 'all'"
          >全年</button>
          <button
            v-for="month in 12"
            :key="month"
            type="button"
            :class="{ 'is-current-month': month === currentMonth }"
            :aria-pressed="festivalMonth === String(month)"
            @click="festivalMonth = String(month)"
          >{{ month }}月</button>
        </div>
        <div v-if="filteredFestivals.length" class="festival-grid">
          <article
            v-for="(event, index) in filteredFestivals"
            :key="event.id"
            class="festival-card"
            :class="{ 'is-this-month': rangesIntersectMonth(rangesFor(event), currentYear, currentMonth) }"
            :id="`festival-${event.id}`"
          >
            <header class="festival-card-head">
              <span class="festival-index" aria-hidden="true">{{ String(index + 1).padStart(2, "0") }}</span>
              <div class="festival-identity">
                <span class="festival-tag">{{ event.tag }}</span>
                <h3>{{ event.name }}</h3>
                <p lang="en">{{ event.nameEn }}</p>
              </div>
              <span class="festival-status" :class="status(event).className">{{ status(event).label }}</span>
            </header>
            <div class="festival-schedule">
              <span>
                <span v-html="icon('calendar', 15)" />
                <span v-if="eventDate(event).same" class="event-date-value">{{ eventDate(event).northText }}</span>
                <template v-else>
                  <span class="event-date-hemisphere"><b>N</b>{{ eventDate(event).northText }}</span>
                  <span class="event-date-hemisphere"><b>S</b>{{ eventDate(event).southText }}</span>
                </template>
              </span>
              <span><span v-html="icon('clock', 15)" />{{ event.time }}</span>
              <span><span v-html="icon('location', 15)" />{{ event.place }}</span>
            </div>
            <p class="festival-summary">{{ event.summary }}</p>
            <div class="festival-people" :aria-label="`${event.name}主持或相关 NPC`">
              <a
                v-for="npc in eventPeople(event)"
                :key="npc.id"
                :href="`#islanders/npcs?npc=${encodeURIComponent(npc.id)}`"
                :aria-label="`查看${npc.name}的 NPC 档案`"
              >
                <img :src="assets + npc.icon" alt="" width="40" height="40" loading="lazy" decoding="async" />
                <span>{{ npc.name }}</span>
              </a>
            </div>
            <section class="festival-flow" :aria-label="`${event.name}参与流程`">
              <div class="festival-flow-head">
                <h4><span v-html="icon('layers', 15)" />参与流程</h4>
                <span>{{ event.steps.length }} 步</span>
              </div>
              <ol>
                <li v-for="step in event.steps" :key="step">{{ step }}</li>
              </ol>
            </section>
            <aside v-if="event.tips?.length" class="festival-tips" :aria-label="`${event.name}容易错过的细节`">
              <div class="festival-tips-head">
                <h4><span v-html="icon('help', 15)" />容易错过</h4>
              </div>
              <ul>
                <li v-for="tip in event.tips" :key="tip">{{ tip }}</li>
              </ul>
            </aside>
            <section v-if="event.recipeGuide" class="festival-recipes" :aria-label="`${event.name}料理与升级食材`">
              <header>
                <div>
                  <h4><span v-html="icon('food', 16)" />四道料理与隐藏食材</h4>
                  <p>{{ event.recipeGuide.intro }}</p>
                </div>
                <span>基础 → 隐藏 → 闪光升级</span>
              </header>
              <div class="festival-recipe-list">
                <article
                  v-for="(recipe, recipeIndex) in event.recipeGuide.recipes"
                  :key="recipe.name"
                  class="festival-recipe-row"
                >
                  <span class="festival-recipe-index" aria-hidden="true">No. {{ String(recipeIndex + 1).padStart(2, "0") }}</span>
                  <div class="festival-recipe-art">
                    <img :src="assets + recipe.image" :alt="`${recipe.name}料理图`" width="72" height="72" loading="lazy" decoding="async" />
                  </div>
                  <div class="festival-recipe-name">
                    <h5>{{ recipe.name }}</h5>
                    <small>基础奖励 · {{ recipe.baseReward }}</small>
                  </div>
                  <div class="festival-recipe-detail">
                    <div class="festival-recipe-base">
                      <strong>基础食材</strong>
                      <p v-if="recipe.baseNorth === recipe.baseSouth">{{ recipe.baseNorth }}</p>
                      <template v-else>
                        <p><b>北</b>{{ recipe.baseNorth }}</p>
                        <p><b>南</b>{{ recipe.baseSouth }}</p>
                      </template>
                    </div>
                    <div class="festival-recipe-secret">
                      <strong>升级食材</strong>
                      <p><span v-html="icon('sparkle', 14)" />{{ recipe.secret }}</p>
                      <small>升级奖励 · {{ recipe.secretReward }}</small>
                    </div>
                  </div>
                </article>
              </div>
              <ul class="festival-recipe-notes">
                <li v-for="note in event.recipeGuide.notes" :key="note">{{ note }}</li>
              </ul>
            </section>
          </article>
        </div>
        <div v-else class="event-empty">
          <span v-html="icon('calendar', 30)" />
          <strong>这个月没有重点节日</strong>
          <p>切换到全年，或查看下方 Nook Shopping 季节商品</p>
        </div>
      </section>

      <section class="shopping-section" aria-labelledby="shopping-title">
        <div class="event-section-head">
          <div><h2 id="shopping-title">季节商品档期</h2></div>
          <p id="shopping-result-count" aria-live="polite">
            {{ shoppingMonth === "all" ? "全年" : `${shoppingMonth} 月` }} · {{ filteredShopping.length }} 档 · {{ visibleItemCount }} 件商品
          </p>
        </div>
        <div class="event-filter-panel">
          <div>
            <strong>月份</strong>
            <div class="event-month-strip">
              <button
                type="button"
                :aria-pressed="shoppingMonth === 'all'"
                @click="shoppingMonth = 'all'"
              >全年</button>
              <button
                v-for="month in 12"
                :key="month"
                type="button"
                :class="{ 'is-current-month': month === currentMonth }"
                :aria-pressed="shoppingMonth === String(month)"
                @click="shoppingMonth = String(month)"
              >{{ month }}月</button>
            </div>
          </div>
          <div>
            <strong>商品类型</strong>
            <div class="event-type-strip">
              <button
                v-for="(label, type) in itemTypeLabels"
                :key="type"
                type="button"
                :aria-pressed="shoppingType === type"
                @click="shoppingType = type"
              >{{ label }}</button>
            </div>
          </div>
        </div>
        <div v-if="filteredShopping.length" class="shopping-grid">
          <article
            v-for="event in filteredShopping"
            :key="event.id"
            class="shopping-event"
            :class="{ 'is-live': rangesFor(event).some((range) => rangeContains(range, now)) }"
          >
            <header>
              <div>
                <h3>{{ event.name }}</h3>
                <p lang="en">{{ event.nameEn }}</p>
              </div>
              <span v-if="rangesFor(event).some((range) => rangeContains(range, now))" class="shopping-live">当期</span>
            </header>
            <p class="shopping-date">
              <span v-html="icon('calendar', 14)" />
              <span v-if="eventDate(event).same" class="event-date-value">{{ eventDate(event).northText }}</span>
              <template v-else>
                <span class="event-date-hemisphere"><b>N</b>{{ eventDate(event).northText }}</span>
                <span class="event-date-hemisphere"><b>S</b>{{ eventDate(event).southText }}</span>
              </template>
            </p>
            <div class="shopping-items">
              <span v-for="item in shoppingItems(event)" :key="item.id" :title="item.name">
                <i v-html="icon(itemIcon(item.type), 13)" />{{ item.name }}<small>{{ itemTypeLabels[item.type] ?? item.type }}</small>
              </span>
            </div>
          </article>
        </div>
        <div v-else class="event-empty">
          <span v-html="icon('gift', 30)" />
          <strong>没有符合筛选的商品</strong>
          <p>换一个月份或商品类型再试</p>
        </div>
      </section>

      <EventSources title="节日日期与商品档期" />
    </div>
    <VillagerBackupDialog />
  </section>
</template>
