import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const assetsDir = path.join(root, "public", "assets", "cooking");
const recipesDir = path.join(assetsDir, "recipes");
const ingredientsDir = path.join(assetsDir, "ingredients");
const dataFile = path.join(root, "src", "data", "cooking.json");

const sources = {
  recipes:
    "https://raw.githubusercontent.com/Norviah/animal-crossing/master/json/raw/data/Recipes.json",
  items:
    "https://raw.githubusercontent.com/Norviah/animal-crossing/master/json/combined/Items.min.json",
  seaCreatures:
    "https://raw.githubusercontent.com/Norviah/animal-crossing/master/json/raw/data/Sea%20Creatures.json",
};

const materialAliases = new Map([
  ["10 turnips", "turnips"],
]);

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { "user-agent": "acnh-island-handbook-cooking-sync/1.0" },
  });
  if (!response.ok) {
    throw new Error(`数据请求失败 ${response.status} ${url}`);
  }
  return response.json();
}

function imageUrl(value) {
  return value?.match(/https:\/\/[^"]+/)?.[0] ?? "";
}

function slug(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function downloadWebp(url, output) {
  const response = await fetch(url, {
    headers: { "user-agent": "Mozilla/5.0 ACNH Handbook cooking sync" },
  });
  if (!response.ok) {
    throw new Error(`素材下载失败 ${response.status} ${url}`);
  }
  const source = Buffer.from(await response.arrayBuffer());
  await sharp(source)
    .resize({
      width: 256,
      height: 256,
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      withoutEnlargement: true,
    })
    .webp({ quality: 94, alphaQuality: 100, effort: 6 })
    .toFile(output);
}

async function mapLimit(rows, limit, worker) {
  let nextIndex = 0;
  const results = new Array(rows.length);
  async function run() {
    while (nextIndex < rows.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await worker(rows[index], index);
    }
  }
  await Promise.all(Array.from({ length: limit }, run));
  return results;
}

function recipeIngredients(recipe, itemsByName) {
  const ingredients = [];
  for (let index = 1; index <= 6; index += 1) {
    const nameEn = recipe[`Material ${index}`];
    const quantity = recipe[`#${index}`];
    if (!nameEn || !quantity) continue;
    const item = itemsByName.get(nameEn) ?? itemsByName.get(materialAliases.get(nameEn));
    ingredients.push({
      nameEn,
      nameZh:
        item?.translations?.cNzh ??
        itemsByName.get(materialAliases.get(nameEn))?.translations?.cNzh ??
        nameEn,
      quantity,
    });
  }
  return ingredients;
}

async function main() {
  const [recipeRows, items, seaCreatures] = await Promise.all([
    fetchJson(sources.recipes),
    fetchJson(sources.items),
    fetchJson(sources.seaCreatures),
  ]);

  const cookingRows = recipeRows.filter((recipe) =>
    ["Savory", "Sweet"].includes(recipe.Category),
  );
  if (cookingRows.length !== 141) {
    throw new Error(`料理数量异常：预期 141，实际 ${cookingRows.length}`);
  }

  const itemsById = new Map(items.map((item) => [item.internalId, item]));
  const itemsByName = new Map(items.map((item) => [item.name, item]));
  const plantItemsByName = new Map(
    items
      .filter((item) => item.tag === "Plants")
      .map((item) => [item.name, item]),
  );

  const turnips = itemsByName.get("turnips");
  if (!turnips) throw new Error("找不到大头菜素材记录");
  plantItemsByName.set("10 turnips", turnips);

  const seaweed = seaCreatures.find((row) => row.Name === "seaweed");
  if (!seaweed) throw new Error("找不到海苔素材记录");

  const plantNames = new Set();
  for (const recipe of cookingRows) {
    for (const ingredient of recipeIngredients(recipe, itemsByName)) {
      if (plantItemsByName.has(ingredient.nameEn)) {
        plantNames.add(ingredient.nameEn);
      }
      if (ingredient.nameEn === "seaweed") {
        plantNames.add(ingredient.nameEn);
      }
    }
  }
  if (plantNames.size !== 23) {
    throw new Error(`植物原料数量异常：预期 23，实际 ${plantNames.size}`);
  }

  await Promise.all([
    mkdir(recipesDir, { recursive: true }),
    mkdir(ingredientsDir, { recursive: true }),
    mkdir(path.dirname(dataFile), { recursive: true }),
  ]);

  const sourceRows = {};
  const recipes = await mapLimit(cookingRows, 8, async (recipe) => {
    const recipeId = Number(recipe["Internal ID"]);
    const craftedItemId = Number(recipe["Crafted Item Internal ID"]);
    const craftedItem = itemsById.get(craftedItemId);
    const nameZh = craftedItem?.translations?.cNzh ?? recipe.Name;
    const key = `${recipeId}-${slug(recipe.Name)}`;
    const relativeImage = `assets/cooking/recipes/${key}.webp`;
    const url = imageUrl(recipe.Image);
    if (!url) throw new Error(`料理缺少素材地址：${recipe.Name}`);
    await downloadWebp(url, path.join(recipesDir, `${key}.webp`));
    sourceRows[`cooking/recipes/${key}.webp`] = url;
    return {
      id: `recipe-${recipeId}`,
      recipeInternalId: recipeId,
      craftedItemId,
      nameEn: recipe.Name,
      nameZh,
      category: recipe.Category.toLowerCase(),
      sell: recipe.Sell,
      image: relativeImage,
      ingredients: recipeIngredients(recipe, itemsByName),
    };
  });

  const plantIngredients = await mapLimit(
    [...plantNames].sort(),
    8,
    async (nameEn) => {
      if (nameEn === "seaweed") {
        const key = `${seaweed["Internal ID"]}-${slug(nameEn)}`;
        const relativeImage = `assets/cooking/ingredients/${key}.webp`;
        const url = imageUrl(seaweed["Icon Image"]);
        await downloadWebp(url, path.join(ingredientsDir, `${key}.webp`));
        sourceRows[`cooking/ingredients/${key}.webp`] = url;
        return {
          id: `sea-creature-${seaweed["Internal ID"]}`,
          internalId: seaweed["Internal ID"],
          nameEn,
          nameZh: itemsByName.get(nameEn)?.translations?.cNzh ?? "海苔",
          category: "plant",
          image: relativeImage,
        };
      }

      const item = plantItemsByName.get(nameEn);
      const key = `${item.internalId}-${slug(item.name)}`;
      const relativeImage = `assets/cooking/ingredients/${key}.webp`;
      const url = item.inventoryImage;
      if (!url) throw new Error(`植物原料缺少素材地址：${item.name}`);
      await downloadWebp(url, path.join(ingredientsDir, `${key}.webp`));
      sourceRows[`cooking/ingredients/${key}.webp`] = url;
      return {
        id: `item-${item.internalId}`,
        internalId: item.internalId,
        nameEn,
        canonicalNameEn: item.name,
        nameZh: item.translations?.cNzh ?? item.name,
        category: "plant",
        image: relativeImage,
      };
    },
  );

  const counts = {
    recipes: recipes.length,
    savory: recipes.filter((recipe) => recipe.category === "savory").length,
    sweet: recipes.filter((recipe) => recipe.category === "sweet").length,
    plantIngredients: plantIngredients.length,
  };

  await Promise.all([
    writeFile(
      dataFile,
      `${JSON.stringify(
        {
          version: 1,
          counts,
          sources: {
            recipes: sources.recipes,
            items: sources.items,
            seaCreatures: sources.seaCreatures,
          },
          recipes,
          plantIngredients,
        },
        null,
        2,
      )}\n`,
    ),
    writeFile(
      path.join(assetsDir, "sources.json"),
      `${JSON.stringify(sourceRows, null, 2)}\n`,
    ),
  ]);

  console.log(
    `已生成 ${counts.recipes} 道料理和 ${counts.plantIngredients} 种植物原料的 WebP 素材`,
  );
}

await main();
