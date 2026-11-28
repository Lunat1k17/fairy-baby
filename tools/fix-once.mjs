// Разовое исправление: продажи Трусики 6 и 7 (28.11.2026, по 16 пач., без магазина) → магазин «Узум».
// Оплата «при получении товара» за них тоже переносится на магазин (остаётся оплаченной).
const API_KEY = "AIzaSyAbZ04WARp1d0OITEqbVCbs22a89KIQNdc", SITE = "https://lunat1k17.github.io/fairy-baby/";
const FS = "https://firestore.googleapis.com/v1/projects/fairy-baby/databases/(default)/documents/";
const env = process.env, DRY = env.DRY === "true";
const h = { "content-type": "application/json", referer: SITE };
const a = await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, { method: "POST", headers: h, body: JSON.stringify({ email: env.FB_EMAIL, password: env.FB_PASSWORD, returnSecureToken: true }) })).json();
if (!a.idToken) throw new Error("login failed");
const H = { ...h, authorization: "Bearer " + a.idToken };
const val = v => !v ? null : "stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue : null;
async function all(name) { const out = []; let page = ""; do { const j = await (await fetch(FS + name + "?pageSize=300" + (page ? "&pageToken=" + encodeURIComponent(page) : ""), { headers: H })).json(); if (j.error) throw new Error(j.error.message);
  for (const d of j.documents || []) { const o = { id: d.name.split("/").pop() }; for (const [k, v] of Object.entries(d.fields || {})) o[k] = val(v); out.push(o); } page = j.nextPageToken || ""; } while (page); return out; }
const [products, parties, ops] = await Promise.all(["products", "parties", "ops"].map(all));
const shops = parties.filter(p => p.kind !== "supplier" && /узум|uzum/i.test(p.name || ""));
if (shops.length !== 1) { console.log("Магазинов «Узум» найдено: " + shops.length + ". Ничего не меняю."); process.exit(1); }
const shop = shops[0];
const pids = products.filter(p => /^трусики\s*[67]$/i.test((p.name || "").trim())).map(p => p.id);
const sales = ops.filter(o => o.type === "sale" && !o.partyId && o.date === "2026-11-28" && pids.includes(o.productId) && o.qty === 16);
console.log("Продаж найдено: " + sales.length);
if (sales.length !== 2) { console.log("Ожидал 2. Ничего не меняю."); process.exit(1); }
const last = Math.max(...sales.map(o => o.createdAt || 0)), batch = sales[0].batch;
const pays = ops.filter(o => o.type === "pay_in" && !o.partyId && o.date === "2026-11-28" && ((batch && o.batch === batch) || (o.createdAt > last && o.createdAt - last < 50)));
console.log("Все оплаты без магазина за 28.11: " + JSON.stringify(ops.filter(o => o.type === "pay_in" && !o.partyId && o.date === "2026-11-28").map(o => [o.amount, o.note || "", (o.createdAt || 0) - last])));
console.log("Нет срока у продаж: " + sales.map(o => o.dueDate || "-").join(","));
console.log("Оплат при получении найдено: " + pays.length + (pays[0] ? ", сумма " + pays[0].amount : ""));
for (const o of [...sales, ...pays]) {
  if (DRY) continue;
  const r = await (await fetch(FS + "ops/" + o.id + "?updateMask.fieldPaths=partyId", { method: "PATCH", headers: H, body: JSON.stringify({ fields: { partyId: { stringValue: shop.id } } }) })).json();
  if (r.error) throw new Error(r.error.message);
}
console.log(DRY ? "Проверка без изменений." : "Готово: записи перенесены на магазин.");
