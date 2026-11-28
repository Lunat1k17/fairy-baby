// Разовое действие: убрать все записи журнала, сделанные 28.11.2026 (по Ташкенту),
// чтобы долги, доход и остатки стали как утром. Перед удалением копия сохраняется
// в Firestore: коллекция backups (документ reset-2026-11-28-…). Магазины и товары не трогаются.
const API_KEY = "AIzaSyAbZ04WARp1d0OITEqbVCbs22a89KIQNdc", SITE = "https://lunat1k17.github.io/fairy-baby/";
const FS = "https://firestore.googleapis.com/v1/projects/fairy-baby/databases/(default)/documents/";
const env = process.env, DRY = env.DRY !== "false";
const DAY = "2026-11-28", FROM = Date.parse("2026-11-28T00:00:00+05:00"), TO = Date.parse("2026-11-29T00:00:00+05:00");
const h = { "content-type": "application/json", referer: SITE };
const a = await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, { method: "POST", headers: h, body: JSON.stringify({ email: env.FB_EMAIL, password: env.FB_PASSWORD, returnSecureToken: true }) })).json();
if (!a.idToken) throw new Error("login failed");
const H = { ...h, authorization: "Bearer " + a.idToken };
const docs = [];
let page = "";
do {
  const j = await (await fetch(FS + "ops?pageSize=300" + (page ? "&pageToken=" + encodeURIComponent(page) : ""), { headers: H })).json();
  if (j.error) throw new Error(j.error.message);
  docs.push(...(j.documents || [])); page = j.nextPageToken || "";
} while (page);
const num = v => !v ? 0 : Number(v.integerValue ?? v.doubleValue ?? 0);
const str = v => (v && v.stringValue) || "";
const pick = docs.filter(d => { const f = d.fields || {}; const c = num(f.createdAt); return str(f.date) === DAY || (c >= FROM && c < TO); });
const byType = {}; for (const d of pick) { const t = str(d.fields.type); byType[t] = (byType[t] || 0) + 1; }
console.log(`Всего записей: ${docs.length}. За ${DAY}: ${pick.length} ${JSON.stringify(byType)}`);
if (DRY) { console.log("Проверка без изменений."); process.exit(0); }
if (!pick.length) { console.log("Удалять нечего."); process.exit(0); }
// Резервная копия
const id = "reset-" + DAY + "-" + Date.now();
const r = await (await fetch(FS + "backups?documentId=" + id, { method: "POST", headers: H, body: JSON.stringify({ fields: { createdAt: { integerValue: String(Date.now()) }, note: { stringValue: "Записи журнала за " + DAY + ", удалённые по просьбе владельца" }, json: { stringValue: JSON.stringify(pick) } } }) })).json();
if (r.error) throw new Error("Копия не сохранилась, ничего не удаляю: " + r.error.message);
console.log("Копия сохранена: backups/" + id);
for (let i = 0; i < pick.length; i += 400) {
  const writes = pick.slice(i, i + 400).map(d => ({ delete: d.name }));
  const w = await (await fetch(FS.replace(/documents\/$/, "documents:commit"), { method: "POST", headers: H, body: JSON.stringify({ writes }) })).json();
  if (w.error) throw new Error(w.error.message);
}
console.log("Удалено записей: " + pick.length);
