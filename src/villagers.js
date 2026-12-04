import "./villagers.css";
import { icon } from "./icons.js";
import {
  activeNpcs,
  archiveNpcs,
  countProgress,
  emptySave,
  loadSave,
  matchingNpcs,
  matchingVillagers,
  progressSet,
  recordsForGroup,
  saveArchive,
  storageKey,
  toggleProgress,
  villagers,
} from "./villager-store.js";
import {
  mountVillagerBackup,
  villagerBackupDialog,
} from "./villager-backup.js";
import npcAccess from "./data/npc-access.json";
import npcFlow from "./data/npc-flow.json";

const assets = import.meta.env.BASE_URL + "assets/";
const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
const orders = {
  met: ["all", "met", "missing"],
  photos: ["all", "have", "missing"],
};
const labels = {
  met: {
    all: "全部相遇",
    met: "已相遇",
    missing: "未相遇",
  },
  photos: {
    all: "全部照片",
    have: "有照片",
    missing: "无照片",
  },
};
const pageSize = 30;
const filtersByMode = {
  villagers: {
    query: "",
    species: "all",
    personality: "all",
    gender: "all",
    hobby: "all",
    birthdayMonth: "all",
    metStatus: "all",
    photoStatus: "all",
  },
  npcs: {
    query: "",
    category: "all",
    metStatus: "all",
    photoStatus: "all",
  },
  archive: {
    query: "",
    metStatus: "all",
    photoStatus: "all",
  },
};

let save = emptySave();
let warning = "";
let mountedMode = "villagers";
const openCards = new Set();
const visibleLimits = {
  villagers: pageSize,
  npcs: pageSize,
  archive: pageSize,
};
let resultObserver;

function modeGroup(mode) {
  return mode === "npcs" ? "npcs" : mode === "archive" ? "archive" : "villagers";
}

function modeRows(mode) {
  return mode === "villagers"
    ? villagers
    : mode === "npcs"
      ? activeNpcs
      : archiveNpcs;
}

function reloadSave() {
  try {
    save = loadSave();
    warning = "";
  } catch {
    warning = "本机岛民存档无法读取，可打开岛民存档尝试恢复。";
  }
}

function uniqueOptions(rows, field, labelMap = {}) {
  const values = [...new Set(rows.map((row) => row[field]).filter(Boolean))].sort(
    (a, b) => (labelMap[a] ?? a).localeCompare(labelMap[b] ?? b, "zh-CN"),
  );
  return values
    .map(
      (value) =>
        `<option value="${value}">${labelMap[value] ?? value}</option>`,
    )
    .join("");
}

const fieldLabels = {
  speciesEn: {
    Alligator: "鳄鱼",
    Anteater: "食蚁兽",
    Bear: "熊",
    Bird: "鸟",
    Bull: "公牛",
    Cat: "猫",
    Chicken: "鸡",
    Cow: "奶牛",
    Cub: "小熊",
    "Bear cub": "小熊",
    Deer: "鹿",
    Dog: "狗",
    Duck: "鸭子",
    Eagle: "老鹰",
    Elephant: "大象",
    Frog: "青蛙",
    Goat: "山羊",
    Gorilla: "大猩猩",
    Hamster: "仓鼠",
    Hippo: "河马",
    Horse: "马",
    Kangaroo: "袋鼠",
    Koala: "考拉",
    Lion: "狮子",
    Monkey: "猴子",
    Mouse: "老鼠",
    Octopus: "章鱼",
    Ostrich: "鸵鸟",
    Penguin: "企鹅",
    Pig: "猪",
    Rabbit: "兔子",
    Rhino: "犀牛",
    Rhinoceros: "犀牛",
    Sheep: "羊",
    Squirrel: "松鼠",
    Tiger: "老虎",
    Wolf: "狼",
  },
  personalityEn: {
    "Big Sister": "大姐姐",
    Cranky: "暴躁",
    Jock: "运动",
    Lazy: "悠闲",
    Normal: "普通",
    Peppy: "元气",
    Smug: "自恋",
    Snooty: "成熟",
  },
  genderEn: {
    Female: "女",
    Male: "男",
  },
  hobbyEn: {
    Education: "教育",
    Fashion: "时尚",
    Fitness: "健身",
    Music: "音乐",
    Nature: "自然",
    Play: "玩耍",
  },
};

