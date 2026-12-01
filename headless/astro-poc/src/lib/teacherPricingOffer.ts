import { PLANS } from './checkout';
import { resolveNativeSvgPublicOrigin } from './nativeSvgResponse';

// The launch runs from midnight December 1 to midnight January 1 in Israel (UTC+02).
const startsAt = Date.parse('2026-12-01T00:00:00+02:00');
const endsAt = Date.parse('2027-01-01T00:00:00+02:00');
const production = ['www.noamdoronmath.co.il', 'noamdoronmath.co.il'];

export function isTeacherPricingPreviewHost(hostname: string): boolean {
  return ['localhost', '127.0.0.1', '[::1]'].includes(hostname) ||
    /^[a-z0-9]{6}-noam-math-astro-poc-amiramnoam-130a\.wix-site-host\.com$/.test(hostname);
}

function publicCheckoutHost(input: Request | URL): string {
  const direct = input instanceof URL ? input : new URL(input.url);
  if (isTeacherPricingPreviewHost(direct.hostname)) return direct.hostname;
  const forwarded = input instanceof URL ? undefined : input.headers.get('x-wix-forwarded-url');
  const origin = resolveNativeSvgPublicOrigin(direct.href, forwarded);
  return origin ? new URL(origin).hostname : '';
}

/** The preview demonstrates the proposal. Only production can issue a hosted-payment link. */
export function canStartTeacherPayment(request: Request): boolean {
  return production.includes(publicCheckoutHost(request));
}

export function teacherPricingOffer(input: Request | URL, now = Date.now()) {
  const preview = isTeacherPricingPreviewHost(publicCheckoutHost(input));
  const launchPreview = preview && now >= startsAt && now < endsAt;
  return {
    preview, launchPreview,
    monthly: { price: launchPreview ? 30 : PLANS.monthly.price, regularPrice: PLANS.monthly.price, renewalPrice: PLANS.monthly.price },
    yearly: { price: launchPreview ? 300 : PLANS.yearly.price, regularPrice: PLANS.yearly.price },
  };
}
