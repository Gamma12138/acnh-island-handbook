<script setup>
import cooking from "../data/cooking.json";
import { icon } from "../icons.js";

defineProps({
  active: { type: String, required: true },
});
</script>

<template>
  <div class="cooking-tabs" role="tablist" aria-label="料理内容">
    <a
      role="tab"
      href="#cooking"
      :aria-selected="active === 'cooking'"
      :aria-current="active === 'cooking' ? 'page' : undefined"
    >
      <span v-html="icon('food', 17)" />
      <span>料理食谱</span>
      <small>{{ cooking.counts.recipes }}</small>
    </a>
    <a
      role="tab"
      href="#cooking/ingredients"
      :aria-selected="active === 'ingredients'"
      :aria-current="active === 'ingredients' ? 'page' : undefined"
    >
      <span v-html="icon('leaf', 17)" />
      <span>食材图鉴</span>
      <small>{{ cooking.counts.ingredients }}</small>
    </a>
  </div>
</template>
