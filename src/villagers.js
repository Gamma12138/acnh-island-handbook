import "./villagers.css";
import {
  customSelect,
  setCustomSelectDisabled,
  setCustomSelectOptions,
  syncCustomSelect,
} from "./custom-select.js";
import { icon } from "./icons.js";
import {
  activeNpcs,
  archiveAbsentNpcs,
  archiveCameoNpcs,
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
import {
  eventRangesForBothHemispheres,
  formatRange,
  rangeContains,
  rangesIntersectMonth,
  resolveEventRanges,
} from "./event-calendar.js";
import {
  birthdaysInMonth,
  daysInMonth,
  isValidBirthday,
  loadPlayerBirthday,
  nextBirthday,
  savePlayerBirthday,
} from "./birthday.js";
import eventGuide from "./data/event-guide.json";
import npcAccess from "./data/npc-access.json";
import npcFlow from "./data/npc-flow.json";
import villagerFlow from "./data/villager-flow.json";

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
    archiveStatus: "all",
    platform: "all",
    game: "all",
    category: "all",
    metStatus: "all",
    photoStatus: "all",
  },
};

let save = emptySave();
let warning = "";
let mountedMode = "villagers";
let playerBirthday = loadPlayerBirthday();
const openCards = new Set();
const visibleLimits = {
  villagers: pageSize,
  npcs: pageSize,
  archive: pageSize,
};
const currentDate = new Date();
const currentYear = currentDate.getFullYear();
const currentMonth = currentDate.getMonth() + 1;
const eventFilters = {
  festivalMonth: "all",
  shoppingMonth: String(currentMonth),
  shoppingType: "all",
};
const birthdayFilters = {
  month: currentMonth,
};
const eventModeIds = [
  "events/festivals",
  "events/requests",
  "events/birthdays",
];
const shoppingItemsById = new Map(
  eventGuide.shoppingItems.map((item) => [item.id, item]),
);
const requestCount = eventGuide.requestGroups.reduce(
  (total, group) => total + group.requests.length,
  0,
);
const itemTypeLabels = {
  all: "全部",
  furniture: "家具",
  clothing: "服饰",
  interior: "室内",
  tool: "工具",
  other: "其他",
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
  return values.map((value) => ({
    value,
    label: labelMap[value] ?? value,
  }));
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
  return `<div class="character-filter"><span>${label}</span>${customSelect({
    value: current,
    options: [{ value: "all", label: allLabel }, ...options],
    ariaLabel: `${label}筛选`,
    className: "character-select",
    data: { "character-filter": name },
  })}</div>`;
}

function villageFilters(filters) {
  return `
    ${selectControl("种族", "species", uniqueOptions(villagers, "speciesEn", fieldLabels.speciesEn), filters.species, "全部种族")}
    ${selectControl("性格", "personality", uniqueOptions(villagers, "personalityEn", fieldLabels.personalityEn), filters.personality, "全部性格")}
    ${selectControl("性别", "gender", uniqueOptions(villagers, "genderEn", fieldLabels.genderEn), filters.gender, "全部性别")}
    ${selectControl("爱好", "hobby", uniqueOptions(villagers, "hobbyEn", fieldLabels.hobbyEn), filters.hobby, "全部爱好")}
    ${selectControl("生日月", "birthdayMonth", Array.from({ length: 12 }, (_, index) => ({ value: index + 1, label: `${index + 1} 月` })), filters.birthdayMonth, "全部月份")}
  `;
}

function npcFilters(filters) {
  const categories = [...new Set(activeNpcs.map((row) => row.category))].sort(
    (a, b) => a.localeCompare(b, "zh-CN"),
  );
  return selectControl(
    "职责",
    "category",
    categories.map((value) => ({ value, label: value })),
    filters.category,
    "全部职责",
  );
}

function archiveFilters(filters) {
  const platforms = [
    "Nintendo 64",
    "Nintendo GameCube",
    "Nintendo DS",
    "Wii",
    "Nintendo 3DS",
  ].filter((platform) =>
    archiveNpcs.some((row) =>
      row.functionalHistory.some((item) => item.platform === platform),
    ),
  );
  const games = [
    ...new Set(
      archiveNpcs.flatMap((row) =>
        row.functionalHistory.map((item) => item.game),
      ),
    ),
  ];
  return `
    ${selectControl(
      "本作状态",
      "archiveStatus",
      [
        { value: "amiibo-cameo", label: "可短暂重逢" },
        { value: "absent", label: "完全缺席" },
      ],
      filters.archiveStatus,
      "全部状态",
    )}
    ${selectControl(
      "主机",
      "platform",
      platforms.map((platform) => ({ value: platform, label: platform })),
      filters.platform,
      "全部主机",
    )}
    ${selectControl(
      "作品",
      "game",
      games.map((game) => ({ value: game, label: game })),
      filters.game,
      "全部作品",
    )}
  `;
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
      activeNpcs.find((row) => row.nameEn === "Mabel"),
      activeNpcs.find((row) => row.nameEn === "Brewster"),
      activeNpcs.find((row) => row.nameEn === "Lottie"),
    ];
  }
  if (mode === "flow/villagers") {
    return villagerFlow.heroVillagerIds.map((id) =>
      villagers.find((row) => row.id === id),
    ).filter(Boolean);
  }
  if (mode === "events/festivals") {
    return [
      activeNpcs.find((row) => row.nameEn === "Pavé"),
      activeNpcs.find((row) => row.nameEn === "Jack"),
      activeNpcs.find((row) => row.nameEn === "Jingle"),
    ];
  }
  if (mode === "events/requests") {
    return [
      activeNpcs.find((row) => row.nameEn === "Gulliver"),
      activeNpcs.find((row) => row.nameEn === "Wisp"),
      activeNpcs.find((row) => row.nameEn === "Pascal"),
    ];
  }
  if (mode === "events/birthdays") {
    return [
      villagers.find((row) => row.nameEn === "Raymond"),
      villagers.find((row) => row.nameEn === "Marshal"),
      villagers.find((row) => row.nameEn === "Dom"),
    ];
  }
  return [
    archiveNpcs.find((row) => row.nameEn === "Blanca"),
    archiveNpcs.find((row) => row.nameEn === "Farley"),
    archiveNpcs.find((row) => row.nameEn === "Serena"),
  ].filter(Boolean);
}

function isEventMode(mode) {
  return eventModeIds.includes(mode);
}

function isFlowMode(mode) {
  return mode === "flow" || mode === "flow/villagers";
}

