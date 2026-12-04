import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDir = path.join(root, "public", "assets", "facilities");

const facilityFiles = {
  museum: "Museum NH Map Icon.png",
  airport: "Airport (Blue) NH Map Icon.png",
  "resident-services": "Resident Services NH Map Icon.png",
  "nooks-cranny": "Nook's Cranny NH Map Icon.png",
  "able-sisters": "Able Sisters NH Map Icon.png",
  hotel: "Hotel NH Map Icon.png",
};

const miniMapFiles = {
  "mini-museum": "Museum NH Map Icon Small.png",
  "mini-airport": "Airport NH Map Icon Small.png",
  "mini-resident-services": "Resident Services NH Map Icon Small.png",
  "mini-nooks-cranny": "Nook's Cranny NH Map Icon Small.png",
};

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { "user-agent": "acnh-island-handbook-facility-sync/1.0" },
  });
  if (!response.ok) {
    throw new Error(`请求失败 ${response.status} ${url}`);
  }
  return response.json();
}

async function sourceUrl(filename) {
  const endpoint =
    "https://nookipedia.com/w/api.php?action=query&titles=" +
    encodeURIComponent(`File:${filename}`) +
    "&prop=imageinfo&iiprop=url&format=json";
  const data = await fetchJson(endpoint);
  const page = Object.values(data.query?.pages ?? {})[0];
  const url = page?.imageinfo?.[0]?.url;
  if (!url) throw new Error(`找不到设施素材 ${filename}`);
  return url;
}

async function main() {
  await mkdir(outputDir, { recursive: true });
  const sources = {};

  for (const [key, filename] of Object.entries(facilityFiles)) {
    const url = await sourceUrl(filename);
    const response = await fetch(url, {
      headers: { "user-agent": "Mozilla/5.0 ACNH Handbook facility sync" },
    });
    if (!response.ok) {
      throw new Error(`素材下载失败 ${response.status} ${url}`);
    }
    const source = Buffer.from(await response.arrayBuffer());
    await sharp(source)
      .resize({ width: 128, height: 128, fit: "contain" })
      .webp({ quality: 92, alphaQuality: 100, effort: 5 })
      .toFile(path.join(outputDir, `${key}.webp`));
    sources[`facilities/${key}.webp`] = url;
  }

  for (const [key, filename] of Object.entries(miniMapFiles)) {
    const url = await sourceUrl(filename);
    const response = await fetch(url, {
      headers: { "user-agent": "Mozilla/5.0 ACNH Handbook facility sync" },
    });
    if (!response.ok) {
      throw new Error(`小地图素材下载失败 ${response.status} ${url}`);
    }
    const source = Buffer.from(await response.arrayBuffer());
    await sharp(source)
      .webp({ lossless: true, effort: 6 })
      .toFile(path.join(outputDir, `${key}.webp`));
    sources[`facilities/${key}.webp`] = url;
  }

  await writeFile(
    path.join(outputDir, "sources.json"),
    `${JSON.stringify(sources, null, 2)}\n`,
  );
  console.log(`已生成 ${Object.keys(sources).length} 个本地设施图标`);
}

await main();
