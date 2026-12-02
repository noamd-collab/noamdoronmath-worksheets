// This retired hosted link was verified to charge ₪250 for the lesson.
const retiredPaymentPage = 'MTA5MzAw~bffc76f350cb0213e9c97b53a04e493b-NDM3NzM1OQ';

/** The merchant sets the new fixed-price link only after checking the amount at Grow. */
export function privateLessonPaymentUrl(configured: string | undefined): string | null {
  const url = configured?.trim();
  const page = url?.match(/^https:\/\/pay\.grow\.link\/([A-Za-z0-9_~-]+)$/)?.[1];
  return url && page && page !== retiredPaymentPage ? url : null;
}
