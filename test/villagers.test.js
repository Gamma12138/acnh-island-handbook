import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import villagersData from "../src/data/villagers.json" with { type: "json" };
import npcData from "../src/data/npcs.json" with { type: "json" };
import npcAccessData from "../src/data/npc-access.json" with { type: "json" };
import npcFlowData from "../src/data/npc-flow.json" with { type: "json" };
import {
  activeNpcs,
  archiveNpcs,
  emptySave,
  matchingNpcs,
  matchingVillagers,
  parseSave,
  toggleProgress,
  villagers,
} from "../src/villager-store.js";

const baseFilters = {
  query: "",
  species: "all",
  personality: "all",
  gender: "all",
  hobby: "all",
  birthdayMonth: "all",
  category: "all",
  metStatus: "all",
  photoStatus: "all",
};

test("Islander catalog contains all 417 current villagers and local WebPs", () => {
  assert.equal(villagers.length, 417);
  assert.equal(new Set(villagersData.map((row) => row.id)).size, 417);
  assert.equal(new Set(villagersData.map((row) => row.name)).size, 417);

  for (const row of villagersData) {
    assert.match(row.name, /[\u3400-\u9fff]/, `${row.nameEn} 缺少中文名`);
    assert.ok(row.nameEn);
    assert.ok(
      String(row.catchphraseZh ?? "").trim(),
      `${row.nameEn} 缺少中文口头禅`,
    );
    for (const [field, value] of [
      ["种族", row.species],
      ["性格", row.personality],
      ["性别", row.gender],
      ["爱好", row.hobby],
    ]) {
      assert.match(value, /[\u3400-\u9fff]/, `${row.nameEn} 的${field}未翻译`);
    }
    assert.ok(["男", "女"].includes(row.gender), `${row.nameEn} 的性别写法应为男或女`);
    for (const file of [row.icon, row.photo, row.house]) {
      assert.ok(
        existsSync(new URL(`../public/assets/${file}`, import.meta.url)),
        `${row.name} 缺少 ${file}`,
      );
    }
  }

  const currentNames = new Set(villagers.map((row) => row.nameEn));
  for (const name of ["Mineru", "Tulin", "Cece", "Viché"]) {
    assert.ok(currentNames.has(name), `缺少 3.0 岛民 ${name}`);
  }
});

