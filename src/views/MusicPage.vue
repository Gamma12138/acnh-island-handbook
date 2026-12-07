<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import "../styles/music.css";
import "../styles/music-detail.css";
import { icon } from "../utils/icons.js";
import {
  SONG_MOODS,
  SONG_MOOD_BY_ID,
  SONG_SORT_OPTIONS,
  batchSetOwned,
  countOwned,
  emptySave,
  loadSave,
  matchingSongs,
  moodCounts,
  saveArchive,
  songs,
  storageKey,
} from "../domain/music.js";
import { villagers } from "../domain/villagers.js";
import MusicBackupDialog from "../components/MusicBackupDialog.vue";
import MusicDetailDialog from "../components/MusicDetailDialog.vue";
import SelectMenu from "../components/SelectMenu.vue";
import BatchActionBar from "../components/BatchActionBar.vue";
import { useBatchSelection } from "../composables/useBatchSelection.js";

const route = useRoute();
const router = useRouter();
const batch = useBatchSelection();
const assets = import.meta.env.BASE_URL + "assets/";
const statusOrder = ["all", "owned", "missing"];
const statusLabels = { all: "全部", owned: "已拥有", missing: "未拥有" };
const filters = reactive({
  query: "",
  status: "all",
  mood: "all",
  sort: "default",
});
const save = ref(emptySave());
const warning = ref("");
const activeSong = ref(null);
let lastTriggerEl = null;

const countsByMood = moodCounts(songs);
const rows = computed(() => matchingSongs(filters, save.value));
const owned = computed(() => new Set(save.value.owned));

const normalizeKey = (text) => String(text ?? "").toLowerCase().replace(/\s+/g, "");
const fansBySongId = (() => {
  const byEn = new Map();
  const byZh = new Map();
  for (const v of villagers) {
    const en = normalizeKey(v.favoriteSongEn);
    const zh = normalizeKey(v.favoriteSong);
    if (en) {
      if (!byEn.has(en)) byEn.set(en, []);
      byEn.get(en).push(v);
    }
    if (zh) {
      if (!byZh.has(zh)) byZh.set(zh, []);
      byZh.get(zh).push(v);
    }
  }
  const map = new Map();
  for (const song of songs) {
    const seen = new Set();
    const matched = [];
    for (const v of [
      ...(byEn.get(normalizeKey(song.nameEn)) ?? []),
      ...(byZh.get(normalizeKey(song.name)) ?? []),
    ]) {
      if (!seen.has(v.id)) {
        seen.add(v.id);
        matched.push(v);
      }
    }
    map.set(song.id, matched);
  }
  return map;
})();

const activeFans = computed(() =>
  activeSong.value ? fansBySongId.get(activeSong.value.id) ?? [] : [],
);

