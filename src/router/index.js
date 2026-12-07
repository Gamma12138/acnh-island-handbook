import { createRouter, createWebHashHistory } from "vue-router";

const FlowersPage = () => import("../views/FlowersPage.vue");
const VillagersPage = () => import("../views/VillagersPage.vue");
const TodayPage = () => import("../views/TodayPage.vue");
const NpcFlowPage = () => import("../views/NpcFlowPage.vue");
const VillagerFlowPage = () => import("../views/VillagerFlowPage.vue");
const FestivalPage = () => import("../views/FestivalPage.vue");
const RequestsPage = () => import("../views/RequestsPage.vue");
const BirthdayPage = () => import("../views/BirthdayPage.vue");
const CookingPage = () => import("../views/CookingPage.vue");
const CookingIngredientsPage = () => import("../views/CookingIngredientsPage.vue");
const CookingPantryPage = () => import("../views/CookingPantryPage.vue");
const MuseumPage = () => import("../views/MuseumPage.vue");
const ArtPage = () => import("../views/ArtPage.vue");
const FossilPage = () => import("../views/FossilPage.vue");
const MusicPage = () => import("../views/MusicPage.vue");

const routes = [
  { path: "/", component: FlowersPage, meta: { view: "routes", mode: "routes" } },
  { path: "/routes", component: FlowersPage, meta: { view: "routes", mode: "routes" } },
  {
    path: "/calculator",
    component: FlowersPage,
    meta: { view: "calculator", mode: "calculator" },
  },
  { path: "/art", component: ArtPage, meta: { view: "art" } },
  { path: "/museum", component: MuseumPage, meta: { view: "museum" } },
  { path: "/fossils", component: FossilPage, meta: { view: "fossils" } },
  { path: "/songs", component: MusicPage, meta: { view: "songs" } },
  { path: "/cooking", component: CookingPage, meta: { view: "cooking" } },
  {
    path: "/cooking/ingredients",
    component: CookingIngredientsPage,
    meta: { view: "cookingIngredients" },
  },
  {
    path: "/cooking/pantry",
    component: CookingPantryPage,
    meta: { view: "cookingPantry" },
  },
  {
    path: "/islanders",
    component: VillagersPage,
    meta: { view: "islanders", islanderTab: "villagers" },
  },
  {
    path: "/islanders/villagers",
    component: VillagersPage,
    meta: { view: "islanders", islanderTab: "villagers" },
  },
  {
    path: "/islanders/today",
    component: TodayPage,
    meta: { view: "islanders", islanderTab: "today", todaySubMode: "dashboard" },
  },
  {
    path: "/islanders/today/turnips",
    component: TodayPage,
    meta: { view: "islanders", islanderTab: "today/turnips", todaySubMode: "turnips" },
  },
  {
    path: "/islanders/npcs",
    component: VillagersPage,
    meta: { view: "islanders", islanderTab: "npcs" },
  },
  {
    path: "/islanders/flow",
    component: NpcFlowPage,
    meta: { view: "islanders", islanderTab: "flow" },
  },
  {
    path: "/islanders/flow/villagers",
    component: VillagerFlowPage,
    meta: { view: "islanders", islanderTab: "flow/villagers" },
  },
  {
    path: "/islanders/events/festivals",
    component: FestivalPage,
    meta: { view: "islanders", islanderTab: "events/festivals" },
  },
  {
    path: "/islanders/events/requests",
    component: RequestsPage,
    meta: { view: "islanders", islanderTab: "events/requests" },
  },
  {
    path: "/islanders/events/birthdays",
    component: BirthdayPage,
    meta: { view: "islanders", islanderTab: "events/birthdays" },
  },
  {
    path: "/npc-archive",
    component: VillagersPage,
    meta: { view: "npcArchive", islanderTab: "villagers", mode: "archive" },
  },
  {
    path: "/:pathMatch(.*)*",
    component: FlowersPage,
    meta: { view: "routes", mode: "routes" },
  },
];

const history = createWebHashHistory();
const createHref = history.createHref.bind(history);
history.createHref = (to) => createHref(to).replace(/^#\//, "#");

export const router = createRouter({
  history,
  routes,
  scrollBehavior(to, from, savedPosition) {
    return savedPosition ?? { top: 0 };
  },
});

router.afterEach(() => {
  const hash = window.location.hash;
  if (hash.startsWith("#/")) {
    window.history.replaceState(window.history.state, "", `#${hash.slice(2)}`);
  }
});

export function islanderTitle(tab) {
  return (
    {
      villagers: "岛民图鉴",
      today: "今日岛务",
      "today/turnips": "大头菜预测",
      npcs: "NPC 图鉴",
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
          cookingPantry: "冰箱反查",
          museum: "生物图鉴",
          npcArchive: "非常驻 NPC 档案",
          calculator: "配种计算器",
          routes: "花卉培育",
        }[view];
  return `${title} · 动森岛屿手册`;
}
