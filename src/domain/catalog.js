import {
  critters,
  critterKinds,
  emptySave,
  parseSave,
} from "./museum.js";

export const catalog = critters;
export const kinds = critterKinds;
export { emptySave, parseSave };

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

export function isActiveInMonth(row, hemisphere, month) {
  if (!month || month < 1 || month > 12) return false;
  return Boolean(row[hemisphere]?.[month - 1]);
}

export function isLeavingNextMonth(row, hemisphere, month) {
  if (!month || month < 1 || month > 12) return false;
  const nextMonth = month === 12 ? 1 : month + 1;
  return (
    isActiveInMonth(row, hemisphere, month) &&
    !isActiveInMonth(row, hemisphere, nextMonth)
  );
}

export function isNewThisMonth(row, hemisphere, month) {
  if (!month || month < 1 || month > 12) return false;
  const prevMonth = month === 1 ? 12 : month - 1;
  return (
    isActiveInMonth(row, hemisphere, month) &&
    !isActiveInMonth(row, hemisphere, prevMonth)
  );
}

export function matching(filters, save) {
  const donated = new Set(save.donated.critters);
  const status = filters.status ?? (filters.missing ? "missing" : "all");
  const query = filters.query.trim().toLocaleLowerCase("zh-CN");
  const refMonth = filters.month || filters.referenceMonth || new Date().getMonth() + 1;
  return critters.filter((row) => {
    if (filters.kind && filters.kind !== "all" && row.kind !== filters.kind) {
      return false;
    }
    if (query) {
      const hay = [row.name, row.place, row.shadow, row.scientific]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("zh-CN");
      if (!hay.includes(query)) return false;
    }
    if (status === "donated" && !donated.has(row.id)) return false;
    if (status === "missing" && donated.has(row.id)) return false;
    if (
      filters.leavingSoonOnly &&
      !isLeavingNextMonth(row, save.hemisphere, refMonth)
    ) {
      return false;
    }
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
