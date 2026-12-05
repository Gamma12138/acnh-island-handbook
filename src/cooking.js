import "./cooking.css";
import cooking from "./data/cooking.json";
import { icon } from "./icons.js";

const baseUrl = import.meta.env.BASE_URL;
const recipes = cooking.recipes;
const ingredients = cooking.ingredients;
const ingredientByName = new Map(
  ingredients.map((ingredient) => [ingredient.nameEn, ingredient]),
);
const categoryLabels = {
  savory: "咸味",
  sweet: "甜味",
};
const ingredientCategoryLabels = {
  plant: "植物原料",
  seafood: "海鲜食材",
  pantry: "基础加工",
};
const sortLabels = {
  name: "中文名",
  ingredients: "食材数量",
  nameEn: "英文名",
};
const filters = {
  query: "",
  category: "all",
  ingredient: "all",
  sort: "name",
};

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
const imageUrl = (path) => baseUrl + path;

function matchingRecipes() {
  const query = filters.query.trim().toLocaleLowerCase("zh-CN");
  const rows = recipes.filter((recipe) => {
    if (filters.category !== "all" && recipe.category !== filters.category) {
      return false;
    }
    if (
      filters.ingredient !== "all" &&
      !recipe.ingredients.some(
        (ingredient) => ingredient.nameEn === filters.ingredient,
      )
    ) {
      return false;
    }
    if (!query) return true;
    return [
      recipe.nameZh,
      recipe.nameEn,
      categoryLabels[recipe.category],
      ...recipe.ingredients.flatMap((ingredient) => [
        ingredient.nameZh,
        ingredient.nameEn,
      ]),
    ].some((value) => value.toLocaleLowerCase("zh-CN").includes(query));
  });

  return rows.sort((a, b) => {
    if (filters.sort === "ingredients") {
      return (
        a.ingredients.length - b.ingredients.length ||
        a.nameZh.localeCompare(b.nameZh, "zh-CN")
      );
    }
    if (filters.sort === "nameEn") {
      return a.nameEn.localeCompare(b.nameEn, "en");
    }
    return a.nameZh.localeCompare(b.nameZh, "zh-CN");
  });
}

function heroDish(nameEn, label, index) {
  const recipe = recipes.find((row) => row.nameEn === nameEn);
  if (!recipe) return "";
  return `<figure class="cooking-hero-dish p${index}">
    <img src="${imageUrl(recipe.image)}" alt="" width="256" height="256" decoding="async">
    <figcaption><small>${escapeHtml(label)}</small><strong>${escapeHtml(recipe.nameZh)}</strong></figcaption>
  </figure>`;
}

function categoryButton(category, label, iconName, count) {
  const active = filters.category === category;
  return `<button type="button" data-cooking-category="${category}" aria-pressed="${active}">${icon(iconName, 16)}<span>${label}</span><small>${count}</small></button>`;
}

function ingredientOption(ingredient) {
  return `<button type="button" role="option" aria-selected="${filters.ingredient === ingredient.nameEn}" data-ingredient-option="${escapeHtml(ingredient.nameEn)}" data-ingredient-search="${escapeHtml([ingredient.nameZh, ingredient.nameEn, ingredientCategoryLabels[ingredient.category]].join(" "))}">
    <img src="${imageUrl(ingredient.image)}" alt="" width="64" height="64" loading="lazy" decoding="async">
    <span><strong>${escapeHtml(ingredient.nameZh)}</strong><small lang="en">${escapeHtml(ingredient.nameEn)}</small></span>
  </button>`;
}

function selectedIngredientVisual() {
  const selected = ingredientByName.get(filters.ingredient);
  if (!selected) {
    return `${icon("leaf", 16)}<strong data-ingredient-selected>任意食材</strong>`;
  }
  return `<img src="${imageUrl(selected.image)}" alt="" width="28" height="28"><strong data-ingredient-selected>${escapeHtml(selected.nameZh)}</strong>`;
}

