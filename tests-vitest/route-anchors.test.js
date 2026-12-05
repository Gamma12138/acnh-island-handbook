import { describe, expect, it } from "vite-plus/test";
import fs from "node:fs";
import path from "node:path";
import { router } from "../src/router/index.js";

const views = path.resolve(import.meta.dirname, "..", "src", "views");
const sectionIds = [];

for (const file of fs.readdirSync(views).filter((name) => name.endsWith(".vue"))) {
  const source = fs.readFileSync(path.join(views, file), "utf8");
  for (const match of source.matchAll(/<section[^>]*\bid="([^"]+)"/g)) {
    sectionIds.push(match[1]);
  }
}

describe("mobile route anchors", () => {
  it("uses view-prefixed top-level section ids", () => {
    expect(sectionIds.length).toBeGreaterThan(0);
    for (const id of sectionIds) expect(id).toMatch(/^view-/);
  });

  it("does not reuse route slugs as section ids", () => {
    const routeSlugs = new Set(
      router
        .getRoutes()
        .map((record) => record.path.split("/")[1])
        .filter((slug) => slug && !slug.includes(":")),
    );

    for (const id of sectionIds) {
      expect(routeSlugs.has(id)).toBe(false);
    }
  });
});
