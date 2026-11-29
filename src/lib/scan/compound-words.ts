/**
 * كلمات تُضاف إلى اسم علامة تجارية لصنع نطاق انتحال، مثل:
 * facebook-login.xyz أو paypal-secure.com.
 *
 * مشتركة بين تحليل العلامة المعلنة داخل الصفحة (html.ts) وتحليل اسم
 * النطاق وحده (brand-watch.ts).
 */
export const COMPOUND_WORDS = new Set([
  "login",
  "signin",
  "secure",
  "security",
  "verify",
  "verification",
  "account",
  "accounts",
  "update",
  "auth",
  "support",
  "wallet",
  "billing",
  "invoice",
  "confirm",
  "unlock",
  "reset",
  "recovery",
  "help",
  "customer",
  "access",
  "sso",
  "id",
  "identity",
  "official",
  "portal",
  "service",
  "services",
  "signup",
  "register",
  "payment",
  "password",
]);
