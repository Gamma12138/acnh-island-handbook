import test from "node:test";
import assert from "node:assert/strict";
import eventGuide from "../src/data/event-guide.json" with { type: "json" };
import npcData from "../src/data/npcs.json" with { type: "json" };
import {
  chineseLunarDate,
  dateKey,
  resolveEventRanges,
  westernEaster,
} from "../src/utils/event-calendar.js";

const eventsById = new Map(
  eventGuide.shoppingEvents.map((event) => [event.id, event]),
);
const itemsById = new Map(
  eventGuide.shoppingItems.map((item) => [item.id, item]),
);

test("event guide contains the planned festival, shopping and request totals", () => {
  assert.equal(eventGuide.festivals.length, 12);
  assert.equal(eventGuide.shoppingEvents.length, 44);
  assert.equal(eventGuide.shoppingItems.length, 92);
  assert.equal(eventGuide.requestGroups.length, 4);
  assert.equal(
    eventGuide.requestGroups.reduce(
      (total, group) => total + group.requests.length,
      0,
    ),
    22,
  );

  assert.deepEqual(
    eventGuide.festivals.map((event) => event.name),
    [
      "钓鱼大赛",
      "捕虫大赛",
      "狂欢节",
      "复活节",
      "劳动节",
      "国际博物馆日",
      "婚礼季",
      "烟花大会",
      "万圣节",
      "感恩节",
      "玩具日",
      "跨年倒数",
    ],
  );
});

test("festival and shopping IDs and item references are complete and unique", () => {
  const festivalIds = eventGuide.festivals.map((event) => event.id);
  const shoppingEventIds = eventGuide.shoppingEvents.map((event) => event.id);
  const itemIds = eventGuide.shoppingItems.map((item) => item.id);
  assert.equal(new Set(festivalIds).size, festivalIds.length);
  assert.equal(new Set(shoppingEventIds).size, shoppingEventIds.length);
  assert.equal(new Set(itemIds).size, itemIds.length);

  for (const item of eventGuide.shoppingItems) {
    assert.match(item.name, /[\u3400-\u9fffπ]/);
    assert.match(item.type, /^(furniture|clothing|interior|tool|other)$/);
  }
  for (const event of eventGuide.shoppingEvents) {
    assert.ok(event.itemIds.length > 0, `${event.id} 没有商品`);
    for (const id of event.itemIds) {
      assert.ok(itemsById.has(id), `${event.id} 引用了未知商品 ${id}`);
    }
  }

  const referenced = new Set(
    eventGuide.shoppingEvents.flatMap((event) => event.itemIds),
  );
  assert.equal(referenced.size, 92);
  assert.equal(eventsById.get("new-years-day").itemIds.length, 16);
  assert.equal(itemsById.get("zodiac-boar").nameEn, "Zodiac boar figurine");
});

test("Turkey Day includes four base dishes, upgrades, and rewards", () => {
  const turkeyDay = eventGuide.festivals.find(
    (event) => event.id === "turkey-day",
  );
  assert.equal(turkeyDay.time, "09:00–24:00");
  assert.equal(turkeyDay.recipeGuide.recipes.length, 4);
  assert.deepEqual(
    turkeyDay.recipeGuide.recipes.map((recipe) => recipe.secret),
    ["虾夷扇贝 ×1", "未交的另外两种颜色南瓜各 ×1", "珍宝蟹 ×1", "条石鲷 ×1"],
  );
  for (const recipe of turkeyDay.recipeGuide.recipes) {
    assert.ok(recipe.baseNorth);
    assert.ok(recipe.baseSouth);
    assert.ok(recipe.baseReward);
    assert.ok(recipe.secretReward);
    assert.match(recipe.image, /^cooking\/recipes\/.+\.webp$/);
  }
  assert.equal(turkeyDay.recipeGuide.notes.length, 3);
});

test("request groups only reference known NPC IDs and keep stable unique request IDs", () => {
  const activeIds = new Set(npcData.map((row) => row.id));
  const requests = eventGuide.requestGroups.flatMap((group) => group.requests);
  assert.equal(new Set(requests.map((request) => request.id)).size, 22);

  for (const request of requests) {
    assert.ok(request.title);
    assert.ok(request.trigger);
    assert.ok(request.reward);
    assert.equal(request.steps.length, 3);
    for (const id of request.npcIds ?? []) {
      assert.ok(activeIds.has(id), `${request.id} 引用了未知 NPC：${id}`);
    }
  }
});

