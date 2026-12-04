import "./music.css";
import { icon } from "./icons.js";
import { mountMusicBackup, musicBackupDialog } from "./music-backup.js";
import {
  countOwned,
  emptySave,
  loadSave,
  matchingSongs,
  saveArchive,
  songs,
  storageKey,
} from "./music-store.js";

const filters = {
  query: "",
  status: "all",
};
let save = emptySave();
let warning = "";
const assets = import.meta.env.BASE_URL + "assets/";
const $ = (selector) => document.querySelector(selector);
const musicStatusOrder = ["all", "owned", "missing"];
const musicStatusLabels = {
  all: "全部",
  owned: "已拥有",
  missing: "未拥有",
};

function setMusicStatus(status) {
  filters.status = status;
  const button = $("#music-status");
  if (!button) return;
  button.dataset.status = status;
  button.textContent = musicStatusLabels[status];
  button.setAttribute(
    "aria-label",
    `唱片状态：${musicStatusLabels[status]}，点击切换`,
  );
}

function reloadSave() {
  try {
    save = loadSave();
    warning = "";
  } catch {
    warning = "本机唱片存档无法读取，可打开唱片存档尝试恢复。";
  }
}

export function musicPage() {
  reloadSave();
  return `<section id="music" aria-labelledby="music-title">
    <div class="music-hero">
      <div class="music-hero-copy">
        <span class="music-kicker">K.K. SLIDER AIRCHECKS</span>
        <h1 id="music-title">K.K. 唱片收藏</h1>
        <p>把岛上的现场旋律收进唱片架，记住已经拥有的每一首歌</p>
        <div class="music-progress"><span>唱片</span><strong id="music-progress">已拥有 ${countOwned(save)} / ${songs.length}</strong></div>
      </div>
      <div class="kk-figure" aria-hidden="true">
        <span class="kk-tag">LIVE ON YOUR ISLAND</span>
        <img src="${assets}songs/kk.webp" alt="" width="900" height="1534">
        <span class="kk-record"><i></i><b>107 TRACKS</b></span>
      </div>
    </div>
    <div class="music-controls">
      <label class="music-search" aria-label="搜索唱片">${icon("search", 17)}<input type="search" id="music-query" placeholder="中文名或英文名" aria-label="搜索唱片"></label>
      <button class="music-status" id="music-status" type="button" data-status="${filters.status}" aria-label="唱片状态：${musicStatusLabels[filters.status]}，点击切换">${musicStatusLabels[filters.status]}</button>
    </div>
    <p id="music-warning" role="status">${warning}</p>
    <div class="music-heading"><div><h2 id="music-category-name">全部唱片</h2><span id="music-result-count" role="status"></span></div><span id="music-owned-count"></span></div>
    <div id="music-grid"></div>
    ${musicBackupDialog()}
  </section>`;
}

function card(row, owned, lazy) {
  return `<article class="song-card ${owned ? "is-owned" : ""}">
    <div class="song-cover">
      <img src="${assets}${row.icon}" alt="${row.name}专辑封面" width="512" height="512" decoding="async" ${lazy ? 'loading="lazy"' : ""}>
      <span class="song-duration">${icon("clock", 14)}${row.duration}</span>
      ${owned ? `<span class="song-ribbon">${icon("checked", 14)}已拥有</span>` : ""}
    </div>
    <div class="song-card-body">
      <h3>${row.name}</h3>
      <p lang="en">${row.nameEn}</p>
      <label title="${owned ? "取消拥有记录" : "记录为已拥有"}">
        <input type="checkbox" data-own-song="${row.id}" aria-label="${row.name}已拥有" ${owned ? "checked" : ""}>
        <span class="song-check">${icon(owned ? "checked" : "music", 16)}</span>
        <span>${owned ? "已拥有" : "未拥有"}</span>
      </label>
    </div>
  </article>`;
}

function refresh() {
  if (!$("#music")) return;
  const rows = matchingSongs(filters, save);
  const owned = new Set(save.owned);

  $("#music-progress").textContent =
    `已拥有 ${countOwned(save)} / ${songs.length}`;
  $("#music-result-count").textContent = `找到 ${rows.length} 张`;
  $("#music-owned-count").textContent = `已拥有 ${countOwned(save)} / ${songs.length}`;
  $("#music-warning").textContent = warning;
  $("#music-grid").innerHTML = rows.length
    ? rows
        .map((row, index) => card(row, owned.has(row.id), index >= 8))
        .join("")
    : `<div class="music-empty"><span>${icon("music", 34)}</span><h3>没有符合条件的唱片</h3><p>试试清除搜索词，或改看全部唱片。</p><button type="button" data-reset-music>查看全部唱片</button></div>`;
}

export function mountMusic() {
  const root = $("#music");
  refresh();

  $("#music-query").value = filters.query;
  $("#music-query").addEventListener("input", (event) => {
    filters.query = event.target.value;
    refresh();
  });

  root.addEventListener("change", (event) => {
    const id = event.target.dataset.ownSong;
    if (!id) return;
    const cards = [...root.querySelectorAll("[data-own-song]")];
    const index = cards.indexOf(event.target);
    try {
      const latest = loadSave();
      const ids = new Set(latest.owned);
      if (event.target.checked) ids.add(id);
      else ids.delete(id);
      save = saveArchive({ ...latest, owned: [...ids] });
      warning = "";
    } catch {
      warning = "浏览器未能保存唱片进度，请检查网站存储权限。";
    }
    refresh();
    const remaining = root.querySelectorAll("[data-own-song]");
    (
      root.querySelector('[data-own-song="' + id + '"]') ||
      remaining[Math.min(index, remaining.length - 1)] ||
      $("#music-status")
    ).focus({ preventScroll: true });
  });

  root.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.id === "music-status") {
      const index = musicStatusOrder.indexOf(filters.status);
      setMusicStatus(musicStatusOrder[(index + 1) % musicStatusOrder.length]);
      refresh();
      return;
    }
    if (!button.hasAttribute("data-reset-music")) return;
    filters.query = "";
    filters.status = "all";
    $("#music-query").value = "";
    setMusicStatus("all");
    refresh();
    $("#music-query").focus();
  });

  mountMusicBackup({
    onRestore: (restored) => {
      save = restored;
      warning = "";
      refresh();
    },
  });
}

window.addEventListener("storage", (event) => {
  if (event.key === storageKey || event.key === null) {
    reloadSave();
    refresh();
  }
});
