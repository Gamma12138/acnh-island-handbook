export const storageKey = "acnh-island-handbook.flowers.v1";
export const MAX_NOTE_LENGTH = 120;

export function routeKey(speciesId, targetColor) {
  return `${speciesId}:${targetColor}`;
}

export const emptySave = () => ({
  version: 1,
  completedRouteSteps: {},
  routeNotes: {},
});

export function parseSave(text) {
  const data = JSON.parse(text);
  if (data?.version !== 1 || typeof data !== "object") {
    throw new Error("无法识别花卉培育进度数据");
  }
  const rawSteps = data.completedRouteSteps ?? {};
  const rawNotes = data.routeNotes ?? {};
  if (
    typeof rawSteps !== "object" ||
    Array.isArray(rawSteps) ||
    typeof rawNotes !== "object" ||
    Array.isArray(rawNotes)
  ) {
    throw new Error("无法识别花卉培育进度数据");
  }

  const completedRouteSteps = {};
  for (const [key, list] of Object.entries(rawSteps)) {
    if (!Array.isArray(list)) {
      throw new Error("无法识别花卉培育进度数据");
    }
    const normalized = [
      ...new Set(
        list
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 1),
      ),
    ].sort((a, b) => a - b);
    if (normalized.length > 0) {
      completedRouteSteps[key] = normalized;
    }
  }

  const routeNotes = {};
  for (const [key, note] of Object.entries(rawNotes)) {
    if (typeof note !== "string") {
      throw new Error("无法识别花卉培育进度数据");
    }
    const trimmed = note.trim().slice(0, MAX_NOTE_LENGTH);
    if (trimmed) {
      routeNotes[key] = trimmed;
    }
  }

  return {
    version: 1,
    completedRouteSteps,
    routeNotes,
  };
}

export function loadSave(storage) {
  const target = storage ?? (typeof localStorage === "undefined" ? null : localStorage);
  if (!target) return emptySave();
  const raw = target.getItem(storageKey);
  return raw === null ? emptySave() : parseSave(raw);
}

export function saveArchive(save, storage) {
  const target = storage ?? (typeof localStorage === "undefined" ? null : localStorage);
  const normalized = parseSave(JSON.stringify(save));
  if (target) {
    target.setItem(storageKey, JSON.stringify(normalized));
  }
  return normalized;
}

export function completedStepsFor(save, speciesId, targetColor) {
  return new Set(save.completedRouteSteps[routeKey(speciesId, targetColor)] ?? []);
}

export function noteFor(save, speciesId, targetColor) {
  return save.routeNotes[routeKey(speciesId, targetColor)] ?? "";
}

export function toggleRouteStep(save, speciesId, targetColor, stepNumber) {
  const key = routeKey(speciesId, targetColor);
  const existing = save.completedRouteSteps[key] ?? [];
  const next = existing.includes(stepNumber)
    ? existing.filter((n) => n !== stepNumber)
    : [...existing, stepNumber].sort((a, b) => a - b);
  const completedRouteSteps = { ...save.completedRouteSteps };
  if (next.length === 0) {
    delete completedRouteSteps[key];
  } else {
    completedRouteSteps[key] = next;
  }
  return {
    ...save,
    completedRouteSteps,
  };
}

export function setRouteNote(save, speciesId, targetColor, note) {
  const key = routeKey(speciesId, targetColor);
  const trimmed = String(note ?? "").trim().slice(0, MAX_NOTE_LENGTH);
  const routeNotes = { ...save.routeNotes };
  if (!trimmed) {
    delete routeNotes[key];
  } else {
    routeNotes[key] = trimmed;
  }
  return {
    ...save,
    routeNotes,
  };
}
