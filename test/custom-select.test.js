import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { customSelect } from "../src/custom-select.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceDirectory = path.join(root, "src");

test("shared custom select renders a hidden input-backed listbox", () => {
  const markup = customSelect({
    id: "sort-order",
    value: "name",
    options: [
      { value: "name", label: "中文名" },
      { value: "items", label: "食材数量" },
    ],
    ariaLabel: "排序方式",
  });

  assert.match(markup, /data-custom-select-input/);
  assert.match(markup, /aria-haspopup="listbox"/);
  assert.match(markup, /role="listbox"/);
  assert.doesNotMatch(markup, /<\s*(?:select|option|optgroup)\b/i);
});

test("source templates do not use native select controls", async () => {
  const sourceFiles = (await readdir(sourceDirectory))
    .filter((file) => file.endsWith(".js"))
    .sort();
  const violations = [];

  for (const file of sourceFiles) {
    const source = await readFile(path.join(sourceDirectory, file), "utf8");
    if (/<\s*(?:select|option|optgroup)\b/i.test(source)) {
      violations.push(file);
    }
  }

  assert.deepEqual(violations, []);
});
