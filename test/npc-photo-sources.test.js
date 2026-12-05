import test from "node:test";
import assert from "node:assert/strict";

import npcEntries from "../src/data/npcs.json" with { type: "json" };
import {
  hasPhoto,
  npcPhotoSources,
  photoSourcesFor,
} from "../src/data/npc-photo-sources.js";

test("npc photo sources cover every NPC", () => {
  assert.equal(npcEntries.length, 71);
  for (const npc of npcEntries) {
    assert.ok(npc.id in npcPhotoSources, `missing photo source for ${npc.id}`);
  }
});

test("npc photo availability matches the wiki audit", () => {
  const active = npcEntries.filter((npc) => npc.group === "active");
  const archive = npcEntries.filter((npc) => npc.group === "archive");
  const absent = archive.filter((npc) => npc.archiveStatus !== "amiibo-cameo");

  assert.equal(active.filter((npc) => hasPhoto(npc.id)).length, 46);
  assert.equal(archive.filter((npc) => hasPhoto(npc.id)).length, 15);
  assert.equal(active.filter((npc) => !hasPhoto(npc.id)).length, 6);
  assert.equal(absent.filter((npc) => hasPhoto(npc.id)).length, 0);
});

test("npc photo source labels use Chinese names only", () => {
  for (const [id, sources] of Object.entries(npcPhotoSources)) {
    assert.ok(Array.isArray(sources), id);
    assert.doesNotMatch(sources.join(""), /[A-Za-z]/, id);
  }

  assert.deepEqual(photoSourcesFor("npc-pge"), [
    "傅达（解锁鸽巢）",
    "快乐家乐园",
  ]);
  assert.deepEqual(photoSourcesFor("npc-dnk"), []);
});
