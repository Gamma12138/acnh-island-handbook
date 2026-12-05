import "./style.css";
import "./custom-select.css";
import {
  flowers,
  colors,
  flowerName,
  routeNodes,
  sourceColor,
} from "./data/flowers.js";
import { customSelect, installCustomSelects } from "./custom-select.js";
import { alleleFormula, calculate, crossGenes, phenotype, resolveSource, variants } from "./genetics.js";
import { icon } from "./icons.js";

installCustomSelects();

const assets = import.meta.env.BASE_URL + "assets/";
const state = {
  sp: "rose",
  target: "blue",
  view: "routes",
  islanderTab: "villagers",
  npcFocus: "",
  a: "seed:white",
  b: "seed:white",
};
const app = document.querySelector("#app");
const museumViews = new Set(["art", "museum", "fossils"]);
const pageLoaders = {
  museum: () => import("./catalog.js"),
  art: () => import("./art.js"),
  fossils: () => import("./fossils.js"),
  songs: () => import("./music.js"),
  islanders: () => import("./villagers.js"),
  npcArchive: () => import("./villagers.js"),
};
const vuePageLoaders = {
  cooking: () => import("./pages/CookingPage.vue"),
  cookingIngredients: () => import("./pages/CookingIngredientsPage.vue"),
  islanders: () => import("./pages/VillagersPage.vue"),
  npcArchive: () => import("./pages/VillagersPage.vue"),
};
let vueApp = null;

function unmountVuePage() {
  if (!vueApp) return;
  vueApp.unmount();
  vueApp = null;
}
const loadedPageModules = new Map();
const pageModulePromises = new Map();
const img = (sp, c, cls = "") =>
  `<img class="${cls}" src="${assets}flowers/${sp}-${c}.webp" alt="" draggable="false">`;
const art = (file, cls = "") =>
  `<img class="${cls}" src="${assets}${file}.webp" alt="" draggable="false">`;
const dot = (color) =>
  `<i class="color-dot" style="--dot:${colors[color][1]}"></i>`;
const pct = (n) => Number((100 * n).toFixed(6)).toString() + "%";
const rangeText = (v) =>
  v.min === v.max ? pct(v.max) : pct(v.min) + "–" + pct(v.max);
const getOrder = () => routeNodes(state.sp, state.target);

