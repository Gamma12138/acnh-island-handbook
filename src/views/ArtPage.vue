<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import "../styles/art.css";
import { icon } from "../utils/icons.js";
import {
  artworkKinds,
  artworks,
  countArtworks,
  emptySave,
  loadSave,
  matchingArtworks,
  saveArchive,
  storageKey,
} from "../domain/museum.js";
import ArtCard from "../components/ArtCard.vue";
import MuseumBackupDialog from "../components/MuseumBackupDialog.vue";
import BatchActionBar from "../components/BatchActionBar.vue";
import { useBatchSelection } from "../composables/useBatchSelection.js";

const assets = import.meta.env.BASE_URL + "assets/";
const statusOrder = ["all", "donated", "missing"];
const statusLabels = { all: "全部", donated: "已捐赠", missing: "未捐赠" };
const forgeryOrder = ["all", "hasFake", "alwaysGenuine"];
const forgeryLabels = { all: "真伪不限", hasFake: "存在赝品", alwaysGenuine: "绝无赝品" };
const filters = reactive({ kind: "all", query: "", status: "all", forgery: "all" });
const save = ref(emptySave());
const warning = ref("");
const openEntries = reactive(new Set());
const originalShown = reactive(new Set());
const batch = useBatchSelection();

const rows = computed(() => matchingArtworks(filters, save.value));
const donated = computed(() => new Set(save.value.donated.artworks));
const totalForKind = computed(() =>
  filters.kind === "all"
    ? artworks.length
    : artworks.filter((row) => row.kind === filters.kind).length,
);

function categoryCount(kind) {
  return kind === "all"
    ? artworks.length
    : artworks.filter((row) => row.kind === kind).length;
}

function reloadSave() {
  try {
    save.value = loadSave();
    warning.value = "";
  } catch {
    warning.value = "本机博物馆存档无法读取，可打开博物馆存档尝试恢复";
  }
}

function writeSave(next) {
  try {
    save.value = saveArchive(next);
    warning.value = "";
  } catch {
    warning.value = "浏览器未能保存更改，请检查网站存储权限";
  }
}

function toggleDonate(row, checked) {
  const latest = loadSave();
  const ids = new Set(latest.donated.artworks);
  if (checked) ids.add(row.id);
  else ids.delete(row.id);
  writeSave({ ...latest, donated: { ...latest.donated, artworks: [...ids] } });
}

function toggleOriginal(id) {
  if (originalShown.has(id)) originalShown.delete(id);
  else originalShown.add(id);
}

function cycleStatus() {
  filters.status =
    statusOrder[(statusOrder.indexOf(filters.status) + 1) % statusOrder.length];
}

function cycleForgery() {
  filters.forgery =
    forgeryOrder[(forgeryOrder.indexOf(filters.forgery) + 1) % forgeryOrder.length];
}

function batchDonate(donatedFlag) {
  const ids = [...batch.selectedIds.value];
  if (!ids.length) return;
  const latest = loadSave();
  const current = latest.donated.artworks;
  const next = donatedFlag
    ? [...current, ...ids.filter((id) => !current.includes(id))]
    : current.filter((id) => !batch.selectedIds.value.has(id));
  writeSave({ ...latest, donated: { ...latest.donated, artworks: next } });
  batch.exit();
}

function reset() {
  filters.query = "";
  filters.status = "all";
  filters.forgery = "all";
}

function onStorage(event) {
  if (event.key === storageKey || event.key === null) reloadSave();
}

function onRestore(restored) {
  save.value = restored;
  warning.value = "";
}

onMounted(() => {
  reloadSave();
  window.addEventListener("storage", onStorage);
});
onBeforeUnmount(() => window.removeEventListener("storage", onStorage));
</script>

