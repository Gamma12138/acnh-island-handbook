import { readdir, stat } from "node:fs/promises";
import path from "node:path";

const assetRoot = path.resolve("dist/assets");
const maximumChunkBytes = 500_000;

async function findJavaScriptFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await findJavaScriptFiles(entryPath)));
    } else if (entry.isFile() && entry.name.endsWith(".js")) {
      files.push(entryPath);
    }
  }
  return files;
}

const files = await findJavaScriptFiles(assetRoot);
const chunks = await Promise.all(
  files.map(async (file) => ({
    file: path.relative(assetRoot, file),
    bytes: (await stat(file)).size,
  })),
);
const oversized = chunks.filter(({ bytes }) => bytes > maximumChunkBytes);

if (oversized.length > 0) {
  console.error("JavaScript chunk size check failed:");
  for (const chunk of oversized) {
    console.error(`- ${chunk.file}: ${(chunk.bytes / 1000).toFixed(2)} kB`);
  }
  process.exitCode = 1;
} else {
  console.log(
    `JavaScript chunk size check passed (${chunks.length} files, 500 kB limit).`,
  );
}
