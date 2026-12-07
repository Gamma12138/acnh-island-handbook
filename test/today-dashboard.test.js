import test from "node:test";
import assert from "node:assert/strict";
import eventGuide from "../src/data/event-guide.json" with { type: "json" };
import { villagers } from "../src/domain/villagers.js";
import { critters } from "../src/domain/museum.js";
import { computeTodayDashboard } from "../src/domain/today-dashboard.js";

test("today dashboard prioritizes resident birthdays within 30 days and player birthday within 14 days", () => {
  const targetVillager = villagers.find(
    (v) => v.birthdayMonth === 3 && v.birthdayDay === 25,
  ) ?? villagers[0];
  const now = new Date(2026, targetVillager.birthdayMonth - 1, targetVillager.birthdayDay, 10, 0);
  const data = computeTodayDashboard({
    now,
    hemisphere: "north",
    residentIds: [targetVillager.id],
    playerBirthday: {
      month: targetVillager.birthdayMonth,
      day: targetVillager.birthdayDay,
    },
    donatedCritterIds: new Set(),
    villagers,
    critters,
    eventGuide,
  });

  assert.equal(data.residentVillagers.length, 1);
  assert.equal(data.residentGiftGuides.length, 1);
  assert.equal(data.birthdayHighlights[0].isPlayer, true);
  assert.equal(data.birthdayHighlights[0].daysUntil, 0);
  assert.equal(
    data.birthdayHighlights.some((b) => b.id === targetVillager.id && b.isResident),
    true,
  );
});

test("today dashboard excludes donated critters and prioritizes leaving-soon critters", () => {
  const now = new Date(2026, 2, 15, 20, 0); // March 15, 20:00
  const all = computeTodayDashboard({
    now,
    hemisphere: "north",
    residentIds: [],
    playerBirthday: null,
    donatedCritterIds: new Set(),
    villagers,
    critters,
    eventGuide,
  });
  assert.ok(all.urgentCritters.length > 0);
  const firstId = all.urgentCritters[0].critter.id;
  if (all.urgentLeavingSoonCount > 0) {
    assert.equal(all.urgentCritters[0].leavingSoon, true);
  }
  const afterDonate = computeTodayDashboard({
    now,
    hemisphere: "north",
    residentIds: [],
    playerBirthday: null,
    donatedCritterIds: new Set([firstId]),
    villagers,
    critters,
    eventGuide,
  });
  assert.equal(
    afterDonate.urgentCritters.some((item) => item.critter.id === firstId),
    false,
  );
});

test("today dashboard detects cross-year shopping event in early January", () => {
  const jan2 = new Date(2026, 0, 2, 12, 0);
  const data = computeTodayDashboard({
    now: jan2,
    hemisphere: "north",
    residentIds: [],
    playerBirthday: null,
    donatedCritterIds: new Set(),
    villagers,
    critters,
    eventGuide,
  });
  assert.ok(data.liveShoppingEvents.length >= 1);
});
