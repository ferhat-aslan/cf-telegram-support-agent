import { cloudflare } from "@cloudflare/vite-plugin";

import { defineConfig } from "vite";
import agents from "agents/vite";

export default defineConfig({
  plugins: [agents(), cloudflare()],
});
