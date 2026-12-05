import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  catalog,
  activeAt,
  matching,
  periods,
  emptySave,
} from "../src/domain/catalog.js";
import {
  artworks,
  fossils,
  matchingArtworks,
  matchingFossils,
  parseSave,
} from "../src/domain/museum.js";
import {
  emptySave as emptySongSave,
  matchingSongs,
  parseSave as parseSongSave,
  songs,
} from "../src/domain/music.js";

test("All 200 entries have local WebPs, Chinese and scientific names, and 24 month columns", () => {
  for (const [kind, n] of Object.entries({ fish: 80, bug: 80, sea: 40 })) {
    const rows = catalog.filter((row) => row.kind === kind);
    assert.deepEqual(
      rows.map((row) => row.num),
      Array.from({ length: n }, (_, i) => i + 1),
    );
    for (const row of rows) {
      assert.match(row.name, /\p{Script=Han}/u);
      assert.match(row.scientific, /^[A-Z][a-z]+(?: [a-z-]+){0,2}$/);
      const image = readFileSync(
        new URL(
          "../public/assets/critters/" + row.id + ".webp",
          import.meta.url,
        ),
      );
      assert.equal(image.subarray(0, 4).toString(), "RIFF");
      assert.equal(image.subarray(8, 12).toString(), "WEBP");
      for (const side of ["north", "south"]) {
        assert.equal(row[side].length, 12);
        for (const s of row[side])
          assert.match(
            s,
            /^(?:|全天|(?:[01]\d|2[0-3]):00–(?:[01]\d|2[0-3]):00(?:、(?:[01]\d|2[0-3]):00–(?:[01]\d|2[0-3]):00)*)$/,
          );
      }
    }
  }
  assert.equal(new Set(catalog.map((x) => x.id)).size, 200);
});
test("Monthly, overnight and split periods use the selected hemisphere and hour", () => {
  const salmon = catalog.find((x) => x.name === "樱花钩吻鲑");
  assert.equal(periods(salmon.north).size, 2);
  const find = (month, hour, hemisphere) =>
    matching(
      { kind: "fish", query: salmon.name, missing: false, month, hour },
      { ...emptySave(), hemisphere },
    ).length;
  assert.equal(find(3, 8, "north"), 1);
  assert.equal(find(3, 9, "north"), 0);
  assert.equal(find(3, 12, "south"), 1);
  assert.equal(find(9, 12, "north"), 1);
  assert.equal(find(0, 12, "north"), 1);
  const piranha = catalog.find((x) => x.name === "食人鱼");
  const schedule = piranha.north.find(Boolean);
  for (const h of [9, 15, 21, 3]) assert.ok(activeAt(schedule, h));
  for (const h of [4, 16, 20]) assert.ok(!activeAt(schedule, h));
  assert.match(catalog.find((x) => x.name === "矛尾鱼").place, /雨天/);
});
test("Legacy critter backups migrate and reject invalid entries", () => {
  const id = catalog[0].id,
    save = { version: 1, hemisphere: "south", donated: [id] };
  const migrated = parseSave(JSON.stringify(save));
  assert.deepEqual(migrated, {
    version: 3,
    hemisphere: "south",
    donated: { critters: [id], artworks: [], fossils: [] },
  });
  for (const bad of [
    { ...save, version: 2 },
    { ...save, donated: [id, id] },
    { ...save, donated: ["fish-unknown"] },
    { ...save, hemisphere: "west" },
    null,
  ]) {
    assert.throws(() => parseSave(JSON.stringify(bad)));
  }
  assert.equal(
    matching(
      { kind: "fish", month: 0, hour: null, query: "", missing: true },
      migrated,
    ).length,
    79,
  );
  assert.deepEqual(
    matching(
      { kind: "fish", month: 0, hour: null, query: "", status: "donated" },
      migrated,
    ).map((row) => row.id),
    [id],
  );
});

test("Fossil collection contains 73 unique local WebP entries", () => {
  assert.equal(fossils.length, 73);
  assert.equal(new Set(fossils.map((row) => row.id)).size, 73);
  assert.equal(new Set(fossils.map((row) => row.gameId)).size, 73);
  for (const row of fossils) {
    assert.match(row.id, /^fossil-\d+$/);
    assert.match(row.name, /\p{Script=Han}/u);
    assert.ok(row.nameEn.trim());
    assert.ok(Number.isInteger(row.sell));
    assert.ok(row.sell >= 1000 && row.sell <= 6000);
    const image = readFileSync(
      new URL("../public/assets/" + row.icon, import.meta.url),
    );
    assert.equal(image.subarray(0, 4).toString(), "RIFF");
    assert.equal(image.subarray(8, 12).toString(), "WEBP");
  }
});

