<script setup>
import { computed, nextTick, ref } from "vue";
import "../cooking.css";
import cooking from "../data/cooking.json";
import {
  categoryLabels,
  sortLabels,
} from "../data/cooking-groups.js";
import { icon } from "../icons.js";
import { cookingState, resetCookingState } from "../composables/cooking-state.js";
import CookingTabs from "../components/CookingTabs.vue";
import IngredientPicker from "../components/IngredientPicker.vue";
import RecipeCard from "../components/RecipeCard.vue";
import SelectMenu from "../components/SelectMenu.vue";

const baseUrl = import.meta.env.BASE_URL;
const imageUrl = (path) => baseUrl + path;
const recipes = cooking.recipes;
const state = cookingState;
const queryInput = ref(null);

const categoryOrder = ["all", "savory", "sweet"];
const categoryCopy = {
  all: { label: "全部", icon: "food", count: recipes.length },
  savory: { label: "咸味", icon: "food", count: cooking.counts.savory },
  sweet: { label: "甜味", icon: "cake", count: cooking.counts.sweet },
};
const categoryIndex = computed(() =>
  Math.max(0, categoryOrder.indexOf(state.category)),
);
const sortOptions = Object.entries(sortLabels).map(([value, label]) => ({
  value,
  label,
}));
const heroes = [
  "apple pie",
  "mushroom potage",
  "tomato curry",
  "fruit pizza",
  "pumpkin bagel sandwich",
].map((nameEn, index) => ({
  index: index + 1,
  recipe: recipes.find((recipe) => recipe.nameEn === nameEn),
})).filter((hero) => hero.recipe);

const rows = computed(() => {
  const query = state.query.trim().toLocaleLowerCase("zh-CN");
  const matched = recipes.filter((recipe) => {
    if (state.category !== "all" && recipe.category !== state.category) {
      return false;
    }
    if (
      state.ingredient !== "all" &&
      !recipe.ingredients.some(
        (ingredient) => ingredient.nameEn === state.ingredient,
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

  return matched.sort((a, b) => {
    if (state.sort === "ingredients") {
      return (
        a.ingredients.length - b.ingredients.length ||
        a.nameZh.localeCompare(b.nameZh, "zh-CN")
      );
    }
    if (state.sort === "nameEn") {
      return a.nameEn.localeCompare(b.nameEn, "en");
    }
    return a.nameZh.localeCompare(b.nameZh, "zh-CN");
  });
});

const resultTitle = computed(() =>
  state.category === "sweet"
    ? "甜味料理"
    : state.category === "savory"
      ? "咸味料理"
      : "全部料理",
);

async function reset() {
  resetCookingState();
  await nextTick();
  queryInput.value?.focus({ preventScroll: true });
}
</script>

<template>
  <section id="cooking" aria-labelledby="cooking-title">
    <header class="cooking-hero">
      <div class="cooking-hero-copy">
        <h1 id="cooking-title">料理图鉴</h1>
        <p>循着岛上的四季食材，把 2.0 版本的每一道料理端上餐桌</p>
      </div>
      <div class="cooking-hero-art" aria-hidden="true">
        <figure
          v-for="hero in heroes"
          :key="hero.recipe.nameEn"
          class="cooking-hero-dish"
          :class="`p${hero.index}`"
        >
          <img
            :src="imageUrl(hero.recipe.image)"
            alt=""
            width="256"
            height="256"
            decoding="async"
          />
          <figcaption>
            <strong>{{ hero.recipe.nameZh }}</strong>
          </figcaption>
        </figure>
      </div>
    </header>

    <div class="cooking-content-bar">
      <CookingTabs active="cooking" />
      <div
        class="cooking-category-tabs"
        role="group"
        aria-label="料理类别"
        :style="{ '--category-index': categoryIndex }"
      >
        <span class="cooking-category-indicator" aria-hidden="true" />
        <button
          v-for="category in categoryOrder"
          :key="category"
          type="button"
          :data-cooking-category="category"
          :aria-pressed="state.category === category"
          @click="state.category = category"
        >
          <span v-html="icon(categoryCopy[category].icon, 16)" />
          <span>{{ categoryCopy[category].label }}</span>
          <small>{{ categoryCopy[category].count }}</small>
        </button>
      </div>
    </div>

    <section class="cooking-controls" aria-label="料理筛选">
      <div class="cooking-search-row">
        <label class="cooking-search" aria-label="搜索料理">
          <span v-html="icon('search', 18)" />
          <input
            id="cooking-query"
            ref="queryInput"
            v-model="state.query"
            type="search"
            placeholder="料理名、英文名或食材"
          />
        </label>
        <IngredientPicker v-model="state.ingredient" />
        <SelectMenu
          v-model="state.sort"
          :options="sortOptions"
          aria-label="料理排序"
          class-name="cooking-select"
          caption="排序"
          leading-icon="layers"
        />
      </div>
    </section>

    <div class="cooking-result-head">
      <h2 id="cooking-result-title">{{ resultTitle }}</h2>
    </div>
    <p id="cooking-result-count" class="cooking-result-status" role="status" aria-live="polite">
      {{ rows.length }} 道料理
    </p>
    <div id="cooking-results">
      <div v-if="rows.length" class="cooking-grid">
        <RecipeCard v-for="recipe in rows" :key="recipe.id" :recipe="recipe" />
      </div>
      <div v-else class="cooking-empty">
        <span v-html="icon('food', 36)" />
        <h3>没有符合条件的料理</h3>
        <p>换个关键词，或放宽料理类别与指定食材</p>
        <button type="button" @click="reset">查看全部料理</button>
      </div>
    </div>

    <footer class="cooking-source">
      <a :href="cooking.sources.recipes" target="_blank" rel="noreferrer">
        数据来源 <span v-html="icon('arrow', 13)" />
      </a>
    </footer>
  </section>
</template>
