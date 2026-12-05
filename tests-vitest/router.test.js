import { describe, expect, it } from "vite-plus/test";
import { router } from "../src/router/index.js";

describe("legacy hash routes", () => {
  it("resolves canonical paths to the existing hash format", () => {
    expect(router.resolve("/art").href).toBe("#art");
    expect(router.resolve("/islanders/npcs?npc=npc-xct").href).toBe(
      "#islanders/npcs?npc=npc-xct",
    );
  });
});
