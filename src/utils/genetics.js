import table from "../data/phenotypes.json" with { type: "json" };
import { flowers } from "../data/flowers.js";

export const phenotype = table;
// Teaching notation: each table digit counts uppercase copies at that locus.
export function alleleFormula(gene) {
  return Array.from(gene, (digit, i) => {
    const upper = "ABCD"[i];
    const lower = upper.toLowerCase();
    return [lower + lower, upper + lower, upper + upper][digit];
  }).join(" ");
}
const add = (bag, key, mass) => {
  bag[key] = (bag[key] || 0) + mass;
};

// Each trit counts alleles transmitted with probability 0, 1/2 or 1.
export function crossGenes(a, b) {
  let result = { "": 1 };
  for (let i = 0; i < a.length; i++) {
    const x = Number(a[i]) / 2,
      y = Number(b[i]) / 2;
    const choices = [(1 - x) * (1 - y), x * (1 - y) + (1 - x) * y, x * y];
    const next = {};
    for (const [prefix, probability] of Object.entries(result)) {
      choices.forEach((chance, digit) => {
        if (chance) next[prefix + digit] = probability * chance;
      });
    }
    result = next;
  }
  return result;
}
export function crossPools(a, b) {
  const result = {};
  for (const [left, pa] of Object.entries(a)) {
    for (const [right, pb] of Object.entries(b)) {
      for (const [gene, p] of Object.entries(crossGenes(left, right)))
        add(result, gene, pa * pb * p);
    }
  }
  return result;
}
export function groupColors(sp, genes) {
  const grouped = {};
  for (const [gene, p] of Object.entries(genes))
    add(grouped, table[sp][gene], p);
  return grouped;
}
const cache = new Map();
export function resolveSource(sp, id) {
  const key = sp + "/" + id;
  if (cache.has(key)) return cache.get(key);
  if (id.startsWith("seed:")) return { [flowers[sp].seeds[id.slice(5)]]: 1 };
  const { color, parents } = flowers[sp].nodes[id];
  const offspring = crossPools(
    ...parents.map((parent) => resolveSource(sp, parent)),
  );
  const matches = Object.entries(offspring).filter(
    ([gene]) => table[sp][gene] === color,
  );
  const total = matches.reduce((sum, [, p]) => sum + p, 0);
  if (!total) throw new Error("Impossible recipe: " + key);
  const selected = Object.fromEntries(
    matches.map(([gene, p]) => [gene, p / total]),
  );
  cache.set(key, selected);
  return selected;
}
export function variants(sp, selection) {
  if (selection.startsWith("gene:")) return [{ [selection.slice(5)]: 1 }];
  if (selection.startsWith("unknown:")) {
    return Object.entries(table[sp])
      .filter(([, color]) => color === selection.slice(8))
      .map(([gene]) => ({ [gene]: 1 }));
  }
  return [resolveSource(sp, selection)];
}
export function calculate(sp, a, b) {
  const geneRanges = {},
    colorRanges = {};
  let count = 0;
  function include(ranges, distribution) {
    for (const [key, value] of Object.entries(distribution)) {
      const range = (ranges[key] ||= { min: count ? 0 : value, max: 0 });
      range.min = Math.min(range.min, value);
      range.max = Math.max(range.max, value);
    }
    for (const key of Object.keys(ranges))
      if (!(key in distribution)) ranges[key].min = 0;
  }
  const right = variants(sp, b);
  for (const left of variants(sp, a))
    for (const pool of right) {
      const genes = crossPools(left, pool);
      include(geneRanges, genes);
      include(colorRanges, groupColors(sp, genes));
      count++;
    }
  return { genes: geneRanges, colors: colorRanges, uncertain: count > 1 };
}
