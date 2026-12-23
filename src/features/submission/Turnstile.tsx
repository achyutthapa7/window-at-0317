import Script from "next/script";
import { publicEnv } from "@/shared/env";

/** Cloudflare Turnstile widget. Renders nothing when no site key is configured. */
export function Turnstile() {
  const siteKey = publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!siteKey) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="lazyOnload" />
      <div className="cf-turnstile" data-sitekey={siteKey} data-theme="dark" />
    </>
  );
}