function packet(sp, color, label, cls) {
  return `<div class="packet ${cls}"><div class="crimp"></div><div class="packet-label">${label}</div>${img(sp, color)}<div class="packet-bottom">✧ &nbsp; SEEDS &nbsp; ✧</div></div>`;
}
function hero() {
  if (state.view === "calculator") {
    return `<section class="calculator-intro"><h1>配种计算器</h1><p>选择两株亲本，查看后代的花色、基因型和概率</p></section>`;
  }
  return `<section class="hero"><div class="hero-copy">
    <span class="hero-kicker">ISLAND BOTANICAL NOTES</span>
    <h1>花卉培育手册</h1><p>选好目标花色，从种子开始，一步一步配出你想种的花</p></div>
    <div class="hero-art" aria-hidden="true"><b class="spark s1">✦</b><b class="spark s2">✧</b>
    ${packet("rose", "pink", "ROSES", "rose-packet")}${packet("hyacinth", "blue", "HYACINTHS", "blue-packet")}
    ${packet("tulip", "yellow", "TULIPS", "yellow-packet")}
    <div class="hero-stamp">${icon("sprout", 32)}</div></div></section>`;
}
function header() {
  return `<header class="site-header"><div class="header-inner"><a class="brand" href="#routes" data-home><span class="brandmark">${icon("leaf", 29)}</span><span>动森岛屿手册<small>ISLAND HANDBOOK</small></span></a>
  <nav aria-label="主导航"><a href="#routes" ${["routes", "calculator"].includes(state.view) ? 'aria-current="page"' : ""}>${icon("sprout", 17)}花卉培育</a><a href="#art" ${museumViews.has(state.view) ? 'aria-current="page"' : ""}>${icon("museum",17)}博物馆收集</a><a href="#islanders" ${["islanders", "npcArchive"].includes(state.view) ? 'aria-current="page"' : ""}>${icon("users",17)}岛民与 NPC</a><a href="#songs" ${state.view === "songs" ? 'aria-current="page"' : ""}>${icon("music",17)}K.K. 唱片</a><a href="#cooking" ${["cooking", "cookingIngredients"].includes(state.view) ? 'aria-current="page"' : ""}>${icon("food",17)}料理</a></nav>
  ${state.view === "songs" ? `<button data-music-backup class="help">${icon("music", 16)}<span>唱片存档</span></button>` : ["cooking", "cookingIngredients"].includes(state.view) ? "" : ["islanders", "npcArchive"].includes(state.view) ? `<button data-villager-backup class="help">${icon("users", 16)}<span>岛民存档</span></button>` : museumViews.has(state.view) ? `<button data-backup class="help">${icon("museum", 16)}<span>博物馆存档</span></button>` : `<button data-guide class="help">${icon("book", 16)}<span>培育指南</span></button>`}</div></header>`;
}
function museumTabs() {
  const tabs = [
    ["art", "艺术品", "art"],
    ["museum", "生物图鉴", "book"],
    ["fossils", "化石", "fossil"],
  ];
  const activeIndex = tabs.findIndex(([view]) => state.view === view);
  return `<div class="museum-tabs" role="tablist" aria-label="博物馆收集" style="--tab-index:${activeIndex}">
    <span class="tab-indicator" aria-hidden="true"></span>${tabs
    .map(([view, label, iconName]) => {
      const active = state.view === view;
      return `<a role="tab" href="#${view}" aria-selected="${active}" ${active ? 'aria-current="page"' : ""}>${icon(iconName, 17)}<span>${label}</span></a>`;
    })
    .join("")}</div>`;
}
function selection() {
  const { sp, target, view } = state;
  return `<section class="selector" aria-label="选择花种与花色"><h2>${icon("sprout")}选择花种</h2><div class="species-list">${Object.entries(
    flowers,
  )
    .map(
      ([id, s]) =>
        `<button data-species="${id}" aria-pressed="${sp === id}">${img(id, s.icon)}<span>${s.name}</span></button>`,
    )
    .join("")}</div>
  <div class="targets"><strong>${view === "routes" ? "目标花色" : "参考路线"}</strong><div>${flowers[sp].targets.map((c) => `<button aria-pressed="${target === c}" style="--chip:${colors[c][1]}" data-target="${c}">${dot(c)}${colors[c][0]}色</button>`).join("")}</div></div></section>`;
}
function titleBlock(title, action = "") {
  return `<div class="section-title"><h2>${title}</h2>${action}</div>`;
}
function plant(sp, color, name, note) {
  return `<div class="plant">${img(sp, color)}<strong>${name}</strong><small>${note}</small></div>`;
}
function sourceLabel(id, order) {
  return id.startsWith("seed:")
    ? "商店种子"
    : "来自步骤 " + (order.indexOf(id) + 1);
}
function geneLabel(gene) {
  return `<code>${alleleFormula(gene)}</code> <small>（${gene}）</small>`;
}

function poolLabel(pool) {
  const entries = Object.entries(pool);
  return entries.map(([gene, weight]) =>
    `<span>${geneLabel(gene)}${entries.length > 1 ? " · " + pct(weight) : ""}</span>`
  ).join("");
}

