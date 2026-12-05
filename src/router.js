import { ref } from "vue";

export function parseHash(hash = window.location.hash) {
  const islanderRoute = hash.match(
    /^#islanders(?:\/(villagers|npcs|flow\/villagers|flow|events\/festivals|events\/requests|events\/birthdays))?(?:\?npc=([a-z0-9-]+))?$/,
  );
  if (islanderRoute) {
    return {
      view: "islanders",
      islanderTab: islanderRoute[1] || "villagers",
      npcFocus: islanderRoute[2] || "",
    };
  }
  if (hash === "#npc-archive") {
    return { view: "npcArchive", islanderTab: "villagers", npcFocus: "" };
  }
  if (hash === "#cooking/ingredients") {
    return { view: "cookingIngredients", islanderTab: "villagers", npcFocus: "" };
  }
  const view = ["#calculator", "#art", "#fossils", "#songs", "#cooking", "#museum"]
    .includes(hash)
    ? hash.slice(1)
    : "routes";
  return { view, islanderTab: "villagers", npcFocus: "" };
}

export const route = ref(parseHash());

export function installRouter() {
  window.addEventListener("hashchange", () => {
    route.value = parseHash();
  });
}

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

export function titleFor(current) {
  const title =
    current.view === "islanders"
      ? islanderTitle(current.islanderTab)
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
        }[current.view];
  return `${title} · 动森岛屿手册`;
}
