<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  toRef,
  watch,
} from "vue";
import "../styles/villagers.css";
import "../styles/today.css";
import { icon } from "../utils/icons.js";
import {
  MAX_RESIDENTS,
  activeNpcs,
  archiveCameoNpcs,
  archiveNpcs,
  countProgress,
  countResidents,
  matchingNpcs,
  matchingVillagers,
  progressSet,
  residentSet,
  storageKey,
  villagers,
} from "../domain/villagers.js";
import {
  modeGroup,
  pageSize,
  statusOrders,
} from "../data/villager-meta.js";
import { useIslandersStore } from "../stores/islanders.js";
import { hasPhoto } from "../data/npc-photo-sources.js";
import CharacterFilters from "../components/CharacterFilters.vue";
import CharacterTabs from "../components/CharacterTabs.vue";
import VillagerCard from "../components/VillagerCard.vue";
import NpcCard from "../components/NpcCard.vue";
import ArchiveCard from "../components/ArchiveCard.vue";
import VillagerBackupDialog from "../components/VillagerBackupDialog.vue";

const props = defineProps({
  mode: { type: String, default: "villagers" },
  npcFocus: { type: String, default: "" },
  villagerFocus: { type: String, default: "" },
});

const mode = computed(() => props.mode);
const store = useIslandersStore();
const filters = computed(() => store.filters[mode.value]);
const save = toRef(store, "save");
const warning = toRef(store, "warning");
const assets = import.meta.env.BASE_URL + "assets/";
const focusedId = ref("");
const sentinel = ref(null);
let observer = null;

const group = computed(() => modeGroup(mode.value));
const metSet = computed(() => progressSet(save.value, "met", group.value));
const photoSet = computed(() => progressSet(save.value, "photos", group.value));
const residents = computed(() => residentSet(save.value));
const residentDialog = ref(null);
const pendingResident = ref(null);
const currentResidents = computed(() =>
  (save.value.residents ?? [])
    .map((id) => villagers.find((v) => v.id === id))
    .filter(Boolean),
);

const rows = computed(() =>
  mode.value === "villagers"
    ? matchingVillagers(filters.value, save.value, "villagers")
    : matchingNpcs(
        filters.value,
        save.value,
        mode.value === "npcs" ? "npcs" : "archive",
      ),
);
const totalRecords = computed(() =>
  mode.value === "villagers"
    ? villagers.length
    : mode.value === "npcs"
      ? activeNpcs.length
      : archiveNpcs.length,
);
const shownRows = computed(() =>
  rows.value.slice(0, store.limits[mode.value]),
);
const remaining = computed(() => rows.value.length - shownRows.value.length);
const resultCount = computed(
  () =>
    `匹配 ${rows.value.length} / ${totalRecords.value} 位 · 已展示 ${shownRows.value.length} · 已相遇 ${metSet.value.size} · 照片 ${photoSet.value.size}`,
);
const resultTitle = computed(() =>
  mode.value === "villagers"
    ? "岛民名单"
    : mode.value === "npcs"
      ? "岛上熟悉的面孔"
      : "历代角色索引",
);

const heroCopy = computed(() => {
  if (mode.value === "villagers") {
    return {
      kicker: "ISLANDER FIELD NOTES",
      title: "岛民图鉴",
      copy: "从第一次打招呼到一张珍藏照片，记住每位曾在小岛停留的朋友",
      postmark: "WELCOME",
      cards: ["Stitches", "Sherb", "Raymond"].map((nameEn) =>
        villagers.find((row) => row.nameEn === nameEn),
      ),
    };
  }
  if (mode.value === "npcs") {
    return {
      kicker: "ISLAND SERVICE DIRECTORY",
      title: "NPC 图鉴",
      copy: "整理服务处、商店、活动与度假区里的熟悉面孔，记录你遇见过谁",
      postmark: "WELCOME",
      cards: ["Isabelle", "Tom Nook", "Blathers"].map((nameEn) =>
        activeNpcs.find((row) => row.nameEn === nameEn),
      ),
    };
  }
  return {
    kicker: "LEGACY FRIENDS • SERIES ARCHIVE",
    title: "非常驻 NPC 档案",
    copy: "从任天堂 64 到任天堂 3DS，回顾这些角色曾经经营店铺、主持活动与提供服务的旧日身影；其中 15 位可通过 amiibo 邀请，并可在快乐家乐园取得照片",
    postmark: "ARCHIVE",
    cards: ["Blanca", "Farley", "Serena"].map((nameEn) =>
      archiveNpcs.find((row) => row.nameEn === nameEn),
    ),
  };
});

