// Customer accounts and admin access: password hashing, signed session
// cookies, simple rate limiting and request checks for the API routes.

import crypto from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { store } from "./store";

const scrypt = promisify(crypto.scrypt);

export const SESSION_COOKIE = "cfc_session";
export const ADMIN_COOKIE = "cfc_admin";
const DAY = 24 * 60 * 60;

/* ------------------------------ secrets ------------------------------ */

let warned = false;
function sessionSecret() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set (at least 32 characters) in production.");
  }
  if (!warned) {
    console.warn("[auth] SESSION_SECRET not set; using a development-only secret.");
    warned = true;
  }
  return "development-only-secret-do-not-use-in-production";
}

/* ----------------------------- passwords ----------------------------- */

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password, stored) {
  const [scheme, saltB64, hashB64] = String(stored || "").split("$");
  if (scheme !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64");
  const actual = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

export function validatePassword(password) {
  if (typeof password !== "string" || password.length < 8) return "Password must be at least 8 characters.";
  if (password.length > 200) return "Password is too long.";
  return null;
}

/* --------------------------- signed tokens --------------------------- */

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = crypto.createHmac("sha256", sessionSecret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}

function unsign(token) {
  if (typeof token !== "string") return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = crypto.createHmac("sha256", sessionSecret()).update(body).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function cookieOptions(maxAge) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(maxAge ? { maxAge } : {}),
  };
}

/* --------------------------- customer login --------------------------- */

export function publicUser(u) {
  return u ? { id: u.id, email: u.email, name: u.name, phone: u.phone } : null;
}

// "Remember me": stay signed in for 30 days. Otherwise the cookie ends when
// the browser closes (and the token itself expires after 2 days).
export async function startSession(user, remember) {
  const life = remember ? 30 * DAY : 2 * DAY;
  const token = sign({ uid: user.id, sv: user.sessionVersion, exp: Math.floor(Date.now() / 1000) + life });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, cookieOptions(remember ? life : undefined));
}

export async function endSession() {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
}

export async function getSessionUser() {
  const jar = await cookies();
  const payload = unsign(jar.get(SESSION_COOKIE)?.value);
  if (!payload) return null;
  const user = await store.findUserById(payload.uid);
  // A password change bumps sessionVersion, which signs out every other device
  if (!user || user.sessionVersion !== payload.sv) return null;
  return user;
}

/* ------------------------------ password reset ------------------------------ */

export function newResetToken() {
  const token = crypto.randomBytes(32).toString("base64url");
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  return { token, hash };
}

export function resetTokenMatches(token, storedHash) {
  if (typeof token !== "string" || !storedHash) return false;
  const a = Buffer.from(crypto.createHash("sha256").update(token).digest("hex"));
  const b = Buffer.from(storedHash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* --------------------------------- admin --------------------------------- */

export function adminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 10);
}

// The admin username: ADMIN_USERNAME, or "admin" when it is not set.
// Not case-sensitive, so "Admin" on a phone keyboard still works.
export function adminUsername() {
  return (process.env.ADMIN_USERNAME || "").trim().toLowerCase() || "admin";
}

const sameText = (x, y) =>
  crypto.timingSafeEqual(
    crypto.createHash("sha256").update(x).digest(),
    crypto.createHash("sha256").update(y).digest()
  );

// Both are always compared (in constant time), so the answer does not show
// whether it was the username or the password that was wrong.
export function adminLoginMatches(username, password) {
  if (!adminConfigured() || typeof username !== "string" || typeof password !== "string") return false;
  const userOk = sameText(username.trim().toLowerCase(), adminUsername());
  const passOk = sameText(password, process.env.ADMIN_PASSWORD);
  return userOk && passOk;
}

export async function startAdminSession() {
  const life = 12 * 60 * 60;
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, sign({ admin: true, exp: Math.floor(Date.now() / 1000) + life }), cookieOptions(life));
}

export async function endAdminSession() {
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
}

export async function isAdmin() {
  if (!adminConfigured()) return false;
  const jar = await cookies();
  return Boolean(unsign(jar.get(ADMIN_COOKIE)?.value)?.admin);
}

/* ------------------------------ rate limiting ------------------------------ */

// Small in-memory limiter (per server instance): slows down password guessing.
const hits = new Map();
export function rateLimited(request, bucket, max, windowSeconds) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + windowSeconds * 1000 });
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    return false;
  }
  entry.count += 1;
  return entry.count > max;
}

/* ------------------------------ request helpers ------------------------------ */

// JSON body from a same-site request. Requests from other websites are refused.
export async function readJson(request) {
  const origin = request.headers.get("origin");
  if (origin) {
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      // fall through: refused below
    }
    if (!host || originHost !== host) {
      throw new HttpError(403, "This request is not allowed.");
    }
  }
  if (!(request.headers.get("content-type") || "").includes("application/json")) {
    throw new HttpError(415, "Expected JSON.");
  }
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "Invalid request.");
  }
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const cleanEmail = (v) => (typeof v === "string" ? v.trim().toLowerCase() : "");
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 200;
