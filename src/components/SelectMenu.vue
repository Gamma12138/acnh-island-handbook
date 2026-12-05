<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { icon } from "../utils/icons.js";

let menuCounter = 0;

const props = defineProps({
  modelValue: { type: [String, Number], default: "" },
  options: { type: Array, required: true },
  ariaLabel: { type: String, required: true },
  caption: { type: String, default: "" },
  className: { type: String, default: "" },
  leadingIcon: { type: String, default: "" },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue"]);

const menuId = `vue-select-options-${++menuCounter}`;
const root = ref(null);
const trigger = ref(null);
const menu = ref(null);
const optionsEl = ref(null);
const open = ref(false);

const selectedLabel = computed(
  () =>
    flatOptions.value.find(
      (option) => String(option.value) === String(props.modelValue),
    )?.label ?? "请选择",
);

const flatOptions = computed(() => {
  const flat = [];
  for (const option of props.options) {
    if (Array.isArray(option.options)) flat.push(...option.options);
    else flat.push(option);
  }
  return flat;
});

function optionElements() {
  return [...(optionsEl.value?.querySelectorAll('[role="option"]') ?? [])];
}

function position() {
  if (!open.value || !trigger.value || !menu.value || !optionsEl.value) return;
  const triggerRect = trigger.value.getBoundingClientRect();
  const menuRect = menu.value.getBoundingClientRect();

  menu.value.style.left = "0px";
  menu.value.style.right = "auto";
  let left = 0;
  const rightOverflow = triggerRect.left + menuRect.width - (innerWidth - 12);
  if (rightOverflow > 0) left -= rightOverflow;
  if (triggerRect.left + left < 12) left = 12 - triggerRect.left;
  menu.value.style.left = `${Math.round(left)}px`;

  const below = innerHeight - triggerRect.bottom - 18;
  const above = triggerRect.top - 18;
  const openAbove = below < Math.min(menuRect.height, 220) && above > below;
  root.value.dataset.placement = openAbove ? "above" : "below";

  const available = openAbove ? above : below;
  const menuChrome = menu.value.offsetHeight - optionsEl.value.offsetHeight;
  const optionsHeight = Math.max(
    72,
    Math.min(320, innerHeight * 0.46, available - menuChrome),
  );
  optionsEl.value.style.setProperty(
    "--custom-select-options-height",
    `${Math.floor(optionsHeight)}px`,
  );
}

function focusOption(offset = 0) {
  const options = optionElements();
  if (!options.length) return;
  const selectedIndex = flatOptions.value.findIndex(
    (option) => String(option.value) === String(props.modelValue),
  );
  const index = Math.max(
    0,
    Math.min(options.length - 1, (selectedIndex < 0 ? 0 : selectedIndex) + offset),
  );
  options[index]?.focus({ preventScroll: true });
}

async function openMenu({ focus = false } = {}) {
  if (props.disabled || open.value) return;
  open.value = true;
  await nextTick();
  position();
  if (focus) focusOption();
}

function closeMenu({ restoreFocus = false } = {}) {
  if (!open.value) return;
  open.value = false;
  if (restoreFocus) trigger.value?.focus({ preventScroll: true });
}

function toggle() {
  if (open.value) closeMenu({ restoreFocus: true });
  else openMenu();
}

function choose(option) {
  emit("update:modelValue", option.value);
  closeMenu({ restoreFocus: true });
}

function moveFocus(direction) {
  const options = optionElements();
  if (!options.length) return;
  const current = options.indexOf(document.activeElement);
  const start = current < 0 ? (direction > 0 ? -1 : 0) : current;
  const next = (start + direction + options.length) % options.length;
  options[next]?.focus({ preventScroll: true });
}

function onTriggerKeydown(event) {
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    openMenu({ focus: true });
    if (event.key === "ArrowUp") nextTick(() => moveFocus(-1));
  }
}

function onOptionKeydown(event) {
  if (event.key === "Escape") {
    event.preventDefault();
    closeMenu({ restoreFocus: true });
    return;
  }
  if (event.key === "Tab") {
    closeMenu();
    return;
  }
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    moveFocus(event.key === "ArrowDown" ? 1 : -1);
    return;
  }
  if (event.key === "Home" || event.key === "End") {
    event.preventDefault();
    const options = optionElements();
    (event.key === "Home" ? options[0] : options.at(-1))?.focus({
      preventScroll: true,
    });
  }
}

function onDocumentPointerDown(event) {
  if (open.value && !root.value?.contains(event.target)) closeMenu();
}

function onViewportChange() {
  if (open.value) position();
  else closeMenu();
}

watch(open, (isOpen) => {
  if (isOpen) {
    window.addEventListener("resize", position);
    window.addEventListener("scroll", onViewportChange, true);
  } else {
    window.removeEventListener("resize", position);
    window.removeEventListener("scroll", onViewportChange, true);
  }
});

onMounted(() => {
  document.addEventListener("pointerdown", onDocumentPointerDown, true);
});

onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", onDocumentPointerDown, true);
  window.removeEventListener("resize", position);
  window.removeEventListener("scroll", onViewportChange, true);
});
</script>

<template>
  <div ref="root" class="custom-select" :class="className">
    <button
      ref="trigger"
      class="custom-select-trigger"
      type="button"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="menuId"
      :aria-label="ariaLabel"
      :disabled="disabled"
      @click.stop="toggle"
      @keydown="onTriggerKeydown"
    >
      <span v-if="leadingIcon" v-html="icon(leadingIcon, 16)" />
      <span v-if="caption" class="custom-select-caption">{{ caption }}</span>
      <span class="custom-select-value">{{ selectedLabel }}</span>
      <span class="custom-select-chevron" aria-hidden="true" v-html="icon('down', 14)" />
    </button>
    <div ref="menu" class="custom-select-menu" :hidden="!open">
      <div
        ref="optionsEl"
        :id="menuId"
        class="custom-select-options"
        role="listbox"
        :aria-label="ariaLabel"
      >
        <template v-for="(option, index) in options" :key="option.value ?? `group-${index}`">
          <div
            v-if="Array.isArray(option.options)"
            class="custom-select-group"
            role="group"
            :aria-labelledby="`${menuId}-group-${index}`"
          >
            <span class="custom-select-group-label" :id="`${menuId}-group-${index}`">{{ option.label }}</span>
            <button
              v-for="child in option.options"
              :key="child.value"
              class="custom-select-option"
              :class="child.className"
              type="button"
              role="option"
              :aria-selected="String(child.value) === String(modelValue)"
              @click.stop="choose(child)"
              @keydown="onOptionKeydown"
            >
              {{ child.label }}
            </button>
          </div>
          <button
            v-else
            :key="option.value"
            class="custom-select-option"
            :class="option.className"
            type="button"
            role="option"
            :aria-selected="String(option.value) === String(modelValue)"
            @click.stop="choose(option)"
            @keydown="onOptionKeydown"
          >
            {{ option.label }}
          </button>
        </template>
      </div>
    </div>
  </div>
</template>
