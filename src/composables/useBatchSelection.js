import { computed, ref } from "vue";

export function useBatchSelection() {
  const active = ref(false);
  const selectedIds = ref(new Set());

  const count = computed(() => selectedIds.value.size);

  function enter() {
    active.value = true;
  }

  function exit() {
    active.value = false;
    selectedIds.value = new Set();
  }

  function toggleMode() {
    if (active.value) exit();
    else enter();
  }

  function toggleItem(id) {
    const next = new Set(selectedIds.value);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    selectedIds.value = next;
  }

  function selectAll(ids) {
    selectedIds.value = new Set(ids);
  }

  function clear() {
    selectedIds.value = new Set();
  }

  function isSelected(id) {
    return selectedIds.value.has(id);
  }

  return {
    active,
    selectedIds,
    count,
    enter,
    exit,
    toggleMode,
    toggleItem,
    selectAll,
    clear,
    isSelected,
  };
}
