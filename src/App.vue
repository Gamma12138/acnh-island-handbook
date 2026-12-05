<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import "./style.css";
import "./custom-select.css";
import { icon } from "./icons.js";
import { installRouter, route, titleFor } from "./router.js";

const museumViews = new Set(["art", "museum", "fossils"]);
const islanderLoaders = {
  villagers: () => import("./pages/VillagersPage.vue"),
  npcs: () => import("./pages/VillagersPage.vue"),
  flow: () => import("./pages/NpcFlowPage.vue"),
  "flow/villagers": () => import("./pages/VillagerFlowPage.vue"),
  "events/festivals": () => import("./pages/FestivalPage.vue"),
  "events/requests": () => import("./pages/RequestsPage.vue"),
  "events/birthdays": () => import("./pages/BirthdayPage.vue"),
};

const page = shallowRef(null);
const loading = ref(true);
const failed = ref(false);
let loadToken = 0;

function loaderFor(current) {
  if (current.view === "routes" || current.view === "calculator") {
    return import("./pages/FlowersPage.vue");
  }
  if (current.view === "islanders") {
    return islanderLoaders[current.islanderTab]();
  }
  if (current.view === "npcArchive") return import("./pages/VillagersPage.vue");
  if (current.view === "cooking") return import("./pages/CookingPage.vue");
  if (current.view === "cookingIngredients") {
    return import("./pages/CookingIngredientsPage.vue");
  }
  if (current.view === "museum") return import("./pages/MuseumPage.vue");
  if (current.view === "art") return import("./pages/ArtPage.vue");
  if (current.view === "fossils") return import("./pages/FossilPage.vue");
  if (current.view === "songs") return import("./pages/MusicPage.vue");
  return import("./pages/FlowersPage.vue");
}

const pageProps = computed(() => {
  const current = route.value;
  if (current.view === "routes" || current.view === "calculator") {
    return { mode: current.view };
  }
  if (current.view === "islanders") {
    return { mode: current.islanderTab, npcFocus: current.npcFocus };
  }
  if (current.view === "npcArchive") return { mode: "archive" };
  return {};
});

const pageKey = computed(() => {
  const current = route.value;
  return `${current.view}:${current.islanderTab}:${current.npcFocus}`;
});

async function loadPage(current) {
  const token = ++loadToken;
  loading.value = true;
  failed.value = false;
  try {
    const module = await loaderFor(current);
    if (token !== loadToken) return;
    page.value = module.default;
    loading.value = false;
  } catch (error) {
    console.error("[vue] page failed to load", error);
    if (token !== loadToken) return;
    page.value = null;
    loading.value = false;
    failed.value = true;
  }
}

watch(
  route,
  (current) => {
    document.title = titleFor(current);
    void loadPage(current);
  },
  { immediate: true },
);

const help = computed(() => {
  const view = route.value.view;
  if (view === "songs") {
    return { label: "唱片存档", iconName: "music", dialog: "music-backup" };
  }
  if (view === "islanders" || view === "npcArchive") {
    return { label: "岛民存档", iconName: "users", dialog: "villager-backup" };
  }
  if (museumViews.has(view)) {
    return { label: "博物馆存档", iconName: "museum", dialog: "museum-backup" };
  }
  if (view === "routes" || view === "calculator") {
    return { label: "培育指南", iconName: "book", dialog: "flower-guide" };
  }
  return null;
});

function openHelp() {
  if (!help.value) return;
  document.getElementById(help.value.dialog)?.showModal();
}

function onNavClick() {
  window.scrollTo(0, 0);
}

function reload() {
  window.location.reload();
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

onMounted(() => {
  installRouter();
  document.addEventListener("click", onDocumentClick);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", onDocumentClick);
});
</script>

<template>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="#routes" data-home @click="onNavClick">
        <span class="brandmark" v-html="icon('leaf', 29)" />
        <span>动森岛屿手册<small>ISLAND HANDBOOK</small></span>
      </a>
      <nav aria-label="主导航">
        <a
          href="#routes"
          :aria-current="['routes', 'calculator'].includes(route.view) ? 'page' : undefined"
          @click="onNavClick"
        >
          <span v-html="icon('sprout', 17)" />花卉培育
        </a>
        <a
          href="#art"
          :aria-current="museumViews.has(route.view) ? 'page' : undefined"
          @click="onNavClick"
        >
          <span v-html="icon('museum', 17)" />博物馆收集
        </a>
        <a
          href="#islanders"
          :aria-current="['islanders', 'npcArchive'].includes(route.view) ? 'page' : undefined"
          @click="onNavClick"
        >
          <span v-html="icon('users', 17)" />岛民与 NPC
        </a>
        <a
          href="#songs"
          :aria-current="route.view === 'songs' ? 'page' : undefined"
          @click="onNavClick"
        >
          <span v-html="icon('music', 17)" />K.K. 唱片
        </a>
        <a
          href="#cooking"
          :aria-current="['cooking', 'cookingIngredients'].includes(route.view) ? 'page' : undefined"
          @click="onNavClick"
        >
          <span v-html="icon('food', 17)" />料理
        </a>
      </nav>
      <button v-if="help" class="help" type="button" @click="openHelp">
        <span v-html="icon(help.iconName, 16)" />
        <span>{{ help.label }}</span>
      </button>
    </div>
  </header>

  <main>
    <div
      v-if="museumViews.has(route.view)"
      class="museum-tabs"
      role="tablist"
      aria-label="博物馆收集"
      :style="{
        '--tab-index': ['art', 'museum', 'fossils'].indexOf(route.view),
      }"
    >
      <span class="tab-indicator" aria-hidden="true" />
      <a
        href="#art"
        role="tab"
        :aria-selected="route.view === 'art'"
        :aria-current="route.view === 'art' ? 'page' : undefined"
      >
        <span v-html="icon('art', 17)" /><span>艺术品</span>
      </a>
      <a
        href="#museum"
        role="tab"
        :aria-selected="route.view === 'museum'"
        :aria-current="route.view === 'museum' ? 'page' : undefined"
      >
        <span v-html="icon('book', 17)" /><span>生物图鉴</span>
      </a>
      <a
        href="#fossils"
        role="tab"
        :aria-selected="route.view === 'fossils'"
        :aria-current="route.view === 'fossils' ? 'page' : undefined"
      >
        <span v-html="icon('fossil', 17)" /><span>化石</span>
      </a>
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
    <component
      :is="page"
      v-else-if="page"
      :key="pageKey"
      v-bind="pageProps"
    />
  </main>

  <footer class="site-footer">
    <span><span v-html="icon('leaf', 15)" />动森岛屿手册</span>
    <small>游戏素材 © Nintendo · 玩家制作</small>
  </footer>
</template>
