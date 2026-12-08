// PATCH /api/admin/orders/RP-0612-AB12 {status} — mark paid / delivered / back to awaiting.
// DELETE /api/admin/orders/RP-0612-AB12 — remove an order.
import { ensureSchema, json } from "../../../_lib/rp.js";

const NEXT = { awaiting: 1, paid: 1, delivered: 1 };

export async function onRequestPatch({ request, env, params }) {
  if (!env.DB) return json({ ok: false, error: "Orders database not connected" }, 503);
  let b = {};
  try { b = await request.json(); } catch (e) {}
  const status = b.status;
  if (!NEXT[status]) return json({ ok: false, error: "Unknown status" }, 400);
  await ensureSchema(env.DB);
  const now = new Date().toISOString();
  const sql = status === "awaiting"
    ? `UPDATE orders SET status='awaiting', paid_at=NULL, delivered_at=NULL, updated_at=?2 WHERE no=?1`
    : status === "paid"
      ? `UPDATE orders SET status='paid', paid_at=COALESCE(paid_at, ?2), delivered_at=NULL, updated_at=?2 WHERE no=?1`
      : `UPDATE orders SET status='delivered', paid_at=COALESCE(paid_at, ?2), delivered_at=?2, updated_at=?2 WHERE no=?1`;
  const r = await env.DB.prepare(sql).bind(String(params.no).toUpperCase(), now).run();
  if (!r.meta || !r.meta.changes) return json({ ok: false, error: "Order not found" }, 404);
  return json({ ok: true });
}

export async function onRequestDelete({ env, params }) {
  if (!env.DB) return json({ ok: false, error: "Orders database not connected" }, 503);
  await ensureSchema(env.DB);
  await env.DB.prepare(`DELETE FROM orders WHERE no=?1`).bind(String(params.no).toUpperCase()).run();
  return json({ ok: true });
}
