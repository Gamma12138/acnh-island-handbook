export const storageKey = "acnh-island-handbook.turnips.v1";
export const SLOT_COUNT = 12;
export const MIN_BUY_PRICE = 90;
export const MAX_BUY_PRICE = 110;

export const TURNIP_PATTERNS = [
  { id: "fluctuating", label: "波动型" },
  { id: "large_spike", label: "大涨三期型" },
  { id: "decreasing", label: "递减型" },
  { id: "small_spike", label: "小涨四期型" },
];

export const PATTERN_LABELS = Object.fromEntries(
  TURNIP_PATTERNS.map((p) => [p.id, p.label]),
);

const VALID_PATTERNS = new Set(TURNIP_PATTERNS.map((p) => p.id));

export const SLOT_LABELS = [
  "周一 AM",
  "周一 PM",
  "周二 AM",
  "周二 PM",
  "周三 AM",
  "周三 PM",
  "周四 AM",
  "周四 PM",
  "周五 AM",
  "周五 PM",
  "周六 AM",
  "周六 PM",
];

export const emptySave = () => ({
  version: 1,
  sundayBuyPrice: null,
  prices: Array(SLOT_COUNT).fill(null),
  previousPattern: null,
});

function sanitizePrice(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 999 ? n : null;
}

export function parseSave(text) {
  const data = JSON.parse(text);
  if (data?.version !== 1 || typeof data !== "object") {
    throw new Error("无法识别大头菜报价数据");
  }
  const rawPrices = Array.isArray(data.prices) ? data.prices : [];
  return {
    version: 1,
    sundayBuyPrice: sanitizePrice(data.sundayBuyPrice),
    prices: Array.from({ length: SLOT_COUNT }, (_, idx) =>
      sanitizePrice(rawPrices[idx]),
    ),
    previousPattern: VALID_PATTERNS.has(data.previousPattern)
      ? data.previousPattern
      : null,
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

function priceMin(rate, buy) {
  return Math.max(1, Math.ceil(rate * buy - 1e-6));
}

function priceMax(rate, buy) {
  return Math.max(1, Math.ceil(rate * buy + 1e-6));
}

function patternPriors(prev) {
  switch (prev) {
    case "fluctuating":
      return { fluctuating: 0.2, large_spike: 0.3, decreasing: 0.15, small_spike: 0.35 };
    case "large_spike":
      return { fluctuating: 0.5, large_spike: 0.05, decreasing: 0.2, small_spike: 0.25 };
    case "decreasing":
      return { fluctuating: 0.25, large_spike: 0.45, decreasing: 0.05, small_spike: 0.25 };
    case "small_spike":
      return { fluctuating: 0.45, large_spike: 0.25, decreasing: 0.15, small_spike: 0.15 };
    default:
      return { fluctuating: 0.346, large_spike: 0.248, decreasing: 0.148, small_spike: 0.258 };
  }
}

function buildFluctuatingBounds(buy, hi1, dec1, hi2, dec2, hi3) {
  const mins = new Array(SLOT_COUNT);
  const maxs = new Array(SLOT_COUNT);
  let idx = 0;
  for (let i = 0; i < hi1; i++) {
    mins[idx] = priceMin(0.9, buy);
    maxs[idx] = priceMax(1.4, buy);
    idx++;
  }
  let decMin = 0.6;
  let decMax = 0.8;
  for (let i = 0; i < dec1; i++) {
    mins[idx] = priceMin(decMin, buy);
    maxs[idx] = priceMax(decMax, buy);
    idx++;
    decMin -= 0.1;
    decMax -= 0.04;
  }
  for (let i = 0; i < hi2; i++) {
    mins[idx] = priceMin(0.9, buy);
    maxs[idx] = priceMax(1.4, buy);
    idx++;
  }
  decMin = 0.6;
  decMax = 0.8;
  for (let i = 0; i < dec2; i++) {
    mins[idx] = priceMin(decMin, buy);
    maxs[idx] = priceMax(decMax, buy);
    idx++;
    decMin -= 0.1;
    decMax -= 0.04;
  }
  for (let i = 0; i < hi3; i++) {
    mins[idx] = priceMin(0.9, buy);
    maxs[idx] = priceMax(1.4, buy);
    idx++;
  }
  return [mins, maxs];
}

function buildLargeSpikeBounds(buy, peakStart) {
  const mins = new Array(SLOT_COUNT);
  const maxs = new Array(SLOT_COUNT);
  let rateMin = 0.85;
  let rateMax = 0.9;
  for (let i = 0; i < peakStart; i++) {
    mins[i] = priceMin(rateMin, buy);
    maxs[i] = priceMax(rateMax, buy);
    rateMin -= 0.05;
    rateMax -= 0.03;
  }
  mins[peakStart] = priceMin(0.9, buy);
  maxs[peakStart] = priceMax(1.4, buy);
  mins[peakStart + 1] = priceMin(1.4, buy);
  maxs[peakStart + 1] = priceMax(2.0, buy);
  mins[peakStart + 2] = priceMin(2.0, buy);
  maxs[peakStart + 2] = priceMax(6.0, buy);
  mins[peakStart + 3] = priceMin(1.4, buy);
  maxs[peakStart + 3] = priceMax(2.0, buy);
  mins[peakStart + 4] = priceMin(0.9, buy);
  maxs[peakStart + 4] = priceMax(1.4, buy);
  for (let i = peakStart + 5; i < SLOT_COUNT; i++) {
    mins[i] = priceMin(0.4, buy);
    maxs[i] = priceMax(0.9, buy);
  }
  return [mins, maxs];
}

function buildDecreasingBounds(buy) {
  const mins = new Array(SLOT_COUNT);
  const maxs = new Array(SLOT_COUNT);
  let rateMin = 0.85;
  let rateMax = 0.9;
  for (let i = 0; i < SLOT_COUNT; i++) {
    mins[i] = priceMin(rateMin, buy);
    maxs[i] = priceMax(rateMax, buy);
    rateMin -= 0.05;
    rateMax -= 0.03;
  }
  return [mins, maxs];
}

function buildSmallSpikeBounds(buy, peakStart) {
  const mins = new Array(SLOT_COUNT);
  const maxs = new Array(SLOT_COUNT);
  let rateMin = 0.4;
  let rateMax = 0.9;
  for (let i = 0; i < peakStart; i++) {
    mins[i] = priceMin(rateMin, buy);
    maxs[i] = priceMax(rateMax, buy);
    rateMin -= 0.05;
    rateMax -= 0.03;
  }
  mins[peakStart] = priceMin(0.9, buy);
  maxs[peakStart] = priceMax(1.4, buy);
  mins[peakStart + 1] = priceMin(0.9, buy);
  maxs[peakStart + 1] = priceMax(1.4, buy);
  mins[peakStart + 2] = Math.max(1, priceMin(1.4, buy) - 1);
  maxs[peakStart + 2] = Math.max(1, priceMax(2.0, buy) - 1);
  mins[peakStart + 3] = priceMin(1.4, buy);
  maxs[peakStart + 3] = priceMax(2.0, buy);
  mins[peakStart + 4] = Math.max(1, priceMin(1.4, buy) - 1);
  maxs[peakStart + 4] = Math.max(1, priceMax(2.0, buy) - 1);

  rateMin = 0.4;
  rateMax = 0.9;
  for (let i = peakStart + 5; i < SLOT_COUNT; i++) {
    mins[i] = priceMin(rateMin, buy);
    maxs[i] = priceMax(rateMax, buy);
    rateMin -= 0.05;
    rateMax -= 0.03;
  }
  return [mins, maxs];
}

const FLUCT_SPLITS = (() => {
  const splits = [];
  for (let dec1 = 2; dec1 <= 3; dec1++) {
    const dec2 = 5 - dec1;
    for (let hi1 = 0; hi1 <= 6; hi1++) {
      const remainHi = 7 - hi1;
      for (let hi3 = 0; hi3 < remainHi; hi3++) {
        const hi2 = remainHi - hi3;
        splits.push([hi1, dec1, hi2, dec2, hi3]);
      }
    }
  }
  return splits;
})();

function enumerateHypothesesForBuy(buy, priors, buyWeight) {
  const list = [];
  const fluctWeight = (priors.fluctuating * buyWeight) / FLUCT_SPLITS.length;
  for (const s of FLUCT_SPLITS) {
    const [mins, maxs] = buildFluctuatingBounds(buy, s[0], s[1], s[2], s[3], s[4]);
    list.push({ pattern: "fluctuating", weight: fluctWeight, mins, maxs });
  }

  const largeWeight = (priors.large_spike * buyWeight) / 7;
  for (let peakStart = 1; peakStart <= 7; peakStart++) {
    const [mins, maxs] = buildLargeSpikeBounds(buy, peakStart);
    list.push({ pattern: "large_spike", weight: largeWeight, mins, maxs });
  }

  const decWeight = priors.decreasing * buyWeight;
  const [dMins, dMaxs] = buildDecreasingBounds(buy);
  list.push({ pattern: "decreasing", weight: decWeight, mins: dMins, maxs: dMaxs });

  const smallWeight = (priors.small_spike * buyWeight) / 8;
  for (let peakStart = 0; peakStart <= 7; peakStart++) {
    const [mins, maxs] = buildSmallSpikeBounds(buy, peakStart);
    list.push({ pattern: "small_spike", weight: smallWeight, mins, maxs });
  }

  return list;
}

function matchesObserved(hyp, observed) {
  for (let slot = 0; slot < SLOT_COUNT; slot++) {
    const obs = observed[slot];
    if (obs === null) continue;
    if (obs < hyp.mins[slot] || obs > hyp.maxs[slot]) return false;
  }
  if (hyp.pattern === "decreasing") {
    let prevObs = null;
    for (let slot = 0; slot < SLOT_COUNT; slot++) {
      const obs = observed[slot];
      if (obs === null) continue;
      if (prevObs !== null && obs > prevObs) return false;
      prevObs = obs;
    }
  }
  return true;
}

function buildAdvice(top, guaranteedMin, potentialMax, futurePeakSlots, observedCount) {
  if (observedCount === 0) {
    return "录入周一至周六 AM/PM 报价后，将持续收敛本周高点时段与保底区间";
  }
  const peakHint = futurePeakSlots.length > 0 ? SLOT_LABELS[futurePeakSlots[0]] : null;
  if (top.pattern === "decreasing" && top.probability >= 0.85) {
    return "本周大概率持续下跌，建议尽快在合适价格或前往好友小岛卖出止损";
  }
  if (top.pattern === "large_spike" && peakHint) {
    return `重点关注 ${peakHint} 前后冲高（预期峰值可达 ${potentialMax} 铃钱）`;
  }
  if (peakHint) {
    return `本周保底至少 ${guaranteedMin} 铃钱，后续潜在最高窗口在 ${peakHint}（${potentialMax} 铃钱）`;
  }
  return `本周理论最高可达 ${potentialMax} 铃钱，保底最低卖价约 ${guaranteedMin} 铃钱`;
}

/**
 * Pure Bayesian turnip price forecaster matching Android TurnipCalculator.kt.
 */
export function forecastTurnips(save) {
  const observed = Array.from({ length: SLOT_COUNT }, (_, idx) =>
    sanitizePrice(save?.prices?.[idx]),
  );
  const rawSunday = save?.sundayBuyPrice;
  const sundayValid =
    rawSunday === null ||
    rawSunday === undefined ||
    (Number.isInteger(rawSunday) && rawSunday >= MIN_BUY_PRICE && rawSunday <= MAX_BUY_PRICE);
  const buyStart =
    sundayValid && rawSunday != null ? rawSunday : MIN_BUY_PRICE;
  const buyEnd =
    sundayValid && rawSunday != null ? rawSunday : MAX_BUY_PRICE;

  const priors = patternPriors(save?.previousPattern ?? null);
  const matching = [];

  if (sundayValid) {
    const buyWeight = 1 / (buyEnd - buyStart + 1);
    for (let buy = buyStart; buy <= buyEnd; buy++) {
      for (const hyp of enumerateHypothesesForBuy(buy, priors, buyWeight)) {
        if (matchesObserved(hyp, observed)) {
          matching.push(hyp);
        }
      }
    }
  }

  if (matching.length === 0) {
    return {
      isConsistent: false,
      sundayBuyRange: [buyStart, buyEnd],
      slotForecasts: SLOT_LABELS.map((label, idx) => ({
        slotIndex: idx,
        label,
        observedPrice: observed[idx],
        minPrice: observed[idx] ?? 0,
        maxPrice: observed[idx] ?? 0,
      })),
      patternForecasts: TURNIP_PATTERNS.map((p) => ({
        pattern: p.id,
        label: p.label,
        probability: 0,
        minPrice: 0,
        maxPrice: 0,
      })),
      guaranteedMinPrice: 0,
      potentialMaxPrice: 0,
      peakSlots: [],
      headline: "当前输入组合超出标准走势范围",
      advice: "请核对周日买入价（90–110 铃钱）与上周走势或各半日报价是否有误",
    };
  }

  const totalWeight = Math.max(
    1e-9,
    matching.reduce((sum, h) => sum + h.weight, 0),
  );
  const slotMins = Array(SLOT_COUNT).fill(Infinity);
  const slotMaxs = Array(SLOT_COUNT).fill(-Infinity);

  for (const hyp of matching) {
    for (let slot = 0; slot < SLOT_COUNT; slot++) {
      const obs = observed[slot];
      if (obs !== null) {
        slotMins[slot] = obs;
        slotMaxs[slot] = obs;
      } else {
        if (hyp.mins[slot] < slotMins[slot]) slotMins[slot] = hyp.mins[slot];
        if (hyp.maxs[slot] > slotMaxs[slot]) slotMaxs[slot] = hyp.maxs[slot];
      }
    }
  }

  const slotForecasts = SLOT_LABELS.map((label, idx) => ({
    slotIndex: idx,
    label,
    observedPrice: observed[idx],
    minPrice: slotMins[idx],
    maxPrice: slotMaxs[idx],
  }));

  const patternForecasts = TURNIP_PATTERNS.map((p) => {
    const group = matching.filter((h) => h.pattern === p.id);
    if (group.length === 0) {
      return { pattern: p.id, label: p.label, probability: 0, minPrice: 0, maxPrice: 0 };
    }
    const prob = group.reduce((sum, h) => sum + h.weight, 0) / totalWeight;
    let patMin = Infinity;
    let patMax = -Infinity;
    for (const hyp of group) {
      let bestMin = -Infinity;
      let bestMax = -Infinity;
      for (let slot = 0; slot < SLOT_COUNT; slot++) {
        const mn = observed[slot] ?? hyp.mins[slot];
        const mx = observed[slot] ?? hyp.maxs[slot];
        if (mn > bestMin) bestMin = mn;
        if (mx > bestMax) bestMax = mx;
      }
      if (bestMin < patMin) patMin = bestMin;
      if (bestMax > patMax) patMax = bestMax;
    }
    return { pattern: p.id, label: p.label, probability: prob, minPrice: patMin, maxPrice: patMax };
  }).sort((a, b) => b.probability - a.probability);

  let guaranteedMin = Infinity;
  for (const hyp of matching) {
    let bestMin = -Infinity;
    for (let slot = 0; slot < SLOT_COUNT; slot++) {
      const mn = observed[slot] ?? hyp.mins[slot];
      if (mn > bestMin) bestMin = mn;
    }
    if (bestMin < guaranteedMin) guaranteedMin = bestMin;
  }
  const potentialMax = Math.max(...slotMaxs);
  const peakSlots = slotForecasts
    .filter((s) => s.observedPrice === null && s.maxPrice === potentialMax && potentialMax > 0)
    .map((s) => s.slotIndex);

  const top = patternForecasts[0];
  const topPercent = Math.round(top.probability * 100);
  const headline =
    top.probability >= 0.85
      ? `大概率为 ${top.label} (${topPercent}%)`
      : `最可能走势：${top.label} (${topPercent}%)`;
  const advice = buildAdvice(
    top,
    guaranteedMin,
    potentialMax,
    peakSlots,
    observed.filter((v) => v !== null).length,
  );

  return {
    isConsistent: true,
    sundayBuyRange: [buyStart, buyEnd],
    slotForecasts,
    patternForecasts,
    guaranteedMinPrice: guaranteedMin,
    potentialMaxPrice: potentialMax,
    peakSlots,
    headline,
    advice,
  };
}
