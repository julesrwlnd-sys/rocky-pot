// Everything under /api/admin needs a signed-in session, except login and logout.
import { checkSession, json } from "../../_lib/rp.js";

export async function onRequest(ctx) {
  const path = new URL(ctx.request.url).pathname;
  if (path === "/api/admin/login" || path === "/api/admin/logout") return ctx.next();
  if (!ctx.env.ADMIN_PASSWORD) return json({ ok: false, error: "Admin password not set up yet" }, 503);
  if (!(await checkSession(ctx.request, ctx.env))) return json({ ok: false, error: "Please sign in" }, 401);
  return ctx.next();
}
