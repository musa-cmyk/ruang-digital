import { bindings, defineConfig, defineWorker, triggers } from "cf/config";
import { createWorkersCacheConfig } from "@vinext/cloudflare/cache/config";

const cache = await createWorkersCacheConfig();

export default defineConfig({
  worker: defineWorker({
    ...cache,
    name: "ruangdigital",
    entrypoint: "./cloudflare/worker.js",
    // The owner's morning summary, 06.02 in Jakarta.
    triggers: [triggers.scheduled({ schedule: "2 23 * * *" })],
    compatibilityDate: "2026-12-27",
    // Visitors come through the Pages address only.
    workersDev: false,
    previewUrls: false,
    observability: { enabled: true },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      // Pictures and samples go straight out, so they never use the daily request allowance.
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*", "!/karya/*", "!/produk/*", "!/contoh/*", "!/foto/*"],
    },
    env: {
      ...cache.env,
      ASSETS: bindings.assets(),
      SUPABASE_URL: bindings.text("https://kvhpmohathulgpqrltrt.supabase.co"),
      SUPABASE_SECRET_KEY: bindings.secret(),
      // The secret half of the robot check on the forms.
      TURNSTILE_SECRET_KEY: bindings.secret(),
      // Named on the privacy page.
      SITE_HOST: bindings.text("Cloudflare"),
      OWNER_BOT: bindings.worker({ worker: "ai-factory-telegram-controller", exportName: "SiteNotifier" }),
      // Only tells when the last backup was made; it cannot open one. See cloudflare/backup-worker.js.
      BACKUP: bindings.worker({ worker: "ruangdigital-cadangan", exportName: "BackupStatus" }),
    },
  }),
});
