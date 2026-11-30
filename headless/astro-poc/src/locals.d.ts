declare namespace App {
  interface Locals {
    /**
     * The two Grow hosted-payment links, resolved in middleware from
     * astro:env/server. Empty strings until the links are saved.
     */
    growPaymentUrls?: {
      monthly: string;
      yearly: string;
    };
    /**
     * True when both plan links and the four settings that turn a payment into
     * access are configured (purchaseCanBeHonoured in lib/paymentAccess.ts).
     * Only this answer is shared; the secrets themselves stay in middleware.
     */
    growPurchaseReady?: boolean;
  }
}
