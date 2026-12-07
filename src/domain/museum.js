import critterEntries from "../data/critters.json" with { type: "json" };
import artworkEntries from "../data/artworks.json" with { type: "json" };
import fossilEntries from "../data/fossils.json" with { type: "json" };
import { scientificNames } from "../data/scientific-names.js";

export const critters = critterEntries.map((row) => ({
  ...row,
  scientific: scientificNames[row.kind][row.num - 1],
}));
export const artworks = artworkEntries;
export const fossils = fossilEntries;
export const critterKinds = { fish: "鱼类", bug: "昆虫", sea: "海洋生物" };
export const artworkKinds = { all: "全部", painting: "画作", statue: "雕塑" };

export const storageKey = "acnh-island-handbook.museum.v3";
export const legacyStorageKeys = [
  "acnh-island-handbook.museum.v2",
  "acnh-island-handbook.museum.v1",
];

const critterIds = new Set(critters.map((row) => row.id));
const artworkIds = new Set(artworks.map((row) => row.id));
const fossilIds = new Set(fossils.map((row) => row.id));

export const emptySave = () => ({
  version: 3,
  hemisphere: "north",
  donated: {
    critters: [],
    artworks: [],
    fossils: [],
  },
});

function validateIds(ids, validIds, label) {
  if (
    !Array.isArray(ids) ||
    ids.some((id) => typeof id !== "string" || !validIds.has(id)) ||
    new Set(ids).size !== ids.length
  ) {
    throw new Error(`无法识别备份中的${label}记录。`);
  }
  return [...ids];
}

function parseLegacySave(data) {
  if (
    data?.version !== 1 ||
    !["north", "south"].includes(data.hemisphere) ||
    !Array.isArray(data.donated)
  ) {
    throw new Error("无法识别这份存档的版本、半球或物种记录。");
  }
  return {
    version: 3,
    hemisphere: data.hemisphere,
    donated: {
      critters: validateIds(data.donated, critterIds, "生物"),
      artworks: [],
      fossils: [],
    },
  };
}

function parseVersionTwoSave(data) {
  if (
    data?.version !== 2 ||
    !["north", "south"].includes(data.hemisphere) ||
    !data.donated ||
    typeof data.donated !== "object"
  ) {
    throw new Error("无法识别这份博物馆存档的版本、半球或收藏记录。");
  }
  return {
    version: 3,
    hemisphere: data.hemisphere,
    donated: {
      critters: validateIds(data.donated.critters, critterIds, "生物"),
      artworks: validateIds(data.donated.artworks, artworkIds, "艺术品"),
      fossils: [],
    },
  };
}

function parseCurrentSave(data) {
  if (
    data?.version !== 3 ||
    !["north", "south"].includes(data.hemisphere) ||
    !data.donated ||
    typeof data.donated !== "object"
  ) {
    throw new Error("无法识别这份博物馆存档的版本、半球或收藏记录。");
  }
  return {
    version: 3,
    hemisphere: data.hemisphere,
    donated: {
      critters: validateIds(data.donated.critters, critterIds, "生物"),
      artworks: validateIds(data.donated.artworks, artworkIds, "艺术品"),
      fossils: validateIds(data.donated.fossils, fossilIds, "化石"),
    },
  };
}

export function parseSave(text) {
  const data = JSON.parse(text);
  if (data?.version === 1) return parseLegacySave(data);
  if (data?.version === 2) return parseVersionTwoSave(data);
  return parseCurrentSave(data);
}

export function loadSave() {
  const current = localStorage.getItem(storageKey);
  if (current !== null) return parseSave(current);

  for (const key of legacyStorageKeys) {
    const legacy = localStorage.getItem(key);
    if (legacy !== null) return parseSave(legacy);
  }

  return emptySave();
}

export function saveArchive(save) {
  const normalized = parseSave(JSON.stringify(save));
  localStorage.setItem(storageKey, JSON.stringify(normalized));
  return normalized;
}

export function donatedSet(save, group) {
  return new Set(save.donated[group]);
}

export function countDonated(save, group) {
  return save.donated[group].length;
}

export function countCritters(save, kind) {
  return save.donated.critters.filter((id) => id.startsWith(kind + "-")).length;
}

export function countArtworks(save, kind = "all") {
  return artworks.filter(
    (row) =>
      (kind === "all" || row.kind === kind) &&
      save.donated.artworks.includes(row.id),
  ).length;
}

export function countFossils(save) {
  return save.donated.fossils.length;
}

export function matchingArtworks(filters, save) {
  const donated = donatedSet(save, "artworks");
  const query = filters.query.trim().toLocaleLowerCase("zh-CN");
  const status = filters.status ?? (filters.missing ? "missing" : "all");
  const forgery = filters.forgery ?? "all";
  return artworks.filter((row) => {
    if (filters.kind !== "all" && row.kind !== filters.kind) return false;
    const alwaysGenuine = !row.fakeIcon;
    if (forgery === "hasFake" && alwaysGenuine) return false;
    if (forgery === "alwaysGenuine" && !alwaysGenuine) return false;
    if (
      query &&
      ![
        row.name,
        row.nameEn,
        row.originalTitleZh,
        row.originalTitle,
        row.artist,
        row.forgeryClue,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("zh-CN")
        .includes(query)
    )
      return false;
    if (status === "donated" && !donated.has(row.id)) return false;
    if (status === "missing" && donated.has(row.id)) return false;
    return true;
  });
}

export function matchingFossils(filters, save) {
  const donated = donatedSet(save, "fossils");
  const query = filters.query.trim().toLocaleLowerCase("zh-CN");
  const status = filters.status ?? "all";
  const sort = filters.sort ?? "number";
  const filtered = fossils.filter((row) => {
    if (
      query &&
      ![row.name, row.nameEn, row.group]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("zh-CN")
        .includes(query)
    )
      return false;
    if (status === "donated" && !donated.has(row.id)) return false;
    if (status === "missing" && donated.has(row.id)) return false;
    return true;
  });
  if (sort === "sellDesc") {
    return [...filtered].sort(
      (a, b) => (b.sell ?? 0) - (a.sell ?? 0) || (a.num ?? 999) - (b.num ?? 999),
    );
  }
  if (sort === "sellAsc") {
    return [...filtered].sort(
      (a, b) => (a.sell ?? 0) - (b.sell ?? 0) || (a.num ?? 999) - (b.num ?? 999),
    );
  }
  return filtered;
}

export function archiveSummary(save) {
  return [
    ...Object.keys(critterKinds).map(
      (kind) =>
        `${critterKinds[kind]} ${countCritters(save, kind)} 种`,
    ),
    ...Object.keys(artworkKinds)
      .filter((kind) => kind !== "all")
      .map(
        (kind) =>
          `${artworkKinds[kind]} ${countArtworks(save, kind)} 件`,
      ),
    `化石 ${countFossils(save)} 件`,
  ].join("、");
}
