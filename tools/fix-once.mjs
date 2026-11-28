// Разовая проверка/исправление данных магазина «Доставка». MODE=show|apply
const API_KEY = "AIzaSyAbZ04WARp1d0OITEqbVCbs22a89KIQNdc", SITE = "https://lunat1k17.github.io/fairy-baby/";
const FS = "https://firestore.googleapis.com/v1/projects/fairy-baby/databases/(default)/documents/";
const env = process.env, MODE = env.MODE || "show";
const h = { "content-type": "application/json", referer: SITE };
const a = await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, { method: "POST", headers: h, body: JSON.stringify({ email: env.FB_EMAIL, password: env.FB_PASSWORD, returnSecureToken: true }) })).json();
if (!a.idToken) throw new Error("login failed");
const H = { ...h, authorization: "Bearer " + a.idToken };
const val = v => !v ? null : "stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue : "booleanValue" in v ? v.booleanValue : "mapValue" in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, val(x)])) : null;
async function all(name) { const out = []; let page = ""; do { const j = await (await fetch(FS + name + "?pageSize=300" + (page ? "&pageToken=" + encodeURIComponent(page) : ""), { headers: H })).json(); if (j.error) throw new Error(j.error.message);
  for (const d of j.documents || []) { const o = { id: d.name.split("/").pop(), _name: d.name, _raw: d }; for (const [k, v] of Object.entries(d.fields || {})) o[k] = val(v); out.push(o); } page = j.nextPageToken || ""; } while (page); return out; }
const [products, parties, ops] = await Promise.all(["products", "parties", "ops"].map(all));
const pn = id => (products.find(p => p.id === id) || {}).name || id;
if (MODE === "show") {
  console.log("PRODUCTS " + JSON.stringify(products.map(p => [p.id, p.name, p.sellPrice])));
  const shops = parties.filter(p => /достав/i.test(p.name || ""));
  console.log("SHOPS " + JSON.stringify(shops.map(p => [p.id, p.name, p.kind, p.prices])));
  for (const s of shops) for (const o of ops.filter(o => o.partyId === s.id)) console.log("OP " + JSON.stringify([o.id, o.type, pn(o.productId), o.qty, o.price, o.amount, o.method, o.date, o.dueDate, o.batch, o.createdAt, o.note]));
  console.log("TODAY " + JSON.stringify(ops.filter(o => o.date === "2026-11-28").map(o => [o.type, pn(o.productId), o.qty, o.partyId])));
}
if (MODE === "apply") {
  const o = ops.find(x => x.id === "srRCCd45SNHlzj5m0BXM");
  if (!o || o.qty !== 9 || o.partyId !== "T4tqBsfOsIhEzo9pIul5") { console.log("Запись не та, ничего не меняю."); process.exit(1); }
  const bid = "fix-dostavka-" + Date.now();
  const b = await (await fetch(FS + "backups?documentId=" + bid, { method: "POST", headers: H, body: JSON.stringify({ fields: { createdAt: { integerValue: String(Date.now()) }, note: { stringValue: "Доставка: Трусики 7 было 9 пач. до исправления" }, json: { stringValue: JSON.stringify(o._raw) } } }) })).json();
  if (b.error) throw new Error("backup failed");
  const r = await (await fetch(FS + "ops/" + o.id + "?updateMask.fieldPaths=qty", { method: "PATCH", headers: H, body: JSON.stringify({ fields: { qty: { integerValue: "10" } } }) })).json();
  if (r.error) throw new Error(r.error.message);
  console.log("OK");
}
