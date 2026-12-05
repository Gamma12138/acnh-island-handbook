<script setup>
import { ref } from "vue";
import { icon } from "../utils/icons.js";
import {
  countOwned,
  loadSave,
  parseSave,
  saveArchive,
  songs,
} from "../domain/music.js";

const emit = defineEmits(["restore"]);
const dialog = ref(null);
const fileInput = ref(null);
const pending = ref(null);
const preview = ref("");
const error = ref("");
const actionsVisible = ref(false);

function resetImport() {
  pending.value = null;
  error.value = "";
  actionsVisible.value = false;
  if (fileInput.value) fileInput.value.value = "";
}

function close() {
  dialog.value?.close();
}

function exportBackup() {
  try {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(loadSave(), null, 2)], {
        type: "application/json",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "动森K.K.唱片存档.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    error.value = "";
    preview.value = "已导出当前浏览器中的全部唱片进度。";
  } catch {
    error.value = "error";
    preview.value = "本机唱片存档无法读取，暂时不能导出。";
  }
}

async function onFile(event) {
  pending.value = null;
  actionsVisible.value = false;
  preview.value = "";
  error.value = "";
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const data = parseSave(await file.text());
    pending.value = data;
    preview.value = `将替换为已拥有 ${countOwned(data)} / ${songs.length} 张唱片的存档。`;
    actionsVisible.value = true;
  } catch {
    error.value = "error";
    preview.value = "无法读取这份备份，请选择有效的 K.K. 唱片 JSON 存档。";
  }
}

function confirmRestore() {
  if (!pending.value) return;
  try {
    const restored = saveArchive(pending.value);
    resetImport();
    preview.value = "";
    close();
    emit("restore", restored);
  } catch {
    error.value = "error";
    preview.value = "浏览器未能写入这份备份，当前进度保持不变。";
  }
}

function onClose() {
  resetImport();
  preview.value = "";
  error.value = "";
}
</script>

<template>
  <dialog ref="dialog" id="music-backup" aria-labelledby="music-backup-title" @close="onClose">
    <div class="dialog-head">
      <div>
        <h2 id="music-backup-title">K.K. 唱片存档</h2>
        <p>独立保存 107 张唱片的拥有进度</p>
      </div>
      <button type="button" data-close-music-backup aria-label="关闭唱片存档窗口" @click="close">
        <span v-html="icon('close')" />
      </button>
    </div>
    <div class="backup-body">
      <p>唱片拥有状态自动保存在当前浏览器。导出文件可在其他设备恢复这份唱片收藏。</p>
      <button type="button" data-music-export @click="exportBackup">导出 JSON 备份</button>
      <label class="import-label">
        导入备份
        <input ref="fileInput" type="file" accept=".json,application/json" @change="onFile" />
      </label>
      <div id="music-import-preview" role="status" aria-live="polite" :class="{ 'is-error': error === 'error' }">{{ preview }}</div>
      <div v-if="actionsVisible" id="music-import-actions">
        <button type="button" data-music-confirm @click="confirmRestore">确认替换当前存档</button>
        <button type="button" data-music-cancel @click="resetImport">取消导入</button>
      </div>
    </div>
  </dialog>
</template>
