import type { Layout } from "@nexplay/protocol";

/** A parsed layout with one button. */
export const LAYOUT: Layout = {
  title: "Test controller",
  orientation: "any",
  components: [
    {
      type: "button",
      id: "a",
      label: "A",
      zone: "center",
      variant: "primary",
      size: "md",
    },
  ],
};
