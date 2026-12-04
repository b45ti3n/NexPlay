import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, "../../", "");
  return {
    plugins: [react(), tailwindcss()],
    envDir: "../../",
    server: {
      host: "0.0.0.0",
      port: Number(env.VITE_PORT) || 5173,
    },
  };
});