function selectControl(label, name, options, current, allLabel) {
  return `<label class="character-filter"><span>${label}</span><select data-character-filter="${name}" aria-label="${label}筛选"><option value="all">${allLabel}</option>${options}</select><i aria-hidden="true">${icon("down", 13)}</i></label>`;
}

function villageFilters(filters) {
  return `
    ${selectControl("种族", "species", uniqueOptions(villagers, "speciesEn", fieldLabels.speciesEn), filters.species, "全部种族")}
    ${selectControl("性格", "personality", uniqueOptions(villagers, "personalityEn", fieldLabels.personalityEn), filters.personality, "全部性格")}
    ${selectControl("性别", "gender", uniqueOptions(villagers, "genderEn", fieldLabels.genderEn), filters.gender, "全部性别")}
    ${selectControl("爱好", "hobby", uniqueOptions(villagers, "hobbyEn", fieldLabels.hobbyEn), filters.hobby, "全部爱好")}
    ${selectControl("生日月", "birthdayMonth", Array.from({ length: 12 }, (_, index) => `<option value="${index + 1}">${index + 1} 月</option>`).join(""), filters.birthdayMonth, "全部月份")}
  `;
}

function npcFilters(filters) {
  const categories = [...new Set(activeNpcs.map((row) => row.category))].sort(
    (a, b) => a.localeCompare(b, "zh-CN"),
  );
  return selectControl(
    "职责",
    "category",
    categories.map((value) => `<option value="${value}">${value}</option>`).join(""),
    filters.category,
    "全部职责",
  );
}

function statusButton(track, status) {
  return `<button class="character-status" type="button" data-character-status="${track}" data-status="${status}" aria-label="${track === "met" ? "相遇" : "照片"}状态：${labels[track][status]}，点击切换">${icon(track === "met" ? "users" : "camera", 16)}<span>${labels[track][status]}</span></button>`;
}

function heroCards(mode) {
  if (mode === "villagers") {
    return [
      villagers.find((row) => row.nameEn === "Stitches"),
      villagers.find((row) => row.nameEn === "Sherb"),
      villagers.find((row) => row.nameEn === "Raymond"),
    ];
  }
  if (mode === "npcs") {
    return [
      activeNpcs.find((row) => row.nameEn === "Isabelle"),
      activeNpcs.find((row) => row.nameEn === "Tom Nook"),
      activeNpcs.find((row) => row.nameEn === "Blathers"),
    ];
  }
  if (mode === "flow") {
    return [
      activeNpcs.find((row) => row.nameEn === "Tom Nook"),
      activeNpcs.find((row) => row.nameEn === "Brewster"),
      activeNpcs.find((row) => row.nameEn === "Lottie"),
    ];
  }
  return [
    archiveNpcs.find((row) => row.nameEn === "Blanca"),
    archiveNpcs.find((row) => row.nameEn === "Booker"),
    archiveNpcs.find((row) => row.nameEn === "Katie"),
  ].filter(Boolean);
}

function characterTabs(mode) {
  if (mode === "archive") {
    return `<a class="archive-return" href="#islanders/npcs">${icon("arrow", 15)}返回固定 NPC</a>`;
  }
  return `<div class="character-tabs" role="tablist" aria-label="角色类别">
    <a role="tab" aria-selected="${mode === "villagers"}" aria-current="${mode === "villagers" ? "page" : "false"}" href="#islanders/villagers">${icon("users", 18)}岛民<small>${villagers.length}</small></a>
    <a role="tab" aria-selected="${mode === "npcs"}" aria-current="${mode === "npcs" ? "page" : "false"}" href="#islanders/npcs">${icon("user", 18)}固定 NPC<small>${activeNpcs.length}</small></a>
    <a role="tab" aria-selected="${mode === "flow"}" aria-current="${mode === "flow" ? "page" : "false"}" href="#islanders/flow">${icon("layers", 18)}解锁流程<small>3</small></a>
  </div>`;
}