function ingredientPicker() {
  return `<div class="cooking-ingredient-picker" data-ingredient-picker>
    <button class="cooking-picker-trigger" type="button" data-ingredient-trigger aria-haspopup="listbox" aria-expanded="false" aria-controls="cooking-ingredient-options">
      <span class="cooking-picker-selected" data-ingredient-selected-visual>${selectedIngredientVisual()}</span>
      <span class="cooking-picker-caption">指定食材</span>
      ${icon("down", 15)}
    </button>
    <div class="cooking-ingredient-dropdown" data-ingredient-dropdown hidden>
      <div class="cooking-ingredient-dropdown-head">
        <label>${icon("search", 16)}<input type="search" data-ingredient-search-input placeholder="搜索 42 种食材" aria-label="搜索食材"></label>
        <button type="button" data-ingredient-close aria-label="关闭食材筛选">${icon("close", 16)}</button>
      </div>
      <div class="cooking-ingredient-options" id="cooking-ingredient-options" role="listbox" aria-label="按食材筛选料理">
        <button type="button" role="option" aria-selected="${filters.ingredient === "all"}" data-ingredient-option="all" data-ingredient-search="任意食材 全部 all">
          <span class="cooking-option-all">${icon("food", 23)}</span>
          <span><strong>任意食材</strong><small lang="en">all ingredients</small></span>
        </button>
        ${ingredients.map(ingredientOption).join("")}
      </div>
      <p class="cooking-ingredient-no-results" data-ingredient-no-results hidden>没有匹配的食材</p>
    </div>
  </div>`;
}

function controls() {
  return `<section class="cooking-controls" aria-label="料理筛选">
    <div class="cooking-search-row">
      <label class="cooking-search" aria-label="搜索料理">
        ${icon("search", 18)}
        <input id="cooking-query" type="search" value="${escapeHtml(filters.query)}" placeholder="料理名、英文名或食材">
      </label>
      ${ingredientPicker()}
      <label class="cooking-select">${icon("layers", 16)}<span>排序</span>
        <select id="cooking-sort" aria-label="料理排序">
          ${Object.entries(sortLabels)
            .map(
              ([value, label]) =>
                `<option value="${value}" ${filters.sort === value ? "selected" : ""}>${label}</option>`,
            )
            .join("")}
        </select>
      </label>
    </div>
    <div class="cooking-category-row" role="group" aria-label="料理类别">
      ${categoryButton("all", "全部料理", "food", recipes.length)}
      ${categoryButton("savory", "咸味料理", "food", cooking.counts.savory)}
      ${categoryButton("sweet", "甜味料理", "cake", cooking.counts.sweet)}
    </div>
  </section>`;
}

function ingredientChips(recipe) {
  return recipe.ingredients
    .map(
      (ingredient) =>
        `<span><i aria-hidden="true"></i>${escapeHtml(ingredient.nameZh)}<small>×${ingredient.quantity}</small></span>`,
    )
    .join("");
}

function recipeCard(recipe) {
  const category = categoryLabels[recipe.category];
  return `<article class="cooking-card category-${escapeHtml(recipe.category)}">
    <figure class="cooking-card-art">
      <img src="${imageUrl(recipe.image)}" alt="${escapeHtml(recipe.nameZh)}料理图" width="256" height="256" loading="lazy" decoding="async">
      <figcaption>${icon(recipe.category === "sweet" ? "cake" : "food", 14)}${category}</figcaption>
    </figure>
    <div class="cooking-card-copy">
      <header>
        <h3>${escapeHtml(recipe.nameZh)}</h3>
        <small lang="en">${escapeHtml(recipe.nameEn)}</small>
      </header>
      <div class="cooking-ingredients" aria-label="${escapeHtml(recipe.nameZh)}食材">${ingredientChips(recipe)}</div>
      <footer>
        <span>售价 <strong>${recipe.sell}</strong> 铃钱</span>
      </footer>
    </div>
  </article>`;
}

function resultsMarkup(rows) {
  if (!rows.length) {
    return `<div class="cooking-empty">
      <span>${icon("food", 36)}</span>
      <h3>没有符合条件的料理</h3>
      <p>换个关键词，或放宽料理类别与指定食材</p>
      <button type="button" data-reset-cooking>查看全部料理</button>
    </div>`;
  }
  return `<div class="cooking-grid">${rows.map(recipeCard).join("")}</div>`;
}

function updateResults() {
  const rows = matchingRecipes();
  const results = document.querySelector("#cooking-results");
  const count = document.querySelector("#cooking-result-count");
  if (!results || !count) return;
  results.innerHTML = resultsMarkup(rows);
  count.textContent = `找到 ${rows.length} 道料理`;
  for (const button of document.querySelectorAll("[data-cooking-category]")) {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.cookingCategory === filters.category),
    );
  }
}

