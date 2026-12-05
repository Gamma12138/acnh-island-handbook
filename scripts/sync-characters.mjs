import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "src", "data");
const assetsDir = path.join(root, "public", "assets");
const villagersDir = path.join(assetsDir, "villagers");
const npcsDir = path.join(assetsDir, "npcs");

const rawBase =
  "https://raw.githubusercontent.com/Norviah/animal-crossing/master/json/raw";
const sourceUrls = {
  villagers: `${rawBase}/data/Villagers.json`,
  villagerTranslations: `${rawBase}/translations/Villagers.json`,
  npcs: `${rawBase}/data/Special%20NPCs.json`,
  npcTranslations: `${rawBase}/translations/Special%20NPCs.json`,
};

const translations = {
  species: {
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
  gender: {
    Female: "女",
    Male: "男",
  },
  personality: {
    "Big Sister": "大姐姐",
    Cranky: "暴躁",
    Jock: "运动",
    Lazy: "悠闲",
    Normal: "普通",
    Peppy: "元气",
    Smug: "自恋",
    Snooty: "成熟",
  },
  hobby: {
    Education: "教育",
    Fashion: "时尚",
    Fitness: "健身",
    Music: "音乐",
    Nature: "自然",
    Play: "玩耍",
  },
  style: {
    Active: "运动",
    Cool: "酷",
    Cute: "可爱",
    Elegant: "优雅",
    Gorgeous: "华丽",
    Simple: "简约",
    Sporty: "运动",
  },
  color: {
    Beige: "米色",
    Black: "黑色",
    Blue: "蓝色",
    Brown: "棕色",
    Colorful: "彩色",
    Gray: "灰色",
    Green: "绿色",
    Orange: "橙色",
    Pink: "粉色",
    Purple: "紫色",
    Red: "红色",
    White: "白色",
    Yellow: "黄色",
  },
};

const extraVillagers = [
  {
    filename: "der12",
    name: "Mineru",
    nameZh: "米涅鲁",
    species: "Deer",
    gender: "Female",
    personality: "Snooty",
    subtype: "A",
    hobby: "Education",
    birthday: "5/12",
    catchphrase: "construct",
    catchphraseZh: "魔像",
    favoriteSong: "Only Me",
    favoriteSaying: "I'll be there in spirit.",
    styles: ["Elegant", "Cool"],
    colors: ["Purple", "Green"],
    versionAdded: "3.0.0",
    iconUrl:
      "https://dodo.ac/np/images/d/d5/Mineru_NH_Villager_Icon.png",
    photoUrl:
      "https://dodo.ac/np/images/1/10/Mineru%27s_Photo_%28Colorful%29_NH_Icon.png",
    houseUrl:
      "https://dodo.ac/np/images/4/49/House_of_Mineru_NH_Model.png",
  },
  {
    filename: "brd20",
    name: "Tulin",
    nameZh: "丘栗",
    species: "Bird",
    gender: "Male",
    personality: "Jock",
    subtype: "A",
    hobby: "Play",
    birthday: "3/3",
    catchphrase: "gust",
    catchphraseZh: "吹风",
    favoriteSong: "K.K. Bashment",
    favoriteSaying: "Birds of a feather should fly together!",
    styles: ["Active", "Simple"],
    colors: ["Green", "Blue"],
    versionAdded: "3.0.0",
    iconUrl:
      "https://dodo.ac/np/images/f/f9/Tulin_NH_Villager_Icon.png",
    photoUrl:
      "https://dodo.ac/np/images/9/99/Tulin%27s_Photo_%28Colorful%29_NH_Icon.png",
    houseUrl:
      "https://dodo.ac/np/images/e/e4/House_of_Tulin_NH_Model.png",
  },
  {
    filename: "squ19",
    name: "Cece",
    nameZh: "霓莎",
    species: "Squirrel",
    gender: "Female",
    personality: "Peppy",
    subtype: "A",
    hobby: "Play",
    birthday: "5/28",
    catchphrase: "drip ink",
    catchphraseZh: "就鲨这样",
    favoriteSong: "K.K. Rally",
    favoriteSaying: "Too heads are better than one!",
    styles: ["Cool", "Elegant"],
    colors: ["Blue", "Black"],
    versionAdded: "3.0.0",
    iconUrl:
      "https://dodo.ac/np/images/a/af/Cece_NH_Villager_Icon.png",
    photoUrl:
      "https://dodo.ac/np/images/8/8b/Cece%27s_Photo_%28Colorful%29_NH_Icon.png",
    houseUrl:
      "https://dodo.ac/np/images/b/bc/House_of_Cece_NH_Model.png",
  },
  {
    filename: "squ20",
    name: "Viché",
    nameZh: "弥莎",
    species: "Squirrel",
    gender: "Female",
    personality: "Normal",
    subtype: "A",
    hobby: "Music",
    birthday: "7/7",
    catchphrase: "lip-synch",
    catchphraseZh: "鳗好的",
    favoriteSong: "K.K. Disco",
    favoriteSaying: "TWO heads are better than one!",
    styles: ["Gorgeous", "Active"],
    colors: ["Yellow", "White"],
    versionAdded: "3.0.0",
    iconUrl:
      "https://dodo.ac/np/images/c/ca/Vich%C3%A9_NH_Villager_Icon.png",
    photoUrl:
      "https://dodo.ac/np/images/0/0a/Vich%C3%A9%27s_Photo_%28Colorful%29_NH_Icon.png",
    houseUrl:
      "https://dodo.ac/np/images/d/de/House_of_Vich%C3%A9_NH_Model.png",
  },
];

const npcMeta = {
  Blathers: ["museum", "博物馆", "博物馆馆长", "博物馆", "鉴定捐赠的化石、生物和艺术品"],
  Brewster: ["cafe", "咖啡店", "咖啡店老板", "鸽巢咖啡", "提供咖啡、鸽乳与咖啡豆等咖啡服务"],
  "C.J.": ["visitor", "来访活动", "钓鱼大赛主办", "岛屿广场", "南北半球都在 1、4、7、10 月的第二个周六举办钓鱼大赛，比赛时间为 9:00–18:00。俞司廷以 Nook 商店柜台价的 1.5 倍收鱼，平日来访时要先完成他的钓鱼挑战"],
  Celeste: ["museum", "博物馆", "天文向导", "博物馆", "分享流星许愿、星座碎片和魔法棒配方"],
  Cornimer: ["event", "季节活动", "橡栗兑换", "巴猎岛", "秋季期间提供橡栗相关兑换"],
  Cyrus: ["harv", "巴猎岛", "家具改造师", "巴猎岛", "付铃钱请健兆改造家具，可以换上部分家具专属的特殊配色"],
  "Daisy Mae": ["visitor", "来访活动", "大头菜商人", "岛上周日早晨", "每周日上午在岛上走动，按 10 个一组出售大头菜"],
  "DJ KK": ["island", "快乐家乐园", "音乐节 DJ", "度假群岛", "完成 30 栋度假别墅后主持音乐节"],
  "Don Resetti": ["cafe", "咖啡店", "3DS 老朋友 · 2.0 咖啡店访客", "鸽巢咖啡", "在 2.0 更新后作为鸽巢咖啡的客人出现，不负责岛屿清理服务"],
  Flick: ["visitor", "来访活动", "捕虫大赛主办", "岛屿广场", "北半球在 6–9 月每月第四个周六举办捕虫大赛，南半球在 11 月至次年 2 月每月第三个周六举办，比赛时间均为 9:00–18:00。龙克斯以 Nook 商店柜台价的 1.5 倍收购昆虫"],
  Franklin: ["event", "节日活动", "感恩节主厨", "岛屿广场", "每年 11 月第四个周四，富蓝在服务处广场为感恩节掌勺。把他需要的食材带到锅边，一起完成四道料理"],
  Grams: ["hotel", "度假酒店", "礼品店店主", "度假酒店", "经营酒店礼品店并兑换限定商品"],
  Gullivarrr: ["visitor", "来访活动", "海盗海鸥", "海岸", "西施惠可能在早间播报中提到有人被冲上岸。去海滩叫醒海盗，帮他完成委托，次日会收到他寄来的海盗主题谢礼"],
  Gulliver: ["visitor", "来访活动", "旅行海鸥", "海岸", "西施惠可能在早间播报中提到有人被冲上岸。去海滩叫醒吕游，帮他完成委托，次日会收到他从世界各地挑选的纪念品"],
  Harriet: ["harv", "巴猎岛", "发型师", "巴猎岛", "巴猎岛每开一家新店，刀丽茹就能教你一种新发型，每天最多学一种。七种全部学会后，她会收起理发椅，留在广场和你聊天。学过的发型可在镜子前换回"],
  Harvey: ["harv", "巴猎岛", "摄影棚主人", "巴猎岛", "经营摄影棚与巴猎岛广场"],
  Isabelle: ["island", "岛屿服务", "岛屿秘书", "服务处", "负责岛屿评价、广播和居民事务"],
  Jack: ["event", "节日活动", "万圣节之王", "岛屿广场", "主持万圣节糖果活动"],
  Jingle: ["event", "节日活动", "玩具日使者", "岛屿广场", "在玩具日派发礼物"],
  Joan: ["island", "快乐家乐园", "大头菜奶奶", "度假群岛医院", "每周一到度假群岛的医院看诊。在候诊室和她聊天，就能免费领到一份大头菜"],
  "Kapp'n": ["island", "岛屿服务", "渡船船长", "码头", "每天可花 1,000 里数搭一次船，去素材岛采集。3.0 更新后，按码头收货箱的订单交付 DIY 物品可赚取酒店券。布置完 8 间客房并听完VIP房介绍后，每天还能用 100 张酒店券再出航一次"],
  Katrina: ["harv", "巴猎岛", "占卜师", "巴猎岛", "花 1,000 铃钱可占卜当天的金钱、物品、健康或友情运势。遇到坏运时，可当场另付 10,000 铃钱消除影响。也可花 1,000 铃钱问与某位岛民的交情，符合条件时另付 10,000 铃钱祈求增进感情"],
  Kicks: ["visitor", "来访活动", "鞋包商人", "服务处广场 / 巴猎岛", "售卖鞋子、袜子和背包"],
  "K.K.": ["island", "岛屿服务", "巡回音乐人", "岛屿广场", "首场演出后，K.K. 通常每周六坐在服务处广场中央弹琴。18:00 起和他说话就能点歌，随后坐下听演出。遇到占用广场的大赛等活动，演出日期会调整"],
  Label: ["visitor", "来访活动", "时尚设计师", "服务处广场", "发布时尚考试与服装任务"],
  Leif: ["visitor", "来访活动", "园艺商人", "服务处广场 / 巴猎岛", "售卖花卉、灌木和种子"],
  Leila: ["hotel", "度假酒店", "酒店向导", "度假酒店", "帮助玩家了解酒店服务"],
  Leilani: ["hotel", "度假酒店", "酒店前台", "度假酒店", "负责客房并委托布置酒店房间"],
  Lloid: ["island", "岛屿服务", "募捐俑俑", "桥梁与坡道工地", "为公共建设收集铃钱捐款"],
  Lottie: ["island", "快乐家乐园", "快乐家乐园负责人", "度假群岛", "经营「巧美生活」事务所。到度假群岛找她上班，就能为客人设计别墅，并参与学校等公共设施的布置"],
  Luna: ["island", "岛屿服务", "梦境向导", "梦境", "在家中床上入睡后，可请梦美带你参观其他玩家分享的岛屿。输入对方的梦境门牌号（DA 加 12 位数字）即可造访。也可上传自己岛屿的梦境，把门牌号分享给朋友。需要 Nintendo Switch Online 会员"],
  Mabel: ["shop", "商店与时装", "服装店店主", "裁缝屋", "和姐姐麻儿一起经营裁缝屋。绢儿负责招呼客人、售卖服装，进试衣间还能挑选其他颜色"],
  Nat: ["island", "快乐家乐园", "昆虫导师", "度假群岛", "听完他的昆虫课，布置别墅庭院时就能放出自己带来的昆虫，让蝴蝶在花间飞舞，成为庭院景观的一部分"],
  Niko: ["island", "快乐家乐园", "DIY 助手", "度假群岛", "提供别墅设计任务与家具 DIY"],
  Orville: ["island", "岛屿服务", "机场地勤", "机场", "在机场柜台找莫里，可邀请朋友或去朋友的岛。收到巴猎邀请后可免费飞往巴猎岛，也可用一张里数旅行券搭机去素材岛采集"],
  Pascal: ["visitor", "来访活动", "海獭哲学家", "海岸", "在自己岛上穿潜水服下海，潜水捞到虾夷扇贝时，他可能浮上水面讨要这枚扇贝。交给他可获珍珠、人鱼系列 DIY 手册或服饰，每人每天可交换一次"],
  Pavé: ["event", "节日活动", "狂欢节舞者", "岛屿广场", "主持狂欢节并收集羽毛"],
  Redd: ["visitor", "来访活动", "艺术品商人", "北侧秘密海滩 / 巴猎岛", "售卖艺术品并在广场举办抽奖"],
  Reese: ["harv", "巴猎岛", "家具改造师", "巴猎岛", "与健兆共同提供改造服务"],
  Resetti: ["island", "岛屿服务", "整理服务负责人 · 3.0.0", "岛屿各区域", "在岛上遇见他时可试用整理服务，把指定区域的物品送回家中收纳。首次使用免费。之后可找服务处的西施惠预约，每个使用日付一次 60,000 铃钱，当天可反复整理"],
  Rover: ["visitor", "来访活动", "旅行猫", "博物馆咖啡与五月节", "通过 amiibo 或五月节活动登场"],
  Sable: ["shop", "商店与时装", "布料设计师", "裁缝屋", "麻儿性格内向，总忙着在缝纫机前做衣服，初次见面时话很少。每天进店和她打个招呼，她会慢慢聊起姐妹们的往事，还会送你能用于改造家具布面的花纹"],
  Saharah: ["visitor", "来访活动", "地毯商人", "服务处广场 / 巴猎岛", "在主岛遇到骆岚时，买小、中、大地毯分别得 1、2、3 张兑换券。集齐 5 张可找她换一份神秘墙纸或地板。在巴猎岛能先看花色再买，货品每周一更新，那里不发券也不收券"],
  Snowboy: ["event", "季节活动", "雪哥哥", "积雪地面", "冬季堆雪人后出现并赠送冰雪配方"],
  Timmy: ["shop", "商店与时装", "商店店员", "Nook 商店", "开岛初期协助狸克接待新居民。Nook 商店建成后，兄弟俩一起看店，售卖商品、收购物品，周一至周六也收购大头菜"],
  "Tom Nook": ["island", "岛屿服务", "无人岛移居顾问", "服务处", "负责移居计划、房屋与岛屿建设"],
  Tommy: ["shop", "商店与时装", "商店店员", "Nook 商店", "开岛初期协助狸克接待新居民。Nook 商店建成后，兄弟俩一起看店，售卖商品、收购物品，周一至周六也收购大头菜"],
  Tortimer: ["island", "岛屿服务", "存储服务顾问", "岛屿服务", "在巴猎岛找寿伯，可以把随身物品存回家中收纳，也可以从家里取出物品"],
  Wardell: ["island", "快乐家乐园", "家具商店店长", "度假群岛", "经营快乐家乐园的家具与物品商店"],
  Wilbur: ["island", "岛屿服务", "机场飞行员", "机场与离岛", "负责机场起降与离岛航班"],
  Wisp: ["visitor", "来访活动", "夜间幽灵", "岛屿夜间", "夜里遇见幽幽时，你一打招呼，他就被吓得魂魄散成五片。用捕虫网把飘在岛上的五个碎片捉回来交给他，他就能恢复原状，并送你一件谢礼"],
  Zipper: ["event", "节日活动", "复活节兔子", "岛屿广场", "主持复活节彩蛋活动"],
};

const npcTasks = {
  Gullivarrr: {
    label: "来访任务",
    title: "寻回海盗通信器",
    steps: [
      "沿海岸找到昏迷的海盗，连续交谈将他叫醒",
      "按海面气泡提示潜水，在海底找回通信器",
      "交还通信器，次日在邮箱领取海盗主题谢礼",
    ],
  },
  Gulliver: {
    label: "来访任务",
    title: "寻找通信器零件",
    steps: [
      "沿海岸找到昏迷的吕游，连续交谈将他叫醒",
      "在沙滩挖出 5 个通信器零件，喷水处可帮助定位",
      "交还零件，次日在邮箱领取世界各地纪念品",
    ],
  },
};

const npcResidencies = {
  Kicks: {
    location: "巴猎岛合作广场",
    note: "鞋包店开张后常驻巴猎岛。约每两周来主岛服务处广场摆摊一次；来主岛当天，巴猎岛商店关闭",
  },
  Leif: {
    location: "巴猎岛合作广场",
    note: "园艺店开张后常驻巴猎岛。约每两周来主岛服务处广场摆摊一次；来主岛当天，巴猎岛商店关闭",
  },
  Redd: {
    location: "巴猎岛合作广场",
    note: "艺术品店开张后常驻巴猎岛。约每两周驾驶小船来主岛北侧秘密海滩一次；来主岛当天，巴猎岛商店关闭",
  },
  Saharah: {
    location: "巴猎岛合作广场",
    note: "地毯店开张后常驻巴猎岛。她约每两周来主岛走动卖货一次，来访当天巴猎岛商店关闭",
  },
};

const extraNpcs = {
  "Don Resetti": {
    gameId: "mob",
    nameZh: "开关叔叔",
    birthday: "5/1",
    icon: "https://dodo.ac/np/images/2/27/Don_Resetti_NH_Model.png",
    photo: "https://dodo.ac/np/images/2/27/Don_Resetti_NH_Model.png",
  },
  Cornimer: {
    gameId: "dnk",
    nameZh: "橡伯",
    birthday: "12/31",
    icon:
      "https://dodo.ac/np/images/f/f7/Cornimer_NH_Character_Icon.png",
    photo:
      "https://dodo.ac/np/images/1/1b/Cornimer_NH_Model.png",
  },
  Lloid: {
    gameId: "hnw",
    nameZh: "俑俑",
    birthday: "8/28",
    icon:
      "https://dodo.ac/np/images/f/f2/Lloid_NH_Question_Icon.png",
    photo: "https://dodo.ac/np/images/0/05/Lloid_NH_Model.png",
  },
  Snowboy: {
    gameId: "snw",
    nameZh: "雪哥哥",
    birthday: "",
    icon: "https://dodo.ac/np/images/b/be/Snowboy_NH.png",
    photo: "https://dodo.ac/np/images/b/be/Snowboy_NH.png",
  },
  Grams: {
    gameId: "kpg",
    nameZh: "阿玉婆婆",
    birthday: "4/15",
  },
  Leila: {
    gameId: "kps",
    nameZh: "沽沽",
    birthday: "8/16",
  },
  Leilani: {
    gameId: "kpm",
    nameZh: "沽玉",
    birthday: "9/26",
  },
};

const activeNpcNames = Object.keys(npcMeta);
const resettiIndex = activeNpcNames.indexOf("Resetti");
if (resettiIndex > 0) {
  activeNpcNames.splice(resettiIndex, 1);
  activeNpcNames.splice(activeNpcNames.indexOf("Don Resetti") + 1, 0, "Resetti");
}
const archiveNpcNames = [
  "Blanca",
  "Booker",
  "Chip",
  "Copper",
  "Digby",
  "Dr. Shrunk",
  "Gracie",
  "Katie",
  "Lyle",
  "Pelly",
  "Pete",
  "Phineas",
  "Phyllis",
  "Porter",
  "Wendell",
];

const npcSourceAliases = {
  "Dr. Shrunk": "Shrunk",
  "Don Resetti": "Don",
  "K.K.": "K.K.",
  "Mr. Resetti": "Resetti",
  Resetti: "Resetti",
  "Zipper T. Bunny": "Zipper",
};

function cleanImageUrl(value) {
  if (typeof value !== "string") return "";
  const match = value.match(/https:\/\/[^")]+/);
  return match?.[0] ?? (value.startsWith("http") ? value : "");
}

function localize(map, value) {
  return map[value] ?? value ?? "";
}

function slug(value) {
  return value
    .normalize("NFKD")
    .replace(/[^\w-]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { "user-agent": "acnh-island-handbook-data-sync/1.0" },
  });
  if (!response.ok) {
    throw new Error(`请求失败 ${response.status} ${url}`);
  }
  return response.json();
}

async function nookipediaFileUrl(filename) {
  const endpoint =
    "https://nookipedia.com/w/api.php?action=query&titles=" +
    encodeURIComponent(`File:${filename}`) +
    "&prop=imageinfo&iiprop=url&format=json";
  const data = await fetchJson(endpoint);
  const page = Object.values(data.query?.pages ?? {})[0];
  return page?.imageinfo?.[0]?.url ?? "";
}

async function fetchChineseCatchphrases(villagers) {
  const found = new Map();
  const pageNames = new Map(
    villagers.map((row) => [
      row.Name === "Snooty" ? "Snooty (villager)" : row.Name,
      row.Name,
    ]),
  );
  const batches = [];
  for (let index = 0; index < villagers.length; index += 40) {
    batches.push(villagers.slice(index, index + 40));
  }

  for (const batch of batches) {
    const body = new URLSearchParams({
      action: "query",
      prop: "revisions",
      rvslots: "main",
      rvprop: "content",
      format: "json",
      titles: batch
        .map((row) => (row.Name === "Snooty" ? "Snooty (villager)" : row.Name))
        .join("|"),
    });
    const response = await fetch("https://nookipedia.com/w/api.php", {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        "user-agent": "acnh-island-handbook-data-sync/1.0",
      },
      body,
    });
    if (!response.ok) {
      throw new Error(`中文口头禅请求失败 ${response.status}`);
    }
    const data = await response.json();
    for (const page of Object.values(data.query?.pages ?? {})) {
      const content = page.revisions?.[0]?.slots?.main?.["*"] ?? "";
      const match = content.match(/^\|\s*zh-phrase\s*=\s*(.+)$/m);
      if (match?.[1] && match[1].trim() !== "N/A") {
        found.set(pageNames.get(page.title) ?? page.title, match[1].trim());
      }
    }
  }

  const missing = villagers
    .filter((row) => !found.has(row.Name))
    .map((row) => row.Name);
  if (missing.length) {
    throw new Error(`以下岛民缺少中文口头禅：${missing.join("、")}`);
  }
  return found;
}

async function convertImage(url, outputPath, width) {
  let resolvedUrl = url;
  if (!resolvedUrl) throw new Error("缺少图片地址");
  try {
    await access(outputPath);
    return;
  } catch {
    // The file does not exist yet.
  }
  let response = await fetch(resolvedUrl, {
    headers: { "user-agent": "Mozilla/5.0 ACNH Handbook data sync" },
  });
  if (!response.ok) {
    throw new Error(`图片请求失败 ${response.status} ${resolvedUrl}`);
  }
  const source = Buffer.from(await response.arrayBuffer());
  await sharp(source)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 90, alphaQuality: 100, effort: 5 })
    .toFile(outputPath);
}