function hero(mode, filters) {
  const rows = mode === "flow" ? [] : modeRows(mode);
  const group = mode === "flow" ? "" : modeGroup(mode);
  const title =
    mode === "villagers"
      ? "岛民图鉴"
      : mode === "npcs"
        ? "固定 NPC 图鉴"
        : mode === "flow"
          ? "NPC 解锁流程"
          : "Amiibo 角色档案";
  const kicker =
    mode === "villagers"
      ? "ISLANDER FIELD NOTES"
      : mode === "npcs"
        ? "ISLAND SERVICE DIRECTORY"
        : mode === "flow"
          ? "ISLAND MILESTONES"
          : "ARCHIVE • AMIIBO ONLY";
  const copy =
    mode === "villagers"
      ? "从第一次打招呼到一张珍藏照片，记住每位曾在小岛停留的朋友"
      : mode === "npcs"
        ? "整理服务处、商店、活动与度假区里的熟悉面孔，记录你遇见过谁"
        : mode === "flow"
          ? "从服务处和博物馆出发，沿本体主线、免费更新与快乐家乐园 DLC 看懂谁会何时登场"
          : "这些角色只会在 amiibo 邀请后登场，是岛屿手册里的一页隐藏名单";
  const progress =
    mode === "flow"
      ? `<span>${icon("layers", 16)}3 段路线</span><span>${icon("unlock", 16)}本体 → 免费更新 → DLC</span>`
      : `<span>${icon("users", 16)}已相遇 <strong id="met-total">${countProgress(save, "met", group)} / ${rows.length}</strong></span>
        <span>${icon("camera", 16)}已有照片 <strong id="photo-total">${countProgress(save, "photos", group)} / ${rows.length}</strong></span>`;
  return `<div class="character-hero">
    <div class="character-hero-copy">
      <span class="character-kicker">${kicker}</span>
      <h1 id="islanders-title">${title}</h1>
      <p>${copy}</p>
      <div class="character-hero-progress">
        ${progress}
      </div>
    </div>
    <div class="character-hero-art" aria-hidden="true">
      <span class="hero-postmark">${mode === "archive" ? "ARCHIVE" : mode === "flow" ? "ROUTE MAP" : "WELCOME"}</span>
      ${heroCards(mode)
        .map(
          (row, index) =>
            `<figure class="hero-portrait p${index + 1}"><img src="${assets}${row.icon}" alt="" width="320" height="320"><figcaption>${row.name}</figcaption></figure>`,
        )
        .join("")}
    </div>
    ${characterTabs(mode)}
  </div>`;
}

function controls(mode, filters) {
  const extraFilters =
    mode === "villagers"
      ? villageFilters(filters)
      : mode === "npcs"
        ? npcFilters(filters)
        : "";
  const placeholder =
    mode === "villagers"
      ? "中文名、英文名或口头禅"
      : "中文名、英文名或职责";
  return `<div class="character-controls">
    <div class="character-search-row">
      <label class="character-search" aria-label="搜索角色">${icon("search", 18)}<input id="character-query" type="search" value="${escapeHtml(filters.query)}" placeholder="${placeholder}" aria-label="搜索角色"></label>
      ${statusButton("met", filters.metStatus)}
      ${statusButton("photos", filters.photoStatus)}
    </div>
    ${extraFilters ? `<div class="character-filter-row">${extraFilters}</div>` : ""}
  </div>`;
}

function progressControl(row, track, enabled) {
  const title =
    track === "met"
      ? enabled
        ? `取消${row.name}的相遇记录`
        : `记录已经遇见${row.name}`
      : enabled
        ? `取消${row.name}的照片记录`
        : `记录已经获得${row.name}的照片`;
  return `<label class="character-progress ${enabled ? "is-complete" : ""}" title="${title}">
    <input type="checkbox" data-progress-track="${track}" data-character-id="${row.id}" aria-label="${row.name}${track === "met" ? "已相遇" : "已获得照片"}" ${enabled ? "checked" : ""}>
    <span class="progress-icon">${icon(enabled ? "checked" : track === "met" ? "users" : "camera", 17)}</span>
    <span>${track === "met" ? "相遇" : "照片"}</span>
  </label>`;
}

function fact(label, value, iconName) {
  const visual = iconName ? icon(iconName, 14) : "";
  return `<div><dt><span class="character-fact-icon" aria-hidden="true">${visual}</span><span>${label}</span></dt><dd>${value}</dd></div>`;
}

