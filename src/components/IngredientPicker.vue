<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import cooking from "../data/cooking.json";
import { ingredientCategoryLabels } from "../data/cooking-groups.js";
import { icon } from "../utils/icons.js";

const props = defineProps({
  modelValue: { type: String, default: "all" },
});
const emit = defineEmits(["update:modelValue"]);

const baseUrl = import.meta.env.BASE_URL;
const ingredients = cooking.ingredients;
const ingredientByName = new Map(
  ingredients.map((ingredient) => [ingredient.nameEn, ingredient]),
);
const imageUrl = (path) => baseUrl + path;

const root = ref(null);
const trigger = ref(null);
const dropdown = ref(null);
const optionsEl = ref(null);
const searchInput = ref(null);
const open = ref(false);
const search = ref("");

const selected = computed(() => ingredientByName.get(props.modelValue));
const filtered = computed(() => {
  const query = search.value.trim().toLocaleLowerCase("zh-CN");
  if (!query) return ingredients;
  return ingredients.filter((ingredient) =>
    [
      ingredient.nameZh,
      ingredient.nameEn,
      ingredientCategoryLabels[ingredient.category],
    ]
      .join(" ")
      .toLocaleLowerCase("zh-CN")
      .includes(query),
  );
});

function fitDropdown() {
  if (!open.value || !trigger.value || !dropdown.value || !optionsEl.value) return;
  const triggerRect = trigger.value.getBoundingClientRect();
  const dropdownChrome =
    dropdown.value.offsetHeight - optionsEl.value.offsetHeight;
  const availableHeight = window.innerHeight - triggerRect.bottom - 22;
  const optionsHeight = Math.max(
    72,
    Math.min(360, window.innerHeight * 0.52, availableHeight - dropdownChrome),
  );
  dropdown.value.style.setProperty(
    "--cooking-options-max-height",
    `${Math.floor(optionsHeight)}px`,
  );
}

async function openPicker() {
  open.value = true;
  search.value = "";
  await nextTick();
  fitDropdown();
  searchInput.value?.focus({ preventScroll: true });
}

function closePicker({ restoreFocus = false } = {}) {
  open.value = false;
  if (restoreFocus) trigger.value?.focus({ preventScroll: true });
}

function toggle() {
  if (open.value) closePicker({ restoreFocus: true });
  else openPicker();
}

function choose(nameEn) {
  emit("update:modelValue", nameEn);
  closePicker({ restoreFocus: true });
}

function onDocumentPointerDown(event) {
  if (open.value && !root.value?.contains(event.target)) closePicker();
}

function onDocumentKeydown(event) {
  if (event.key === "Escape" && open.value) {
    event.preventDefault();
    closePicker({ restoreFocus: true });
  }
}

function onViewportChange() {
  if (open.value) fitDropdown();
  else closePicker();
}

watch(open, (isOpen) => {
  if (isOpen) {
    window.addEventListener("resize", fitDropdown);
    window.addEventListener("scroll", onViewportChange, true);
  } else {
    window.removeEventListener("resize", fitDropdown);
    window.removeEventListener("scroll", onViewportChange, true);
  }
});

onMounted(() => {
  document.addEventListener("pointerdown", onDocumentPointerDown, true);
  document.addEventListener("keydown", onDocumentKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", onDocumentPointerDown, true);
  document.removeEventListener("keydown", onDocumentKeydown);
  window.removeEventListener("resize", fitDropdown);
  window.removeEventListener("scroll", onViewportChange, true);
});
</script>

<template>
  <div ref="root" class="cooking-ingredient-picker">
    <button
      ref="trigger"
      class="cooking-picker-trigger"
      type="button"
      aria-haspopup="listbox"
      :aria-expanded="open"
      aria-controls="cooking-ingredient-options"
      @click.stop="toggle"
    >
      <span class="cooking-picker-selected">
        <template v-if="selected">
          <img
            :src="imageUrl(selected.image)"
            alt=""
            width="28"
            height="28"
            decoding="async"
          />
          <strong>{{ selected.nameZh }}</strong>
        </template>
        <template v-else>
          <span v-html="icon('leaf', 16)" />
          <strong>任意食材</strong>
        </template>
      </span>
      <span class="cooking-picker-caption">指定食材</span>
      <span v-html="icon('down', 15)" />
    </button>
    <div
      v-show="open"
      ref="dropdown"
      class="cooking-ingredient-dropdown"
    >
      <div class="cooking-ingredient-dropdown-head">
        <label>
          <span v-html="icon('search', 16)" />
          <input
            id="cooking-ingredient-search"
            ref="searchInput"
            v-model="search"
            name="cooking-ingredient-search"
            type="search"
            placeholder="搜索 42 种食材"
            aria-label="搜索食材"
          />
        </label>
        <button
          type="button"
          aria-label="关闭食材筛选"
          @click.stop="closePicker({ restoreFocus: true })"
        >
          <span v-html="icon('close', 16)" />
        </button>
      </div>
      <div
        ref="optionsEl"
        id="cooking-ingredient-options"
        class="cooking-ingredient-options"
        role="listbox"
        aria-label="按食材筛选料理"
      >
        <button
          type="button"
          role="option"
          :aria-selected="modelValue === 'all'"
          @click.stop="choose('all')"
        >
          <span class="cooking-option-all" v-html="icon('food', 23)" />
          <span>
            <strong>任意食材</strong>
            <small lang="en">all ingredients</small>
          </span>
        </button>
        <button
          v-for="ingredient in filtered"
          :key="ingredient.nameEn"
          type="button"
          role="option"
          :aria-selected="modelValue === ingredient.nameEn"
          @click.stop="choose(ingredient.nameEn)"
        >
          <img
            :src="imageUrl(ingredient.image)"
            alt=""
            width="64"
            height="64"
            loading="lazy"
            decoding="async"
          />
          <span>
            <strong>{{ ingredient.nameZh }}</strong>
            <small lang="en">{{ ingredient.nameEn }}</small>
          </span>
        </button>
      </div>
      <p v-if="filtered.length === 0" class="cooking-ingredient-no-results">
        没有匹配的食材
      </p>
    </div>
  </div>
</template>
