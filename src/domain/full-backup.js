import * as museum from "./museum.js";
import * as music from "./music.js";
import * as villagers from "./villagers.js";
import * as cooking from "./cooking.js";
import * as flowerProgress from "./flower-progress.js";
import * as turnip from "./turnip.js";
import {
  clearPlayerBirthday,
  loadPlayerBirthday,
  parsePlayerBirthday,
  savePlayerBirthday,
} from "./birthday.js";

export const FULL_BACKUP_VERSION = 1;
export const FULL_BACKUP_APP_ID = "Island Field Notes";

const FULL_BACKUP_ERROR = "无法识别这份完整进度备份文件的格式或版本";

export function loadFullBackup(storage) {
  const target = storage ?? (typeof localStorage === "undefined" ? null : localStorage);
  const safeLoad = (loader, fallback) => {
    try {
      return loader();
    } catch {
      return fallback();
    }
  };
  return {
    version: FULL_BACKUP_VERSION,
    app: FULL_BACKUP_APP_ID,
    museum: safeLoad(() => {
      if (!target) return museum.emptySave();
      const raw = target.getItem(museum.storageKey);
      return raw !== null ? museum.parseSave(raw) : museum.emptySave();
    }, museum.emptySave),
    songs: safeLoad(() => {
      if (!target) return music.emptySave();
      const raw = target.getItem(music.storageKey);
      return raw !== null ? music.parseSave(raw) : music.emptySave();
    }, music.emptySave),
    islanders: safeLoad(() => {
      if (!target) return villagers.emptySave();
      const raw = target.getItem(villagers.storageKey);
      return raw !== null ? villagers.parseSave(raw) : villagers.emptySave();
    }, villagers.emptySave),
    cooking: safeLoad(() => cooking.loadSave(target), cooking.emptySave),
    flowers: safeLoad(() => flowerProgress.loadSave(target), flowerProgress.emptySave),
    turnips: safeLoad(() => turnip.loadSave(target), turnip.emptySave),
    birthday: loadPlayerBirthday(target),
  };
}

export function encodeFullBackup(bundle) {
  const payload = {
    version: FULL_BACKUP_VERSION,
    app: FULL_BACKUP_APP_ID,
    museum: {
      version: 3,
      hemisphere: bundle.museum.hemisphere,
      donated: {
        critters: [...bundle.museum.donated.critters],
        artworks: [...bundle.museum.donated.artworks],
        fossils: [...bundle.museum.donated.fossils],
      },
    },
    songs: {
      version: 1,
      owned: [...bundle.songs.owned],
    },
    islanders: {
      version: 1,
      met: {
        villagers: [...bundle.islanders.met.villagers],
        npcs: [...bundle.islanders.met.npcs],
        archive: [...bundle.islanders.met.archive],
      },
      photos: {
        villagers: [...bundle.islanders.photos.villagers],
        npcs: [...bundle.islanders.photos.npcs],
        archive: [...bundle.islanders.photos.archive],
      },
      ...(bundle.islanders.residents?.length
        ? { residents: [...bundle.islanders.residents] }
        : {}),
    },
    cooking: {
      version: 1,
      learned: [...(bundle.cooking?.learned ?? [])],
    },
  };

  if (
    bundle.flowers &&
    (Object.keys(bundle.flowers.completedRouteSteps ?? {}).length > 0 ||
      Object.keys(bundle.flowers.routeNotes ?? {}).length > 0)
  ) {
    payload.flowers = {
      version: 1,
      completedRouteSteps: bundle.flowers.completedRouteSteps,
      routeNotes: bundle.flowers.routeNotes,
    };
  }

  if (
    bundle.turnips &&
    (bundle.turnips.sundayBuyPrice != null ||
      bundle.turnips.prices?.some((p) => p != null) ||
      bundle.turnips.previousPattern != null)
  ) {
    payload.turnips = {
      version: 1,
      ...(bundle.turnips.sundayBuyPrice != null
        ? { sundayBuyPrice: bundle.turnips.sundayBuyPrice }
        : {}),
      prices: bundle.turnips.prices,
      ...(bundle.turnips.previousPattern != null
        ? { previousPattern: bundle.turnips.previousPattern }
        : {}),
    };
  }

  if (bundle.birthday) {
    payload.birthday = {
      version: 1,
      month: bundle.birthday.month,
      day: bundle.birthday.day,
    };
  }

  return JSON.stringify(payload, null, 2);
}

