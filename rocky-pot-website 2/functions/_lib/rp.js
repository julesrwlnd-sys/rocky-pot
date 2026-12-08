// Shared helpers for the Rocky Pot order system (Cloudflare Pages Functions + D1).
// Needs: a D1 binding named DB, and a secret named ADMIN_PASSWORD.

let schemaReady = false;
export async function ensureSchema(db) {
  if (schemaReady) return;
  await db.prepare(`CREATE TABLE IF NOT EXISTS orders (
    no TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'awaiting',
    name TEXT, phone TEXT, email TEXT,
    mode TEXT, addr TEXT, needed TEXT, notes TEXT,
    pot TEXT, budget REAL, total REAL,
    items TEXT, receipt TEXT,
    paid_at TEXT, delivered_at TEXT
  )`).run();
  await db.prepare(`CREATE INDEX IF NOT EXISTS orders_created ON orders(created_at)`).run();
  schemaReady = true;
}

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });

export const clip = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
export const num = v => (typeof v === "number" && isFinite(v) && v >= 0 && v < 100000 ? Math.round(v * 100) / 100 : null);

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
}
export function safeEqual(a, b) {
  a = String(a); b = String(b);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export const COOKIE = "rp_admin";
const DAYS = 30;
export async function makeSession(env) {
  const exp = Date.now() + DAYS * 864e5;
  return `${exp}.${await hmac(env.ADMIN_PASSWORD, "rp-session:" + exp)}`;
}
export async function checkSession(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const m = (request.headers.get("cookie") || "").match(/(?:^|;\s*)rp_admin=([^;]+)/);
  if (!m) return false;
  const [exp, sig] = decodeURIComponent(m[1]).split(".");
  if (!exp || !sig || +exp < Date.now()) return false;
  return safeEqual(sig, await hmac(env.ADMIN_PASSWORD, "rp-session:" + exp));
}
export const sessionCookie = (value, maxAge) =>
  `${COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

export function rowOut(r) {
  let items = [];
  try { items = JSON.parse(r.items || "[]"); } catch (e) {}
  return { ...r, items };
}
