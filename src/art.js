import "./art.css";
import { icon } from "./icons.js";
import { museumBackupDialog, mountMuseumBackup } from "./museum-backup.js";
import {
  artworkKinds,
  artworks,
  countArtworks,
  emptySave,
  loadSave,
  matchingArtworks,
  saveArchive,
  storageKey,
  legacyStorageKeys,
} from "./museum-store.js";

const filters = {
  kind: "all",
  query: "",
  status: "all",
};
let save = emptySave();
let warning = "";
const openEntries = new Set();
const assets = import.meta.env.BASE_URL + "assets/";
const $ = (selector) => document.querySelector(selector);
const artworkById = new Map(artworks.map((row) => [row.id, row]));
const artStatusOrder = ["all", "donated", "missing"];
const artStatusLabels = {
  all: "全部",
  donated: "已捐赠",
  missing: "未捐赠",
};
let originalNameController = null;
let originalNameTrigger = null;
let originalNamePinned = false;

function setArtStatus(status) {
  filters.status = status;
  const button = $("#art-status");
  if (!button) return;
  button.dataset.status = status;
  button.textContent = artStatusLabels[status];
  button.setAttribute(
    "aria-label",
    `馆藏状态：${artStatusLabels[status]}，点击切换`,
  );
}

function showOriginalName(trigger, pinned = false) {
  if (!trigger?.isConnected) return;
  const row = artworkById.get(trigger.dataset.artOriginal);
  if (!row) return;

  if (originalNameTrigger && originalNameTrigger !== trigger)
    restoreChineseOriginalName(originalNameTrigger, true);
  originalNameTrigger = trigger;
  originalNamePinned = pinned;
  trigger.querySelector("span").textContent = row.originalTitle;
  trigger.classList.add("is-showing-original");
  trigger.setAttribute("aria-pressed", "true");
}

function restoreChineseOriginalName(
  trigger = originalNameTrigger,
  force = false,
) {
  if (!trigger || (originalNamePinned && !force)) return;
  const row = artworkById.get(trigger.dataset.artOriginal);
  if (row) trigger.querySelector("span").textContent = row.originalTitleZh;
  trigger.classList.remove("is-showing-original");
  trigger.setAttribute("aria-pressed", "false");
  if (originalNameTrigger === trigger) originalNameTrigger = null;
  if (force) originalNamePinned = false;
}

function resetOriginalName() {
  restoreChineseOriginalName(originalNameTrigger, true);
}

function reloadSave() {
  try {
    save = loadSave();
    warning = "";
  } catch {
    warning = "本机博物馆存档无法读取，可打开博物馆存档尝试恢复。";
  }
}

function categoryButtons() {
  return Object.entries(artworkKinds)
    .map(([kind, label]) => {
      const count =
        kind === "all"
          ? artworks.length
          : artworks.filter((row) => row.kind === kind).length;
      return `<button type="button" data-art-kind="${kind}" aria-pressed="${filters.kind === kind}">${kind === "all" ? icon("layers", 18) : kind === "painting" ? icon("art", 18) : icon("statue", 18)}<span>${label}</span><small>${count}</small></button>`;
    })
    .join("");
}

export function artPage() {
  reloadSave();
  return `<section id="art" aria-labelledby="art-title">
    <div class="art-hero">
      <div class="art-hero-copy">
        <span class="hero-kicker">REDD'S ART CATALOGUE</span>
        <h1 id="art-title">艺术品收集</h1>
        <p>在狐利的船上认准真品，把散落的世界名作带回博物馆</p>
        <div class="art-progress"><span>艺术品馆藏</span><strong id="art-progress">已捐赠 ${countArtworks(save)} / ${artworks.length}</strong></div>
      </div>
      <div class="redd-figure" aria-hidden="true">
        <span class="redd-sign">JOLLY REDD</span>
        <div class="redd-quip">
          <span>狐利悄悄话</span>
          <p>“放心，赝品可不会卖这个价。”</p>
        </div>
        <img src="${assets}artworks/redd.webp" alt="" width="445" height="848">
      </div>
    </div>
    <div class="art-controls">
      <div class="art-kinds" role="group" aria-label="艺术品类别">${categoryButtons()}</div>
      <label class="art-search" aria-label="搜索艺术品">${icon("search", 17)}<input type="search" id="art-query" placeholder="中文名、原名或作品名" aria-label="搜索艺术品"></label>
      <button class="art-status" id="art-status" type="button" data-status="${filters.status}" aria-label="馆藏状态：${artStatusLabels[filters.status]}，点击切换">${artStatusLabels[filters.status]}</button>
    </div>
    <p id="art-warning" role="status">${warning}</p>
    <div class="art-heading"><div><h2 id="art-category-name"></h2></div><span id="art-donation-count"></span></div>
    <div id="art-grid"></div>
    ${museumBackupDialog()}
  </section>`;
}

