import songEntries from "../data/songs.json" with { type: "json" };

export const songs = songEntries;
export const storageKey = "acnh-island-handbook.songs.v1";

export const SONG_MOODS = [
  {
    id: "good",
    label: "心情舒畅",
    detailTag: "周六点歌 · 心情舒畅",
    promptHint: "周六听 K.K. 演出时回答「心情舒畅」可随机获得",
    isSaturdayMood: true,
  },
  {
    id: "grumpy",
    label: "不开心",
    detailTag: "周六点歌 · 不开心",
    promptHint: "周六听 K.K. 演出时回答「不开心」可随机获得",
    isSaturdayMood: true,
  },
  {
    id: "lazy",
    label: "很悠闲",
    detailTag: "周六点歌 · 很悠闲",
    promptHint: "周六听 K.K. 演出时回答「很悠闲」可随机获得",
    isSaturdayMood: true,
  },
  {
    id: "blue",
    label: "忧郁",
    detailTag: "周六点歌 · 忧郁",
    promptHint: "周六听 K.K. 演出时回答「忧郁」可随机获得",
    isSaturdayMood: true,
  },
  {
    id: "unsure",
    label: "不太清楚",
    detailTag: "周六点歌 · 不太清楚",
    promptHint: "周六听 K.K. 演出时回答「不太清楚」可随机获得",
    isSaturdayMood: true,
  },
  {
    id: "hidden_request",
    label: "隐藏点歌",
    detailTag: "隐藏点歌 · 需输入歌名",
    promptHint: "隐藏曲目不会随机演奏，周六需向 K.K. 输入完整歌名点播",
    isSaturdayMood: false,
  },
  {
    id: "first_live",
    label: "首次演出",
    detailTag: "首次演出赠送",
    promptHint: "岛屿评价达到三星后，K.K. 首次登岛演出结束后赠送",
    isSaturdayMood: false,
  },
  {
    id: "birthday",
    label: "生日限定",
    detailTag: "生日演出赠送",
    promptHint: "生日当天前往广场观看 K.K. 献唱后即可获得",
    isSaturdayMood: false,
  },
];

export const SONG_MOOD_BY_ID = Object.fromEntries(
  SONG_MOODS.map((m) => [m.id, m]),
);

export const SONG_SORT_OPTIONS = [
  { value: "default", label: "默认顺序" },
  { value: "durationDesc", label: "时长从长到短" },
  { value: "nameZh", label: "中文名" },
];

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
    data.owned.some((id) => typeof id !== "string" || !songIds.has(id)) ||
    new Set(data.owned).size !== data.owned.length
  ) {
    throw new Error("无法识别这份 K.K. 唱片存档");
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

export function batchSetOwned(save, ids, owned) {
  const valid = ids.filter((id) => songIds.has(id));
  if (!valid.length) return save;
  const target = new Set(valid);
  const next = owned
    ? [...save.owned, ...valid.filter((id) => !save.owned.includes(id))]
    : save.owned.filter((id) => !target.has(id));
  return { version: 1, owned: next };
}

export function moodCounts(songList = songs) {
  const counts = {};
  for (const s of songList) {
    if (s.mood) {
      counts[s.mood] = (counts[s.mood] ?? 0) + 1;
    }
  }
  return counts;
}

export function matchingSongs(filters, save) {
  const owned = new Set(save.owned);
  const query = filters.query.trim().toLocaleLowerCase("zh-CN");
  const status = filters.status ?? (filters.missing ? "missing" : "all");
  const mood = filters.mood ?? "all";
  const sort = filters.sort ?? "default";

  const filtered = songs.filter((row) => {
    if (
      query &&
      ![row.name, row.nameEn]
        .join(" ")
        .toLocaleLowerCase("zh-CN")
        .includes(query)
    ) {
      return false;
    }
    if (status === "owned" && !owned.has(row.id)) return false;
    if (status === "missing" && owned.has(row.id)) return false;
    if (mood !== "all" && row.mood !== mood) return false;
    return true;
  });

  if (sort === "durationDesc") {
    return [...filtered].sort(
      (a, b) =>
        (b.durationSeconds ?? 0) - (a.durationSeconds ?? 0) ||
        a.name.localeCompare(b.name, "zh-CN"),
    );
  }
  if (sort === "nameZh") {
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  }
  return filtered;
}
