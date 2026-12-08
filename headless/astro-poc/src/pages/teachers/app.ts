/** Existing teacher wizard. Assets retain their /teachers/ URLs. */
import type { APIRoute } from 'astro';
import page from '../../teacher-pages/wizard.html?raw';
import { TEACHER_PRIVATE_HEADERS, sanitizeTeacherReturnTo } from '../../lib/teacherAccess';
import { requirePaidTeacher, paidTeacherPageRedirect } from '../../lib/teacherEntitlement';
import { SITE_TOOLS_FREE } from '../../lib/siteAccess';
import { describeSubscription, TEACHER_SUBSCRIPTION_PATH } from '../../lib/teacherSubscription';

export const prerender = false;

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
/** The bar above the wizard. A paying teacher also gets the subscription line, linked to its page. */
const teacherChrome = (subscriptionLine: string | null) => '<link rel="stylesheet" href="/teachers/auth.css"><div class="teacher-private-access" data-teacher-auth="workspace"><a href="/teachers/start">אזור המורים · כלי עבודה</a>' +
  (subscriptionLine ? `<a href="${TEACHER_SUBSCRIPTION_PATH}" data-subscription-link>${escapeHtml(subscriptionLine)}</a>` : '') +
  '<button type="button" data-teacher-logout>התנתקות</button><p id="teacher-auth-status" role="status" aria-live="polite"></p></div>';
const authScripts = '<script src="/noam-learning-config.js" defer></script><script src="/vendor/supabase-2.116.0.js" defer></script><script src="/teachers/auth.js?v=20261204-site-account-2" defer></script>';
export const GET: APIRoute = async ({ request, url }) => {
  // Paid tool: a Google account alone opens the purchase page, not the wizard.
  const access = await requirePaidTeacher(request, { bind: true });
  if (!access.ok) return paidTeacherPageRedirect(access,
    `/teachers/login?returnTo=${encodeURIComponent(sanitizeTeacherReturnTo(url.pathname + url.search))}`);
  const chrome = teacherChrome(SITE_TOOLS_FREE ? null : describeSubscription(access, Date.now())?.shortLine ?? null);
  const privatePage = page.replace(/(<body\b[^>]*>)/i, (body) => body + chrome)
    .replace('</body>', `${authScripts}</body>`);
  return new Response(privatePage, { headers: {
    ...TEACHER_PRIVATE_HEADERS, 'content-type': 'text/html; charset=utf-8',
  } });
};
