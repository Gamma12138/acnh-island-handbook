import "./fossils.css";
import { icon } from "./icons.js";
import { museumBackupDialog, mountMuseumBackup } from "./museum-backup.js";
import {
  countFossils,
  emptySave,
  fossils,
  legacyStorageKeys,
  loadSave,
  matchingFossils,
  saveArchive,
  storageKey,
} from "./museum-store.js";

const filters = {
  query: "",
  status: "all",
};
const statusOrder = ["all", "donated", "missing"];
const statusLabels = {
  all: "全部",
  donated: "已捐赠",
  missing: "未捐赠",
};
const assets = import.meta.env.BASE_URL + "assets/";
const $ = (selector) => document.querySelector(selector);
let save = emptySave();
let warning = "";

function reloadSave() {
  try {
    save = loadSave();
    warning = "";
  } catch {
    warning = "本机博物馆存档无法读取，可打开博物馆存档尝试恢复。";
  }
}

function setStatus(status) {
  filters.status = status;
  const button = $("#fossil-status");
  if (!button) return;
  button.dataset.status = status;
  button.textContent = statusLabels[status];
  button.setAttribute(
    "aria-label",
    `馆藏状态：${statusLabels[status]}，点击切换`,
  );
}

function picture(row, className, size, lazy = false) {
  return `<img class="${className}" src="${assets}${row.icon}" alt="" width="${size}" height="${size}" decoding="async" ${lazy ? 'loading="lazy"' : ""}>`;
}

function formatNumber(value) {
  return new Intl.NumberFormat("zh-CN").format(value);
}

function card(row, donated, lazy) {
  const number = String(row.num).padStart(3, "0");
  return `<article class="fossil-card">
    <div class="fossil-stage">
      <span class="fossil-number" aria-label="化石编号 ${row.num}">No. ${number}</span>
      ${picture(row, "fossil-image", 180, lazy)}
    </div>
    <div class="fossil-body">
      <h3>${row.name}</h3>
      <p lang="en">${row.nameEn}</p>
      <div class="fossil-card-footer">
        <label class="fossil-donation" title="${donated ? "取消捐赠记录" : "记录已捐赠"}">
          <input type="checkbox" data-fossil-donate="${row.id}" aria-label="${row.name}已捐赠" ${donated ? "checked" : ""}>
          <span>${icon(donated ? "checked" : "museum", 18)}${donated ? "已捐赠" : "捐赠"}</span>
        </label>
        <span class="fossil-sell" aria-label="${row.name}鉴定后售价 ${formatNumber(row.sell)} 铃钱" title="鉴定后可在商店出售">
          ${icon("bells", 16)}
          <strong>${formatNumber(row.sell)}</strong>
        </span>
      </div>
    </div>
  </article>`;
}

export function fossilPage() {
  reloadSave();
  return `<section id="fossils" aria-labelledby="fossil-title">
    <div class="fossil-hero">
      <div class="fossil-hero-copy">
        <span class="fossil-kicker">MUSEUM PALEONTOLOGY WING</span>
        <h1 id="fossil-title">化石收藏</h1>
        <p>鉴定岛上的化石，把远古生命的线索补进博物馆</p>
        <div class="fossil-progress"><span>化石馆藏</span><strong id="fossil-hero-progress">已捐赠 ${countFossils(save)} / ${fossils.length}</strong></div>
      </div>
      <div class="fossil-hero-art" aria-hidden="true">
        <span class="fossil-hero-tag">73 SPECIMENS</span>
        <figure class="fossil-hero-unassessed"><img src="${assets}fossils/unassessed-fossil.webp" alt="" width="384" height="384"></figure>
      </div>
    </div>
    <div class="fossil-controls">
      <label class="fossil-search" aria-label="搜索化石">
        ${icon("search", 17)}
        <input type="search" id="fossil-query" placeholder="中文名或英文名" aria-label="搜索化石">
      </label>
      <button class="fossil-status" id="fossil-status" type="button" data-status="${filters.status}" aria-label="馆藏状态：${statusLabels[filters.status]}，点击切换">${statusLabels[filters.status]}</button>
    </div>
    <p id="fossil-warning" role="status">${warning}</p>
    <div class="fossil-heading"><div><h2>全部化石</h2></div><span id="fossil-count"></span></div>
    <div id="fossil-grid"></div>
    ${museumBackupDialog()}
  </section>`;
}

function refresh() {
  if (!$("#fossils")) return;
  const rows = matchingFossils(filters, save);
  const donated = new Set(save.donated.fossils);
  $("#fossil-hero-progress").textContent =
    `已捐赠 ${countFossils(save)} / ${fossils.length}`;
  $("#fossil-count").textContent =
    `已捐赠 ${countFossils(save)} / ${fossils.length}`;
  $("#fossil-warning").textContent = warning;
  $("#fossil-grid").innerHTML = rows.length
    ? rows
        .map((row, index) => card(row, donated.has(row.id), index >= 8))
        .join("")
    : `<div class="fossil-empty"><span>${icon("fossil", 36)}</span><h3>没有符合条件的化石</h3><p>试试清除搜索词，或改看全部化石</p><button type="button" data-reset-fossils>查看全部化石</button></div>`;
}

export function mountFossils() {
  const root = $("#fossils");
  $("#fossil-query").value = filters.query;
  refresh();

  $("#fossil-query").addEventListener("input", (event) => {
    filters.query = event.target.value;
    refresh();
  });

  root.addEventListener("change", (event) => {
    const id = event.target.dataset.fossilDonate;
    if (!id) return;
    const checkboxes = [...root.querySelectorAll("[data-fossil-donate]")];
    const index = checkboxes.indexOf(event.target);
    try {
      const latest = loadSave();
      const ids = new Set(latest.donated.fossils);
      if (event.target.checked) ids.add(id);
      else ids.delete(id);
      save = saveArchive({
        ...latest,
        donated: { ...latest.donated, fossils: [...ids] },
      });
      warning = "";
    } catch {
      warning = "浏览器未能保存化石进度，请检查网站存储权限。";
    }
    refresh();
    const remaining = root.querySelectorAll("[data-fossil-donate]");
    (
      root.querySelector('[data-fossil-donate="' + id + '"]') ||
      remaining[Math.min(index, remaining.length - 1)] ||
      $("#fossil-status")
    ).focus({ preventScroll: true });
  });

  root.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.id === "fossil-status") {
      const index = statusOrder.indexOf(filters.status);
      setStatus(statusOrder[(index + 1) % statusOrder.length]);
      refresh();
      return;
    }
    if (button.hasAttribute("data-reset-fossils")) {
      filters.query = "";
      $("#fossil-query").value = "";
      setStatus("all");
      refresh();
      $("#fossil-query").focus();
    }
  });

  mountMuseumBackup({
    onRestore: (restored) => {
      save = restored;
      warning = "";
      refresh();
    },
  });
}

window.addEventListener("storage", (event) => {
  if (
    event.key === storageKey ||
    legacyStorageKeys.includes(event.key) ||
    event.key === null
  ) {
    reloadSave();
    refresh();
  }
});
