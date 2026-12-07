export const SPECTRUM_MAGIC = "KKS1";
export const SPECTRUM_HEADER_BYTES = 16;

const MAX_CACHE_ENTRIES = 3;
const spectrumCache = new Map();
let manifestPromise = null;

/**
 * Decodes a KKS1 binary buffer into a SongSpectrum object.
 */
export function decodeSpectrum(songId, buffer, expectedFrames = null) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.byteLength < SPECTRUM_HEADER_BYTES) {
    throw new Error(`Spectrum truncated for ${songId}`);
  }
  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (magic !== SPECTRUM_MAGIC) {
    throw new Error(`Invalid spectrum magic for ${songId}: ${magic}`);
  }
  const version = bytes[4];
  if (version !== 1) {
    throw new Error(`Unsupported spectrum version for ${songId}: ${version}`);
  }
  const bands = bytes[5];
  const fps = bytes[6];
  if (bands <= 0 || fps <= 0) {
    throw new Error(`Invalid spectrum dimensions for ${songId}`);
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, SPECTRUM_HEADER_BYTES);
  const frameCount = view.getUint32(8, true);
  const durationMs = view.getUint32(12, true);
  if (frameCount <= 0 || durationMs <= 0) {
    throw new Error(`Invalid spectrum frameCount/durationMs for ${songId}`);
  }
  if (expectedFrames != null && frameCount !== expectedFrames) {
    throw new Error(`Spectrum frameCount mismatch for ${songId}`);
  }
  const expectedSize = SPECTRUM_HEADER_BYTES + frameCount * bands;
  if (bytes.byteLength !== expectedSize) {
    throw new Error(`Spectrum size mismatch for ${songId}`);
  }
  return {
    songId,
    bands,
    fps,
    frameCount,
    durationMs,
    frames: bytes.subarray(SPECTRUM_HEADER_BYTES),
  };
}

/**
 * Writes linearly interpolated normalized 0..1 band energies for positionMs into outBands.
 */
export function sampleSpectrum(spectrum, positionMs, outBands) {
  const count = Math.min(spectrum.bands, outBands.length);
  if (count <= 0) return;
  if (spectrum.frameCount <= 0 || spectrum.fps <= 0) {
    outBands.fill(0, 0, count);
    return;
  }
  const maxFrame = spectrum.frameCount - 1;
  const rawFrame = Math.min(
    maxFrame,
    Math.max(0, (Math.max(0, positionMs) / 1000) * spectrum.fps),
  );
  const index0 = Math.floor(rawFrame);
  const index1 = Math.min(maxFrame, index0 + 1);
  const fraction = rawFrame - index0;
  const offset0 = index0 * spectrum.bands;
  const offset1 = index1 * spectrum.bands;
  const frames = spectrum.frames;
  for (let band = 0; band < count; band++) {
    const v0 = frames[offset0 + band] / 255;
    const v1 = frames[offset1 + band] / 255;
    outBands[band] = v0 + (v1 - v0) * fraction;
  }
}

export async function loadSpectrumManifest(baseUrl = "/") {
  if (!manifestPromise) {
    manifestPromise = fetch(`${baseUrl}assets/spectra/manifest.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .catch((err) => {
        manifestPromise = null;
        throw err;
      });
  }
  return manifestPromise;
}

export async function loadSongSpectrum(songId, baseUrl = "/", signal) {
  if (spectrumCache.has(songId)) {
    const cached = spectrumCache.get(songId);
    spectrumCache.delete(songId);
    spectrumCache.set(songId, cached);
    return cached;
  }
  const manifest = await loadSpectrumManifest(baseUrl);
  if (signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }
  const entry = manifest?.songs?.[songId];
  if (!entry?.file) return null;
  const relPath = entry.file.startsWith("spectra/")
    ? entry.file
    : `spectra/${entry.file}`;
  const url = `${baseUrl}assets/${relPath}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buffer = await res.arrayBuffer();
  const decoded = decodeSpectrum(songId, buffer, entry.frames);
  spectrumCache.set(songId, decoded);
  if (spectrumCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = spectrumCache.keys().next().value;
    spectrumCache.delete(oldestKey);
  }
  return decoded;
}
