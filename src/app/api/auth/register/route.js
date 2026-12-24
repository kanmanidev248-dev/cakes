import { json, route } from "../../../../lib/server/api";
import {
  HttpError,
  cleanEmail,
  hashPassword,
  isEmail,
  publicUser,
  rateLimited,
  readJson,
  startSession,
  validatePassword,
} from "../../../../lib/server/auth";
import { isDuplicateError, store } from "../../../../lib/server/store";

export const runtime = "nodejs";

export const POST = route(async (request) => {
  if (rateLimited(request, "register", 10, 60 * 60)) throw new HttpError(429, "Too many attempts. Please try again later.");
  const body = await readJson(request);
  const email = cleanEmail(body.email);
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  const phone = typeof body.phone === "string" ? body.phone.trim().slice(0, 20) : "";

  if (!isEmail(email)) return json({ error: "Enter a valid email address.", fields: { email: "Invalid email." } }, 400);
  if (!name) return json({ error: "Please enter your name.", fields: { name: "Required." } }, 400);
  const pwErr = validatePassword(body.password);
  if (pwErr) return json({ error: pwErr, fields: { password: pwErr } }, 400);

  if (await store.findUserByEmail(email)) {
    return json({ error: "An account is already registered with this email. Please log in." }, 409);
  }
  let user;
  try {
    user = await store.createUser({ email, name, phone, passwordHash: await hashPassword(body.password) });
  } catch (err) {
    if (isDuplicateError(err)) return json({ error: "An account is already registered with this email. Please log in." }, 409);
    throw err;
  }
  await startSession(user, true);
  return json({ user: publicUser(user) });
});
