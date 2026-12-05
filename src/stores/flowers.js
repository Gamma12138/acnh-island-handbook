import { defineStore } from "pinia";

export const useFlowerStore = defineStore("flowers", {
  state: () => ({
    sp: "rose",
    target: "blue",
    a: "seed:white",
    b: "seed:white",
  }),
});
