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
  const o = ops.find(x => x.id === "L1GxqL65LjXLjcgKoGq7"), NEW = "QACORo7cLQsoR9D7K5Gx";
  if (!o || o.productId !== "JPwBPHTfhcPZI1U9gMXC" || o.qty !== 10 || o.partyId !== "T4tqBsfOsIhEzo9pIul5") { console.log("Запись не та, ничего не меняю."); process.exit(1); }
  let q = 0, c = 0; for (const x of ops) if (x.type === "purchase" && x.productId === NEW) { q += x.qty || 0; c += (x.qty || 0) * (x.price || 0); }
  const prod = products.find(p => p.id === NEW); const cost = q > 0 ? c / q : (prod.buyPrice || 0);
  const bid = "fix-dostavka-p5-" + Date.now();
  const b = await (await fetch(FS + "backups?documentId=" + bid, { method: "POST", headers: H, body: JSON.stringify({ fields: { createdAt: { integerValue: String(Date.now()) }, note: { stringValue: "Доставка: было Fairy Baby Premium 5 × 10 до замены на Подгузники 5" }, json: { stringValue: JSON.stringify(o._raw) } } }) })).json();
  if (b.error) throw new Error("backup failed");
  const r = await (await fetch(FS + "ops/" + o.id + "?updateMask.fieldPaths=productId&updateMask.fieldPaths=price&updateMask.fieldPaths=cost", { method: "PATCH", headers: H, body: JSON.stringify({ fields: { productId: { stringValue: NEW }, price: { integerValue: "80000" }, cost: { doubleValue: cost } } }) })).json();
  if (r.error) throw new Error(r.error.message);
  console.log("OK");
}