function reloadSave() {
  try {
    save.value = loadSave();
    warning.value = "";
  } catch {
    warning.value = "本机唱片存档无法读取，可打开唱片存档尝试恢复";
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

function toggleOwned(row, checked) {
  const latest = loadSave();
  const ids = new Set(latest.owned);
  if (checked) ids.add(row.id);
  else ids.delete(row.id);
  writeSave({ ...latest, owned: [...ids] });
}

function applyBatchOwned(ownedFlag) {
  const ids = [...batch.selectedIds.value];
  if (!ids.length) return;
  writeSave(batchSetOwned(loadSave(), ids, ownedFlag));
  batch.exit();
}

function cycleStatus() {
  filters.status =
    statusOrder[(statusOrder.indexOf(filters.status) + 1) % statusOrder.length];
}

function openSongDetail(song, event) {
  lastTriggerEl = event?.currentTarget ?? null;
  activeSong.value = song;
}

function closeSongDetail() {
  activeSong.value = null;
  if (route.query.song) {
    router.replace({ path: "/songs" });
  }
  lastTriggerEl?.focus?.();
  lastTriggerEl = null;
}

function reset() {
  filters.query = "";
  filters.status = "all";
  filters.mood = "all";
  filters.sort = "default";
}

function onStorage(event) {
  if (event.key === storageKey || event.key === null) reloadSave();
}

function onRestore(restored) {
  save.value = restored;
  warning.value = "";
}

function openFromQuery(songId) {
  if (!songId) return;
  const target = songs.find((s) => s.id === songId);
  if (target) {
    activeSong.value = target;
  }
}

watch(
  () => route.query.song,
  (songId) => {
    if (songId) openFromQuery(String(songId));
  },
);

onMounted(() => {
  reloadSave();
  window.addEventListener("storage", onStorage);
  if (route.query.song) openFromQuery(String(route.query.song));
});
onBeforeUnmount(() => window.removeEventListener("storage", onStorage));
</script>

<template>
  <section id="view-music" aria-labelledby="music-title">
    <div class="music-hero">
      <div class="music-hero-copy">
        <span class="music-kicker">K.K. SLIDER AIRCHECKS</span>
        <h1 id="music-title">K.K. 唱片收藏</h1>
        <p>把岛上的现场旋律收进唱片架，记住已经拥有的每一首歌</p>
        <div class="music-progress">
          <span>唱片</span>
          <strong id="music-progress">已拥有 {{ countOwned(save) }} / {{ songs.length }}</strong>
        </div>
      </div>
      <div class="kk-figure" aria-hidden="true">
        <span class="kk-tag">LIVE ON YOUR ISLAND</span>
        <div class="kk-quip">
          <p>“别急着收集完，好歌会陪你慢慢听。”</p>
          <span>— K.K.</span>
        </div>
        <img :src="`${assets}songs/kk.webp`" alt="" width="900" height="1534" />
        <span class="kk-record"><i /><b>107 TRACKS</b></span>
      </div>
    </div>

    <div class="music-controls">
      <label class="music-search" aria-label="搜索唱片">
        <span v-html="icon('search', 17)" />
        <input id="music-query" v-model="filters.query" type="search" placeholder="中文名或英文名" aria-label="搜索唱片" />
      </label>
      <button
        id="music-status"
        class="music-status"
        type="button"
        :data-status="filters.status"
        :aria-label="`唱片状态：${statusLabels[filters.status]}，点击切换`"
        @click="cycleStatus"
      >{{ statusLabels[filters.status] }}</button>
      <SelectMenu
        v-model="filters.sort"
        :options="SONG_SORT_OPTIONS"
        aria-label="唱片排序"
        class-name="music-sort-select"
        caption="排序"
        leading-icon="layers"
      />
      <button
        type="button"
        class="batch-toggle-btn"
        :aria-pressed="batch.active.value"
        @click="batch.toggleMode()"
      >
        <span v-html="icon('checklist', 15)" />{{ batch.active.value ? "退出批量" : "批量标记" }}
      </button>
    </div>

    <div class="music-mood-bar" role="group" aria-label="周六点歌心情筛选">
      <button
        type="button"
        class="music-mood-chip"
        :aria-pressed="filters.mood === 'all'"
        @click="filters.mood = 'all'"
      >
        <span>全部心情</span>
        <small>{{ songs.length }}</small>
      </button>
      <button
        v-for="mood in SONG_MOODS"
        :key="mood.id"
        type="button"
        class="music-mood-chip"
        :aria-pressed="filters.mood === mood.id"
        @click="filters.mood = filters.mood === mood.id ? 'all' : mood.id"
      >
        <span>{{ mood.label }}</span>
        <small>{{ countsByMood[mood.id] ?? 0 }}</small>
      </button>
    </div>

    <p id="music-warning" role="status">{{ warning }}</p>
    <div class="music-heading">
      <div>
        <h2 id="music-category-name">
          {{ filters.mood === "all" ? "全部唱片" : SONG_MOOD_BY_ID[filters.mood]?.label }}
        </h2>
      </div>
      <span id="music-owned-count">符合 {{ rows.length }} 首 · 已拥有 {{ countOwned(save) }} / {{ songs.length }}</span>
    </div>

    <div id="music-grid">
      <template v-if="rows.length">
        <article
          v-for="(row, index) in rows"
          :key="row.id"
          class="song-card"
          :class="{
            'is-owned': owned.has(row.id),
            'is-batch-selected': batch.active.value && batch.isSelected(row.id),
          }"
        >
          <button
            type="button"
            class="song-open-btn"
            :aria-label="`查看${row.name}唱片详情与频谱`"
            @click="batch.active.value ? batch.toggleItem(row.id) : openSongDetail(row, $event)"
          >
            <div class="song-cover">
              <img :src="assets + row.icon" :alt="`${row.name}专辑封面`" width="512" height="512" decoding="async" :loading="index >= 8 ? 'lazy' : undefined" />
              <span class="song-duration"><span v-html="icon('clock', 14)" />{{ row.duration }}</span>
              <span v-if="owned.has(row.id)" class="song-ribbon"><span v-html="icon('checked', 14)" />已拥有</span>
            </div>
            <div class="song-card-body">
              <h3>{{ row.name }}</h3>
              <div class="song-meta-line">
                <p lang="en">{{ row.nameEn }}</p>
                <span v-if="row.mood && SONG_MOOD_BY_ID[row.mood]" class="song-mood-tag">
                  {{ SONG_MOOD_BY_ID[row.mood].label }}
                </span>
              </div>
            </div>
          </button>
          <div class="song-card-body song-card-own-row">
            <label :title="owned.has(row.id) ? '取消拥有记录' : '记录为已拥有'" @click.stop>
              <input
                type="checkbox"
                :data-own-song="row.id"
                :aria-label="`${row.name}已拥有`"
                :checked="owned.has(row.id)"
                @change="toggleOwned(row, $event.target.checked)"
              />
              <span class="song-check" v-html="icon(owned.has(row.id) ? 'checked' : 'music', 16)" />
              <span>{{ owned.has(row.id) ? "已拥有" : "未拥有" }}</span>
            </label>
          </div>
        </article>
      </template>
      <div v-else class="music-empty">
        <span v-html="icon('music', 34)" />
        <h3>没有符合条件的唱片</h3>
        <p>试试清除搜索词，或放宽心情与拥有状态筛选</p>
        <button type="button" @click="reset">查看全部唱片</button>
      </div>
    </div>

    <BatchActionBar
      :active="batch.active.value"
      :count="batch.count.value"
      :total-visible="rows.length"
      primary-label="标记已拥有"
      secondary-label="取消拥有"
      @select-all="batch.selectAll(rows.map((r) => r.id))"
      @clear="batch.clear()"
      @apply-true="applyBatchOwned(true)"
      @apply-false="applyBatchOwned(false)"
      @exit="batch.exit()"
    />
    <MusicDetailDialog
      :song="activeSong"
      :owned="activeSong ? owned.has(activeSong.id) : false"
      :fans="activeFans"
      @close="closeSongDetail"
      @toggle-owned="toggleOwned"
    />
    <MusicBackupDialog @restore="onRestore" />
  </section>
</template>
