// @ts-check
/**
 * OPEN-07 local verification only. Same pages, but with the local Node adapter and
 * without the Wix integration, which refuses to start without WIX_CLIENT_ID.
 * Not used by `wix build` / `wix release`.
 *   npx astro dev --config astro.config.open07-verify.mjs --host 127.0.0.1 --port 4337
 */
import { readdirSync } from 'node:fs';
import { defineConfig, envField } from 'astro/config';
import react from '@astrojs/react';
import node from '@astrojs/node';
import compactServerBuild from './scripts/lib/compact-server-build.mjs';

/**
 * DEV/QA-only routes. They live outside src/pages so @wix/astro-pages never
 * lists them in /_wix/pages.json, and Wix never adds them to its sitemap.
 * scripts/check-loops-k3.mjs still opens /dev-loops on this loopback server.
 */
const devOnlyRoutes = {
  name: 'noam-dev-only-routes',
  hooks: {
    /** @param {{ injectRoute: (route: { pattern: string; entrypoint: string | URL; prerender?: boolean }) => void }} options */
    'astro:config:setup': ({ injectRoute }) => {
      injectRoute({
        pattern: '/dev-loops',
        entrypoint: new URL('./src/dev-pages/dev-loops.astro', import.meta.url),
        prerender: false,
      });
      // Animation galleries and catalog-gap indexes remain local review routes.
      const reviewDir = new URL('./src/dev-pages/review/', import.meta.url);
      for (const file of readdirSync(reviewDir).filter((f) =>
        /^landing-loops-[\w-]+\.astro$/.test(f) || /^new-topic-pages-grade-[789]\.astro$/.test(f)
      ).sort()) {
        injectRoute({
          pattern: `/review/${file.replace(/\.astro$/, '')}`,
          entrypoint: new URL(file, reviewDir),
          prerender: false,
        });
      }
    },
  },
};

export default defineConfig({
  integrations: [react(), devOnlyRoutes, compactServerBuild()],
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  // Same as astro.config.mjs: the cross-site form check runs in src/middleware.ts.
  security: { checkOrigin: false },
  server: { host: '127.0.0.1', port: 4337 },
  image: { domains: ['static.wixstatic.com'] },
  // One stylesheet for the document, so the logo is not waiting on several CSS round trips.
  vite: { build: { cssCodeSplit: false } },

  // OPEN-07: optional override for the classic site's http-functions base (narration).
  // Unset = https://amiramnoam.wixsite.com/my-site/_functions. Set with
  // `wix env set --key=BLOG_AUDIO_FUNCTIONS_BASE --value=<https://…/_functions>`.
  env: {
    schema: {
      BLOG_AUDIO_FUNCTIONS_BASE: envField.string({ context: 'server', access: 'public', optional: true }),
      QWEN_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      QWEN_BASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      QWEN_MODEL: envField.string({ context: 'server', access: 'secret', optional: true }),
      TEACHER_GENERATION_SERVICE_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      WORKER_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      WORKER_WAKE_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_BOT_QUEUE_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_BOT_WORKER_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_BOT_INKBOX_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      NOAM_RECAPTCHA_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      NOAM_RECAPTCHA_V2_SITE_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      NOAM_RECAPTCHA_V2_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // OtterlyAI Agent Analytics webhook. Optional until the secret is saved.
      OTTERLY_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Grow: kept in step with astro.config.mjs. A key declared there and
      // missing here builds on Wix and fails in CI with "not exported by
      // astro:env/server", because this config builds the same pages.
      GROW_IPN_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      NOAM_TEACHER_GRANT_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      SUPABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      SUPABASE_ANON_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      GROW_PAYMENT_URL_MONTHLY: envField.string({ context: 'server', access: 'secret', optional: true }),
      GROW_PAYMENT_URL_YEARLY: envField.string({ context: 'server', access: 'secret', optional: true }),
      GROW_PAYMENT_URL_YEARLY_390: envField.string({ context: 'server', access: 'secret', optional: true }),
      GROW_NEW_PURCHASES_OPEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      GROW_PAYMENT_URL_PRIVATE_LESSON_200: envField.string({ context: 'server', access: 'secret', optional: true }),
      GROW_PAYMENT_URL_DEC2026_MONTHLY: envField.string({ context: 'server', access: 'secret', optional: true }),
      GROW_PAYMENT_URL_DEC2026_YEARLY: envField.string({ context: 'server', access: 'secret', optional: true }),
      NOAM_TEACHER_FILES_PRIVATE_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Page/PDF rate limit on the worker fetch hook. Unset = log (never blocks).
      PAGE_RATE_LIMIT_MODE: envField.string({ context: 'server', access: 'secret', optional: true }),
      PAGE_RATE_LIMIT_PER_MINUTE: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
});
