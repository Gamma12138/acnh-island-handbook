<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import "../styles/fossils.css";
import { icon } from "../utils/icons.js";
import {
  countFossils,
  emptySave,
  fossils,
  loadSave,
  matchingFossils,
  saveArchive,
  storageKey,
} from "../domain/museum.js";
import MuseumBackupDialog from "../components/MuseumBackupDialog.vue";

const assets = import.meta.env.BASE_URL + "assets/";
const statusOrder = ["all", "donated", "missing"];
const statusLabels = { all: "全部", donated: "已捐赠", missing: "未捐赠" };
const filters = reactive({ query: "", status: "all" });
const save = ref(emptySave());
const warning = ref("");

const rows = computed(() => matchingFossils(filters, save.value));
const donated = computed(() => new Set(save.value.donated.fossils));
const formatNumber = (value) => new Intl.NumberFormat("zh-CN").format(value);

function reloadSave() {
  try {
    save.value = loadSave();
    warning.value = "";
  } catch {
    warning.value = "本机博物馆存档无法读取，可打开博物馆存档尝试恢复。";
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

function toggleDonate(row, checked) {
  const latest = loadSave();
  const ids = new Set(latest.donated.fossils);
  if (checked) ids.add(row.id);
  else ids.delete(row.id);
  writeSave({ ...latest, donated: { ...latest.donated, fossils: [...ids] } });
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
  <section id="view-fossils" aria-labelledby="fossil-title">
    <div class="fossil-hero">
      <div class="fossil-hero-copy">
        <span class="hero-kicker">MUSEUM PALEONTOLOGY WING</span>
        <h1 id="fossil-title">化石收藏</h1>
        <p>鉴定岛上的化石，把远古生命的线索补进博物馆</p>
        <div class="fossil-progress">
          <span>化石馆藏</span>
          <strong id="fossil-hero-progress">已捐赠 {{ countFossils(save) }} / {{ fossils.length }}</strong>
        </div>
      </div>
      <div class="fossil-hero-art" aria-hidden="true">
        <span class="fossil-hero-tag">73 SPECIMENS</span>
        <figure class="fossil-hero-unassessed">
          <img :src="`${assets}fossils/unassessed-fossil.webp`" alt="" width="384" height="384" />
        </figure>
      </div>
    </div>
    <div class="fossil-controls">
      <label class="fossil-search" aria-label="搜索化石">
        <span v-html="icon('search', 17)" />
        <input id="fossil-query" v-model="filters.query" type="search" placeholder="中文名或英文名" aria-label="搜索化石" />
      </label>
      <button
        id="fossil-status"
        class="fossil-status"
        type="button"
        :data-status="filters.status"
        :aria-label="`馆藏状态：${statusLabels[filters.status]}，点击切换`"
        @click="cycleStatus"
      >{{ statusLabels[filters.status] }}</button>
    </div>
    <p id="fossil-warning" role="status">{{ warning }}</p>
    <div class="fossil-heading">
      <div><h2>全部化石</h2></div>
      <span id="fossil-count">已捐赠 {{ countFossils(save) }} / {{ fossils.length }}</span>
    </div>
    <div id="fossil-grid">
      <template v-if="rows.length">
        <article v-for="(row, index) in rows" :key="row.id" class="fossil-card">
          <div class="fossil-stage">
            <span class="fossil-number" :aria-label="`化石编号 ${row.num}`">No. {{ String(row.num).padStart(3, "0") }}</span>
            <img class="fossil-image" :src="assets + row.icon" alt="" width="180" height="180" decoding="async" :loading="index >= 8 ? 'lazy' : undefined" />
          </div>
          <div class="fossil-body">
            <h3>{{ row.name }}</h3>
            <p lang="en">{{ row.nameEn }}</p>
            <div class="fossil-card-footer">
              <label class="fossil-donation" :title="donated.has(row.id) ? '取消捐赠记录' : '记录已捐赠'">
                <input
                  type="checkbox"
                  :data-fossil-donate="row.id"
                  :aria-label="`${row.name}已捐赠`"
                  :checked="donated.has(row.id)"
                  @change="toggleDonate(row, $event.target.checked)"
                />
                <span>
                  <span v-html="icon(donated.has(row.id) ? 'checked' : 'museum', 18)" />{{ donated.has(row.id) ? "已捐赠" : "捐赠" }}
                </span>
              </label>
              <span class="fossil-sell" :aria-label="`${row.name}鉴定后售价 ${formatNumber(row.sell)} 铃钱`" title="鉴定后可在商店出售">
                <span v-html="icon('bells', 16)" />
                <strong>{{ formatNumber(row.sell) }}</strong>
              </span>
            </div>
          </div>
        </article>
      </template>
      <div v-else class="fossil-empty">
        <span v-html="icon('fossil', 36)" />
        <h3>没有符合条件的化石</h3>
        <p>试试清除搜索词，或改看全部化石</p>
        <button type="button" @click="reset">查看全部化石</button>
      </div>
    </div>
    <MuseumBackupDialog @restore="onRestore" />
  </section>
</template>
