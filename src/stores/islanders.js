import { defineStore } from "pinia";
import {
  batchSetProgress,
  emptySave,
  loadSave,
  saveArchive,
  toggleProgress,
  toggleResident,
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
        let next = toggleProgress(loadSave(), track, modeGroup(mode), id, checked);
        if (track === "photos" && checked && !next.met[modeGroup(mode)].includes(id)) {
          next = toggleProgress(next, "met", modeGroup(mode), id, true);
        }
        this.save = saveArchive(next);
        this.warning = "";
      } catch {
        this.warning = "浏览器未能保存角色进度，请检查网站存储权限";
      }
    },
    toggleResidentFor(villagerId, replaceVillagerId = null) {
      try {
        this.save = saveArchive(
          toggleResident(loadSave(), villagerId, replaceVillagerId),
        );
        this.warning = "";
      } catch {
        this.warning = "浏览器未能保存现居岛民记录，请检查网站存储权限";
      }
    },
    batchSetProgressFor(mode, track, ids, enabled) {
      try {
        this.save = saveArchive(
          batchSetProgress(loadSave(), track, modeGroup(mode), ids, enabled),
        );
        this.warning = "";
      } catch {
        this.warning = "浏览器未能批量保存角色进度，请检查网站存储权限";
      }
    },
    toggleCard(id) {
      if (this.openCards.has(id)) this.openCards.delete(id);
      else this.openCards.add(id);
    },
  },
});