function routeFormula(sp, id, result) {
  const { parents, color } = flowers[sp].nodes[id];
  const [left, right] = parents.map(parent => resolveSource(sp, parent));
  const targets = Object.entries(result.genes).filter(([g]) => phenotype[sp][g] === color);
  const loci = [...Object.keys(left)[0]].map((_, i) => "ABCD"[i]);
  function matrixRow(label, gene, share, isTarget = false) {
    const cells = alleleFormula(gene).split(" ").map((pair, i) =>
      `<td><code class="allele-pair locus-${loci[i]}">${pair}</code></td>`
    ).join("");
    return `<tr class="${isTarget ? "target-gene" : ""}"><th scope="row">${label}<small>${gene}</small></th>${cells}<td class="gene-share">${share}</td></tr>`;
  }
  const parentsHTML = [left, right].map((pool, i) =>
    `<tbody>${Object.entries(pool).map(([gene, weight]) =>
      matrixRow(i ? "亲本 B" : "亲本 A", gene, pct(weight))
    ).join("")}</tbody>`
  ).join("");
  const [a] = Object.keys(left), [b] = Object.keys(right);
  let breakdown = "";
  if (Object.keys(left).length === 1 && Object.keys(right).length === 1 && targets.length === 1) {
    const [target, chance] = targets[0];
    const factors = [...target].map((digit,i) => crossGenes(a[i], b[i])[digit]);
    const fraction = p => p === 1 ? "1" : "1/" + (1 / p);
    breakdown = `<tfoot><tr><th scope="row">同时命中</th>${factors.map(p => `<td>${fraction(p)}</td>`).join("")}<td class="gene-share">${fraction(chance.max)}</td></tr></tfoot>`;
  }
  const outcomes = targets.map(([g, chance]) =>
    matrixRow(flowerName(sp, color), g, pct(chance.max), true)
  ).join("");
  return `<details class="formula"><summary><span class="formula-icon" aria-hidden="true">ƒ</span>查看基因公式<i class="chevron"></i></summary>
    <div class="formula-sheet"><table class="gene-matrix" aria-label="${flowerName(sp,color)}亲本和后代的基因公式">
    <thead><tr><th scope="col">基因型</th>${loci.map(locus => `<th scope="col">${locus}</th>`).join("")}<th scope="col">概率</th></tr></thead>
    ${parentsHTML}<tbody>${outcomes}</tbody>${breakdown}</table>
    <p class="formula-key">亲本栏显示该株携带这组基因的概率。后代栏按一次成功杂交计算。</p></div></details>`;
}
function step(id, index, order) {
  const { sp } = state,
    node = flowers[sp].nodes[id];
  const [a, b] = node.parents,
    c = node.color,
    name = flowerName(sp, c);
  const result = calculate(sp, a, b);
  const odds = result.colors[c].max;
  const last = index === order.length - 1 && state.target !== "gold";
  const parent = (p) =>
    plant(
      sp,
      sourceColor(sp, p),
      flowerName(sp, sourceColor(sp, p)),
      sourceLabel(p, order),
    );
  return `<article class="step-card"><div class="step-heading"><span class="step-num">${String(index + 1).padStart(2, "0")}</span><h3>培育${name}</h3><span class="odds">${pct(odds)}</span></div>
  <div class="equation">${parent(a)}<b>×</b>${parent(b)}<b>${icon("arrow", 23)}</b><div class="outcome">${plant(sp, c, name, last ? "目标花色" : "留作下一步亲本")}</div></div>
  ${routeFormula(sp, id, result)}
  <div class="step-foot"><span>${last ? "保留新长出的" + name : "移出并保留新长出的" + name}</span><button data-use="${id}">${icon("calc", 15)}用这对亲本试算</button></div></article>`;
}
function notes() {
  return `<aside class="notes"><span class="tape" aria-hidden="true"></span><div class="note-title">${icon("book", 21)}花圃笔记</div>
  <div class="garden-diagram" aria-label="示例布局：两株花相邻，四周留出空地"><div class="plot">${Array.from({ length: 12 }, (_, i) => `<i>${[5, 6].includes(i) ? img(state.sp, flowers[state.sp].icon) : ""}</i>`).join("")}</div></div>
  <h3>给新花留一格空地</h3><p>让两株亲本相邻种植，周围留出空地。与其他同种花隔开，方便确认后代的来源。</p><button data-guide>查看培育指南 ${icon("book", 15)}</button></aside>`;
}
function goldCard(index) {
  return `<article class="step-card"><div class="step-heading"><span class="step-num">0${index}</span><h3>用金色浇花壶浇黑玫瑰</h3></div><div class="gold-how">${art("gold-can")}${icon("arrow")}${img("rose", "gold")}<p>面向黑玫瑰，让它位于浇水范围的中心格。带有金色浇水标记的黑玫瑰触发繁殖时，有 50% 机会长出金玫瑰。产出金玫瑰后需要重新标记。</p></div></article>`;
}
function routes() {
  const { sp, target } = state,
    order = getOrder(),
    name = flowerName(sp, target);
  return `<div class="work-area"><section>${titleBlock("培育路线", `<button class="section-action" data-open-calculator>${icon("calc", 16)}配种计算器</button>`)}
    <div class="route-top"><div class="target-portrait" style="--tint:${colors[target][1]}">${img(sp, target)}</div>
    <div><h3>${name}</h3><p>${sp === "rose" && target === "blue" ? "Asteriation 四步法" : "从商店种子开始"}<i>·</i>共 ${order.length + Number(target === "gold")} 步</p></div>
    <span class="route-tag">${icon("sprout", 15)}${flowers[sp].name}</span></div>
    ${order.map((id, i) => step(id, i, order)).join("")}${target === "gold" ? goldCard(order.length + 1) : ""}
    <p class="prob-note">步骤中的概率指两株亲本成功杂交一次后，得到目标花色的机会。</p></section>${notes()}</div>`;
}
function parentOptions() {
  const { sp } = state,
    s = flowers[sp],
    order = getOrder();
  const group = (name, arr) =>
    ({
      label: name,
      options: arr.map(([value, label]) => ({ value, label })),
    });
  return [
    group(
      "商店种子",
      Object.keys(s.seeds).map((c) => [
        "seed:" + c,
        flowerName(sp, c) + " · 种子",
      ]),
    ),
    group(
      "当前路线的后代",
      order.map((id, i) => [
        id,
        `第 ${i + 1} 步 · ${flowerName(sp, s.nodes[id].color)}`,
      ]),
    ),
    group(
      "来源未知",
      Object.keys(colors)
        .filter((c) => Object.values(phenotype[sp]).includes(c))
        .map((c) => ["unknown:" + c, flowerName(sp, c) + " · 来源未知"]),
    ),
    group(
      "已知基因型",
      Object.entries(phenotype[sp])
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([g, c]) => ["gene:" + g, alleleFormula(g) + " · " + g + " · " + flowerName(sp, c)]),
    ),
  ];
}
function selectedColor(id) {
  if (id.startsWith("gene:")) return phenotype[state.sp][id.slice(5)];
  if (id.startsWith("unknown:")) return id.slice(8);
  return sourceColor(state.sp, id);
}
function calculator() {
  const { sp, a, b } = state,
    result = calculate(sp, a, b);
  const parent = (id, side) => {
    const pools = variants(sp, id);
    const caption = pools.length === 1 ? poolLabel(pools[0]) : `来源未知 · ${pools.length} 种可能基因型`;
    const control = customSelect({
      value: id,
      options: parentOptions(),
      ariaLabel: `亲本 ${side.toUpperCase()}`,
      className: "parent-select",
      data: { parent: side },
    });
    return `<div class="parent-input">${img(sp, selectedColor(id))}<div class="parent-copy"><span>亲本 ${side.toUpperCase()}</span>${control}<small class="parent-genes">${caption}</small></div></div>`;
  };
  const rows = Object.entries(result.colors)
    .sort((a, b) => b[1].max - a[1].max)
    .map(([c, v]) => {
      const genes = Object.entries(result.genes)
        .filter(([g]) => phenotype[sp][g] === c)
        .sort(([a], [b]) => a.localeCompare(b));
      return `<details class="result"><summary>${img(sp, c)}<strong>${flowerName(sp, c)}</strong><span>${rangeText(v)}</span><i class="chevron"></i><i aria-hidden="true" class="odds-track" style="--min:${pct(v.min)};--max:${pct(v.max)};--hue:${colors[c][1]}"></i></summary><div class="gene-list">${genes.map(([g, r]) => `<div><span>${geneLabel(g)}</span><span>${rangeText(r)}</span></div>`).join("")}</div></details>`;
    })
    .join("");
  return `<div class="work-area"><section>${titleBlock("亲本配对")}<div class="calc-card"><div class="parents">${parent(a, "a")}<b>×</b>${parent(b, "b")}</div>
  <div class="calc-actions"><button data-swap>${icon("shuffle", 16)}交换亲本</button><button data-view-route>${icon("layers", 16)}查看当前路线</button></div>
  <h3>后代花色</h3><p class="result-help">成功杂交一次后的概率，点开花色可查看基因型。</p>
  ${result.uncertain ? '<p class="range-note">来源未知的亲本可能携带不同基因。范围表示各组合的最低与最高概率。</p>' : ""}${rows}</div></section>${notes()}</div>`;
}
function guide() {
  return `<dialog aria-labelledby="guide-title"><div class="dialog-head"><h2 id="guide-title">培育指南</h2><button data-dismiss aria-label="关闭指南">${icon("close")}</button></div>
    <details class="guide-topic" open><summary>从种子袋开始<i class="chevron"></i></summary><div><p>商店种子有固定的基因型。两株颜色一样的花可能携带不同基因，按路线保留指定步骤的新花。</p></div></details>
<details class="guide-topic"><summary>怎样读 AA、Aa、aa？<i class="chevron"></i></summary><div><p>每个位点有两个等位基因。杂交时，两株亲本各随机传下一个。以 Aa × Aa 为例，方格里四种配对机会相同：</p>
    <table class="punnett"><caption>Aa × Aa 的遗传方格</caption><thead><tr><th scope="col">配子</th><th scope="col">A</th><th scope="col">a</th></tr></thead>
    <tbody><tr><th scope="row">A</th><td>AA</td><td>Aa</td></tr><tr><th scope="row">a</th><td>Aa</td><td>aa</td></tr></tbody></table>
    <p>所以 AA、Aa、aa 的概率分别是 ¼、½、¼。若两株都是 Aa Bb，要得到 AA BB，两个位点必须同时命中，概率为 ¼ × ¼ = 1/16。</p>
    <p>本手册用 A、B、C 依次表示游戏的前三个位点，玫瑰另有第四个位点 D。数字 0、1、2 表示这一对里有几个大写字母，例如 1110 写成 Aa Bb Cc dd。花色要由该花种的整组基因查表确定。</p></div></details>
<details class="guide-topic"><summary>成对种植，每天浇水<i class="chevron"></i></summary><div><p>将两株同种花相邻放置，与其他同种花隔开，周围至少留一个可生长的空格。进入花苞期后，浇水或下雨都能让花在次日有机会繁殖。</p></div></details>
<details class="guide-topic"><summary>区分杂交和克隆<i class="chevron"></i></summary><div><p>单株也可能繁殖出基因相同的克隆花。若两株亲本来自同一步骤，路线概率按分别培育的两株计算。只有在基因型已经确定时，用它的克隆株配对才一定得到同样的概率。</p></div></details>
<details class="guide-topic"><summary>读懂概率<i class="chevron"></i></summary><div><p>路线给出一次成功杂交的结果分布。每天是否长出新花还受浇水等条件影响。计算器默认按普通杂交计算，金玫瑰的特殊条件请看金色路线。</p></div></details>
    <div class="references"><a href="https://aiterusawato.github.io/satogu/acnh/flowers/advanced.html" target="_blank" rel="noreferrer">花卉繁殖研究 ↗</a><a href="https://yuexr.github.io/acnh/bluerose.html" target="_blank" rel="noreferrer">蓝玫瑰路线来源 ↗</a></div></dialog>`;
}
const secondaryTabs = ".museum-tabs, .event-subtabs, .flow-subtabs, .cooking-tabs";
let renderedPage;
let renderRequest = 0;

