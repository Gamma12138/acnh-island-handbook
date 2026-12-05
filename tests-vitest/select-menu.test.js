import { describe, expect, it } from "vite-plus/test";
import { mount } from "@vue/test-utils";
import SelectMenu from "../src/components/SelectMenu.vue";

describe("SelectMenu", () => {
  it("opens the listbox and emits the chosen value", async () => {
    const wrapper = mount(SelectMenu, {
      props: {
        modelValue: "name",
        ariaLabel: "排序方式",
        options: [
          { value: "name", label: "中文名" },
          { value: "items", label: "食材数量" },
        ],
      },
    });

    await wrapper.get(".custom-select-trigger").trigger("click");

    expect(wrapper.get(".custom-select-menu").attributes("hidden")).toBeUndefined();
    expect(wrapper.findAll('[role="option"]')).toHaveLength(2);

    await wrapper.findAll('[role="option"]')[1].trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([["items"]]);
    expect(wrapper.get(".custom-select-menu").attributes("hidden")).toBeDefined();
  });
});
