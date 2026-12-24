import { json, route } from "../../../../lib/server/api";
import {
  HttpError,
  cleanEmail,
  hashPassword,
  publicUser,
  rateLimited,
  readJson,
  startSession,
  verifyPassword,
} from "../../../../lib/server/auth";
import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";

export const POST = route(async (request) => {
  if (rateLimited(request, "login", 10, 15 * 60)) {
    throw new HttpError(429, "Too many login attempts. Please wait 15 minutes or reset your password.");
  }
  const body = await readJson(request);
  const email = cleanEmail(body.email);
  const user = email ? await store.findUserByEmail(email) : null;
  const password = typeof body.password === "string" ? body.password : "";
  // Same work whether or not the account exists, so response time does not reveal it
  const ok = user ? await verifyPassword(password, user.passwordHash) : (await hashPassword(password), false);
  if (!ok) return json({ error: "Incorrect email address or password." }, 401);
  await startSession(user, body.remember === true);
  return json({ user: publicUser(user) });
});
