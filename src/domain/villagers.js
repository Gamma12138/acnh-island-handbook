import villagerEntries from "../data/villagers.json" with { type: "json" };
import npcEntries from "../data/npcs.json" with { type: "json" };

export const villagers = villagerEntries;
export const npcs = npcEntries;
export const activeNpcs = npcs.filter((row) => row.group === "active");
export const archiveNpcs = npcs.filter((row) => row.group === "archive");
export const archiveCameoNpcs = archiveNpcs.filter(
  (row) => row.archiveStatus === "amiibo-cameo",
);
export const archiveAbsentNpcs = archiveNpcs.filter(
  (row) => row.archiveStatus === "absent",
);
export const groupLabels = {
  villagers: "岛民",
  npcs: "固定 NPC",
  archive: "历代 NPC",
};
export const storageKey = "acnh-island-handbook.islanders.v1";
export const MAX_RESIDENTS = 10;

const records = {
  villagers,
  npcs: activeNpcs,
  archive: archiveNpcs,
};
const progressRecords = {
  villagers,
  npcs: activeNpcs,
  archive: archiveCameoNpcs,
};
const progressIds = Object.fromEntries(
  Object.entries(progressRecords).map(([group, rows]) => [
    group,
    new Set(rows.map((row) => row.id)),
  ]),
);

export const emptySave = () => ({
  version: 1,
  met: { villagers: [], npcs: [], archive: [] },
  photos: { villagers: [], npcs: [], archive: [] },
  residents: [],
});

function validateIds(ids, group, track) {
  if (
    !Array.isArray(ids) ||
    ids.some((id) => typeof id !== "string" || !progressIds[group].has(id)) ||
    new Set(ids).size !== ids.length
  ) {
    throw new Error(`无法识别备份中的${groupLabels[group]}${track}记录。`);
  }
  return [...ids];
}

function validateTrack(track, label) {
  if (!track || typeof track !== "object") {
    throw new Error(`备份缺少${label}记录。`);
  }
  return Object.fromEntries(
    Object.keys(records).map((group) => [
      group,
      validateIds(track[group], group, label),
    ]),
  );
}

export function parseSave(text) {
  const data = JSON.parse(text);
  if (data?.version !== 1) {
    throw new Error("无法识别这份岛民存档的版本");
  }
  const residents =
    data.residents === undefined || data.residents === null
      ? []
      : validateIds(data.residents, "villagers", "现居");
  if (residents.length > MAX_RESIDENTS) {
    throw new Error(`现居岛民最多记录 ${MAX_RESIDENTS} 位`);
  }
  return {
    version: 1,
    met: validateTrack(data.met, "相遇"),
    photos: validateTrack(data.photos, "照片"),
    residents,
  };
}

export function loadSave() {
  const raw = localStorage.getItem(storageKey);
  return raw === null ? emptySave() : parseSave(raw);
}

export function saveArchive(save) {
  const normalized = parseSave(JSON.stringify(save));
  localStorage.setItem(storageKey, JSON.stringify(normalized));
  return normalized;
}

export function recordsForGroup(group) {
  return records[group];
}

export function progressSet(save, track, group) {
  return new Set(save[track][group]);
}

export function countProgress(save, track, group) {
  return save[track][group].length;
}

export function toggleProgress(save, track, group, id, enabled) {
  if (!progressIds[group].has(id)) {
    throw new Error(`本作无法记录${groupLabels[group]}的${track}进度`);
  }
  const ids = new Set(save[track][group]);
  if (enabled) ids.add(id);
  else ids.delete(id);
  return {
    ...save,
    [track]: { ...save[track], [group]: [...ids] },
  };
}

export function residentSet(save) {
  return new Set(save.residents ?? []);
}

export function countResidents(save) {
  return (save.residents ?? []).length;
}

export function toggleResident(save, villagerId, replaceVillagerId = null) {
  if (!progressIds.villagers.has(villagerId)) {
    throw new Error("无法识别该岛民记录");
  }
  const residents = [...(save.residents ?? [])];
  if (residents.includes(villagerId)) {
    return {
      ...save,
      residents: residents.filter((id) => id !== villagerId),
    };
  }
  const metVillagers = save.met.villagers.includes(villagerId)
    ? save.met.villagers
    : [...save.met.villagers, villagerId];
  if (residents.length < MAX_RESIDENTS) {
    return {
      ...save,
      met: { ...save.met, villagers: metVillagers },
      residents: [...residents, villagerId],
    };
  }
  if (replaceVillagerId && residents.includes(replaceVillagerId)) {
    return {
      ...save,
      met: { ...save.met, villagers: metVillagers },
      residents: residents.map((id) =>
        id === replaceVillagerId ? villagerId : id,
      ),
    };
  }
  return save;
}

