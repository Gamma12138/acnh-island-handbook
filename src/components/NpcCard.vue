<script setup>
import { computed } from "vue";
import { icon } from "../utils/icons.js";
import {
  accessFor,
  facilityKey,
  residencyFor,
  tipFor,
  unlockFor,
} from "../data/npc-details.js";
import { photoSourcesFor } from "../data/npc-photo-sources.js";

const props = defineProps({
  row: { type: Object, required: true },
  met: { type: Boolean, default: false },
  photo: { type: Boolean, default: false },
  lazy: { type: Boolean, default: false },
  open: { type: Boolean, default: false },
  focused: { type: Boolean, default: false },
});
const emit = defineEmits(["toggle", "progress"]);

const assets = import.meta.env.BASE_URL + "assets/";
const access = computed(() => accessFor(props.row));
const facility = computed(() => facilityKey(props.row));
const unlock = computed(() => unlockFor(props.row));
const tip = computed(() => tipFor(props.row));
const residency = computed(() => residencyFor(props.row));
const photoSources = computed(() => photoSourcesFor(props.row.id));
const canTrackPhoto = computed(() => photoSources.value.length > 0);
</script>

<template>
  <article
    class="character-card npc-card"
    :class="{ 'is-met': met, 'has-photo': photo, 'is-focused': focused }"
    :data-character-id="row.id"
    tabindex="-1"
  >
    <div class="character-card-head">
      <div class="character-portrait npc-portrait">
        <img
          :src="assets + row.icon"
          :alt="`${row.name}角色图`"
          width="360"
          height="360"
          decoding="async"
          :loading="lazy ? 'lazy' : undefined"
        />
        <span v-if="met" class="met-stamp">
          <span v-html="icon('checked', 13)" />相遇
        </span>
      </div>
      <div class="character-identity">
        <div class="character-meta-row">
          <span class="character-kind">{{ row.category }}</span>
          <span v-if="access.version" class="character-version">版本 {{ access.version }}</span>
        </div>
        <h3>{{ row.name }}</h3>
        <span class="birthday-chip">
          <span v-html="icon('calendar', 13)" />{{ row.birthday || "生日不明" }}
        </span>
      </div>
    </div>
    <dl class="character-facts npc-facts">
      <div>
        <dt><span class="character-fact-icon" v-html="icon('user', 14)" /><span>职责</span></dt>
        <dd>{{ row.role }}</dd>
      </div>
      <div>
        <dt><span class="character-fact-icon" v-html="icon('location', 14)" /><span>地点</span></dt>
        <dd>{{ row.location }}</dd>
      </div>
    </dl>
    <div class="character-toolbar" :class="{ 'no-photo': !canTrackPhoto }">
      <label
        class="character-progress"
        :class="{ 'is-complete': met }"
        :title="met ? `取消${row.name}的相遇记录` : `记录已经遇见${row.name}`"
      >
        <input
          type="checkbox"
          data-progress-track="met"
          :data-character-id="row.id"
          :aria-label="`${row.name}已相遇`"
          :checked="met"
          @change="emit('progress', 'met', $event.target.checked)"
        />
        <span class="progress-icon" v-html="icon(met ? 'checked' : 'users', 17)" />
        <span>相遇</span>
      </label>
      <label
        v-if="canTrackPhoto"
        class="character-progress"
        :class="{ 'is-complete': photo }"
        :title="photo ? `取消${row.name}的照片记录` : `记录已经获得${row.name}的照片`"
      >
        <input
          type="checkbox"
          data-progress-track="photos"
          :data-character-id="row.id"
          :aria-label="`${row.name}已获得照片`"
          :checked="photo"
          @change="emit('progress', 'photos', $event.target.checked)"
        />
        <span class="progress-icon" v-html="icon(photo ? 'checked' : 'camera', 17)" />
        <span>照片</span>
      </label>
      <button
        class="character-detail-toggle"
        type="button"
        :data-character-detail="row.id"
        :aria-controls="`detail-${row.id}`"
        :aria-expanded="open"
        @click="emit('toggle')"
      >
        <span>{{ open ? "收起" : "资料" }}</span>
        <span v-html="icon('down', 15)" />
      </button>
    </div>
    <p class="npc-photo-source" :class="{ 'is-empty': !canTrackPhoto }">
      <template v-if="canTrackPhoto">照片：{{ photoSources.join("、") }}</template>
      <template v-else>本作没有可获得的照片</template>
    </p>
    <div class="character-detail npc-detail" :id="`detail-${row.id}`" :hidden="!open">
      <figure class="npc-photo">
        <img
          :src="assets + row.photo"
          :alt="`${row.name}照片素材`"
          width="640"
          height="640"
          loading="lazy"
          decoding="async"
        />
        <figcaption>
          <span v-html="icon('camera', 14)" />{{ photo ? "照片已归档" : "官方照片素材" }}
        </figcaption>
      </figure>
      <section class="npc-role-note">
        <span>在这里做什么</span>
        <p>{{ row.description }}</p>
        <div v-if="facility" class="npc-facility-detail">
          <img
            :src="`${assets}facilities/${facility}.webp`"
            alt=""
            width="52"
            height="52"
            loading="lazy"
            decoding="async"
          />
          <span>{{ row.location }}</span>
        </div>
      </section>
      <section v-if="unlock" class="npc-unlock-note" :aria-labelledby="`unlock-${row.id}`">
        <span class="npc-unlock-icon" v-html="icon('unlock', 16)" />
        <div>
          <small :id="`unlock-${row.id}`">首次相遇条件</small>
          <p>{{ unlock }}</p>
        </div>
      </section>
      <section v-if="tip" class="npc-unlock-note" :aria-label="tip.title">
        <span class="npc-unlock-icon" v-html="icon('help', 16)" />
        <div>
          <small>{{ tip.title }}</small>
          <p>{{ tip.text }}</p>
        </div>
      </section>
      <section v-if="residency" class="npc-residency-note" :aria-labelledby="`residency-${row.id}`">
        <span class="npc-residency-icon" v-html="icon('home', 16)" />
        <div>
          <small>两地轮换</small>
          <h4 :id="`residency-${row.id}`">{{ residency.location }}</h4>
          <p v-if="residency.note">{{ residency.note }}</p>
        </div>
      </section>
    </div>
  </article>
</template>
