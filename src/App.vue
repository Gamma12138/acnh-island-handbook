<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { RouterLink, RouterView, useRoute } from "vue-router";
import "./styles/style.css";
import "./styles/select-menu.css";
import { icon } from "./utils/icons.js";
import { router, titleFor } from "./router/index.js";
import FullBackupDialog from "./components/FullBackupDialog.vue";

const route = useRoute();
const fullBackupDialog = ref(null);
const view = computed(() => route.meta.view ?? "routes");
const islanderTab = computed(() => route.meta.islanderTab ?? "villagers");
const npcFocus = computed(() => String(route.query.npc ?? ""));
const villagerFocus = computed(() => String(route.query.villager ?? ""));
const todaySubMode = computed(() => route.meta.todaySubMode ?? "dashboard");
const museumViews = new Set(["art", "museum", "fossils"]);

const mainEl = ref(null);
const navigationLoading = ref(false);
const navigationFailed = ref(false);
let initialLoad = true;

const stopBefore = router.beforeEach(() => {
  navigationLoading.value = true;
  navigationFailed.value = false;
});
const stopAfter = router.afterEach(() => {
  navigationLoading.value = false;
  if (typeof document !== "undefined") {
    for (const openDialog of document.querySelectorAll("dialog[open]")) {
      if (openDialog instanceof HTMLDialogElement) openDialog.close();
    }
  }
});
const stopError = router.onError((error) => {
  console.error("[router] page failed to load", error);
  navigationLoading.value = false;
  navigationFailed.value = true;
});

const pageProps = computed(() => {
  if (view.value === "routes" || view.value === "calculator") {
    return { mode: view.value };
  }
  if (view.value === "islanders") {
    if (islanderTab.value === "today" || islanderTab.value === "today/turnips") {
      return { subMode: todaySubMode.value };
    }
    return {
      mode: islanderTab.value,
      npcFocus: npcFocus.value,
      villagerFocus: villagerFocus.value,
    };
  }
  if (view.value === "npcArchive") return { mode: "archive" };
  return {};
});

watch(
  () => route.fullPath,
  async () => {
    document.title = titleFor(route);
    if (initialLoad) {
      initialLoad = false;
      return;
    }
    await nextTick();
    mainEl.value?.focus({ preventScroll: true });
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

function openFullBackup() {
  fullBackupDialog.value?.open();
}

function onDocumentClick(event) {
  const dialog = event.target;
  if (!(dialog instanceof HTMLDialogElement) || !dialog.open) return;
  if (event.clientX === 0 && event.clientY === 0) return;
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
  stopBefore();
  stopAfter();
  stopError();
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
          aria-label="花卉培育"
          :aria-current="['routes', 'calculator'].includes(view) ? 'page' : undefined"
        >
          <span class="nav-icon" v-html="icon('sprout', 17)" />
          <span class="nav-label nav-label-full" aria-hidden="true">花卉培育</span>
          <span class="nav-label nav-label-short" aria-hidden="true">花卉</span>
        </RouterLink>
        <RouterLink
          to="/art"
          aria-label="博物馆收集"
          :aria-current="museumViews.has(view) ? 'page' : undefined"
        >
          <span class="nav-icon" v-html="icon('museum', 17)" />
          <span class="nav-label nav-label-full" aria-hidden="true">博物馆收集</span>
          <span class="nav-label nav-label-short" aria-hidden="true">博物馆</span>
        </RouterLink>
        <RouterLink
          to="/islanders"
          aria-label="岛民与 NPC"
          :aria-current="['islanders', 'npcArchive'].includes(view) ? 'page' : undefined"
        >
          <span class="nav-icon" v-html="icon('users', 17)" />
          <span class="nav-label nav-label-full" aria-hidden="true">岛民与 NPC</span>
          <span class="nav-label nav-label-short" aria-hidden="true">岛民</span>
        </RouterLink>
        <RouterLink
          to="/songs"
          aria-label="K.K. 唱片"
          :aria-current="view === 'songs' ? 'page' : undefined"
        >
          <span class="nav-icon" v-html="icon('music', 17)" />
          <span class="nav-label nav-label-full" aria-hidden="true">K.K. 唱片</span>
          <span class="nav-label nav-label-short" aria-hidden="true">唱片</span>
        </RouterLink>
        <RouterLink
          to="/cooking"
          aria-label="料理"
          :aria-current="['cooking', 'cookingIngredients', 'cookingPantry'].includes(view) ? 'page' : undefined"
        >
          <span class="nav-icon" v-html="icon('food', 17)" />
          <span class="nav-label nav-label-full" aria-hidden="true">料理</span>
          <span class="nav-label nav-label-short" aria-hidden="true">料理</span>
        </RouterLink>
      </nav>
      <div class="header-actions">
        <button v-if="help" class="help" type="button" @click="openHelp">
          <span v-html="icon(help.iconName, 16)" />
          <span>{{ help.label }}</span>
        </button>
        <button
          class="help help-global"
          type="button"
          aria-label="全岛存档与偏好"
          title="全岛存档与偏好"
          @click="openFullBackup"
        >
          <span v-html="icon('settings', 16)" />
          <span class="help-global-label">全岛存档</span>
        </button>
      </div>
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

    <section
      v-if="navigationLoading"
      class="route-status"
      role="status"
      aria-live="polite"
    >
      <span class="route-status-mark" aria-hidden="true" />
      <div>
        <strong>正在加载页面</strong>
        <p>首次进入时会载入该页面需要的数据</p>
      </div>
    </section>
    <section
      v-else-if="navigationFailed"
      class="route-status route-status-error"
      role="alert"
    >
      <span class="route-status-mark" aria-hidden="true">!</span>
      <div>
        <strong>页面加载失败</strong>
        <p>网络连接可能中断，请重新加载后再试</p>
        <button type="button" @click="reload">重新加载页面</button>
      </div>
    </section>
    <RouterView v-else v-slot="{ Component }">
      <component :is="Component" :key="route.fullPath" v-bind="pageProps" />
    </RouterView>
  </main>

  <footer class="site-footer">
    <span><span v-html="icon('leaf', 15)" />动森岛屿手册</span>
    <small>游戏素材 © Nintendo · 玩家制作</small>
  </footer>
  <FullBackupDialog ref="fullBackupDialog" />
</template>
