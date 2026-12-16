import fastifyStatic from "@fastify/static";
import type { FastifyInstance } from "fastify";
import { GAMES_URL_PREFIX, type GameCatalog } from "./gameCatalog.js";

/**
 * HTTP side of the catalog (protocol §15): `GET /catalog` lists the games, and
 * the game folders are served under `/games/<id>/…` (icons now, the iframe
 * entry later).
 */
export async function registerCatalogRoutes(
  app: FastifyInstance,
  catalog: GameCatalog,
  gamesDir: string,
) {
  app.get("/catalog", async (request) =>
    catalog.toCatalogResponse(`${request.protocol}://${request.host}`),
  );
  await app.register(fastifyStatic, {
    root: gamesDir,
    prefix: GAMES_URL_PREFIX,
    index: false,
    list: false,
    dotfiles: "deny",
  });
}