async function runPool(items, worker, size = 8) {
  let cursor = 0;
  const results = new Array(items.length);
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (cursor < items.length) {
        const index = cursor++;
        results[index] = await worker(items[index], index);
      }
    }),
  );
  return results;
}

function villagerRecord(row, names, songs, chineseCatchphrases) {
  const [month, day] = row.Birthday.split("/").map(Number);
  const nameZh = names.get(row.Filename)?.CNzh ?? row.Name;
  const favoriteSong = row["Favorite Song"] || "";
  return {
    id: `villager-${row.Filename}`,
    filename: row.Filename,
    name: nameZh,
    nameEn: row.Name,
    species: localize(translations.species, row.Species),
    speciesEn: row.Species,
    gender: localize(translations.gender, row.Gender),
    genderEn: row.Gender,
    personality: localize(translations.personality, row.Personality),
    personalityEn: row.Personality,
    hobby: localize(translations.hobby, row.Hobby),
    hobbyEn: row.Hobby,
    birthday: `${month}月${day}日`,
    birthdayMonth: month,
    birthdayDay: day,
    catchphrase: row.Catchphrase,
    catchphraseZh: chineseCatchphrases.get(row.Name),
    favoriteSong: songs.get(favoriteSong.toLowerCase()) ?? favoriteSong,
    favoriteSongEn: favoriteSong,
    favoriteSaying: row["Favorite Saying"],
    styles: [row["Style 1"], row["Style 2"]]
      .filter(Boolean)
      .map((value) => localize(translations.style, value)),
    stylesEn: [row["Style 1"], row["Style 2"]].filter(Boolean),
    colors: [row["Color 1"], row["Color 2"]]
      .filter(Boolean)
      .map((value) => localize(translations.color, value)),
    colorsEn: [row["Color 1"], row["Color 2"]].filter(Boolean),
    versionAdded: row["Version Added"],
    icon: `villagers/${row.Filename}-icon.webp`,
    photo: `villagers/${row.Filename}-photo.webp`,
    house: `villagers/${row.Filename}-house.webp`,
    sourceUrls: {
      icon: cleanImageUrl(row["Icon Image"]),
      photo: cleanImageUrl(row["Photo Image"]),
      house: cleanImageUrl(row["House Image"]),
    },
  };
}

