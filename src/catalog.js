import "./catalog.css";
import {
  catalog,
  kinds,
  emptySave,
  matching,
  periods,
  monthLabel,
} from "./catalog-data.js";
import { icon } from "./icons.js";
import { museumBackupDialog, mountMuseumBackup } from "./museum-backup.js";
import {
  countCritters,
  legacyStorageKeys,
  loadSave,
  saveArchive,
  storageKey,
} from "./museum-store.js";

const currentMonth = new Date().getMonth() + 1;
const filters = {
  kind: "fish",
  month: currentMonth,
  hour: null,
  query: "",
  status: "all",
};
let save = emptySave();
let warning = "";
const openEntries = new Set();
const $ = (selector) => document.querySelector(selector);
const images = import.meta.env.BASE_URL + "assets/critters/";
const portraits = { fish: "fish-2257", bug: "bug-627", sea: "sea-7252" };
const catalogStatusOrder = ["all", "donated", "missing"];
const catalogStatusLabels = {
  all: "全部",
  donated: "已捐赠",
  missing: "未捐赠",
};
const picture = (id, size, lazy = false) =>
  `<img alt="" width="${size}" height="${size}" ${lazy ? 'loading="lazy"' : ""} src="${images}${id}.webp">`;

function setCatalogStatus(status) {
  filters.status = status;
  const button = $("#critter-status");
  if (!button) return;
  button.dataset.status = status;
  button.textContent = catalogStatusLabels[status];
  button.setAttribute(
    "aria-label",
    `馆藏状态：${catalogStatusLabels[status]}，点击切换`,
  );
}

function readSave() {
  return loadSave();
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
    save = saveArchive(next);
    warning = "";
    return true;
  } catch {
    warning = "浏览器未能保存更改，请检查网站存储权限。";
    return false;
  }
}
const total = (kind) => catalog.filter((row) => row.kind === kind).length;
const count = (kind, data) => countCritters(data, kind);
const countAll = (data) =>
  Object.keys(kinds).reduce((sum, kind) => sum + count(kind, data), 0);
const option = (v, label, chosen, className = "") =>
  `<option value="${v}"${className ? ` class="${className}"` : ""} ${chosen ? "selected" : ""}>${label}</option>`;
const hemiName = (hemisphere) => (hemisphere === "north" ? "北半球" : "南半球");
const hemisphereIcon =
  '<span class="hemisphere-icon"><svg aria-hidden="true" focusable="false" viewBox="3.7 3.7 24.6 24.6" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><circle class="hemisphere-outline" cx="16" cy="16" r="11"/><path class="hemisphere-fill hemisphere-north" d="M5 16a11 11 0 0 1 22 0Z"/><path class="hemisphere-fill hemisphere-south" d="M5 16a11 11 0 0 0 22 0Z"/><g class="hemisphere-meridians"><path class="hemisphere-equator" d="M5 16h22"/><ellipse cx="16" cy="16" rx="4.8" ry="11"/><path d="M16 5c4.6 4.5 4.6 17.5 0 22M16 5c-4.6 4.5-4.6 17.5 0 22"/></g><g class="hemisphere-letters" aria-hidden="true"><text class="hemisphere-letter hemisphere-letter-north" x="16" y="11.2">N</text><text class="hemisphere-letter hemisphere-letter-south" x="16" y="25.2">S</text></g><path class="hemisphere-sweep" d="M16 5a11 11 0 0 1 11 11"/><g class="hemisphere-marker" aria-hidden="true"><circle class="hemisphere-marker-halo" cx="24.3" cy="10.4" r="3.15"/><circle class="hemisphere-marker-dot" cx="24.3" cy="10.4" r="1.35"/></g></svg></span>';
const monthDisplay = (month) =>
  month
    ? `<span${month === currentMonth ? ' class="is-current"' : ""}>${month}月</span>`
    : "<span>全年</span>";
const hourDisplay = (hour) =>
  hour === null ? "不限时段" : String(hour).padStart(2, "0") + ":00";
