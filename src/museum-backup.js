import { icon } from "./icons.js";
import {
  archiveSummary,
  loadSave,
  parseSave,
  saveArchive,
} from "./museum-store.js";

export function museumBackupDialog() {
  return `<dialog id="museum-backup" aria-labelledby="backup-title">
    <div class="dialog-head"><div><h2 id="backup-title">博物馆存档</h2><p>生物、艺术品与化石共用同一份收集进度</p></div><button type="button" data-close-backup aria-label="关闭存档窗口">${icon("close")}</button></div>
    <div class="backup-body"><p>进度自动保存在当前浏览器。导出文件可备份全部博物馆进度，也能在其他设备上恢复。</p>
      <button type="button" data-export>导出 JSON 备份</button>
      <label class="import-label">导入备份<input type="file" accept=".json,application/json"></label>
      <div id="import-preview" role="status" aria-live="polite"></div>
      <div id="import-actions" hidden><button type="button" data-confirm>确认替换当前存档</button><button type="button" data-cancel>取消导入</button></div>
    </div>
  </dialog>`;
}

export function mountMuseumBackup({ onRestore = () => {} } = {}) {
  const modal = document.querySelector("#museum-backup");
  if (!modal) return;

  const fileInput = modal.querySelector('input[type="file"]');
  const preview = modal.querySelector("#import-preview");
  const actions = modal.querySelector("#import-actions");
  let pending = null;

  const resetImport = () => {
    pending = null;
    fileInput.value = "";
    preview.textContent = "";
    actions.hidden = true;
  };

  const showImportError = (message) => {
    preview.textContent = message;
    preview.classList.add("is-error");
  };

  modal.querySelector("[data-close-backup]").addEventListener("click", () => {
    modal.close();
  });

  modal.querySelector("[data-export]").addEventListener("click", () => {
    try {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(loadSave(), null, 2)], {
          type: "application/json",
        }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "动森博物馆存档.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      preview.classList.remove("is-error");
      preview.textContent = "已导出当前浏览器中的全部博物馆进度。";
    } catch {
      showImportError("本机存档无法读取，暂时不能导出。");
    }
  });

  modal.querySelector("[data-cancel]").addEventListener("click", resetImport);

  modal.querySelector("[data-confirm]").addEventListener("click", () => {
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
      preview.textContent =
        `将替换为${data.hemisphere === "north" ? "北半球" : "南半球"}存档：` +
        archiveSummary(data) +
        "。";
      actions.hidden = false;
    } catch {
      if (modal.open && fileInput.files[0] === file)
        showImportError("无法读取这份备份，请选择有效的博物馆 JSON 存档。");
    }
  });
}
