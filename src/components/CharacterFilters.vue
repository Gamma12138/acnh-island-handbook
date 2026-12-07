<script setup>
import { computed } from "vue";
import { icon } from "../utils/icons.js";
import {
  activeNpcs,
  archiveNpcs,
  villagers,
} from "../domain/villagers.js";
import { uniqueOptions, fieldLabels, statusLabels } from "../data/villager-meta.js";
import SelectMenu from "./SelectMenu.vue";

const props = defineProps({
  mode: { type: String, required: true },
  filters: { type: Object, required: true },
});
const emit = defineEmits(["update", "toggle-status"]);

const placeholder = computed(() =>
  props.mode === "villagers"
    ? "中文名、英文名或口头禅"
    : props.mode === "archive"
      ? "名字、职责、主机或作品"
      : "中文名或职责",
);
const statuses = computed(() => {
  const list = [
    {
      track: "met",
      label: statusLabels.met[props.filters.metStatus],
      status: props.filters.metStatus,
      iconName: "users",
      ariaTitle: "相遇",
    },
    {
      track: "photos",
      label: statusLabels.photos[props.filters.photoStatus],
      status: props.filters.photoStatus,
      iconName: "camera",
      ariaTitle: "照片",
    },
  ];
  if (props.mode === "villagers") {
    list.push({
      track: "resident",
      label: statusLabels.resident[props.filters.residentStatus ?? "all"],
      status: props.filters.residentStatus ?? "all",
      iconName: "home",
      ariaTitle: "现居",
    });
  }
  return list;
});
const speciesOptions = computed(() => [
  { value: "all", label: "全部种族" },
  ...uniqueOptions(villagers, "speciesEn", fieldLabels.speciesEn),
]);
const personalityOptions = computed(() => [
  { value: "all", label: "全部性格" },
  ...uniqueOptions(villagers, "personalityEn", fieldLabels.personalityEn),
]);
const genderOptions = computed(() => [
  { value: "all", label: "全部性别" },
  ...uniqueOptions(villagers, "genderEn", fieldLabels.genderEn),
]);
const hobbyOptions = computed(() => [
  { value: "all", label: "全部爱好" },
  ...uniqueOptions(villagers, "hobbyEn", fieldLabels.hobbyEn),
]);
const birthdayOptions = [
  { value: "all", label: "全部月份" },
  ...Array.from({ length: 12 }, (_, index) => ({
    value: index + 1,
    label: `${index + 1} 月`,
  })),
];
const categoryOptions = computed(() => {
  const categories = [...new Set(activeNpcs.map((row) => row.category))].sort(
    (a, b) => a.localeCompare(b, "zh-CN"),
  );
  return [
    { value: "all", label: "全部职责" },
    ...categories.map((value) => ({ value, label: value })),
  ];
});
const archiveStatusOptions = [
  { value: "all", label: "全部状态" },
  { value: "amiibo-cameo", label: "可邀请" },
  { value: "absent", label: "完全缺席" },
];
const platformOptions = computed(() => {
  const platforms = [
    "Nintendo 64",
    "Nintendo GameCube",
    "Nintendo DS",
    "Wii",
    "Nintendo 3DS",
  ].filter((platform) =>
    archiveNpcs.some((row) =>
      row.functionalHistory.some((item) => item.platform === platform),
    ),
  );
  return [
    { value: "all", label: "全部主机" },
    ...platforms.map((value) => ({ value, label: value })),
  ];
});
const gameOptions = computed(() => {
  const games = [
    ...new Set(
      archiveNpcs.flatMap((row) =>
        row.functionalHistory.map((item) => item.game),
      ),
    ),
  ];
  return [
    { value: "all", label: "全部作品" },
    ...games.map((value) => ({ value, label: value })),
  ];
});
</script>

<template>
  <div class="character-controls">
    <div class="character-search-row">
      <label class="character-search" aria-label="搜索角色">
        <span v-html="icon('search', 18)" />
        <input
          id="character-query"
          type="search"
          name="character-query"
          :value="filters.query"
          :placeholder="placeholder"
          aria-label="搜索角色"
          @input="emit('update', 'query', $event.target.value)"
        />
      </label>
      <button
        v-for="status in statuses"
        :key="status.track"
        class="character-status"
        type="button"
        :data-character-status="status.track"
        :data-status="status.status"
        :aria-label="`${status.ariaTitle}状态：${status.label}，点击切换`"
        @click="emit('toggle-status', status.track)"
      >
        <span v-html="icon(status.iconName, 16)" />
        <span>{{ status.label }}</span>
      </button>
    </div>
    <div v-if="mode !== 'npcs'" class="character-filter-row">
      <template v-if="mode === 'villagers'">
        <div class="character-filter">
          <span>种族</span>
          <SelectMenu
            :model-value="filters.species"
            :options="speciesOptions"
            aria-label="种族筛选"
            class-name="character-select"
            @update:model-value="emit('update', 'species', $event)"
          />
        </div>
        <div class="character-filter">
          <span>性格</span>
          <SelectMenu
            :model-value="filters.personality"
            :options="personalityOptions"
            aria-label="性格筛选"
            class-name="character-select"
            @update:model-value="emit('update', 'personality', $event)"
          />
        </div>
        <div class="character-filter">
          <span>性别</span>
          <SelectMenu
            :model-value="filters.gender"
            :options="genderOptions"
            aria-label="性别筛选"
            class-name="character-select"
            @update:model-value="emit('update', 'gender', $event)"
          />
        </div>
        <div class="character-filter">
          <span>爱好</span>
          <SelectMenu
            :model-value="filters.hobby"
            :options="hobbyOptions"
            aria-label="爱好筛选"
            class-name="character-select"
            @update:model-value="emit('update', 'hobby', $event)"
          />
        </div>
        <div class="character-filter">
          <span>生日月</span>
          <SelectMenu
            :model-value="filters.birthdayMonth"
            :options="birthdayOptions"
            aria-label="生日月筛选"
            class-name="character-select"
            @update:model-value="emit('update', 'birthdayMonth', $event)"
          />
        </div>
      </template>
      <template v-else>
        <div class="character-filter">
          <span>本作状态</span>
          <SelectMenu
            :model-value="filters.archiveStatus"
            :options="archiveStatusOptions"
            aria-label="本作状态筛选"
            class-name="character-select"
            @update:model-value="emit('update', 'archiveStatus', $event)"
          />
        </div>
        <div class="character-filter">
          <span>主机</span>
          <SelectMenu
            :model-value="filters.platform"
            :options="platformOptions"
            aria-label="主机筛选"
            class-name="character-select"
            @update:model-value="emit('update', 'platform', $event)"
          />
        </div>
        <div class="character-filter">
          <span>作品</span>
          <SelectMenu
            :model-value="filters.game"
            :options="gameOptions"
            aria-label="作品筛选"
            class-name="character-select"
            @update:model-value="emit('update', 'game', $event)"
          />
        </div>
      </template>
    </div>
    <div v-else class="character-filter-row">
      <div class="character-filter">
        <span>职责</span>
        <SelectMenu
          :model-value="filters.category"
          :options="categoryOptions"
          aria-label="职责筛选"
          class-name="character-select"
          @update:model-value="emit('update', 'category', $event)"
        />
      </div>
    </div>
  </div>
</template>
