import { createNexPlayServer } from "./server.js";

const port = Number(process.env.NEXPLAY_SERVER_PORT ?? 3001);
const { httpServer } = createNexPlayServer();

httpServer.on("error", (error) => {
  console.error("NexPlay server failed to start:", error);
  process.exitCode = 1;
});

httpServer.listen(port, "0.0.0.0", () => {
  console.log(`NexPlay server listening on port ${port}`);
});
