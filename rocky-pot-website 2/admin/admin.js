(() => {
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money = n => "£" + (Math.round((+n || 0) * 100) / 100).toLocaleString("en-GB");
const LABEL = { review: "At review · not sent yet", awaiting: "Awaiting payment", paid: "Paid", delivered: "Delivered" };
const POLL_MS = 8000;
let orders = [], filter = "all", known = null, fresh = new Set(), timer = null, busy = false;

const fmt = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) };
const ukToWa = p => { let d = String(p || "").replace(/\D/g, ""); if (d.startsWith("00")) d = d.slice(2); if (d.startsWith("0")) d = "44" + d.slice(1); return d.length >= 10 ? d : "" };

async function api(path, opts = {}) {
  const r = await fetch(path, { credentials: "same-origin", headers: { "content-type": "application/json" }, ...opts });
  let data = {}; try { data = await r.json() } catch (e) {}
  if (r.status === 401) { showLogin(); throw new Error("signin") }
  if (!r.ok || data.ok === false) throw new Error(data.error || "Something went wrong");
  return data;
}
function showLogin() { clearTimeout(timer); $("app").hidden = true; $("login").hidden = false; $("pw").focus() }
function showApp() { $("login").hidden = true; $("app").hidden = false }
function banner(t) { $("banner").hidden = !t; $("banner").textContent = t || "" }
function live(ok) { $("live").classList.toggle("off", !ok); $("liveTxt").textContent = ok ? "Live" : "Reconnecting…" }

/* ---------- new-order alerts ---------- */
function chime() {
  try { const a = new (window.AudioContext || window.webkitAudioContext)(), t = a.currentTime;
    [660, 880, 1175].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; o.connect(g); g.connect(a.destination);
      g.gain.setValueAtTime(0.0001, t + i * .14); g.gain.exponentialRampToValueAtTime(.25, t + i * .14 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .14 + .35); o.start(t + i * .14); o.stop(t + i * .14 + .4) });
  } catch (e) {}
}
function notify(list) {
  chime();
  document.title = `(${fresh.size}) New order${fresh.size > 1 ? "s" : ""} · Rocky Pot`;
  if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
    list.forEach(o => { try { new Notification(`New order ${o.no}`, { body: `${o.name || "Customer"} · ${o.total ? money(o.total) : ""}`, icon: "/favicon.svg", tag: o.no }) } catch (e) {} });
  }
}
function alertBtn() {
  const b = $("alerts");
  if (!("Notification" in window)) { b.textContent = "Sound alerts on"; b.disabled = true; return }
  b.textContent = Notification.permission === "granted" ? "Alerts on" : Notification.permission === "denied" ? "Alerts blocked" : "Turn on alerts";
  b.disabled = Notification.permission !== "default";
}
$("alerts").addEventListener("click", async () => { chime(); try { await Notification.requestPermission() } catch (e) {} alertBtn() });
document.addEventListener("visibilitychange", () => { if (!document.hidden) { document.title = "Rocky Pot · Admin"; poll() } });

/* ---------- data ---------- */
async function poll() {
  clearTimeout(timer);
  if (busy) return; busy = true;
  try {
    const d = await api("/api/admin/orders");
    showApp(); live(true); banner("");
    const ids = new Set(d.orders.filter(o => o.status !== "review").map(o => o.no));
    if (known) { const nw = d.orders.filter(o => o.status !== "review" && !known.has(o.no)); if (nw.length) { nw.forEach(o => fresh.add(o.no)); notify(nw) } }
    const first = known === null; known = ids; orders = d.orders; window.RP_ORDERS = orders; render(); window.dispatchEvent(new Event("rp:orders")); if (first) window.dispatchEvent(new Event("rp:signedin"));
  } catch (e) {
    if (e.message === "signin") { busy = false; return }
    live(false); if (orders.length) banner("Can’t reach your orders right now. Showing the last list; retrying…"); else banner(e.message);
    render();
  }
  busy = false;
  timer = setTimeout(poll, document.hidden ? POLL_MS * 2 : POLL_MS);
}

