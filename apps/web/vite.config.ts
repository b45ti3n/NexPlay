import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(() => {
  const serverPort = process.env.NEXPLAY_SERVER_PORT ?? "3001";
  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: "0.0.0.0",
      proxy: {
        "/socket.io": {
          target: `http://localhost:${serverPort}`,
          ws: true,
        },
      },
    },
  };
});
