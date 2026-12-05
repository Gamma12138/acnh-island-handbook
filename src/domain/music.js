import songEntries from "../data/songs.json" with { type: "json" };

export const songs = songEntries;
export const storageKey = "acnh-island-handbook.songs.v1";

const songIds = new Set(songs.map((row) => row.id));

export const emptySave = () => ({
  version: 1,
  owned: [],
});

export function parseSave(text) {
  const data = JSON.parse(text);
  if (
    data?.version !== 1 ||
    !Array.isArray(data.owned) ||
    data.owned.some(
      (id) => typeof id !== "string" || !songIds.has(id),
    ) ||
    new Set(data.owned).size !== data.owned.length
  ) {
    throw new Error("无法识别这份 K.K. 唱片存档。");
  }
  return {
    version: 1,
    owned: [...data.owned],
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

export function countOwned(save) {
  return save.owned.length;
}

export function matchingSongs(filters, save) {
  const owned = new Set(save.owned);
  const query = filters.query.trim().toLocaleLowerCase("zh-CN");
  const status = filters.status ?? (filters.missing ? "missing" : "all");
  return songs.filter((row) => {
    if (
      query &&
      ![row.name, row.nameEn]
        .join(" ")
        .toLocaleLowerCase("zh-CN")
        .includes(query)
    )
      return false;
    if (status === "owned" && !owned.has(row.id)) return false;
    if (status === "missing" && owned.has(row.id)) return false;
    return true;
  });
}