const archiveGroups = computed(() => {
  if (mode.value !== "archive") return [];
  return [
    {
      status: "amiibo-cameo",
      title: "可通过 amiibo 邀请",
      copy: "可邀请到鸽巢咖啡、巴猎岛摄影棚或快乐家乐园；在快乐家乐园完成对应度假屋后可取得照片",
    },
    {
      status: "absent",
      title: "只留在旧时光",
      copy: "这些角色没有进入本作，也不在可邀约名单中",
    },
  ]
    .map((groupInfo) => ({
      ...groupInfo,
      rows: rows.value.filter((row) => row.archiveStatus === groupInfo.status),
    }))
    .filter((groupInfo) => groupInfo.rows.length);
});

const progressTotals = computed(() => {
  const total =
    mode.value === "archive" ? archiveCameoNpcs.length : totalRecords.value;
  const photoTotal =
    mode.value === "villagers"
      ? villagers.length
      : mode.value === "archive"
        ? archiveCameoNpcs.filter((row) => hasPhoto(row.id)).length
        : activeNpcs.filter((row) => hasPhoto(row.id)).length;
  const photos =
    mode.value === "villagers"
      ? countProgress(save.value, "photos", group.value)
      : [...photoSet.value].filter((id) => hasPhoto(id)).length;
  return {
    met:
      mode.value === "archive"
        ? metSet.value.size
        : countProgress(save.value, "met", group.value),
    photos,
    total,
    photoTotal,
  };
});

function cardFor(row) {
  return {
    met: metSet.value.has(row.id),
    photo: photoSet.value.has(row.id),
    resident: mode.value === "villagers" ? residents.value.has(row.id) : false,
    open: store.openCards.has(row.id),
  };
}

function toggleStatus(track) {
  const key =
    track === "met"
      ? "metStatus"
      : track === "photos"
        ? "photoStatus"
        : "residentStatus";
  const current = filters.value[key] ?? "all";
  filters.value[key] =
    statusOrders[track][
      (statusOrders[track].indexOf(current) + 1) % statusOrders[track].length
    ];
  store.resetLimit(mode.value);
}

function onToggleResident(row) {
  if (residents.value.has(row.id) || countResidents(save.value) < MAX_RESIDENTS) {
    store.toggleResidentFor(row.id);
    return;
  }
  pendingResident.value = row;
  nextTick(() => residentDialog.value?.showModal());
}

function confirmReplaceResident(replaceId) {
  if (pendingResident.value) {
    store.toggleResidentFor(pendingResident.value.id, replaceId);
  }
  pendingResident.value = null;
  residentDialog.value?.close();
}

function closeResidentDialog() {
  pendingResident.value = null;
  residentDialog.value?.close();
}

function updateFilter(key, value) {
  filters.value[key] = value;
  store.resetLimit(mode.value);
}

function onProgress(track, id, checked) {
  store.toggleProgressFor(mode.value, track, id, checked);
}

function onRestore(restored) {
  store.save = restored;
  store.warning = "";
}

function reset() {
  store.resetFilters(mode.value);
  focusedId.value = "";
  nextTick(() => document.querySelector("#character-query")?.focus());
}

function observeSentinel() {
  observer?.disconnect();
  if (!sentinel.value || !("IntersectionObserver" in window)) return;
  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      const next = Math.min(
        store.limits[mode.value] + pageSize,
        rows.value.length,
      );
      store.limits[mode.value] = next;
    },
    { rootMargin: "720px 0px", threshold: 0.01 },
  );
  observer.observe(sentinel.value);
}

