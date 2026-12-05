<script setup>
import { icon } from "../utils/icons.js";

defineProps({
  recipe: { type: Object, required: true },
});

const baseUrl = import.meta.env.BASE_URL;
const imageUrl = (path) => baseUrl + path;
</script>

<template>
  <article class="cooking-card" :class="`category-${recipe.category}`">
    <figure class="cooking-card-art">
      <img
        :src="imageUrl(recipe.image)"
        :alt="`${recipe.nameZh}料理图`"
        width="256"
        height="256"
        loading="lazy"
        decoding="async"
      />
    </figure>
    <div class="cooking-card-copy">
      <header>
        <h3>{{ recipe.nameZh }}</h3>
        <small lang="en">{{ recipe.nameEn }}</small>
      </header>
      <div class="cooking-ingredients" :aria-label="`${recipe.nameZh}食材`">
        <span v-for="ingredient in recipe.ingredients" :key="ingredient.nameEn">
          <i aria-hidden="true" />
          <b>{{ ingredient.nameZh }}</b>
          <small>×{{ ingredient.quantity }}</small>
        </span>
      </div>
      <footer class="cooking-card-foot">
        <span :aria-label="`售价 ${recipe.sell} 铃钱`">
          <span v-html="icon('bells', 14)" />
          <strong>{{ recipe.sell }}</strong>
        </span>
      </footer>
    </div>
  </article>
</template>
