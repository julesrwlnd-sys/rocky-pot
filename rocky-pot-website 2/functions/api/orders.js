// POST /api/orders — called by the order page when a customer taps "Send receipt on WhatsApp".
import { ensureSchema, json, clip, num } from "../_lib/rp.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ ok: false, error: "Orders database not connected" }, 503);
  const len = +(request.headers.get("content-length") || 0);
  if (len > 20000) return json({ ok: false, error: "Too large" }, 413);
  let b;
  try { b = await request.json(); } catch (e) { return json({ ok: false, error: "Bad request" }, 400); }
  if (!b || typeof b !== "object") return json({ ok: false, error: "Bad request" }, 400);
  if (b.website) return json({ ok: true }); // honeypot: bots fill hidden fields

  const no = clip(b.no, 20).toUpperCase();
  if (!/^RP-\d{4}-[A-Z0-9]{4}$/.test(no)) return json({ ok: false, error: "Bad order number" }, 400);
  const c = b.customer || {};
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 20).map(i => ({
    name: clip(i && i.name, 60), count: num(i && i.count) || 0, litres: num(i && i.litres),
    prefs: (Array.isArray(i && i.prefs) ? i.prefs : []).slice(0, 20).map(p => clip(p, 120)).filter(Boolean)
  })).filter(i => i.name);
  if (!items.length) return json({ ok: false, error: "No dishes" }, 400);

  const now = new Date().toISOString();
  const row = {
    no, now, name: clip(c.name, 80), phone: clip(c.phone, 30), email: clip(c.email, 120),
    mode: clip(b.mode, 60), addr: clip(b.addr, 300), needed: clip(b.needed, 60), notes: clip(b.notes, 600),
    pot: clip(b.pot, 120), budget: num(b.budget), total: num(b.total),
    items: JSON.stringify(items), receipt: clip(b.receipt, 6000)
  };
  await ensureSchema(env.DB);
  // A customer who goes back and re-sends the same order updates it, until you've marked it paid.
  await env.DB.prepare(`INSERT INTO orders (no, created_at, updated_at, status, name, phone, email, mode, addr, needed, notes, pot, budget, total, items, receipt)
    VALUES (?1, ?2, ?2, 'awaiting', ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
    ON CONFLICT(no) DO UPDATE SET updated_at=?2, name=?3, phone=?4, email=?5, mode=?6, addr=?7, needed=?8, notes=?9, pot=?10, budget=?11, total=?12, items=?13, receipt=?14
    WHERE orders.status='awaiting'`)
    .bind(row.no, row.now, row.name, row.phone, row.email, row.mode, row.addr, row.needed, row.notes, row.pot, row.budget, row.total, row.items, row.receipt)
    .run();
  return json({ ok: true, no });
}

export const onRequest = () => json({ ok: false, error: "Method not allowed" }, 405, { allow: "POST" });
