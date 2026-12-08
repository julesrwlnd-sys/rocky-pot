// GET /api/admin/market — your saved recipe templates (or null if you haven't saved any yet).
// PUT /api/admin/market {data} — save them. Signed in only.
import { json } from "../../_lib/rp.js";

async function table(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)`).run();
}

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ ok: false, error: "Orders database not connected" }, 503);
  await table(env.DB);
  const r = await env.DB.prepare(`SELECT value, updated_at FROM settings WHERE key='market'`).first();
  let data = null;
  try { data = r ? JSON.parse(r.value) : null; } catch (e) {}
  return json({ ok: true, data, updated_at: r ? r.updated_at : null });
}

export async function onRequestPut({ request, env }) {
  if (!env.DB) return json({ ok: false, error: "Orders database not connected" }, 503);
  const raw = await request.text();
  if (raw.length > 200000) return json({ ok: false, error: "Too large" }, 413);
  let b;
  try { b = JSON.parse(raw); } catch (e) { return json({ ok: false, error: "Bad request" }, 400); }
  if (!b || typeof b.data !== "object" || !b.data) return json({ ok: false, error: "Bad request" }, 400);
  await table(env.DB);
  const now = new Date().toISOString();
  await env.DB.prepare(`INSERT INTO settings (key, value, updated_at) VALUES ('market', ?1, ?2)
    ON CONFLICT(key) DO UPDATE SET value=?1, updated_at=?2`).bind(JSON.stringify(b.data), now).run();
  return json({ ok: true, updated_at: now });
}
