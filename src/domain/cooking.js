import cookingData from "../data/cooking.json" with { type: "json" };

export const recipes = cookingData.recipes;
export const ingredients = cookingData.ingredients;
export const storageKey = "acnh-island-handbook.cooking.v1";

const recipeIds = new Set(recipes.map((row) => row.id));

export const emptySave = () => ({
  version: 1,
  learned: [],
});

export function parseSave(text) {
  const data = JSON.parse(text);
  if (
    data?.version !== 1 ||
    !Array.isArray(data.learned) ||
    data.learned.some((id) => typeof id !== "string" || !recipeIds.has(id)) ||
    new Set(data.learned).size !== data.learned.length
  ) {
    throw new Error("无法识别这份料理食谱存档");
  }
  return {
    version: 1,
    learned: [...data.learned],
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

export function countLearned(save) {
  return save.learned.length;
}

export function toggleLearned(save, recipeId, enabled) {
  if (!recipeIds.has(recipeId)) {
    throw new Error("无法识别该料理食谱记录");
  }
  const ids = new Set(save.learned);
  const nextEnabled = enabled === undefined ? !ids.has(recipeId) : Boolean(enabled);
  if (nextEnabled) ids.add(recipeId);
  else ids.delete(recipeId);
  return {
    version: 1,
    learned: [...ids],
  };
}

export function batchSetLearned(save, ids, learned) {
  const targetSet = new Set(ids.filter((id) => recipeIds.has(id)));
  if (!targetSet.size) return save;
  const current = save.learned;
  const next = learned
    ? [...current, ...[...targetSet].filter((id) => !current.includes(id))]
    : current.filter((id) => !targetSet.has(id));
  return {
    version: 1,
    learned: next,
  };
}

/**
 * Matches recipes against a set of pantry ingredient English names.
 * Returns { readyToCook, oneMissing }.
 */
export function matchPantry(pantryNames, recipeList = recipes) {
  const pantry = pantryNames instanceof Set ? pantryNames : new Set(pantryNames);
  if (!pantry.size) {
    return { readyToCook: [], oneMissing: [] };
  }
  const readyToCook = [];
  const oneMissing = [];
  for (const recipe of recipeList) {
    const missing = [];
    for (const ing of recipe.ingredients) {
      if (ing.nameEn && !pantry.has(ing.nameEn)) {
        missing.push(ing.nameZh || ing.nameEn);
      }
    }
    if (missing.length === 0) {
      readyToCook.push({ recipe, missingIngredientNames: [] });
    } else if (missing.length === 1) {
      oneMissing.push({ recipe, missingIngredientNames: missing });
    }
  }
  readyToCook.sort(
    (a, b) =>
      (b.recipe.sell ?? 0) - (a.recipe.sell ?? 0) ||
      a.recipe.nameZh.localeCompare(b.recipe.nameZh, "zh-CN"),
  );
  oneMissing.sort((a, b) => a.recipe.nameZh.localeCompare(b.recipe.nameZh, "zh-CN"));
  return { readyToCook, oneMissing };
}