function extendedVillagerRecord(row, songs) {
  const [month, day] = row.birthday.split("/").map(Number);
  return {
    id: `villager-${row.filename}`,
    filename: row.filename,
    name: row.nameZh,
    nameEn: row.name,
    species: localize(translations.species, row.species),
    speciesEn: row.species,
    gender: localize(translations.gender, row.gender),
    genderEn: row.gender,
    personality: localize(translations.personality, row.personality),
    personalityEn: row.personality,
    hobby: localize(translations.hobby, row.hobby),
    hobbyEn: row.hobby,
    birthday: `${month}月${day}日`,
    birthdayMonth: month,
    birthdayDay: day,
    catchphrase: row.catchphrase,
    catchphraseZh: row.catchphraseZh,
    favoriteSong: songs.get(row.favoriteSong.toLowerCase()) ?? row.favoriteSong,
    favoriteSongEn: row.favoriteSong,
    favoriteSaying: row.favoriteSaying,
    styles: row.styles.map((value) => localize(translations.style, value)),
    stylesEn: row.styles,
    colors: row.colors.map((value) => localize(translations.color, value)),
    colorsEn: row.colors,
    versionAdded: row.versionAdded,
    icon: `villagers/${row.filename}-icon.webp`,
    photo: `villagers/${row.filename}-photo.webp`,
    house: `villagers/${row.filename}-house.webp`,
    sourceUrls: {
      icon: row.iconUrl,
      photo: row.photoUrl,
      house: row.houseUrl,
    },
  };
}