/* ---------- render ---------- */
function render() {
  const rv = orders.filter(o => o.status === "review"); $("nRv").textContent = rv.length;
  const aw = orders.filter(o => o.status === "awaiting"), pd = orders.filter(o => o.status === "paid"), dl = orders.filter(o => o.status === "delivered");
  $("nAw").textContent = aw.length; $("nPd").textContent = pd.length; $("nDl").textContent = dl.length;
  $("nMoney").textContent = money([...pd, ...dl].reduce((s, o) => s + (+o.total || 0), 0));
  document.querySelectorAll(".stat").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.f === filter)));
  const q = $("q").value.trim().toLowerCase(), rank = { awaiting: 0, paid: 1, review: 2, delivered: 3 };
  const show = orders.filter(o => (filter === "all" || o.status === filter) && (!q || [o.no, o.name, o.phone, o.email].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => (rank[a.status] - rank[b.status]) || String(b.created_at).localeCompare(String(a.created_at)));
  if (!orders.length) { $("list").innerHTML = `<div class="empty"><b>No orders yet</b>When a customer taps <strong>Send receipt on WhatsApp</strong>, their order appears here straight away.</div>`; return }
  if (!show.length) { $("list").innerHTML = `<div class="empty"><b>Nothing here</b>No orders match this view.</div>`; return }
  $("list").innerHTML = show.map(o => {
    const st = o.status, wa = ukToWa(o.phone), first = (o.name || "").split(" ")[0];
    const msg = st === "review" ? `Hi ${first}, it’s Rocky Pot. We saw you were putting together an order (${o.no}). Can we help you finish it? ` : st === "awaiting" ? `Hi ${first}, thank you for your Rocky Pot order ${o.no}. ` : st === "paid" ? `Hi ${first}, your Rocky Pot order ${o.no} is ready ${/pick/i.test(o.mode || "") ? "for pickup" : "and on its way"}!` : `Hi ${first}, thank you for ordering from Rocky Pot (${o.no}). Enjoy!`;
    const when = [o.created_at ? `Ordered ${fmt(o.created_at)}` : "", o.paid_at ? `Paid ${fmt(o.paid_at)}` : "", o.delivered_at ? `Delivered ${fmt(o.delivered_at)}` : ""].filter(Boolean).join(" · ");
    const dishes = (o.items || []).map(i => `<div class="dish"><span><b>${esc(i.name)}</b> × ${esc(i.count)}${i.litres ? ` · ${esc(i.litres)} L` : ""}</span>${i.prefs && i.prefs.length ? `<small>${i.prefs.map(esc).join("<br>")}</small>` : ""}</div>`).join("");
    return `<article class="o ${st} ${fresh.has(o.no) ? "new" : ""}">
      <div class="o-top"><span class="no">${esc(o.no)}</span>${fresh.has(o.no) ? `<span class="newtag">NEW</span>` : ""}<span class="st">${LABEL[st] || ""}</span><span class="price">${o.total ? money(o.total) : ""}</span></div>
      <div class="who"><b>${esc(o.name || "No name")}</b>${o.phone ? `<span>${esc(o.phone)}</span>` : ""}${o.email ? `<span>${esc(o.email)}</span>` : ""}${o.mode ? `<span>${esc(o.mode)}</span>` : ""}${o.needed ? `<span>Needed by ${esc(o.needed)}</span>` : ""}</div>
      ${o.addr ? `<div class="meta">${esc(o.addr)}</div>` : ""}
      ${o.pot ? `<div class="items"><b>${esc(o.pot)}</b></div>` : ""}
      ${dishes ? `<div class="items" style="display:grid;gap:6px">${dishes}</div>` : ""}
      ${o.notes ? `<div class="meta">Notes: ${esc(o.notes)}</div>` : ""}
      ${when ? `<div class="meta">${esc(when)}</div>` : ""}
      ${window.RPM && (o.items || []).length ? (() => { const c = window.RPM.cost(o); return c ? `<div class="meta">Ingredients (est.) <b>${money(c)}</b>${o.total ? ` · margin <b>${money(o.total - c)}</b>` : ""}</div>` : "" })() : ""}
      <div class="acts">
        ${st === "review" ? `<button type="button" class="pill soft" data-act="awaiting" data-id="${esc(o.no)}">Mark as received</button>` : ""}
        ${st === "awaiting" ? `<button type="button" class="pill red" data-act="paid" data-id="${esc(o.no)}">Mark as paid</button>` : ""}
        ${st === "paid" ? `<button type="button" class="pill red" data-act="delivered" data-id="${esc(o.no)}">Mark as delivered</button>` : ""}
        ${wa ? `<a class="pill wa" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Message on WhatsApp</a>` : ""}
        ${st === "paid" || st === "delivered" ? `<button type="button" class="pill ghost" data-act="back" data-id="${esc(o.no)}">Undo</button>` : ""}
        <button type="button" class="pill ghost" data-act="del" data-id="${esc(o.no)}">Delete</button>
      </div>
      ${o.receipt ? `<details><summary>Full order message</summary><pre>${esc(o.receipt)}</pre></details>` : ""}
    </article>`}).join("");
}

$("list").addEventListener("click", async e => {
  const b = e.target.closest("button[data-act]"); if (!b) return;
  const o = orders.find(x => x.no === b.dataset.id); if (!o) return;
  fresh.delete(o.no); if (!fresh.size) document.title = "Rocky Pot · Admin";
  const a = b.dataset.act, path = "/api/admin/orders/" + encodeURIComponent(o.no);
  if (a === "del" && !confirm(`Delete order ${o.no}? This can’t be undone.`)) return;
  b.disabled = true;
  try {
    if (a === "del") await api(path, { method: "DELETE" });
    else await api(path, { method: "PATCH", body: JSON.stringify({ status: a === "back" ? (o.status === "delivered" ? "paid" : "awaiting") : a }) });
    await poll();
  } catch (err) { if (err.message !== "signin") { b.disabled = false; banner(err.message) } }
});
document.querySelectorAll(".stat").forEach(b => b.addEventListener("click", () => { filter = filter === b.dataset.f ? "all" : b.dataset.f; render() }));
$("q").addEventListener("input", render);

$("login").addEventListener("submit", async e => {
  e.preventDefault(); $("lerr").textContent = "";
  try { await api("/api/admin/login", { method: "POST", body: JSON.stringify({ password: $("pw").value }) }); $("pw").value = ""; known = null; poll() }
  catch (err) { $("lerr").textContent = err.message === "signin" ? "Wrong password" : err.message }
});
$("logout").addEventListener("click", async () => { try { await api("/api/admin/logout", { method: "POST" }) } catch (e) {} orders = []; known = null; showLogin() });

window.addEventListener("rp:costs", () => render());
alertBtn(); poll();
})();
