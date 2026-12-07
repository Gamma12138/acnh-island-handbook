<script setup>
import { computed, onMounted, ref } from "vue";
import { icon } from "../utils/icons.js";
import SelectMenu from "./SelectMenu.vue";
import {
  applyFullBackup,
  encodeFullBackup,
  fullBackupSummary,
  loadFullBackup,
  parseFullBackup,
} from "../domain/full-backup.js";
import {
  artworks,
  critters,
  fossils,
  loadSave as loadMuseumSave,
  saveArchive as saveMuseumArchive,
} from "../domain/museum.js";
import { songs } from "../domain/music.js";
import { MAX_RESIDENTS, villagers } from "../domain/villagers.js";
import { recipes } from "../domain/cooking.js";
import {
  clearPlayerBirthday,
  daysInMonth,
  loadPlayerBirthday,
  savePlayerBirthday,
} from "../domain/birthday.js";

const dialogRef = ref(null);
const fileInput = ref(null);
const bundle = ref(loadFullBackup());
const pasteText = ref("");
const pendingImport = ref(null);
const statusMessage = ref("");
const isError = ref(false);

const bdayMonth = ref("");
const bdayDay = ref("");

const monthOptions = [
  { value: "", label: "未设置" },
  ...Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `${i + 1} 月` })),
];
const dayOptions = computed(() => {
  const m = Number(bdayMonth.value);
  if (!m) return [{ value: "", label: "选择日期" }];
  return Array.from({ length: daysInMonth(m) }, (_, i) => ({
    value: String(i + 1),
    label: `${i + 1} 日`,
  }));
});

const flowerStepsDone = computed(() =>
  Object.values(bundle.value.flowers?.completedRouteSteps ?? {}).reduce(
    (sum, steps) => sum + steps.length,
    0,
  ),
);

function refreshState() {
  bundle.value = loadFullBackup();
  const savedBday = loadPlayerBirthday();
  bdayMonth.value = savedBday ? String(savedBday.month) : "";
  bdayDay.value = savedBday ? String(savedBday.day) : "";
  pendingImport.value = null;
  pasteText.value = "";
  statusMessage.value = "";
  isError.value = false;
}

function open() {
  refreshState();
  dialogRef.value?.showModal();
}

function close() {
  dialogRef.value?.close();
}

function notifyStorageSync() {
  window.dispatchEvent(new StorageEvent("storage", { key: null }));
}

function setHemisphere(hemi) {
  const current = loadMuseumSave();
  if (current.hemisphere === hemi) return;
  saveMuseumArchive({ ...current, hemisphere: hemi });
  bundle.value = loadFullBackup();
  notifyStorageSync();
  statusMessage.value = `已切换为${hemi === "south" ? "南半球" : "北半球"}`;
  isError.value = false;
}

function onBirthdayMonthChange(val) {
  bdayMonth.value = val;
  if (!val) {
    bdayDay.value = "";
    clearPlayerBirthday();
    bundle.value = loadFullBackup();
    notifyStorageSync();
    statusMessage.value = "已清除玩家生日";
    isError.value = false;
    return;
  }
  const maxDay = daysInMonth(Number(val));
  const nextDay = Math.min(Number(bdayDay.value || 1), maxDay);
  bdayDay.value = String(nextDay);
  savePlayerBirthday({ month: Number(val), day: nextDay });
  bundle.value = loadFullBackup();
  notifyStorageSync();
  statusMessage.value = `已保存玩家生日：${val} 月 ${nextDay} 日`;
  isError.value = false;
}

function onBirthdayDayChange(val) {
  bdayDay.value = val;
  if (!bdayMonth.value || !val) return;
  savePlayerBirthday({ month: Number(bdayMonth.value), day: Number(val) });
  bundle.value = loadFullBackup();
  notifyStorageSync();
  statusMessage.value = `已保存玩家生日：${bdayMonth.value} 月 ${val} 日`;
  isError.value = false;
}