export function parseFullBackup(text) {
  const cleaned = String(text ?? "").replace(/^\uFEFF/, "");
  let root;
  try {
    root = JSON.parse(cleaned);
  } catch {
    throw new Error(FULL_BACKUP_ERROR);
  }
  if (!root || typeof root !== "object" || Array.isArray(root)) {
    throw new Error(FULL_BACKUP_ERROR);
  }
  if (root.version !== FULL_BACKUP_VERSION) {
    if (typeof root.version === "number") {
      throw new Error(`不支持的完整备份版本：${root.version}`);
    }
    throw new Error(FULL_BACKUP_ERROR);
  }
  if (!root.museum || !root.songs || !root.islanders) {
    throw new Error(FULL_BACKUP_ERROR);
  }

  const parsedMuseum = museum.parseSave(JSON.stringify(root.museum));
  const parsedSongs = music.parseSave(JSON.stringify(root.songs));
  const parsedIslanders = villagers.parseSave(JSON.stringify(root.islanders));
  const parsedCooking =
    root.cooking == null
      ? cooking.emptySave()
      : cooking.parseSave(JSON.stringify(root.cooking));
  const parsedFlowers =
    root.flowers == null
      ? null
      : flowerProgress.parseSave(JSON.stringify(root.flowers));
  const parsedTurnips =
    root.turnips == null
      ? null
      : turnip.parseSave(JSON.stringify(root.turnips));
  const parsedBirthday =
    root.birthday == null ? null : parsePlayerBirthday(root.birthday);

  return {
    version: FULL_BACKUP_VERSION,
    app: root.app ?? FULL_BACKUP_APP_ID,
    museum: parsedMuseum,
    songs: parsedSongs,
    islanders: parsedIslanders,
    cooking: parsedCooking,
    flowers: parsedFlowers,
    turnips: parsedTurnips,
    birthday: parsedBirthday,
  };
}

export function applyFullBackup(bundle, storage) {
  const target = storage ?? (typeof localStorage === "undefined" ? null : localStorage);
  if (!target) return bundle;
  target.setItem(museum.storageKey, JSON.stringify(bundle.museum));
  target.setItem(music.storageKey, JSON.stringify(bundle.songs));
  target.setItem(villagers.storageKey, JSON.stringify(bundle.islanders));
  cooking.saveArchive(bundle.cooking ?? cooking.emptySave(), target);
  if (bundle.flowers) {
    flowerProgress.saveArchive(bundle.flowers, target);
  }
  if (bundle.turnips) {
    turnip.saveArchive(bundle.turnips, target);
  }
  if (bundle.birthday) {
    savePlayerBirthday(bundle.birthday, target);
  } else if (bundle.birthday === null) {
    clearPlayerBirthday(target);
  }
  return bundle;
}

export function fullBackupSummary(bundle) {
  const museumTotal =
    bundle.museum.donated.critters.length +
    bundle.museum.donated.artworks.length +
    bundle.museum.donated.fossils.length;
  const parts = [
    `博物馆 ${museumTotal} 件`,
    `唱片 ${bundle.songs.owned.length} 张`,
    `现居 ${bundle.islanders.residents?.length ?? 0} 位`,
    `岛民相遇 ${bundle.islanders.met.villagers.length} 位`,
    `料理 ${bundle.cooking?.learned?.length ?? 0} 道`,
  ];
  if (bundle.birthday) {
    parts.push(`生日 ${bundle.birthday.month}月${bundle.birthday.day}日`);
  }
  return parts.join(" · ");
}