function resetCooking() {
  Object.assign(filters, {
    query: "",
    category: "all",
    ingredient: "all",
    sort: "name",
  });
  const root = document.querySelector("#cooking");
  root.querySelector("#cooking-query").value = "";
  root.querySelector("#cooking-sort").value = "name";
  updateIngredientPicker(root);
  updateResults();
  root.querySelector("#cooking-query").focus({ preventScroll: true });
}

function setIngredientPickerOpen(root, open) {
  const trigger = root.querySelector("[data-ingredient-trigger]");
  const dropdown = root.querySelector("[data-ingredient-dropdown]");
  if (!trigger || !dropdown) return;
  trigger.setAttribute("aria-expanded", String(open));
  dropdown.hidden = !open;
  if (open) {
    const search = root.querySelector("[data-ingredient-search-input]");
    search.value = "";
    filterIngredientOptions(root, "");
    search.focus({ preventScroll: true });
  }
}

function updateIngredientPicker(root = document.querySelector("#cooking")) {
  if (!root) return;
  const selectedVisual = root.querySelector("[data-ingredient-selected-visual]");
  if (selectedVisual) selectedVisual.innerHTML = selectedIngredientVisual();
  for (const option of root.querySelectorAll("[data-ingredient-option]")) {
    option.setAttribute(
      "aria-selected",
      String(option.dataset.ingredientOption === filters.ingredient),
    );
  }
}

function filterIngredientOptions(root, query) {
  const normalizedQuery = query.trim().toLocaleLowerCase("zh-CN");
  let matches = 0;
  for (const option of root.querySelectorAll("[data-ingredient-option]")) {
    const matchesQuery =
      !normalizedQuery ||
      option.dataset.ingredientSearch
        .toLocaleLowerCase("zh-CN")
        .includes(normalizedQuery);
    option.hidden = !matchesQuery;
    if (matchesQuery) matches += 1;
  }
  const empty = root.querySelector("[data-ingredient-no-results]");
  if (empty) empty.hidden = matches > 0;
}

function ingredientAtlasGroups() {
  return ["plant", "seafood", "pantry"]
    .map((category) => {
      const rows = ingredients.filter(
        (ingredient) => ingredient.category === category,
      );
      return `<section class="cooking-ingredient-group" aria-labelledby="cooking-ingredient-${category}">
        <header>
          <h3 id="cooking-ingredient-${category}">${ingredientCategoryLabels[category]}</h3>
          <span>${rows.length} 种</span>
        </header>
        <div class="cooking-ingredient-grid">
          ${rows
            .map(
              (ingredient) => `<article>
                <img src="${imageUrl(ingredient.image)}" alt="${escapeHtml(ingredient.nameZh)}" width="128" height="128" loading="lazy" decoding="async">
                <h4>${escapeHtml(ingredient.nameZh)}</h4>
                <small lang="en">${escapeHtml(ingredient.nameEn)}</small>
                <span>${ingredient.recipeCount} 道料理使用</span>
              </article>`,
            )
            .join("")}
        </div>
      </section>`;
    })
    .join("");
}

function cookingTabs(activeView) {
  return `<nav class="cooking-tabs" aria-label="料理内容">
    <a href="#cooking" ${activeView === "cooking" ? 'aria-current="page"' : ""}>${icon("food", 16)}料理食谱<small>${cooking.counts.recipes}</small></a>
    <a href="#cooking/ingredients" ${activeView === "ingredients" ? 'aria-current="page"' : ""}>${icon("leaf", 16)}食材图鉴<small>${cooking.counts.ingredients}</small></a>
  </nav>`;
}

function ingredientAtlasSection() {
  return `<section class="cooking-ingredient-section" aria-labelledby="cooking-ingredient-title">
    <header>
      <div>
        <span>${icon("sprout", 16)}INGREDIENT ATLAS</span>
        <h1 id="cooking-ingredient-title">料理食材图鉴</h1>
        <p>收录配方实际使用的 ${cooking.counts.ingredients} 种食材，按植物原料、海鲜食材与基础加工分类。每项都使用本机保存的 WebP 素材</p>
      </div>
      <strong>${cooking.counts.ingredients}</strong>
    </header>
    <div class="cooking-ingredient-groups">${ingredientAtlasGroups()}</div>
  </section>`;
}

