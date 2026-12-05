<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from "vue";
import { RouterLink, useRoute } from "vue-router";
import "./styles/style.css";
import "./styles/custom-select.css";
import { icon } from "./utils/icons.js";
import { titleFor } from "./router/index.js";

const route = useRoute();
const view = computed(() => route.meta.view ?? "routes");
const islanderTab = computed(() => route.meta.islanderTab ?? "villagers");
const npcFocus = computed(() => String(route.query.npc ?? ""));
const museumViews = new Set(["art", "museum", "fossils"]);

const islanderLoaders = {
  villagers: () => import("./views/VillagersPage.vue"),
  npcs: () => import("./views/VillagersPage.vue"),
  flow: () => import("./views/NpcFlowPage.vue"),
  "flow/villagers": () => import("./views/VillagerFlowPage.vue"),
  "events/festivals": () => import("./views/FestivalPage.vue"),
  "events/requests": () => import("./views/RequestsPage.vue"),
  "events/birthdays": () => import("./views/BirthdayPage.vue"),
};

const page = shallowRef(null);
const loading = ref(true);
const failed = ref(false);
const mainEl = ref(null);
let loadToken = 0;
let initialLoad = true;

function loaderFor(currentView, tab) {
  if (currentView === "routes" || currentView === "calculator") {
    return import("./views/FlowersPage.vue");
  }
  if (currentView === "islanders") return islanderLoaders[tab]();
  if (currentView === "npcArchive") return import("./views/VillagersPage.vue");
  if (currentView === "cooking") return import("./views/CookingPage.vue");
  if (currentView === "cookingIngredients") {
    return import("./views/CookingIngredientsPage.vue");
  }
  if (currentView === "museum") return import("./views/MuseumPage.vue");
  if (currentView === "art") return import("./views/ArtPage.vue");
  if (currentView === "fossils") return import("./views/FossilPage.vue");
  if (currentView === "songs") return import("./views/MusicPage.vue");
  return import("./views/FlowersPage.vue");
}

const pageProps = computed(() => {
  if (view.value === "routes" || view.value === "calculator") {
    return { mode: view.value };
  }
  if (view.value === "islanders") {
    return { mode: islanderTab.value, npcFocus: npcFocus.value };
  }
  if (view.value === "npcArchive") return { mode: "archive" };
  return {};
});

async function loadPage() {
  const token = ++loadToken;
  const currentView = view.value;
  const currentTab = islanderTab.value;
  loading.value = true;
  failed.value = false;
  try {
    const module = await loaderFor(currentView, currentTab);
    if (token !== loadToken) return;
    page.value = module.default;
    loading.value = false;
    if (initialLoad) {
      initialLoad = false;
    } else {
      void nextTick(() => mainEl.value?.focus({ preventScroll: true }));
    }
  } catch (error) {
    console.error("[vue] page failed to load", error);
    if (token !== loadToken) return;
    page.value = null;
    loading.value = false;
    failed.value = true;
  }
}

watch(
  () => route.fullPath,
  () => {
    document.title = titleFor(route);
    void loadPage();
  },
  { immediate: true },
);

const help = computed(() => {
  if (view.value === "songs") {
    return { label: "唱片存档", iconName: "music", dialog: "music-backup" };
  }
  if (view.value === "islanders" || view.value === "npcArchive") {
    return { label: "岛民存档", iconName: "users", dialog: "villager-backup" };
  }
  if (museumViews.has(view.value)) {
    return { label: "博物馆存档", iconName: "museum", dialog: "museum-backup" };
  }
  if (view.value === "routes" || view.value === "calculator") {
    return { label: "培育指南", iconName: "book", dialog: "flower-guide" };
  }
  return null;
});

function openHelp() {
  if (!help.value) return;
  document.getElementById(help.value.dialog)?.showModal();
}

function onDocumentClick(event) {
  const dialog = event.target;
  if (!(dialog instanceof HTMLDialogElement) || !dialog.open) return;
  const rect = dialog.getBoundingClientRect();
  if (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  ) {
    dialog.close();
  }
}

