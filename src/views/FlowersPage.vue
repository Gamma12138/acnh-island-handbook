<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import "../styles/style.css";
import {
  MAX_NOTE_LENGTH,
  completedStepsFor,
  emptySave as emptyFlowerProgress,
  loadSave as loadFlowerProgress,
  noteFor,
  saveArchive as saveFlowerProgress,
  setRouteNote,
  storageKey as flowerProgressKey,
  toggleRouteStep,
} from "../domain/flower-progress.js";
import {
  colors,
  flowerName,
  flowers,
  routeNodes,
  sourceColor,
} from "../data/flowers.js";
import {
  alleleFormula,
  calculate,
  crossGenes,
  phenotype,
  resolveSource,
  variants,
} from "../utils/genetics.js";
import { icon } from "../utils/icons.js";
import { useFlowerStore } from "../stores/flowers.js";
import SelectMenu from "../components/SelectMenu.vue";

const props = defineProps({
  mode: { type: String, default: "routes" },
});

const state = useFlowerStore();
const router = useRouter();
const assets = import.meta.env.BASE_URL + "assets/";
const guideDialog = ref(null);
const flowerProgress = ref(emptyFlowerProgress());

const totalRouteSteps = computed(
  () => order.value.length + (state.target === "gold" ? 1 : 0),
);
const completedSteps = computed(() =>
  completedStepsFor(flowerProgress.value, state.sp, state.target),
);
const completedStepCount = computed(
  () => [...completedSteps.value].filter((n) => n >= 1 && n <= totalRouteSteps.value).length,
);
const currentRouteNote = computed(() =>
  noteFor(flowerProgress.value, state.sp, state.target),
);

function reloadFlowerProgress() {
  try {
    flowerProgress.value = loadFlowerProgress();
  } catch {
    flowerProgress.value = emptyFlowerProgress();
  }
}

function toggleStepDone(stepNumber) {
  try {
    flowerProgress.value = saveFlowerProgress(
      toggleRouteStep(loadFlowerProgress(), state.sp, state.target, stepNumber),
    );
  } catch {
    // ignore storage errors
  }
}

function onNoteInput(event) {
  try {
    flowerProgress.value = saveFlowerProgress(
      setRouteNote(loadFlowerProgress(), state.sp, state.target, event.target.value),
    );
  } catch {
    // ignore storage errors
  }
}

function clearRouteNote() {
  try {
    flowerProgress.value = saveFlowerProgress(
      setRouteNote(loadFlowerProgress(), state.sp, state.target, ""),
    );
  } catch {
    // ignore storage errors
  }
}

function onFlowerStorage(event) {
  if (event.key === flowerProgressKey || event.key === null) {
    reloadFlowerProgress();
  }
}

onMounted(() => {
  reloadFlowerProgress();
  window.addEventListener("storage", onFlowerStorage);
});
onBeforeUnmount(() => window.removeEventListener("storage", onFlowerStorage));

const order = computed(() => routeNodes(state.sp, state.target));
const isCalculator = computed(() => props.mode === "calculator");
const targetName = computed(() => flowerName(state.sp, state.target));
const pct = (n) => Number((100 * n).toFixed(6)).toString() + "%";
const rangeText = (v) =>
  v.min === v.max ? pct(v.max) : pct(v.min) + "–" + pct(v.max);
const img = (sp, color) => `${assets}flowers/${sp}-${color}.webp`;

const getOrder = () => order.value;

const parentOptions = computed(() => {
  const sp = state.sp;
  const species = flowers[sp];
  const route = getOrder();
  return [
    {
      label: "商店种子",
      options: Object.keys(species.seeds).map((color) => ({
        value: "seed:" + color,
        label: flowerName(sp, color) + " · 种子",
      })),
    },
    {
      label: "当前路线的后代",
      options: route.map((id, index) => ({
        value: id,
        label: `第 ${index + 1} 步 · ${flowerName(sp, species.nodes[id].color)}`,
      })),
    },
    {
      label: "来源未知",
      options: Object.keys(colors)
        .filter((color) => Object.values(phenotype[sp]).includes(color))
        .map((color) => ({
          value: "unknown:" + color,
          label: flowerName(sp, color) + " · 来源未知",
        })),
    },
    {
      label: "已知基因型",
      options: Object.entries(phenotype[sp])
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([gene, color]) => ({
          value: "gene:" + gene,
          label: `${alleleFormula(gene)} · ${gene} · ${flowerName(sp, color)}`,
        })),
    },
  ];
});

