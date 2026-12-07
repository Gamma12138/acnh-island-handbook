<script setup>
import { computed, ref, watch } from "vue";
import "../styles/villagers.css";
import { icon } from "../utils/icons.js";
import { villagers } from "../domain/villagers.js";
import {
  birthdaysInMonth,
  daysInMonth,
  isValidBirthday,
  loadPlayerBirthday,
  nextBirthday,
  savePlayerBirthday,
} from "../domain/birthday.js";
import CharacterHero from "../components/CharacterHero.vue";
import EventTabs from "../components/EventTabs.vue";
import SelectMenu from "../components/SelectMenu.vue";
import VillagerBackupDialog from "../components/VillagerBackupDialog.vue";

const assets = import.meta.env.BASE_URL + "assets/";
const now = new Date();
const currentYear = now.getFullYear();
const currentMonth = now.getMonth() + 1;
const cards = ["Raymond", "Marshal", "Dom"].map((nameEn) =>
  villagers.find((row) => row.nameEn === nameEn),
);

const playerBirthday = ref(loadPlayerBirthday());
const selectedMonth = ref(playerBirthday.value?.month ?? currentMonth);
const selectedDay = ref(playerBirthday.value?.day ?? "");
const birthdayMonth = ref(currentMonth);
const statusError = ref("");

const monthOptions = [
  { value: "", label: "选择月份" },
  ...Array.from({ length: 12 }, (_, index) => ({
    value: index + 1,
    label: `${index + 1} 月`,
  })),
];

const dayOptions = computed(() => {
  if (!isValidBirthday(selectedMonth.value, 1)) {
    return [{ value: "", label: "先选月份" }];
  }
  return [
    { value: "", label: "选择日期" },
    ...Array.from({ length: daysInMonth(Number(selectedMonth.value)) }, (_, index) => ({
      value: index + 1,
      label: `${index + 1} 日`,
    })),
  ];
});

const dayDisabled = computed(() => !isValidBirthday(selectedMonth.value, 1));

watch(selectedMonth, (month) => {
  if (!isValidBirthday(month, 1)) {
    selectedDay.value = "";
    return;
  }
  if (
    selectedDay.value &&
    Number(selectedDay.value) > daysInMonth(Number(month))
  ) {
    selectedDay.value = "";
  }
});

const birthdayStatus = computed(() => {
  const birthday = playerBirthday.value;
  if (!birthday) {
    return {
      title: "你的生日",
      copy: "选择月份和日期后，会在这里显示生日倒计时",
    };
  }
  const upcoming = nextBirthday(birthday);
  const countdown =
    upcoming.daysRemaining === 0
      ? "今天就是你的生日"
      : upcoming.daysRemaining === 1
        ? "距离你的生日还有 1 天"
        : `距离你的生日还有 ${upcoming.daysRemaining} 天`;
  return {
    title: `${birthday.month} 月 ${birthday.day} 日`,
    copy: countdown,
  };
});

const birthdayRows = computed(() => birthdaysInMonth(villagers, birthdayMonth.value));
const includesPlayer = computed(
  () => playerBirthday.value?.month === birthdayMonth.value,
);
const playerCardVisible = computed(
  () => playerBirthday.value && playerBirthday.value.month === birthdayMonth.value,
);

const currentBirthdayMonth = computed(() => currentMonth);

function saveBirthday() {
  if (!isValidBirthday(selectedMonth.value, selectedDay.value)) {
    statusError.value = "还差一点";
    return;
  }
  const saved = savePlayerBirthday({
    month: selectedMonth.value,
    day: selectedDay.value,
  });
  if (!saved) return;
  playerBirthday.value = saved;
  birthdayMonth.value = saved.month;
  statusError.value = "";
}
</script>