function pageFrame(view, content, loading = false) {
  return (
    header() +
    `<main${loading ? ' aria-busy="true"' : ""}>${museumViews.has(view) ? museumTabs() : ""}${content}</main>` +
    `<footer class="site-footer"><span>${icon("leaf", 15)}动森岛屿手册</span><small>游戏素材 © Nintendo · 玩家制作</small></footer>` +
    (["routes", "calculator"].includes(view) && !loading ? guide() : "")
  );
}

function loadingPage() {
  return `<section class="route-status" role="status" aria-live="polite">
    <span class="route-status-mark" aria-hidden="true"></span>
    <div><strong>正在加载页面</strong><p>首次进入时会载入该页面需要的数据</p></div>
  </section>`;
}

function failedPage() {
  return `<section class="route-status route-status-error" role="alert">
    <span class="route-status-mark" aria-hidden="true">!</span>
    <div><strong>页面加载失败</strong><p>网络连接可能中断，请重新加载后再试</p><button type="button" data-route-reload>重新加载页面</button></div>
  </section>`;
}

function loadPageModule(view) {
  if (!pageLoaders[view]) return null;
  if (!pageModulePromises.has(view)) {
    const pending = pageLoaders[view]()
      .then((module) => {
        loadedPageModules.set(view, module);
        return module;
      })
      .catch((error) => {
        pageModulePromises.delete(view);
        throw error;
      });
    pageModulePromises.set(view, pending);
  }
  return pageModulePromises.get(view);
}

