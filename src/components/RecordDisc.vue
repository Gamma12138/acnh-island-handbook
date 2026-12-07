<script setup>
defineProps({
  song: { type: Object, required: true },
  playing: { type: Boolean, default: true },
});

const assets = import.meta.env.BASE_URL + "assets/";
</script>

<template>
  <div class="record-disc-stage" :class="{ 'is-playing': playing }">
    <div class="record-disc">
      <div class="vinyl-grooves" aria-hidden="true" />
      <img
        class="record-label"
        :src="assets + song.icon"
        :alt="`${song.name}唱片封面`"
        width="256"
        height="256"
        decoding="async"
      />
      <span class="record-spindle" aria-hidden="true" />
      <div class="record-reflection" aria-hidden="true" />
    </div>
  </div>
</template>
