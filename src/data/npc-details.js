import npcAccess from "./npc-access.json";

export function facilityKey(row) {
  const location = row.location ?? "";
  if (
    row.category === "博物馆" ||
    location.includes("博物馆") ||
    location.includes("鸽巢咖啡")
  ) {
    return "museum";
  }
  if (location.includes("裁缝屋")) return "able-sisters";
  if (location.includes("Nook 商店") || row.category === "商店与时装") {
    return "nooks-cranny";
  }
  if (location.includes("旅馆")) return "hotel";
  if (location.includes("机场")) return "airport";
  if (location.includes("服务处") || location.includes("岛屿广场")) {
    return "resident-services";
  }
  return "";
}

export function accessFor(row) {
  return npcAccess[row.id] ?? {};
}

export function unlockFor(row) {
  return accessFor(row).unlock ?? "";
}

export function tipFor(row) {
  return accessFor(row).tip ?? null;
}

export function residencyFor(row) {
  return row.residency?.location ? row.residency : null;
}
