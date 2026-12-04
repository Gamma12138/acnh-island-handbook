import { icon } from "./icons.js";
import {
  countOwned,
  loadSave,
  parseSave,
  saveArchive,
  songs,
} from "./music-store.js";

export function musicBackupDialog() {
  return `<dialog id="music-backup" aria-labelledby="music-backup-title">
    <div class="dialog-head"><div><h2 id="music-backup-title">K.K. 唱片存档</h2><p>独立保存 107 张唱片的拥有进度</p></div><button type="button" data-close-music-backup aria-label="关闭唱片存档窗口">${icon("close")}</button></div>
    <div class="backup-body"><p>唱片拥有状态自动保存在当前浏览器。导出文件可在其他设备恢复这份唱片收藏。</p>
      <button type="button" data-music-export>导出 JSON 备份</button>
      <label class="import-label">导入备份<input type="file" accept=".json,application/json"></label>
      <div id="music-import-preview" role="status" aria-live="polite"></div>
      <div id="music-import-actions" hidden><button type="button" data-music-confirm>确认替换当前存档</button><button type="button" data-music-cancel>取消导入</button></div>
    </div>
  </dialog>`;
}

export function mountMusicBackup({ onRestore = () => {} } = {}) {
  const modal = document.querySelector("#music-backup");
  if (!modal) return;

  const fileInput = modal.querySelector('input[type="file"]');
  const preview = modal.querySelector("#music-import-preview");
  const actions = modal.querySelector("#music-import-actions");
  let pending = null;

  const resetImport = () => {
    pending = null;
    fileInput.value = "";
    preview.textContent = "";
    preview.classList.remove("is-error");
    actions.hidden = true;
  };

  const showError = (message) => {
    preview.textContent = message;
    preview.classList.add("is-error");
  };

  modal
    .querySelector("[data-close-music-backup]")
    .addEventListener("click", () => modal.close());

  modal.querySelector("[data-music-export]").addEventListener("click", () => {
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
      preview.classList.remove("is-error");
      preview.textContent = "已导出当前浏览器中的全部唱片进度。";
    } catch {
      showError("本机唱片存档无法读取，暂时不能导出。");
    }
  });

  modal
    .querySelector("[data-music-cancel]")
    .addEventListener("click", resetImport);

  modal.querySelector("[data-music-confirm]").addEventListener("click", () => {
    if (!pending) return;
    try {
      const restored = saveArchive(pending);
      resetImport();
      modal.close();
      onRestore(restored);
    } catch {
      showError("浏览器未能写入这份备份，当前进度保持不变。");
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
      preview.textContent = `将替换为已拥有 ${countOwned(data)} / ${songs.length} 张唱片的存档。`;
      actions.hidden = false;
    } catch {
      if (modal.open && fileInput.files[0] === file)
        showError("无法读取这份备份，请选择有效的 K.K. 唱片 JSON 存档。");
    }
  });
}
