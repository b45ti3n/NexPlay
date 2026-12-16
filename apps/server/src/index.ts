import fastifyCors from "@fastify/cors";
import Fastify from "fastify";
import { registerCatalogRoutes } from "./catalog/catalogRoutes";
import { loadGameCatalog, resolveGamesDir } from "./catalog/gameCatalog";
import { initSocketServer, registerSocketEvents } from "./sockets/index";
import { RoomManager } from "./store/roomManager";

const port = Number(process.env.SERVER_PORT) || 3000;
const host = process.env.HOST || "0.0.0.0";

const app = Fastify({ logger: true });
const io = initSocketServer(app);

const roomManager = new RoomManager(io);

// An invalid game stops the server here, before anyone can join (ADR-0009).
const gamesDir = resolveGamesDir();
const catalog = await loadGameCatalog(gamesDir);
app.log.info(`Loaded ${catalog.list().length} game(s) from ${gamesDir}`);

// Same origin rule as Socket.IO, for `GET /catalog` from the console.
await app.register(fastifyCors, { origin: process.env.FRONTEND_URL });
await registerCatalogRoutes(app, catalog, gamesDir);

app.get("/health", async () => {
  return { status: "ok", uptime: process.uptime() };
});

app.ready((err) => {
  if (err) throw err;
  registerSocketEvents(app, io, roomManager, catalog);
});

app.addHook("preClose", (done) => {
  io.close(() => {
    app.log.info("Socket.IO server closed");
    done();
  });
});

const gracefulShutdown = async (signal: NodeJS.Signals) => {
  app.log.info(`Received ${signal}, shutting down...`);
  try {
    await app.close();
    process.exit(0);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

const start = async () => {
  try {
    await app.listen({ port, host });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
