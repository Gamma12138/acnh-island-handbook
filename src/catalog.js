import "./catalog.css";
import {
  catalog,
  kinds,
  storageKey,
  emptySave,
  parseSave,
  matching,
  periods,
  monthLabel,
} from "./catalog-data.js";
import { icon } from "./icons.js";

const filters = {
  kind: "fish",
  month: new Date().getMonth() + 1,
  hour: null,
  query: "",
  missing: false,
};
let save = emptySave();
let warning = "";
let pending = null;
const openEntries = new Set();
const $ = (selector) => document.querySelector(selector);
const images = import.meta.env.BASE_URL + "assets/critters/";
const portraits = { fish: "fish-2257", bug: "bug-627", sea: "sea-7252" };
const picture = (id, size, lazy = false) =>
  `<img alt="" width="${size}" height="${size}" ${lazy ? 'loading="lazy"' : ""} src="${images}${id}.webp">`;

function readSave() {
  const raw = localStorage.getItem(storageKey);
  return raw === null ? emptySave() : parseSave(raw);
}
function reloadSave() {
  try {
    save = readSave();
    warning = "";
  } catch {
    warning = "本机存档无法读取。可从备份恢复。";
  }
}
function writeSave(next) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
    save = next;
    warning = "";
    return true;
  } catch {
    warning = "浏览器未能保存更改，请检查网站存储权限。";
    return false;
  }
}
const total = (kind) => catalog.filter((row) => row.kind === kind).length;
const count = (kind, data) =>
  data.donated.filter((id) => id.startsWith(kind + "-")).length;
const option = (v, label, chosen) =>
  `<option value="${v}" ${chosen ? "selected" : ""}>${label}</option>`;