export function batchSetProgress(save, track, group, ids, enabled) {
  const eligible = ids.filter((id) => progressIds[group].has(id));
  if (!eligible.length) return save;
  const targetSet = new Set(eligible);
  const current = save[track][group];
  const nextTrack = enabled
    ? [...current, ...eligible.filter((id) => !current.includes(id))]
    : current.filter((id) => !targetSet.has(id));
  let nextMet = save.met[group];
  if (track === "photos" && enabled) {
    nextMet = [
      ...save.met[group],
      ...eligible.filter((id) => !save.met[group].includes(id)),
    ];
  }
  return {
    ...save,
    met: { ...save.met, [group]: nextMet },
    [track]: { ...save[track], [group]: nextTrack },
  };
}

function includesQuery(row, query) {
  if (!query) return true;
  return [
    row.name,
    row.nameEn,
    row.catchphraseZh,
    row.catchphrase,
    row.favoriteSong,
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("zh-CN")
    .includes(query);
}

function matchesProgress(ids, status) {
  if (status === "met" || status === "have") return (id) => ids.has(id);
  if (status === "missing") return (id) => !ids.has(id);
  return () => true;
}

function includesNpcQuery(row, query) {
  if (!query) return true;
  const historyText = (row.functionalHistory ?? []).flatMap((item) => [
    item.platform,
    item.game,
    item.role,
  ]);
  return [
    row.name,
    row.nameEn,
    row.species,
    row.role,
    row.category,
    row.location,
    row.currentStatus,
    row.description,
    ...historyText,
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("zh-CN")
    .includes(query);
}

export function matchingVillagers(filters, save, group = "villagers") {
  const met = progressSet(save, "met", group);
  const photos = progressSet(save, "photos", group);
  const residents = residentSet(save);
  const query = filters.query.trim().toLocaleLowerCase("zh-CN");
  const metMatches = matchesProgress(met, filters.metStatus);
  const photoMatches = matchesProgress(photos, filters.photoStatus);
  const residentStatus = filters.residentStatus ?? "all";

  return recordsForGroup(group).filter((row) => {
    if (!includesQuery(row, query)) return false;
    if (filters.species !== "all" && row.speciesEn !== filters.species) {
      return false;
    }
    if (
      filters.personality !== "all" &&
      row.personalityEn !== filters.personality
    ) {
      return false;
    }
    if (filters.gender !== "all" && row.genderEn !== filters.gender) {
      return false;
    }
    if (filters.hobby !== "all" && row.hobbyEn !== filters.hobby) return false;
    if (
      filters.birthdayMonth !== "all" &&
      Number(filters.birthdayMonth) !== row.birthdayMonth
    ) {
      return false;
    }
    if (residentStatus === "resident" && !residents.has(row.id)) return false;
    if (residentStatus === "missing" && residents.has(row.id)) return false;
    return metMatches(row.id) && photoMatches(row.id);
  });
}

export function matchingNpcs(filters, save, group = "npcs") {
  const met = progressSet(save, "met", group);
  const photos = progressSet(save, "photos", group);
  const query = filters.query.trim().toLocaleLowerCase("zh-CN");
  const metMatches = matchesProgress(met, filters.metStatus);
  const photoMatches = matchesProgress(photos, filters.photoStatus);

  return recordsForGroup(group).filter((row) => {
    if (!includesNpcQuery(row, query)) return false;
    if (
      filters.category !== "all" &&
      row.category !== filters.category
    ) {
      return false;
    }
    if (group === "archive") {
      const canTrackProgress = progressIds.archive.has(row.id);
      if (
        !canTrackProgress &&
        (filters.metStatus !== "all" || filters.photoStatus !== "all")
      ) {
        return false;
      }
      if (
        filters.archiveStatus !== "all" &&
        row.archiveStatus !== filters.archiveStatus
      ) {
        return false;
      }
      const history = row.functionalHistory ?? [];
      if (
        filters.platform !== "all" &&
        !history.some((item) => item.platform === filters.platform)
      ) {
        return false;
      }
      if (
        filters.game !== "all" &&
        !history.some((item) => item.game === filters.game)
      ) {
        return false;
      }
    }
    return metMatches(row.id) && photoMatches(row.id);
  });
}

export function archiveSummary(save) {
  const parts = [];
  const residentCount = countResidents(save);
  if (residentCount > 0) {
    parts.push(`现居岛民 ${residentCount} 位`);
  }
  for (const group of Object.keys(records)) {
    parts.push(
      `${groupLabels[group]}已相遇 ${countProgress(save, "met", group)} 位、照片 ${countProgress(save, "photos", group)} 张`,
    );
  }
  return parts.join("，");
}