test("daily villager requests describe the verified New Horizons mechanics", () => {
  const requests = new Map(
    eventGuide.requestGroups
      .flatMap((group) => group.requests)
      .map((request) => [request.id, request]),
  );

  assert.equal(requests.get("item-request").title, "捕捉指定生物");
  assert.match(requests.get("treasure-hunt").trigger, /3 或 6 分钟/);
  assert.match(requests.get("treasure-hunt").steps.join(""), /星形裂纹/);
  assert.match(requests.get("lost-item").trigger, /书本、记事本或小包/);
  assert.doesNotMatch(
    requests.get("lost-item").steps.join(""),
    /不会直接显示失主名字/,
  );
  assert.match(requests.get("medicine").steps.join(""), /立即康复/);
  assert.match(requests.get("invite-over").trigger, /2\.0/);
  assert.match(requests.get("visit-player").trigger, /2\.0/);
  assert.match(requests.get("invite-over").reward, /比大小/);
  assert.match(requests.get("visit-player").steps.join(""), /比大小/);
  assert.match(requests.get("paradise-villa").steps.join(""), /工作服.*纪念巧克力.*amiibo/);
  assert.match(requests.get("paradise-facilities").trigger, /6、12、25、30/);
  assert.match(requests.get("roommates").trigger, /16 位客户/);
  assert.doesNotMatch(requests.get("cj-challenge").reward, /图案|高价卖鱼/);
  assert.match(requests.get("cj-challenge").steps.join(""), /3 条同种鱼/);
  assert.match(requests.get("cj-seasports").steps.join(""), /连续钓上 3 条.*连续钓上 5 条/);
  assert.match(requests.get("cj-seasports").steps.join(""), /未完成挑战前不能.*出售鱼类/);
  assert.equal(requests.get("cj-challenge").trigger, "服务处广场随机来访");
  assert.doesNotMatch(requests.get("flick-commission").reward, /系列物品|高价/);
  assert.match(requests.get("flick-commission").steps.join(""), /3 只同种昆虫/);
  assert.deepEqual(requests.get("hotel-orders").npcIds, ["npc-kpp"]);
});

test("Western Easter calculation covers ordinary and leap-year dates", () => {
  assert.equal(dateKey(westernEaster(2026)), "2026-04-05");
  assert.equal(dateKey(westernEaster(2027)), "2027-03-28");
  assert.equal(dateKey(westernEaster(2028)), "2028-04-16");
});

test("Lunar holidays resolve from the Chinese calendar", () => {
  assert.equal(dateKey(chineseLunarDate(2026, 1, 1)), "2026-02-17");
  assert.equal(dateKey(chineseLunarDate(2027, 1, 1)), "2027-02-06");

  const lunarEvent = eventsById.get("lunar-new-year");
  const [range] = resolveEventRanges(lunarEvent, 2026, "northern");
  assert.equal(dateKey(range.start), "2026-02-15");
  assert.equal(dateKey(range.end), "2026-02-22");
});

test("weekday festivals follow their hemisphere and yearly calendars", () => {
  const fishing = eventGuide.festivals.find(
    (event) => event.id === "fishing-tourney",
  );
  assert.deepEqual(
    resolveEventRanges(fishing, 2026, "northern").map((range) =>
      dateKey(range.start),
    ),
    ["2026-01-10", "2026-04-11", "2026-07-11", "2026-10-10"],
  );

  const bugOff = eventGuide.festivals.find(
    (event) => event.id === "bug-off",
  );
  assert.deepEqual(
    resolveEventRanges(bugOff, 2026, "northern").map((range) =>
      dateKey(range.start),
    ),
    ["2026-06-27", "2026-07-25", "2026-08-22", "2026-09-26"],
  );
  assert.deepEqual(
    resolveEventRanges(bugOff, 2026, "southern").map((range) =>
      dateKey(range.start),
    ),
    ["2026-01-17", "2026-02-21", "2026-11-21", "2026-12-19"],
  );
});

test("solstice events swap hemispheres and New Year ranges cross the calendar year", () => {
  const summer = eventsById.get("summer-solstice");
  const northernSummer = resolveEventRanges(summer, 2026, "northern")[0];
  const southernSummer = resolveEventRanges(summer, 2026, "southern")[0];
  assert.equal(dateKey(northernSummer.start), "2026-06-15");
  assert.equal(dateKey(northernSummer.end), "2026-06-21");
  assert.equal(dateKey(southernSummer.start), "2026-12-15");
  assert.equal(dateKey(southernSummer.end), "2026-12-22");

  const newYear = resolveEventRanges(
    eventsById.get("new-years-day"),
    2026,
    "northern",
  )[0];
  assert.equal(dateKey(newYear.start), "2026-12-22");
  assert.equal(dateKey(newYear.end), "2027-01-05");
});

test("moving dates resolve Easter, lunar and nth-weekday shopping windows", () => {
  const carnival = resolveEventRanges(
    eventsById.get("carnival-of-venice"),
    2026,
    "northern",
  )[0];
  assert.equal(dateKey(carnival.start), "2026-01-26");
  assert.equal(dateKey(carnival.end), "2026-02-17");

  const dragonBoat = resolveEventRanges(
    eventsById.get("dragon-boat-festival"),
    2026,
    "northern",
  )[0];
  assert.equal(dateKey(dragonBoat.start), "2026-06-10");
  assert.equal(dateKey(dragonBoat.end), "2026-06-19");

  const marineDay = resolveEventRanges(
    eventsById.get("marine-day"),
    2026,
    "northern",
  )[0];
  assert.equal(dateKey(marineDay.start), "2026-07-11");
  assert.equal(dateKey(marineDay.end), "2026-07-20");
});