const hemiName = (hemisphere) => (hemisphere === "north" ? "北半球" : "南半球");
function categories() {
  return Object.entries(kinds)
    .map(
      ([key, label]) =>
        `<button type="button" data-kind="${key}" aria-pressed="${key === filters.kind}">${picture(portraits[key], 32)}${label}</button>`,
    )
    .join("");
}
function dialog() {
  return `<dialog id="museum-backup" aria-labelledby="backup-title"><div class="dialog-head"><h2 id="backup-title">捐赠存档</h2><button data-close-backup aria-label="关闭存档窗口">${icon("close")}</button></div>
    <div class="backup-body"><p>进度自动保存在当前浏览器。导出文件可备份进度，也能在其他设备上恢复。</p>
    <button data-export>导出 JSON 备份</button><label class="import-label">导入备份<input type="file" accept=".json,application/json" id="import-file"></label>
    <div id="import-preview" aria-live="polite"></div><div id="import-actions" hidden><button data-confirm>确认替换当前存档</button><button data-cancel>取消导入</button></div></div></dialog>`;
}
export function museumPage() {
  reloadSave();
  return `<section id="museum"><div class="museum-title"><div><h1>生物图鉴</h1><p>按小岛的季节寻找生物，记下博物馆还缺的展品。</p></div>
    <div class="specimens" aria-hidden="true">${Object.values(portraits)
      .map((id) => picture(id, 78))
      .join("")}</div></div>
    <div class="museum-controls"><div class="museum-switches"><div class="catalog-kinds" role="group" aria-label="生物类别">${categories()}</div>
    <div class="hemispheres" role="group" aria-label="岛屿半球">${["north", "south"].map((h) => `<button data-hemi="${h}" aria-pressed="${save.hemisphere === h}">${hemiName(h)}</button>`).join("")}</div></div>
    <div class="catalog-filters"><label>名称<input type="search" id="critter-query" placeholder="搜索中文名"></label>
    <label>月份<select id="critter-month">${option(0, "全年", !filters.month)}${Array.from({ length: 12 }, (_, i) => option(i + 1, i + 1 + "月" + (i + 1 === new Date().getMonth() + 1 ? "（本月）" : ""), filters.month === i + 1)).join("")}</select></label>
    <label>时段<select id="critter-hour">${option("", "不限时段", filters.hour === null)}${Array.from({ length: 24 }, (_, i) => option(i, String(i).padStart(2, "0") + ":00", filters.hour === i)).join("")}</select></label>
    <label class="missing"><input type="checkbox" id="critter-missing" ${filters.missing ? "checked" : ""}>只看未捐赠</label></div></div>
    <p id="save-warning" role="status"></p><div class="catalog-heading"><div><h2 id="catalog-name"></h2><span id="catalog-count" role="status"></span></div><span id="museum-progress"></span></div>
    <div id="catalog-list"></div>${dialog()}</section>`;
}
// Relative sizes in the field guide, not in-game measurements.
const shadowSizes = {"特小":0.34,"小":0.47,"中":0.60,"大":0.74,"特大":0.87,"巨大":1,"细长":0.94,"特大（有背鳍）":0.87};
function shadowDiagram(row) {
  const scale = shadowSizes[row.shadow];
  const sea = row.kind === "sea";
  const body = sea
    ? '<circle r="20"/><g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="18" cy="-15" r="3"/><circle cx="23" cy="-21" r="2"/></g>'
    : row.shadow === "细长"
      ? '<path d="M-35 6Q-28-8-7-4T35-3Q23 6 4 3T-35 6Z"/>'
      : '<path d="M-32 0C-30-12-8-15 10-8L21-2 33-8 29 0 33 8 21 2 10 8C-8 15-30 12-32 0Z"/>';
  const fin = row.shadow.includes("背鳍") ? '<path d="m-6-8 10-12 2 15Z"/>' : "";
  return `<svg class="shadow-diagram" aria-hidden="true" viewBox="0 0 84 46"><g fill="currentColor" transform="translate(42 23) scale(${scale})">${body}${fin}</g></svg>`;
}
function card(row, donated, lazy) {
  const year = row[save.hemisphere],
    grouped = periods(year);
  const schedule = filters.month
    ? year[filters.month - 1]
    : [...grouped.keys()].join(" / ");
  const condition = [row.place, row.weather].filter(Boolean).join(" · ");
  const features = [
    row.shadow && `<div class="shadow-feature">${shadowDiagram(row)}<span>${row.kind === "fish" ? "鱼影" : "潜水影"}示意 <b>${row.shadow}</b></span></div>`,
    row.speed && `<div>${icon("speed",17)}<span>移动速度 <b>${row.speed}</b></span></div>`,
    row.unlock && `<div>${icon("unlock",17)}<span>解锁条件 <b>累计捕获${kinds[row.kind]} ${row.unlock} 次</b></span></div>`,
  ].filter(Boolean);
  const number = String(row.num).padStart(3, "0");
  return `<article class="critter critter-${row.kind}">
    <div class="critter-info">
      <div class="specimen-plate"><div class="specimen-caption"><small aria-label="图鉴编号 ${row.num}">No. ${number}</small><h3>${row.name}</h3></div>
        <img class="specimen-portrait" alt="" width="132" height="94" decoding="async" ${lazy ? 'loading="lazy"' : ""} src="${images}portraits/${row.id}.webp">
      </div>
      <dl class="specimen-facts">
        <div><dt>${icon("location",16)}地点</dt><dd>${condition}</dd></div>
        <div><dt>${icon("clock",16)}时段</dt><dd>${schedule}</dd></div>
      </dl>
    </div>
    <div class="critter-tools"><label title="${donated ? '取消捐赠记录' : '记录已捐赠'}"><input type="checkbox" data-donate="${row.id}" aria-label="${row.name}已捐赠" ${donated ? "checked" : ""}><span class="donation-mark">${icon(donated ? "checked" : "museum",18)}</span>${donated ? "已捐" : "捐赠"}</label>
    <button type="button" data-detail="${row.id}" aria-label="${row.name}出没详情" aria-controls="detail-${row.id}" aria-expanded="${openEntries.has(row.id)}">详情 ${icon("down",16)}</button></div>
    <div class="critter-detail" id="detail-${row.id}" ${openEntries.has(row.id) ? "" : "hidden"}><strong>${hemiName(save.hemisphere)}出现月份</strong>
    <div class="month-strip">${year.map((s, i) => `<span class="${s ? "available" : ""}" aria-label="${i + 1}月${s ? "出现" : "不出现"}">${i + 1}</span>`).join("")}</div>
    ${[...grouped].map(([s, m]) => `<p><b>${monthLabel(m)}</b> · ${s}</p>`).join("")}
    ${features.length ? `<div class="critter-features">${features.join("")}</div>` : ""}</div></article>`;
}
function refresh() {
  if (!$("#museum")) return;
  const rows = matching(filters, save);
  const donated = new Set(save.donated);
  $("#catalog-name").textContent = kinds[filters.kind];
  $("#catalog-count").textContent = `找到 ${rows.length} 种`;
  $("#museum-progress").textContent =
    `已捐赠 ${count(filters.kind, save)} / ${total(filters.kind)}`;
  $("#save-warning").textContent = warning;
  $("#catalog-list").innerHTML = rows.length
    ? rows
        .map((row, index) => card(row, donated.has(row.id), index >= 6))
        .join("")
    : '<div class="catalog-empty"><h3>没有符合条件的生物</h3><p>可以查看全年，或清除名称、时段和捐赠筛选。</p><button data-reset>查看此类全部生物</button></div>';
  document
    .querySelectorAll("[data-kind]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", b.dataset.kind === filters.kind),
    );
  document
    .querySelectorAll("[data-hemi]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", b.dataset.hemi === save.hemisphere),
    );
}
function resetImport() {
  pending = null;
  $("#import-file").value = "";
  $("#import-preview").textContent = "";
  $("#import-actions").hidden = true;
}
export function mountMuseum() {
  const root = $("#museum");
  $("#critter-query").value = filters.query;
  refresh();
  $("#critter-query").oninput = (e) => {
    filters.query = e.target.value;
    refresh();
  };
  $("#critter-month").onchange = (e) => {
    filters.month = Number(e.target.value);
    refresh();
  };
  $("#critter-hour").onchange = (e) => {
    filters.hour = e.target.value === "" ? null : Number(e.target.value);
    refresh();
  };
  $("#critter-missing").onchange = (e) => {
    filters.missing = e.target.checked;
    refresh();
  };
  root.addEventListener("change", (e) => {
    const id = e.target.dataset.donate;
    if (!id) return;
    const cards = [...root.querySelectorAll("[data-donate]")],
      index = cards.indexOf(e.target);
    try {
      const latest = readSave(),
        ids = new Set(latest.donated);
      if (e.target.checked) ids.add(id);
      else ids.delete(id);
      writeSave({ ...latest, donated: [...ids] });
    } catch {
      warning = "本机存档无法读取，请先导入有效备份。";
    }
    refresh();
    const remaining = root.querySelectorAll("[data-donate]");
    (
      root.querySelector('[data-donate="' + id + '"]') ||
      remaining[Math.min(index, remaining.length - 1)] ||
      $("#critter-missing")
    ).focus({ preventScroll: true });
  });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.kind) {
      filters.kind = b.dataset.kind;
      refresh();
    }
    if (b.dataset.hemi) {
      try {
        writeSave({ ...readSave(), hemisphere: b.dataset.hemi });
      } catch {
        warning = "请先导入有效备份以恢复本机存档。";
      }
      refresh();
    }
    if (b.dataset.detail) {
      const id = b.dataset.detail,
        show = !openEntries.has(id);
      if (show) openEntries.add(id);
      else openEntries.delete(id);
      b.setAttribute("aria-expanded", show);
      $("#detail-" + id).hidden = !show;
    }
    if (b.hasAttribute("data-reset")) {
      Object.assign(filters, {
        month: 0,
        hour: null,
        query: "",
        missing: false,
      });
      $("#critter-month").value = "0";
      $("#critter-hour").value = "";
      $("#critter-query").value = "";
      $("#critter-missing").checked = false;
      refresh();
      $("#critter-query").focus();
    }
    if (b.hasAttribute("data-close-backup")) $("#museum-backup").close();
    if (b.hasAttribute("data-export")) {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(save, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "动森博物馆存档.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    if (b.hasAttribute("data-cancel")) resetImport();
    if (b.hasAttribute("data-confirm") && pending) {
      if (writeSave(pending)) {
        resetImport();
        $("#museum-backup").close();
      } else $("#import-preview").textContent = warning;
      refresh();
    }
  });
  const fileInput = $("#import-file"),
    modal = $("#museum-backup");
  modal.onclose = resetImport;
  fileInput.onchange = async () => {
    const file = fileInput.files[0];
    pending = null;
    $("#import-actions").hidden = true;
    $("#import-preview").textContent = "";
    if (!file) return;
    try {
      const data = parseSave(await file.text());
      if (!modal.open || fileInput.files[0] !== file) return;
      pending = data;
      $("#import-preview").textContent =
        "将替换为" +
        hemiName(data.hemisphere) +
        "存档：" +
        Object.keys(kinds)
          .map((k) => kinds[k] + " " + count(k, data) + " 种")
          .join("、") +
        "。";
      $("#import-actions").hidden = false;
    } catch {
      if (modal.open && fileInput.files[0] === file)
        $("#import-preview").textContent =
          "无法读取这份备份，请选择有效的图鉴 JSON 存档。";
    }
  };
}
window.addEventListener("storage", (e) => {
  if (e.key === storageKey || e.key === null) {
    reloadSave();
    refresh();
  }
});
