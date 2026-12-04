import entries from "./data/critters.json" with { type: "json" };

export const catalog = entries;
export const kinds = { fish: "鱼类", bug: "昆虫", sea: "海洋生物" };
const ids = new Set(entries.map((row) => row.id));
export const storageKey = "acnh-island-handbook.museum.v1";
export const emptySave = () => ({
  version: 1,
  hemisphere: "north",
  donated: [],
});

export function parseSave(text) {
  const data = JSON.parse(text);
  if (
    data?.version !== 1 ||
    !["north", "south"].includes(data.hemisphere) ||
    !Array.isArray(data.donated) ||
    data.donated.some((id) => !ids.has(id)) ||
    new Set(data.donated).size !== data.donated.length
  ) {
    throw new Error("无法识别这份存档的版本、半球或物种记录。");
  }
  return {
    version: 1,
    hemisphere: data.hemisphere,
    donated: [...data.donated],
  };
}

export function activeAt(schedule, hour) {
  if (!schedule) return false;
  if (hour === null || schedule === "全天") return true;
  return schedule.split("、").some((interval) => {
    const [start, end] = interval
      .split("–")
      .map((time) => Number(time.slice(0, 2)));
    return start < end
      ? hour >= start && hour < end
      : hour >= start || hour < end;
  });
}

export function matching(filters, save) {
  const donated = new Set(save.donated);
  return entries.filter((row) => {
    if (
      row.kind !== filters.kind ||
      !row.name.includes(filters.query.trim()) ||
      (filters.missing && donated.has(row.id))
    )
      return false;
    const year = row[save.hemisphere];
    return filters.month
      ? activeAt(year[filters.month - 1], filters.hour)
      : year.some((schedule) => activeAt(schedule, filters.hour));
  });
}

export function periods(year) {
  const groups = new Map();
  year.forEach((schedule, i) => {
    if (!schedule) return;
    if (!groups.has(schedule)) groups.set(schedule, []);
    groups.get(schedule).push(i + 1);
  });
  return groups;
}

export function monthLabel(months) {
  if (months.length === 12) return "全年";
  const spans = [];
  for (const month of months) {
    const last = spans.at(-1);
    if (last && last[1] === month - 1) last[1] = month;
    else spans.push([month, month]);
  }
  return spans
    .map(([a, b]) => (a === b ? a + "月" : a + "–" + b + "月"))
    .join("、");
}
