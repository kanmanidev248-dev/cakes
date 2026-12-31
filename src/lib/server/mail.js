// Sends plain-text emails:
//  - through your own mail server (SMTP) when SMTP_HOST is set, e.g. Gmail,
//    Zoho, Hostinger or your web host's mailbox;
//  - else through Resend (https://resend.com) when RESEND_API_KEY is set;
//  - else (development) the email is printed to the server log instead, so
//    nothing breaks while testing.

import nodemailer from "nodemailer";
import { BRAND } from "../data";

const FROM = () => process.env.MAIL_FROM || `${BRAND.name} <${BRAND.email}>`;
export const shopNotifyEmail = () => process.env.ORDER_NOTIFY_EMAIL || BRAND.email;

// Whether any way of sending email is set up (for "the customer was not emailed" notes)
export const mailConfigured = () => Boolean(process.env.SMTP_HOST || process.env.RESEND_API_KEY);

// One SMTP connection setup per server instance. Port 465 uses SSL from the
// start; 587 (the default) upgrades to TLS. Time limits keep a slow mail
// server from holding up the checkout.
let smtp = null;
function smtpTransport() {
  if (smtp) return smtp;
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;
  smtp = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    requireTLS: !secure && process.env.SMTP_REQUIRE_TLS !== "false",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || "" } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  return smtp;
}

export async function sendMail({ to, subject, text, replyTo }) {
  if (process.env.SMTP_HOST) {
    try {
      await smtpTransport().sendMail({ from: FROM(), to, subject, text, ...(replyTo ? { replyTo } : {}) });
      return true;
    } catch (err) {
      console.error("[mail] SMTP send failed", err?.code || "", err?.response || err?.message || err);
      return false;
    }
  }
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV === "production") {
      console.warn(`[mail] email not set up (SMTP_HOST or RESEND_API_KEY); email to ${to} not sent: ${subject}`);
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
