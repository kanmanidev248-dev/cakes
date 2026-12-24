import { BRAND } from "../../../../lib/data";
import { json, route } from "../../../../lib/server/api";
import { HttpError, cleanEmail, newResetToken, rateLimited, readJson } from "../../../../lib/server/auth";
import { sendMail, siteUrl } from "../../../../lib/server/mail";
import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";

// "Lost your password?": emails a one-hour reset link. The answer is the same
// whether or not the email has an account, so it cannot be used to find customers.
export const POST = route(async (request) => {
  if (rateLimited(request, "forgot", 5, 15 * 60)) throw new HttpError(429, "Too many requests. Please try again later.");
  const body = await readJson(request);
  const email = cleanEmail(body.email);
  const user = email ? await store.findUserByEmail(email) : null;

  if (user) {
    const { token, hash } = newResetToken();
    await store.updateUser(user.id, { resetHash: hash, resetExpires: new Date(Date.now() + 60 * 60 * 1000).toISOString() });
    const link = `${siteUrl(request)}/my-account/reset-password?email=${encodeURIComponent(email)}&token=${token}`;
    await sendMail({
      to: email,
      subject: `Reset your ${BRAND.name} password`,
      text: `Hello ${user.name || ""},\n\nSomeone asked to reset the password for your ${BRAND.name} account.\n\nTo choose a new password, open this link (it works for 1 hour):\n${link}\n\nIf this wasn't you, you can ignore this email; your password stays the same.\n\n${BRAND.name}`,
    });
  }
  return json({ ok: true });
});
