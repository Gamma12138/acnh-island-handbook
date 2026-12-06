<script setup>
import { icon } from "../utils/icons.js";

const props = defineProps({
  row: { type: Object, required: true },
  met: { type: Boolean, default: false },
  photo: { type: Boolean, default: false },
  lazy: { type: Boolean, default: false },
  open: { type: Boolean, default: false },
});
const emit = defineEmits(["toggle", "progress"]);

const assets = import.meta.env.BASE_URL + "assets/";
</script>

<template>
  <article
    class="character-card villager-card"
    :class="{ 'is-met': met, 'has-photo': photo }"
    :data-character-id="row.id"
  >
    <div class="character-card-head">
      <div class="character-portrait">
        <img
          :src="assets + row.icon"
          :alt="`${row.name}头像`"
          width="320"
          height="320"
          decoding="async"
          :loading="lazy ? 'lazy' : undefined"
        />
        <span v-if="met" class="met-stamp">
          <span v-html="icon('checked', 13)" />相遇
        </span>
      </div>
      <div class="character-identity">
        <span class="character-kind">{{ row.species }} · {{ row.personality }}</span>
        <h3>{{ row.name }}</h3>
        <p lang="en">{{ row.nameEn }}</p>
        <span class="birthday-chip">
          <span v-html="icon('calendar', 13)" />{{ row.birthday }}
        </span>
      </div>
    </div>
    <dl class="character-facts">
      <div>
        <dt><span class="character-fact-icon" v-html="icon('user', 14)" /><span>性别</span></dt>
        <dd>{{ row.gender }}</dd>
      </div>
      <div>
        <dt><span class="character-fact-icon" v-html="icon('heart', 14)" /><span>爱好</span></dt>
        <dd>{{ row.hobby }}</dd>
      </div>
      <div>
        <dt><span class="character-fact-icon" v-html="icon('quote', 14)" /><span>口头禅</span></dt>
        <dd>
          <span v-if="row.catchphraseZh" class="character-catchphrase">
            <strong>“{{ row.catchphraseZh }}”</strong>
            <small lang="en">{{ row.catchphrase }}</small>
          </span>
          <span v-else lang="en">“{{ row.catchphrase }}”</span>
        </dd>
      </div>
    </dl>
    <div class="character-toolbar">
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
    <div class="character-detail" :id="`detail-${row.id}`" :hidden="!open">
      <div class="character-memorabilia">
        <figure>
          <img
            :src="assets + row.house"
            :alt="`${row.name}的房屋外观`"
            width="720"
            height="720"
            loading="lazy"
            decoding="async"
          />
          <figcaption><span v-html="icon('home', 14)" />房屋外观</figcaption>
        </figure>
        <figure class="photo-card" :class="{ 'has-caption': photo }">
          <img
            :src="assets + row.photo"
            :alt="`${row.name}的相片`"
            width="640"
            height="640"
            loading="lazy"
            decoding="async"
          />
          <figcaption v-if="photo">
            <span v-html="icon('camera', 14)" />照片已归档
          </figcaption>
        </figure>
      </div>
      <div class="character-detail-grid">
        <section>
          <span>喜欢的歌</span>
          <strong>{{ row.favoriteSong }} <small v-if="row.favoriteSong !== row.favoriteSongEn" lang="en">{{ row.favoriteSongEn }}</small></strong>
        </section>
        <section><span>风格</span><strong>{{ row.styles.join(" / ") }}</strong></section>
        <section><span>偏好颜色</span><strong>{{ row.colors.join(" / ") }}</strong></section>
        <section class="wide">
          <span>座右铭 · 原文</span>
          <blockquote lang="en">“{{ row.favoriteSaying }}”</blockquote>
        </section>
      </div>
    </div>
  </article>
</template>
