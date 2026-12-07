<script setup>
import { useRouter } from "vue-router";
import "../styles/cooking.css";
import cooking from "../data/cooking.json";
import {
  ingredientAtlasCategories,
} from "../data/cooking-groups.js";
import { icon } from "../utils/icons.js";
import { useCookingStore } from "../stores/cooking.js";
import CookingTabs from "../components/CookingTabs.vue";

const router = useRouter();
const store = useCookingStore();
const baseUrl = import.meta.env.BASE_URL;
const imageUrl = (path) => baseUrl + path;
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

function inspectIngredient(nameEn) {
  store.inspectIngredient(nameEn);
  router.push("/cooking");
}
</script>

<template>
  <section id="view-cooking-ingredients">
    <CookingTabs active="ingredients" />
    <section class="cooking-ingredient-section" aria-labelledby="cooking-ingredient-title">
      <header>
        <div>
          <h1 id="cooking-ingredient-title">食材图鉴</h1>
          <p>{{ cooking.counts.ingredients }} 种配方食材，按用途分组查找</p>
        </div>
      </header>
      <div class="cooking-ingredient-groups">
        <section
          v-for="group in groups"
          :key="group.id"
          class="cooking-ingredient-group"
          :aria-labelledby="`cooking-ingredient-${group.id}`"
        >
          <header>
            <h3 :id="`cooking-ingredient-${group.id}`">{{ group.label }}</h3>
            <span>{{ group.rows.length }} 种</span>
          </header>
          <div class="cooking-ingredient-grid">
            <article
              v-for="ingredient in group.rows"
              :key="ingredient.nameEn"
              class="is-clickable"
              role="button"
              tabindex="0"
              :aria-label="`查看使用${ingredient.nameZh}的料理`"
              @click="inspectIngredient(ingredient.nameEn)"
              @keydown.enter.prevent="inspectIngredient(ingredient.nameEn)"
            >
              <img
                :src="imageUrl(ingredient.image)"
                :alt="ingredient.nameZh"
                width="128"
                height="128"
                loading="lazy"
                decoding="async"
              />
              <h4>{{ ingredient.nameZh }}</h4>
              <small lang="en">{{ ingredient.nameEn }}</small>
              <span>{{ ingredient.recipeCount }} 道料理使用</span>
            </article>
          </div>
        </section>
      </div>
    </section>
    <footer class="cooking-source">
      <a :href="cooking.sources.recipes" target="_blank" rel="noreferrer">
        数据来源 <span v-html="icon('arrow', 13)" />
      </a>
    </footer>
  </section>
</template>
