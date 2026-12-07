import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { SONG_MOOD_BY_ID, songs } from "../src/domain/music.js";
import { decodeSpectrum, sampleSpectrum } from "../src/utils/spectrum.js";

test("all 107 K.K. songs have valid Saturday mood metadata", () => {
  assert.equal(songs.length, 107);
  for (const song of songs) {
    assert.ok(
      song.mood && SONG_MOOD_BY_ID[song.mood],
      `Missing or invalid mood for ${song.id}`,
    );
  }
});

test("spectrum manifest covers all 107 songs and KKS1 binary decodes cleanly", async () => {
  const manifestPath = path.resolve("public/assets/spectra/manifest.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  assert.equal(manifest.version, 1);
  assert.equal(manifest.bands, 32);
  assert.equal(Object.keys(manifest.songs).length, 107);

  const firstSong = songs[0];
  const entry = manifest.songs[firstSong.id];
  assert.ok(entry);
  const relPath = entry.file.startsWith("spectra/")
    ? entry.file
    : `spectra/${entry.file}`;
  const binPath = path.resolve("public/assets", relPath);
  const raw = await readFile(binPath);
  const decoded = decodeSpectrum(firstSong.id, raw, entry.frames);
  assert.equal(decoded.bands, 32);
  assert.equal(decoded.frameCount, entry.frames);

  const bands = new Float32Array(32);
  sampleSpectrum(decoded, 1500, bands);
  assert.ok(bands.every((v) => v >= 0 && v <= 1));
});
