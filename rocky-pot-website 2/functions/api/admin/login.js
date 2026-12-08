// POST /api/admin/login — checks the admin password and sets a 30-day sign-in cookie.
import { json, makeSession, safeEqual, sessionCookie } from "../../_lib/rp.js";

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_PASSWORD) return json({ ok: false, error: "Admin password not set up yet" }, 503);
  let b = {};
  try { b = await request.json(); } catch (e) {}
  if (!safeEqual(String(b.password || ""), env.ADMIN_PASSWORD)) {
    await new Promise(r => setTimeout(r, 800));
    return json({ ok: false, error: "Wrong password" }, 401);
  }
  return json({ ok: true }, 200, { "set-cookie": sessionCookie(await makeSession(env), 30 * 86400) });
}
