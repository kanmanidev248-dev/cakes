import { json, route } from "../../../../lib/server/api";
import { HttpError, isAdmin, readJson } from "../../../../lib/server/auth";
import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";

const MAX_BYTES = 2 * 1024 * 1024;
// The first bytes each allowed file type starts with
const SIGNATURES = {
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "image/webp": (b) => b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP",
};

// Upload a cake photo: { dataUrl: "data:image/webp;base64,..." }. The admin
// page shrinks photos in the browser first, so they are usually 100–300 KB.
export const POST = route(async (request) => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  const { dataUrl } = await readJson(request);
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(typeof dataUrl === "string" ? dataUrl : "");
  if (!m) throw new HttpError(400, "Please choose a JPG, PNG or WebP photo.");
  const data = Buffer.from(m[2], "base64");
  if (data.length > MAX_BYTES) throw new HttpError(413, "The photo is too large (2 MB at most).");
  if (!SIGNATURES[m[1]](data)) throw new HttpError(400, "This file is not a valid photo.");
  const id = await store.saveImage({ mime: m[1], data });
  return json({ url: `/api/images/${id}` });
});
