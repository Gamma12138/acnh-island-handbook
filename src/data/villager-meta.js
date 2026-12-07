export const pageSize = 30;

export const statusOrders = {
  met: ["all", "met", "missing"],
  photos: ["all", "have", "missing"],
  resident: ["all", "resident", "missing"],
};

export const statusLabels = {
  met: {
    all: "全部相遇",
    met: "已相遇",
    missing: "未相遇",
  },
  photos: {
    all: "全部照片",
    have: "有照片",
    missing: "无照片",
  },
  resident: {
    all: "全部居民",
    resident: "现居岛上",
    missing: "非现居",
  },
};

export const filterDefaults = {
  villagers: {
    query: "",
    species: "all",
    personality: "all",
    gender: "all",
    hobby: "all",
    birthdayMonth: "all",
    metStatus: "all",
    photoStatus: "all",
    residentStatus: "all",
  },
  npcs: {
    query: "",
    category: "all",
    metStatus: "all",
    photoStatus: "all",
  },
  archive: {
    query: "",
    archiveStatus: "all",
    platform: "all",
    game: "all",
    category: "all",
    metStatus: "all",
    photoStatus: "all",
  },
};

export const fieldLabels = {
  speciesEn: {
    Alligator: "鳄鱼",
    Anteater: "食蚁兽",
    Bear: "熊",
    Bird: "鸟",
    Bull: "公牛",
    Cat: "猫",
    Chicken: "鸡",
    Cow: "奶牛",
    Cub: "小熊",
    "Bear cub": "小熊",
    Deer: "鹿",
    Dog: "狗",
    Duck: "鸭子",
    Eagle: "老鹰",
    Elephant: "大象",
    Frog: "青蛙",
    Goat: "山羊",
    Gorilla: "大猩猩",
    Hamster: "仓鼠",
    Hippo: "河马",
    Horse: "马",
    Kangaroo: "袋鼠",
    Koala: "考拉",
    Lion: "狮子",
    Monkey: "猴子",
    Mouse: "老鼠",
    Octopus: "章鱼",
    Ostrich: "鸵鸟",
    Penguin: "企鹅",
    Pig: "猪",
    Rabbit: "兔子",
    Rhino: "犀牛",
    Rhinoceros: "犀牛",
    Sheep: "羊",
    Squirrel: "松鼠",
    Tiger: "老虎",
    Wolf: "狼",
  },
  personalityEn: {
    "Big Sister": "大姐姐",
    Cranky: "暴躁",
    Jock: "运动",
    Lazy: "悠闲",
    Normal: "普通",
    Peppy: "元气",
    Smug: "自恋",
    Snooty: "成熟",
  },
  genderEn: {
    Female: "女",
    Male: "男",
  },
  hobbyEn: {
    Education: "教育",
    Fashion: "时尚",
    Fitness: "健身",
    Music: "音乐",
    Nature: "自然",
    Play: "玩耍",
  },
};

export function uniqueOptions(rows, field, labelMap = {}) {
  const values = [...new Set(rows.map((row) => row[field]).filter(Boolean))].sort(
    (a, b) => (labelMap[a] ?? a).localeCompare(labelMap[b] ?? b, "zh-CN"),
  );
  return values.map((value) => ({
    value,
    label: labelMap[value] ?? value,
  }));
}

export function modeGroup(mode) {
  return mode === "npcs" ? "npcs" : mode === "archive" ? "archive" : "villagers";
}

export function emptyFilters(mode) {
  return { ...filterDefaults[mode] };
}
