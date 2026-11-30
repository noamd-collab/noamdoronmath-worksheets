/**
 * Same-origin Noam AI endpoint for the headless site.
 * POST /api/noamSiteCompanion
 * Secrets QWEN_API_KEY and NOAM_RECAPTCHA_SECRET_KEY are optional at build time.
 * When either is missing the response is "not active" and Qwen is not called.
 */
import type { APIRoute } from 'astro';
import { monitoring } from '@wix/essentials';
import { NOAM_RECAPTCHA_SECRET_KEY, NOAM_RECAPTCHA_V2_SITE_KEY, NOAM_RECAPTCHA_V2_SECRET_KEY, QWEN_API_KEY, QWEN_BASE_URL, QWEN_MODEL } from 'astro:env/server';
import catalog from '../../data/catalog.v1.json';
import { ALL_GAMES, gamePath, middleSchoolGameGrade } from '../../lib/eliyahuGames';
import { loadCompanionWorkerData } from '../../lib/companionWorkerData';
import {
  NOAM_RECAPTCHA_SECRET_NAME,
  NOAM_RECAPTCHA_V2_SITE_KEY_NAME,
  NOAM_RECAPTCHA_V2_SECRET_NAME,
  QWEN_BASE_URL_NAME,
  QWEN_MODEL_NAME,
  QWEN_SECRET_NAME,
  handleNoamSiteCompanion,
  visitorIpFrom,
} from '../../../../../noam-ai/site-companion/endpoint.js';
import { publicRequestHost, recaptchaBypassFromEnv } from '../../../../../noam-ai/site-companion/bot-guard.js';
import { logTeacherSelection } from '../../../../../noam-ai/site-companion/teacher-pick.js';
import { secretFromEnv } from '../../lib/noamSecrets';
import { runtimeProcessEnv } from '../../lib/runtimeEnv';
import { createWixRateBackend } from '../../lib/noamRateStore';
import { createWixCaptchaUseStore } from '../../lib/noamCaptchaUses';
import { teacherAccessFailure, TEACHER_PRIVATE_HEADERS } from '../../lib/teacherAccess';
import { requirePaidTeacher } from '../../lib/teacherEntitlement';
import { isTeacherToolRequest } from '../../lib/teacherRequest';

export const prerender = false;

const gameGrades = new Map(ALL_GAMES.map(game => [gamePath(game), middleSchoolGameGrade(game)]));
const sharedRate = createWixRateBackend();
const captchaUses = createWixCaptchaUseStore();

function logCompanionDiagnostic(entry: unknown): void {
  try {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return;
    const diagnostic = entry as Record<string, unknown>;
    if (diagnostic.event !== 'noam-teacher-selection') {
      // Preserve existing provider diagnostics locally; only bounded teacher events reach Wix Logs.
      if (diagnostic.event === 'noam-ai-model') console.error(entry);
      return;
    }
    logTeacherSelection({ log: (safe: Record<string, string | number>) => {
      console.error(safe);
      monitoring.getMonitoringClient().captureMessage('noam-teacher-selection', {
        level: safe.code === 'MODEL_SELECTION_RECOVERED' ? 'info' : 'warning',
        tags: { event: safe.event, code: safe.code, reason: safe.reason },
        contexts: { selection: safe },
      });
    } }, diagnostic);
  } catch {
    // Observability must never change the response or trigger another model request.
  }
}

function keys() {
  return {
    qwenKey: secretFromEnv(QWEN_SECRET_NAME, QWEN_API_KEY),
    qwenBaseUrl: secretFromEnv(QWEN_BASE_URL_NAME, QWEN_BASE_URL),
    qwenModel: secretFromEnv(QWEN_MODEL_NAME, QWEN_MODEL),
    recaptchaSecret: secretFromEnv(NOAM_RECAPTCHA_SECRET_NAME, NOAM_RECAPTCHA_SECRET_KEY),
    recaptchaV2SiteKey: secretFromEnv(NOAM_RECAPTCHA_V2_SITE_KEY_NAME, NOAM_RECAPTCHA_V2_SITE_KEY),
    recaptchaV2Secret: secretFromEnv(NOAM_RECAPTCHA_V2_SECRET_NAME, NOAM_RECAPTCHA_V2_SECRET_KEY),
  };
}

function clientIpOf(context: { request: Request }): string {
  return visitorIpFrom(context.request.headers);
}

function send(result: { status: number; headers: Record<string, string>; body: unknown }): Response {
  const body = result.body === '' || result.body == null ? '' : JSON.stringify(result.body);
  return new Response(body, { status: result.status, headers: result.headers });
}

function requestHostOf(request: Request): string {
  return publicRequestHost(
    request.url,
    request.headers.get('x-forwarded-host') || '',
    request.headers.get('host') || '',
  );
}

async function respond(context: Parameters<APIRoute>[0]): Promise<Response> {
  const requestHost = requestHostOf(context.request);
  let payload: unknown;
  if (context.request.method === 'POST') {
    try { payload = await context.request.json(); } catch { payload = {}; }
  }
  const teacherRequest = isTeacherToolRequest(payload);
  if (teacherRequest) {
    // Question selection through the guide is the same paid teacher tool.
    const access = await requirePaidTeacher(context.request);
    if (!access.ok && access.status === 402) {
      // The guide panel prints error.message as the answer, so say it in words.
      return new Response(JSON.stringify({ ok: false, code: access.code, error: { code: access.code,
        message: 'כלי המורים פתוחים למורים עם גישה בתשלום. פרטים ורכישה בעמוד המורים.' } }), {
        status: 402, headers: { ...TEACHER_PRIVATE_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
      });
    }
    if (!access.ok) return teacherAccessFailure(access);
  }
  const result = await handleNoamSiteCompanion(context.request, {
    ...keys(),
    origin: context.request.headers.get('origin') || '',
    requestHost,
    clientIp: clientIpOf(context),
    catalog,
    gameGradeForPath: (path: string) => gameGrades.get(path),
    loadStaticData: loadCompanionWorkerData,
    payload,
    fetch: globalThis.fetch.bind(globalThis),
    recaptchaBypass: recaptchaBypassFromEnv(runtimeProcessEnv(), requestHost),
    rateBackend: sharedRate,
    captchaUses,
    log: logCompanionDiagnostic,
  });
  const response = send(result);
  if (teacherRequest) for (const [name, value] of Object.entries(TEACHER_PRIVATE_HEADERS)) response.headers.set(name, value);
  return response;
}

export const POST: APIRoute = (context) => respond(context);
export const OPTIONS: APIRoute = (context) => respond(context);