function image(file, className, width, height, lazy = false) {
  return `<img class="${className}" src="${assets}${file}" alt="" width="${width}" height="${height}" decoding="async" ${lazy ? 'loading="lazy"' : ""}>`;
}

function comparison(row) {
  if (!row.fakeDetailIcon)
    return `<div class="art-authentic-only"><span>${icon("checked", 18)}</span><div><strong>无赝品版本</strong><p>这件作品在游戏中没有对应的赝品变体，展品外观不会因真伪而变化。</p></div></div>`;

  return `<div class="art-compare">
    <figure><div class="compare-mat">${image(row.detailIcon, "compare-image", 320, 320)}</div><figcaption><span>正品</span>核对这里</figcaption></figure>
    <figure><div class="compare-mat">${image(row.fakeDetailIcon, "compare-image", 320, 320)}</div><figcaption><span>赝品${row.forgeryVariants > 1 ? " · 版本之一" : ""}</span>${row.forgeryClue}</figcaption></figure>
  </div>${row.forgeryVariants > 1 ? `<p class="art-variant-note">这件作品有 ${row.forgeryVariants} 种赝品变化。游戏图标可能共用一张，鉴别时请同时核对上方列出的差异。</p>` : ""}`;
}

function card(row, donated, lazy) {
  const kind = artworkKinds[row.kind];
  const open = openEntries.has(row.id);
  return `<article class="artifact artifact-${row.kind}">
    <div class="artifact-frame">
      <span class="artifact-type">${icon(row.kind === "painting" ? "art" : "statue", 15)}${kind}</span>
      ${image(row.icon, "artifact-image", 128, 128, lazy)}
      <span class="artifact-auth ${row.fakeIcon ? "may-be-fake" : "always-real"}">${row.fakeIcon ? "可能为赝品" : "无赝品版本"}</span>
    </div>
    <div class="artifact-body">
      <h3>${row.name}</h3>
      <p class="artifact-original" data-art-original="${row.id}" role="button" tabindex="0" aria-label="在中文原名和外文原名之间切换" aria-pressed="false"><span>${row.originalTitleZh}</span></p>
      <div class="artifact-toolbar">
        <label title="${donated ? "取消捐赠记录" : "记录已捐赠"}">
          <input type="checkbox" data-art-donate="${row.id}" aria-label="${row.name}已捐赠" ${donated ? "checked" : ""}>
          <span class="artifact-donation">${icon(donated ? "checked" : "museum", 18)}${donated ? "已捐" : "捐赠"}</span>
        </label>
        <button type="button" data-art-detail="${row.id}" aria-controls="art-detail-${row.id}" aria-expanded="${open}" aria-label="${row.name}真伪鉴别">鉴别 ${icon("down", 16)}</button>
      </div>
    </div>
    <div class="artifact-detail" id="art-detail-${row.id}" ${open ? "" : "hidden"}>
      <div class="origin-card"><span>游戏内对应</span><strong>${row.originalTitleZh}</strong><p>${row.artist}</p></div>
      ${comparison(row)}
    </div>
  </article>`;
}