function reload() {
  window.location.reload();
}

onMounted(() => {
  document.addEventListener("click", onDocumentClick);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", onDocumentClick);
});
</script>

<template>
  <header class="site-header">
    <div class="header-inner">
      <RouterLink class="brand" to="/routes">
        <span class="brandmark" v-html="icon('leaf', 29)" />
        <span>动森岛屿手册<small>ISLAND HANDBOOK</small></span>
      </RouterLink>
      <nav aria-label="主导航">
        <RouterLink
          to="/routes"
          :aria-current="['routes', 'calculator'].includes(view) ? 'page' : undefined"
        >
          <span v-html="icon('sprout', 17)" />花卉培育
        </RouterLink>
        <RouterLink
          to="/art"
          :aria-current="museumViews.has(view) ? 'page' : undefined"
        >
          <span v-html="icon('museum', 17)" />博物馆收集
        </RouterLink>
        <RouterLink
          to="/islanders"
          :aria-current="['islanders', 'npcArchive'].includes(view) ? 'page' : undefined"
        >
          <span v-html="icon('users', 17)" />岛民与 NPC
        </RouterLink>
        <RouterLink to="/songs" :aria-current="view === 'songs' ? 'page' : undefined">
          <span v-html="icon('music', 17)" />K.K. 唱片
        </RouterLink>
        <RouterLink
          to="/cooking"
          :aria-current="['cooking', 'cookingIngredients'].includes(view) ? 'page' : undefined"
        >
          <span v-html="icon('food', 17)" />料理
        </RouterLink>
      </nav>
      <button v-if="help" class="help" type="button" @click="openHelp">
        <span v-html="icon(help.iconName, 16)" />
        <span>{{ help.label }}</span>
      </button>
    </div>
  </header>

  <main ref="mainEl" tabindex="-1">
    <div
      v-if="museumViews.has(view)"
      class="museum-tabs"
      role="tablist"
      aria-label="博物馆收集"
      :style="{ '--tab-index': ['art', 'museum', 'fossils'].indexOf(view) }"
    >
      <span class="tab-indicator" aria-hidden="true" />
      <RouterLink
        to="/art"
        role="tab"
        :aria-selected="view === 'art'"
        :aria-current="view === 'art' ? 'page' : undefined"
      >
        <span v-html="icon('art', 17)" /><span>艺术品</span>
      </RouterLink>
      <RouterLink
        to="/museum"
        role="tab"
        :aria-selected="view === 'museum'"
        :aria-current="view === 'museum' ? 'page' : undefined"
      >
        <span v-html="icon('book', 17)" /><span>生物图鉴</span>
      </RouterLink>
      <RouterLink
        to="/fossils"
        role="tab"
        :aria-selected="view === 'fossils'"
        :aria-current="view === 'fossils' ? 'page' : undefined"
      >
        <span v-html="icon('fossil', 17)" /><span>化石</span>
      </RouterLink>
    </div>

    <section v-if="loading" class="route-status" role="status" aria-live="polite">
      <span class="route-status-mark" aria-hidden="true" />
      <div>
        <strong>正在加载页面</strong>
        <p>首次进入时会载入该页面需要的数据</p>
      </div>
    </section>
    <section v-else-if="failed" class="route-status route-status-error" role="alert">
      <span class="route-status-mark" aria-hidden="true">!</span>
      <div>
        <strong>页面加载失败</strong>
        <p>网络连接可能中断，请重新加载后再试</p>
        <button type="button" @click="reload">重新加载页面</button>
      </div>
    </section>
    <component :is="page" v-else-if="page" :key="route.fullPath" v-bind="pageProps" />
  </main>

  <footer class="site-footer">
    <span><span v-html="icon('leaf', 15)" />动森岛屿手册</span>
    <small>游戏素材 © Nintendo · 玩家制作</small>
  </footer>
</template>
