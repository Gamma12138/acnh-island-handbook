<script setup>
import CharacterTabs from "./CharacterTabs.vue";

defineProps({
  mode: { type: String, required: true },
  kicker: { type: String, required: true },
  title: { type: String, required: true },
  copy: { type: String, required: true },
  postmark: { type: String, default: "WELCOME" },
  cards: { type: Array, default: () => [] },
});

const assets = import.meta.env.BASE_URL + "assets/";
</script>

<template>
  <div class="character-hero">
    <div class="character-hero-copy">
      <span class="character-kicker">{{ kicker }}</span>
      <h1 id="islanders-title">{{ title }}</h1>
      <p>{{ copy }}</p>
      <div class="character-hero-progress">
        <slot name="progress" />
      </div>
    </div>
    <div class="character-hero-art" aria-hidden="true">
      <span class="hero-postmark">{{ postmark }}</span>
      <figure
        v-for="(row, index) in cards.filter(Boolean)"
        :key="row.id"
        class="hero-portrait"
        :class="`p${index + 1}`"
      >
        <img :src="assets + row.icon" alt="" width="320" height="320" />
        <figcaption>{{ row.name }}</figcaption>
      </figure>
    </div>
    <CharacterTabs :mode="mode" />
  </div>
</template>
