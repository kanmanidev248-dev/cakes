import { json, route } from "../../../../lib/server/api";
import {
  HttpError,
  cleanEmail,
  hashPassword,
  publicUser,
  rateLimited,
  readJson,
  resetTokenMatches,
  startSession,
  validatePassword,
} from "../../../../lib/server/auth";
import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";

export const POST = route(async (request) => {
  if (rateLimited(request, "reset", 10, 15 * 60)) throw new HttpError(429, "Too many attempts. Please try again later.");
  const body = await readJson(request);
  const user = await store.findUserByEmail(cleanEmail(body.email));
  const valid =
    user &&
    user.resetExpires &&
    new Date(user.resetExpires).getTime() > Date.now() &&
    resetTokenMatches(body.token, user.resetHash);
  if (!valid) return json({ error: "This reset link is invalid or has expired. Please request a new one." }, 400);

  const pwErr = validatePassword(body.password);
  if (pwErr) return json({ error: pwErr, fields: { password: pwErr } }, 400);

  // New password, single-use link, and every other signed-in device is signed out
  const updated = await store.updateUser(user.id, {
    passwordHash: await hashPassword(body.password),
    resetHash: null,
    resetExpires: null,
    sessionVersion: user.sessionVersion + 1,
  });
  await startSession(updated, false);
  return json({ user: publicUser(updated) });
});