export function cookingPage() {
  return `<section id="cooking" data-cooking-page aria-labelledby="cooking-title">
    <header class="cooking-hero">
      <div class="cooking-hero-copy">
        <span class="cooking-kicker">ISLAND KITCHEN • 141 RECIPES</span>
        <h1 id="cooking-title">料理图鉴</h1>
        <p>按菜名或食材查找 2.0 版本加入的全部料理，先把需要的原料和小岛能稳定取得的作物凑齐</p>
        <div class="cooking-hero-stats">
          <span>${icon("food", 16)}${cooking.counts.recipes} 道料理</span>
          <span>${icon("food", 16)}${cooking.counts.savory} 道咸味</span>
          <span>${icon("cake", 16)}${cooking.counts.sweet} 道甜味</span>
          <span>${icon("leaf", 16)}${cooking.counts.ingredients} 种食材</span>
        </div>
      </div>
      <div class="cooking-hero-art" aria-hidden="true">
        <span class="cooking-hero-postmark">KITCHEN NOTES</span>
        ${heroDish("apple pie", "FRUIT", 1)}
        ${heroDish("mushroom potage", "SOUP", 2)}
        ${heroDish("tomato curry", "HEARTY", 3)}
        ${heroDish("fruit pizza", "SWEET", 4)}
        ${heroDish("pumpkin bagel sandwich", "SAVORY", 5)}
      </div>
    </header>
    ${cookingTabs("cooking")}
    ${controls()}
    <div class="cooking-result-head">
      <div>
        <span>${icon("book", 16)}RECIPE INDEX</span>
        <h2>全部料理</h2>
      </div>
      <p id="cooking-result-count" role="status" aria-live="polite"></p>
    </div>
    <div id="cooking-results"></div>
    <footer class="cooking-source">
      <p>料理数量、中文名、食材与售价根据游戏数据整理。图片已统一转换为本地 WebP</p>
      <a href="${escapeHtml(cooking.sources.recipes)}" target="_blank" rel="noreferrer">料理数据来源 ${icon("arrow", 13)}</a>
    </footer>
  </section>`;
}

export function cookingIngredientsPage() {
  return `<section id="cooking-ingredients" data-cooking-ingredients-page>
    ${cookingTabs("ingredients")}
    ${ingredientAtlasSection()}
    <footer class="cooking-source">
      <p>食材名称、分类与料理用量根据游戏数据整理。图片已统一转换为本地 WebP</p>
      <a href="#cooking">返回料理图鉴 ${icon("arrow", 13)}</a>
    </footer>
  </section>`;
}

export function mountCooking() {
  const root = document.querySelector("#cooking");
  if (!root) return;

  root.addEventListener("input", (event) => {
    if (event.target.matches("#cooking-query")) {
      filters.query = event.target.value;
      updateResults();
    } else if (event.target.matches("[data-ingredient-search-input]")) {
      filterIngredientOptions(root, event.target.value);
    }
  });
  root.addEventListener("change", (event) => {
    if (event.target.matches("#cooking-sort")) {
      filters.sort = event.target.value;
    } else {
      return;
    }
    updateResults();
  });
  root.addEventListener("click", (event) => {
    if (event.target.closest("[data-ingredient-trigger]")) {
      const trigger = event.target.closest("[data-ingredient-trigger]");
      setIngredientPickerOpen(root, trigger.getAttribute("aria-expanded") !== "true");
      return;
    }
    if (event.target.closest("[data-ingredient-close]")) {
      setIngredientPickerOpen(root, false);
      root.querySelector("[data-ingredient-trigger]").focus();
      return;
    }
    const ingredientOptionButton = event.target.closest("[data-ingredient-option]");
    if (ingredientOptionButton) {
      filters.ingredient = ingredientOptionButton.dataset.ingredientOption;
      updateIngredientPicker(root);
      setIngredientPickerOpen(root, false);
      updateResults();
      root.querySelector("[data-ingredient-trigger]").focus();
      return;
    }
    if (!event.target.closest("[data-ingredient-picker]")) {
      setIngredientPickerOpen(root, false);
    }
    const category = event.target.closest("[data-cooking-category]");
    if (category) {
      filters.category = category.dataset.cookingCategory;
      updateResults();
      return;
    }
    if (event.target.closest("[data-reset-cooking]")) resetCooking();
  });
  root.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const picker = root.querySelector("[data-ingredient-picker]");
    if (picker?.querySelector("[data-ingredient-trigger]").getAttribute("aria-expanded") !== "true") return;
    setIngredientPickerOpen(root, false);
    root.querySelector("[data-ingredient-trigger]").focus();
  });

  updateResults();
}

export function mountCookingIngredients() {}
