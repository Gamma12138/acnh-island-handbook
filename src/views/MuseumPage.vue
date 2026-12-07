<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import "../styles/catalog.css";
import { icon } from "../utils/icons.js";
import {
  catalog,
  emptySave,
  kinds,
  matching,
} from "../domain/catalog.js";
import {
  countCritters,
  loadSave,
  saveArchive,
  storageKey,
} from "../domain/museum.js";
import CritterCard from "../components/CritterCard.vue";
import MuseumBackupDialog from "../components/MuseumBackupDialog.vue";
import SelectMenu from "../components/SelectMenu.vue";
import BatchActionBar from "../components/BatchActionBar.vue";
import { useBatchSelection } from "../composables/useBatchSelection.js";

const images = import.meta.env.BASE_URL + "assets/critters/";
const nowRef = ref(new Date());
const currentMonth = computed(() => nowRef.value.getMonth() + 1);
const currentHour = computed(() => nowRef.value.getHours());
const portraits = { fish: "fish-2257", bug: "bug-627", sea: "sea-7252" };
const statusOrder = ["all", "donated", "missing"];
const statusLabels = { all: "全部", donated: "已捐赠", missing: "未捐赠" };
const batch = useBatchSelection();
let hourTimer = null;
const hemisphereIcon =
  '<span class="hemisphere-icon"><svg aria-hidden="true" focusable="false" viewBox="3.7 3.7 24.6 24.6" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><circle class="hemisphere-outline" cx="16" cy="16" r="11"/><path class="hemisphere-fill hemisphere-north" d="M5 16a11 11 0 0 1 22 0Z"/><path class="hemisphere-fill hemisphere-south" d="M5 16a11 11 0 0 0 22 0Z"/><g class="hemisphere-meridians"><path class="hemisphere-equator" d="M5 16h22"/><ellipse cx="16" cy="16" rx="4.8" ry="11"/><path d="M16 5c4.6 4.5 4.6 17.5 0 22M16 5c-4.6 4.5-4.6 17.5 0 22"/></g><g class="hemisphere-letters" aria-hidden="true"><text class="hemisphere-letter hemisphere-letter-north" x="16" y="11.2">N</text><text class="hemisphere-letter hemisphere-letter-south" x="16" y="25.2">S</text></g><path class="hemisphere-sweep" d="M16 5a11 11 0 0 1 11 11"/><g class="hemisphere-marker" aria-hidden="true"><circle class="hemisphere-marker-halo" cx="24.3" cy="10.4" r="3.15"/><circle class="hemisphere-marker-dot" cx="24.3" cy="10.4" r="1.35"/></g></svg></span>';

const filters = reactive({
  kind: "fish",
  month: nowRef.value.getMonth() + 1,
  hour: null,
  query: "",
  status: "all",
  leavingSoonOnly: false,
});
const save = ref(emptySave());
const warning = ref("");
const openEntries = reactive(new Set());

const monthOptions = computed(() => [
  { value: 0, label: "全年" },
  ...Array.from({ length: 12 }, (_, index) => ({
    value: index + 1,
    label: `${index + 1}月`,
    className: index + 1 === currentMonth.value ? "catalog-current-option" : "",
  })),
]);
const hourOptions = [
  { value: "", label: "不限时段" },
  ...Array.from({ length: 24 }, (_, hour) => ({
    value: hour,
    label: String(hour).padStart(2, "0") + ":00",
  })),
];

const rows = computed(() => matching(filters, save.value));
const donated = computed(() => new Set(save.value.donated.critters));
const hourValue = computed({
  get: () => (filters.hour === null ? "" : filters.hour),
  set: (value) => {
    filters.hour = value === "" ? null : Number(value);
  },
});
const totalFor = (kind) => catalog.filter((row) => row.kind === kind).length;
const countAll = computed(() =>
  Object.keys(kinds).reduce(
    (sum, kind) => sum + countCritters(save.value, kind),
    0,
  ),
);
const hemiName = computed(() =>
  save.value.hemisphere === "north" ? "北半球" : "南半球",
);
const isNowPresetActive = computed(
  () => filters.month === currentMonth.value && filters.hour === currentHour.value,
);
const hasAdditionalFilter = computed(
  () =>
    filters.query.trim() ||
    filters.hour !== null ||
    filters.status !== "all" ||
    filters.leavingSoonOnly,
);
const showCount = computed(
  () => hasAdditionalFilter.value || Boolean(filters.month),
);
const countLabel = computed(() =>
  hasAdditionalFilter.value
    ? `符合筛选 ${rows.value.length} 种`
    : `${filters.month === currentMonth.value ? "本月" : `${filters.month}月`}可捕获 ${rows.value.length} 种`,
);

