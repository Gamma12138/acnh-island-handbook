<script setup>
import { RouterLink } from "vue-router";
import cooking from "../data/cooking.json";
import { icon } from "../utils/icons.js";

defineProps({
  active: { type: String, required: true },
});
</script>

<template>
  <div class="cooking-tabs" role="tablist" aria-label="料理内容">
    <RouterLink
      to="/cooking"
      role="tab"
      :aria-selected="active === 'cooking'"
      :aria-current="active === 'cooking' ? 'page' : undefined"
    >
      <span v-html="icon('food', 17)" />
      <span>料理食谱</span>
      <small>{{ cooking.counts.recipes }}</small>
    </RouterLink>
    <RouterLink
      to="/cooking/ingredients"
      role="tab"
      :aria-selected="active === 'ingredients'"
      :aria-current="active === 'ingredients' ? 'page' : undefined"
    >
      <span v-html="icon('leaf', 17)" />
      <span>食材图鉴</span>
      <small>{{ cooking.counts.ingredients }}</small>
    </RouterLink>
  </div>
</template>
