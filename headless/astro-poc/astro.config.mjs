// @ts-check
import { defineConfig, envField } from 'astro/config';
import react from '@astrojs/react';
import wix from '@wix/astro';
import wixPages from '@wix/astro-pages';
import wixHosting from '@wix/astro-wix-hosting-adapter';
import compactServerBuild from './scripts/lib/compact-server-build.mjs';

/**
 * Astro 5 + React POC linked to a NEW free Wix-managed Headless project.
 * Adapter: Wix hosting (replaced local @astrojs/node after headless link).
 */
export default defineConfig({
  // robots: false — do not register Wix's /robots.txt. That route overwrites
  // src/pages/robots.txt.ts and Astro warns about the collision. Our route
  // allows www and disallows preview hosts.
  integrations: [react(), wix({ robots: false }), wixPages(), compactServerBuild()],
  output: 'server',
  adapter: wixHosting(),
  // Astro's cross-site form check runs in src/middleware.ts instead (same rule,
  // src/lib/originCheck.ts), so that Grow's payment notification can be exempt.
  security: { checkOrigin: false },

  server: {
    host: '127.0.0.1',
    port: 4321,
  },

  image: {
    domains: ['static.wixstatic.com'],
  },
  // One stylesheet per document. The homepage logo was waiting on several CSS files.
  vite: { build: { cssCodeSplit: false } },

  // OPEN-07: optional override for the classic site's http-functions base (narration).
  // Unset = https://amiramnoam.wixsite.com/my-site/_functions. Set with
  // `wix env set --key=BLOG_AUDIO_FUNCTIONS_BASE --value=<https://…/_functions>`.
  env: {
    schema: {
      BLOG_AUDIO_FUNCTIONS_BASE: envField.string({ context: 'server', access: 'public', optional: true }),
      // Optional so `wix preview` / `wix build` succeed before Noam adds them.
      // Names must match Secrets Manager on Noam Math Astro POC.
      QWEN_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Optional. Empty keeps the Token Plan default. A Model Studio key needs the matching base URL and model.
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
      // Grow: the IPN signature key and the shared grant secret. Optional so a
      // preview build succeeds before they are set; the routes refuse to grant
      // when either is missing, rather than trusting an unsigned notification.
      GROW_IPN_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      NOAM_TEACHER_GRANT_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      // The IPN route writes the entitlement through the Supabase RPC, and the
      // Worker has no process.env. Without these two the route verified a
      // signature and then answered NOT_CONFIGURED in production (2026-11-29).
      SUPABASE_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      SUPABASE_ANON_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Grow's hosted payment page, one link per plan. Server-only: the checkout
      // route adds the customer details, and the browser never needs the bare
      // link. The purchase stays closed to teachers until both are saved.
      GROW_PAYMENT_URL_MONTHLY: envField.string({ context: 'server', access: 'secret', optional: true }),
      GROW_PAYMENT_URL_YEARLY: envField.string({ context: 'server', access: 'secret', optional: true }),
      GROW_PAYMENT_URL_YEARLY_390: envField.string({ context: 'server', access: 'secret', optional: true }),
      GROW_NEW_PURCHASES_OPEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      GROW_PAYMENT_URL_PRIVATE_LESSON_200: envField.string({ context: 'server', access: 'secret', optional: true }),
      GROW_PAYMENT_URL_DEC2026_MONTHLY: envField.string({ context: 'server', access: 'secret', optional: true }),
      GROW_PAYMENT_URL_DEC2026_YEARLY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Opens the paid teacher files, which are published only sealed
      // (src/lib/teacherSealedFiles.ts). Made by tools/security/new-teacher-files-key.mjs.
      // While it is missing the answer PDFs and the Word bank answer 503 to a
      // paid teacher; nothing is exposed.
      NOAM_TEACHER_FILES_PRIVATE_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Page/PDF rate limit on the worker fetch hook. Unset = log (never blocks).
      PAGE_RATE_LIMIT_MODE: envField.string({ context: 'server', access: 'secret', optional: true }),
      PAGE_RATE_LIMIT_PER_MINUTE: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
});
