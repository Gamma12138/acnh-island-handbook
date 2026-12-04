import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  catalog,
  activeAt,
  matching,
  periods,
  parseSave,
  emptySave,
} from "../src/catalog-data.js";

test("All 200 numbered entries have local WebPs, Chinese names and 24 month columns", () => {
  for (const [kind, n] of Object.entries({ fish: 80, bug: 80, sea: 40 })) {
    const rows = catalog.filter((row) => row.kind === kind);
    assert.deepEqual(
      rows.map((row) => row.num),
      Array.from({ length: n }, (_, i) => i + 1),
    );
    for (const row of rows) {
      assert.match(row.name, /\p{Script=Han}/u);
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
test("Validated backups round-trip, reject invalid entries and drive missing-only queries", () => {
  const id = catalog[0].id,
    save = { version: 1, hemisphere: "south", donated: [id] };
  assert.deepEqual(parseSave(JSON.stringify(save)), save);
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
      save,
    ).length,
    79,
  );
});