test("Artwork data and local WebP exhibits cover every museum entry", () => {
  assert.equal(artworks.length, 43);
  assert.equal(artworks.filter((row) => row.kind === "painting").length, 30);
  assert.equal(artworks.filter((row) => row.kind === "statue").length, 13);
  assert.equal(artworks.filter((row) => row.fakeIcon).length, 27);
  assert.equal(new Set(artworks.map((row) => row.id)).size, 43);
  assert.equal(
    artworks.find((row) => row.id === "art-1343").name,
    "神秘的雕塑",
  );
  assert.deepEqual(
    artworks
      .filter((row) => row.forgeryVariants > 1)
      .map((row) => row.id)
      .sort(),
    ["art-28", "art-6", "art-66"],
  );

  for (const row of artworks) {
    assert.match(row.id, /^art-\d+$/);
    assert.match(row.name, /\p{Script=Han}/u);
    assert.match(row.originalTitleZh, /\p{Script=Han}/u);
    assert.ok(row.detailIcon);
    if (row.fakeIcon) assert.ok(row.forgeryClue);

    for (const file of [row.icon, row.fakeIcon, row.detailIcon, row.fakeDetailIcon].filter(Boolean)) {
      const image = readFileSync(
        new URL("../public/assets/" + file, import.meta.url),
      );
      assert.equal(image.subarray(0, 4).toString(), "RIFF");
      assert.equal(image.subarray(8, 12).toString(), "WEBP");
    }
  }
});

test("Unified museum backups validate and preserve critter, artwork and fossil progress", () => {
  const save = {
    version: 3,
    hemisphere: "north",
    donated: {
      critters: [catalog[0].id],
      artworks: [artworks[0].id],
      fossils: [fossils[0].id],
    },
  };
  assert.deepEqual(parseSave(JSON.stringify(save)), save);
  for (const bad of [
    { ...save, version: 4 },
    { ...save, donated: { ...save.donated, critters: ["fish-unknown"] } },
    { ...save, donated: { ...save.donated, artworks: ["art-unknown"] } },
    { ...save, donated: { ...save.donated, artworks: [artworks[0].id, artworks[0].id] } },
    { ...save, donated: { ...save.donated, fossils: ["fossil-unknown"] } },
  ]) {
    assert.throws(() => parseSave(JSON.stringify(bad)));
  }

  assert.deepEqual(
    parseSave(
      JSON.stringify({
        ...save,
        version: 2,
        donated: { critters: save.donated.critters, artworks: save.donated.artworks },
      }),
    ).donated.fossils,
    [],
  );

  assert.deepEqual(
    matchingArtworks(
      { kind: "all", query: "", missing: true },
      save,
    ).map((row) => row.id).includes(artworks[0].id),
    false,
  );
  assert.deepEqual(
    matchingArtworks(
      { kind: "all", query: "", status: "donated" },
      save,
    ).map((row) => row.id),
    [artworks[0].id],
  );
  assert.deepEqual(
    matchingFossils({ query: "", status: "donated" }, save).map(
      (row) => row.id,
    ),
    [fossils[0].id],
  );
  assert.equal(
    matchingFossils(
      { query: fossils[0].nameEn, status: "all" },
      emptySave(),
    )[0].id,
    fossils[0].id,
  );
  assert.equal(
    matchingArtworks(
      { kind: "painting", query: "蒙娜丽莎", missing: false },
      emptySave(),
    )[0].name,
    "有名的名画",
  );
});

test("K.K. song collection contains 107 unique local WebP covers", () => {
  assert.equal(songs.length, 107);
  assert.equal(new Set(songs.map((row) => row.id)).size, 107);
  assert.equal(new Set(songs.map((row) => row.gameId)).size, 107);
  assert.deepEqual(
    songs.map((row) => row.gameId),
    [...songs.map((row) => row.gameId)].sort((a, b) => a - b),
  );

  for (const row of songs) {
    assert.equal(row.id, "song-" + row.gameId);
    assert.match(row.name, /\p{Script=Han}/u);
    assert.ok(row.nameEn.trim());
    assert.equal(
      row.duration,
      Math.floor(row.durationSeconds / 60) +
        ":" +
        String(row.durationSeconds % 60).padStart(2, "0"),
    );
    const image = readFileSync(
      new URL("../public/assets/" + row.icon, import.meta.url),
    );
    assert.equal(image.subarray(0, 4).toString(), "RIFF");
    assert.equal(image.subarray(8, 12).toString(), "WEBP");
  }
});

test("K.K. collection includes special songs and excludes non-collectible tracks", () => {
  const ids = new Set(songs.map((row) => row.id));
  for (const gameId of [2495, 4312, 4313, 4314, 4318])
    assert.ok(ids.has("song-" + gameId));
  for (const gameId of [1, 2, 3]) assert.ok(!ids.has("song-" + gameId));
  assert.ok(!songs.some((row) => /Miss[123]/i.test(row.icon)));
});

test("K.K. song archives validate IDs and support search plus missing-only filtering", () => {
  const valid = { version: 1, owned: [songs[0].id, songs[4].id] };
  assert.deepEqual(parseSongSave(JSON.stringify(valid)), valid);
  for (const bad of [
    null,
    { ...valid, version: 2 },
    { ...valid, owned: "song-2405" },
    { ...valid, owned: ["song-unknown"] },
    { ...valid, owned: [songs[0].id, songs[0].id] },
  ]) {
    assert.throws(() => parseSongSave(JSON.stringify(bad)));
  }

  assert.deepEqual(
    matchingSongs({ query: "k.k. chorale", missing: false }, emptySongSave()),
    [songs[0]],
  );
  assert.deepEqual(
    matchingSongs({ query: "赞美", missing: false }, emptySongSave()),
    [songs[0]],
  );
  assert.equal(
    matchingSongs({ query: "", missing: true }, valid).length,
    105,
  );
  assert.deepEqual(
    matchingSongs({ query: "", status: "owned" }, valid).map((row) => row.id),
    valid.owned,
  );
});