function focusNpc(id) {
  const index = activeNpcs.findIndex((row) => row.id === id);
  if (index < 0) return;
  store.resetFilters("npcs");
  store.openCards.add(id);
  store.limits.npcs = Math.max(
    pageSize,
    Math.ceil((index + 1) / pageSize) * pageSize,
  );
  focusedId.value = id;
  nextTick(() => {
    const card = document.querySelector(`[data-character-id="${id}"]`);
    if (!card) return;
    card.classList.add("is-focused");
    requestAnimationFrame(() => {
      card.scrollIntoView({ block: "center" });
      card.focus({ preventScroll: true });
    });
  });
}

function focusVillager(id) {
  const index = villagers.findIndex((row) => row.id === id);
  if (index < 0) return;
  store.resetFilters("villagers");
  store.openCards.add(id);
  store.limits.villagers = Math.max(
    pageSize,
    Math.ceil((index + 1) / pageSize) * pageSize,
  );
  focusedId.value = id;
  nextTick(() => {
    const card = document.querySelector(`[data-character-id="${id}"]`);
    if (!card) return;
    card.classList.add("is-focused");
    requestAnimationFrame(() => {
      card.scrollIntoView({ block: "center" });
      card.focus?.({ preventScroll: true });
    });
  });
}

function onStorage(event) {
  if (event.key === storageKey || event.key === null) {
    store.reloadSave();
  }
}

watch(
  filters,
  () => {
    store.resetLimit(mode.value);
  },
  { deep: true },
);

watch(
  () => rows.value.length,
  () => nextTick(observeSentinel),
);

watch(remaining, () => nextTick(observeSentinel));

onMounted(() => {
  store.reloadSave();
  window.addEventListener("storage", onStorage);
  if (mode.value === "npcs" && props.npcFocus) focusNpc(props.npcFocus);
  if (mode.value === "villagers" && props.villagerFocus) {
    focusVillager(props.villagerFocus);
  }
  nextTick(observeSentinel);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
  window.removeEventListener("storage", onStorage);
});
</script>

