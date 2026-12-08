// Rocky Pot admin: Recipes (editable market templates) and Market list (shopping list + costs from orders).
(() => {
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money = n => "£" + (Math.round((+n || 0) * 100) / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const UNITS = ["kg", "g", "L", "ml", "pcs", "tin", "bunch", "pack"];
const BASE_L = 2; // every recipe amount is for 2 litres
const PGROUPS = ["Chicken", "Goat", "Assorted", "Fish", "Others"];
const CATS = ["Meat & fish", "Fresh produce", "Grains & swallow", "Oils & sauces", "Spices & seasoning", "Other"];

/* ---------- default templates (sample quantities and prices: edit them in Recipes) ---------- */
const r = (item, qty, unit, price, per, cat) => ({ item, qty, unit, price, per, cat });
const DEFAULT = {
  version: 2, base: 2,
  dishes: {
    jollof: { name: "Jollof rice", rows: [
      r("Long grain parboiled rice", 0.7, "kg", 2.2, "litre", "Grains & swallow"),
      r("Plum tomatoes (tinned)", 0.4, "kg", 2.5, "litre", "Fresh produce"),
      r("Red bell pepper (tatashe)", 0.2, "kg", 5, "litre", "Fresh produce"),
      r("Scotch bonnet", 0.02, "kg", 12, "litre", "Fresh produce"),
      r("Onions", 0.2, "kg", 1.2, "litre", "Fresh produce"),
      r("Tomato purée", 0.1, "kg", 4, "litre", "Oils & sauces"),
      r("Vegetable oil", 0.12, "L", 2.5, "litre", "Oils & sauces"),
      r("Stock cubes", 4.0, "pcs", 0.1, "litre", "Spices & seasoning"),
      r("Curry, thyme & bay leaves", 0.008, "kg", 20, "litre", "Spices & seasoning")]},
    egusi: { name: "Egusi soup", rows: [
      r("Ground egusi (melon seed)", 0.3, "kg", 14, "litre", "Grains & swallow"),
      r("Palm oil", 0.12, "L", 6, "litre", "Oils & sauces"),
      r("Ugwu / spinach", 0.24, "kg", 8, "litre", "Fresh produce"),
      r("Ground crayfish", 0.04, "kg", 30, "litre", "Spices & seasoning"),
      r("Scotch bonnet", 0.02, "kg", 12, "litre", "Fresh produce"),
      r("Onions", 0.12, "kg", 1.2, "litre", "Fresh produce"),
      r("Iru (locust beans)", 0.02, "kg", 25, "litre", "Spices & seasoning"),
      r("Stock cubes", 4.0, "pcs", 0.1, "litre", "Spices & seasoning")]},
    fried: { name: "Fried rice", rows: [
      r("Long grain parboiled rice", 0.7, "kg", 2.2, "litre", "Grains & swallow"),
      r("Mixed veg (carrots, peas, sweetcorn)", 0.24, "kg", 2.5, "litre", "Fresh produce"),
      r("Green beans", 0.08, "kg", 5, "litre", "Fresh produce"),
      r("Onions", 0.12, "kg", 1.2, "litre", "Fresh produce"),
      r("Spring onions", 0.04, "kg", 6, "litre", "Fresh produce"),
      r("Vegetable oil", 0.1, "L", 2.5, "litre", "Oils & sauces"),
      r("Curry powder & thyme", 0.012, "kg", 20, "litre", "Spices & seasoning"),
      r("Stock cubes", 4.0, "pcs", 0.1, "litre", "Spices & seasoning")]},
    stew: { name: "Stew", rows: [
      r("Plum tomatoes (tinned)", 0.7, "kg", 2.5, "litre", "Fresh produce"),
      r("Red bell pepper (tatashe)", 0.3, "kg", 5, "litre", "Fresh produce"),
      r("Scotch bonnet", 0.03, "kg", 12, "litre", "Fresh produce"),
      r("Onions", 0.2, "kg", 1.2, "litre", "Fresh produce"),
      r("Vegetable oil", 0.2, "L", 2.5, "litre", "Oils & sauces"),
      r("Stock cubes", 4.0, "pcs", 0.1, "litre", "Spices & seasoning"),
      r("Curry, thyme & bay leaves", 0.008, "kg", 20, "litre", "Spices & seasoning")]},
    pepper: { name: "Pepper soup", rows: [
      r("Pepper soup spice", 0.024, "kg", 40, "litre", "Spices & seasoning"),
      r("Scotch bonnet", 0.02, "kg", 12, "litre", "Fresh produce"),
      r("Onions", 0.08, "kg", 1.2, "litre", "Fresh produce"),
      r("Scent leaf / uziza", 0.02, "kg", 20, "litre", "Fresh produce"),
      r("Stock cubes", 4.0, "pcs", 0.1, "litre", "Spices & seasoning")]},
    banga: { name: "Banga soup", rows: [
      r("Palm fruit concentrate", 0.8, "kg", 5, "litre", "Oils & sauces"),
      r("Banga spice", 0.02, "kg", 40, "litre", "Spices & seasoning"),
      r("Beletete / scent leaves", 0.02, "kg", 20, "litre", "Fresh produce"),
      r("Ground crayfish", 0.04, "kg", 30, "litre", "Spices & seasoning"),
      r("Scotch bonnet", 0.02, "kg", 12, "litre", "Fresh produce"),
      r("Onions", 0.08, "kg", 1.2, "litre", "Fresh produce"),
      r("Stock cubes", 4.0, "pcs", 0.1, "litre", "Spices & seasoning")]},
    ogbono: { name: "Ogbono soup", rows: [
      r("Ground ogbono", 0.16, "kg", 25, "litre", "Grains & swallow"),
      r("Palm oil", 0.1, "L", 6, "litre", "Oils & sauces"),
      r("Ugwu / spinach", 0.16, "kg", 8, "litre", "Fresh produce"),
      r("Ground crayfish", 0.04, "kg", 30, "litre", "Spices & seasoning"),
      r("Scotch bonnet", 0.02, "kg", 12, "litre", "Fresh produce"),
      r("Stock cubes", 4.0, "pcs", 0.1, "litre", "Spices & seasoning")]},
    okro: { name: "Okro soup", rows: [
      r("Fresh okra", 0.6, "kg", 6, "litre", "Fresh produce"),
      r("Palm oil", 0.08, "L", 6, "litre", "Oils & sauces"),
      r("Ugwu / spinach", 0.1, "kg", 8, "litre", "Fresh produce"),
      r("Ground crayfish", 0.04, "kg", 30, "litre", "Spices & seasoning"),
      r("Scotch bonnet", 0.02, "kg", 12, "litre", "Fresh produce"),
      r("Stock cubes", 4.0, "pcs", 0.1, "litre", "Spices & seasoning")]},
    gizdodo: { name: "Gizdodo", rows: [
      r("Ripe plantain", 1.0, "kg", 2.5, "litre", "Fresh produce"),
      r("Red bell pepper (tatashe)", 0.2, "kg", 5, "litre", "Fresh produce"),
      r("Scotch bonnet", 0.02, "kg", 12, "litre", "Fresh produce"),
      r("Onions", 0.12, "kg", 1.2, "litre", "Fresh produce"),
      r("Vegetable oil (frying)", 0.4, "L", 2.5, "litre", "Oils & sauces"),
      r("Stock cubes", 4.0, "pcs", 0.1, "litre", "Spices & seasoning")]}
  },
  // Per 2 litres of the dish, grouped as you sort them. "match" lists the words looked for in the customer's choice
  // (comma-separated). A customer's pick of pieces or types (e.g. "Thighs", "Croaker", "Shaki") uses those rows;
  // otherwise the first row in the group is used (e.g. Whole chicken).
  proteins: [
    { group: "Chicken", match: "Breast", item: "Chicken breast", qty: 1, unit: "pack", pack: 1, packPrice: 3, cat: "Meat & fish" },
    { group: "Chicken", match: "Thigh", item: "Chicken thigh", qty: 1, unit: "pack", pack: 1, packPrice: 3, cat: "Meat & fish" },
    { group: "Chicken", match: "Leg, Drumstick, Quarter leg", item: "Chicken leg", qty: 1, unit: "pack", pack: 1, packPrice: 3, cat: "Meat & fish" },
    { group: "Chicken", match: "Chicken", item: "Whole chicken", qty: 0.5, unit: "pcs", pack: 1, packPrice: 8, cat: "Meat & fish" },
    { group: "Goat", match: "Goat", item: "Goat leg", qty: 0.5, unit: "pcs", pack: 1, packPrice: 9, cat: "Meat & fish" },
    { group: "Goat", match: "Goat skin", item: "Goat skin (fat only)", qty: 1, unit: "pack", pack: 1, packPrice: 0, cat: "Meat & fish" },
    { group: "Assorted", match: "Assorted", item: "Assorted mix", qty: 1, unit: "pack", pack: 1, packPrice: 5, cat: "Meat & fish" },
    { group: "Assorted", match: "Honeycomb", item: "Honeycomb", qty: 1, unit: "pack", pack: 1, packPrice: 7, cat: "Meat & fish" },
    { group: "Assorted", match: "Shaki, Tripe", item: "Shaki", qty: 1, unit: "pack", pack: 1, packPrice: 3, cat: "Meat & fish" },
    { group: "Assorted", match: "Roundabout, Intestine", item: "Roundabout (intestine)", qty: 1, unit: "pack", pack: 1, packPrice: 5, cat: "Meat & fish" },
    { group: "Assorted", match: "Heart", item: "Heart", qty: 1, unit: "pack", pack: 1, packPrice: 5, cat: "Meat & fish" },
    { group: "Assorted", match: "Liver", item: "Liver", qty: 1, unit: "pack", pack: 1, packPrice: 5, cat: "Meat & fish" },
    { group: "Assorted", match: "Ponmo, Cow skin", item: "Ponmo", qty: 1, unit: "pack", pack: 1, packPrice: 7, cat: "Meat & fish" },
    { group: "Fish", match: "Fish", item: "Fish (mixed)", qty: 1, unit: "pack", pack: 1, packPrice: 10, cat: "Meat & fish" },
    { group: "Fish", match: "Mackerel, Titus", item: "Mackerel", qty: 2, unit: "pcs", pack: 4, packPrice: 5, cat: "Meat & fish" },
    { group: "Fish", match: "Catfish", item: "Catfish", qty: 1, unit: "pack", pack: 1, packPrice: 10, cat: "Meat & fish" },
    { group: "Fish", match: "Tilapia", item: "Tilapia", qty: 1, unit: "pack", pack: 1, packPrice: 10, cat: "Meat & fish" },
    { group: "Fish", match: "Croaker", item: "Croaker", qty: 1, unit: "pack", pack: 1, packPrice: 10, cat: "Meat & fish" },
    { group: "Fish", match: "Hake", item: "Hake", qty: 1, unit: "pack", pack: 1, packPrice: 10, cat: "Meat & fish" },
    { group: "Fish", match: "Stockfish, Okporoko", item: "Stockfish", qty: 0.5, unit: "pack", pack: 1, packPrice: 10, cat: "Meat & fish" },
    { group: "Fish", match: "Dry fish", item: "Dry fish", qty: 0.5, unit: "pack", pack: 1, packPrice: 10, cat: "Meat & fish" },
    { group: "Fish", match: "Smoked fish", item: "Smoked fish", qty: 0.5, unit: "pack", pack: 1, packPrice: 10, cat: "Meat & fish" },
    { group: "Others", match: "Prawns", item: "Prawns", qty: 1, unit: "pack", pack: 1, packPrice: 5, cat: "Meat & fish" },
    { group: "Others", match: "Gizzard", item: "Gizzard", qty: 1, unit: "pack", pack: 1, packPrice: 8, cat: "Meat & fish" },
    { group: "Others", match: "Cow tail", item: "Cow tail", qty: 1, unit: "pack", pack: 1, packPrice: 6, cat: "Meat & fish" },
    { group: "Others", match: "Turkey", item: "Turkey", qty: 0.3, unit: "kg", pack: 1, packPrice: 6, cat: "Meat & fish" },
    { group: "Others", match: "Beef", item: "Beef", qty: 0.25, unit: "kg", pack: 1, packPrice: 10, cat: "Meat & fish" },
    { group: "Others", match: "Periwinkle", item: "Periwinkle", qty: 0.05, unit: "kg", pack: 1, packPrice: 15, cat: "Meat & fish" },
    { group: "Others", match: "Boiled eggs, Eggs", item: "Eggs", qty: 1, unit: "pcs", pack: 1, packPrice: 0.3, cat: "Fresh produce" },
  ],
  // Per 2 litres of soup, for each swallow chosen.
  swallows: [
    { match: "Pounded yam", item: "Poundo yam flour", qty: 0.12, unit: "kg", price: 4, cat: "Grains & swallow" },
    { match: "Eba", item: "Garri", qty: 0.12, unit: "kg", price: 3, cat: "Grains & swallow" },
    { match: "Semo", item: "Semovita", qty: 0.12, unit: "kg", price: 3, cat: "Grains & swallow" },
    { match: "Wheat", item: "Wheat meal", qty: 0.12, unit: "kg", price: 3, cat: "Grains & swallow" },
    { match: "Starch", item: "Starch", qty: 0.14, unit: "kg", price: 4, cat: "Grains & swallow" }
  ]
};
const clone = o => JSON.parse(JSON.stringify(o));
// Prices are kept as "£ for a pack of N units" (N in the row's unit). Unit price = pack price / pack size.
const unitPrice = x => (+x.pack > 0 ? (+x.packPrice || 0) / +x.pack : (+x.price || 0));
function normalise(t) {
  const fix = x => { if (x.pack == null) { x.pack = 1; x.packPrice = +x.price || 0 } delete x.price; delete x.per; return x };
  Object.values(t.dishes).forEach(d => d.rows.forEach(fix)); (t.proteins || []).forEach(fix); (t.swallows || []).forEach(fix);
  if (t.base !== 2) { const dbl = x => { x.qty = (+x.qty || 0) * 2 }; Object.values(t.dishes).forEach(d => d.rows.forEach(dbl)); (t.proteins || []).forEach(dbl); (t.swallows || []).forEach(dbl); t.base = 2 }
  (t.proteins || []).forEach(x => { if (!x.group) x.group = "Others" });
  return t;
}
// Ingredients you asked to add. Runs on saved recipes too (once), so they show up without pressing Reset.
const ADDS = 3;
function addMissing(t) {
  if ((+t.adds || 0) >= ADDS) return t;
  const addRow = (dish, after, row) => { const d = t.dishes[dish]; if (!d) return; const rs = d.rows; if (rs.some(x => x.item.toLowerCase() === row.item.toLowerCase())) return; const i = rs.findIndex(x => x.item === after); rs.splice(i < 0 ? rs.length : i + 1, 0, row) };
  const fresh = (item, qty, price) => ({ item, qty, unit: "kg", pack: qty, packPrice: price, cat: "Fresh produce" });
  addRow("jollof", "Scotch bonnet", fresh("Chili pepper", 0.02, 2));
  addRow("jollof", "Vegetable oil", { item: "Salted butter", qty: 0.1, unit: "kg", pack: 0.1, packPrice: 4, cat: "Oils & sauces" });
  addRow("jollof", "Onions", fresh("Garlic", 0.03, 1));
  addRow("jollof", "Garlic", fresh("Ginger", 0.03, 1));
  addRow("stew", "Scotch bonnet", fresh("Chili pepper", 0.02, 2));
  addRow("stew", "Onions", fresh("Garlic", 0.03, 1));
  addRow("stew", "Garlic", fresh("Ginger", 0.03, 1));
  addRow("fried", "Green beans", fresh("Green bell pepper", 0.2, 2));
  addRow("fried", "Onions", fresh("Garlic", 0.03, 1));
  t.adds = ADDS;
  return t;
}
// Your prices (8 Dec): the £ figure is the cost of what goes into 1 litre, so the pack is the amount per litre.
function applyOwnerPrices(t) {
  const set = (dish, item, o) => { const row = t.dishes[dish].rows.find(x => x.item === item); if (row) Object.assign(row, o); return row };
  const perLitre = (dish, item, price) => { const row = t.dishes[dish].rows.find(x => x.item === item); if (row) { row.pack = row.qty; row.packPrice = price } };
  set("jollof", "Long grain parboiled rice", { qty: 3, unit: "kg", pack: 3, packPrice: 4 });
  perLitre("jollof", "Plum tomatoes (tinned)", 4);
  perLitre("jollof", "Red bell pepper (tatashe)", 2);
  perLitre("jollof", "Scotch bonnet", 2);
  const tp = set("jollof", "Tomato purée", { item: "Tomato paste" }); if (tp) { tp.pack = tp.qty; tp.packPrice = 2 }
  perLitre("jollof", "Vegetable oil", 3);
  addMissing(t);
  perLitre("jollof", "Curry, thyme & bay leaves", 5);
  perLitre("egusi", "Palm oil", 4);
  perLitre("egusi", "Ugwu / spinach", 5);
  perLitre("egusi", "Scotch bonnet", 2);
  perLitre("egusi", "Onions", 2);
  perLitre("egusi", "Iru (locust beans)", 3);
  // stock cubes: one pack per litre at £3, the same in every dish
  Object.values(t.dishes).forEach(d => d.rows.forEach(x => { if (x.item === "Stock cubes") Object.assign(x, { qty: 1, unit: "pack", pack: 1, packPrice: 3 }) }));
  return t;
}
let T = applyOwnerPrices(normalise(clone(DEFAULT))), saved = null, dirty = false, editKey = "jollof";
let mode = "order"; // "order" = by order and dish, "all" = combined shopping list
const BOUGHT_KEY = "rp-market-bought";
let bought = {}; try { bought = JSON.parse(localStorage.getItem(BOUGHT_KEY) || "{}") } catch (e) {}

/* ---------- cost maths ---------- */
const dishIdFor = it => {
  if (it.id && T.dishes[it.id]) return it.id;
  const n = String(it.name || "").toLowerCase();
  const ids = Object.keys(T.dishes);
  return ids.find(id => n.startsWith(T.dishes[id].name.toLowerCase().split(" ")[0])) || ids.find(id => n.includes(id)) || "";
};
const alts = p => String(p.match || "").split(/[,|]/).map(x => x.trim()).filter(Boolean);
const escRe = x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function matchAll(values, table) {
  // longest words first; each match "uses up" that part of the text so "Dry fish" doesn't also count as "Fish"
  const pairs = table.flatMap(p => alts(p).map(a => [p, a])).sort((x, y) => y[1].length - x[1].length);
  const hits = [];
  values.forEach(v => {
    let text = " " + String(v).toLowerCase() + " ";
    pairs.forEach(([p, a]) => {
      const re = new RegExp("(^|[^a-z])" + escRe(a.toLowerCase()) + "(s|es)?(?=[^a-z]|$)", "i");
      if (re.test(text)) { if (!hits.includes(p)) hits.push(p); text = text.replace(new RegExp(escRe(a.toLowerCase()) + "(s|es)?", "ig"), " ") }
    });
  });
  return hits;
}
function linesForItem(it) {
  const out = [], id = dishIdFor(it), meals = +it.count || 0, litres = +it.litres || meals * 1.5, sel = it.sel || {};
  const add = (row, q, src) => out.push({ item: row.item, unit: row.unit, cat: row.cat || "Other", qty: q, cost: q * unitPrice(row), src });
  const d = T.dishes[id];
  const k = litres / BASE_L;
  if (d) d.rows.forEach(row => { const q = (+row.qty || 0) * k; if (q) add(row, q, d.name) });
  // proteins: main choices share the meals; "extra" add-ons add half a portion each
  const main = [], extras = [], refine = [];
  Object.entries(sel).forEach(([key, v]) => {
    const vals = [].concat(v);
    if (/^(stew|pepper)_prot$/.test(key)) extras.push(...vals);
    else if (/_prot$|_type$/.test(key)) main.push(...vals);
    else if (/_cut$|_fish$|_assorted$/.test(key)) refine.push(...vals);
  });
  const oldSwallow = [];
  if (!Object.keys(sel).length) { // orders placed before this update: read the written choices
    (it.prefs || []).forEach(p => {
      const q = /[?:]/.test(p) ? p.slice(0, Math.max(p.lastIndexOf("?"), p.lastIndexOf(":")) + 1) : "";
      const ans = p.slice(q.length).trim();
      if (/swallow/i.test(q)) oldSwallow.push(...ans.split(/,\s*/));
      else if (/anything extra/i.test(q)) extras.push(ans);
      else if (/which chicken pieces|which fish|which assorted/i.test(q)) refine.push(...ans.split(/,\s*/));
      else if (/spice|hot|cut|finish|pieces|dietary|allerg|note|adjust|ingredient|oil|salt|portion/i.test(q)) return;
      else main.push(ans);
    });
  }
  const label = (d ? d.name : it.name);
  const mainHits = matchAll(main.flatMap(x => String(x).split(/,\s*/)), T.proteins);
  const refHits = matchAll(refine.flatMap(x => String(x).split(/,\s*/)), T.proteins);
  // one share per protein chosen; inside it, the pieces/types picked (or the group's first row)
  const groups = [];
  mainHits.forEach(h => { const g = h.group || h.item; if (!groups.some(x => x.g === g)) { const r = refHits.filter(x => (x.group || x.item) === g); const first = T.proteins.find(x => x.group === g) || h; groups.push({ g, rows: r.length ? r : [h.group ? first : h] }) } });
  groups.forEach(({ rows }) => rows.forEach(p => add(p, (+p.qty || 0) * k / groups.length / rows.length, label + " protein")));
  matchAll(extras.flatMap(x => String(x).split(/,\s*/)), T.proteins).forEach(p => add(p, (+p.qty || 0) * k * 0.5, label + " extra"));
  // swallow
  matchAll(oldSwallow, T.swallows).forEach(p => add(p, (+p.qty || 0) * k, "Swallow"));
  Object.entries(sel).filter(([k]) => /_swallow$/.test(k)).forEach(([, v]) => {
    matchAll([].concat(v), T.swallows).forEach(p => add(p, (+p.qty || 0) * k, "Swallow"));
  });
  return out;
}
const orderLines = o => (o.items || []).flatMap(linesForItem);
const orderCost = o => orderLines(o).reduce((t, l) => t + l.cost, 0);
window.RPM = { cost: orderCost, ready: true };

/* ---------- formatting ---------- */
function fmtQty(q, unit) {
  if (unit === "pcs" || unit === "tin" || unit === "bunch" || unit === "pack") { const r = Math.round(q * 10) / 10; return `${r.toLocaleString("en-GB")} ${unit}${unit === "pack" && r !== 1 ? "s" : ""}` }
  if (unit === "kg" && q < 1) return `${Math.round(q * 1000)} g`;
  if (unit === "L" && q < 1) return `${Math.round(q * 1000)} ml`;
  return `${(Math.round(q * 100) / 100).toLocaleString("en-GB")} ${unit}`;
}

/* ---------- Market list ---------- */
const orders = () => window.RP_ORDERS || [];
let active = null;        // order number shown in "By order & dish"
let scope = "open";       // which orders the combined shopping list covers
const SCOPES = { open: ["awaiting", "paid"], paid: ["paid"], all: ["awaiting", "paid", "delivered"] };
const PAY = { review: ["Not sent yet", "rv"], awaiting: ["Not paid yet", "np"], paid: ["Paid", "pd"], delivered: ["Delivered", "dl"] };
const payPill = o => { const [t, c] = PAY[o.status] || ["", ""]; return `<span class="pay ${c}">${t}</span>` };
const scopeOrders = () => orders().filter(o => SCOPES[scope].includes(o.status));
function statsHTML(list, one) {
  const cost = list.reduce((t, o) => t + orderCost(o), 0), value = list.reduce((t, o) => t + (+o.total || 0), 0);
  const meals = list.reduce((t, o) => t + (o.items || []).reduce((s, i) => s + (+i.count || 0), 0), 0);
  const dishes = list.reduce((t, o) => t + (o.items || []).length, 0);
  return `<div class="stat"><b>${one ? dishes : list.length}</b><span>${one ? "Dishes" : "Orders"}</span></div>
    <div class="stat"><b>${meals}</b><span>Meals</span></div>
    <div class="stat pd"><b>${money(cost)}</b><span>Ingredients (est.)</span></div>
    <div class="stat"><b>${money(value)}</b><span>Order value</span></div>
    <div class="stat dl"><b>${value ? money(value - cost) : "–"}</b><span>Est. margin${value ? ` · ${Math.round((value - cost) / value * 100)}%` : ""}</span></div>`;
}
function renderMarket() {
  const all = orders().slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  if (!active || !all.some(o => o.no === active)) active = (all.find(o => o.status === "awaiting" || o.status === "paid") || all[0] || {}).no || null;
  const inScope = new Set(scopeOrders().map(o => o.no));
  document.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
  document.querySelectorAll("[data-scope]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.scope === scope)));
  $("mkScope").hidden = mode !== "all"; $("mkClearTicks").hidden = mode !== "all";
  $("mkLeftNote").textContent = mode === "order" ? "Tap an order to see its ingredients, dish by dish." : "The shopping list adds up the highlighted orders.";
  $("mkOrders").innerHTML = all.length ? all.map(o => {
    const on = mode === "order" ? o.no === active : inScope.has(o.no);
    return `<button type="button" class="mk-o ${on ? "on" : ""}" data-pick="${esc(o.no)}" aria-pressed="${on}">
      <span><b>${esc(o.no)}</b> · ${esc(o.name || "")} ${payPill(o)}<small>${o.needed ? "Needed " + esc(o.needed) + " · " : ""}${(o.items || []).map(i => esc(i.name) + " ×" + esc(i.count)).join(", ")}</small></span>
      <span class="mk-c">${money(orderCost(o))}<small>${o.total ? "of " + money(o.total) : ""}</small></span></button>`}).join("")
    : `<p class="note">No orders yet. They'll appear here as soon as customers send them.</p>`;
  $("mkTitle").textContent = mode === "order" ? "Ingredients by dish" : "Combined shopping list";
  if (mode === "order") {
    const o = all.find(x => x.no === active);
    $("mkStats").innerHTML = statsHTML(o ? [o] : [], true);
    $("mkList").innerHTML = o ? byOrderHTML(o) + `<p class="note">Quantities and prices come from your Recipes tab. They're estimates, so round up when buying.</p>` : `<div class="empty"><b>No order selected</b>Tap an order on the left.</div>`;
    return;
  }
  const sel = scopeOrders();
  $("mkStats").innerHTML = statsHTML(sel);
  const agg = new Map();
  sel.forEach(o => orderLines(o).forEach(l => {
    const k = l.item.toLowerCase() + "|" + l.unit;
    const a = agg.get(k) || { item: l.item, unit: l.unit, cat: l.cat, qty: 0, cost: 0, from: new Set() };
    a.qty += l.qty; a.cost += l.cost; a.from.add(l.src); agg.set(k, a);
  }));
  const rows = [...agg.values()];
  if (!rows.length) { $("mkList").innerHTML = `<div class="empty"><b>Nothing to buy yet</b>No orders match this filter.</div>`; return }
  $("mkList").innerHTML = CATS.concat([...new Set(rows.map(a => a.cat))].filter(c => !CATS.includes(c))).map(cat => {
    const rs = rows.filter(a => a.cat === cat).sort((a, b) => a.item.localeCompare(b.item));
    if (!rs.length) return "";
    return `<section class="mk-cat"><h3>${esc(cat)}<span>${money(rs.reduce((t, a) => t + a.cost, 0))}</span></h3>${rs.map(a => {
      const key = a.item + "|" + a.unit;
      return `<label class="mk-row ${bought[key] ? "got" : ""}"><input type="checkbox" data-buy="${esc(key)}" ${bought[key] ? "checked" : ""}>
        <span class="mk-i">${esc(a.item)}<small>${[...a.from].map(esc).join(" · ")}</small></span>
        <span class="mk-q">${esc(fmtQty(a.qty, a.unit))}</span><span class="mk-p">${money(a.cost)}</span></label>`}).join("")}</section>`}).join("")
    + `<p class="note">Quantities and prices come from your Recipes tab. They're estimates, so round up when buying.</p>`;
}
function dishLines(it) {
  const m = new Map();
  linesForItem(it).forEach(l => { const k = l.item + "|" + l.unit; const a = m.get(k) || { item: l.item, unit: l.unit, qty: 0, cost: 0, kind: /protein|extra/.test(l.src) ? "protein" : l.src === "Swallow" ? "swallow" : "base" }; a.qty += l.qty; a.cost += l.cost; m.set(k, a) });
  const order = { protein: 0, swallow: 1, base: 2 };
  return [...m.values()].sort((a, b) => order[a.kind] - order[b.kind]);
}
function byOrderHTML(o) {
  const dishes = (o.items || []).map(it => ({ it, lines: dishLines(it) }));
  const cost = dishes.reduce((t, d) => t + d.lines.reduce((s, l) => s + l.cost, 0), 0);
  return `<article class="bo">
    <header class="bo-h"><div><b>${esc(o.no)}</b> · ${esc(o.name || "")} ${payPill(o)}<small>${esc(o.pot || "")}${o.needed ? " · needed " + esc(o.needed) : ""}</small></div>
      <div class="bo-t"><span>Ingredients <b>${money(cost)}</b></span>${o.total ? `<span>Order <b>${money(o.total)}</b></span><span class="bo-m">Margin <b>${money(o.total - cost)}</b></span>` : ""}</div></header>
    <p class="bo-n">${dishes.length} dish${dishes.length === 1 ? "" : "es"} in this order</p>
    ${dishes.map(({ it, lines }) => {
      const sub = lines.reduce((t, l) => t + l.cost, 0);
      return `<section class="bo-d"><h4>${esc(it.name)} <span>× ${esc(it.count)} meals${it.litres ? ` · ${esc(it.litres)} L` : ""}</span><em>${money(sub)}</em></h4>
        ${lines.length ? [["protein", "Protein"], ["swallow", "Swallow"], ["base", "Ingredients"]].map(([k, t]) => { const ls = lines.filter(l => l.kind === k); if (!ls.length) return ""; return `<div class="bo-g ${k}"><p class="bo-gh">${t}<span>${money(ls.reduce((s, l) => s + l.cost, 0))}</span></p>${ls.map(l => `<div class="bo-r ${l.kind}"><span>${esc(l.item)}</span><span class="mk-q">${esc(fmtQty(l.qty, l.unit))}</span><span class="mk-p">${money(l.cost)}</span></div>`).join("")}</div>` }).join("") : `<p class="note">No recipe for this dish yet. Add one in Recipes.</p>`}
      </section>`}).join("")}
  </article>`;
}
function marketText() {
  const sel = mode === "order" ? orders().filter(o => o.no === active) : scopeOrders();
  const agg = new Map();
  sel.forEach(o => orderLines(o).forEach(l => { const k = l.item + "|" + l.unit; const a = agg.get(k) || { ...l, qty: 0, cost: 0 }; a.qty += l.qty; a.cost += l.cost; agg.set(k, a) }));
  if (mode === "order") {
    const L = [`Rocky Pot · ingredients by order · ${new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}`, ""];
    sel.forEach(o => { L.push(`${o.no} · ${o.name || ""}`); (o.items || []).forEach(it => { const ls = dishLines(it); L.push(`  ${it.name} × ${it.count} meals (${money(ls.reduce((t, l) => t + l.cost, 0))})`); ls.forEach(l => L.push(`   - ${l.item}: ${fmtQty(l.qty, l.unit)} (${money(l.cost)})`)) }); L.push("") });
    return L.join("\n");
  }
  const rows = [...agg.values()], lines = [`Rocky Pot market list · ${new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}`, `${sel.length} orders: ${sel.map(o => o.no).join(", ")}`, ""];
  CATS.forEach(cat => { const rs = rows.filter(a => a.cat === cat); if (!rs.length) return; lines.push(cat.toUpperCase()); rs.sort((a, b) => a.item.localeCompare(b.item)).forEach(a => lines.push(`- ${a.item}: ${fmtQty(a.qty, a.unit)} (${money(a.cost)})`)); lines.push("") });
  lines.push(`Estimated total: ${money(rows.reduce((t, a) => t + a.cost, 0))}`);
  return lines.join("\n");
}

/* ---------- Recipes editor ---------- */
function tableFor(key) { return key === "proteins" ? T.proteins : key === "swallows" ? T.swallows : T.dishes[key].rows }
let scaleL = 4;
const fmtNum = (q, unit) => fmtQty(q, unit);
function renderRecipes() {
  const tabs = Object.entries(T.dishes).map(([id, d]) => [id, d.name]).concat([["proteins", "Proteins"], ["swallows", "Swallow"]]);
  $("rcTabs").innerHTML = tabs.map(([id, n]) => `<button type="button" class="chip ${id === editKey ? "on" : ""}" data-ed="${id}">${esc(n)}</button>`).join("");
  const isP = editKey === "proteins" || editKey === "swallows", rows = tableFor(editKey);
  const dname = isP ? "" : T.dishes[editKey].name;
  $("rcTitle").textContent = editKey === "proteins" ? "Proteins for 2 litres of any dish" : editKey === "swallows" ? "Swallow for 2 litres of soup" : `Ingredients for 2 litres of ${dname}`;
  $("rcHelp").textContent = editKey === "proteins" ? "Amounts are for 2 litres of the dish; 4 L is ×2, 6 L ×3, 8 L ×4. “Matches” lists the words looked for in the customer's choice, separated by commas. When the customer picks pieces or types (Thighs, Croaker, Shaki…), those rows are used; otherwise the first row in the group is used. Two proteins share the order between them."
    : editKey === "swallows" ? "Amounts are for 2 litres of soup, for each swallow the customer chooses. 4 L is ×2, and so on."
    : "Enter what goes into 2 litres. A 4 L order uses ×2, 6 L ×3, 8 L ×4. Protein and swallow are added from their own tabs.";
  $("rcScaleL").value = scaleL;
  $("rcRows").innerHTML = `<div class="rc-h ${isP ? "p" : ""}">${isP ? "<span>Matches</span>" : ""}<span>${isP ? "Buy as" : "Ingredient"}</span><span>For 2 L</span><span>Unit</span><span>For <b class="sl">${scaleL}</b> L</span><span>Pack size</span><span>£ per pack</span><span>${editKey === "proteins" ? "Group" : "Section"}</span><span></span></div>` +
    rows.map((x, i) => `${editKey === "proteins" && (i === 0 || rows[i - 1].group !== x.group) ? `<div class="rc-g">${esc(x.group || "Others")}</div>` : ""}<div class="rc-r ${isP ? "p" : ""}" data-i="${i}">
      ${isP ? `<input data-f="match" value="${esc(x.match)}" aria-label="Matches">` : ""}
      <input data-f="item" value="${esc(x.item)}" aria-label="Ingredient">
      <input data-f="qty" type="number" step="any" min="0" value="${esc(x.qty)}" aria-label="Amount for 2 litres">
      <select data-f="unit" aria-label="Unit">${UNITS.map(u => `<option ${u === x.unit ? "selected" : ""}>${u}</option>`).join("")}</select>
      <span class="rc-s" data-s="${i}"></span>
      <label class="rc-pk"><input data-f="pack" type="number" step="any" min="0" value="${esc(x.pack)}" aria-label="Pack size"><span>${esc(x.unit)}</span></label>
      <input data-f="packPrice" type="number" step="0.01" min="0" value="${esc(x.packPrice)}" aria-label="Price per pack">
      ${editKey === "proteins" ? `<select data-f="group" aria-label="Group">${PGROUPS.map(c => `<option ${c === x.group ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>` : `<select data-f="cat" aria-label="Section">${CATS.map(c => `<option ${c === x.cat ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>`}
      <button type="button" class="rc-x" data-del="${i}" aria-label="Remove ${esc(x.item)}">×</button></div>`).join("") +
    (isP ? "" : `<div class="rc-tot" id="rcTot"></div>`);
  $("rcAdd").textContent = isP ? (editKey === "proteins" ? "+ Add protein" : "+ Add swallow") : "+ Add ingredient";
  $("rcState").textContent = dirty ? "Unsaved changes" : saved ? "All changes saved" : "Using the starter list. Edit it, then save.";
  $("rcSave").disabled = !dirty;
  updateScaled();
}
function updateScaled() {
  const rows = tableFor(editKey);
  document.querySelectorAll("#rcRows .sl").forEach(e => e.textContent = scaleL);
  rows.forEach((x, i) => { const el = document.querySelector(`[data-s="${i}"]`); if (el) el.innerHTML = `${esc(fmtNum((+x.qty || 0) * scaleL / BASE_L, x.unit))}<small>${money((+x.qty || 0) * scaleL / BASE_L * unitPrice(x))}</small>` });
  const tot = $("rcTot");
  if (tot) { const one = rows.reduce((t, x) => t + (+x.qty || 0) * unitPrice(x), 0); tot.innerHTML = `Ingredient cost <b>${money(one)}</b> for 2 L · <b>${money(one * scaleL / BASE_L)}</b> for ${scaleL} L <span>(before protein and swallow)</span>` }
}
function setDirty() { dirty = true; $("rcState").textContent = "Unsaved changes"; $("rcSave").disabled = false }

async function api(path, opts = {}) {
  const r = await fetch(path, { credentials: "same-origin", headers: { "content-type": "application/json" }, ...opts });
  let d = {}; try { d = await r.json() } catch (e) {}
  if (!r.ok || d.ok === false) throw new Error(d.error || "Something went wrong");
  return d;
}
async function load() {
  try { const d = await api("/api/admin/market"); if (d.data && d.data.dishes) { T = addMissing(normalise(d.data)); saved = d.updated_at; for (const id in DEFAULT.dishes) if (!T.dishes[id]) T.dishes[id] = clone(DEFAULT.dishes[id]); T.proteins = T.proteins || clone(DEFAULT.proteins); T.swallows = T.swallows || clone(DEFAULT.swallows) } }
  catch (e) {}
  renderRecipes(); renderMarket(); window.dispatchEvent(new Event("rp:costs"));
}

/* ---------- events ---------- */
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-view]");
  if (t) { document.querySelectorAll("[data-view]").forEach(b => b.setAttribute("aria-current", String(b === t))); ["vOrders", "vMarket", "vRecipes"].forEach(v => $(v).hidden = v !== t.dataset.view); if (t.dataset.view === "vMarket") renderMarket(); if (t.dataset.view === "vRecipes") renderRecipes(); return }
  const ed = e.target.closest("[data-ed]"); if (ed) { editKey = ed.dataset.ed; renderRecipes(); return }
  const del = e.target.closest("[data-del]"); if (del) { tableFor(editKey).splice(+del.dataset.del, 1); setDirty(); renderRecipes(); return }
  if (e.target.id === "rcAdd") { const isP = editKey === "proteins" || editKey === "swallows"; tableFor(editKey).push(isP ? { group: "Others", match: "", item: "", qty: 1, unit: "pack", pack: 1, packPrice: 0, cat: editKey === "proteins" ? "Meat & fish" : "Grains & swallow" } : normalise({ dishes: { x: { rows: [r("", 0, "kg", 0, "litre", "Fresh produce")] } } }).dishes.x.rows[0]); setDirty(); renderRecipes(); const ins = $("rcRows").querySelectorAll(".rc-r:last-child input"); if (ins[0]) ins[0].focus(); return }
  if (e.target.id === "rcSave") { e.target.disabled = true; try { const d = await api("/api/admin/market", { method: "PUT", body: JSON.stringify({ data: T }) }); saved = d.updated_at; dirty = false; renderRecipes(); window.dispatchEvent(new Event("rp:costs")) } catch (err) { $("rcState").textContent = "Couldn’t save: " + err.message; e.target.disabled = false } return }
  if (e.target.id === "rcReset") { if (!confirm("Put back the starter list for every dish? Your edits will be replaced once you save.")) return; T = applyOwnerPrices(normalise(clone(DEFAULT))); setDirty(); renderRecipes(); return }
  const pk = e.target.closest("[data-pick]"); if (pk) { active = pk.dataset.pick; mode = "order"; renderMarket(); if (innerWidth <= 820) $("mkList").scrollIntoView({ behavior: "smooth" }); return }
  const sc = e.target.closest("[data-scope]"); if (sc) { scope = sc.dataset.scope; renderMarket(); return }
  const md = e.target.closest("[data-mode]"); if (md) { mode = md.dataset.mode; renderMarket(); return }
  if (e.target.id === "mkPrint") { window.print(); return }
  if (e.target.id === "mkCopy") { try { await navigator.clipboard.writeText(marketText()); e.target.textContent = "Copied ✓"; setTimeout(() => e.target.textContent = "Copy list", 1800) } catch (err) { prompt("Copy your market list:", marketText()) } return }
  if (e.target.id === "mkClearTicks") { bought = {}; try { localStorage.setItem(BOUGHT_KEY, "{}") } catch (er) {} renderMarket(); return }
});
document.addEventListener("change", e => {
  const b = e.target.closest("input[data-buy]"); if (b) { if (b.checked) bought[b.dataset.buy] = 1; else delete bought[b.dataset.buy]; try { localStorage.setItem(BOUGHT_KEY, JSON.stringify(bought)) } catch (er) {} b.closest(".mk-row").classList.toggle("got", b.checked); return }
});
document.addEventListener("input", e => {
  if (e.target.id === "rcScaleL") { const v = parseFloat(e.target.value); if (v > 0) { scaleL = v; updateScaled() } return }
  if (e.target.matches && e.target.matches('.rc-r [data-f="group"]')) { /* handled below; re-sort on save */ }
  const f = e.target.closest(".rc-r [data-f]"); if (!f) return;
  if (f.dataset.f === "unit") { const lab = f.closest(".rc-r").querySelector(".rc-pk span"); if (lab) lab.textContent = f.value }
  const row = tableFor(editKey)[+f.closest(".rc-r").dataset.i]; const k = f.dataset.f;
  row[k] = (k === "qty" || k === "pack" || k === "packPrice") ? (f.value === "" ? 0 : +f.value) : f.value; setDirty(); updateScaled();
  if (k === "group") { T.proteins.sort((a, b) => PGROUPS.indexOf(a.group) - PGROUPS.indexOf(b.group)); renderRecipes() }
});
window.addEventListener("beforeunload", e => { if (dirty) { e.preventDefault(); e.returnValue = "" } });
window.addEventListener("rp:orders", () => { if (!$("vMarket").hidden) renderMarket() });
window.addEventListener("rp:signedin", load);
})();
