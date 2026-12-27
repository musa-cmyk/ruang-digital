import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { kvDataAdapter } from "@vinext/cloudflare/cache/kv-data-adapter";
import { workersCacheCdnAdapter } from "@vinext/cloudflare/cache/workers-cache-cdn-adapter";

export default defineConfig({
  // Telegram messages go through the bot's own Worker here.
  resolve: { alias: [{ find: /^@\/lib\/notify$/, replacement: fileURLToPath(new URL("./cloudflare/notify.js", import.meta.url)) }] },
  plugins: [
    vinext({
      cache: { data: kvDataAdapter(), cdn: workersCacheCdnAdapter() },
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
