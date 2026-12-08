/**
 * Noam, 9 Dec 2026: the teacher tools and Eliyahu's games are free.
 * Set this to false to restore the subscription paywall. Nothing is deleted:
 * the checkout, Grow webhook and entitlement tables stay in place.
 *
 * Private lessons keep their own paid checkout. The worksheet generator stays
 * limited to Noam's account (worksheetGeneratorAllowed) and does not follow
 * this switch. An existing Grow standing order keeps charging until it is
 * cancelled; this flag does not cancel one.
 */
export const SITE_TOOLS_FREE = true;