function reloadSave() {
  try {
    save.value = loadSave();
    warning.value = "";
  } catch {
    warning.value = "本机存档无法读取。可从备份恢复";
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
  const ids = new Set(latest.donated.critters);
  if (checked) ids.add(row.id);
  else ids.delete(row.id);
  writeSave({ ...latest, donated: { ...latest.donated, critters: [...ids] } });
}

function toggleHemisphere() {
  const latest = loadSave();
  writeSave({
    ...latest,
    hemisphere: latest.hemisphere === "north" ? "south" : "north",
  });
}

function cycleStatus() {
  filters.status =
    statusOrder[(statusOrder.indexOf(filters.status) + 1) % statusOrder.length];
}

function toggleNowPreset() {
  if (isNowPresetActive.value) {
    filters.month = 0;
    filters.hour = null;
  } else {
    filters.month = currentMonth.value;
    filters.hour = currentHour.value;
  }
}

function batchDonate(donatedFlag) {
  const ids = [...batch.selectedIds.value];
  if (!ids.length) return;
  const latest = loadSave();
  const current = latest.donated.critters;
  const next = donatedFlag
    ? [...current, ...ids.filter((id) => !current.includes(id))]
    : current.filter((id) => !batch.selectedIds.value.has(id));
  writeSave({ ...latest, donated: { ...latest.donated, critters: next } });
  batch.exit();
}

function reset() {
  filters.query = "";
  filters.hour = null;
  filters.status = "all";
  filters.leavingSoonOnly = false;
  filters.month = 0;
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
  hourTimer = window.setInterval(() => {
    nowRef.value = new Date();
  }, 60_000);
});
onBeforeUnmount(() => {
  window.removeEventListener("storage", onStorage);
  if (hourTimer) window.clearInterval(hourTimer);
});
</script>

<template>
  <section id="view-museum">
    <div class="museum-title">
      <div class="museum-hero-copy">
        <span class="museum-kicker">ISLAND MUSEUM FIELD GUIDE</span>
        <h1>生物图鉴</h1>
        <p>按小岛的季节寻找生物，记下博物馆还缺的展品</p>
        <div class="museum-progress">
          <span>生物馆藏</span>
          <strong id="museum-total">已捐赠 {{ countAll }} / {{ catalog.length }}</strong>
        </div>
      </div>
      <div class="specimens" aria-hidden="true">
        <span class="museum-tag">200 SPECIMENS</span>
        <figure v-for="(portrait, kind) in portraits" :key="kind" :class="`specimen-${kind}`">
          <img :src="`${images}${portrait}.webp`" alt="" width="96" height="96" />
          <figcaption>{{ kinds[kind] }} · {{ totalFor(kind) }}</figcaption>
        </figure>
      </div>
    </div>
    <div class="museum-controls">
      <div class="museum-switches">
        <div class="catalog-kinds" role="group" aria-label="生物类别">
          <button
            v-for="(label, kind) in kinds"
            :key="kind"
            type="button"
            :data-kind="kind"
            :aria-pressed="filters.kind === kind"
            @click="filters.kind = kind"
          >
            <img :src="`${images}${portraits[kind]}.webp`" alt="" width="32" height="32" />
            {{ label }}
          </button>
        </div>
        <button
          class="hemisphere-toggle"
          type="button"
          :data-hemisphere="save.hemisphere"
          :aria-pressed="save.hemisphere === 'south'"
          :aria-label="`当前：${hemiName}。点击切换到${hemiName === '北半球' ? '南半球' : '北半球'}`"
          :title="hemiName"
          @click="toggleHemisphere"
        >
          <span v-html="hemisphereIcon" />
        </button>
      </div>
      <div class="catalog-filters">
        <label class="catalog-search" aria-label="搜索生物">
          <span v-html="icon('search', 17)" />
          <input
            id="critter-query"
            v-model="filters.query"
            type="search"
            placeholder="中文名"
            aria-label="搜索生物"
          />
        </label>
        <SelectMenu
          v-model="filters.month"
          :options="monthOptions"
          aria-label="月份"
          class-name="catalog-select catalog-month"
          leading-icon="calendar"
        />
        <SelectMenu
          v-model="hourValue"
          :options="hourOptions"
          aria-label="时段"
          class-name="catalog-select catalog-hour"
          leading-icon="clock"
        />
        <button
          id="critter-now"
          type="button"
          class="catalog-quick-chip"
          :aria-pressed="isNowPresetActive"
          @click="toggleNowPreset"
        >
          <span v-html="icon('clock', 15)" />此刻可抓
        </button>
        <button
          id="critter-leaving"
          type="button"
          class="catalog-quick-chip"
          :aria-pressed="filters.leavingSoonOnly"
          @click="filters.leavingSoonOnly = !filters.leavingSoonOnly"
        >
          下月离开
        </button>
        <button
          id="critter-status"
          class="catalog-status"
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
    </div>
    <p id="save-warning" role="status">{{ warning }}</p>
    <div class="catalog-heading">
      <div>
        <h2 id="catalog-name">{{ kinds[filters.kind] }}</h2>
        <span v-if="showCount" id="catalog-count" role="status">{{ countLabel }}</span>
      </div>
      <span id="museum-progress">已捐赠 {{ countCritters(save, filters.kind) }} / {{ totalFor(filters.kind) }}</span>
    </div>
    <div id="catalog-list">
      <template v-if="rows.length">
        <div
          v-for="(row, index) in rows"
          :key="row.id"
          class="batch-card-wrap"
          :class="{ 'is-batch-active': batch.active.value, 'is-batch-selected': batch.isSelected(row.id) }"
          @click.capture="batch.active.value ? ($event.preventDefault(), $event.stopPropagation(), batch.toggleItem(row.id)) : undefined"
        >
          <CritterCard
            :row="row"
            :donated="donated.has(row.id)"
            :lazy="index >= 6"
            :open="openEntries.has(row.id)"
            :hemisphere="save.hemisphere"
            :month="filters.month"
            @donate="(checked) => toggleDonate(row, checked)"
            @toggle="openEntries.has(row.id) ? openEntries.delete(row.id) : openEntries.add(row.id)"
          />
        </div>
      </template>
      <div v-else class="catalog-empty">
        <h3>没有符合条件的生物</h3>
        <p>可以查看全年，或清除名称、时段和捐赠筛选</p>
        <button @click="reset">查看此类全部生物</button>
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