function npcRecords(rows, names, archive) {
  const sourceByName = new Map();
  for (const row of rows) {
    if (!sourceByName.has(row.Name)) sourceByName.set(row.Name, row);
  }
  const records = [];
  for (const displayName of archive ? archiveNpcNames : activeNpcNames) {
    const meta = archive
      ? ["archive", "Amiibo 彩蛋", "Amiibo 邀请角色", "酒吧、摄影棚或度假群岛", "通过 amiibo 邀请后才会登场"]
      : npcMeta[displayName];
    const sourceName = npcSourceAliases[displayName] ?? displayName;
    const row = sourceByName.get(sourceName);
    const extra = extraNpcs[displayName];
    const gameId = extra?.gameId ?? row?.["NPC ID"] ?? slug(displayName);
    const translation = row
      ? names.get(row["NPC ID"])?.CNzh ?? names.get(row.Id)?.CNzh
      : "";
    const weekdays = archive
      ? ["archive", "Amiibo 彩蛋", "Amiibo 邀请角色", "酒吧、摄影棚或度假群岛", "通过 amiibo 邀请后才会登场"]
      : meta;
    const iconUrl = cleanImageUrl(row?.["Icon Image"]) || extra?.icon || "";
    const photoUrl =
      cleanImageUrl(row?.["Photo Image"]) || extra?.photo || iconUrl;
    records.push({
      id: `npc-${gameId.toLowerCase()}`,
      gameId,
      name: extra?.nameZh ?? translation ?? displayName,
      nameEn: row?.Name ?? displayName,
      category: weekdays[1],
      role: weekdays[2],
      location: weekdays[3],
      description: weekdays[4],
      task: archive ? null : (npcTasks[displayName] ?? null),
      residency: archive ? null : (npcResidencies[displayName] ?? null),
      birthday: extra?.birthday ?? row?.Birthday ?? "",
      group: archive ? "archive" : "active",
      icon: `npcs/${slug(gameId)}-icon.webp`,
      photo: `npcs/${slug(gameId)}-photo.webp`,
      sourceUrls: { icon: iconUrl, photo: photoUrl },
    });
  }
  return records;
}