<template>
  <section id="view-islanders" :data-character-mode="mode" aria-labelledby="islanders-title">
    <div class="character-hero">
      <div class="character-hero-copy">
        <span class="character-kicker">{{ heroCopy.kicker }}</span>
        <h1 id="islanders-title">{{ heroCopy.title }}</h1>
        <p>{{ heroCopy.copy }}</p>
        <div class="character-hero-progress">
          <template v-if="mode === 'archive'">
            <span><span v-html="icon('users', 16)" />{{ archiveCameoNpcs.length }} 位可通过 amiibo 邀请</span>
            <span><span v-html="icon('book', 16)" />{{ archiveNpcs.length - archiveCameoNpcs.length }} 位仅存旧档</span>
            <span><span v-html="icon('users', 16)" />已相遇 <strong id="met-total">{{ progressTotals.met }} / {{ progressTotals.total }}</strong></span>
            <span><span v-html="icon('camera', 16)" />已有照片 <strong id="photo-total">{{ progressTotals.photos }} / {{ progressTotals.photoTotal }}</strong></span>
          </template>
          <template v-else>
            <span v-if="mode === 'villagers'"><span v-html="icon('home', 16)" />现居 <strong id="resident-total">{{ countResidents(save) }} / {{ MAX_RESIDENTS }}</strong></span>
            <span><span v-html="icon('users', 16)" />已相遇 <strong id="met-total">{{ progressTotals.met }} / {{ progressTotals.total }}</strong></span>
            <span><span v-html="icon('camera', 16)" />已有照片 <strong id="photo-total">{{ progressTotals.photos }} / {{ progressTotals.photoTotal }}</strong></span>
          </template>
        </div>
      </div>
      <div class="character-hero-art" aria-hidden="true">
        <span class="hero-postmark">{{ heroCopy.postmark }}</span>
        <figure
          v-for="(row, index) in heroCopy.cards.filter(Boolean)"
          :key="row.id"
          class="hero-portrait"
          :class="`p${index + 1}`"
        >
          <img :src="assets + row.icon" alt="" width="320" height="320" />
          <figcaption>{{ row.name }}</figcaption>
        </figure>
      </div>
      <CharacterTabs :mode="mode" />
    </div>

    <CharacterFilters
      :mode="mode"
      :filters="filters"
      @update="updateFilter"
      @toggle-status="toggleStatus"
    />

    <p id="character-warning" role="status">{{ warning }}</p>
    <div class="character-heading">
      <h2 id="character-result-title">{{ resultTitle }}</h2>
      <span id="character-result-count">{{ resultCount }}</span>
    </div>

    <div id="character-results">
      <template v-if="rows.length">
        <template v-if="mode === 'archive'">
          <section
            v-for="archiveGroup in archiveGroups"
            :key="archiveGroup.status"
            class="archive-group"
            :aria-labelledby="`archive-group-${archiveGroup.status}`"
          >
            <div class="archive-group-heading">
              <div>
                <span>{{ archiveGroup.rows.length }} 位</span>
                <h3 :id="`archive-group-${archiveGroup.status}`">{{ archiveGroup.title }}</h3>
              </div>
              <p>{{ archiveGroup.copy }}</p>
            </div>
            <div class="character-grid">
              <ArchiveCard
                v-for="(row, index) in archiveGroup.rows"
                :key="row.id"
                :row="row"
                v-bind="cardFor(row)"
                :focused="focusedId === row.id"
                :lazy="index >= 2"
                @toggle="store.toggleCard(row.id)"
                @progress="(track, checked) => onProgress(track, row.id, checked)"
              />
            </div>
          </section>
        </template>
        <template v-else>
          <component
            :is="mode === 'villagers' ? VillagerCard : NpcCard"
            v-for="(row, index) in shownRows"
            :key="row.id"
            :row="row"
            v-bind="cardFor(row)"
            :focused="focusedId === row.id"
            :lazy="index >= 2"
            @toggle="store.toggleCard(row.id)"
            @progress="(track, checked) => onProgress(track, row.id, checked)"
            @toggle-resident="onToggleResident"
          />
        </template>
        <div
          v-if="remaining > 0"
          ref="sentinel"
          class="character-load-sentinel"
          role="status"
          aria-live="polite"
        >
          <span class="load-spinner" aria-hidden="true" />继续滚动，自动加载剩余 {{ remaining }} 位
        </div>
      </template>
      <div v-else class="character-empty">
        <span v-html="icon('search', 34)" />
        <h3>没有符合条件的角色</h3>
        <p>{{ mode === "archive" ? "换个名字、职责或作品，或放宽本作状态、主机和进度筛选" : "换个关键词，或放宽相遇、照片和类别筛选" }}</p>
        <button type="button" @click="reset">
          重置{{ mode === "villagers" ? "岛民" : mode === "npcs" ? "NPC" : "档案" }}筛选
        </button>
      </div>
    </div>

    <VillagerBackupDialog @restore="onRestore" />
    <dialog
      ref="residentDialog"
      class="resident-replace-dialog"
      aria-labelledby="resident-replace-title"
      @cancel.prevent="closeResidentDialog"
    >
      <div class="resident-replace-sheet">
        <header>
          <div>
            <h2 id="resident-replace-title">现居岛民已满 {{ MAX_RESIDENTS }} 位</h2>
            <p v-if="pendingResident">选择一位当前现居邻居替换为「{{ pendingResident.name }}」</p>
          </div>
          <button type="button" class="dialog-close" aria-label="关闭" @click="closeResidentDialog">
            <span v-html="icon('close', 18)" />
          </button>
        </header>
        <div class="resident-replace-list">
          <button
            v-for="resident in currentResidents"
            :key="resident.id"
            type="button"
            class="resident-replace-item"
            @click="confirmReplaceResident(resident.id)"
          >
            <img :src="assets + resident.icon" :alt="resident.name" width="44" height="44" />
            <span>
              <strong>{{ resident.name }}</strong>
              <small>{{ resident.species }} · {{ resident.personality }}</small>
            </span>
            <span class="replace-action">替换</span>
          </button>
        </div>
      </div>
    </dialog>
  </section>
</template>
