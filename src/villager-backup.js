import { icon } from "./icons.js";
import {
  archiveSummary,
  loadSave,
  parseSave,
  saveArchive,
} from "./villager-store.js";

export function villagerBackupDialog() {
  return `<dialog id="villager-backup" aria-labelledby="villager-backup-title">
    <div class="dialog-head"><div><h2 id="villager-backup-title">岛民存档</h2><p>岛民、固定 NPC 与隐藏 Amiibo 档案共用这份记录</p></div><button type="button" data-close-villager-backup aria-label="关闭岛民存档窗口">${icon("close")}</button></div>
    <div class="backup-body"><p>相遇与照片状态自动保存在当前浏览器。导出文件可在其他设备恢复完整进度。</p>
      <button type="button" data-villager-export>导出 JSON 备份</button>
      <label class="import-label">导入备份<input type="file" accept=".json,application/json"></label>
      <div id="villager-import-preview" role="status" aria-live="polite"></div>
      <div id="villager-import-actions" hidden><button type="button" data-villager-confirm>确认替换当前存档</button><button type="button" data-villager-cancel>取消导入</button></div>
    </div>
  </dialog>`;
}

export function mountVillagerBackup({ onRestore = () => {} } = {}) {
  const modal = document.querySelector("#villager-backup");
  if (!modal) return;

  const fileInput = modal.querySelector('input[type="file"]');
  const preview = modal.querySelector("#villager-import-preview");
  const actions = modal.querySelector("#villager-import-actions");
  let pending = null;

  const resetImport = () => {
    pending = null;
    fileInput.value = "";
    preview.textContent = "";
    preview.classList.remove("is-error");
    actions.hidden = true;
  };

  const showImportError = (message) => {
    preview.textContent = message;
    preview.classList.add("is-error");
  };

  modal
    .querySelector("[data-close-villager-backup]")
    .addEventListener("click", () => modal.close());

  modal.querySelector("[data-villager-export]").addEventListener("click", () => {
    try {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(loadSave(), null, 2)], {
          type: "application/json",
        }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "动森岛民存档.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      preview.classList.remove("is-error");
      preview.textContent = "已导出当前浏览器中的全部岛民与 NPC 进度。";
    } catch {
      showImportError("本机存档无法读取，暂时不能导出。");
    }
  });

  modal
    .querySelector("[data-villager-cancel]")
    .addEventListener("click", resetImport);

  modal.querySelector("[data-villager-confirm]").addEventListener("click", () => {
    if (!pending) return;
    try {
      const restored = saveArchive(pending);
      resetImport();
      modal.close();
      onRestore(restored);
    } catch {
      showImportError("浏览器未能写入这份备份，当前进度保持不变。");
    }
  });

  modal.addEventListener("close", resetImport);

  fileInput.addEventListener("change", async () => {
    pending = null;
    actions.hidden = true;
    preview.textContent = "";
    preview.classList.remove("is-error");
    const file = fileInput.files[0];
    if (!file) return;
    try {
      const data = parseSave(await file.text());
      if (!modal.open || fileInput.files[0] !== file) return;
      pending = data;
      preview.textContent = `将替换为这份存档：${archiveSummary(data)}。`;
      actions.hidden = false;
    } catch {
      if (modal.open && fileInput.files[0] === file) {
        showImportError("无法读取这份备份，请选择有效的岛民 JSON 存档。");
      }
    }
  });
}

