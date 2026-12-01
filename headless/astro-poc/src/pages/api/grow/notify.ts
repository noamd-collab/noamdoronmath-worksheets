import type { APIRoute } from 'astro';
import {
  GROW_IPN_SECRET,
  NOAM_TEACHER_GRANT_SECRET,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from 'astro:env/server';
import { handleGrowNotification } from '../../../lib/growPayment';
import { secretFromEnv } from '../../../lib/noamSecrets';
import { runtimeProcessEnv } from '../../../lib/runtimeEnv';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

/**
 * Grow notification (webhook) endpoint: POST /api/grow/notify?key=<secret>.
 *
 * Grow signs nothing, so the caller is authenticated by the key in the URL the
 * site owner configures at Grow; it must equal GROW_IPN_SECRET. Only POST is
 * handled. Every decision — key check, body limit, decoding, the three
 * documented body shapes, the grant — lives in handleGrowNotification
 * (src/lib/growPayment.ts), which is what the tests exercise; this route only
 * wires the environment in. Nothing about the payer is written to logs.
 *
 * Astro's cross-site check (security.checkOrigin, on by default) answers 403
 * to a form-encoded POST without a same-origin Origin header before this
 * function runs, so as configured only a JSON notification reaches it.
 */
export const POST: APIRoute = async ({ request, url }) => {
  // On Wix hosting the worker has no populated process.env; secrets arrive
  // through the Astro env schema, with process.env as the local/test fallback.
  const env = {
    ...runtimeProcessEnv(),
    GROW_IPN_SECRET: secretFromEnv('GROW_IPN_SECRET', GROW_IPN_SECRET),
    NOAM_TEACHER_GRANT_SECRET: secretFromEnv('NOAM_TEACHER_GRANT_SECRET', NOAM_TEACHER_GRANT_SECRET),
    // The grant is written through the Supabase RPC, so the worker needs the
    // project URL and anon key too; process.env is empty there.
    SUPABASE_URL: secretFromEnv('SUPABASE_URL', SUPABASE_URL),
    SUPABASE_ANON_KEY: secretFromEnv('SUPABASE_ANON_KEY', SUPABASE_ANON_KEY),
  };
  const result = await handleGrowNotification({ request, url, env });
  return json(result.body, result.status);
};
