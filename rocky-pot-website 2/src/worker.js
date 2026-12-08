// Rocky Pot — Cloudflare Worker: serves the website files and the order API.
// Bindings (see wrangler.jsonc): ASSETS (the website files), DB (D1 orders database).
// Secret (set in the dashboard): ADMIN_PASSWORD.
import * as orders from "../functions/api/orders.js";
import * as login from "../functions/api/admin/login.js";
import * as logout from "../functions/api/admin/logout.js";
import * as list from "../functions/api/admin/orders.js";
import * as one from "../functions/api/admin/orders/[no].js";
import * as market from "../functions/api/admin/market.js";
import { checkSession, json } from "../functions/_lib/rp.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), p = url.pathname, m = request.method;
    try {
      if (p === "/api/orders") return m === "POST" ? orders.onRequestPost({ request, env, waitUntil: p => ctx.waitUntil(p) }) : orders.onRequest();
      if (p.startsWith("/api/admin/")) {
        if (p === "/api/admin/login" && m === "POST") return login.onRequestPost({ request, env });
        if (p === "/api/admin/logout" && m === "POST") return logout.onRequestPost({ request, env });
        if (!env.ADMIN_PASSWORD) return json({ ok: false, error: "Admin password not set up yet" }, 503);
        if (!(await checkSession(request, env))) return json({ ok: false, error: "Please sign in" }, 401);
        if (p === "/api/admin/orders" && m === "GET") return list.onRequestGet({ request, env });
        if (p === "/api/admin/market" && m === "GET") return market.onRequestGet({ request, env });
        if (p === "/api/admin/market" && m === "PUT") return market.onRequestPut({ request, env });
        const hit = p.match(/^\/api\/admin\/orders\/([^/]+)$/);
        if (hit) {
          const params = { no: decodeURIComponent(hit[1]) };
          if (m === "PATCH") return one.onRequestPatch({ request, env, params });
          if (m === "DELETE") return one.onRequestDelete({ request, env, params });
        }
        return json({ ok: false, error: "Not found" }, 404);
      }
      if (p.startsWith("/api/")) return json({ ok: false, error: "Not found" }, 404);
    } catch (e) {
      return json({ ok: false, error: "Server error" }, 500);
    }
    return env.ASSETS.fetch(request);
  }
};
