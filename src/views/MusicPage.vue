<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import "../styles/music.css";
import { icon } from "../utils/icons.js";
import {
  countOwned,
  emptySave,
  loadSave,
  matchingSongs,
  saveArchive,
  songs,
  storageKey,
} from "../domain/music.js";
import MusicBackupDialog from "../components/MusicBackupDialog.vue";

const assets = import.meta.env.BASE_URL + "assets/";
const statusOrder = ["all", "owned", "missing"];
const statusLabels = { all: "全部", owned: "已拥有", missing: "未拥有" };
const filters = reactive({ query: "", status: "all" });
const save = ref(emptySave());
const warning = ref("");

const rows = computed(() => matchingSongs(filters, save.value));
const owned = computed(() => new Set(save.value.owned));

function reloadSave() {
  try {
    save.value = loadSave();
    warning.value = "";
  } catch {
    warning.value = "本机唱片存档无法读取，可打开唱片存档尝试恢复。";
  }
}

function writeSave(next) {
  try {
    save.value = saveArchive(next);
    warning.value = "";
  } catch {
    warning.value = "浏览器未能保存更改，请检查网站存储权限。";
  }
}

function toggleOwned(row, checked) {
  const latest = loadSave();
  const ids = new Set(latest.owned);
  if (checked) ids.add(row.id);
  else ids.delete(row.id);
  writeSave({ ...latest, owned: [...ids] });
}

function cycleStatus() {
  filters.status =
    statusOrder[(statusOrder.indexOf(filters.status) + 1) % statusOrder.length];
}

function reset() {
  filters.query = "";
  filters.status = "all";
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
    </div>
    <p id="music-warning" role="status">{{ warning }}</p>
    <div class="music-heading">
      <div><h2 id="music-category-name">全部唱片</h2></div>
      <span id="music-owned-count">已拥有 {{ countOwned(save) }} / {{ songs.length }}</span>
    </div>
    <div id="music-grid">
      <template v-if="rows.length">
        <article v-for="(row, index) in rows" :key="row.id" class="song-card" :class="{ 'is-owned': owned.has(row.id) }">
          <div class="song-cover">
            <img :src="assets + row.icon" :alt="`${row.name}专辑封面`" width="512" height="512" decoding="async" :loading="index >= 8 ? 'lazy' : undefined" />
            <span class="song-duration"><span v-html="icon('clock', 14)" />{{ row.duration }}</span>
            <span v-if="owned.has(row.id)" class="song-ribbon"><span v-html="icon('checked', 14)" />已拥有</span>
          </div>
          <div class="song-card-body">
            <h3>{{ row.name }}</h3>
            <p lang="en">{{ row.nameEn }}</p>
            <label :title="owned.has(row.id) ? '取消拥有记录' : '记录为已拥有'">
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
        <p>试试清除搜索词，或改看全部唱片。</p>
        <button type="button" @click="reset">查看全部唱片</button>
      </div>
    </div>
    <MusicBackupDialog @restore="onRestore" />
  </section>
</template>
