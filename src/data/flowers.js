// Recipe parents refer to seed colours or earlier nodes of the same species.
export const colors = {
  blue: ["蓝", "#588ade"],
  purple: ["紫", "#9c79bf"],
  pink: ["粉", "#e995a9"],
  orange: ["橙", "#eb9e59"],
  black: ["黑", "#525666"],
  gold: ["金", "#c4a34b"],
  green: ["绿", "#7da85b"],
  red: ["红", "#dc6860"],
  white: ["白", "#faf9ed"],
  yellow: ["黄", "#edc54a"],
};
const cross = (color, a, b = a) => ({ color, parents: [a, b] });
const seed = (color) => "seed:" + color;
const w = seed("white"),
  r = seed("red"),
  y = seed("yellow"),
  o = seed("orange");
const pink = cross("pink", w, r),
  orange = cross("orange", y, r);
const black = cross("black", r),
  blue = cross("blue", w),
  purple = cross("purple", w);
const purpleFromRed = {
  blue,
  specialRed: cross("red", "blue", r),
  purple: cross("purple", "specialRed"),
};
function species(name, en, icon, seeds, targets, nodes) {
  return { name, en, icon, seeds, targets: targets.split(" "), nodes };
}
export const flowers = {
  rose: species(
    "玫瑰",
    "Rose",
    "red",
    { white: "0010", red: "2001", yellow: "0200" },
    "blue purple pink orange black gold",
    {
      purple,
      pink,
      orange,
      black,
      specialPink: cross("pink", "purple", r),
      specialRed: cross("red", "specialPink", y),
      blue: cross("blue", "specialRed"),
    },
  ),
  tulip: species(
    "郁金香",
    "Tulip",
    "yellow",
    { white: "001", red: "201", yellow: "020" },
    "purple pink orange black",
    { pink, orange, black, purple: cross("purple", "orange") },
  ),
  pansy: species(
    "三色堇",
    "Pansy",
    "blue",
    { white: "001", red: "200", yellow: "020" },
    "purple blue orange",
    { ...purpleFromRed, orange },
  ),
  cosmos: species(
    "波斯菊",
    "Cosmos",
    "pink",
    { white: "001", red: "200", yellow: "021" },
    "black pink orange",
    { pink, orange, black: cross("black", "orange") },
  ),
  lily: species(
    "百合",
    "Lily",
    "white",
    { white: "002", red: "201", yellow: "020" },
    "black pink orange",
    { pink, orange, black },
  ),
  hyacinth: species(
    "风信子",
    "Hyacinth",
    "purple",
    { white: "001", red: "201", yellow: "020" },
    "purple blue pink orange",
    { pink, orange, blue, purple: cross("purple", "orange") },
  ),
  windflower: species(
    "银莲花",
    "Windflower",
    "orange",
    { white: "001", red: "200", orange: "020" },
    "purple blue pink",
    { ...purpleFromRed, pink: cross("pink", o, r) },
  ),
  mum: species(
    "菊花",
    "Mum",
    "green",
    { white: "001", red: "200", yellow: "020" },
    "green purple pink",
    {
      pink,
      purple,
      specialYellow: cross("yellow", y, r),
      green: cross("green", "specialYellow"),
    },
  ),
};

const officialFlowerNames = {
  pansy: {
    orange: "红黄三色堇",
  },
};

export function flowerName(sp, color) {
  return officialFlowerNames[sp]?.[color] ?? colors[color][0] + flowers[sp].name;
}

export function routeNodes(sp, target) {
  const order = new Set();
  function add(id) {
    if (id.startsWith("seed:") || order.has(id)) return;
    flowers[sp].nodes[id].parents.forEach(add);
    order.add(id);
  }
  add(target === "gold" ? "black" : target);
  return [...order];
}
export function sourceColor(sp, id) {
  return id.startsWith("seed:") ? id.slice(5) : flowers[sp].nodes[id].color;
}
