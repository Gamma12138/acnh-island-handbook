<script setup>
import { icon } from "../utils/icons.js";

defineProps({
  active: { type: Boolean, default: false },
  count: { type: Number, default: 0 },
  totalVisible: { type: Number, default: 0 },
  primaryLabel: { type: String, default: "标记已完成" },
  secondaryLabel: { type: String, default: "取消标记" },
});

const emit = defineEmits(["select-all", "clear", "apply-true", "apply-false", "exit"]);
</script>

<template>
  <aside
    v-if="active"
    class="batch-action-bar"
    role="region"
    aria-label="批量操作栏"
  >
    <div class="batch-action-info">
      <span v-html="icon('checklist', 18)" />
      <strong>已选 {{ count }} 项</strong>
      <button type="button" class="batch-link-btn" @click="emit('select-all')">
        全选当前 ({{ totalVisible }})
      </button>
      <button v-if="count > 0" type="button" class="batch-link-btn" @click="emit('clear')">
        清空
      </button>
    </div>
    <div class="batch-action-buttons">
      <button
        type="button"
        class="batch-btn is-primary"
        :disabled="count === 0"
        @click="emit('apply-true')"
      >
        {{ primaryLabel }}
      </button>
      <button
        type="button"
        class="batch-btn"
        :disabled="count === 0"
        @click="emit('apply-false')"
      >
        {{ secondaryLabel }}
      </button>
      <button type="button" class="batch-btn is-ghost" @click="emit('exit')">
        完成
      </button>
    </div>
  </aside>
</template>