function pageContent(module, view, islanderTab) {
  if (view === "museum") return module.museumPage();
  if (view === "art") return module.artPage();
  if (view === "fossils") return module.fossilPage();
  if (view === "islanders") return module.villagersPage(islanderTab);
  if (view === "npcArchive") return module.villagersPage("archive");
  if (view === "songs") return module.musicPage();
  return hero() + selection() + (view === "routes" ? routes() : calculator());
}

function mountPage(module, view, islanderTab, npcFocus) {
  if (view === "museum") module.mountMuseum();
  if (view === "art") module.mountArt();
  if (view === "fossils") module.mountFossils();
  if (view === "islanders") module.mountVillagers(islanderTab, npcFocus);
  if (view === "npcArchive") module.mountVillagers("archive");
  if (view === "songs") module.mountMusic();
}

async function renderVuePage(view, request, restoreTabFocus = false, props = {}) {
  app.innerHTML = pageFrame(view, loadingPage(), true);
  let component;
  try {
    const [runtime, module] = await Promise.all([
      import("vue"),
      vuePageLoaders[view](),
    ]);
    if (request !== renderRequest) return;
    component = module.default;
    app.innerHTML = pageFrame(view, '<div id="vue-page"></div>');
    vueApp = runtime.createApp(component, props);
    vueApp.mount("#vue-page");
  } catch (error) {
    console.error("[vue] page failed to load", error);
    if (request !== renderRequest) return;
    app.innerHTML = pageFrame(view, failedPage());
    return;
  }
  renderedPage = view;
  if (restoreTabFocus) {
    app
      .querySelector('.cooking-tabs [aria-current="page"]')
      ?.focus({ preventScroll: true });
  }
}