function selectedColor(id) {
  if (id.startsWith("gene:")) return phenotype[state.sp][id.slice(5)];
  if (id.startsWith("unknown:")) return id.slice(8);
  return sourceColor(state.sp, id);
}

function sourceLabel(id) {
  return id.startsWith("seed:")
    ? "商店种子"
    : "来自步骤 " + (order.value.indexOf(id) + 1);
}

function poolLabel(pool) {
  const entries = Object.entries(pool);
  return entries
    .map(
      ([gene, weight]) =>
        `<span><code>${alleleFormula(gene)}</code> <small>（${gene}）</small>${entries.length > 1 ? " · " + pct(weight) : ""}</span>`,
    )
    .join("");
}

function fraction(p) {
  return p === 1 ? "1" : "1/" + (1 / p);
}

function buildFormula(id, result) {
  const node = flowers[state.sp].nodes[id];
  const [leftId, rightId] = node.parents;
  const left = resolveSource(state.sp, leftId);
  const right = resolveSource(state.sp, rightId);
  const targets = Object.entries(result.genes).filter(
    ([gene]) => phenotype[state.sp][gene] === node.color,
  );
  const loci = Array.from(Object.keys(left)[0]).map((_, index) => "ABCD"[index]);

  const parentRows = [left, right].map((pool, index) => ({
    label: index ? "亲本 B" : "亲本 A",
    rows: Object.entries(pool).map(([gene, weight]) => ({
      gene,
      pairs: alleleFormula(gene).split(" "),
      share: pct(weight),
    })),
  }));

  const outcomes = targets.map(([gene, chance]) => ({
    gene,
    pairs: alleleFormula(gene).split(" "),
    share: pct(chance.max),
  }));

  let breakdown = null;
  if (
    Object.keys(left).length === 1 &&
    Object.keys(right).length === 1 &&
    targets.length === 1
  ) {
    const [targetGene, chance] = targets[0];
    const [a] = Object.keys(left);
    const [b] = Object.keys(right);
    breakdown = {
      factors: Array.from(targetGene).map(
        (digit, index) => crossGenes(a[index], b[index])[digit],
      ),
      total: fraction(chance.max),
    };
  }

  return {
    loci,
    parents: parentRows,
    outcomes,
    breakdown,
    flowerName: flowerName(state.sp, node.color),
  };
}

const steps = computed(() =>
  order.value.map((id, index) => {
    const node = flowers[state.sp].nodes[id];
    const [a, b] = node.parents;
    const result = calculate(state.sp, a, b);
    const color = node.color;
    const name = flowerName(state.sp, color);
    const last = index === order.value.length - 1 && state.target !== "gold";
    return {
      id,
      index,
      color,
      name,
      odds: pct(result.colors[color].max),
      last,
      parents: [a, b].map((parent) => ({
        color: sourceColor(state.sp, parent),
        name: flowerName(state.sp, sourceColor(state.sp, parent)),
        note: sourceLabel(parent),
      })),
      formula: buildFormula(id, result),
    };
  }),
);

const calculatorResult = computed(() =>
  calculate(state.sp, state.a, state.b),
);
const resultRows = computed(() =>
  Object.entries(calculatorResult.value.colors)
    .sort((a, b) => b[1].max - a[1].max)
    .map(([color, range]) => ({
      color,
      range,
      rangeText: rangeText(range),
      genes: Object.entries(calculatorResult.value.genes)
        .filter(([gene]) => phenotype[state.sp][gene] === color)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([gene, geneRange]) => ({
          gene,
          formula: alleleFormula(gene),
          rangeText: rangeText(geneRange),
        })),
    })),
);
const uncertain = computed(() => calculatorResult.value.uncertain);

function parentCaption(id) {
  const pools = variants(state.sp, id);
  return pools.length === 1
    ? poolLabel(pools[0])
    : `来源未知 · ${pools.length} 种可能基因型`;
}

function selectSpecies(id) {
  if (state.sp === id) return;
  state.sp = id;
  state.target = flowers[id].targets[0];
  state.a = state.b = "seed:white";
}

