// POST /api/orders — called by the order page when a customer taps "Send receipt on WhatsApp".
import { ensureSchema, json, clip, num } from "../_lib/rp.js";

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.DB) return json({ ok: false, error: "Orders database not connected" }, 503);
  const len = +(request.headers.get("content-length") || 0);
  if (len > 60000) return json({ ok: false, error: "Too large" }, 413);
  let b;
  try { b = await request.json(); } catch (e) { return json({ ok: false, error: "Bad request" }, 400); }
  if (!b || typeof b !== "object") return json({ ok: false, error: "Bad request" }, 400);
  if (b.website) return json({ ok: true }); // honeypot: bots fill hidden fields

  const no = clip(b.no, 20).toUpperCase();
  if (!/^RP-\d{4}-[A-Z0-9]{4}$/.test(no)) return json({ ok: false, error: "Bad order number" }, 400);
  const c = b.customer || {};
  const cleanSel = o => {
    const out = {};
    if (!o || typeof o !== "object") return out;
    for (const [k, v] of Object.entries(o).slice(0, 40)) {
      if (!/^[a-z0-9_]{1,40}$/.test(k)) continue;
      if (Array.isArray(v)) out[k] = v.slice(0, 12).map(x => clip(x, 80)).filter(Boolean);
      else if (typeof v === "string") out[k] = clip(v, 200);
      else if (typeof v === "number" && isFinite(v)) out[k] = v;
    }
    return out;
  };
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 20).map(i => ({
    id: /^[a-z]{2,20}$/.test(i && i.id) ? i.id : "", sel: cleanSel(i && i.sel),
    name: clip(i && i.name, 60), count: num(i && i.count) || 0, litres: num(i && i.litres),
    prefs: (Array.isArray(i && i.prefs) ? i.prefs : []).slice(0, 30).map(p => clip(p, 240)).filter(Boolean)
  })).filter(i => i.name);
  if (!items.length) return json({ ok: false, error: "No dishes" }, 400);

  const stage = b.stage === "review" ? "review" : "sent";
  const now = new Date().toISOString();
  const row = {
    no, now, name: clip(c.name, 80), phone: clip(c.phone, 30), email: clip(c.email, 120),
    mode: clip(b.mode, 60), addr: clip(b.addr, 300), needed: clip(b.needed, 60), notes: clip(b.notes, 600),
    pot: clip(b.pot, 120), budget: num(b.budget), total: num(b.total),
    items: JSON.stringify(items), receipt: clip(b.receipt, 6000)
  };
  await ensureSchema(env.DB);
  const before = await env.DB.prepare(`SELECT status FROM orders WHERE no=?1`).bind(no).first();
  // "review" = the customer has reached the Review screen but not tapped Send yet.
  // Tapping Send turns it into "awaiting" (payment). A re-sent order updates itself until you mark it paid.
  await env.DB.prepare(`INSERT INTO orders (no, created_at, updated_at, status, name, phone, email, mode, addr, needed, notes, pot, budget, total, items, receipt)
    VALUES (?1, ?2, ?2, CASE WHEN ?15='sent' THEN 'awaiting' ELSE 'review' END, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
    ON CONFLICT(no) DO UPDATE SET updated_at=?2, name=?3, phone=?4, email=?5, mode=?6, addr=?7, needed=?8, notes=?9, pot=?10, budget=?11, total=?12, items=?13, receipt=?14,
      status = CASE WHEN ?15='sent' THEN 'awaiting' ELSE orders.status END,
      created_at = CASE WHEN ?15='sent' AND orders.status='review' THEN ?2 ELSE orders.created_at END
    WHERE orders.status IN ('review','awaiting')`)
    .bind(row.no, row.now, row.name, row.phone, row.email, row.mode, row.addr, row.needed, row.notes, row.pot, row.budget, row.total, row.items, row.receipt, stage)
    .run();
  if (stage === "sent" && (!before || before.status === "review" || before.status === "awaiting")) {
    const mail = sendOrderEmail(env, request, { ...row, items }, !before || before.status === "review").catch(() => {});
    if (waitUntil) waitUntil(mail); else await mail;
  }
  return json({ ok: true, no });
}

export const onRequest = () => json({ ok: false, error: "Method not allowed" }, 405, { allow: "POST" });

// Email you about a new (or changed) order. Needs RESEND_API_KEY and ORDER_EMAIL; skips quietly otherwise.
async function sendOrderEmail(env, request, o, isNew) {
  if (!env.RESEND_API_KEY || !env.ORDER_EMAIL) return;
  const e = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => (n ? "£" + n : "");
  const admin = new URL("/admin/", request.url).href;
  const dishes = o.items.map(i => `<tr><td style="padding:8px 0;border-bottom:1px solid #eee"><b>${e(i.name)}</b> × ${e(i.count)}${i.litres ? ` · ${e(i.litres)} L` : ""}${i.prefs.length ? `<br><span style="color:#55504a;font-size:13px;line-height:1.6">${i.prefs.map(e).join("<br>")}</span>` : ""}</td></tr>`).join("");
  const line = (k, v) => (v ? `<tr><td style="padding:3px 12px 3px 0;color:#76716b">${k}</td><td style="padding:3px 0">${e(v)}</td></tr>` : "");
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;color:#1b1a18">
<p style="margin:0;color:#c8282b;font-weight:bold;letter-spacing:.1em;font-size:12px">ROCKY POT · ${isNew ? "NEW ORDER" : "ORDER UPDATED BY CUSTOMER"}</p>
<h1 style="margin:6px 0 4px;font-size:28px">${e(o.no)} ${o.total ? `· ${money(o.total)}` : ""}</h1>
<p style="margin:0 0 16px;color:#76716b">${e(o.pot)}</p>
<table style="border-collapse:collapse;font-size:15px;margin-bottom:14px">${line("Name", o.name)}${line("Phone", o.phone)}${line("Email", o.email)}${line("Method", o.mode)}${line("Address", o.addr)}${line("Needed by", o.needed)}${line("Notes", o.notes)}</table>
<table style="border-collapse:collapse;width:100%;font-size:15px">${dishes}</table>
<p style="margin:22px 0"><a href="${admin}" style="background:#c8282b;color:#fff;text-decoration:none;padding:12px 22px;border-radius:99px;font-weight:bold">Open your orders</a></p>
<p style="color:#76716b;font-size:13px">The customer has been sent to WhatsApp with this order. Confirm it there and send your payment details.</p></div>`;
  const text = [`${isNew ? "New order" : "Order updated"} ${o.no} ${money(o.total)}`, o.pot, "", `Name: ${o.name}`, `Phone: ${o.phone}`, `Method: ${o.mode}`, o.addr ? `Address: ${o.addr}` : "", "", ...o.items.flatMap(i => [`${i.name} x ${i.count}`, ...i.prefs.map(p => "  - " + p)]), "", admin].filter(l => l !== undefined).join("\n");
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: env.ORDER_FROM || "Rocky Pot Orders <onboarding@resend.dev>",
      to: env.ORDER_EMAIL.split(",").map(s => s.trim()).filter(Boolean),
      reply_to: o.email || undefined,
      subject: `${isNew ? "New order" : "Order updated"} ${o.no}${o.total ? " · " + money(o.total) : ""}${o.name ? " · " + o.name : ""}`,
      html, text
    })
  });
}
