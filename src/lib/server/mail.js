// Sends plain-text emails through Resend (https://resend.com) when
// RESEND_API_KEY is set. Without it (development) the email is printed to the
// server log instead, so nothing breaks while testing.

import { BRAND } from "../data";

const FROM = () => process.env.MAIL_FROM || `${BRAND.name} <${BRAND.email}>`;
export const shopNotifyEmail = () => process.env.ORDER_NOTIFY_EMAIL || BRAND.email;

export async function sendMail({ to, subject, text, replyTo }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV === "production") {
      console.warn(`[mail] RESEND_API_KEY not set; email to ${to} not sent: ${subject}`);
    } else {
      console.log(`\n[mail] To: ${to}\nSubject: ${subject}\n\n${text}\n`);
    }
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM(), to: [to], subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
    if (!res.ok) {
      console.error("[mail] send failed", res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("[mail] send failed", err);
    return false;
  }
}

// The shop's public address without a request (robots.txt, sitemap.xml):
// SITE_URL, else Vercel's production domain, else callforcake.com
export function publicSiteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "https://callforcake.com";
}

// Address used in links inside emails. In production it never comes from the
// request's Host header (which a stranger could fake to point a password-reset
// link at another website): it is SITE_URL, or Vercel's production domain.
export function siteUrl(request) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SITE_URL must be set in production (e.g. https://callforcake.com).");
  }
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || (host?.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
