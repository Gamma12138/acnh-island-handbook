import test from "node:test";
import assert from "node:assert/strict";
import {
  batchSetLearned,
  emptySave,
  matchPantry,
  parseSave,
  recipes,
  toggleLearned,
} from "../src/domain/cooking.js";
import {
  MAX_NOTE_LENGTH,
  completedStepsFor,
  emptySave as emptyFlowerSave,
  noteFor,
  parseSave as parseFlowerSave,
  setRouteNote,
  toggleRouteStep,
} from "../src/domain/flower-progress.js";
import {
  encodeFullBackup,
  fullBackupSummary,
  parseFullBackup,
} from "../src/domain/full-backup.js";
import {
  MAX_RESIDENTS,
  emptySave as emptyIslandersSave,
  parseSave as parseIslandersSave,
  toggleResident,
  villagers,
} from "../src/domain/villagers.js";
import { emptySave as emptyMuseumSave } from "../src/domain/museum.js";
import { emptySave as emptyMusicSave } from "../src/domain/music.js";

test("cooking learned save codec, toggle, batch and pantry matching work", () => {
  const first = recipes[0];
  let save = toggleLearned(emptySave(), first.id, true);
  assert.deepEqual(save.learned, [first.id]);
  save = batchSetLearned(save, [recipes[0].id, recipes[1].id], true);
  assert.equal(save.learned.length, 2);
  const reparsed = parseSave(JSON.stringify(save));
  assert.deepEqual(reparsed.learned, save.learned);
  assert.throws(() => parseSave(JSON.stringify({ version: 1, learned: ["unknown-recipe"] })));

  const pantry = new Set(first.ingredients.map((i) => i.nameEn));
  const matched = matchPantry(pantry);
  assert.ok(matched.readyToCook.some((m) => m.recipe.id === first.id));
});

test("flower progress tracks steps and trims notes to 120 chars", () => {
  let save = toggleRouteStep(emptyFlowerSave(), "roses", "blue", 2);
  save = toggleRouteStep(save, "roses", "blue", 1);
  assert.deepEqual([...completedStepsFor(save, "roses", "blue")], [1, 2]);
  save = setRouteNote(save, "roses", "blue", "  " + "花".repeat(150));
  assert.equal(noteFor(save, "roses", "blue").length, MAX_NOTE_LENGTH);
  const parsed = parseFlowerSave(JSON.stringify(save));
  assert.deepEqual(parsed.completedRouteSteps["roses:blue"], [1, 2]);
});

test("residents cap at 10, auto-mark met, and support replacement", () => {
  let save = emptyIslandersSave();
  for (let i = 0; i < MAX_RESIDENTS; i++) {
    save = toggleResident(save, villagers[i].id);
  }
  assert.equal(save.residents.length, MAX_RESIDENTS);
  assert.equal(save.met.villagers.length, MAX_RESIDENTS);

  const extra = villagers[10].id;
  // Without replace target, stays capped at 10
  const unchanged = toggleResident(save, extra);
  assert.equal(unchanged.residents.includes(extra), false);
  // With replace target, swaps cleanly
  const replaced = toggleResident(save, extra, villagers[0].id);
  assert.equal(replaced.residents.length, MAX_RESIDENTS);
  assert.equal(replaced.residents[0], extra);
  assert.equal(replaced.met.villagers.includes(extra), true);

  assert.throws(() =>
    parseIslandersSave(
      JSON.stringify({
        ...save,
        residents: villagers.slice(0, 11).map((v) => v.id),
      }),
    ),
  );
});

test("full backup round-trips Android-compatible bundle format", () => {
  const bundle = {
    museum: emptyMuseumSave(),
    songs: emptyMusicSave(),
    islanders: toggleResident(emptyIslandersSave(), villagers[0].id),
    cooking: toggleLearned(emptySave(), recipes[0].id, true),
    flowers: toggleRouteStep(emptyFlowerSave(), "roses", "blue", 1),
    turnips: {
      version: 1,
      sundayBuyPrice: 98,
      prices: [90, 86, null, null, null, null, null, null, null, null, null, null],
      previousPattern: "fluctuating",
    },
    birthday: { month: 5, day: 12 },
  };
  const encoded = encodeFullBackup(bundle);
  const parsed = parseFullBackup(encoded);
  assert.equal(parsed.app, "Island Field Notes");
  assert.deepEqual(parsed.islanders.residents, [villagers[0].id]);
  assert.deepEqual(parsed.cooking.learned, [recipes[0].id]);
  assert.deepEqual(parsed.flowers.completedRouteSteps["roses:blue"], [1]);
  assert.equal(parsed.turnips.sundayBuyPrice, 98);
  assert.deepEqual(parsed.birthday, { version: 1, month: 5, day: 12 });
  assert.ok(fullBackupSummary(parsed).includes("现居 1 位"));
});