function characterTabs(mode) {
  if (mode === "archive") {
    return `<a class="archive-return" href="#islanders/npcs">${icon("arrow", 15)}返回固定 NPC</a>`;
  }
  const eventActive = isEventMode(mode);
  const flowActive = isFlowMode(mode);
  return `<div class="character-tabs" role="tablist" aria-label="角色类别">
    <a role="tab" aria-selected="${mode === "villagers"}" aria-current="${mode === "villagers" ? "page" : "false"}" href="#islanders/villagers">${icon("users", 18)}岛民<small>${villagers.length}</small></a>
    <a role="tab" aria-selected="${mode === "npcs"}" aria-current="${mode === "npcs" ? "page" : "false"}" href="#islanders/npcs">${icon("user", 18)}固定 NPC<small>${activeNpcs.length}</small></a>
    <a role="tab" aria-selected="${flowActive}" aria-current="${flowActive ? "page" : "false"}" href="#islanders/flow/villagers">${icon("layers", 18)}解锁流程<small>2</small></a>
    <a class="character-tab-events" role="tab" aria-selected="${eventActive}" aria-current="${eventActive ? "page" : "false"}" href="#islanders/events/festivals">${icon("events", 18)}节日活动/NPC委托<small>${requestCount}</small></a>
  </div>`;
}

