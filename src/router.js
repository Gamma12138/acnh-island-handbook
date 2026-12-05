import { createRouter, createWebHashHistory } from "vue-router";

const routes = [
  { path: "/", meta: { view: "routes", mode: "routes" } },
  { path: "/routes", meta: { view: "routes", mode: "routes" } },
  { path: "/calculator", meta: { view: "calculator", mode: "calculator" } },
  { path: "/art", meta: { view: "art" } },
  { path: "/museum", meta: { view: "museum" } },
  { path: "/fossils", meta: { view: "fossils" } },
  { path: "/songs", meta: { view: "songs" } },
  { path: "/cooking", meta: { view: "cooking" } },
  { path: "/cooking/ingredients", meta: { view: "cookingIngredients" } },
  {
    path: "/islanders",
    meta: { view: "islanders", islanderTab: "villagers" },
  },
  {
    path: "/islanders/villagers",
    meta: { view: "islanders", islanderTab: "villagers" },
  },
  { path: "/islanders/npcs", meta: { view: "islanders", islanderTab: "npcs" } },
  { path: "/islanders/flow", meta: { view: "islanders", islanderTab: "flow" } },
  {
    path: "/islanders/flow/villagers",
    meta: { view: "islanders", islanderTab: "flow/villagers" },
  },
  {
    path: "/islanders/events/festivals",
    meta: { view: "islanders", islanderTab: "events/festivals" },
  },
  {
    path: "/islanders/events/requests",
    meta: { view: "islanders", islanderTab: "events/requests" },
  },
  {
    path: "/islanders/events/birthdays",
    meta: { view: "islanders", islanderTab: "events/birthdays" },
  },
  {
    path: "/npc-archive",
    meta: { view: "npcArchive", islanderTab: "villagers", mode: "archive" },
  },
  { path: "/:pathMatch(.*)*", meta: { view: "routes", mode: "routes" } },
];

const EmptyRoute = { render: () => null };
// Vue Router 5 ignores records without a component; App still owns page loading.
for (const record of routes) record.component = EmptyRoute;

export const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    return savedPosition ?? { top: 0 };
  },
});

export function islanderTitle(tab) {
  return (
    {
      villagers: "岛民图鉴",
      npcs: "固定 NPC 图鉴",
      flow: "NPC 解锁流程",
      "flow/villagers": "岛民相处流程",
      "events/festivals": "节日活动",
      "events/requests": "NPC 委托",
      "events/birthdays": "生日日历",
    }[tab] ?? "岛民图鉴"
  );
}

export function titleFor(route) {
  const view = route.meta?.view ?? "routes";
  const title =
    view === "islanders"
      ? islanderTitle(route.meta?.islanderTab ?? "villagers")
      : {
          art: "艺术品收集",
          fossils: "化石收藏",
          songs: "K.K. 唱片收藏",
          cooking: "料理图鉴",
          cookingIngredients: "料理食材图鉴",
          museum: "生物图鉴",
          npcArchive: "历代缺席 NPC 档案",
          calculator: "配种计算器",
          routes: "花卉培育",
        }[view];
  return `${title} · 动森岛屿手册`;
}
