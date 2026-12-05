import test from "node:test";
import assert from "node:assert/strict";
import eventGuide from "../src/data/event-guide.json" with { type: "json" };

const festivalsById = new Map(
  eventGuide.festivals.map((event) => [event.id, event]),
);

function eventText(id) {
  const event = festivalsById.get(id);
  assert.ok(event, `缺少节日 ${id}`);
  return [event.summary, event.time, ...event.steps].join(" ");
}

test("festival rules preserve the verified New Horizons mechanics", () => {
  assert.match(eventText("fishing-tourney"), /单轮钓到 3 条以上额外获得 2 分/);
  assert.match(eventText("fishing-tourney"), /1\.5 倍价格/);
  assert.match(eventText("bug-off"), /每只昆虫 1 分/);
  assert.match(eventText("bug-off"), /5、10、15 只/);
  assert.match(eventText("festivale"), /9 次普通羽毛交换/);
  assert.match(eventText("bunny-day"), /复活节魔杖方程式/);
  assert.match(eventText("may-day"), /每年只能参加一次/);
  assert.doesNotMatch(eventText("may-day"), /重复参加不会再次获得/);
  assert.doesNotMatch(eventText("museum-day"), /博物馆墙饰/);
  assert.match(eventText("wedding-season"), /最多从健兆处兑换 8 件/);
  assert.match(eventText("fireworks-show"), /24 件手持物奖池/);
  assert.match(eventText("halloween"), /30% 概率/);
  assert.match(eventText("toy-day"), /魔法袋/);
  assert.equal(festivalsById.get("countdown").time, "23:00–次日 02:00");
});

test("every festival card surfaces easily missed mechanics", () => {
  assert.equal(eventGuide.festivals.length, 12);
  for (const festival of eventGuide.festivals) {
    if (festival.id === "turkey-day") {
      assert.ok(festival.recipeGuide.notes.length >= 3);
      continue;
    }
    assert.ok(
      Array.isArray(festival.tips) && festival.tips.length >= 2,
      `${festival.name} should include at least two easily missed details`,
    );
  }
});
