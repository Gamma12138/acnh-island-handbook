import { activeAt, isLeavingNextMonth } from "./catalog.js";
import { nextBirthday } from "./birthday.js";
import {
  eventStatus,
  resolveEventRanges,
} from "../utils/event-calendar.js";

const UPCOMING_BIRTHDAY_WINDOW_DAYS = 14;
const RESIDENT_BIRTHDAY_WINDOW_DAYS = 30;

const KIND_LABELS = {
  fish: "鱼类",
  bug: "昆虫",
  sea: "海洋",
};

/**
 * Pure domain aggregator for the "Today on Island" dashboard.
 * Mirrors Android TodayDashboardCalculator.kt.
 */
export function computeTodayDashboard({
  now = new Date(),
  hemisphere = "north",
  residentIds = [],
  playerBirthday = null,
  donatedCritterIds = new Set(),
  villagers = [],
  critters = [],
  eventGuide = { festivals: [], shoppingEvents: [] },
}) {
  const donatedSet =
    donatedCritterIds instanceof Set
      ? donatedCritterIds
      : new Set(donatedCritterIds);
  const villagerById = new Map(villagers.map((v) => [v.id, v]));
  const residentSet = new Set(residentIds);
  const residentVillagers = residentIds
    .map((id) => villagerById.get(id))
    .filter(Boolean);

  const birthdays = [];
  if (playerBirthday) {
    const next = nextBirthday(playerBirthday, now);
    if (next && next.daysRemaining >= 0 && next.daysRemaining <= UPCOMING_BIRTHDAY_WINDOW_DAYS) {
      birthdays.push({
        id: "player-birthday",
        title: "你的生日",
        icon: null,
        month: playerBirthday.month,
        day: playerBirthday.day,
        daysUntil: next.daysRemaining,
        isPlayer: true,
        isResident: false,
        villager: null,
      });
    }
  }

  for (const villager of villagers) {
    const next = nextBirthday(
      { month: villager.birthdayMonth, day: villager.birthdayDay },
      now,
    );
    if (!next) continue;
    const isResident = residentSet.has(villager.id);
    const maxDays = isResident
      ? RESIDENT_BIRTHDAY_WINDOW_DAYS
      : UPCOMING_BIRTHDAY_WINDOW_DAYS;
    if (next.daysRemaining >= 0 && next.daysRemaining <= maxDays) {
      birthdays.push({
        id: villager.id,
        title: villager.name,
        icon: villager.icon,
        month: villager.birthdayMonth,
        day: villager.birthdayDay,
        daysUntil: next.daysRemaining,
        isPlayer: false,
        isResident,
        villager,
      });
    }
  }

  birthdays.sort(
    (a, b) =>
      a.daysUntil - b.daysUntil ||
      Number(b.isPlayer) - Number(a.isPlayer) ||
      Number(b.isResident) - Number(a.isResident) ||
      a.title.localeCompare(b.title, "zh-CN"),
  );

  const residentGiftGuides = residentVillagers.map((villager) => ({
    villager,
    colorsSummary:
      (villager.colors?.length ? villager.colors : villager.colorsEn ?? []).join(" / ") ||
      "不限颜色",
    stylesSummary:
      (villager.styles?.length ? villager.styles : villager.stylesEn ?? []).join(" / ") ||
      "不限风格",
    safeGiftHint: "非特产水果、大化石或铁壁挂灯，稳涨好感不改家中陈设",
  }));

  const currentMonth = now.getMonth() + 1;
  const currentHour = now.getHours();
  const urgentCritters = critters
    .filter((critter) => {
      if (donatedSet.has(critter.id)) return false;
      const yearSchedule = critter[hemisphere] ?? [];
      return activeAt(yearSchedule[currentMonth - 1], currentHour);
    })
    .map((critter) => {
      const yearSchedule = critter[hemisphere] ?? [];
      return {
        critter,
        kindLabel: KIND_LABELS[critter.kind] ?? critter.kind,
        monthSchedule: yearSchedule[currentMonth - 1] ?? "",
        leavingSoon: isLeavingNextMonth(critter, hemisphere, currentMonth),
      };
    })
    .sort(
      (a, b) =>
        Number(b.leavingSoon) - Number(a.leavingSoon) ||
        (b.critter.sell ?? 0) - (a.critter.sell ?? 0) ||
        a.critter.name.localeCompare(b.critter.name, "zh-CN"),
    );

  const year = now.getFullYear();
  const hemiKey = hemisphere === "south" ? "southern" : "northern";
  const isLiveToday = (item) => {
    const currentRanges = resolveEventRanges(item, year, hemiKey);
    if (eventStatus(currentRanges, now) === "live") return true;
    const prevRanges = resolveEventRanges(item, year - 1, hemiKey);
    return eventStatus(prevRanges, now) === "live";
  };
  const liveFestivals = (eventGuide.festivals ?? []).filter(isLiveToday);
  const liveShoppingEvents = (eventGuide.shoppingEvents ?? []).filter(isLiveToday);

  return {
    residentVillagers,
    birthdayHighlights: birthdays,
    residentGiftGuides,
    urgentCritters,
    urgentLeavingSoonCount: urgentCritters.filter((item) => item.leavingSoon).length,
    urgentCatchableNowCount: urgentCritters.length,
    liveFestivals,
    liveShoppingEvents,
  };
}
