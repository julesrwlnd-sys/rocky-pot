// GET /api/admin/orders — newest orders first (signed in only).
import { ensureSchema, json, rowOut } from "../../_lib/rp.js";

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ ok: false, error: "Orders database not connected" }, 503);
  await ensureSchema(env.DB);
  const { results } = await env.DB.prepare(`SELECT * FROM orders ORDER BY created_at DESC LIMIT 500`).all();
  return json({ ok: true, now: new Date().toISOString(), orders: (results || []).map(rowOut) });
}