function facilityIcon(row) {
  const location = row.location;
  if (
    row.category === "博物馆" ||
    location.includes("博物馆") ||
    location.includes("鸽巢咖啡")
  ) {
    return "museum";
  }
  if (location.includes("裁缝屋")) return "able-sisters";
  if (
    location.includes("Nook 商店") ||
    row.category === "商店与时装"
  ) {
    return "nooks-cranny";
  }
  if (location.includes("酒店")) return "hotel";
  if (location.includes("机场")) return "airport";
  if (
    location.includes("服务处") ||
    location.includes("岛屿广场")
  ) {
    return "resident-services";
  }
  return "";
}

function facilityDetail(row) {
  const facility = facilityIcon(row);
  if (!facility) return "";
  return `<div class="npc-facility-detail"><img src="${assets}facilities/${facility}.webp" alt="" width="52" height="52" loading="lazy" decoding="async"><span>${escapeHtml(row.location)}</span></div>`;
}

function npcResidencyNote(row) {
  const residency = row.residency;
  if (!residency?.location) return "";
  const note = residency.note
    ? `<p>${escapeHtml(residency.note)}</p>`
    : "";
  return `<section class="npc-residency-note" aria-labelledby="residency-${row.id}">
    <span class="npc-residency-icon">${icon("home", 16)}</span>
    <div>
      <small>两地轮换</small>
      <h4 id="residency-${row.id}">${escapeHtml(residency.location)}</h4>
      ${note}
    </div>
  </section>`;
}

function npcUnlockNote(row, access) {
  if (!access?.unlock) return "";
  return `<section class="npc-unlock-note" aria-labelledby="unlock-${row.id}">
    <span class="npc-unlock-icon">${icon("unlock", 16)}</span>
    <div>
      <small id="unlock-${row.id}">首次相遇条件</small>
      <p>${escapeHtml(access.unlock)}</p>
    </div>
  </section>`;
}

function npcTask(row) {
  const task = row.task;
  if (!task?.title || !Array.isArray(task.steps) || !task.steps.length) return "";
  return `<section class="npc-task-note" aria-labelledby="task-${row.id}">
    <header>
      <span class="npc-task-icon">${icon("help", 16)}</span>
      <div><small>${escapeHtml(task.label ?? "来访任务")}</small><h4 id="task-${row.id}">${escapeHtml(task.title)}</h4></div>
    </header>
    <ol>${task.steps.map((step, index) => `<li><span>${String(index + 1).padStart(2, "0")}</span><p>${escapeHtml(step)}</p></li>`).join("")}</ol>
  </section>`;
}

const npcsById = new Map(activeNpcs.map((row) => [row.id, row]));

function npcFlowLink(id) {
  const row = npcsById.get(id);
  if (!row) return "";
  return `<a class="npc-flow-person" href="#islanders/npcs?npc=${encodeURIComponent(id)}" aria-label="查看${row.name}的固定 NPC 档案">
    <img src="${assets}${row.icon}" alt="" width="72" height="72" loading="lazy" decoding="async">
    <span><strong>${escapeHtml(row.name)}</strong><small lang="en">${escapeHtml(row.nameEn)}</small></span>
    ${icon("arrow", 13)}
  </a>`;
}

function npcFlowStep(step, index) {
  return `<li class="npc-flow-step" id="flow-${escapeHtml(step.id)}">
    <span class="npc-flow-step-number" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
    <div class="npc-flow-step-body">
      <div class="npc-flow-step-head">
        <h3>${escapeHtml(step.title)}</h3>
        ${step.version ? `<span class="npc-flow-version">Ver. ${escapeHtml(step.version)}</span>` : ""}
      </div>
      <p>${escapeHtml(step.condition)}</p>
      <div class="npc-flow-people" aria-label="${escapeHtml(step.title)}相关 NPC">
        ${step.npcIds.map(npcFlowLink).join("")}
      </div>
    </div>
  </li>`;
}