<template>
  <section id="view-islanders" data-character-mode="events/birthdays" aria-labelledby="islanders-title">
    <CharacterHero
      mode="events/birthdays"
      kicker="ISLAND BIRTHDAY CALENDAR"
      title="生日日历"
      copy="记下你的生日，按月份找到每位岛民的生日，再提前准备一张生日贺卡或一份礼物"
      postmark="BIRTHDAY BOARD"
      :cards="cards"
    >
      <template #progress>
        <span><span v-html="icon('cake', 16)" />{{ villagers.length }} 位岛民</span>
        <span><span v-html="icon('calendar', 16)" />按月份查找</span>
        <span><span v-html="icon('user', 16)" />保存玩家生日</span>
      </template>
    </CharacterHero>
    <div class="event-guide-shell">
      <EventTabs mode="events/birthdays" />
      <section class="birthday-section" aria-labelledby="birthday-list-title">
        <details class="birthday-guide-details">
          <summary>
            <span><span v-html="icon('cake', 16)" /> 生日庆祝活动说明（玩家 / 岛民派对规则）</span>
            <span v-html="icon('down', 16)" />
          </summary>
          <section class="birthday-celebration" aria-labelledby="birthday-celebration-title">
          <header>
            <span><span v-html="icon('cake', 18)" />生日庆祝活动</span>
            <h2 id="birthday-celebration-title">同一天，两种不同的生日安排</h2>
            <p>公告板会在生日前 8 天提示，当天的广播也会再次提醒</p>
          </header>
          <div class="birthday-celebration-grid">
            <article class="birthday-route is-player">
              <h3>玩家生日</h3>
              <ol>
                <li><strong>出门赴约</strong><span>好感最高的岛民会在家门外迎接，并把你带去布置好的生日派对，另外两名岛民会一起参加</span></li>
                <li><strong>打纸杯蛋糕</strong><span>派对开始后击打生日皮纳塔，最多可以取得 10 个生日纸杯蛋糕</span></li>
                <li><strong>补领生日系列</strong><span>把纸杯蛋糕送给没有参加派对的岛民，可取得生日蛋糕、蜡烛、桌子、墙纸、地板、帽子或墨镜等物品</span></li>
                <li><strong>听 K.K. 演出</strong><span>K.K. 会在服务处外演出《K.K. 生日》；若当天有钓鱼大赛、捕虫大赛、感恩节等活动占用广场，则改到下一个可用日期</span></li>
              </ol>
            </article>
            <article class="birthday-route is-islander">
              <h3>岛民生日</h3>
              <ol>
                <li><strong>当天去家里拜访</strong><span>生日岛民会留在家中举办派对。两名岛民同日生日时，会在其中一人的家中一起庆祝</span></li>
                <li><strong>送一份包装礼物</strong><span>参加派对并送出非垃圾物品可以提升好感，包装后的礼物更合适</span></li>
                <li><strong>等待次日回礼</strong><span>离开后，生日岛民会在第二天寄来答谢礼物，同时推进里数印章「生日庆祝」的三个阶段</span></li>
              </ol>
            </article>
          </div>
          <footer>
            <div>
              <span><span v-html="icon('help', 15)" />若生日当天有广场活动，K.K. 的生日演出会改到下一个可用日期</span>
              <span><span v-html="icon('calendar', 15)" />若玩家与岛民同一天生日，公告板和晨间广播会同时提到双方</span>
            </div>
            <a href="https://nookipedia.com/wiki/Birthday" target="_blank" rel="noreferrer">Nookipedia: Birthday</a>
          </footer>
        </section>
        </details>

        <section class="birthday-player-panel" aria-labelledby="player-birthday-title">
          <div class="birthday-panel-copy">
            <span><span v-html="icon('cake', 16)" />我的生日</span>
            <h2 id="player-birthday-title">把生日放进岛历</h2>
            <p>生日数据只保存在当前浏览器，不会上传，也不会影响岛民相遇与照片进度</p>
          </div>
          <div class="birthday-inputs">
            <div class="birthday-field">
              <span>月份</span>
              <SelectMenu
                v-model="selectedMonth"
                :options="monthOptions"
                aria-label="生日月份"
                class-name="birthday-select"
              />
            </div>
            <div class="birthday-field">
              <span>日期</span>
              <SelectMenu
                v-model="selectedDay"
                :options="dayOptions"
                aria-label="生日日期"
                class-name="birthday-select"
                :disabled="dayDisabled"
              />
            </div>
            <button type="button" class="birthday-save" data-save-player-birthday @click="saveBirthday">
              <span v-html="icon('checked', 15)" />保存生日
            </button>
          </div>
          <div class="birthday-player-status" id="birthday-player-status" aria-live="polite">
            <span class="birthday-status-icon" v-html="icon('cake', 19)" />
            <div>
              <strong>{{ statusError || birthdayStatus.title }}</strong>
              <p>{{ statusError ? "请同时选择生日月份和日期" : birthdayStatus.copy }}</p>
            </div>
          </div>
        </section>

        <div class="event-section-head birthday-heading">
          <div><h2 id="birthday-list-title">{{ birthdayMonth }} 月出生的岛民</h2></div>
          <p id="birthday-result-count" aria-live="polite">
            {{ birthdayRows.length }} 位岛民{{ includesPlayer ? " · 含你的生日" : "" }}
          </p>
        </div>
        <div class="event-month-strip birthday-month-strip" aria-label="岛民生日月份">
          <button
            v-for="month in 12"
            :key="month"
            type="button"
            :class="{ 'is-current-month': month === currentBirthdayMonth }"
            :aria-pressed="Number(birthdayMonth) === month"
            @click="birthdayMonth = month"
          >{{ month }}月</button>
        </div>
        <div class="birthday-grid">
          <article v-if="playerCardVisible" class="birthday-person is-player">
            <span class="birthday-player-avatar" v-html="icon('cake', 35)" />
            <div>
              <span>玩家</span>
              <h3>你的生日</h3>
              <p>生日当天会有岛民为你庆祝</p>
            </div>
            <time :datetime="`--${String(playerBirthday.month).padStart(2, '0')}-${String(playerBirthday.day).padStart(2, '0')}`">
              {{ playerBirthday.day }} 日
            </time>
          </article>
          <article
            v-for="row in birthdayRows"
            :key="row.id"
            class="birthday-person"
            :data-birthday-day="row.birthdayDay"
          >
            <img :src="assets + row.icon" alt="" width="86" height="86" loading="lazy" decoding="async" />
            <div>
              <span>{{ row.species }} · {{ row.personality }}</span>
              <h3>{{ row.name }}</h3>
              <p lang="en">{{ row.nameEn }}</p>
            </div>
            <time :datetime="`--${String(row.birthdayMonth).padStart(2, '0')}-${String(row.birthdayDay).padStart(2, '0')}`">
              {{ row.birthdayDay }} 日
            </time>
          </article>
        </div>
      </section>
    </div>
    <VillagerBackupDialog />
  </section>
</template>