function refresh() {
  if (!$("#art")) return;
  resetOriginalName();
  const rows = matchingArtworks(filters, save);
  const donated = new Set(save.donated.artworks);
  const total =
    filters.kind === "all"
      ? artworks.length
      : artworks.filter((row) => row.kind === filters.kind).length;

  $("#art-progress").textContent = `已捐赠 ${countArtworks(save)} / ${artworks.length}`;
  $("#art-category-name").textContent =
    filters.kind === "all" ? "全部艺术品" : artworkKinds[filters.kind];
  $("#art-donation-count").textContent =
    `已捐赠 ${countArtworks(save, filters.kind)} / ${total}`;
  $("#art-warning").textContent = warning;
  $("#art-grid").innerHTML = rows.length
    ? rows
        .map((row, index) => card(row, donated.has(row.id), index >= 6))
        .join("")
    : `<div class="art-empty"><span>${icon("art", 35)}</span><h3>没有符合条件的艺术品</h3><p>试试清除搜索词，或改看全部艺术品。</p><button type="button" data-reset-art>查看全部艺术品</button></div>`;

  document.querySelectorAll("[data-art-kind]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.artKind === filters.kind),
    );
  });
}

function bindOriginalTitleSwap(root) {
  originalNameController?.abort();
  const controller = new AbortController();
  originalNameController = controller;
  const { signal } = controller;
  let hoverTimer = null;
  let pressTimer = null;
  let press = null;
  let suppressClick = false;
  let lastPointerType = "mouse";
  let lastPointerAt = 0;

  const clearHoverTimer = () => {
    window.clearTimeout(hoverTimer);
    hoverTimer = null;
  };
  const clearPressTimer = () => {
    window.clearTimeout(pressTimer);
    pressTimer = null;
  };
  const originalTrigger = (target) =>
    target instanceof Element
      ? target.closest(".artifact-original")
      : null;
  const cardToggleTrigger = (target) => {
    const original = originalTrigger(target);
    if (original) return original;
    if (
      !window.matchMedia("(max-width: 580px)").matches ||
      !(target instanceof Element) ||
      target.closest(".artifact-toolbar, .artifact-detail")
    )
      return null;
    return (
      target.closest(".artifact")?.querySelector(".artifact-original") ?? null
    );
  };

  root.addEventListener(
    "pointerover",
    (event) => {
      if (event.pointerType !== "mouse") return;
      const trigger = originalTrigger(event.target);
      if (!trigger || trigger.contains(event.relatedTarget)) return;
      clearHoverTimer();
      hoverTimer = window.setTimeout(
        () => showOriginalName(trigger),
        650,
      );
    },
    { signal },
  );

  root.addEventListener(
    "pointerout",
    (event) => {
      if (event.pointerType !== "mouse") return;
      const trigger = originalTrigger(event.target);
      if (!trigger || trigger.contains(event.relatedTarget)) return;
      clearHoverTimer();
      if (!originalNamePinned && originalNameTrigger === trigger)
        restoreChineseOriginalName(trigger, true);
    },
    { signal },
  );

  root.addEventListener(
    "focusin",
    (event) => {
      const trigger = originalTrigger(event.target);
      if (
        !trigger ||
        performance.now() - lastPointerAt < 800 ||
        ["touch", "pen"].includes(lastPointerType)
      )
        return;
      showOriginalName(trigger);
    },
    { signal },
  );

  root.addEventListener(
    "focusout",
    (event) => {
      const trigger = originalTrigger(event.target);
      if (!trigger || originalNamePinned) return;
      window.requestAnimationFrame(() => {
        if (originalNameTrigger === trigger)
          restoreChineseOriginalName(trigger, true);
      });
    },
    { signal },
  );

  root.addEventListener(
    "pointerdown",
    (event) => {
      lastPointerType = event.pointerType;
      lastPointerAt = performance.now();
      clearHoverTimer();
      clearPressTimer();
      const trigger = cardToggleTrigger(event.target);
      if (!trigger) {
        resetOriginalName();
        return;
      }
      if (event.pointerType === "mouse") return;
      press = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        trigger,
      };
      trigger.setPointerCapture?.(event.pointerId);
      pressTimer = window.setTimeout(() => {
        if (press?.trigger !== trigger || !trigger.isConnected) return;
        showOriginalName(trigger, true);
        suppressClick = true;
      }, 550);
    },
    { signal },
  );

  root.addEventListener(
    "pointermove",
    (event) => {
      const distance = maxPointerDistance(event, press);
      if (distance > 8) clearPressTimer();
    },
    { signal },
  );

  root.addEventListener(
    "pointerup",
    (event) => {
      clearPressTimer();
      if (
        press &&
        event.pointerId === press.pointerId &&
        press.trigger.hasPointerCapture?.(event.pointerId)
      )
        press.trigger.releasePointerCapture?.(event.pointerId);
      press = null;
    },
    { signal },
  );

  root.addEventListener(
    "pointercancel",
    () => {
      clearPressTimer();
      press = null;
      suppressClick = false;
    },
    { signal },
  );

  root.addEventListener(
    "click",
    (event) => {
      const trigger = cardToggleTrigger(event.target);
      if (!trigger) return;
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      if (
        originalNameTrigger === trigger &&
        originalNamePinned
      ) {
        restoreChineseOriginalName(trigger, true);
      } else {
        showOriginalName(trigger, true);
      }
    },
    { signal },
  );

  root.addEventListener(
    "keydown",
    (event) => {
      const trigger = originalTrigger(event.target);
      if (!trigger) return;
      if (event.key === "Escape") {
        event.preventDefault();
        restoreChineseOriginalName(trigger, true);
        trigger.blur();
        return;
      }
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (originalNamePinned) restoreChineseOriginalName(trigger, true);
        else showOriginalName(trigger, true);
      }
    },
    { signal },
  );

  root.addEventListener(
    "contextmenu",
    (event) => {
      if (press && cardToggleTrigger(event.target)) event.preventDefault();
    },
    { signal },
  );

  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!cardToggleTrigger(event.target)) resetOriginalName();
    },
    { signal, capture: true },
  );
  window.addEventListener("scroll", resetOriginalName, {
    passive: true,
    signal,
    capture: true,
  });
  window.addEventListener(
    "resize",
    resetOriginalName,
    { signal },
  );
}