function selectTarget(color) {
  if (state.target === color) return;
  state.target = color;
  for (const side of ["a", "b"]) {
    if (!state[side].includes(":") && !getOrder().includes(state[side])) {
      state[side] = "seed:white";
    }
  }
}

function swap() {
  [state.a, state.b] = [state.b, state.a];
}

function usePair(id) {
  const node = flowers[state.sp].nodes[id];
  state.a = node.parents[0];
  state.b = node.parents[1];
  router.push("/calculator");
}

function goRoutes() {
  router.push("/routes");
}

function openGuide() {
  guideDialog.value?.showModal();
}

defineExpose({ openGuide });
</script>

<template>
  <section v-if="isCalculator" class="calculator-intro">
    <h1>配种计算器</h1>
    <p>选择两株亲本，查看后代的花色、基因型和概率</p>
  </section>
  <section v-else class="hero">
    <div class="hero-copy">
      <span class="hero-kicker">ISLAND BOTANICAL NOTES</span>
      <h1>花卉培育手册</h1>
      <p>选好目标花色，从种子开始，一步一步配出你想种的花</p>
    </div>
    <div class="hero-art" aria-hidden="true">
      <b class="spark s1">✦</b><b class="spark s2">✧</b>
      <div class="packet rose-packet">
        <div class="crimp" /><div class="packet-label">ROSES</div>
        <img :src="img('rose', 'pink')" alt="" draggable="false" />
        <div class="packet-bottom">✧ &nbsp; SEEDS &nbsp; ✧</div>
      </div>
      <div class="packet blue-packet">
        <div class="crimp" /><div class="packet-label">HYACINTHS</div>
        <img :src="img('hyacinth', 'blue')" alt="" draggable="false" />
        <div class="packet-bottom">✧ &nbsp; SEEDS &nbsp; ✧</div>
      </div>
      <div class="packet yellow-packet">
        <div class="crimp" /><div class="packet-label">TULIPS</div>
        <img :src="img('tulip', 'yellow')" alt="" draggable="false" />
        <div class="packet-bottom">✧ &nbsp; SEEDS &nbsp; ✧</div>
      </div>
      <div class="hero-stamp" v-html="icon('sprout', 32)" />
    </div>
  </section>

  <section class="selector" aria-label="选择花种与花色">
    <h2><span v-html="icon('sprout')" />选择花种</h2>
    <div class="species-list">
      <button
        v-for="(species, id) in flowers"
        :key="id"
        :data-species="id"
        :aria-pressed="state.sp === id"
        @click="selectSpecies(id)"
      >
        <img :src="img(id, species.icon)" alt="" draggable="false" />
        <span>{{ species.name }}</span>
      </button>
    </div>
    <div class="targets">
      <strong>{{ isCalculator ? "参考路线" : "目标花色" }}</strong>
      <div>
        <button
          v-for="color in flowers[state.sp].targets"
          :key="color"
          :aria-pressed="state.target === color"
          :style="{ '--chip': colors[color][1] }"
          :data-target="color"
          @click="selectTarget(color)"
        >
          <i class="color-dot" :style="{ '--dot': colors[color][1] }" />{{ flowerName(state.sp, color) }}
        </button>
      </div>
    </div>
  </section>

  <div v-if="!isCalculator" class="work-area">
    <section>
      <div class="section-title">
        <h2>培育路线</h2>
        <RouterLink class="section-action" to="/calculator">
          <span v-html="icon('calc', 16)" />配种计算器
        </RouterLink>
      </div>
      <div class="route-top">
        <div class="target-portrait" :style="{ '--tint': colors[state.target][1] }">
          <img :src="img(state.sp, state.target)" alt="" draggable="false" />
        </div>
        <div>
          <h3>{{ targetName }}</h3>
          <p class="route-summary-line">
            <span>{{ state.sp === "rose" && state.target === "blue" ? "Asteriation 四步法" : "从商店种子开始" }}</span>
            <span>共 {{ totalRouteSteps }} 步</span>
            <span>已完成 {{ completedStepCount }} / {{ totalRouteSteps }} 步</span>
          </p>
        </div>
        <span class="route-tag"><span v-html="icon('sprout', 15)" />{{ flowers[state.sp].name }}</span>
      </div>
      <article
        v-for="step in steps"
        :key="step.id"
        class="step-card"
        :class="{ 'is-step-done': completedSteps.has(step.index + 1) }"
      >
        <div class="step-heading">
          <span class="step-num">{{ String(step.index + 1).padStart(2, "0") }}</span>
          <h3>培育{{ step.name }}</h3>
          <span class="odds">{{ step.odds }}</span>
          <button
            type="button"
            class="step-check-btn"
            :class="{ 'is-done': completedSteps.has(step.index + 1) }"
            :aria-pressed="completedSteps.has(step.index + 1)"
            @click="toggleStepDone(step.index + 1)"
          >
            <span v-html="icon('checked', 14)" />
            <span>{{ completedSteps.has(step.index + 1) ? "已完成" : "标记完成" }}</span>
          </button>
        </div>
        <div class="equation">
          <div class="plant">
            <img :src="img(state.sp, step.parents[0].color)" alt="" draggable="false" />
            <strong>{{ step.parents[0].name }}</strong>
            <small>{{ step.parents[0].note }}</small>
          </div>
          <b>×</b>
          <div class="plant">
            <img :src="img(state.sp, step.parents[1].color)" alt="" draggable="false" />
            <strong>{{ step.parents[1].name }}</strong>
            <small>{{ step.parents[1].note }}</small>
          </div>
          <b v-html="icon('arrow', 23)" />
          <div class="outcome">
            <div class="plant">
              <img :src="img(state.sp, step.color)" alt="" draggable="false" />
              <strong>{{ step.name }}</strong>
              <small>{{ step.last ? "目标花色" : "留作下一步亲本" }}</small>
            </div>
          </div>
        </div>
        <details class="formula">
          <summary>
            <span class="formula-icon" aria-hidden="true">ƒ</span>查看基因公式<i class="chevron" />
          </summary>
          <div class="formula-sheet">
            <table class="gene-matrix" :aria-label="`${step.formula.flowerName}亲本和后代的基因公式`">
              <thead>
                <tr>
                  <th scope="col">基因型</th>
                  <th v-for="locus in step.formula.loci" :key="locus" scope="col">{{ locus }}</th>
                  <th scope="col">概率</th>
                </tr>
              </thead>
              <tbody v-for="parent in step.formula.parents" :key="parent.label">
                <tr v-for="row in parent.rows" :key="`${parent.label}-${row.gene}`">
                  <th scope="row">{{ parent.label }}<small>{{ row.gene }}</small></th>
                  <td v-for="(pair, index) in row.pairs" :key="index">
                    <code class="allele-pair" :class="`locus-${step.formula.loci[index]}`">{{ pair }}</code>
                  </td>
                  <td class="gene-share">{{ row.share }}</td>
                </tr>
              </tbody>
              <tbody>
                <tr v-for="row in step.formula.outcomes" :key="row.gene" class="target-gene">
                  <th scope="row">{{ step.formula.flowerName }}<small>{{ row.gene }}</small></th>
                  <td v-for="(pair, index) in row.pairs" :key="index">
                    <code class="allele-pair" :class="`locus-${step.formula.loci[index]}`">{{ pair }}</code>
                  </td>
                  <td class="gene-share">{{ row.share }}</td>
                </tr>
              </tbody>
              <tfoot v-if="step.formula.breakdown">
                <tr>
                  <th scope="row">同时命中</th>
                  <td v-for="(p, index) in step.formula.breakdown.factors" :key="index">{{ fraction(p) }}</td>
                  <td class="gene-share">{{ step.formula.breakdown.total }}</td>
                </tr>
              </tfoot>
            </table>
            <p class="formula-key">亲本栏显示该株携带这组基因的概率。后代栏按一次成功杂交计算</p>
          </div>
        </details>
        <div class="step-foot">
          <span>{{ step.last ? "保留新长出的" + step.name : "移出并保留新长出的" + step.name }}</span>
          <button type="button" @click="usePair(step.id)">
            <span v-html="icon('calc', 15)" />用这对亲本试算
          </button>
        </div>
        <div v-if="false" />
      </article>
      <article
        v-if="state.target === 'gold'"
        class="step-card"
        :class="{ 'is-step-done': completedSteps.has(order.length + 1) }"
      >
        <div class="step-heading">
          <span class="step-num">0{{ order.length + 1 }}</span>
          <h3>用金色浇花壶浇黑玫瑰</h3>
          <button
            type="button"
            class="step-check-btn"
            :class="{ 'is-done': completedSteps.has(order.length + 1) }"
            :aria-pressed="completedSteps.has(order.length + 1)"
            @click="toggleStepDone(order.length + 1)"
          >
            <span v-html="icon('checked', 14)" />
            <span>{{ completedSteps.has(order.length + 1) ? "已完成" : "标记完成" }}</span>
          </button>
        </div>
        <div class="gold-how">
          <img :src="`${assets}gold-can.webp`" alt="" draggable="false" />
          <span v-html="icon('arrow')" />
          <img :src="img('rose', 'gold')" alt="" draggable="false" />
          <p>面向黑玫瑰，让它位于浇水范围的中心格。带有金色浇水标记的黑玫瑰触发繁殖时，有 50% 机会长出金玫瑰。产出金玫瑰后需要重新标记</p>
        </div>
      </article>
      <p class="prob-note">步骤中的概率指两株亲本成功杂交一次后，得到目标花色的机会</p>
      <section class="route-note-card" aria-label="苗圃路线备注">
        <div class="route-note-head">
          <label for="flower-route-note">苗圃备注（保存在本机）</label>
          <div class="route-note-meta">
            <span>{{ currentRouteNote.length }} / {{ MAX_NOTE_LENGTH }}</span>
            <button
              v-if="currentRouteNote"
              type="button"
              class="route-note-clear"
              @click="clearRouteNote"
            >
              清空
            </button>
          </div>
        </div>
        <textarea
          id="flower-route-note"
          rows="2"
          :maxlength="MAX_NOTE_LENGTH"
          placeholder="记录花圃所在区域、当前亲本来源或隔离提醒"
          :value="currentRouteNote"
          @input="onNoteInput"
        />
      </section>
    </section>
    <aside class="notes">
      <span class="tape" aria-hidden="true" />
      <div class="note-title"><span v-html="icon('book', 21)" />花圃笔记</div>
      <div class="garden-diagram" aria-label="示例布局：两株花相邻，四周留出空地">
        <div class="plot">
          <i v-for="i in 12" :key="i">
            <img v-if="[6, 7].includes(i)" :src="img(state.sp, flowers[state.sp].icon)" alt="" draggable="false" />
          </i>
        </div>
      </div>
      <h3>给新花留一格空地</h3>
      <p>让两株亲本相邻种植，周围留出空地。与其他同种花隔开，方便确认后代的来源</p>
      <button @click="openGuide">查看培育指南 <span v-html="icon('book', 15)" /></button>
    </aside>
  </div>

  <div v-else class="work-area">
    <section>
      <div class="section-title"><h2>亲本配对</h2></div>
      <div class="calc-card">
        <div class="parents">
          <div class="parent-input">
            <img :src="img(state.sp, selectedColor(state.a))" alt="" draggable="false" />
            <div class="parent-copy">
              <span>亲本 A</span>
              <SelectMenu
                v-model="state.a"
                :options="parentOptions"
                aria-label="亲本 A"
                class-name="parent-select"
              />
              <small class="parent-genes" v-html="parentCaption(state.a)" />
            </div>
          </div>
          <b>×</b>
          <div class="parent-input">
            <img :src="img(state.sp, selectedColor(state.b))" alt="" draggable="false" />
            <div class="parent-copy">
              <span>亲本 B</span>
              <SelectMenu
                v-model="state.b"
                :options="parentOptions"
                aria-label="亲本 B"
                class-name="parent-select"
              />
              <small class="parent-genes" v-html="parentCaption(state.b)" />
            </div>
          </div>
        </div>
        <div class="calc-actions">
          <button @click="swap"><span v-html="icon('shuffle', 16)" />交换亲本</button>
          <button @click="goRoutes"><span v-html="icon('layers', 16)" />查看当前路线</button>
        </div>
        <h3>后代花色</h3>
        <p class="result-help">成功杂交一次后的概率，点开花色可查看基因型</p>
        <p v-if="uncertain" class="range-note">来源未知的亲本可能携带不同基因。范围表示各组合的最低与最高概率</p>
        <details v-for="row in resultRows" :key="row.color" class="result">
          <summary>
            <img :src="img(state.sp, row.color)" alt="" draggable="false" />
            <strong>{{ flowerName(state.sp, row.color) }}</strong>
            <span>{{ row.rangeText }}</span>
            <i class="chevron" />
            <i
              aria-hidden="true"
              class="odds-track"
              :style="{ '--min': pct(row.range.min), '--max': pct(row.range.max), '--hue': colors[row.color][1] }"
            />
          </summary>
          <div class="gene-list">
            <div v-for="gene in row.genes" :key="gene.gene">
              <span><code>{{ gene.formula }}</code> <small>（{{ gene.gene }}）</small></span>
              <span>{{ gene.rangeText }}</span>
            </div>
          </div>
        </details>
      </div>
    </section>
    <aside class="notes">
      <span class="tape" aria-hidden="true" />
      <div class="note-title"><span v-html="icon('book', 21)" />花圃笔记</div>
      <div class="garden-diagram" aria-label="示例布局：两株花相邻，四周留出空地">
        <div class="plot">
          <i v-for="i in 12" :key="i">
            <img v-if="[6, 7].includes(i)" :src="img(state.sp, flowers[state.sp].icon)" alt="" draggable="false" />
          </i>
        </div>
      </div>
      <h3>给新花留一格空地</h3>
      <p>让两株亲本相邻种植，周围留出空地。与其他同种花隔开，方便确认后代的来源</p>
      <button @click="openGuide">查看培育指南 <span v-html="icon('book', 15)" /></button>
    </aside>
  </div>

  <dialog ref="guideDialog" id="flower-guide" aria-labelledby="guide-title">
    <div class="dialog-head">
      <h2 id="guide-title">培育指南</h2>
      <button data-dismiss aria-label="关闭指南" @click="guideDialog?.close()"><span v-html="icon('close')" /></button>
    </div>
    <details class="guide-topic" open>
      <summary>从种子袋开始<i class="chevron" /></summary>
      <div><p>商店种子有固定的基因型。两株颜色一样的花可能携带不同基因，按路线保留指定步骤的新花</p></div>
    </details>
    <details class="guide-topic">
      <summary>怎样读 AA、Aa、aa？<i class="chevron" /></summary>
      <div>
        <p>每个位点有两个等位基因。杂交时，两株亲本各随机传下一个。以 Aa × Aa 为例，方格里四种配对机会相同：</p>
        <table class="punnett">
          <caption>Aa × Aa 的遗传方格</caption>
          <thead><tr><th scope="col">配子</th><th scope="col">A</th><th scope="col">a</th></tr></thead>
          <tbody><tr><th scope="row">A</th><td>AA</td><td>Aa</td></tr><tr><th scope="row">a</th><td>Aa</td><td>aa</td></tr></tbody>
        </table>
        <p>所以 AA、Aa、aa 的概率分别是 ¼、½、¼。若两株都是 Aa Bb，要得到 AA BB，两个位点必须同时命中，概率为 ¼ × ¼ = 1/16</p>
        <p>本手册用 A、B、C 依次表示游戏的前三个位点，玫瑰另有第四个位点 D。数字 0、1、2 表示这一对里有几个大写字母，例如 1110 写成 Aa Bb Cc dd。花色要由该花种的整组基因查表确定</p>
      </div>
    </details>
    <details class="guide-topic">
      <summary>成对种植，每天浇水<i class="chevron" /></summary>
      <div><p>将两株同种花相邻放置，与其他同种花隔开，周围至少留一个可生长的空格。进入花苞期后，浇水或下雨都能让花在次日有机会繁殖</p></div>
    </details>
    <details class="guide-topic">
      <summary>区分杂交和克隆<i class="chevron" /></summary>
      <div><p>单株也可能繁殖出基因相同的克隆花。若两株亲本来自同一步骤，路线概率按分别培育的两株计算。只有在基因型已经确定时，用它的克隆株配对才一定得到同样的概率</p></div>
    </details>
    <details class="guide-topic">
      <summary>读懂概率<i class="chevron" /></summary>
      <div><p>路线给出一次成功杂交的结果分布。每天是否长出新花还受浇水等条件影响。计算器默认按普通杂交计算，金玫瑰的特殊条件请看金色路线</p></div>
    </details>
    <div class="references">
      <a href="https://aiterusawato.github.io/satogu/acnh/flowers/advanced.html" target="_blank" rel="noreferrer">花卉繁殖研究 ↗</a>
      <a href="https://yuexr.github.io/acnh/bluerose.html" target="_blank" rel="noreferrer">蓝玫瑰路线来源 ↗</a>
    </div>
  </dialog>
</template>
