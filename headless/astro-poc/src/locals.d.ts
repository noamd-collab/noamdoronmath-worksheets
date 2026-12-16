declare namespace App {
  interface Locals {
    /**
     * The server-only links for the regular and promotional Grow products, resolved from
     * astro:env/server. Empty strings until the links are saved.
     */
    growPaymentUrls?: {
      monthly: string;
      yearly: string;
      yearly390?: string;
      decemberMonthly?: string;
      decemberYearly?: string;
    };
    /**
     * True when payment fulfillment and an active product or existing merchant
     * storefront are configured. Each redirect additionally requires its exact-price link.
     * Only this answer is shared; the secrets themselves stay in middleware.
     */
    growPurchaseReady?: boolean;
    /** Explicit release of new Grow purchases. Independent of subscription fulfillment. */
    growNewPurchasesOpen?: boolean;
    /**
     * Opens one sealed teacher file (lib/teacherSealedFiles.ts). Made in
     * middleware from the Wix secret NOAM_TEACHER_FILES_PRIVATE_KEY; null while
     * that secret is not saved. Routes never see the key itself.
     */
    openTeacherFile?: import('./lib/teacherSealedFiles').TeacherFileOpener | null;
    /**
     * Mails the owner that a teacher cancelled the monthly plan
     * (lib/teacherCancelNotice.ts). Made in middleware from the Wix secret
     * CONTACT_BOT_INKBOX_KEY; null while that secret is not saved. Routes never
     * see the key itself.
     */
    sendTeacherCancelNotice?: import('./lib/teacherCancelNotice').TeacherCancelNoticeSender | null;
    /** Set when the request opened a retired junior-high sheet. The 404 page reads it. */
    retiredSheetGone?: boolean;
  }
}
