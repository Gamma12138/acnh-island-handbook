import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { flowers, flowerName, routeNodes } from "../src/data/flowers.js";
import {
  alleleFormula,
  phenotype,
  resolveSource,
  crossGenes,
  crossPools,
  groupColors,
  calculate,
} from "../src/utils/genetics.js";

const total = (values) => Object.values(values).reduce((a, b) => a + b, 0);
test("Official flower labels preserve species-specific colour names", () => {
  assert.equal(flowerName("pansy", "orange"), "红黄三色堇");
  assert.equal(flowerName("rose", "orange"), "橙玫瑰");
});
test("Letter genotypes preserve each locus and Mendelian segregation", () => {
  assert.equal(alleleFormula("012"), "aa Bb CC");
  assert.equal(alleleFormula("1110"), "Aa Bb Cc dd");
  assert.equal(alleleFormula("2220"), "AA BB CC dd");
  assert.deepEqual(crossGenes("1", "1"), {0: 1/4, 1: 1/2, 2: 1/4});
  assert.equal(crossGenes("11", "11")["22"], 1/16);
});
test("Each genotype, seed and target has a corresponding local game icon", () => {
  for (const [sp, s] of Object.entries(flowers)) {
    const map = phenotype[sp];
    assert.equal(Object.keys(map).length, sp === "rose" ? 81 : 27);
    for (const [color, gene] of Object.entries(s.seeds))
      assert.equal(map[gene], color);
    for (const color of new Set([...Object.values(map), ...s.targets])) {
      assert.ok(
        existsSync(
          new URL(
            "../public/assets/flowers/" + sp + "-" + color + ".webp",
            import.meta.url,
          ),
        ),
      );
    }
  }
});
test("Every target can be reached from seeds, with the same odds in either parent order", () => {
  for (const [sp, s] of Object.entries(flowers))
    for (const target of s.targets) {
      const seen = new Set(Object.keys(s.seeds).map((c) => "seed:" + c));
      for (const id of routeNodes(sp, target)) {
        const { parents, color } = s.nodes[id];
        assert.ok(parents.every((p) => seen.has(p)));
        const [a, b] = parents.map((p) => resolveSource(sp, p));
        const genes = crossPools(a, b);
        assert.ok(Math.abs(total(genes) - 1) < 1e-12);
        assert.deepEqual(genes, crossPools(b, a));
        const p = groupColors(sp, genes)[color];
        assert.ok(p > 0);
        assert.deepEqual(calculate(sp, ...parents).colors[color], {
          min: p,
          max: p,
        });
        assert.ok(
          Object.keys(resolveSource(sp, id)).every(
            (g) => phenotype[sp][g] === color,
          ),
        );
        seen.add(id);
      }
      assert.ok(seen.has(target === "gold" ? "black" : target));
    }
});
test("Four-step blue rose route selects the required genotypes and has 1/64 final odds", () => {
  const route = routeNodes("rose", "blue");
  assert.deepEqual(
    route.map((id) => Object.keys(resolveSource("rose", id))),
    [["0020"], ["1011"], ["1110"], ["2220"]],
  );
  assert.deepEqual(
    route.map(
      (id) =>
        calculate("rose", ...flowers.rose.nodes[id].parents).colors[
          flowers.rose.nodes[id].color
        ].max,
    ),
    [1 / 4, 1 / 2, 1 / 8, 1 / 64],
  );
  assert.equal(
    calculate("rose", "seed:red", "seed:red").colors.blue,
    undefined,
  );
});
test("Green mums require the hybrid yellow parents", () => {
  assert.equal(
    calculate("mum", "specialYellow", "specialYellow").colors.green.max,
    1 / 16,
  );
  assert.equal(
    calculate("mum", "seed:yellow", "seed:yellow").colors.green,
    undefined,
  );
});
test("Colour-only parents produce bounds and source-selected mixtures retain their weights", () => {
  assert.deepEqual(crossGenes("1", "1"), { 0: 0.25, 1: 0.5, 2: 0.25 });
  assert.deepEqual(resolveSource("cosmos", "orange"), { 110: 0.5, 111: 0.5 });
  const range = calculate("rose", "unknown:red", "unknown:red").colors.blue;
  assert.equal(range.min, 0);
  assert.ok(range.max >= 1 / 64);
  assert.deepEqual(calculate("rose", "gene:1110", "gene:1110").colors.blue, {
    min: 1 / 64,
    max: 1 / 64,
  });
});
