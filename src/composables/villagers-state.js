import { reactive, ref } from "vue";
import {
  emptySave,
  loadSave,
  saveArchive,
  toggleProgress,
} from "../villager-store.js";
import {
  emptyFilters,
  modeGroup,
  pageSize,
} from "../data/villager-meta.js";

export const villagerState = {
  save: ref(emptySave()),
  warning: ref(""),
  filters: reactive({
    villagers: emptyFilters("villagers"),
    npcs: emptyFilters("npcs"),
    archive: emptyFilters("archive"),
  }),
  limits: reactive({
    villagers: pageSize,
    npcs: pageSize,
    archive: pageSize,
  }),
  openCards: reactive(new Set()),
};

export function reloadSave() {
  try {
    villagerState.save.value = loadSave();
    villagerState.warning.value = "";
  } catch {
    villagerState.warning.value =
      "本机岛民存档无法读取，可打开岛民存档尝试恢复。";
  }
}

export function resetFilters(mode) {
  Object.assign(villagerState.filters[mode], emptyFilters(mode));
  villagerState.limits[mode] = pageSize;
}

export function resetLimit(mode) {
  villagerState.limits[mode] = pageSize;
}

export function toggleProgressFor(mode, track, id, checked) {
  try {
    const latest = loadSave();
    villagerState.save.value = saveArchive(
      toggleProgress(latest, track, modeGroup(mode), id, checked),
    );
    villagerState.warning.value = "";
  } catch {
    villagerState.warning.value =
      "浏览器未能保存角色进度，请检查网站存储权限。";
  }
}

export function isCardOpen(id) {
  return villagerState.openCards.has(id);
}

export function toggleCard(id) {
  if (villagerState.openCards.has(id)) villagerState.openCards.delete(id);
  else villagerState.openCards.add(id);
}
