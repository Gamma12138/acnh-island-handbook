import test from "node:test";
import assert from "node:assert/strict";
import {
  SLOT_COUNT,
  emptySave,
  forecastTurnips,
  parseSave,
} from "../src/domain/turnip.js";

test("empty turnip save produces consistent forecast across all four patterns", () => {
  const result = forecastTurnips(emptySave());
  assert.equal(result.isConsistent, true);
  assert.equal(result.slotForecasts.length, SLOT_COUNT);
  assert.equal(result.patternForecasts.length, 4);
  const totalProb = result.patternForecasts.reduce((s, p) => s + p.probability, 0);
  assert.ok(Math.abs(totalProb - 1) < 1e-6);
  assert.ok(result.potentialMaxPrice >= 600);
});

test("strong spike sequence identifies large spike pattern", () => {
  const save = {
    version: 1,
    sundayBuyPrice: 100,
    prices: [87, 83, 79, 115, 175, 420, null, null, null, null, null, null],
    previousPattern: null,
  };
  const result = forecastTurnips(save);
  assert.equal(result.isConsistent, true);
  assert.equal(result.patternForecasts[0].pattern, "large_spike");
  assert.ok(result.patternForecasts[0].probability > 0.99);
});

test("invalid sunday price marks forecast inconsistent", () => {
  const save = {
    version: 1,
    sundayBuyPrice: 50,
    prices: Array(SLOT_COUNT).fill(null),
    previousPattern: null,
  };
  const result = forecastTurnips(save);
  assert.equal(result.isConsistent, false);
  assert.equal(result.guaranteedMinPrice, 0);
});

test("turnip save codec normalizes out-of-range values and rejects wrong version", () => {
  const parsed = parseSave(
    JSON.stringify({
      version: 1,
      sundayBuyPrice: 103,
      prices: [95, 1200, -1, 102],
      previousPattern: "decreasing",
    }),
  );
  assert.equal(parsed.sundayBuyPrice, 103);
  assert.equal(parsed.prices.length, SLOT_COUNT);
  assert.equal(parsed.prices[0], 95);
  assert.equal(parsed.prices[1], null);
  assert.equal(parsed.prices[2], null);
  assert.equal(parsed.prices[3], 102);
  assert.equal(parsed.previousPattern, "decreasing");
  assert.throws(() => parseSave(JSON.stringify({ version: 2 })));
});
