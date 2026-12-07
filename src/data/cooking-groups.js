export const categoryLabels = {
  savory: "咸味",
  sweet: "甜味",
};

export const ingredientCategoryLabels = {
  plant: "植物原料",
  seafood: "海鲜食材",
  pantry: "基础加工",
};

export const ingredientAtlasCategories = [
  {
    id: "plant",
    label: ingredientCategoryLabels.plant,
    names: [
      "apple",
      "cherry",
      "coconut",
      "orange",
      "peach",
      "pear",
      "green pumpkin",
      "orange pumpkin",
      "white pumpkin",
      "yellow pumpkin",
      "flat mushroom",
      "rare mushroom",
      "round mushroom",
      "skinny mushroom",
      "carrot",
      "potato",
      "sugarcane",
      "tomato",
      "wheat",
      "10 turnips",
      "bamboo shoot",
      "clump of weeds",
      "seaweed",
    ],
  },
  {
    id: "seafood",
    label: ingredientCategoryLabels.seafood,
    names: [
      "salmon",
      "anchovy",
      "barred knifejaw",
      "blue marlin",
      "dab",
      "horse mackerel",
      "olive flounder",
      "red snapper",
      "sea bass",
      "scallop",
      "squid",
      "sweet shrimp",
      "tiger prawn",
      "manila clam",
    ],
  },
  {
    id: "pantry",
    label: ingredientCategoryLabels.pantry,
    names: [
      "brown sugar",
      "sugar",
      "flour",
      "whole-wheat flour",
      "tomato puree",
    ],
  },
];

export const sortLabels = {
  name: "中文名",
  ingredients: "食材数量",
  sellDesc: "售价从高到低",
  nameEn: "英文名",
};
