<script setup>
import { computed } from "vue";
import { icon } from "../utils/icons.js";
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
const canTrack = computed(() => props.row.archiveStatus === "amiibo-cameo");
const photoSources = computed(() => photoSourcesFor(props.row.id));
const hasPhoto = computed(() => photoSources.value.length > 0);
const currentStatusText = computed(() =>
  (props.row.currentStatus ?? "").replace(/amiibo/gi, "联动卡片"),
);
const statusCopy = computed(() =>
  props.row.archiveStatus === "amiibo-cameo" ? "可短暂重逢" : "本作完全缺席",
);
</script>

<template>
  <article
    class="character-card npc-card archive-card"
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
          <span
            class="character-kind archive-status"
            :class="canTrack ? 'is-cameo' : 'is-absent'"
          >{{ statusCopy }}</span>
        </div>
        <h3>{{ row.name }}</h3>
        <span class="birthday-chip">
          <span v-html="icon('calendar', 13)" />{{ row.birthday ?? "生日不明" }}
        </span>
        <span class="archive-species">{{ row.species }}</span>
      </div>
    </div>
    <dl class="character-facts npc-facts">
      <div>
        <dt><span class="character-fact-icon" v-html="icon('user', 14)" /><span>职责</span></dt>
        <dd>{{ row.role }}</dd>
      </div>
      <div>
        <dt><span class="character-fact-icon" v-html="icon('book', 14)" /><span>本作现状</span></dt>
        <dd>{{ currentStatusText }}</dd>
      </div>
    </dl>
    <div class="archive-tags" aria-label="登场主机与代表作品">
      <span
        v-for="item in row.functionalHistory"
        :key="`${item.platform}-${item.game}`"
        class="archive-tag"
      >
        <strong>{{ item.platform }}</strong><span aria-hidden="true">·</span>{{ item.game }}
      </span>
    </div>
    <div class="character-toolbar" :class="{ 'no-photo': !hasPhoto }">
      <template v-if="canTrack">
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
          v-if="hasPhoto"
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
      </template>
      <span v-else class="archive-unavailable">
        <span v-html="icon('help', 15)" />本作无法相遇
      </span>
      <button
        class="character-detail-toggle"
        type="button"
        :data-character-detail="row.id"
        :aria-controls="`detail-${row.id}`"
        :aria-expanded="open"
        @click="emit('toggle')"
      >
        <span>{{ open ? "收起" : "旧档" }}</span>
        <span v-html="icon('down', 15)" />
      </button>
    </div>
    <div class="character-detail npc-detail archive-detail" :id="`detail-${row.id}`" :hidden="!open">
      <figure class="npc-photo">
        <img
          :src="assets + row.photo"
          :alt="`${row.name}档案图`"
          width="640"
          height="640"
          loading="lazy"
          decoding="async"
        />
        <figcaption>
          <span v-html="icon('book', 14)" />{{ canTrack && photo ? "照片已归档" : "旧日档案" }}
        </figcaption>
      </figure>
      <section class="archive-detail-copy">
        <div class="archive-current-status">
          <small>本作现状</small>
          <p>{{ currentStatusText }}</p>
        </div>
        <div v-if="hasPhoto" class="npc-photo-source">
          <small>照片来源</small>
          <p>{{ photoSources.join("、") }}</p>
        </div>
        <ol class="archive-history" :aria-label="`${row.name}实际功能年表`">
          <li v-for="item in row.functionalHistory" :key="`${item.platform}-${item.game}-${item.role}`">
            <span class="archive-history-platform">{{ item.platform }}</span>
            <div>
              <strong>{{ item.game }}</strong>
              <p>{{ item.role }}</p>
            </div>
          </li>
        </ol>
        <a class="archive-source" :href="row.sourceUrls.profile" target="_blank" rel="noreferrer">
          <span v-html="icon('arrow', 14)" />查看角色资料与出处
        </a>
      </section>
    </div>
  </article>
</template>
