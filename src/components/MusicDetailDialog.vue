<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { useRouter } from "vue-router";
import "../styles/music-detail.css";
import { icon } from "../utils/icons.js";
import { SONG_MOOD_BY_ID } from "../domain/music.js";
import RecordDisc from "./RecordDisc.vue";
import SpectrumVisualizer from "./SpectrumVisualizer.vue";

const props = defineProps({
  song: { type: Object, default: null },
  owned: { type: Boolean, default: false },
  fans: { type: Array, default: () => [] },
});
const emit = defineEmits(["close", "toggle-owned"]);

const router = useRouter();
const dialogRef = ref(null);
const assets = import.meta.env.BASE_URL + "assets/";
const moodMeta = computed(() =>
  props.song?.mood ? SONG_MOOD_BY_ID[props.song.mood] ?? null : null,
);

function closeDialog() {
  if (dialogRef.value?.open) {
    dialogRef.value.close();
  }
  emit("close");
}

function goVillager(villagerId) {
  closeDialog();
  router.push({ path: "/islanders/villagers", query: { villager: villagerId } });
}

watch(
  () => props.song,
  async (nextSong) => {
    await nextTick();
    const el = dialogRef.value;
    if (!el) return;
    if (nextSong && !el.open) {
      el.showModal();
    } else if (!nextSong && el.open) {
      el.close();
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (dialogRef.value?.open) dialogRef.value.close();
});
</script>

<template>
  <dialog
    ref="dialogRef"
    class="music-detail-dialog"
    aria-modal="true"
    aria-labelledby="music-detail-title"
    @cancel.prevent="closeDialog"
  >
    <div v-if="song" class="music-detail-sheet">
      <header class="dialog-head music-detail-head">
        <div>
          <span v-if="moodMeta" class="music-detail-mood-pill">
            {{ moodMeta.detailTag }}
          </span>
        </div>
        <button
          type="button"
          class="music-detail-close"
          aria-label="关闭唱片详情"
          @click="closeDialog"
        >
          <span v-html="icon('close', 18)" />
        </button>
      </header>

      <div class="music-detail-body">
        <RecordDisc :song="song" :playing="Boolean(song)" />

        <div class="music-detail-title-row">
          <div class="spectrum-column">
            <SpectrumVisualizer :song-id="song.id" :active="Boolean(song)" />
            <small class="spectrum-caption">离线预计算频谱</small>
          </div>
          <div class="music-detail-names">
            <h2 id="music-detail-title">{{ song.name }}</h2>
            <p lang="en">{{ song.nameEn }}</p>
          </div>
        </div>

      <div class="music-detail-meta">
        <div>
          <span>播放时长</span>
          <strong><span v-html="icon('clock', 14)" />{{ song.duration }}</strong>
        </div>
        <div>
          <span>收集状态</span>
          <label class="music-detail-own-toggle" :class="{ 'is-owned': owned }">
            <input
              type="checkbox"
              :checked="owned"
              @change="emit('toggle-owned', song, $event.target.checked)"
            />
            <span v-html="icon(owned ? 'checked' : 'music', 15)" />
            <span>{{ owned ? "已拥有" : "未拥有" }}</span>
          </label>
        </div>
      </div>

      <p v-if="moodMeta" class="music-detail-hint">
        {{ moodMeta.promptHint }}
      </p>

      <section class="music-detail-fans" aria-labelledby="music-fans-title">
        <header>
          <h3 id="music-fans-title">最喜欢这首歌的岛民</h3>
          <span>{{ fans.length }} 位</span>
        </header>
        <div v-if="fans.length" class="music-fans-grid">
          <button
            v-for="villager in fans"
            :key="villager.id"
            type="button"
            class="music-fan-chip"
            @click="goVillager(villager.id)"
          >
            <img
              :src="assets + villager.icon"
              :alt="villager.name"
              width="36"
              height="36"
              loading="lazy"
              decoding="async"
            />
            <span>
              <strong>{{ villager.name }}</strong>
              <small>{{ villager.species }} · {{ villager.personality }}</small>
            </span>
          </button>
        </div>
        <p v-else class="music-fans-empty">暂无岛民把这首歌列为最喜欢</p>
      </section>
      </div>
    </div>
  </dialog>
</template>
