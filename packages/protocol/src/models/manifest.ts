import { z } from "zod";
import { GAME_TYPES, LIMITS } from "../constants";
import { LayoutSchema } from "./layout";

const LayoutNameSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{0,31}$/);

/** Relative path inside the game folder: no leading slash, no backslash, no `.` or `..` segment. */
const RelativePathSchema = z
  .string()
  .min(1)
  .refine(
    (path) =>
      !path.startsWith("/") &&
      !path.includes("\\") &&
      path
        .split("/")
        .every(
          (segment) =>
            segment.length > 0 && segment !== "." && segment !== "..",
        ),
    "Path must be relative to the game folder",
  );

export const GameAccessibilitySchema = z.object({
  largeText: z.boolean(),
  reduceFlashing: z.boolean(),
  noVibration: z.boolean(),
});
export type GameAccessibility = z.infer<typeof GameAccessibilitySchema>;

export const GameControllerSchema = z
  .object({
    /** Named layouts the game can show with `setLayout(name)`. */
    layouts: z.record(LayoutNameSchema, LayoutSchema).refine((layouts) => {
      const count = Object.keys(layouts).length;
      return count >= 1 && count <= LIMITS.maxManifestLayouts;
    }, `A game declares 1 to ${LIMITS.maxManifestLayouts} layouts`),
    /** Layout sent to every player when the game starts. */
    defaultLayout: LayoutNameSchema,
    privateMessages: z.boolean(),
    haptics: z.boolean(),
  })
  .superRefine((controller, ctx) => {
    if (!(controller.defaultLayout in controller.layouts)) {
      ctx.addIssue({
        code: "custom",
        path: ["defaultLayout"],
        message: `Unknown layout: ${controller.defaultLayout}`,
      });
    }
  });
export type GameController = z.infer<typeof GameControllerSchema>;

export const GameManifestSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
    name: z.string().min(1).max(64),
    version: z.string().min(1),
    description: z.string().min(1).max(500),
    type: z.enum(GAME_TYPES),
    players: z.object({
      min: z.int().min(1),
      max: z.int().max(LIMITS.maxPlayers),
    }),
    durationMinutes: z.number().positive(),
    controller: GameControllerSchema,
    accessibility: GameAccessibilitySchema,
    entry: RelativePathSchema,
    /** Small square image: lobby, play screen. */
    icon: z.object({
      path: RelativePathSchema,
      /** Text alternative of the icon, required (WCAG 1.1.1). */
      alt: z.string().min(1).max(120),
    }),
    /** Portrait card art (3:4) for the game library. */
    cover: z.object({
      path: RelativePathSchema,
      /** Text alternative of the cover, required (WCAG 1.1.1). */
      alt: z.string().min(1).max(200),
    }),
  })
  .refine((manifest) => manifest.players.max >= manifest.players.min, {
    path: ["players", "max"],
    message: "players.max must be greater than or equal to players.min",
  });

/** A manifest after parsing: every layout component has its zone, variant and size. */
export type GameManifest = z.infer<typeof GameManifestSchema>;
/** A manifest as written in `games/<id>/manifest.json`. */
export type GameManifestInput = z.input<typeof GameManifestSchema>;