function refreshFilterDisplays() {
  const month = $("[data-month-display]");
  const hour = $("[data-hour-display]");
  if (month) month.innerHTML = monthDisplay(filters.month);
  if (hour) hour.textContent = hourDisplay(filters.hour);
}
function categories() {
  return Object.entries(kinds)
    .map(
      ([key, label]) =>
        `<button type="button" data-kind="${key}" aria-pressed="${key === filters.kind}">${picture(portraits[key], 32)}${label}</button>`,
    )
    .join("");
}
export function museumPage() {
  reloadSave();
  const monthOptions = [
    option(0, "全年", !filters.month),
    ...Array.from({ length: 12 }, (_, index) => {
      const month = index + 1;
      return option(
        month,
        month + "月",
        filters.month === month,
        month === currentMonth ? "catalog-current-option" : "",
      );
    }),
  ].join("");
  const hourOptions = [
    option("", "不限时段", filters.hour === null),
    ...Array.from({ length: 24 }, (_, hour) =>
      option(hour, String(hour).padStart(2, "0") + ":00", filters.hour === hour),
    ),
  ].join("");
  return `<section id="museum"><div class="museum-title">
    <div class="museum-hero-copy">
      <span class="museum-kicker">ISLAND MUSEUM FIELD GUIDE</span>
      <h1>生物图鉴</h1><p>按小岛的季节寻找生物，记下博物馆还缺的展品</p>
      <div class="museum-progress"><span>生物馆藏</span><strong id="museum-total">已捐赠 ${countAll(save)} / ${catalog.length}</strong></div>
    </div>
    <div class="specimens" aria-hidden="true"><span class="museum-tag">200 SPECIMENS</span>${Object.entries(portraits)
      .map(
        ([kind, id]) =>
          `<figure class="specimen-${kind}">${picture(id, 96)}<figcaption>${kinds[kind]} · ${total(kind)}</figcaption></figure>`,
      )
      .join("")}</div></div>
    <div class="museum-controls"><div class="museum-switches"><div class="catalog-kinds" role="group" aria-label="生物类别">${categories()}</div>
    <button class="hemisphere-toggle" type="button" data-hemisphere="${save.hemisphere}" aria-pressed="${save.hemisphere === "south"}" aria-label="当前：${hemiName(save.hemisphere)}。点击切换到${hemiName(save.hemisphere === "north" ? "south" : "north")}" title="${hemiName(save.hemisphere)}">${hemisphereIcon}</button></div>
    <div class="catalog-filters"><label class="catalog-search" aria-label="搜索生物">${icon("search", 17)}<input type="search" id="critter-query" placeholder="中文名" aria-label="搜索生物"></label>
    <label class="catalog-select catalog-month" title="月份"><span class="catalog-select-icon">${icon("calendar", 17)}</span><span class="catalog-select-value" data-month-display aria-hidden="true">${monthDisplay(filters.month)}</span><select id="critter-month" aria-label="月份">${monthOptions}</select><span class="catalog-select-arrow">${icon("down", 15)}</span></label>
    <label class="catalog-select catalog-hour" title="时段"><span class="catalog-select-icon">${icon("clock", 17)}</span><span class="catalog-select-value" data-hour-display aria-hidden="true">${hourDisplay(filters.hour)}</span><select id="critter-hour" aria-label="时段">${hourOptions}</select><span class="catalog-select-arrow">${icon("down", 15)}</span></label>
    <button class="catalog-status" id="critter-status" type="button" data-status="${filters.status}" aria-label="馆藏状态：${catalogStatusLabels[filters.status]}，点击切换">${catalogStatusLabels[filters.status]}</button></div></div>
    <p id="save-warning" role="status"></p><div class="catalog-heading"><div><h2 id="catalog-name"></h2><span id="catalog-count" role="status"></span></div><span id="museum-progress"></span></div>
    <div id="catalog-list"></div>${museumBackupDialog()}</section>`;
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
      <div class="specimen-plate"><div class="specimen-copy"><span class="specimen-number" aria-label="图鉴编号 ${row.num}">No. ${number}</span>
        <div class="specimen-caption"><h3>${row.name}</h3><p class="scientific-name" lang="la">${row.scientific}</p></div></div>
        <div class="specimen-art"><img class="specimen-portrait" alt="" width="132" height="94" decoding="async" ${lazy ? 'loading="lazy"' : ""} src="${images}portraits/${row.id}.webp"></div>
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
  refreshFilterDisplays();
  const rows = matching(filters, save);
  const donated = new Set(save.donated.critters);
  $("#catalog-name").textContent = kinds[filters.kind];
  const hasAdditionalFilter =
    filters.query.trim() || filters.hour !== null || filters.status !== "all";
  const catalogCount = $("#catalog-count");
  catalogCount.hidden = !hasAdditionalFilter && !filters.month;
  if (!catalogCount.hidden) {
    catalogCount.textContent = hasAdditionalFilter
      ? `符合筛选 ${rows.length} 种`
      : `${filters.month === currentMonth ? "本月" : `${filters.month}月`}可捕获 ${rows.length} 种`;
  }
  $("#museum-progress").textContent =
    `已捐赠 ${count(filters.kind, save)} / ${total(filters.kind)}`;
  $("#museum-total").textContent = `已捐赠 ${countAll(save)} / ${catalog.length}`;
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
  const hemisphere = $(".hemisphere-toggle");
  if (hemisphere) {
    const next = save.hemisphere === "north" ? "south" : "north";
    hemisphere.dataset.hemisphere = save.hemisphere;
    hemisphere.setAttribute("aria-pressed", save.hemisphere === "south");
    hemisphere.setAttribute(
      "aria-label",
      `当前：${hemiName(save.hemisphere)}。点击切换到${hemiName(next)}`,
    );
    hemisphere.title = hemiName(save.hemisphere);
  }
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
  root.addEventListener("change", (e) => {
    const id = e.target.dataset.donate;
    if (!id) return;
    const cards = [...root.querySelectorAll("[data-donate]")],
      index = cards.indexOf(e.target);
    try {
      const latest = readSave(),
        ids = new Set(latest.donated.critters);
      if (e.target.checked) ids.add(id);
      else ids.delete(id);
      writeSave({
        ...latest,
        donated: { ...latest.donated, critters: [...ids] },
      });
    } catch {
      warning = "本机存档无法读取，请先导入有效备份。";
    }
    refresh();
    const remaining = root.querySelectorAll("[data-donate]");
    (
      root.querySelector('[data-donate="' + id + '"]') ||
      remaining[Math.min(index, remaining.length - 1)] ||
      $("#critter-status")
    ).focus({ preventScroll: true });
  });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.kind) {
      filters.kind = b.dataset.kind;
      refresh();
    }
    if (b.hasAttribute("data-hemisphere")) {
      const next = save.hemisphere === "north" ? "south" : "north";
      let changed = false;
      try {
        changed = writeSave({ ...readSave(), hemisphere: next });
      } catch {
        warning = "请先导入有效备份以恢复本机存档。";
      }
      refresh();
      if (
        changed &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        const button = $(".hemisphere-toggle");
        button.classList.remove("is-turning");
        void button.offsetWidth;
        button.classList.add("is-turning");
        button.onanimationend = (event) => {
          if (
            event.target === button.querySelector(".hemisphere-meridians") &&
            event.animationName.startsWith("hemisphere-meridians-")
          ) {
            button.classList.remove("is-turning");
            button.onanimationend = null;
          }
        };
      }
    }
    if (b.id === "critter-status") {
      const index = catalogStatusOrder.indexOf(filters.status);
      setCatalogStatus(
        catalogStatusOrder[(index + 1) % catalogStatusOrder.length],
      );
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
        status: "all",
      });
      $("#critter-month").value = "0";
      $("#critter-hour").value = "";
      $("#critter-query").value = "";
      setCatalogStatus("all");
      refresh();
      $("#critter-query").focus();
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
window.addEventListener("storage", (e) => {
  if (
    e.key === storageKey ||
    legacyStorageKeys.includes(e.key) ||
    e.key === null
  ) {
    reloadSave();
    refresh();
  }
});
