import { type Layout, LayoutSchema } from "@nexplay/protocol";

/**
 * A layout that uses every zone, both rendered component types and one not
 * rendered yet, to try the phones before a game can send its own (#79).
 */
export const TEST_LAYOUT: Layout = LayoutSchema.parse({
  title: "Test controller",
  orientation: "landscape",
  components: [
    {
      type: "button",
      id: "pause",
      label: "Pause",
      zone: "top",
      size: "sm",
      icon: "pause",
    },
    {
      type: "dpad",
      id: "move",
      label: "Move",
      zone: "left",
      directions: 8,
      variant: "secondary",
    },
    {
      type: "button",
      id: "a",
      label: "Jump",
      zone: "right",
      variant: "primary",
      size: "lg",
      icon: "jump",
    },
    {
      type: "button",
      id: "b",
      label: "Fire",
      zone: "right",
      variant: "danger",
      icon: "fire",
    },
    {
      type: "button",
      id: "ok",
      label: "OK",
      zone: "center",
      variant: "success",
      size: "sm",
      icon: "check",
    },
    { type: "joystick", id: "aim", label: "Aim", zone: "bottom" },
  ],
});
