/**
 * サイトの公開URL。Vercelでは NEXT_PUBLIC_SITE_URL を設定する（未設定時は Vercel の本番URL→localhost の順）。
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

/** 株式会社NODIA のプライバシーポリシー */
export const PRIVACY_POLICY_URL = "https://nodia.co.jp/privacy.html";
