import { json, route } from "../../../lib/server/api";
import {
  HttpError,
  getSessionUser,
  hashPassword,
  publicUser,
  readJson,
  startSession,
  validatePassword,
  verifyPassword,
} from "../../../lib/server/auth";
import { store } from "../../../lib/server/store";

export const runtime = "nodejs";

// My account > Account details: name, phone and (optionally) a new password
export const POST = route(async (request) => {
  const user = await getSessionUser();
  if (!user) throw new HttpError(401, "Please log in again.");
  const body = await readJson(request);

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  const phone = typeof body.phone === "string" ? body.phone.trim().slice(0, 20) : "";
  if (!name) return json({ error: "Please enter your name.", fields: { name: "Required." } }, 400);
  const patch = { name, phone };

  if (body.newPassword) {
    if (!(await verifyPassword(String(body.currentPassword || ""), user.passwordHash))) {
      return json({ error: "Your current password is incorrect.", fields: { currentPassword: "Incorrect." } }, 400);
    }
    const pwErr = validatePassword(body.newPassword);
    if (pwErr) return json({ error: pwErr, fields: { newPassword: pwErr } }, 400);
    patch.passwordHash = await hashPassword(body.newPassword);
    patch.sessionVersion = user.sessionVersion + 1; // signs out other devices
  }

  const updated = await store.updateUser(user.id, patch);
  if (patch.sessionVersion) await startSession(updated, true);
  return json({ user: publicUser(updated) });
});
