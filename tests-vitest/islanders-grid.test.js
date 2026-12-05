import { beforeEach, describe, expect, it } from "vite-plus/test";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import VillagersPage from "../src/views/VillagersPage.vue";

function mountPage(mode) {
  const pinia = createPinia();
  setActivePinia(pinia);
  return mount(VillagersPage, {
    props: { mode },
    global: {
      plugins: [pinia],
      stubs: { RouterLink: true },
    },
  });
}

describe("islander card layout", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders villager cards as direct children of the results grid", async () => {
    const wrapper = mountPage("villagers");
    await flushPromises();

    const results = wrapper.get("#character-results");
    const cards = wrapper.findAll(".character-card");
    const directCards = [...results.element.children].filter((element) =>
      element.classList.contains("character-card"),
    );

    expect(cards.length).toBeGreaterThan(0);
    expect(directCards).toHaveLength(cards.length);
    expect(results.find(".character-grid").exists()).toBe(false);
  });

  it("uses the NPC 图鉴 title for the NPC mode", async () => {
    const wrapper = mountPage("npcs");
    await flushPromises();

    expect(wrapper.get("#islanders-title").text()).toBe("NPC 图鉴");
  });

  it("keeps archive groups as their own grids", async () => {
    const wrapper = mountPage("archive");
    await flushPromises();

    expect(wrapper.get("#islanders-title").text()).toBe("非常驻 NPC 档案");
    expect(wrapper.findAll(".archive-group .character-grid").length).toBeGreaterThan(0);
    expect(wrapper.findAll(".character-card").length).toBeGreaterThan(0);
  });
});
