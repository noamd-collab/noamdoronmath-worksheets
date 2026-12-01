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
  }
}