function maxPointerDistance(event, press) {
  if (!press || event.pointerId !== press.pointerId) return 0;
  return Math.hypot(event.clientX - press.x, event.clientY - press.y);
}

export function mountArt() {
  const root = $("#art");
  refresh();
  bindOriginalTitleSwap(root);

  $("#art-query").value = filters.query;
  $("#art-query").addEventListener("input", (event) => {
    filters.query = event.target.value;
    refresh();
  });

  root.addEventListener("change", (event) => {
    const id = event.target.dataset.artDonate;
    if (!id) return;
    const cards = [...root.querySelectorAll("[data-art-donate]")];
    const index = cards.indexOf(event.target);
    try {
      const latest = loadSave();
      const ids = new Set(latest.donated.artworks);
      if (event.target.checked) ids.add(id);
      else ids.delete(id);
      save = saveArchive({
        ...latest,
        donated: { ...latest.donated, artworks: [...ids] },
      });
      warning = "";
    } catch {
      warning = "浏览器未能保存艺术品进度，请检查网站存储权限。";
    }
    refresh();
    const remaining = root.querySelectorAll("[data-art-donate]");
    (
      root.querySelector('[data-art-donate="' + id + '"]') ||
      remaining[Math.min(index, remaining.length - 1)] ||
      $("#art-status")
    ).focus({ preventScroll: true });
  });

  root.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;

    if (button.dataset.artKind) {
      filters.kind = button.dataset.artKind;
      refresh();
      return;
    }

    if (button.id === "art-status") {
      const index = artStatusOrder.indexOf(filters.status);
      setArtStatus(artStatusOrder[(index + 1) % artStatusOrder.length]);
      refresh();
      return;
    }

    if (button.dataset.artDetail) {
      const id = button.dataset.artDetail;
      const show = !openEntries.has(id);
      if (show) openEntries.add(id);
      else openEntries.delete(id);
      button.setAttribute("aria-expanded", String(show));
      $("#art-detail-" + id).hidden = !show;
      return;
    }

    if (button.hasAttribute("data-reset-art")) {
      Object.assign(filters, { kind: "all", query: "", status: "all" });
      $("#art-query").value = "";
      setArtStatus("all");
      refresh();
      $("#art-query").focus();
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
