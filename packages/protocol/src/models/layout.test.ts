import { describe, expect, test } from "vitest";
import { LayoutSchema } from "./layout";

const minimal = {
  title: "Manette",
  orientation: "landscape",
  components: [{ type: "button", id: "a", label: "Sauter" }],
} as const;

describe("LayoutSchema", () => {
  test("fills zone, variant and size with defaults", () => {
    const layout = LayoutSchema.parse(minimal);
    expect(layout.components[0]).toMatchObject({
      zone: "center",
      variant: "neutral",
      size: "md",
    });
  });

  test("keeps the zone, variant, size and icon chosen by the creator", () => {
    const layout = LayoutSchema.parse({
      title: "Manette",
      orientation: "landscape",
      components: [
        {
          type: "joystick",
          id: "move",
          label: "Se déplacer",
          zone: "left",
          size: "lg",
        },
        {
          type: "button",
          id: "fire",
          label: "Tirer",
          zone: "right",
          variant: "danger",
          icon: "fire",
        },
      ],
    });
    expect(layout.components[0]).toMatchObject({ zone: "left", size: "lg" });
    expect(layout.components[1]).toMatchObject({
      zone: "right",
      variant: "danger",
      icon: "fire",
    });
  });

  test.each([
    ["an unknown zone", { zone: "corner" }],
    ["an unknown variant", { variant: "#ff0000" }],
    ["an unknown size", { size: "xl" }],
    ["an icon outside the set", { icon: "https://example.com/a.png" }],
  ])("rejects %s", (_, extra) => {
    const result = LayoutSchema.safeParse({
      ...minimal,
      components: [{ ...minimal.components[0], ...extra }],
    });
    expect(result.success).toBe(false);
  });

  test("rejects duplicate component ids", () => {
    const result = LayoutSchema.safeParse({
      ...minimal,
      components: [minimal.components[0], minimal.components[0]],
    });
    expect(result.success).toBe(false);
  });

  test("rejects more than 12 components", () => {
    const components = Array.from({ length: 13 }, (_, i) => ({
      type: "button",
      id: `b${i}`,
      label: `Bouton ${i}`,
    }));
    expect(LayoutSchema.safeParse({ ...minimal, components }).success).toBe(
      false,
    );
  });
});
