const calendarLocale = "zh-CN";
const chineseCalendar = new Intl.DateTimeFormat("en-u-ca-chinese", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});
const lunarDateCache = new Map();
const chineseNewYearDates = new Map([
  [2024, [2, 10]],
  [2025, [1, 29]],
  [2026, [2, 17]],
  [2027, [2, 6]],
  [2028, [1, 26]],
  [2029, [2, 13]],
  [2030, [2, 3]],
  [2031, [1, 23]],
  [2032, [2, 11]],
  [2033, [1, 31]],
  [2034, [2, 19]],
  [2035, [2, 8]],
  [2036, [1, 28]],
  [2037, [2, 15]],
  [2038, [2, 4]],
  [2039, [1, 24]],
  [2040, [2, 12]],
]);

function localNoon(year, month, day) {
  return new Date(year, month - 1, day, 12);
}

export function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function startOfDay(date) {
  return localNoon(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

function nthWeekday(year, month, weekday, nth) {
  const targetWeekday = weekday % 7;
  const first = localNoon(year, month, 1);
  const offset = (targetWeekday - first.getDay() + 7) % 7;
  return localNoon(year, month, 1 + offset + (nth - 1) * 7);
}

function weeklyDates(year, month, weekday) {
  const targetWeekday = weekday % 7;
  const first = localNoon(year, month, 1);
  const offset = (targetWeekday - first.getDay() + 7) % 7;
  const dates = [];
  for (
    let day = 1 + offset;
    day <= daysInMonth(year, month);
    day += 7
  ) {
    dates.push(localNoon(year, month, day));
  }
  return dates;
}

export function westernEaster(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return localNoon(year, month, day);
}

function chineseDateParts(date) {
  const parts = Object.fromEntries(
    chineseCalendar
      .formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
  return {
    year: Number(parts.relatedYear ?? parts.year),
    month: Number.parseInt(parts.month, 10),
    day: Number(parts.day),
  };
}

function findIntlLunarDate(year, month, day) {
  for (let cursor = localNoon(year, 1, 1); cursor.getFullYear() === year; cursor = addDays(cursor, 1)) {
    const parts = chineseDateParts(cursor);
    if (parts.month === month && parts.day === day) return cursor;
  }
  return null;
}

function calendarDayDifference(left, right) {
  return Math.round(
    (localNoon(left.getFullYear(), left.getMonth() + 1, left.getDate()) -
      localNoon(right.getFullYear(), right.getMonth() + 1, right.getDate())) /
      86_400_000,
  );
}

export function chineseLunarDate(year, month, day) {
  const key = `${year}-${month}-${day}`;
  if (lunarDateCache.has(key)) return lunarDateCache.get(key);

  const found = findIntlLunarDate(year, month, day);
  if (found) {
    const knownNewYear = chineseNewYearDates.get(year);
    const intlNewYear = findIntlLunarDate(year, 1, 1);
    const corrected =
      knownNewYear && intlNewYear
        ? addDays(
            found,
            calendarDayDifference(
              localNoon(year, knownNewYear[0], knownNewYear[1]),
              intlNewYear,
            ),
          )
        : found;
    lunarDateCache.set(key, corrected);
    return corrected;
  }

  const nextYearDate = chineseLunarDate(year + 1, month, day);
  const result = new Date(
    nextYearDate.getFullYear() - 1,
    nextYearDate.getMonth(),
    nextYearDate.getDate(),
    12,
  );
  lunarDateCache.set(key, result);
  return result;
}

function resolveSingleRule(rule, year, hemisphere) {
  if (rule.type === "moved") {
    return resolveSingleRule(rule[hemisphere] ?? rule.northern, year, hemisphere);
  }

  if (rule.type === "fixed") {
    const start = localNoon(year, rule.start[0], rule.start[1]);
    let end = localNoon(year, rule.end[0], rule.end[1]);
    if (end < start) {
      end = localNoon(year + 1, rule.end[0], rule.end[1]);
    }
    return [{ start, end }];
  }

  if (rule.type === "easter") {
    const easter = westernEaster(year);
    return [
      {
        start: addDays(easter, rule.startOffset),
        end: addDays(easter, rule.endOffset),
      },
    ];
  }

  if (rule.type === "lunar") {
    const date = chineseLunarDate(year, rule.month, rule.day);
    return [
      {
        start: addDays(date, rule.startOffset),
        end: addDays(date, rule.endOffset),
      },
    ];
  }

  if (rule.type === "nth-weekday") {
    return rule.occurrences
      .filter(
        (occurrence) =>
          !occurrence.hemisphere ||
          occurrence.hemisphere === hemisphere ||
          occurrence.hemisphere === "both",
      )
      .map((occurrence) => {
        const anchor = nthWeekday(
          year,
          occurrence.month,
          occurrence.weekday,
          occurrence.nth,
        );
        const start = addDays(anchor, occurrence.startOffsetDays ?? 0);
        return {
          start,
          end:
            occurrence.endOffsetDays === undefined
              ? addDays(start, occurrence.durationDays ?? 0)
              : addDays(anchor, occurrence.endOffsetDays),
        };
      });
  }

  if (rule.type === "weekly-month") {
    return weeklyDates(year, rule.month, rule.weekday).map((date) => ({
      start: date,
      end: date,
    }));
  }

  throw new Error(`Unsupported event date rule: ${rule.type}`);
}

export function resolveEventRanges(event, year, hemisphere = "northern") {
  return resolveSingleRule(event.dateRule, year, hemisphere).sort(
    (a, b) => a.start - b.start,
  );
}

export function eventRangesForBothHemispheres(event, year) {
  return {
    northern: resolveEventRanges(event, year, "northern"),
    southern: resolveEventRanges(event, year, "southern"),
  };
}

function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatMonthDay(date) {
  return new Intl.DateTimeFormat(calendarLocale, {
    month: "long",
    day: "numeric",
  }).format(date);
}

export function formatRange(start, end, referenceYear = start.getFullYear()) {
  const startText =
    start.getFullYear() === referenceYear
      ? formatMonthDay(start)
      : `${start.getFullYear()}年${formatMonthDay(start)}`;
  if (sameDay(start, end)) return startText;
  const endText =
    end.getFullYear() === start.getFullYear()
      ? formatMonthDay(end)
      : `${end.getFullYear()}年${formatMonthDay(end)}`;
  return `${startText}–${endText}`;
}

export function rangeContains(range, date) {
  const point = startOfDay(date);
  return point >= startOfDay(range.start) && point <= startOfDay(range.end);
}

export function eventStatus(ranges, date = new Date()) {
  const point = startOfDay(date);
  if (ranges.some((range) => rangeContains(range, point))) return "live";
  if (ranges.some((range) => startOfDay(range.start) > point)) return "upcoming";
  return "past";
}

export function rangesIntersectMonth(ranges, year, month) {
  const monthStart = localNoon(year, month, 1);
  const monthEnd = localNoon(year, month, daysInMonth(year, month));
  return ranges.some(
    (range) =>
      startOfDay(range.start) <= monthEnd &&
      startOfDay(range.end) >= monthStart,
  );
}

export function nextRelevantRange(ranges, date = new Date()) {
  const point = startOfDay(date);
  return (
    ranges.find((range) => rangeContains(range, point)) ??
    ranges.find((range) => startOfDay(range.start) >= point) ??
    null
  );
}

export function dateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
