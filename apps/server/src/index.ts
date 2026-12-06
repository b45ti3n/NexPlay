import Fastify from "fastify";
import { initSocketServer, registerSocketEvents } from "./sockets/index";
import { RoomManager } from "./store/roomManager";

const port = Number(process.env.SERVER_PORT) || 3000;
const host = process.env.HOST || "0.0.0.0";

const app = Fastify({ logger: true });
const io = initSocketServer(app);

const roomManager = new RoomManager(io);

app.get("/health", async () => {
  return { status: "ok", uptime: process.uptime() };
});

app.ready((err) => {
  if (err) throw err;
  registerSocketEvents(app, io, roomManager);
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
