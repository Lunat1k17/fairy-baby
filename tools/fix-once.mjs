// Разовое исправление: «Дилмурод…» 02.12.2026, Подгузники 6 × 6 → Подгузники 5 × 6 (цена та же).
const API_KEY = "AIzaSyAbZ04WARp1d0OITEqbVCbs22a89KIQNdc", SITE = "https://lunat1k17.github.io/fairy-baby/";
const FS = "https://firestore.googleapis.com/v1/projects/fairy-baby/databases/(default)/documents/";
const env = process.env, APPLY = env.MODE === "apply";
const h = { "content-type": "application/json", referer: SITE };
const a = await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, { method: "POST", headers: h, body: JSON.stringify({ email: env.FB_EMAIL, password: env.FB_PASSWORD, returnSecureToken: true }) })).json();
if (!a.idToken) throw new Error("login failed");
const H = { ...h, authorization: "Bearer " + a.idToken };
const val = v => !v ? null : "stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue : null;
async function all(name) { const out = []; let page = ""; do { const j = await (await fetch(FS + name + "?pageSize=300" + (page ? "&pageToken=" + encodeURIComponent(page) : ""), { headers: H })).json(); if (j.error) throw new Error(j.error.message);
  for (const d of j.documents || []) { const o = { id: d.name.split("/").pop(), _raw: d }; for (const [k, v] of Object.entries(d.fields || {})) o[k] = val(v); out.push(o); } page = j.nextPageToken || ""; } while (page); return out; }
const [products, parties, ops] = await Promise.all(["products", "parties", "ops"].map(all));
const shops = parties.filter(p => /дилмурод/i.test(p.name || ""));
const P6 = products.filter(p => /^подгузники\s*6$/i.test((p.name || "").trim())), P5 = products.filter(p => /^подгузники\s*5$/i.test((p.name || "").trim()));
console.log("shops " + shops.length + ", p6 " + P6.length + ", p5 " + P5.length);
if (shops.length !== 1 || P6.length !== 1 || P5.length !== 1) process.exit(1);
const hit = ops.filter(o => o.type === "sale" && o.partyId === shops[0].id && o.productId === P6[0].id && o.date === "2026-12-02" && o.qty === 6);
console.log("matching sales " + hit.length);
if (hit.length !== 1) process.exit(1);
const o = hit[0];
let q = 0, c = 0; for (const x of ops) if (x.type === "purchase" && x.productId === P5[0].id) { q += x.qty || 0; c += (x.qty || 0) * (x.price || 0); }
const cost = q > 0 ? c / q : (P5[0].buyPrice || 0);
if (!APPLY) { console.log("dry run"); process.exit(0); }
const b = await (await fetch(FS + "backups?documentId=fix-dilmurod-" + Date.now(), { method: "POST", headers: H, body: JSON.stringify({ fields: { createdAt: { integerValue: String(Date.now()) }, note: { stringValue: "Было Подгузники 6 × 6 до замены на Подгузники 5" }, json: { stringValue: JSON.stringify(o._raw) } } }) })).json();
if (b.error) throw new Error("backup failed");
const r = await (await fetch(FS + "ops/" + o.id + "?updateMask.fieldPaths=productId&updateMask.fieldPaths=cost", { method: "PATCH", headers: H, body: JSON.stringify({ fields: { productId: { stringValue: P5[0].id }, cost: { doubleValue: cost } } }) })).json();
if (r.error) throw new Error(r.error.message);
console.log("OK");
