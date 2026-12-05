import "./cooking.css";
import cooking from "./data/cooking.json";
import { customSelect, setCustomSelectValue } from "./custom-select.js";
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
const ingredientAtlasCategories = [
  {
    id: "plant",
    label: ingredientCategoryLabels.plant,
    names: [
      "apple",
      "cherry",
      "coconut",
      "orange",
      "peach",
      "pear",
      "green pumpkin",
      "orange pumpkin",
      "white pumpkin",
      "yellow pumpkin",
      "flat mushroom",
      "rare mushroom",
      "round mushroom",
      "skinny mushroom",
      "carrot",
      "potato",
      "sugarcane",
      "tomato",
      "wheat",
      "10 turnips",
      "bamboo shoot",
      "clump of weeds",
      "seaweed",
    ],
  },
  {
    id: "seafood",
    label: ingredientCategoryLabels.seafood,
    names: [
      "salmon",
      "anchovy",
      "barred knifejaw",
      "blue marlin",
      "dab",
      "horse mackerel",
      "olive flounder",
      "red snapper",
      "sea bass",
      "scallop",
      "squid",
      "sweet shrimp",
      "tiger prawn",
      "manila clam",
    ],
  },
  {
    id: "pantry",
    label: ingredientCategoryLabels.pantry,
    names: [
      "brown sugar",
      "sugar",
      "flour",
      "whole-wheat flour",
      "tomato puree",
    ],
  },
];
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
const categoryOrder = ["all", "savory", "sweet"];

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

function heroDish(nameEn, index) {
  const recipe = recipes.find((row) => row.nameEn === nameEn);
  if (!recipe) return "";
  return `<figure class="cooking-hero-dish p${index}">
    <img src="${imageUrl(recipe.image)}" alt="" width="256" height="256" decoding="async">
    <figcaption><strong>${escapeHtml(recipe.nameZh)}</strong></figcaption>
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
  const sortSelect = customSelect({
    id: "cooking-sort",
    value: filters.sort,
    options: Object.entries(sortLabels).map(([value, label]) => ({
      value,
      label,
    })),
    ariaLabel: "料理排序",
    className: "cooking-select",
    caption: "排序",
    leadingHtml: icon("layers", 16),
  });
  return `<section class="cooking-controls" aria-label="料理筛选">
    <div class="cooking-search-row">
      <label class="cooking-search" aria-label="搜索料理">
        ${icon("search", 18)}
        <input id="cooking-query" type="search" value="${escapeHtml(filters.query)}" placeholder="料理名、英文名或食材">
      </label>
      ${ingredientPicker()}
      ${sortSelect}
    </div>
  </section>`;
}

function categoryTabs() {
  const activeIndex = Math.max(0, categoryOrder.indexOf(filters.category));
  return `<div class="cooking-category-tabs" role="group" aria-label="料理类别" style="--category-index:${activeIndex}">
    <span class="cooking-category-indicator" aria-hidden="true"></span>
    ${categoryButton("all", "全部", "food", recipes.length)}
    ${categoryButton("savory", "咸味", "food", cooking.counts.savory)}
    ${categoryButton("sweet", "甜味", "cake", cooking.counts.sweet)}
  </div>`;
}

function ingredientChips(recipe) {
  return recipe.ingredients
    .map(
      (ingredient) =>
        `<span><i aria-hidden="true"></i><b>${escapeHtml(ingredient.nameZh)}</b><small>×${ingredient.quantity}</small></span>`,
    )
    .join("");
}

function recipeCard(recipe) {
  return `<article class="cooking-card category-${escapeHtml(recipe.category)}">
    <figure class="cooking-card-art">
      <img src="${imageUrl(recipe.image)}" alt="${escapeHtml(recipe.nameZh)}料理图" width="256" height="256" loading="lazy" decoding="async">
    </figure>
    <div class="cooking-card-copy">
      <header>
        <h3>${escapeHtml(recipe.nameZh)}</h3>
        <small lang="en">${escapeHtml(recipe.nameEn)}</small>
      </header>
      <div class="cooking-ingredients" aria-label="${escapeHtml(recipe.nameZh)}食材">${ingredientChips(recipe)}</div>
      <footer class="cooking-card-foot">
        <span aria-label="售价 ${recipe.sell} 铃钱">${icon("bells", 14)}<strong>${recipe.sell}</strong></span>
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
  const title = document.querySelector("#cooking-result-title");
  const categoryTabsElement = document.querySelector(".cooking-category-tabs");
  if (!results || !count) return;
  results.innerHTML = resultsMarkup(rows);
  count.textContent = `${rows.length} 道料理`;
  if (title) {
    title.textContent =
      filters.category === "sweet"
        ? "甜味料理"
        : filters.category === "savory"
          ? "咸味料理"
          : "全部料理";
  }
  if (categoryTabsElement) {
    const activeIndex = Math.max(0, categoryOrder.indexOf(filters.category));
    categoryTabsElement.style.setProperty("--category-index", String(activeIndex));
  }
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
  setCustomSelectValue(root.querySelector("#cooking-sort"), "name");
  updateIngredientPicker(root);
  updateResults();
  root.querySelector("#cooking-query").focus({ preventScroll: true });
}

