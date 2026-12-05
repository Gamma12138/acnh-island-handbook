import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  birthdayStorageKey,
  birthdaysInMonth,
  isValidBirthday,
  loadPlayerBirthday,
  nextBirthday,
  savePlayerBirthday,
} from "../src/domain/birthday.js";

const villagers = JSON.parse(
  await readFile(new URL("../src/data/villagers.json", import.meta.url), "utf8"),
);

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("every islander birthday is valid and every month is represented", () => {
  assert.equal(villagers.length, 417);
  assert.ok(
    villagers.every((row) =>
      isValidBirthday(row.birthdayMonth, row.birthdayDay),
    ),
  );
  assert.deepEqual(
    new Set(villagers.map((row) => row.birthdayMonth)),
    new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
  );
});

test("birthday lists sort by day and name within the selected month", () => {
  const december = birthdaysInMonth(villagers, 12);
  assert.equal(december.length, 37);
  assert.deepEqual(
    december,
    [...december].sort(
      (left, right) =>
        left.birthdayDay - right.birthdayDay ||
        left.name.localeCompare(right.name, "zh-CN"),
    ),
  );
});

test("player birthday uses versioned local storage", () => {
  const storage = memoryStorage();
  assert.equal(loadPlayerBirthday(storage), null);
  assert.deepEqual(
    savePlayerBirthday({ month: "12", day: "24" }, storage),
    { month: 12, day: 24 },
  );
  assert.deepEqual(loadPlayerBirthday(storage), { month: 12, day: 24 });
  assert.match(storage.getItem(birthdayStorageKey), /"version":1/);
  assert.equal(savePlayerBirthday({ month: 2, day: 30 }, storage), null);
});

test("next birthday advances to the next year after today", () => {
  const first = nextBirthday(
    { month: 12, day: 5 },
    new Date(2026, 11, 5, 15),
  );
  assert.equal(first.daysRemaining, 0);

  const next = nextBirthday(
    { month: 12, day: 6 },
    new Date(2026, 11, 5, 15),
  );
  assert.equal(next.date.getFullYear(), 2026);
  assert.equal(next.daysRemaining, 1);

  const nextYear = nextBirthday(
    { month: 12, day: 4 },
    new Date(2026, 11, 5, 15),
  );
  assert.equal(nextYear.date.getFullYear(), 2027);
  assert.equal(nextYear.daysRemaining, 364);
});
