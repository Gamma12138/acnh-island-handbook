<script setup>
import { computed, onMounted, ref } from "vue";
import "../styles/cooking.css";
import cooking from "../data/cooking.json";
import { ingredientAtlasCategories } from "../data/cooking-groups.js";
import { icon } from "../utils/icons.js";
import { useCookingStore } from "../stores/cooking.js";
import {
  emptySave,
  loadSave,
  matchPantry,
  saveArchive,
  toggleLearned,
} from "../domain/cooking.js";
import CookingTabs from "../components/CookingTabs.vue";
import RecipeCard from "../components/RecipeCard.vue";

const baseUrl = import.meta.env.BASE_URL;
const imageUrl = (path) => baseUrl + path;
const store = useCookingStore();
const save = ref(emptySave());
const learnedSet = computed(() => new Set(save.value.learned));

const ingredientByName = new Map(
  cooking.ingredients.map((ingredient) => [ingredient.nameEn, ingredient]),
);

const groups = ingredientAtlasCategories.map((group) => ({
  id: group.id,
  label: group.label,
  rows: group.names
    .map((nameEn) => ingredientByName.get(nameEn))
    .filter(Boolean),
}));

const selectedSet = computed(() => new Set(store.pantry));
const matched = computed(() => matchPantry(selectedSet.value, cooking.recipes));

function onToggleLearned(recipeId, checked) {
  try {
    save.value = saveArchive(toggleLearned(loadSave(), recipeId, checked));
  } catch {
    // ignore storage errors
  }
}

function scrollToResults() {
  document.getElementById("pantry-results-anchor")?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

onMounted(() => {
  try {
    save.value = loadSave();
  } catch {
    save.value = emptySave();
  }
});
</script>

<template>
  <section id="view-cooking-pantry" aria-labelledby="cooking-pantry-title">
    <CookingTabs active="pantry" />

    <section class="cooking-pantry-picker">
      <header class="cooking-pantry-head">
        <div>
          <h1 id="cooking-pantry-title">冰箱反查</h1>
          <p>勾选手头现有食材，立刻找出马上能做或只差 1 种食材的料理</p>
        </div>
        <button
          v-if="store.pantry.length"
          type="button"
          class="cooking-pantry-clear"
          @click="store.clearPantry()"
        >
          清空已选（{{ store.pantry.length }}）
        </button>
      </header>

      <div v-if="store.pantry.length" class="pantry-quick-summary" role="status">
        <span>
          已选 {{ store.pantry.length }} 种 · 立刻可做 {{ matched.readyToCook.length }} 道 · 差 1 种 {{ matched.oneMissing.length }} 道
        </span>
        <button type="button" class="pantry-jump-btn" @click="scrollToResults">
          查看结果 ↓
        </button>
      </div>

      <div v-for="group in groups" :key="group.id" class="pantry-group">
        <h3>{{ group.label }}</h3>
        <div class="pantry-chips">
          <button
            v-for="ing in group.rows"
            :key="ing.nameEn"
            type="button"
            class="pantry-chip"
            :class="{ 'is-selected': selectedSet.has(ing.nameEn) }"
            :aria-pressed="selectedSet.has(ing.nameEn)"
            @click="store.togglePantry(ing.nameEn)"
          >
            <img :src="imageUrl(ing.image)" alt="" width="28" height="28" decoding="async" />
            <span>{{ ing.nameZh }}</span>
          </button>
        </div>
      </div>
    </section>

    <div v-if="!store.pantry.length" class="cooking-empty">
      <span v-html="icon('fridge', 36)" />
      <h3>先勾选冰箱里现有的食材</h3>
      <p>选中任意食材后，这里会实时列出立刻可做与只差 1 种食材的料理</p>
    </div>

    <template v-else>
      <div id="pantry-results-anchor" />
      <section class="pantry-results-section" aria-labelledby="pantry-ready-title">
        <div class="cooking-result-head">
          <h2 id="pantry-ready-title">立刻可做（{{ matched.readyToCook.length }} 道）</h2>
        </div>
        <div v-if="matched.readyToCook.length" class="cooking-grid">
          <RecipeCard
            v-for="item in matched.readyToCook"
            :key="item.recipe.id"
            :recipe="item.recipe"
            :learned="learnedSet.has(item.recipe.id)"
            @toggle-learned="onToggleLearned"
          />
        </div>
        <p v-else class="pantry-section-empty">当前食材组合暂未凑齐完整食谱，继续勾选试试</p>
      </section>

      <section class="pantry-results-section" aria-labelledby="pantry-one-missing-title">
        <div class="cooking-result-head">
          <h2 id="pantry-one-missing-title">只差 1 种食材（{{ matched.oneMissing.length }} 道）</h2>
        </div>
        <div v-if="matched.oneMissing.length" class="cooking-grid">
          <RecipeCard
            v-for="item in matched.oneMissing"
            :key="item.recipe.id"
            :recipe="item.recipe"
            :learned="learnedSet.has(item.recipe.id)"
            :missing-label="item.missingIngredientNames.join('、')"
            @toggle-learned="onToggleLearned"
          />
        </div>
        <p v-else class="pantry-section-empty">没有只差 1 种食材的料理</p>
      </section>
    </template>
  </section>
</template>
