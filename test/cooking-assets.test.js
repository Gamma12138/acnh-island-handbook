import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cooking = JSON.parse(
  readFileSync(path.join(root, "src", "data", "cooking.json"), "utf8"),
);

test("料理素材覆盖 141 道游戏料理", () => {
  assert.deepEqual(cooking.counts, {
    recipes: 141,
    savory: 86,
    sweet: 55,
    plantIngredients: 23,
  });
  assert.equal(cooking.recipes.length, 141);
  assert.equal(new Set(cooking.recipes.map((recipe) => recipe.id)).size, 141);
  assert.equal(
    new Set(cooking.recipes.map((recipe) => recipe.recipeInternalId)).size,
    141,
  );
  assert.ok(cooking.recipes.every((recipe) => recipe.nameZh));
});

test("植物原料清单包含配方实际使用的原材料", () => {
  assert.equal(cooking.plantIngredients.length, 23);
  const names = new Set(cooking.plantIngredients.map((item) => item.nameEn));
  for (const name of [
    "apple",
    "bamboo shoot",
    "carrot",
    "orange pumpkin",
    "10 turnips",
    "seaweed",
    "wheat",
  ]) {
    assert.ok(names.has(name), `缺少植物原料 ${name}`);
  }
});

test("料理与植物原料均保存为本地 WebP", () => {
  for (const entry of [...cooking.recipes, ...cooking.plantIngredients]) {
    const file = path.join(root, "public", entry.image);
    assert.ok(existsSync(file), `素材不存在：${entry.image}`);
    assert.equal(readFileSync(file).subarray(8, 12).toString(), "WEBP");
  }
});