async function render(focus, restoreTabFocus = false) {
  const request = ++renderRequest;
  unmountVuePage();
  const targetView = state.view;
  const targetIslanderTab = state.islanderTab;
  const targetNpcFocus = state.npcFocus;
  const page = targetView === "islanders" ? targetIslanderTab : targetView;
  const pageChanged = renderedPage !== undefined && renderedPage !== page;
  const oldTabs = pageChanged && app.querySelector(secondaryTabs);
  const oldIndicator = oldTabs && oldTabs.querySelector(".tab-indicator");
  const oldPosition = oldIndicator?.offsetWidth
    ? new DOMMatrixReadOnly(getComputedStyle(oldIndicator).transform).m41 /
      oldIndicator.offsetWidth
    : null;
  const islanderTitle = {
    villagers: "岛民图鉴",
    npcs: "固定 NPC 图鉴",
    flow: "NPC 解锁流程",
    "flow/villagers": "岛民相处流程",
    "events/festivals": "节日活动",
    "events/requests": "NPC 委托",
    "events/birthdays": "生日日历",
  }[targetIslanderTab] ?? "岛民图鉴";
  document.title = ({art:"艺术品收集", fossils:"化石收藏", songs:"K.K. 唱片收藏", cooking:"料理图鉴", cookingIngredients:"料理食材图鉴", museum:"生物图鉴", islanders: islanderTitle, npcArchive:"历代缺席 NPC 档案", calculator:"配种计算器", routes:"花卉培育"})[targetView] + " · 动森岛屿手册";

  if (vuePageLoaders[targetView]) {
    if (targetView === "islanders") {
      if (!["villagers", "npcs"].includes(targetIslanderTab)) {
        let module = loadedPageModules.get(targetView);
        if (!module) {
          try {
            module = await loadPageModule(targetView);
          } catch {
            if (request !== renderRequest) return;
            app.innerHTML = pageFrame(targetView, failedPage());
            return;
          }
          if (request !== renderRequest) return;
        }
        app.innerHTML = pageFrame(
          targetView,
          pageContent(module, targetView, targetIslanderTab),
        );
        mountPage(module, targetView, targetIslanderTab, targetNpcFocus);
        renderedPage = targetView === "islanders" ? targetIslanderTab : targetView;
        return;
      }
      await renderVuePage(targetView, request, restoreTabFocus, {
        mode: targetIslanderTab,
        npcFocus: targetNpcFocus,
      });
      return;
    }
    await renderVuePage(targetView, request, restoreTabFocus, {
      mode: targetView === "npcArchive" ? "archive" : "",
    });
    return;
  }

  let module = loadedPageModules.get(targetView);
  if (pageLoaders[targetView] && !module) {
    app.innerHTML = pageFrame(targetView, loadingPage(), true);
    try {
      module = await loadPageModule(targetView);
    } catch {
      if (request !== renderRequest) return;
      app.innerHTML = pageFrame(targetView, failedPage());
      return;
    }
    if (request !== renderRequest) return;
  }

  const content = pageContent(module, targetView, targetIslanderTab);
  app.innerHTML = pageFrame(targetView, content);
  mountPage(module, targetView, targetIslanderTab, targetNpcFocus);
  const tabs = app.querySelector(secondaryTabs);
  if (pageChanged) {
    const sections = targetView === "islanders"
      ? app.querySelectorAll("#islanders > :not(dialog, .character-hero, .event-guide-shell), .character-hero-copy, .character-hero-art, #event-guide-content")
      : app.querySelectorAll("main > :not(.museum-tabs, dialog)");
    for (const section of sections) section.classList.add("view-enter");

    if (tabs && oldPosition !== null && tabs.className === oldTabs.className) {
      const indicator = tabs.querySelector(".tab-indicator");
      indicator.style.setProperty("--previous-tab-index", oldPosition);
      indicator.classList.add("is-sliding");
    }
  }
  renderedPage = page;
  if (restoreTabFocus) {
    tabs?.querySelector('[aria-current="page"]')?.focus({ preventScroll: true });
  }
  if (focus) app.querySelector(focus)?.focus({ preventScroll: true });
}
function viewFromHash() {
  const islanderRoute = location.hash.match(/^#islanders(?:\/(villagers|npcs|flow\/villagers|flow|events\/festivals|events\/requests|events\/birthdays))?(?:\?npc=([a-z0-9-]+))?$/);
  if (islanderRoute) {
    state.islanderTab = islanderRoute[1] || "villagers";
    state.npcFocus = islanderRoute[2] || "";
    return "islanders";
  }
  if (location.hash === "#npc-archive") return "npcArchive";
  if (location.hash === "#cooking/ingredients") return "cookingIngredients";
  return ["#calculator","#art","#fossils","#songs","#cooking","#museum"].includes(location.hash) ? location.hash.slice(1) : "routes";
}
async function showView(view, scroll = false) {
  state.view = view;
  if (location.hash !== "#" + view) history.pushState(null, "", "#" + view);
  await render();
  if (state.view !== view) return;
  if (!scroll)
    app.querySelector("nav [aria-current]")?.focus({ preventScroll: true });
  if (scroll) {
    const el = app.querySelector(".work-area");
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "start" });
  }
}
app.addEventListener("click", (e) => {
  const el = e.target.closest("button,a");
  if (!el) return;
  if (el.hasAttribute("data-route-reload")) return location.reload();
  if (el.matches('a[role="tab"]') && el.closest(secondaryTabs)) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (el.hash === location.hash) return;
    history.pushState(null, "", el.hash);
    state.view = viewFromHash();
    void render(undefined, true);
    return;
  }
  if (el.matches('[aria-expanded="true"][aria-controls]')) {
    document.getElementById(el.getAttribute("aria-controls"))?.classList.add("detail-enter");
  }
  if (el.hasAttribute("data-music-backup")) return app.querySelector("#music-backup")?.showModal();
  if (el.hasAttribute("data-villager-backup")) return app.querySelector("#villager-backup")?.showModal();
  if (el.hasAttribute("data-backup")) return app.querySelector("#museum-backup").showModal();
  if (el.hasAttribute("data-guide"))
    return app.querySelector("dialog").showModal();
  if (el.hasAttribute("data-dismiss")) return el.closest("dialog").close();
  if (el.hasAttribute("data-home") || el.closest("header nav")) {
    e.preventDefault();
    void showView(el.hash.slice(1));
    window.scrollTo(0, 0);
    return;
  }
  if (el.dataset.species) {
    if (state.sp === el.dataset.species) return;
    state.sp = el.dataset.species;
    state.target = flowers[state.sp].targets[0];
    state.a = state.b = "seed:white";
    void render('[data-species="' + state.sp + '"]');
  } else if (el.dataset.target) {
    if (state.target === el.dataset.target) return;
    state.target = el.dataset.target;
    for (const side of ["a", "b"]) {
      if (!state[side].includes(":") && !getOrder().includes(state[side]))
        state[side] = "seed:white";
    }
    void render('[data-target="' + state.target + '"]');
  } else if (el.dataset.use) {
    [state.a, state.b] = flowers[state.sp].nodes[el.dataset.use].parents;
    void showView("calculator", true);
  } else if (el.hasAttribute("data-open-calculator")) {
    void showView("calculator", true);
  } else if (el.hasAttribute("data-swap")) {
    [state.a, state.b] = [state.b, state.a];
    void render("[data-swap]");
  } else if (el.hasAttribute("data-view-route")) void showView("routes", true);
});
app.addEventListener("change", (e) => {
  if (e.target.matches("[data-parent]")) {
    const side = e.target.dataset.parent;
    state[side] = e.target.value;
    void render('[data-parent="' + side + '"]');
  }
});