<template>
  <section id="view-art" aria-labelledby="art-title">
    <div class="art-hero">
      <div class="art-hero-copy">
        <span class="hero-kicker">REDD'S ART CATALOGUE</span>
        <h1 id="art-title">艺术品收集</h1>
        <p>在狐利的船上认准真品，把散落的世界名作带回博物馆</p>
        <div class="art-progress">
          <span>艺术品馆藏</span>
          <strong id="art-progress">已捐赠 {{ countArtworks(save) }} / {{ artworks.length }}</strong>
        </div>
      </div>
      <div class="redd-figure" aria-hidden="true">
        <span class="redd-sign">JOLLY REDD</span>
        <div class="redd-quip">
          <span>狐利悄悄话</span>
          <p>“放心，赝品可不会卖这个价。”</p>
        </div>
        <img :src="`${assets}artworks/redd.webp`" alt="" width="445" height="848" />
      </div>
    </div>
    <div class="art-controls">
      <div class="art-kinds" role="group" aria-label="艺术品类别">
        <button
          v-for="(label, kind) in artworkKinds"
          :key="kind"
          type="button"
          :data-art-kind="kind"
          :aria-pressed="filters.kind === kind"
          @click="filters.kind = kind"
        >
          <span v-html="icon(kind === 'all' ? 'layers' : kind === 'painting' ? 'art' : 'statue', 18)" />
          <span>{{ label }}</span>
          <small>{{ categoryCount(kind) }}</small>
        </button>
      </div>
      <label class="art-search" aria-label="搜索艺术品">
        <span v-html="icon('search', 17)" />
        <input id="art-query" v-model="filters.query" type="search" placeholder="中文名、原名或作品名" aria-label="搜索艺术品" />
      </label>
      <button
        id="art-forgery"
        class="art-status"
        type="button"
        :data-status="filters.forgery"
        :aria-label="`真伪筛选：${forgeryLabels[filters.forgery]}，点击切换`"
        @click="cycleForgery"
      >{{ forgeryLabels[filters.forgery] }}</button>
      <button
        id="art-status"
        class="art-status"
        type="button"
        :data-status="filters.status"
        :aria-label="`馆藏状态：${statusLabels[filters.status]}，点击切换`"
        @click="cycleStatus"
      >{{ statusLabels[filters.status] }}</button>
      <button
        type="button"
        class="batch-toggle-btn"
        :aria-pressed="batch.active.value"
        @click="batch.toggleMode()"
      >
        <span v-html="icon('checklist', 15)" />{{ batch.active.value ? "退出批量" : "批量标记" }}
      </button>
    </div>
    <p id="art-warning" role="status">{{ warning }}</p>
    <div class="art-heading">
      <div><h2 id="art-category-name">{{ filters.kind === "all" ? "全部艺术品" : artworkKinds[filters.kind] }}</h2></div>
      <span id="art-donation-count">已捐赠 {{ countArtworks(save, filters.kind) }} / {{ totalForKind }}</span>
    </div>
    <div id="art-grid">
      <template v-if="rows.length">
        <div
          v-for="(row, index) in rows"
          :key="row.id"
          class="batch-card-wrap"
          :class="{ 'is-batch-active': batch.active.value, 'is-batch-selected': batch.isSelected(row.id) }"
          @click.capture="batch.active.value ? ($event.preventDefault(), $event.stopPropagation(), batch.toggleItem(row.id)) : undefined"
        >
          <ArtCard
            :row="row"
            :donated="donated.has(row.id)"
            :lazy="index >= 6"
            :open="openEntries.has(row.id)"
            :original-shown="originalShown.has(row.id)"
            @donate="(checked) => toggleDonate(row, checked)"
            @toggle="openEntries.has(row.id) ? openEntries.delete(row.id) : openEntries.add(row.id)"
            @toggle-original="toggleOriginal(row.id)"
          />
        </div>
      </template>
      <div v-else class="art-empty">
        <span v-html="icon('art', 35)" />
        <h3>没有符合条件的艺术品</h3>
        <p>试试清除搜索词，或改看全部艺术品</p>
        <button type="button" @click="reset">查看全部艺术品</button>
      </div>
    </div>
    <BatchActionBar
      :active="batch.active.value"
      :count="batch.count.value"
      :total-visible="rows.length"
      primary-label="标记已捐赠"
      secondary-label="取消捐赠"
      @select-all="batch.selectAll(rows.map((r) => r.id))"
      @clear="batch.clear()"
      @apply-true="batchDonate(true)"
      @apply-false="batchDonate(false)"
      @exit="batch.exit()"
    />
    <MuseumBackupDialog @restore="onRestore" />
  </section>
</template>