test("Fixed NPC and amiibo archive lists are complete and do not overlap", () => {
  assert.equal(activeNpcs.length, 52);
  assert.equal(archiveNpcs.length, 15);
  assert.equal(npcData.length, 67);

  const activeIds = new Set(activeNpcs.map((row) => row.id));
  const archiveIds = new Set(archiveNpcs.map((row) => row.id));
  assert.equal(activeIds.size, activeNpcs.length);
  assert.equal(archiveIds.size, archiveNpcs.length);
  for (const id of activeIds) assert.ok(!archiveIds.has(id));

  assert.ok(activeNpcs.some((row) => row.nameEn === "Wisp"));
  assert.ok(activeNpcs.some((row) => row.nameEn === "Timmy"));
  assert.ok(activeNpcs.some((row) => row.nameEn === "Tommy"));
  assert.ok(activeNpcs.some((row) => row.nameEn === "Snowboy"));
  assert.ok(archiveNpcs.some((row) => row.nameEn === "Blanca"));

  const don = activeNpcs.find((row) => row.nameEn === "Don");
  const resetti = activeNpcs.find((row) => row.nameEn === "Resetti");
  const brewster = activeNpcs.find((row) => row.nameEn === "Brewster");
  const cornimer = activeNpcs.find((row) => row.nameEn === "Cornimer");
  const tortimer = activeNpcs.find((row) => row.nameEn === "Tortimer");
  assert.equal(don.name, "开关叔叔");
  assert.equal(don.category, "咖啡店");
  assert.match(don.role, /2\.0/);
  assert.equal(resetti.name, "电源叔叔");
  assert.match(resetti.role, /3\.0\.0/);
  assert.match(resetti.description, /整理服务/);
  assert.equal(brewster.category, "咖啡店");
  assert.match(brewster.description, /鸽巢牛奶/);
  assert.match(brewster.description, /外带咖啡/);
  assert.doesNotMatch(brewster.description, /博物馆咖啡服务/);
  assert.match(cornimer.description, /每天首次交谈赠送橡栗/);
  assert.match(cornimer.description, /收纳/);
  assert.equal(npcAccessData[tortimer.id].version, "2.0");
  assert.match(tortimer.description, /家中收纳/);

  const timmy = activeNpcs.find((row) => row.nameEn === "Timmy");
  const tommy = activeNpcs.find((row) => row.nameEn === "Tommy");
  assert.equal(timmy.location, "Nook 商店");
  assert.equal(tommy.location, "Nook 商店");
  assert.equal(activeNpcs.find((row) => row.nameEn === "Leif").location, "服务处广场 / 巴猎岛");
  assert.equal(activeNpcs.find((row) => row.nameEn === "Redd").location, "北侧秘密海滩 / 巴猎岛");

  const pirate = activeNpcs.find((row) => row.nameEn === "Gullivarrr");
  const traveler = activeNpcs.find((row) => row.nameEn === "Gulliver");
  assert.equal(pirate.task.title, "寻回海盗通信器");
  assert.equal(traveler.task.title, "寻找通信器零件");
  assert.equal(pirate.task.steps.length, 3);
  assert.equal(traveler.task.steps.length, 3);
  assert.match(traveler.task.steps[1], /5 个通信器零件/);

  const harvVisitors = activeNpcs
    .filter((row) => row.residency)
    .map((row) => row.nameEn)
    .sort();
  assert.deepEqual(harvVisitors, ["Kicks", "Leif", "Redd", "Saharah"]);
  for (const row of activeNpcs.filter((candidate) => candidate.residency)) {
    assert.equal(row.residency.location, "巴猎岛合作广场");
    assert.match(row.residency.note, /约每两周/);
    assert.match(row.residency.note, /商店关闭/);
  }

  const accessIds = new Set(activeNpcs.map((row) => row.id));
  for (const [id, access] of Object.entries(npcAccessData)) {
    assert.ok(accessIds.has(id), `NPC 解锁资料使用了未知 ID：${id}`);
    assert.ok(access.unlock || access.version, `${id} 缺少解锁条件或版本`);
    if (access.version) assert.match(access.version, /^\d+\.\d+$/);
    if (access.unlock) assert.ok(access.unlock.length >= 8);
  }
  assert.equal(npcAccessData["npc-mol"].version, "3.0");
  assert.equal(npcAccessData["npc-kpg"].version, "3.0");
  assert.match(npcAccessData["npc-kpp"].unlock, /3 星/);

  for (const row of npcData) {
    assert.ok(row.name, `${row.nameEn} 缺少中文或官方显示名`);
    for (const file of [row.icon, row.photo]) {
      assert.ok(
        existsSync(new URL(`../public/assets/${file}`, import.meta.url)),
        `${row.name} 缺少 ${file}`,
      );
    }
  }
});

test("NPC flow separates base game, free updates and Happy Home Paradise", () => {
  assert.deepEqual(
    npcFlowData.phases.map((phase) => phase.id),
    ["base", "updates", "dlc"],
  );
  assert.deepEqual(
    npcFlowData.phases.map((phase) => phase.title),
    ["本体主线", "2.0 / 3.0 免费更新", "快乐家乐园 DLC"],
  );

  const activeIds = new Set(activeNpcs.map((row) => row.id));
  const steps = npcFlowData.phases.flatMap((phase) => phase.steps);
  assert.equal(new Set(steps.map((step) => step.id)).size, steps.length);
  for (const step of steps) {
    assert.ok(step.title);
    assert.ok(step.condition.length >= 18);
    assert.ok(step.npcIds.length > 0);
    for (const id of step.npcIds) {
      assert.ok(activeIds.has(id), `${step.id} 引用了未知 NPC：${id}`);
    }
  }
  assert.ok(
    steps
      .filter((step) => step.id.startsWith("update-2-"))
      .every((step) => step.version === "2.0"),
  );
  assert.ok(
    steps
      .filter((step) => step.id.startsWith("update-3-"))
      .every((step) => step.version === "3.0"),
  );
  assert.equal(npcFlowData.sources.length, 3);
});

