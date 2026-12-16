import { z } from "zod";
import { GAME_TYPES, LIMITS } from "../constants";
import { GameAccessibilitySchema } from "./manifest";

/**
 * A game as the server lists it in `GET /catalog`: the public part of its
 * manifest, without controller layouts or file paths. `icon.url` and `cover.url` are
 * absolute.
 */
export const CatalogGameSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
    name: z.string().min(1).max(64),
    description: z.string().min(1).max(500),
    type: z.enum(GAME_TYPES),
    players: z.object({
      min: z.int().min(1),
      max: z.int().max(LIMITS.maxPlayers),
    }),
    durationMinutes: z.number().positive(),
    accessibility: GameAccessibilitySchema,
    icon: z.object({
      url: z.url(),
      alt: z.string().min(1).max(120),
    }),
    cover: z.object({
      url: z.url(),
      alt: z.string().min(1).max(200),
    }),
  })
  .refine((game) => game.players.max >= game.players.min, {
    path: ["players", "max"],
    message: "players.max must be greater than or equal to players.min",
  });
export type CatalogGame = z.infer<typeof CatalogGameSchema>;

/** Response of `GET /catalog`. */
export const CatalogResponseSchema = z.object({
  games: z.array(CatalogGameSchema),
});
export type CatalogResponse = z.infer<typeof CatalogResponseSchema>;
