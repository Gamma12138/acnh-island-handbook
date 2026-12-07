<script setup>
import { icon } from "../utils/icons.js";

defineProps({
  recipe: { type: Object, required: true },
  learned: { type: Boolean, default: false },
  missingLabel: { type: String, default: "" },
  batchMode: { type: Boolean, default: false },
  selected: { type: Boolean, default: false },
});

const emit = defineEmits(["toggle-learned", "select"]);

const baseUrl = import.meta.env.BASE_URL;
const imageUrl = (path) => baseUrl + path;
</script>

<template>
  <article
    class="cooking-card"
    :class="[
      `category-${recipe.category}`,
      { 'is-learned': learned, 'is-batch-selected': batchMode && selected },
    ]"
    @click="batchMode ? emit('select', recipe.id) : undefined"
  >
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
      <p v-if="missingLabel" class="cooking-missing-hint">缺少：{{ missingLabel }}</p>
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
        <label
          class="cooking-learned-toggle"
          :class="{ 'is-learned': learned }"
          :title="learned ? '取消已学会标记' : '标记为已学会'"
          @click.stop
        >
          <input
            type="checkbox"
            :data-learned-recipe="recipe.id"
            :aria-label="`${recipe.nameZh}已学会`"
            :checked="learned"
            @change="emit('toggle-learned', recipe.id, $event.target.checked)"
          />
          <span v-html="icon(learned ? 'checked' : 'book', 14)" />
          <span>{{ learned ? "已学会" : "未学会" }}</span>
        </label>
      </footer>
    </div>
  </article>
</template>