async function main() {
  await mkdir(dataDir, { recursive: true });
  await mkdir(villagersDir, { recursive: true });
  await mkdir(npcsDir, { recursive: true });

  const [
    rawVillagers,
    villagerTranslations,
    rawNpcs,
    npcTranslations,
    songs,
  ] = await Promise.all([
    fetchJson(sourceUrls.villagers),
    fetchJson(sourceUrls.villagerTranslations),
    fetchJson(sourceUrls.npcs),
    fetchJson(sourceUrls.npcTranslations),
    readFile(path.join(dataDir, "songs.json"), "utf8").then(JSON.parse),
  ]);

  const villagerNames = new Map(
    villagerTranslations.map((row) => [row.Id, row]),
  );
  const npcNames = new Map(npcTranslations.map((row) => [row.Id, row]));
  const songNames = new Map(
    songs.map((song) => [song.nameEn.toLowerCase(), song.name]),
  );
  const chineseCatchphrases = await fetchChineseCatchphrases(rawVillagers);

  const villagers = [
    ...rawVillagers.map((row) =>
      villagerRecord(row, villagerNames, songNames, chineseCatchphrases),
    ),
    ...extraVillagers.map((row) => extendedVillagerRecord(row, songNames)),
  ].sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  const activeNpcs = npcRecords(rawNpcs, npcNames, false);
  const archiveNpcs = npcRecords(rawNpcs, npcNames, true);

  if (villagers.length !== 417) {
    throw new Error(`岛民数量应为 417，实际为 ${villagers.length}`);
  }
  if (activeNpcs.length !== 52) {
    throw new Error(`固定 NPC 数量应为 52，实际为 ${activeNpcs.length}`);
  }
  if (archiveNpcs.length !== 15) {
    throw new Error(`Amiibo 彩蛋数量应为 15，实际为 ${archiveNpcs.length}`);
  }

  await runPool(
    villagers.filter((row) => !row.sourceUrls.house),
    async (row) => {
      row.sourceUrls.house = await nookipediaFileUrl(
        `House of ${row.nameEn} NH Model.png`,
      );
      if (!row.sourceUrls.house) {
        throw new Error(`${row.name} 缺少房屋图片`);
      }
    },
    4,
  );

  const manifest = {};
  const failures = [];
  const villagerAssets = villagers.flatMap((row) => [
    {
      out: path.join(assetsDir, row.icon),
      url: row.sourceUrls.icon,
      width: 320,
    },
    {
      out: path.join(assetsDir, row.photo),
      url: row.sourceUrls.photo,
      width: 640,
    },
    {
      out: path.join(assetsDir, row.house),
      url: row.sourceUrls.house,
      width: 720,
    },
  ]);
  const npcAssets = [...activeNpcs, ...archiveNpcs].flatMap((row) => [
    {
      out: path.join(assetsDir, row.icon),
      url: row.sourceUrls.icon,
      width: 360,
    },
    {
      out: path.join(assetsDir, row.photo),
      url: row.sourceUrls.photo,
      width: 640,
    },
  ]);

  await runPool([...villagerAssets, ...npcAssets], async (asset) => {
    const localKey = path
      .relative(assetsDir, asset.out)
      .split(path.sep)
      .join("/");
    try {
      await convertImage(asset.url, asset.out, asset.width);
      manifest[localKey] = asset.url;
    } catch (error) {
      failures.push({ localKey, url: asset.url, message: error.message });
    }
  });

  if (failures.length) {
    console.error("以下素材下载失败：");
    for (const failure of failures) {
      console.error(
        `- ${failure.localKey}\n  ${failure.url}\n  ${failure.message}`,
      );
    }
    throw new Error(`${failures.length} 个素材未能本地化`);
  }

  await Promise.all([
    writeFile(
      path.join(dataDir, "villagers.json"),
      `${JSON.stringify(villagers, null, 2)}\n`,
    ),
    writeFile(
      path.join(dataDir, "npcs.json"),
      `${JSON.stringify([...activeNpcs, ...archiveNpcs], null, 2)}\n`,
    ),
    writeFile(
      path.join(assetsDir, "villagers", "sources.json"),
      `${JSON.stringify(
        Object.fromEntries(
          Object.entries(manifest)
            .filter(([key]) => key.startsWith("villagers/"))
            .sort(([left], [right]) => left.localeCompare(right)),
        ),
        null,
        2,
      )}\n`,
    ),
    writeFile(
      path.join(assetsDir, "npcs", "sources.json"),
      `${JSON.stringify(
        Object.fromEntries(
          Object.entries(manifest)
            .filter(([key]) => key.startsWith("npcs/"))
            .sort(([left], [right]) => left.localeCompare(right)),
        ),
        null,
        2,
      )}\n`,
    ),
  ]);

  console.log(
    `已生成 ${villagers.length} 名岛民、${activeNpcs.length} 名固定 NPC、${archiveNpcs.length} 名 Amiibo 角色和 ${Object.keys(manifest).length} 张 WebP`,
  );
}

await main();