function fitIngredientDropdown(root) {
  const trigger = root.querySelector("[data-ingredient-trigger]");
  const dropdown = root.querySelector("[data-ingredient-dropdown]");
  const options = root.querySelector(".cooking-ingredient-options");
  if (!trigger || !dropdown || !options || dropdown.hidden) return;

  const triggerRect = trigger.getBoundingClientRect();
  const dropdownChrome = dropdown.offsetHeight - options.offsetHeight;
  const availableHeight = window.innerHeight - triggerRect.bottom - 22;
  const optionsHeight = Math.max(
    72,
    Math.min(
      360,
      window.innerHeight * 0.52,
      availableHeight - dropdownChrome,
    ),
  );
  dropdown.style.setProperty(
    "--cooking-options-max-height",
    `${Math.floor(optionsHeight)}px`,
  );
}

function setIngredientPickerOpen(root, open) {
  const trigger = root.querySelector("[data-ingredient-trigger]");
  const dropdown = root.querySelector("[data-ingredient-dropdown]");
  if (!trigger || !dropdown) return;
  trigger.setAttribute("aria-expanded", String(open));
  dropdown.hidden = !open;
  if (open) {
    fitIngredientDropdown(root);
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
  return ingredientAtlasCategories
    .map((group) => {
      const rows = group.names
        .map((nameEn) => ingredientByName.get(nameEn))
        .filter(Boolean);
      return `<section class="cooking-ingredient-group" aria-labelledby="cooking-ingredient-${group.id}">
        <header>
          <h3 id="cooking-ingredient-${group.id}">${group.label}</h3>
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
  const tabs = [
    ["cooking", "料理食谱", "food", cooking.counts.recipes],
    ["ingredients", "食材图鉴", "leaf", cooking.counts.ingredients],
  ];
  const activeIndex = tabs.findIndex(([view]) => view === activeView);
  return `<div class="cooking-tabs" role="tablist" aria-label="料理内容" style="--tab-index:${activeIndex}">
    <span class="tab-indicator" aria-hidden="true"></span>
    ${tabs
      .map(([view, label, iconName, count]) => {
        const active = view === activeView;
        return `<a role="tab" aria-selected="${active}" ${active ? 'aria-current="page"' : ""} href="${view === "cooking" ? "#cooking" : "#cooking/ingredients"}">${icon(iconName, 17)}<span>${label}</span><small>${count}</small></a>`;
      })
      .join("")}
  </div>`;
}

function ingredientAtlasSection() {
  return `<section class="cooking-ingredient-section" aria-labelledby="cooking-ingredient-title">
    <header>
      <div>
        <h1 id="cooking-ingredient-title">食材图鉴</h1>
        <p>${cooking.counts.ingredients} 种配方食材，按用途分组查找</p>
      </div>
    </header>
    <div class="cooking-ingredient-groups">${ingredientAtlasGroups()}</div>
  </section>`;
}

export function cookingPage() {
  return `<section id="cooking" data-cooking-page aria-labelledby="cooking-title">
    <header class="cooking-hero">
      <div class="cooking-hero-copy">
        <h1 id="cooking-title">料理图鉴</h1>
        <p>收录 2.0 版本新增的 ${cooking.counts.recipes} 道料理，按名称、食材与甜咸类别快速定位配方</p>
      </div>
      <div class="cooking-hero-art" aria-hidden="true">
        ${heroDish("apple pie", 1)}
        ${heroDish("mushroom potage", 2)}
        ${heroDish("tomato curry", 3)}
        ${heroDish("fruit pizza", 4)}
        ${heroDish("pumpkin bagel sandwich", 5)}
      </div>
    </header>
    <div class="cooking-content-bar">
      ${cookingTabs("cooking")}
      ${categoryTabs()}
    </div>
    ${controls()}
    <div class="cooking-result-head">
      <h2 id="cooking-result-title">全部料理</h2>
    </div>
    <p id="cooking-result-count" class="cooking-result-status" role="status" aria-live="polite"></p>
    <div id="cooking-results"></div>
    <footer class="cooking-source">
      <a href="${escapeHtml(cooking.sources.recipes)}" target="_blank" rel="noreferrer">数据来源 ${icon("arrow", 13)}</a>
    </footer>
  </section>`;
}

export function cookingIngredientsPage() {
  return `<section id="cooking-ingredients" data-cooking-ingredients-page>
    ${cookingTabs("ingredients")}
    ${ingredientAtlasSection()}
    <footer class="cooking-source">
      <a href="${escapeHtml(cooking.sources.recipes)}" target="_blank" rel="noreferrer">数据来源 ${icon("arrow", 13)}</a>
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