function downloadJson() {
  const latest = loadFullBackup();
  const text = encodeFullBackup(latest);
  const blob = new Blob([text], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `acnh-island-full-backup-${date}.json`;
  link.click();
  URL.revokeObjectURL(url);
  statusMessage.value = "已导出全岛 JSON 备份文件（与 Android 端互通）";
  isError.value = false;
}

async function copyJson() {
  try {
    const text = encodeFullBackup(loadFullBackup());
    await navigator.clipboard.writeText(text);
    statusMessage.value = "已复制全岛 JSON 备份到剪贴板";
    isError.value = false;
  } catch {
    statusMessage.value = "未能写入剪贴板，请改用导出文件";
    isError.value = true;
  }
}

function previewText(raw) {
  try {
    const parsed = parseFullBackup(raw);
    pendingImport.value = parsed;
    statusMessage.value = `校验通过：${fullBackupSummary(parsed)}`;
    isError.value = false;
  } catch (err) {
    pendingImport.value = null;
    statusMessage.value = err?.message || "无法识别这份全岛备份";
    isError.value = true;
  }
}

function onFileSelected(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => previewText(String(reader.result ?? ""));
  reader.readAsText(file, "utf-8");
}

function previewPasted() {
  if (!pasteText.value.trim()) {
    statusMessage.value = "请先粘贴 JSON 备份文本";
    isError.value = true;
    return;
  }
  previewText(pasteText.value);
}

function confirmImport() {
  if (!pendingImport.value) return;
  applyFullBackup(pendingImport.value);
  refreshState();
  notifyStorageSync();
  statusMessage.value = "全岛存档已恢复并同步到全部页面";
  isError.value = false;
}

defineExpose({ open, close });

onMounted(refreshState);
</script>

<template>
  <dialog
    id="full-island-backup"
    ref="dialogRef"
    class="full-backup-dialog"
    aria-labelledby="full-backup-title"
    @cancel.prevent="close"
  >
    <div class="full-backup-sheet">
      <header class="dialog-head">
        <div>
          <h2 id="full-backup-title">全岛存档与偏好</h2>
          <p>与 Android 版「动森小手册」JSON 备份双向互通</p>
        </div>
        <button type="button" aria-label="关闭" @click="close">
          <span v-html="icon('close', 18)" />
        </button>
      </header>

      <section class="full-backup-section">
        <h3>小岛偏好</h3>
        <div class="full-pref-grid">
          <div class="full-pref-row">
            <span>所在半球</span>
            <div class="full-hemi-switch" role="group" aria-label="所在半球">
              <button
                type="button"
                :aria-pressed="bundle.museum.hemisphere === 'north'"
                @click="setHemisphere('north')"
              >
                北半球
              </button>
              <button
                type="button"
                :aria-pressed="bundle.museum.hemisphere === 'south'"
                @click="setHemisphere('south')"
              >
                南半球
              </button>
            </div>
          </div>
          <div class="full-pref-row">
            <span>玩家生日</span>
            <div class="full-bday-pickers">
              <SelectMenu
                :model-value="bdayMonth"
                :options="monthOptions"
                aria-label="玩家生日月份"
                class-name="full-bday-select"
                @update:model-value="onBirthdayMonthChange"
              />
              <SelectMenu
                v-if="bdayMonth"
                :model-value="bdayDay"
                :options="dayOptions"
                aria-label="玩家生日日期"
                class-name="full-bday-select"
                @update:model-value="onBirthdayDayChange"
              />
            </div>
          </div>
        </div>
      </section>

      <section class="full-backup-section">
        <h3>当前进度总览</h3>
        <dl class="full-stats-grid">
          <div>
            <dt>生物图鉴</dt>
            <dd>{{ bundle.museum.donated.critters.length }} / {{ critters.length }}</dd>
          </div>
          <div>
            <dt>艺术品</dt>
            <dd>{{ bundle.museum.donated.artworks.length }} / {{ artworks.length }}</dd>
          </div>
          <div>
            <dt>化石</dt>
            <dd>{{ bundle.museum.donated.fossils.length }} / {{ fossils.length }}</dd>
          </div>
          <div>
            <dt>K.K. 唱片</dt>
            <dd>{{ bundle.songs.owned.length }} / {{ songs.length }}</dd>
          </div>
          <div>
            <dt>现居岛民</dt>
            <dd>{{ bundle.islanders.residents?.length ?? 0 }} / {{ MAX_RESIDENTS }}</dd>
          </div>
          <div>
            <dt>岛民相遇</dt>
            <dd>{{ bundle.islanders.met.villagers.length }} / {{ villagers.length }}</dd>
          </div>
          <div>
            <dt>料理食谱</dt>
            <dd>{{ bundle.cooking?.learned?.length ?? 0 }} / {{ recipes.length }}</dd>
          </div>
          <div>
            <dt>花卉打卡</dt>
            <dd>{{ flowerStepsDone }} 步</dd>
          </div>
        </dl>
      </section>

      <section class="full-backup-section">
        <h3>全岛备份导出与恢复</h3>
        <div class="full-backup-actions">
          <button type="button" class="full-btn is-primary" @click="downloadJson">
            导出全岛 JSON
          </button>
          <button type="button" class="full-btn" @click="copyJson">
            <span v-html="icon('copy', 15)" />复制 JSON
          </button>
          <button type="button" class="full-btn" @click="fileInput?.click()">
            选择文件导入
          </button>
          <input
            ref="fileInput"
            type="file"
            accept=".json,application/json"
            hidden
            @change="onFileSelected"
          />
        </div>

        <div class="full-paste-box">
          <textarea
            v-model="pasteText"
            rows="3"
            placeholder="或者直接粘贴 Android / 网页版导出的全岛 JSON 备份文本"
            aria-label="粘贴全岛 JSON 备份"
          />
          <button type="button" class="full-btn" @click="previewPasted">
            校验粘贴内容
          </button>
        </div>

        <p
          v-if="statusMessage"
          class="full-backup-status"
          :class="{ 'is-error': isError }"
          role="status"
        >
          {{ statusMessage }}
        </p>

        <div v-if="pendingImport" class="full-import-confirm">
          <p>确认后将用该备份替换当前浏览器中的全部岛屿进度</p>
          <button type="button" class="full-btn is-primary" @click="confirmImport">
            确认恢复全岛备份
          </button>
        </div>
      </section>
    </div>
  </dialog>
</template>