// These controls are replaced when their lists render, so carry over their previous colors.
const progressControl = "[data-art-donate], [data-fossil-donate], [data-donate], [data-progress-track], [data-own-song]";
const progressPaint = ".artifact-donation, .fossil-donation span, .donation-mark, .song-check";
const rebuiltFilter = "[data-event-month-filter], [data-event-type-filter], [data-birthday-month], [data-target]";

function animateRebuiltControl(control, paint, findReplacement) {
  if (!paint || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { backgroundColor, color, borderColor } = getComputedStyle(paint);
  requestAnimationFrame(() => {
    if (control.isConnected) return;
    const replacement = findReplacement();
    if (!replacement) return;
    replacement.style.setProperty("--previous-background", backgroundColor);
    replacement.style.setProperty("--previous-color", color);
    replacement.style.setProperty("--previous-border", borderColor);
    replacement.classList.add("state-feedback");
  });
}

app.addEventListener("change", (event) => {
  const input = event.target;
  if (!input.matches(progressControl)) return;
  const label = input.closest("label");
  const selector = `input[aria-label="${CSS.escape(input.getAttribute("aria-label"))}"]`;
  animateRebuiltControl(input, label.querySelector(progressPaint) ?? label, () => {
    const replacement = app.querySelector(selector);
    if (replacement?.checked !== input.checked) return;
    const nextLabel = replacement.closest("label");
    return nextLabel.querySelector(progressPaint) ?? nextLabel;
  });
}, { capture: true });

app.addEventListener("click", (event) => {
  const button = event.target.closest(rebuiltFilter);
  if (!button || button.getAttribute("aria-pressed") === "true") return;
  const selector = [...button.attributes]
    .filter(({ name }) => name.startsWith("data-"))
    .map(({ name, value }) => `[${name}="${CSS.escape(value)}"]`)
    .join("");
  animateRebuiltControl(button, button, () => app.querySelector(`${selector}[aria-pressed="true"]`));
}, { capture: true });

app.addEventListener("click", (e) => {
  if (
    e.target.tagName === "DIALOG" &&
    e.target === app.querySelector("dialog")
  ) {
    const r = e.target.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      e.target.close();
  }
});
window.addEventListener("hashchange", () => {
  state.view = viewFromHash();
  void render();
});
state.view = viewFromHash();
void render();
