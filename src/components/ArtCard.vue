<script setup>
import { icon } from "../utils/icons.js";
import { artworkKinds } from "../domain/museum.js";

const props = defineProps({
  row: { type: Object, required: true },
  donated: { type: Boolean, default: false },
  lazy: { type: Boolean, default: false },
  open: { type: Boolean, default: false },
  originalShown: { type: Boolean, default: false },
});
const emit = defineEmits(["donate", "toggle", "toggle-original"]);
const assets = import.meta.env.BASE_URL + "assets/";
</script>

<template>
  <article class="artifact" :class="`artifact-${row.kind}`">
    <div class="artifact-frame">
      <span class="artifact-type">
        <span v-html="icon(row.kind === 'painting' ? 'art' : 'statue', 15)" />{{ artworkKinds[row.kind] }}
      </span>
      <img class="artifact-image" :src="assets + row.icon" alt="" width="128" height="128" decoding="async" :loading="lazy ? 'lazy' : undefined" />
      <span class="artifact-auth" :class="row.fakeIcon ? 'may-be-fake' : 'always-real'">
        {{ row.fakeIcon ? "可能为赝品" : "无赝品版本" }}
      </span>
    </div>
    <div class="artifact-body">
      <h3>{{ row.name }}</h3>
      <p
        class="artifact-original"
        :class="{ 'is-showing-original': originalShown }"
        role="button"
        tabindex="0"
        :aria-label="'在中文原名和外文原名之间切换'"
        :aria-pressed="originalShown"
        @click="emit('toggle-original')"
        @keydown.enter.prevent="emit('toggle-original')"
        @keydown.space.prevent="emit('toggle-original')"
      >
        <span>{{ originalShown ? row.originalTitle : row.originalTitleZh }}</span>
      </p>
      <div class="artifact-toolbar">
        <label :title="donated ? '取消捐赠记录' : '记录已捐赠'">
          <input
            type="checkbox"
            :data-art-donate="row.id"
            :aria-label="`${row.name}已捐赠`"
            :checked="donated"
            @change="emit('donate', $event.target.checked)"
          />
          <span class="artifact-donation" v-html="icon(donated ? 'checked' : 'museum', 18)" />{{ donated ? "已捐" : "捐赠" }}
        </label>
        <button
          type="button"
          :data-art-detail="row.id"
          :aria-controls="`art-detail-${row.id}`"
          :aria-expanded="open"
          :aria-label="`${row.name}真伪鉴别`"
          @click="emit('toggle')"
        >
          鉴别 <span v-html="icon('down', 16)" />
        </button>
      </div>
    </div>
    <div class="artifact-detail" :id="`art-detail-${row.id}`" :hidden="!open">
      <div class="origin-card">
        <span>游戏内对应</span>
        <strong>{{ row.originalTitleZh }}</strong>
        <p>{{ row.artist }}</p>
      </div>
      <div v-if="!row.fakeDetailIcon" class="art-authentic-only">
        <span v-html="icon('checked', 18)" />
        <div>
          <strong>无赝品版本</strong>
          <p>这件作品在游戏中没有对应的赝品变体，展品外观不会因真伪而变化。</p>
        </div>
      </div>
      <template v-else>
        <div class="art-compare">
          <figure>
            <div class="compare-mat">
              <img class="compare-image" :src="assets + row.detailIcon" alt="" width="320" height="320" />
            </div>
            <figcaption><span>正品</span>核对这里</figcaption>
          </figure>
          <figure>
            <div class="compare-mat">
              <img class="compare-image" :src="assets + row.fakeDetailIcon" alt="" width="320" height="320" />
            </div>
            <figcaption>
              <span>赝品{{ row.forgeryVariants > 1 ? " · 版本之一" : "" }}</span>{{ row.forgeryClue }}
            </figcaption>
          </figure>
        </div>
        <p v-if="row.forgeryVariants > 1" class="art-variant-note">
          这件作品有 {{ row.forgeryVariants }} 种赝品变化。游戏图标可能共用一张，鉴别时请同时核对上方列出的差异。
        </p>
      </template>
    </div>
  </article>
</template>
