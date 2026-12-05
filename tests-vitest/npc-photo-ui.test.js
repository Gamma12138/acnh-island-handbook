import { describe, expect, it } from "vite-plus/test";
import { mount } from "@vue/test-utils";

import npcs from "../src/data/npcs.json";
import ArchiveCard from "../src/components/ArchiveCard.vue";
import NpcCard from "../src/components/NpcCard.vue";

function npc(id) {
  return npcs.find((row) => row.id === id);
}

function mountNpc(id) {
  return mount(NpcCard, { props: { row: npc(id) } });
}

describe("NPC photo availability", () => {
  it("shows the photo source for Brewster", () => {
    const wrapper = mountNpc("npc-pge");

    expect(wrapper.find('[data-progress-track="photos"]').exists()).toBe(true);
    expect(wrapper.get(".npc-photo-source").text()).toBe(
      "照片：傅达（解锁鸽巢）、快乐家乐园",
    );
  });

  it("hides the photo control for NPCs without a photo", () => {
    const wrapper = mountNpc("npc-dnk");

    expect(wrapper.find('[data-progress-track="photos"]').exists()).toBe(false);
    expect(wrapper.get(".npc-photo-source").text()).toBe(
      "本作没有可获得的照片",
    );
  });

  it("labels the archive photo source as 快乐家乐园", () => {
    const row = npc("npc-mka");
    const wrapper = mount(ArchiveCard, { props: { row } });

    expect(wrapper.get(".npc-photo-source").text()).toBe("照片：快乐家乐园");
    expect(wrapper.get(".archive-status").text()).toBe("可短暂重逢");
  });
});