function npcFlowPage() {
  return `<section id="islanders" data-character-mode="flow" aria-labelledby="islanders-title">
    ${hero("flow")}
    <div class="npc-flow-shell">
      <aside class="npc-flow-notice">
        <span class="npc-flow-notice-icon">${icon("layers", 22)}</span>
        <div>
          <strong>本体免费更新与付费 DLC 要分开看</strong>
          <p>2.0 和 3.0 会随本体免费更新加入；快乐家乐园需要购买 DLC 或持有对应 Expansion Pack 会员，并建立在完整游戏之上</p>
        </div>
        <span class="npc-flow-notice-badge">3 条路线</span>
      </aside>
      <div class="npc-flow-board">
        ${npcFlow.phases
          .map(
            (phase, phaseIndex) => `<section class="npc-flow-phase phase-${escapeHtml(phase.id)}" aria-labelledby="flow-phase-${escapeHtml(phase.id)}">
              <header class="npc-flow-phase-head">
                <span class="npc-flow-phase-index" aria-hidden="true">0${phaseIndex + 1}</span>
                <div>
                  <small>${escapeHtml(phase.eyebrow)}</small>
                  <h2 id="flow-phase-${escapeHtml(phase.id)}">${escapeHtml(phase.title)}</h2>
                  <p>${escapeHtml(phase.summary)}</p>
                </div>
              </header>
              <ol class="npc-flow-steps">
                ${phase.steps.map(npcFlowStep).join("")}
              </ol>
            </section>`,
          )
          .join("")}
      </div>
      <section class="npc-flow-sources" aria-labelledby="npc-flow-sources-title">
        <div>
          <span>资料来源</span>
          <h2 id="npc-flow-sources-title">解锁条件核对</h2>
        </div>
        <div class="npc-flow-source-links">
          ${npcFlow.sources
            .map(
              (source) => `<a href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">${escapeHtml(source.label)} ${icon("arrow", 13)}</a>`,
            )
            .join("")}
        </div>
      </section>
    </div>
    ${villagerBackupDialog()}
  </section>`;
}

function villagerCard(row, met, photo, lazy) {
  const open = openCards.has(row.id);
  const catchphrase = row.catchphraseZh
    ? `<span class="character-catchphrase"><strong>“${escapeHtml(row.catchphraseZh)}”</strong><small lang="en">${escapeHtml(row.catchphrase)}</small></span>`
    : `<span lang="en">“${row.catchphrase}”</span>`;
  const song =
    row.favoriteSong === row.favoriteSongEn
      ? row.favoriteSong
      : `${row.favoriteSong} <small lang="en">${row.favoriteSongEn}</small>`;
  return `<article class="character-card villager-card ${met ? "is-met" : ""} ${photo ? "has-photo" : ""}">
    <div class="character-card-head">
      <div class="character-portrait">
        <img src="${assets}${row.icon}" alt="${row.name}头像" width="320" height="320" decoding="async" ${lazy ? 'loading="lazy"' : ""}>
        ${met ? `<span class="met-stamp">${icon("checked", 13)}相遇</span>` : ""}
      </div>
      <div class="character-identity">
        <span class="character-kind">${row.species} · ${row.personality}</span>
        <h3>${row.name}</h3>
        <p lang="en">${row.nameEn}</p>
        <span class="birthday-chip">${icon("calendar", 13)}${row.birthday}</span>
      </div>
    </div>
    <dl class="character-facts">
      ${fact("性别", row.gender, "user")}
      ${fact("爱好", row.hobby, "heart")}
      ${fact("口头禅", catchphrase, "quote")}
    </dl>
    <div class="character-toolbar">
      ${progressControl(row, "met", met)}
      ${progressControl(row, "photos", photo)}
      <button class="character-detail-toggle" type="button" data-character-detail="${row.id}" aria-controls="detail-${row.id}" aria-expanded="${open}"><span data-detail-label>${open ? "收起" : "资料"}</span> ${icon("down", 15)}</button>
    </div>
    <div class="character-detail" id="detail-${row.id}" ${open ? "" : "hidden"}>
      <div class="character-memorabilia">
        <figure><img src="${assets}${row.house}" alt="${row.name}的房屋外观" width="720" height="405" loading="lazy" decoding="async"><figcaption>${icon("home", 14)}房屋外观</figcaption></figure>
        <figure class="photo-card"><img src="${assets}${row.photo}" alt="${row.name}的相片" width="640" height="640" loading="lazy" decoding="async"><figcaption>${icon("camera", 14)}${photo ? "这份相片已记录" : "尚未记录照片"}</figcaption></figure>
      </div>
      <div class="character-detail-grid">
        <section><span>喜欢的歌</span><strong>${song}</strong></section>
        <section><span>风格</span><strong>${row.styles.join(" / ")}</strong></section>
        <section><span>偏好颜色</span><strong>${row.colors.join(" / ")}</strong></section>
        <section class="wide"><span>座右铭 · 原文</span><blockquote lang="en">“${row.favoriteSaying}”</blockquote></section>
      </div>
    </div>
  </article>`;
}

function npcCard(row, met, photo, lazy) {
  const open = openCards.has(row.id);
  const access = npcAccess[row.id] ?? {};
  return `<article class="character-card npc-card ${met ? "is-met" : ""} ${photo ? "has-photo" : ""}" data-character-id="${row.id}" tabindex="-1">
    <div class="character-card-head">
      <div class="character-portrait npc-portrait">
        <img src="${assets}${row.icon}" alt="${row.name}角色图" width="360" height="360" decoding="async" ${lazy ? 'loading="lazy"' : ""}>
        ${met ? `<span class="met-stamp">${icon("checked", 13)}相遇</span>` : ""}
      </div>
      <div class="character-identity">
        <div class="character-meta-row">
          <span class="character-kind">${row.category}</span>
          ${access.version ? `<span class="character-version">Ver. ${escapeHtml(access.version)}</span>` : ""}
        </div>
        <h3>${row.name}</h3>
        <p lang="en">${row.nameEn}</p>
        <span class="birthday-chip">${row.birthday ? `${icon("calendar", 13)}${row.birthday}` : `${icon("calendar", 13)}生日不明`}</span>
      </div>
    </div>
    <dl class="character-facts npc-facts">
      ${fact("职责", row.role, "user")}
      ${fact("地点", row.location, "location")}
    </dl>
    <div class="character-toolbar">
      ${progressControl(row, "met", met)}
      ${progressControl(row, "photos", photo)}
      <button class="character-detail-toggle" type="button" data-character-detail="${row.id}" aria-controls="detail-${row.id}" aria-expanded="${open}"><span data-detail-label>${open ? "收起" : "资料"}</span> ${icon("down", 15)}</button>
    </div>
    <div class="character-detail npc-detail" id="detail-${row.id}" ${open ? "" : "hidden"}>
      <figure class="npc-photo"><img src="${assets}${row.photo}" alt="${row.name}照片素材" width="640" height="640" loading="lazy" decoding="async"><figcaption>${icon("camera", 14)}${photo ? "照片已归档" : "官方照片素材"}</figcaption></figure>
      <section class="npc-role-note"><span>在这里做什么</span><p>${row.description}</p>${facilityDetail(row)}</section>
      ${npcUnlockNote(row, access)}
      ${npcResidencyNote(row)}
      ${npcTask(row)}
    </div>
  </article>`;
}

function emptyState(mode) {
  return `<div class="character-empty"><span>${icon("search", 34)}</span><h3>没有符合条件的角色</h3><p>换个关键词，或放宽相遇、照片和类别筛选。</p><button type="button" data-reset-character-filters>重置${mode === "villagers" ? "岛民" : mode === "npcs" ? "NPC" : "档案"}筛选</button></div>`;
}

function matchedRows(mode, filters) {
  return mode === "villagers"
    ? matchingVillagers(filters, save, "villagers")
    : mode === "npcs"
      ? matchingNpcs(filters, save, "npcs")
      : matchingNpcs(filters, save, "archive");
}

function loadMoreSentinel(remaining) {
  return `<div class="character-load-sentinel" data-character-sentinel role="status" aria-live="polite"><span class="load-spinner" aria-hidden="true"></span>继续滚动，自动加载剩余 ${remaining} 位</div>`;
}

function cardMarkup(mode, rows) {
  const group = modeGroup(mode);
  const met = progressSet(save, "met", group);
  const photos = progressSet(save, "photos", group);
  return rows
    .map((row, index) =>
      group === "villagers"
        ? villagerCard(row, met.has(row.id), photos.has(row.id), index >= 2)
        : npcCard(row, met.has(row.id), photos.has(row.id), index >= 2),
    )
    .join("");
}

function bindDetailButtons(container, startIndex = 0) {
  const buttons = [...container.querySelectorAll("[data-character-detail]")];
  for (const button of buttons.slice(startIndex)) {
    button.addEventListener("click", () => {
      const id = button.dataset.characterDetail;
      const panel = document.getElementById(`detail-${id}`);
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      button.querySelector("[data-detail-label]").textContent = open
        ? "收起"
        : "资料";
      panel.hidden = !open;
      if (open) openCards.add(id);
      else openCards.delete(id);
    });
  }
}

function updateResultSummary(mode, rows, shownRows) {
  const group = modeGroup(mode);
  const total = recordsForGroup(group).length;
  const met = progressSet(save, "met", group);
  const photos = progressSet(save, "photos", group);
  document.querySelector("#character-result-count").textContent =
    `匹配 ${rows.length} / ${total} 位 · 已展示 ${shownRows} · 已相遇 ${met.size} · 照片 ${photos.size}`;
  document.querySelector("#met-total").textContent =
    `${countProgress(save, "met", group)} / ${total}`;
  document.querySelector("#photo-total").textContent =
    `${countProgress(save, "photos", group)} / ${total}`;
}

function observeMoreResults(mode) {
  resultObserver?.disconnect();
  const results = document.querySelector("#character-results");
  const sentinel = results?.querySelector("[data-character-sentinel]");
  if (!sentinel) return;

  const appendNextPage = () => {
    const rows = matchedRows(mode, filtersByMode[mode]);
    const current = visibleLimits[mode];
    const next = Math.min(current + pageSize, rows.length);
    const existingCards = results.querySelectorAll(".character-card").length;
    sentinel.insertAdjacentHTML(
      "beforebegin",
      cardMarkup(mode, rows.slice(current, next)),
    );
    visibleLimits[mode] = next;
    bindDetailButtons(results, existingCards);
    updateResultSummary(mode, rows, next);
    if (next >= rows.length) {
      sentinel.remove();
      resultObserver?.disconnect();
    } else {
      sentinel.innerHTML = `<span class="load-spinner" aria-hidden="true"></span>继续滚动，自动加载剩余 ${rows.length - next} 位`;
    }
  };

  if (!("IntersectionObserver" in window)) {
    appendNextPage();
    return;
  }

  resultObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) appendNextPage();
    },
    { rootMargin: "720px 0px", threshold: 0.01 },
  );
  resultObserver.observe(sentinel);
}

function refresh() {
  const root = document.querySelector("#islanders");
  if (!root) return;
  const mode = root.dataset.characterMode;
  if (mode === "flow") return;
  const filters = filtersByMode[mode];
  const rows = matchedRows(mode, filters);
  const shownRows = rows.slice(0, visibleLimits[mode]);
  resultObserver?.disconnect();

  const results = document.querySelector("#character-results");
  results.innerHTML = rows.length
    ? cardMarkup(mode, shownRows) +
      (shownRows.length < rows.length
        ? loadMoreSentinel(rows.length - shownRows.length)
        : "")
    : emptyState(mode);

  document.querySelector("#character-result-title").textContent =
    mode === "villagers"
      ? "岛民名单"
      : mode === "npcs"
        ? "岛上熟悉的面孔"
        : "Amiibo 隐藏档案";
  updateResultSummary(mode, rows, shownRows.length);
  document.querySelector("#character-warning").textContent = warning;
  bindDetailButtons(results);
  observeMoreResults(mode);
}

export function villagersPage(mode = "villagers") {
  reloadSave();
  mountedMode = mode;
  if (mode === "flow") return npcFlowPage();
  const filters = filtersByMode[mode];
  return `<section id="islanders" data-character-mode="${mode}" aria-labelledby="islanders-title">
    ${hero(mode, filters)}
    ${controls(mode, filters)}
    <p id="character-warning" role="status">${warning}</p>
    <div class="character-heading"><h2 id="character-result-title"></h2><span id="character-result-count"></span></div>
    <div id="character-results"></div>
    ${villagerBackupDialog()}
  </section>`;
}

function prepareNpcFocus(id) {
  const index = activeNpcs.findIndex((row) => row.id === id);
  if (index < 0) return false;
  resetFilters("npcs");
  openCards.add(id);
  visibleLimits.npcs = Math.max(
    pageSize,
    Math.ceil((index + 1) / pageSize) * pageSize,
  );
  return true;
}

function resetFilters(mode) {
  Object.assign(filtersByMode[mode], {
    query: "",
    species: "all",
    personality: "all",
    gender: "all",
    hobby: "all",
    birthdayMonth: "all",
    category: "all",
    metStatus: "all",
    photoStatus: "all",
  });
}

function syncFilterControls(mode) {
  const filters = filtersByMode[mode];
  const query = document.querySelector("#character-query");
  if (query) query.value = filters.query;
  for (const select of document.querySelectorAll("[data-character-filter]")) {
    select.value = filters[select.dataset.characterFilter];
  }
  for (const button of document.querySelectorAll("[data-character-status]")) {
    const track = button.dataset.characterStatus;
    const status = track === "met" ? filters.metStatus : filters.photoStatus;
    button.dataset.status = status;
    button.querySelector("span").textContent = labels[track][status];
    button.setAttribute(
      "aria-label",
      `${track === "met" ? "相遇" : "照片"}状态：${labels[track][status]}，点击切换`,
    );
  }
}

function resetVisibleLimit(mode) {
  visibleLimits[mode] = pageSize;
}

export function mountVillagers(mode = mountedMode, focusNpcId = "") {
  const root = document.querySelector("#islanders");
  if (!root || mode === "flow") return;
  mountedMode = mode;
  const focusedNpc = mode === "npcs" && focusNpcId
    ? prepareNpcFocus(focusNpcId)
    : false;
  const filters = filtersByMode[mode];
  refresh();
  syncFilterControls(mode);

  if (focusedNpc) {
    const card = root.querySelector(
      `[data-character-id="${focusNpcId}"]`,
    );
    if (card) {
      card.classList.add("is-focused");
      requestAnimationFrame(() => {
        card.scrollIntoView({ block: "center" });
        card.focus({ preventScroll: true });
      });
    }
  }

  document.querySelector("#character-query").addEventListener("input", (event) => {
    filters.query = event.target.value;
    resetVisibleLimit(mode);
    refresh();
  });

  root.addEventListener("change", (event) => {
    const progressTrack = event.target.dataset.progressTrack;
    if (progressTrack) {
      const id = event.target.dataset.characterId;
      const group = modeGroup(mode);
      const checked = event.target.checked;
      const focusIndex = [
        ...root.querySelectorAll("[data-progress-track]"),
      ].indexOf(event.target);
      try {
        const latest = loadSave();
        save = saveArchive(toggleProgress(latest, progressTrack, group, id, checked));
        warning = "";
      } catch {
        warning = "浏览器未能保存角色进度，请检查网站存储权限。";
      }
      refresh();
      const candidates = root.querySelectorAll("[data-progress-track]");
      (
        root.querySelector(
          `[data-progress-track="${progressTrack}"][data-character-id="${id}"]`,
        ) ||
        candidates[Math.min(focusIndex, candidates.length - 1)] ||
        root.querySelector('[data-character-status="met"]')
      ).focus({ preventScroll: true });
      return;
    }

    const filter = event.target.dataset.characterFilter;
    if (!filter) return;
    filters[filter] = event.target.value;
    resetVisibleLimit(mode);
    refresh();
  });

  root.addEventListener("click", (event) => {
    const status = event.target.closest("[data-character-status]");
    if (status) {
      const track = status.dataset.characterStatus;
      const key = track === "met" ? "metStatus" : "photoStatus";
      const current = filters[key];
      filters[key] =
        orders[track][(orders[track].indexOf(current) + 1) % orders[track].length];
      resetVisibleLimit(mode);
      syncFilterControls(mode);
      refresh();
      status.focus({ preventScroll: true });
      return;
    }

    if (!event.target.closest("[data-reset-character-filters]")) return;
    resetFilters(mode);
    resetVisibleLimit(mode);
    syncFilterControls(mode);
    refresh();
    document.querySelector("#character-query").focus();
  });

  mountVillagerBackup({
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

