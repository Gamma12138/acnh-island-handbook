import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const components = path.join(root, "src", "components");
const views = path.join(root, "src", "views");

async function vueFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await vueFiles(full)));
    else if (entry.name.endsWith(".vue")) files.push(full);
  }
  return files;
}

test("SelectMenu exposes listbox semantics instead of a native select", async () => {
  const source = await readFile(path.join(components, "SelectMenu.vue"), "utf8");
  assert.match(source, /aria-haspopup="listbox"/);
  assert.match(source, /role="listbox"/);
  assert.match(source, /role="option"/);
  assert.doesNotMatch(source, /<\s*(?:select|option|optgroup)\b/i);
});

test("Vue templates do not use native select controls", async () => {
  const sourceFiles = [
    ...(await vueFiles(components)),
    ...(await vueFiles(views)),
    path.join(root, "src", "App.vue"),
  ];
  const violations = [];

  for (const file of sourceFiles) {
    const source = await readFile(file, "utf8");
    if (/<\s*(?:select|option|optgroup)\b/i.test(source)) {
      violations.push(path.relative(root, file));
    }
  }

  assert.deepEqual(violations, []);
});
