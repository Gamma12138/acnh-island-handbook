import { defineStore } from "pinia";
import {
  emptySave,
  loadSave,
  saveArchive,
  toggleProgress,
} from "../domain/villagers.js";
import {
  emptyFilters,
  modeGroup,
  pageSize,
} from "../data/villager-meta.js";

export const useIslandersStore = defineStore("islanders", {
  state: () => ({
    save: emptySave(),
    warning: "",
    filters: {
      villagers: emptyFilters("villagers"),
      npcs: emptyFilters("npcs"),
      archive: emptyFilters("archive"),
    },
    limits: {
      villagers: pageSize,
      npcs: pageSize,
      archive: pageSize,
    },
    openCards: new Set(),
  }),
  actions: {
    reloadSave() {
      try {
        this.save = loadSave();
        this.warning = "";
      } catch {
        this.warning = "本机岛民存档无法读取，可打开岛民存档尝试恢复。";
      }
    },
    resetFilters(mode) {
      Object.assign(this.filters[mode], emptyFilters(mode));
      this.limits[mode] = pageSize;
    },
    resetLimit(mode) {
      this.limits[mode] = pageSize;
    },
    toggleProgressFor(mode, track, id, checked) {
      try {
        this.save = saveArchive(
          toggleProgress(loadSave(), track, modeGroup(mode), id, checked),
        );
        this.warning = "";
      } catch {
        this.warning = "浏览器未能保存角色进度，请检查网站存储权限。";
      }
    },
    toggleCard(id) {
      if (this.openCards.has(id)) this.openCards.delete(id);
      else this.openCards.add(id);
    },
  },
});