test("Islander filters combine search, profile, status and birthday month", () => {
  const save = emptySave();
  save.met.villagers = ["villager-der12", "villager-der11", "villager-cat23"];
  save.photos.villagers = ["villager-der12"];

  const winterDeer = matchingVillagers(
    {
      ...baseFilters,
      species: "Deer",
      birthdayMonth: "10",
      metStatus: "met",
    },
    save,
  );
  assert.ok(winterDeer.some((row) => row.nameEn === "Shino"));
  assert.ok(winterDeer.every((row) => row.speciesEn === "Deer"));

  const needPhoto = matchingVillagers(
    {
      ...baseFilters,
      query: "Raymond",
      metStatus: "met",
      photoStatus: "missing",
    },
    save,
  );
  assert.deepEqual(
    needPhoto.map((row) => row.nameEn),
    ["Raymond"],
  );

  const chineseCatchphrase = matchingVillagers(
    { ...baseFilters, query: villagers.find((row) => row.nameEn === "Derwin").catchphraseZh },
    save,
  );
  assert.ok(
    chineseCatchphrase.some((row) => row.nameEn === "Derwin"),
    "中文口头禅应参与岛民搜索",
  );
});

test("NPC filters keep active and archive progress independent", () => {
  const save = emptySave();
  save.met.npcs = ["npc-owl"];
  save.met.archive = ["npc-mka"];
  save.photos.npcs = ["npc-owl"];

  assert.deepEqual(
    matchingNpcs(
      { ...baseFilters, query: "博物馆", metStatus: "met" },
      save,
      "npcs",
    ).map((row) => row.nameEn),
    ["Blathers"],
  );
  assert.deepEqual(
    matchingNpcs(
      { ...baseFilters, metStatus: "met" },
      save,
      "archive",
    ).map((row) => row.nameEn),
    ["Blanca"],
  );
});

test("Met and photo checkboxes do not change each other", () => {
  const initial = emptySave();
  const met = toggleProgress(initial, "met", "villagers", "villager-der12", true);
  assert.deepEqual(met.met.villagers, ["villager-der12"]);
  assert.deepEqual(met.photos.villagers, []);

  const photographed = toggleProgress(
    met,
    "photos",
    "villagers",
    "villager-der12",
    true,
  );
  assert.deepEqual(photographed.met.villagers, ["villager-der12"]);
  assert.deepEqual(photographed.photos.villagers, ["villager-der12"]);

  const forgotPhoto = toggleProgress(
    photographed,
    "photos",
    "villagers",
    "villager-der12",
    false,
  );
  assert.deepEqual(forgotPhoto.met.villagers, ["villager-der12"]);
  assert.deepEqual(forgotPhoto.photos.villagers, []);
});

test("Islander backup parser accepts version one and rejects unsafe archives", () => {
  const valid = emptySave();
  valid.met.villagers.push("villager-der12");
  valid.photos.npcs.push("npc-rco");
  valid.met.archive.push("npc-mka");
  assert.deepEqual(
    parseSave(JSON.stringify(valid)),
    valid,
  );

  assert.throws(
    () => parseSave(JSON.stringify({ ...valid, version: 2 })),
    /版本/,
  );
  assert.throws(
    () =>
      parseSave(
        JSON.stringify({
          ...valid,
          met: {
            ...valid.met,
            villagers: ["villager-unknown"],
          },
        }),
      ),
    /相遇/,
  );
  assert.throws(
    () =>
      parseSave(
        JSON.stringify({
          ...valid,
          photos: {
            ...valid.photos,
            npcs: ["npc-rco", "npc-rco"],
          },
        }),
      ),
    /照片/,
  );
});

