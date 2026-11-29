declare namespace App {
  interface Locals {
    /**
     * The two Grow hosted-payment links, resolved in middleware from
     * astro:env/server. Empty strings while the merchant account is pending.
     */
    growPaymentUrls?: {
      monthly: string;
      yearly: string;
    };
  }
}
