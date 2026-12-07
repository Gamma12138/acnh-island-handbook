import { defineStore } from "pinia";

export const useCookingStore = defineStore("cooking", {
  state: () => ({
    query: "",
    category: "all",
    status: "all",
    ingredient: "all",
    sort: "name",
    pantry: [],
  }),
  actions: {
    reset() {
      this.query = "";
      this.category = "all";
      this.status = "all";
      this.ingredient = "all";
      this.sort = "name";
    },
    togglePantry(nameEn) {
      if (this.pantry.includes(nameEn)) {
        this.pantry = this.pantry.filter((item) => item !== nameEn);
      } else {
        this.pantry = [...this.pantry, nameEn];
      }
    },
    clearPantry() {
      this.pantry = [];
    },
    inspectIngredient(nameEn) {
      this.query = "";
      this.category = "all";
      this.status = "all";
      this.ingredient = nameEn;
    },
  },
});