function hero(mode, filters) {
  const rows = isFlowMode(mode) || isEventMode(mode) ? [] : modeRows(mode);
  const group = isFlowMode(mode) || isEventMode(mode) ? "" : modeGroup(mode);
  const title =
    mode === "villagers"
      ? "岛民图鉴"
      : mode === "npcs"
        ? "固定 NPC 图鉴"
        : mode === "flow"
          ? "NPC 解锁流程"
          : mode === "flow/villagers"
            ? "岛民相处流程"
          : mode === "events/festivals"
            ? "节日活动"
            : mode === "events/requests"
              ? "NPC 委托"
              : mode === "events/birthdays"
                ? "生日日历"
          : "历代缺席 NPC 档案";
  const kicker =
    mode === "villagers"
      ? "ISLANDER FIELD NOTES"
      : mode === "npcs"
        ? "ISLAND SERVICE DIRECTORY"
        : mode === "flow"
          ? "ISLAND MILESTONES"
          : mode === "flow/villagers"
            ? "NEIGHBOR FRIENDSHIP ROUTE"
          : mode === "events/festivals"
            ? "ISLAND EVENT CALENDAR"
            : mode === "events/requests"
              ? "ISLAND REQUEST BOARD"
                : mode === "events/birthdays"
                  ? "ISLAND BIRTHDAY CALENDAR"
          : "LOST FRIENDS • LEGACY ARCHIVE";
  const copy =
    mode === "villagers"
      ? "从第一次打招呼到一张珍藏照片，记住每位曾在小岛停留的朋友"
      : mode === "npcs"
        ? "整理服务处、商店、活动与度假区里的熟悉面孔，记录你遇见过谁"
        : mode === "flow"
          ? "从服务处和博物馆出发，沿本体主线、免费更新与快乐家乐园 DLC 看懂谁会何时登场"
          : mode === "flow/villagers"
            ? "从初次搬入、每日问候和送礼开始，沿好感门槛一路理解岛民请求、专属互动与照片判定"
          : mode === "events/festivals"
            ? "按小岛日期查看重点节日，再把 Nook Shopping 的全年季节档期收进同一张活动日历"
            : mode === "events/requests"
              ? "把特殊来访、岛民日常、季节事件和度假区任务整理成可以照着完成的流程"
                : mode === "events/birthdays"
                  ? "记下你的生日，按月份找到每位岛民的生日，再提前准备一张生日贺卡或一份礼物"
          : "从 Nintendo 64 到 Nintendo 3DS，重看这些特殊角色曾经经营店铺、主持活动与提供服务的旧日身影";
  const progress =
    mode === "flow"
      ? `<span>${icon("layers", 16)}3 段路线</span><span>${icon("unlock", 16)}本体 → 免费更新 → DLC</span>`
      : mode === "flow/villagers"
        ? `<span>${icon("heart", 16)}${villagerFlow.phases.length} 个相处阶段</span><span>${icon("gift", 16)}30 点解锁送礼</span><span>${icon("camera", 16)}150 点开始有照片</span>`
      : mode === "events/festivals"
        ? `<span>${icon("calendar", 16)}${eventGuide.festivals.length} 个重点活动</span><span>${icon("gift", 16)}${eventGuide.shoppingEvents.length} 档季节商品</span><span>${icon("ticket", 16)}${currentYear} 年自动排期</span>`
        : mode === "events/requests"
          ? `<span>${icon("gift", 16)}${requestCount} 条委托流程</span><span>${icon("layers", 16)}${eventGuide.requestGroups.length} 类来源</span>`
          : mode === "events/birthdays"
            ? `<span>${icon("cake", 16)}${villagers.length} 位岛民</span><span>${icon("calendar", 16)}按月份查找</span><span>${icon("user", 16)}保存玩家生日</span>`
      : mode === "archive"
        ? `<span>${icon("users", 16)}${archiveCameoNpcs.length} 位可短暂重逢</span>
          <span>${icon("book", 16)}${archiveAbsentNpcs.length} 位仅存旧档</span>
          <span>${icon("users", 16)}已相遇 <strong id="met-total">${countProgress(save, "met", group)} / ${archiveCameoNpcs.length}</strong></span>
          <span>${icon("camera", 16)}已有照片 <strong id="photo-total">${countProgress(save, "photos", group)} / ${archiveCameoNpcs.length}</strong></span>`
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
      <span class="hero-postmark">${mode === "archive" ? "ARCHIVE" : mode === "flow" ? "ROUTE MAP" : mode === "flow/villagers" ? "FRIENDSHIP ROUTE" : mode === "events/birthdays" ? "BIRTHDAY BOARD" : isEventMode(mode) ? "EVENT BOARD" : "WELCOME"}</span>
      ${heroCards(mode)
        .map(
          (row, index) =>
            `<figure class="hero-portrait p${index + 1}"><img src="${assets}${row.icon}" alt="" width="320" height="320"><figcaption>${row.name}${mode === "flow/villagers" ? `<small>${escapeHtml(row.personality)}</small>` : ""}</figcaption></figure>`,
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
        : mode === "archive"
          ? archiveFilters(filters)
          : "";
  const placeholder =
    mode === "villagers"
      ? "中文名、英文名或口头禅"
      : mode === "archive"
        ? "名字、职责、主机或作品"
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
  if (location.includes("旅馆")) return "hotel";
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
    ${flowSecondaryTabs("flow")}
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

function flowSecondaryTabs(mode) {
  const tabs = [
    ["flow/villagers", "岛民相处", "heart", villagerFlow.phases.length],
    ["flow", "NPC 解锁", "layers", npcFlow.phases.length],
  ];
  const activeIndex = tabs.findIndex(([modeId]) => mode === modeId);
  return `<div class="flow-subtabs" role="tablist" aria-label="解锁流程类别" style="--tab-index:${activeIndex}">
    <span class="tab-indicator" aria-hidden="true"></span>${tabs.map(([modeId, label, iconName, count]) => {
      const active = mode === modeId;
      return `<a role="tab" aria-selected="${active}" ${active ? 'aria-current="page"' : ""} href="#islanders/${modeId}">${icon(iconName, 17)}<span>${label}</span><small>${count}</small></a>`;
    }).join("")}
  </div>`;
}

function villagerFlowPhase(phase) {
  return `<article class="villager-flow-phase phase-${escapeHtml(phase.id)}">
    <header>
      <span aria-hidden="true">${escapeHtml(phase.number)}</span>
      <div>
        <h3>${escapeHtml(phase.title)}</h3>
        <p>${escapeHtml(phase.summary)}</p>
      </div>
    </header>
    <ul>
      ${phase.steps
        .map(
          (step) => `<li><strong>${escapeHtml(step.title)}</strong><p>${escapeHtml(step.detail)}</p></li>`,
        )
        .join("")}
    </ul>
    <p class="villager-flow-case-note"><span>古乃欣</span>${escapeHtml(phase.caseNote)}</p>
  </article>`;
}

function villagerFlowCase(row) {
  if (!row) return "";
  return `<aside class="villager-flow-case" aria-labelledby="villager-flow-case-title">
    <figure>
      <img src="${assets}${escapeHtml(row.photo)}" alt="${escapeHtml(row.name)}的照片素材" width="640" height="640" loading="lazy" decoding="async">
      <figcaption>${icon("camera", 14)}关系走到照片阶段后，最终获得的就是这类居民照片</figcaption>
    </figure>
    <div class="villager-flow-case-copy">
      <span class="villager-flow-case-kicker">EXAMPLE NEIGHBOR</span>
      <h2 id="villager-flow-case-title">${escapeHtml(row.name)}<small lang="en">${escapeHtml(row.nameEn)}</small></h2>
      <p>${escapeHtml(row.personality)} · ${escapeHtml(row.hobby)} · ${escapeHtml(row.species)}</p>
      <dl>
        <div><dt>生日</dt><dd>${escapeHtml(row.birthday)}</dd></div>
        <div><dt>偏好颜色</dt><dd>${row.colors.map(escapeHtml).join(" / ")}</dd></div>
        <div><dt>偏好风格</dt><dd>${row.styles.map(escapeHtml).join(" / ")}</dd></div>
        <div><dt>喜欢的歌</dt><dd>${escapeHtml(row.favoriteSong)}</dd></div>
      </dl>
      <a href="#islanders/villagers">在岛民图鉴查看古乃欣 ${icon("arrow", 13)}</a>
    </div>
  </aside>`;
}

function villagerFlowPage() {
  const caseVillager = villagers.find((row) => row.id === villagerFlow.caseVillagerId);
  return `<section id="islanders" data-character-mode="flow/villagers" aria-labelledby="islanders-title">
    ${hero("flow/villagers")}
    ${flowSecondaryTabs("flow/villagers")}
    <div class="villager-flow-shell">
      <section class="villager-flow-lead" aria-labelledby="villager-flow-lead-title">
        <div class="villager-flow-lead-copy">
          <span>${icon("heart", 17)}RELATIONSHIP BASICS</span>
          <h2 id="villager-flow-lead-title">${escapeHtml(villagerFlow.intro.title)}</h2>
          <p>${escapeHtml(villagerFlow.intro.summary)}</p>
          <ol>
            ${villagerFlow.dailyRoutine
              .map(
                (item, index) => `<li><span aria-hidden="true">${String(index + 1).padStart(2, "0")}</span><div><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.detail)}</p></div></li>`,
              )
              .join("")}
          </ol>
        </div>
        ${villagerFlowCase(caseVillager)}
      </section>
      <section class="villager-flow-route" aria-labelledby="villager-flow-route-title">
        <header class="villager-flow-section-head">
          <div>
            <span>${icon("layers", 16)}FIVE PHASES</span>
            <h2 id="villager-flow-route-title">岛民从相识到照片的完整流程</h2>
          </div>
          <p>同一位岛民的好感独立计算。下面的例子以古乃欣说明，但礼物偏好需要按每位居民自己的资料调整</p>
        </header>
        <div class="villager-flow-board">
          ${villagerFlow.phases.map(villagerFlowPhase).join("")}
        </div>
      </section>
      <section class="villager-friendship-stages" aria-labelledby="villager-friendship-stages-title">
        <header class="villager-flow-section-head">
          <div>
            <span>${icon("unlock", 16)}FRIENDSHIP LEVELS</span>
            <h2 id="villager-friendship-stages-title">好感门槛与解锁互动</h2>
          </div>
          <p>好感范围是 0–255。照片从 150 点开始出现概率，255 点也不是保底</p>
        </header>
        <div class="villager-stage-track">
          ${villagerFlow.stages
            .map(
              (stage) => `<article><span>${escapeHtml(stage.score)}</span><small>${escapeHtml(stage.range)}</small><h3>${escapeHtml(stage.title)}</h3><p>${escapeHtml(stage.detail)}</p></article>`,
            )
            .join("")}
        </div>
      </section>
      <section class="villager-gift-guide" aria-labelledby="villager-gift-guide-title">
        <header class="villager-flow-section-head">
          <div>
            <span>${icon("gift", 16)}GIFT POINTS</span>
            <h2 id="villager-gift-guide-title">送礼好感度机制</h2>
          </div>
          <p>达到 30 点后每天送一次。基础分、包装和价值加成会相加，但无需把每日礼物变成昂贵收藏品消耗</p>
        </header>
        <div class="villager-gift-rules">
          ${villagerFlow.gifts
            .map(
              (gift) => `<article><div><h3>${escapeHtml(gift.label)}</h3><strong>${escapeHtml(gift.score)}</strong></div><p>${escapeHtml(gift.detail)}</p></article>`,
            )
            .join("")}
        </div>
        <aside class="villager-gift-caution">
          <div>
            <span>${icon("help", 17)}会降低好感的做法</span>
            <h3>不要用负面互动换进度</h3>
          </div>
          <ul>${villagerFlow.cautions.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
        </aside>
      </section>
      <section class="npc-flow-sources" aria-labelledby="villager-flow-sources-title">
        <div>
          <span>资料来源</span>
          <h2 id="villager-flow-sources-title">好感与搬入机制核对</h2>
        </div>
        <div class="npc-flow-source-links">
          ${villagerFlow.sources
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

function eventSecondaryTabs(mode) {
  const tabs = [
    ["events/festivals", "节日活动", "calendar", eventGuide.festivals.length + eventGuide.shoppingEvents.length],
    ["events/requests", "NPC 委托", "gift", requestCount],
    ["events/birthdays", "生日日历", "cake", villagers.length],
  ];
  const activeIndex = tabs.findIndex(([modeId]) => mode === modeId);
  return `<div class="event-subtabs" role="tablist" aria-label="节日活动、NPC 委托与生日日历" style="--tab-index:${activeIndex}">
    <span class="tab-indicator" aria-hidden="true"></span>${tabs.map(([modeId, label, iconName, count]) => {
      const active = mode === modeId;
      return `<a role="tab" aria-selected="${active}" ${active ? 'aria-current="page"' : ""} href="#islanders/${modeId}">${icon(iconName, 17)}<span>${label}</span><small>${count}</small></a>`;
    }).join("")}
  </div>`;
}

function eventMonthButtons(section, selected) {
  const buttons = [
    `<button type="button" data-event-month-filter="${section}" data-month="all" aria-pressed="${selected === "all"}">全年</button>`,
    ...Array.from(
      { length: 12 },
      (_, index) => index + 1,
    ).map(
      (month) =>
        `<button type="button" data-event-month-filter="${section}" data-month="${month}" aria-pressed="${selected === String(month)}" class="${month === currentMonth ? "is-current-month" : ""}">${month}月</button>`,
    ),
  ];
  return buttons.join("");
}

function itemTypeButtons(selected) {
  return Object.entries(itemTypeLabels)
    .map(
      ([type, label]) =>
        `<button type="button" data-event-type-filter="${type}" aria-pressed="${selected === type}">${label}</button>`,
    )
    .join("");
}

function birthdayMonthButtons(selected) {
  return Array.from({ length: 12 }, (_, index) => index + 1)
    .map(
      (month) =>
        `<button type="button" data-birthday-month="${month}" aria-pressed="${Number(selected) === month}" class="${month === currentMonth ? "is-current-month" : ""}">${month}月</button>`,
    )
    .join("");
}

function birthdayDayOptions(month) {
  if (!isValidBirthday(month, 1)) {
    return [{ value: "", label: "先选月份" }];
  }
  return [
    { value: "", label: "选择日期" },
    ...Array.from({ length: daysInMonth(Number(month)) }, (_, index) => ({
      value: index + 1,
      label: `${index + 1} 日`,
    })),
  ];
}

function birthdayStatusMarkup(birthday = playerBirthday) {
  if (!birthday) {
    return `<span class="birthday-status-icon">${icon("cake", 19)}</span><div><strong>你的生日</strong><p>选择月份和日期后，会在这里显示生日倒计时</p></div>`;
  }
  const upcoming = nextBirthday(birthday);
  const countdown =
    upcoming.daysRemaining === 0
      ? "今天就是你的生日"
      : upcoming.daysRemaining === 1
        ? "距离你的生日还有 1 天"
        : `距离你的生日还有 ${upcoming.daysRemaining} 天`;
  return `<span class="birthday-status-icon">${icon("cake", 19)}</span><div><strong>${birthday.month} 月 ${birthday.day} 日</strong><p>${countdown}</p></div>`;
}

function playerBirthdayPanel() {
  const month = playerBirthday?.month || "";
  const day = playerBirthday?.day || "";
  const monthSelect = customSelect({
    id: "player-birthday-month",
    value: month,
    options: [
      { value: "", label: "选择月份" },
      ...Array.from({ length: 12 }, (_, index) => ({
        value: index + 1,
        label: `${index + 1} 月`,
      })),
    ],
    ariaLabel: "生日月份",
    data: { "player-birthday-month": true },
  });
  const daySelect = customSelect({
    id: "player-birthday-day",
    value: day,
    options: birthdayDayOptions(month),
    ariaLabel: "生日日期",
    data: { "player-birthday-day": true },
    disabled: !month,
  });
  return `<section class="birthday-player-panel" aria-labelledby="player-birthday-title">
    <div class="birthday-panel-copy">
      <span>${icon("cake", 16)}我的生日</span>
      <h2 id="player-birthday-title">把生日放进岛历</h2>
      <p>生日数据只保存在当前浏览器，不会上传，也不会影响岛民相遇与照片进度</p>
    </div>
    <div class="birthday-inputs">
      <div class="birthday-field"><span>月份</span>${monthSelect}</div>
      <div class="birthday-field"><span>日期</span>${daySelect}</div>
      <button type="button" class="birthday-save" data-save-player-birthday>${icon("checked", 15)}保存生日</button>
    </div>
    <div class="birthday-player-status" id="birthday-player-status" aria-live="polite">${birthdayStatusMarkup()}</div>
  </section>`;
}

function birthdayPersonCard(row) {
  return `<article class="birthday-person" data-birthday-day="${row.birthdayDay}">
    <img src="${assets}${row.icon}" alt="" width="86" height="86" loading="lazy" decoding="async">
    <div>
      <span>${escapeHtml(row.species)} · ${escapeHtml(row.personality)}</span>
      <h3>${escapeHtml(row.name)}</h3>
      <p lang="en">${escapeHtml(row.nameEn)}</p>
    </div>
    <time datetime="--${String(row.birthdayMonth).padStart(2, "0")}-${String(row.birthdayDay).padStart(2, "0")}">${row.birthdayDay} 日</time>
  </article>`;
}

function playerBirthdayCard() {
  if (!playerBirthday || playerBirthday.month !== birthdayFilters.month) {
    return "";
  }
  return `<article class="birthday-person is-player">
    <span class="birthday-player-avatar">${icon("cake", 35)}</span>
    <div>
      <span>玩家</span>
      <h3>你的生日</h3>
      <p>生日当天会有岛民为你庆祝</p>
    </div>
    <time datetime="--${String(playerBirthday.month).padStart(2, "0")}-${String(playerBirthday.day).padStart(2, "0")}">${playerBirthday.day} 日</time>
  </article>`;
}

function birthdayCelebrationPanel() {
  return `<section class="birthday-celebration" aria-labelledby="birthday-celebration-title">
    <header>
      <span>${icon("cake", 18)}生日庆祝活动</span>
      <h2 id="birthday-celebration-title">同一天，两种不同的生日安排</h2>
      <p>公告板会在生日前 8 天提示，当天的广播也会再次提醒</p>
    </header>
    <div class="birthday-celebration-grid">
      <article class="birthday-route is-player">
        <h3>玩家生日</h3>
        <ol>
          <li><strong>出门赴约</strong><span>好感最高的岛民会在家门外迎接，并把你带去布置好的生日派对，另外两名岛民会一起参加</span></li>
          <li><strong>打纸杯蛋糕</strong><span>派对开始后击打生日皮纳塔，最多可以取得 10 个生日纸杯蛋糕</span></li>
          <li><strong>补领生日系列</strong><span>把纸杯蛋糕送给没有参加派对的岛民，可取得生日蛋糕、蜡烛、桌子、墙纸、地板、帽子或墨镜等物品</span></li>
          <li><strong>听 K.K. 演出</strong><span>K.K. 会在服务处外演出《K.K. 生日》；若当天有钓鱼大赛、捕虫大赛、感恩节等活动占用广场，则改到下一个可用日期</span></li>
        </ol>
      </article>
      <article class="birthday-route is-islander">
        <h3>岛民生日</h3>
        <ol>
          <li><strong>当天去家里拜访</strong><span>生日岛民会留在家中举办派对。两名岛民同日生日时，会在其中一人的家中一起庆祝</span></li>
          <li><strong>送一份包装礼物</strong><span>参加派对并送出非垃圾物品可以提升好感，包装后的礼物更合适</span></li>
          <li><strong>等待次日回礼</strong><span>离开后，生日岛民会在第二天寄来答谢礼物，同时推进里数印章「生日庆祝」的三个阶段</span></li>
        </ol>
      </article>
    </div>
    <footer>
      <div>
        <span>${icon("help", 15)}若生日当天有广场活动，K.K. 的生日演出会改到下一个可用日期</span>
        <span>${icon("calendar", 15)}若玩家与岛民同一天生日，公告板和晨间广播会同时提到双方</span>
      </div>
      <a href="https://nookipedia.com/wiki/Birthday" target="_blank" rel="noreferrer">Nookipedia: Birthday</a>
    </footer>
  </section>`;
}

function birthdayPageContent() {
  const month = birthdayFilters.month;
  const rows = birthdaysInMonth(villagers, month);
  const includesPlayer = playerBirthday?.month === month;
  return `<section class="birthday-section" aria-labelledby="birthday-list-title">
    ${birthdayCelebrationPanel()}
    ${playerBirthdayPanel()}
    <div class="event-section-head birthday-heading">
      <div>
        <h2 id="birthday-list-title">${month} 月出生的岛民</h2>
      </div>
      <p id="birthday-result-count" aria-live="polite">${rows.length} 位岛民${includesPlayer ? " · 含你的生日" : ""}</p>
    </div>
    <div class="event-month-strip birthday-month-strip" aria-label="岛民生日月份">${birthdayMonthButtons(month)}</div>
    <div class="birthday-grid">
      ${playerBirthdayCard()}
      ${rows.map(birthdayPersonCard).join("")}
    </div>
  </section>`;
}

function rangesText(ranges, referenceYear = currentYear) {
  return ranges
    .map((range) => formatRange(range.start, range.end, referenceYear))
    .join(" · ");
}

function eventDateMarkup(event) {
  const { northern, southern } = eventRangesForBothHemispheres(
    event,
    currentYear,
  );
  const northText = rangesText(northern);
  const southText = rangesText(southern);
  if (northText === southText) {
    return `<span class="event-date-value">${escapeHtml(northText)}</span>`;
  }
  return `<span class="event-date-hemisphere"><b>N</b>${escapeHtml(northText)}</span><span class="event-date-hemisphere"><b>S</b>${escapeHtml(southText)}</span>`;
}

function eventRangesForFilter(event) {
  const { northern, southern } = eventRangesForBothHemispheres(
    event,
    currentYear,
  );
  return [...northern, ...southern];
}

function eventStatus(event) {
  const ranges = eventRangesForFilter(event);
  if (ranges.some((range) => rangeContains(range, currentDate))) {
    return { className: "is-live", label: "进行中" };
  }
  if (
    ranges.some(
      (range) =>
        range.start.getFullYear() === currentYear &&
        range.start >= currentDate,
    )
  ) {
    return { className: "is-upcoming", label: "即将开始" };
  }
  return { className: "is-ended", label: "今年已结束" };
}

function eventPersonLinks(npcIds) {
  return npcIds
    .map((id) => {
      const row = npcsById.get(id);
      if (!row) return "";
      return `<a href="#islanders/npcs?npc=${encodeURIComponent(id)}" aria-label="查看${escapeHtml(row.name)}的 NPC 档案"><img src="${assets}${row.icon}" alt="" width="40" height="40" loading="lazy" decoding="async"><span>${escapeHtml(row.name)}</span></a>`;
    })
    .join("");
}

function festivalRecipeGuide(event) {
  const guide = event.recipeGuide;
  if (!guide) return "";
  return `<section class="festival-recipes" aria-label="${escapeHtml(event.name)}料理与升级食材">
    <header>
      <div>
        <h4>${icon("food", 16)}四道料理与隐藏食材</h4>
        <p>${escapeHtml(guide.intro)}</p>
      </div>
      <span>基础 → 隐藏 → 闪光升级</span>
    </header>
    <div class="festival-recipe-list">
      ${guide.recipes
        .map((recipe, index) => {
          const sameBase = recipe.baseNorth === recipe.baseSouth;
          return `<article class="festival-recipe-row">
            <span class="festival-recipe-index" aria-hidden="true">No. ${String(index + 1).padStart(2, "0")}</span>
            <div class="festival-recipe-art">
              <img src="${assets}${recipe.image}" alt="${escapeHtml(recipe.name)}料理图" width="72" height="72" loading="lazy" decoding="async">
            </div>
            <div class="festival-recipe-name">
              <h5>${escapeHtml(recipe.name)}</h5>
              <small>基础奖励 · ${escapeHtml(recipe.baseReward)}</small>
            </div>
            <div class="festival-recipe-detail">
              <div class="festival-recipe-base">
                <strong>基础食材</strong>
                ${
                  sameBase
                    ? `<p>${escapeHtml(recipe.baseNorth)}</p>`
                    : `<p><b>北</b>${escapeHtml(recipe.baseNorth)}</p><p><b>南</b>${escapeHtml(recipe.baseSouth)}</p>`
                }
              </div>
              <div class="festival-recipe-secret">
                <strong>升级食材</strong>
                <p>${icon("sparkle", 14)}${escapeHtml(recipe.secret)}</p>
                <small>升级奖励 · ${escapeHtml(recipe.secretReward)}</small>
              </div>
            </div>
          </article>`;
        })
        .join("")}
    </div>
    <ul class="festival-recipe-notes">
      ${guide.notes.map((note) => `<li>${escapeHtml(note)}</li>`).join("")}
    </ul>
  </section>`;
}

function festivalCard(event, index) {
  const status = eventStatus(event);
  const visiblyCurrent = rangesIntersectMonth(
    eventRangesForFilter(event),
    currentYear,
    currentMonth,
  );
  return `<article class="festival-card ${visiblyCurrent ? "is-this-month" : ""}" id="festival-${escapeHtml(event.id)}">
    <header class="festival-card-head">
      <span class="festival-index" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
      <div class="festival-identity">
        <span class="festival-tag">${escapeHtml(event.tag)}</span>
        <h3>${escapeHtml(event.name)}</h3>
        <p lang="en">${escapeHtml(event.nameEn)}</p>
      </div>
      <span class="festival-status ${status.className}">${status.label}</span>
    </header>
    <div class="festival-schedule">
      <span>${icon("calendar", 15)}${eventDateMarkup(event)}</span>
      <span>${icon("clock", 15)}${escapeHtml(event.time)}</span>
      <span>${icon("location", 15)}${escapeHtml(event.place)}</span>
    </div>
    <p class="festival-summary">${escapeHtml(event.summary)}</p>
    <div class="festival-people" aria-label="${escapeHtml(event.name)}主持或相关 NPC">
      ${eventPersonLinks(event.npcIds)}
    </div>
    <section class="festival-flow" aria-label="${escapeHtml(event.name)}参与流程">
      <div class="festival-flow-head">
        <h4>${icon("layers", 15)}参与流程</h4>
        <span>${event.steps.length} 步</span>
      </div>
      <ol>${event.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
    </section>
    ${
      event.tips?.length
        ? `<aside class="festival-tips" aria-label="${escapeHtml(event.name)}容易错过的细节">
      <div class="festival-tips-head">
        <h4>${icon("help", 15)}容易错过</h4>
      </div>
      <ul>${event.tips.map((tip) => `<li>${escapeHtml(tip)}</li>`).join("")}</ul>
    </aside>`
        : ""
    }
    ${event.recipeGuide ? festivalRecipeGuide(event) : ""}
  </article>`;
}

function festivalGrid() {
  const filtered = eventGuide.festivals.filter((event) => {
    if (eventFilters.festivalMonth === "all") return true;
    return rangesIntersectMonth(
      eventRangesForFilter(event),
      currentYear,
      Number(eventFilters.festivalMonth),
    );
  });
  return `<section class="festival-section" aria-labelledby="festival-focus-title">
    <div class="event-section-head">
      <div>
        <h2 id="festival-focus-title">重点活动</h2>
      </div>
      <p id="festival-focus-count" aria-live="polite">${eventFilters.festivalMonth === "all" ? `${filtered.length} 个活动` : `${eventFilters.festivalMonth} 月 ${filtered.length} 个活动`}</p>
    </div>
    <div class="event-month-strip" aria-label="节日月份筛选">${eventMonthButtons("festival", eventFilters.festivalMonth)}</div>
    ${
      filtered.length
        ? `<div class="festival-grid">${filtered.map(festivalCard).join("")}</div>`
        : `<div class="event-empty">${icon("calendar", 30)}<strong>这个月没有重点节日</strong><p>切换到全年，或查看下方 Nook Shopping 季节商品</p></div>`
    }
  </section>`;
}

function itemTypeName(item) {
  return itemTypeLabels[item.type] ?? item.type;
}

function shoppingEventCard(event) {
  const selectedType = eventFilters.shoppingType;
  const items = event.itemIds
    .map((id) => shoppingItemsById.get(id))
    .filter(Boolean)
    .filter((item) => selectedType === "all" || item.type === selectedType);
  const isCurrent = eventRangesForFilter(event).some((range) =>
    rangeContains(range, currentDate),
  );
  return `<article class="shopping-event ${isCurrent ? "is-live" : ""}">
    <header>
      <div>
        <h3>${escapeHtml(event.name)}</h3>
        <p lang="en">${escapeHtml(event.nameEn)}</p>
      </div>
      ${isCurrent ? '<span class="shopping-live">当期</span>' : ""}
    </header>
    <p class="shopping-date">${icon("calendar", 14)}${eventDateMarkup(event)}</p>
    <div class="shopping-items">
      ${items
        .map(
          (item) =>
            `<span title="${escapeHtml(item.name)}"><i>${icon(item.type === "clothing" ? "heart" : item.type === "interior" ? "home" : item.type === "tool" ? "ticket" : item.type === "other" ? "gift" : "food", 13)}</i>${escapeHtml(item.name)}<small>${itemTypeName(item)}</small></span>`,
        )
        .join("")}
    </div>
  </article>`;
}

function shoppingGrid() {
  const selectedMonth = eventFilters.shoppingMonth;
  const month = selectedMonth === "all" ? null : Number(selectedMonth);
  const selectedType = eventFilters.shoppingType;
  const filtered = eventGuide.shoppingEvents.filter((event) => {
    const inMonth =
      month === null ||
      rangesIntersectMonth(
        eventRangesForFilter(event),
        currentYear,
        month,
      );
    const hasType =
      selectedType === "all" ||
      event.itemIds.some(
        (id) => shoppingItemsById.get(id)?.type === selectedType,
      );
    return inMonth && hasType;
  });
  const visibleItems = new Set(
    filtered.flatMap((event) =>
      event.itemIds.filter(
        (id) =>
          selectedType === "all" ||
          shoppingItemsById.get(id)?.type === selectedType,
      ),
    ),
  );
  return `<section class="shopping-section" aria-labelledby="shopping-title">
    <div class="event-section-head">
      <div>
        <h2 id="shopping-title">季节商品档期</h2>
      </div>
      <p id="shopping-result-count" aria-live="polite">${month === null ? "全年" : `${month} 月`} · ${filtered.length} 档 · ${visibleItems.size} 件商品</p>
    </div>
    <div class="event-filter-panel">
      <div><strong>月份</strong><div class="event-month-strip">${eventMonthButtons("shopping", eventFilters.shoppingMonth)}</div></div>
      <div><strong>商品类型</strong><div class="event-type-strip">${itemTypeButtons(selectedType)}</div></div>
    </div>
    ${
      filtered.length
        ? `<div class="shopping-grid">${filtered.map(shoppingEventCard).join("")}</div>`
        : `<div class="event-empty">${icon("gift", 30)}<strong>没有符合筛选的商品</strong><p>换一个月份或商品类型再试</p></div>`
    }
  </section>`;
}

function eventSources(title = "活动与委托核对") {
  return `<section class="npc-flow-sources event-sources" aria-labelledby="event-sources-title">
    <div>
      <span>资料来源</span>
      <h2 id="event-sources-title">${escapeHtml(title)}</h2>
    </div>
    <div class="npc-flow-source-links">
      ${eventGuide.sources
        .map(
          (source) =>
            `<a href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">${escapeHtml(source.label)} ${icon("arrow", 13)}</a>`,
        )
        .join("")}
    </div>
  </section>`;
}

function festivalPageContent() {
  return `${festivalGrid()}${shoppingGrid()}${eventSources("节日日期与商品档期")}`;
}

function requestCard(request) {
  return `<details class="request-card">
    <summary>
      <span class="request-icon">${icon(request.id === "medicine" ? "heart" : request.id === "celeste-stars" ? "sparkle" : request.id === "snowboy" ? "gift" : "gift", 18)}</span>
      <span class="request-title"><strong>${escapeHtml(request.title)}</strong><small>${escapeHtml(request.trigger)}</small></span>
      <span class="request-reward">${escapeHtml(request.reward)}</span>
      <i class="chevron"></i>
    </summary>
    <div class="request-card-body">
      <div class="request-people">${eventPersonLinks(request.npcIds ?? [])}</div>
      <ol>${request.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
    </div>
  </details>`;
}

function requestsPageContent() {
  return `<div class="request-groups">
    ${eventGuide.requestGroups
      .map(
        (group) => `<section class="request-group" aria-labelledby="request-group-${escapeHtml(group.id)}">
          <header>
            <span>${escapeHtml(group.eyebrow)}</span>
            <div><h2 id="request-group-${escapeHtml(group.id)}">${escapeHtml(group.title)}</h2><p>${escapeHtml(group.summary)}</p></div>
          </header>
          <div class="request-list">${group.requests.map(requestCard).join("")}</div>
        </section>`,
      )
      .join("")}
  </div>${eventSources("NPC 委托条件说明")}`;
}

function eventGuidePage(mode) {
  const content =
    mode === "events/festivals"
      ? festivalPageContent()
      : mode === "events/birthdays"
        ? birthdayPageContent()
        : requestsPageContent();
  return `<section id="islanders" data-character-mode="${mode}" aria-labelledby="islanders-title">
    ${hero(mode)}
    <div class="event-guide-shell">
      ${eventSecondaryTabs(mode)}
      <div id="event-guide-content">${content}</div>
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
        <figure><img src="${assets}${row.house}" alt="${row.name}的房屋外观" width="720" height="720" loading="lazy" decoding="async"><figcaption>${icon("home", 14)}房屋外观</figcaption></figure>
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
      ${access.tip ? `<section class="npc-unlock-note" aria-label="${escapeHtml(access.tip.title)}">
        <span class="npc-unlock-icon">${icon("help", 16)}</span>
        <div><small>${escapeHtml(access.tip.title)}</small><p>${escapeHtml(access.tip.text)}</p></div>
      </section>` : ""}
      ${npcResidencyNote(row)}
    </div>
  </article>`;
}

function archiveStatusCopy(row) {
  return row.archiveStatus === "amiibo-cameo"
    ? "amiibo 客串"
    : "本作完全缺席";
}

function archiveCard(row, met, photo, lazy) {
  const open = openCards.has(row.id);
  const canTrackProgress = row.archiveStatus === "amiibo-cameo";
  const appearances = row.functionalHistory.map(
    (item) =>
      `<span class="archive-tag"><strong>${escapeHtml(item.platform)}</strong><span aria-hidden="true">·</span>${escapeHtml(item.game)}</span>`,
  );
  const history = row.functionalHistory
    .map(
      (item) => `<li>
        <span class="archive-history-platform">${escapeHtml(item.platform)}</span>
        <div>
          <strong>${escapeHtml(item.game)}</strong>
          <p>${escapeHtml(item.role)}</p>
        </div>
      </li>`,
    )
    .join("");
  return `<article class="character-card npc-card archive-card ${met ? "is-met" : ""} ${photo ? "has-photo" : ""}" data-character-id="${row.id}" tabindex="-1">
    <div class="character-card-head">
      <div class="character-portrait npc-portrait">
        <img src="${assets}${row.icon}" alt="${escapeHtml(row.name)}角色图" width="360" height="360" decoding="async" ${lazy ? 'loading="lazy"' : ""}>
        ${met ? `<span class="met-stamp">${icon("checked", 13)}相遇</span>` : ""}
      </div>
      <div class="character-identity">
        <div class="character-meta-row">
          <span class="character-kind archive-status ${canTrackProgress ? "is-cameo" : "is-absent"}">${archiveStatusCopy(row)}</span>
        </div>
        <h3>${escapeHtml(row.name)}</h3>
        ${row.nameEn === row.name ? "" : `<p lang="en">${escapeHtml(row.nameEn)}</p>`}
        <span class="birthday-chip">${icon("calendar", 13)}${row.birthday ?? "生日不明"}</span>
        <span class="archive-species">${escapeHtml(row.species)}</span>
      </div>
    </div>
    <dl class="character-facts npc-facts">
      ${fact("职责", escapeHtml(row.role), "user")}
      ${fact("本作现状", escapeHtml(row.currentStatus), "book")}
    </dl>
    <div class="archive-tags" aria-label="登场主机与代表作品">
      ${appearances.join("")}
    </div>
    <div class="character-toolbar">
      ${canTrackProgress ? `${progressControl(row, "met", met)}${progressControl(row, "photos", photo)}` : `<span class="archive-unavailable">${icon("help", 15)}本作无法相遇</span>`}
      <button class="character-detail-toggle" type="button" data-character-detail="${row.id}" aria-controls="detail-${row.id}" aria-expanded="${open}"><span data-detail-label>${open ? "收起" : "旧档"}</span> ${icon("down", 15)}</button>
    </div>
    <div class="character-detail npc-detail archive-detail" id="detail-${row.id}" ${open ? "" : "hidden"}>
      <figure class="npc-photo"><img src="${assets}${row.photo}" alt="${escapeHtml(row.name)}档案图" width="640" height="640" loading="lazy" decoding="async"><figcaption>${icon("book", 14)}${canTrackProgress && photo ? "照片已归档" : "旧日档案"}</figcaption></figure>
      <section class="archive-detail-copy">
        <div class="archive-current-status">
          <small>本作现状</small>
          <p>${escapeHtml(row.currentStatus)}</p>
        </div>
        <ol class="archive-history" aria-label="${escapeHtml(row.name)}实际功能年表">${history}</ol>
        <a class="archive-source" href="${escapeHtml(row.sourceUrls.profile)}" target="_blank" rel="noreferrer">${icon("arrow", 14)}查看角色资料与出处</a>
      </section>
    </div>
  </article>`;
}

function emptyState(mode) {
  return `<div class="character-empty"><span>${icon("search", 34)}</span><h3>没有符合条件的角色</h3><p>${mode === "archive" ? "换个名字、职责或作品，或放宽本作状态、主机和进度筛选。" : "换个关键词，或放宽相遇、照片和类别筛选。"}</p><button type="button" data-reset-character-filters>重置${mode === "villagers" ? "岛民" : mode === "npcs" ? "NPC" : "档案"}筛选</button></div>`;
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
  if (mode === "archive") {
    const groups = [
      {
        status: "amiibo-cameo",
        title: "仍能短暂重逢",
        copy: "通过 amiibo，可以在本作留下短暂相遇与照片记录",
      },
      {
        status: "absent",
        title: "只留在旧时光",
        copy: "这些角色没有进入本作，也不在可邀约名单中",
      },
    ];
    return groups
      .map((archiveGroup) => {
        const groupRows = rows.filter(
          (row) => row.archiveStatus === archiveGroup.status,
        );
        if (groupRows.length === 0) return "";
        return `<section class="archive-group" aria-labelledby="archive-group-${archiveGroup.status}">
          <div class="archive-group-heading">
            <div><span>${groupRows.length} 位</span><h3 id="archive-group-${archiveGroup.status}">${archiveGroup.title}</h3></div>
            <p>${archiveGroup.copy}</p>
          </div>
          <div class="character-grid">${groupRows
            .map((row, index) =>
              archiveCard(
                row,
                met.has(row.id),
                photos.has(row.id),
                index >= 2,
              ),
            )
            .join("")}</div>
        </section>`;
      })
      .join("");
  }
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
  const progressTotal =
    mode === "archive" ? archiveCameoNpcs.length : total;
  const met = progressSet(save, "met", group);
  const photos = progressSet(save, "photos", group);
  document.querySelector("#character-result-count").textContent =
    `匹配 ${rows.length} / ${total} 位 · 已展示 ${shownRows} · 已相遇 ${met.size} · 照片 ${photos.size}`;
  document.querySelector("#met-total").textContent =
    `${countProgress(save, "met", group)} / ${progressTotal}`;
  document.querySelector("#photo-total").textContent =
    `${countProgress(save, "photos", group)} / ${progressTotal}`;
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
        : "历代角色索引";
  updateResultSummary(mode, rows, shownRows.length);
  document.querySelector("#character-warning").textContent = warning;
  bindDetailButtons(results);
  observeMoreResults(mode);
}

export function villagersPage(mode = "villagers") {
  reloadSave();
  mountedMode = mode;
  if (mode === "flow") return npcFlowPage();
  if (mode === "flow/villagers") return villagerFlowPage();
  if (isEventMode(mode)) return eventGuidePage(mode);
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
    archiveStatus: "all",
    platform: "all",
    game: "all",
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
    syncCustomSelect(select);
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
  if (!root || isFlowMode(mode)) return;
  if (isEventMode(mode)) {
    if (mode === "events/birthdays") {
      root.addEventListener("change", (event) => {
        if (!event.target.matches("[data-player-birthday-month]")) return;
        const month = Number(event.target.value);
        const daySelect = root.querySelector("[data-player-birthday-day]");
        if (!daySelect) return;
        const previousDay = daySelect.value;
        const selectedDay =
          isValidBirthday(month, 1) &&
          Number(previousDay) > 0 &&
          Number(previousDay) <= daysInMonth(month)
            ? previousDay
            : "";
        setCustomSelectOptions(
          daySelect,
          birthdayDayOptions(month),
          selectedDay,
        );
        setCustomSelectDisabled(daySelect, !isValidBirthday(month, 1));
      });
      root.addEventListener("click", (event) => {
        const saveButton = event.target.closest("[data-save-player-birthday]");
        if (saveButton) {
          const month = root.querySelector("[data-player-birthday-month]")?.value;
          const day = root.querySelector("[data-player-birthday-day]")?.value;
          if (!isValidBirthday(month, day)) {
            const status = root.querySelector("#birthday-player-status");
            if (status) {
              status.innerHTML = `<span class="birthday-status-icon">${icon("cake", 19)}</span><div><strong>还差一点</strong><p>请同时选择生日月份和日期</p></div>`;
            }
            return;
          }
          playerBirthday = savePlayerBirthday({ month, day });
          birthdayFilters.month = playerBirthday.month;
          const content = root.querySelector("#event-guide-content");
          content.innerHTML = birthdayPageContent();
          root
            .querySelector(`[data-birthday-month="${birthdayFilters.month}"]`)
            ?.focus({ preventScroll: true });
          return;
        }
        const monthButton = event.target.closest("[data-birthday-month]");
        if (monthButton) {
          birthdayFilters.month = Number(monthButton.dataset.birthdayMonth);
          const content = root.querySelector("#event-guide-content");
          content.innerHTML = birthdayPageContent();
          root
            .querySelector(`[data-birthday-month="${birthdayFilters.month}"]`)
            ?.focus({ preventScroll: true });
        }
      });
      return;
    }
    if (mode !== "events/festivals") return;
    root.addEventListener("click", (event) => {
      const monthButton = event.target.closest("[data-event-month-filter]");
      if (monthButton) {
        const section = monthButton.dataset.eventMonthFilter;
        eventFilters[
          section === "festival" ? "festivalMonth" : "shoppingMonth"
        ] = monthButton.dataset.month;
        const content = root.querySelector("#event-guide-content");
        content.innerHTML = festivalPageContent();
        const focusSelector = `[data-event-month-filter="${section}"][data-month="${monthButton.dataset.month}"]`;
        root.querySelector(focusSelector)?.focus({ preventScroll: true });
        return;
      }
      const typeButton = event.target.closest("[data-event-type-filter]");
      if (typeButton) {
        eventFilters.shoppingType = typeButton.dataset.eventTypeFilter;
        const content = root.querySelector("#event-guide-content");
        content.innerHTML = festivalPageContent();
        root
          .querySelector(
            `[data-event-type-filter="${eventFilters.shoppingType}"]`,
          )
          ?.focus({ preventScroll: true });
      }
    });
    return;
  }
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
  if (document.querySelector("#vue-page")) return;
  if (event.key === storageKey || event.key === null) {
    reloadSave();
    refresh();
  }
});

