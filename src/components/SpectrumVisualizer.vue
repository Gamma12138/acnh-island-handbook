<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from "vue";
import { loadSongSpectrum, sampleSpectrum } from "../utils/spectrum.js";

const props = defineProps({
  songId: { type: String, required: true },
  active: { type: Boolean, default: false },
});

const canvasRef = ref(null);
const status = ref("idle");
const baseUrl = import.meta.env.BASE_URL;

let abortController = null;
let rafId = null;
let currentSpectrum = null;
let startTime = 0;
const bandsBuffer = new Float32Array(32);

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
  );
}

function drawBars(values, count = 32) {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(120, Math.round(rect.width || 240));
  const height = Math.max(36, Math.round(rect.height || 52));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
    canvas.width = width * dpr;
    canvas.height = height * dpr;
  }
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  const gap = 2;
  const barW = Math.max(2, (width - gap * (count - 1)) / count);
  for (let i = 0; i < count; i++) {
    const energy = Math.min(1, Math.max(0.08, values[i] ?? 0.14));
    const barH = Math.max(4, energy * (height - 4));
    const x = i * (barW + gap);
    const y = height - barH;
    const alpha = 0.45 + energy * 0.55;
    ctx.fillStyle = `rgba(45, 106, 67, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, barW, barH, 2);
    } else {
      ctx.rect(x, y, barW, barH);
    }
    ctx.fill();
  }
  ctx.restore();
}

function drawPlaceholder() {
  const staticBars = new Float32Array(32);
  for (let i = 0; i < 32; i++) {
    staticBars[i] = 0.22 + 0.18 * Math.sin(i * 0.45) ** 2;
  }
  drawBars(staticBars, 32);
}

function stopLoop() {
  if (rafId != null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function tick(now) {
  if (!props.active || !currentSpectrum) {
    stopLoop();
    return;
  }
  if (document.visibilityState === "hidden") {
    rafId = requestAnimationFrame(tick);
    return;
  }
  const elapsed = (now - startTime) % currentSpectrum.durationMs;
  sampleSpectrum(currentSpectrum, elapsed, bandsBuffer);
  drawBars(bandsBuffer, currentSpectrum.bands);
  rafId = requestAnimationFrame(tick);
}

async function startSpectrum() {
  stopLoop();
  abortController?.abort();
  currentSpectrum = null;
  if (!props.active || !props.songId) return;

  status.value = "loading";
  drawPlaceholder();
  abortController = new AbortController();
  try {
    const spectrum = await loadSongSpectrum(
      props.songId,
      baseUrl,
      abortController.signal,
    );
    if (!props.active || !spectrum) {
      status.value = "fallback";
      drawPlaceholder();
      return;
    }
    currentSpectrum = spectrum;
    status.value = "ready";
    if (prefersReducedMotion()) {
      sampleSpectrum(spectrum, spectrum.durationMs * 0.25, bandsBuffer);
      drawBars(bandsBuffer, spectrum.bands);
      return;
    }
    startTime = performance.now();
    rafId = requestAnimationFrame(tick);
  } catch (err) {
    if (err?.name === "AbortError") return;
    status.value = "fallback";
    drawPlaceholder();
  }
}

watch(
  () => [props.songId, props.active],
  async () => {
    if (props.active) {
      await nextTick();
      startSpectrum();
    } else {
      stopLoop();
      abortController?.abort();
      currentSpectrum = null;
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  stopLoop();
  abortController?.abort();
  currentSpectrum = null;
});
</script>

<template>
  <div class="spectrum-box" :data-status="status" aria-hidden="true">
    <canvas ref="canvasRef" class="spectrum-canvas" />
  </div>
</template>
