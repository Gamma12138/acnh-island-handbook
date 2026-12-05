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
    ingredients: 42,
    plantIngredients: 23,
  });
  assert.equal(cooking.recipes.length, 141);
  assert.equal(new Set(cooking.recipes.map((recipe) => recipe.id)).size, 141);
  assert.equal(
    new Set(cooking.recipes.map((recipe) => recipe.recipeInternalId)).size,
    141,
  );
  assert.ok(cooking.recipes.every((recipe) => recipe.nameZh));
  assert.equal(
    cooking.recipes.filter((recipe) => recipe.category === "savory").length,
    cooking.counts.savory,
  );
  assert.equal(
    cooking.recipes.filter((recipe) => recipe.category === "sweet").length,
    cooking.counts.sweet,
  );
  assert.ok(
    cooking.recipes.every(
      (recipe) =>
        recipe.ingredients.length > 0 &&
        recipe.ingredients.length <= 6 &&
        recipe.ingredients.every(
          (ingredient) => ingredient.quantity > 0 && ingredient.nameZh,
        ),
    ),
  );
});

test("料理售价使用成品出售价", () => {
  const sells = new Map(
    cooking.recipes.map((recipe) => [recipe.nameEn, recipe.sell]),
  );
  assert.equal(sells.get("aji fry"), 540);
  assert.equal(sells.get("anchoas al ajillo"), 600);
  assert.equal(sells.get("apple jelly"), 300);
  assert.equal(sells.get("apple pie"), 1880);
  assert.ok(cooking.recipes.every((recipe) => recipe.sell > 0));
  assert.ok(new Set(cooking.recipes.map((recipe) => recipe.sell)).size > 1);
});

test("食材图鉴覆盖全部配方食材", () => {
  assert.equal(cooking.ingredients.length, 42);
  assert.equal(
    new Set(cooking.ingredients.map((ingredient) => ingredient.nameEn)).size,
    42,
  );

  const recipeIngredients = new Set(
    cooking.recipes.flatMap((recipe) =>
      recipe.ingredients.map((ingredient) => ingredient.nameEn),
    ),
  );
  assert.deepEqual(
    new Set(cooking.ingredients.map((ingredient) => ingredient.nameEn)),
    recipeIngredients,
  );
  assert.deepEqual(
    Object.fromEntries(
      ["plant", "seafood", "pantry"].map((category) => [
        category,
        cooking.ingredients.filter(
          (ingredient) => ingredient.category === category,
        ).length,
      ]),
    ),
    { plant: 23, seafood: 14, pantry: 5 },
  );
  assert.ok(
    cooking.ingredients.every(
      (ingredient) =>
        ingredient.nameZh &&
        ingredient.recipeCount > 0 &&
        ingredient.image.endsWith(".webp"),
    ),
  );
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

test("料理食材使用游戏内中文名称", () => {
  const ingredientNames = new Map(
    cooking.recipes
      .flatMap((recipe) => recipe.ingredients)
      .map((ingredient) => [ingredient.nameEn, ingredient.nameZh]),
  );
  for (const [nameEn, nameZh] of Object.entries({
    anchovy: "鳀鱼",
    "barred knifejaw": "条石鲷",
    "blue marlin": "旗鱼",
    "horse mackerel": "竹荚鱼",
    scallop: "虾夷扇贝",
    seaweed: "裙带菜",
    "tiger prawn": "斑节虾",
  })) {
    assert.equal(ingredientNames.get(nameEn), nameZh);
  }
  assert.equal(
    [...ingredientNames].filter(([nameEn, nameZh]) => nameEn === nameZh).length,
    0,
  );
});

test("料理与全部食材均保存为本地 WebP", () => {
  for (const entry of [...cooking.recipes, ...cooking.ingredients]) {
    const file = path.join(root, "public", entry.image);
    assert.ok(existsSync(file), `素材不存在：${entry.image}`);
    assert.equal(readFileSync(file).subarray(8, 12).toString(), "WEBP");
  }
});

test("料理页局部导航不会被主导航路由拦截", () => {
  const appSource = readFileSync(path.join(root, "src", "App.vue"), "utf8");
  const tabsSource = readFileSync(
    path.join(root, "src", "components", "CookingTabs.vue"),
    "utf8",
  );
  assert.match(appSource, /<nav aria-label="主导航">/);
  assert.match(tabsSource, /to="\/cooking"/);
  assert.match(tabsSource, /to="\/cooking\/ingredients"/);
});

test("站点头尾样式不会污染页面内部结构", () => {
  const appSource = readFileSync(path.join(root, "src", "App.vue"), "utf8");
  const styleSource = readFileSync(
    path.join(root, "src", "styles", "style.css"),
    "utf8",
  );
  assert.match(styleSource, /\.site-header\s*\{/);
  assert.match(appSource, /class="site-footer"/);
  assert.match(styleSource, /\.site-footer\s*\{/);
  assert.doesNotMatch(styleSource, /^header\s*\{/m);
  assert.doesNotMatch(styleSource, /^footer\s*\{/m);
});
