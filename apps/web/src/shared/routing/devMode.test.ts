import { describe, expect, it } from "vitest";
import { withDevMode } from "./devMode";

describe("withDevMode", () => {
  it("adds ?dev only in developer mode", () => {
    expect(withDevMode("/console", true)).toBe("/console?dev");
    expect(withDevMode("/console", false)).toBe("/console");
  });
});
