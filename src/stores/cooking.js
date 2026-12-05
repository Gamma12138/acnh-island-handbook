import { defineStore } from "pinia";

export const useCookingStore = defineStore("cooking", {
  state: () => ({
    query: "",
    category: "all",
    ingredient: "all",
    sort: "name",
  }),
  actions: {
    reset() {
      this.query = "";
      this.category = "all";
      this.ingredient = "all";
      this.sort = "name";
    },
  },
});
