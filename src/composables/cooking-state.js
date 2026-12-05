import { reactive } from "vue";

export const cookingState = reactive({
  query: "",
  category: "all",
  ingredient: "all",
  sort: "name",
});

export function resetCookingState() {
  Object.assign(cookingState, {
    query: "",
    category: "all",
    ingredient: "all",
    sort: "name",
  });
}
