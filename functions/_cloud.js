// v68 Phase 0: parent accounts, cloud-saved child progress, the learning record and server-checked codes.
// Storage: a Cloudflare D1 database bound to this Pages project as `DB`. The tables are made on first use, so the only
// setup step is creating the database and adding the binding. Without `DB` every route answers {cloud:false} and the
// site keeps working exactly as before (accounts on the device only).
// Optional secrets: SESSION_SECRET (signs sign-in tokens; falls back to a key derived from STRIPE_SECRET_KEY),
// OWNER_HASH (sha256 of "<salt>:<owner password>" to replace the built-in owner check).
import { stripe, describe, makeToken, checkToken, json, fail, PLANS } from "./_stripe.js";

export { json, fail };
const enc = (s) => new TextEncoder().encode(s);
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const now = () => Date.now();
const DAY = 86400000;

export function cleanEmail(e) { return String(e || "").trim().toLowerCase().slice(0, 200); }
export function okEmail(e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e); }
export async function sha256hex(s) { return hex(await crypto.subtle.digest("SHA-256", enc(s))); }
export async function hmacHex(key, msg) {
  const k = await crypto.subtle.importKey("raw", enc(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc(msg)));
}
export function same(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
function rnd(n) { const a = new Uint8Array(n || 16); crypto.getRandomValues(a); return hex(a); }
function secret(env) { return env.SESSION_SECRET || "ffk-session:" + (env.STRIPE_SECRET_KEY || "no-key"); }

/* ---------- passwords: PBKDF2-SHA256, 100,000 rounds (the most Workers allow) ---------- */
export async function hashPw(pw, salt) {
  salt = salt || rnd(16);
  const k = await crypto.subtle.importKey("raw", enc(String(pw)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc(salt), iterations: 100000 }, k, 256);
  return "pbkdf2$100000$" + salt + "$" + hex(bits);
}
export async function checkPw(pw, stored) {
  const p = String(stored || "").split("$");
  if (p[0] !== "pbkdf2" || p.length !== 4) return false;
  return same(await hashPw(pw, p[2]), stored);
}

/* ---------- the owner: same check the page used to do, now only on the server ---------- */
const OWNER_EMAIL = "owner@firstfoundationkids.com";
const OWNER_SALT = "2c9c28af99c0fdb3";
const OWNER_LEGACY = "3358804bb5f3202e16567b3aa7f89535af4677a8259e854001728311e871b196";
export function isOwnerEmail(e) { e = String(e || "").toLowerCase().replace(/\s+/g, ""); return e === OWNER_EMAIL || e === "owner"; }
export async function ownerPwOk(env, pw) {
  const k = String(pw || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return same(await sha256hex(OWNER_SALT + ":" + k), env.OWNER_HASH || OWNER_LEGACY);
}
export { OWNER_EMAIL };

/* ---------- sign-in tokens: email.version.expiry.signature, good for 180 days ---------- */
export async function makeSession(env, email, ver) {
  const exp = now() + 180 * DAY, body = btoa(unescape(encodeURIComponent(email))).replace(/=+$/, "") + "." + (ver || 0) + "." + exp;
  return body + "." + (await hmacHex(secret(env), "ffk-sess:" + body));
}
export async function readSession(env, tok) {
  const p = String(tok || "").split(".");
  if (p.length !== 4 || !/^\d+$/.test(p[1]) || !/^\d+$/.test(p[2]) || +p[2] < now()) return null;
  const body = p.slice(0, 3).join(".");
  if (!same(await hmacHex(secret(env), "ffk-sess:" + body), p[3])) return null;
  let email; try { email = decodeURIComponent(escape(atob(p[0]))); } catch (e) { return null; }
  return { email, ver: +p[1] };
}
// A short grant (15 minutes) that a password-reset link hands to the page so it can set the new password here too.
export async function makeGrant(env, email) { const exp = now() + 15 * 60000; return exp + "." + (await hmacHex(secret(env), "ffk-grant:" + email + ":" + exp)); }
export async function checkGrant(env, email, g) { const p = String(g || "").split("."); return p.length === 2 && +p[0] > now() && same(await hmacHex(secret(env), "ffk-grant:" + email + ":" + p[0]), p[1]); }

/* ---------- database ---------- */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS accounts (email TEXT PRIMARY KEY, name TEXT, pw TEXT, pw_ver INTEGER DEFAULT 0, owner INTEGER DEFAULT 0,
    kids TEXT, active TEXT, customer TEXT, plan TEXT, status TEXT, renews INTEGER DEFAULT 0, gift TEXT, checked INTEGER DEFAULT 0,
    consent_at INTEGER, consent_ver TEXT, acct_t INTEGER DEFAULT 0, created INTEGER, updated INTEGER, last_login INTEGER, fails INTEGER DEFAULT 0, lock_until INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS progress (email TEXT, kid TEXT, data TEXT, updated INTEGER, PRIMARY KEY (email, kid))`,
  `CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT, kid TEXT, at INTEGER, kind TEXT, game TEXT, band INTEGER,
    level INTEGER, round INTEGER, skill TEXT, area TEXT, ok INTEGER, first INTEGER, tries INTEGER, ms INTEGER, skipped INTEGER, stars INTEGER, eid TEXT, tag TEXT, hint INTEGER)`,
  `CREATE INDEX IF NOT EXISTS events_kid ON events (email, kid, at)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS events_eid ON events (email, eid)`,
  `CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, kind TEXT, data TEXT, off INTEGER DEFAULT 0, created INTEGER, updated INTEGER)`,
  `CREATE TABLE IF NOT EXISTS redemptions (code TEXT, email TEXT, at INTEGER, PRIMARY KEY (code, email))`,
  `CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`,
];
let ready = false;
export async function db(env) {
  if (!env.DB) return null;
  if (!ready) { await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s))); ready = true; }
  return env.DB;
}
export const noCloud = () => json({ cloud: false });

export async function getAcct(D, email) { return await D.prepare("SELECT * FROM accounts WHERE email = ?").bind(email).first(); }
export async function meta(D, k, v) {
  if (v === undefined) { const r = await D.prepare("SELECT v FROM meta WHERE k = ?").bind(k).first(); return r ? r.v : null; }
  await D.prepare("INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(k, String(v)).run();
}
// The signed-in account for a request, or null. The token's version must match, so a new password signs out other devices.
export async function authed(env, D, tok) {
  const s = await readSession(env, tok); if (!s) return null;
  if (isOwnerEmail(s.email) && s.ver === 0) { const r = D ? await getAcct(D, OWNER_EMAIL) : null; return r || { email: OWNER_EMAIL, owner: 1, pw_ver: 0, stateless: true }; }
  if (!D) return null;
  const r = await getAcct(D, s.email);
  if (!r || (r.pw_ver || 0) !== s.ver) return null;
  return r;
}

/* ---------- children: first name (or nickname) and age group only ---------- */
const AGES = ["2-3", "3-4", "4-5", "5-6", "6-7", "7-8", "8-10"];
export function cleanKids(kids, max) {
  const out = [], seen = {};
  (Array.isArray(kids) ? kids : []).forEach((k) => {
    if (!k || out.length >= (max || 4)) return;
    const id = String(k.id || "").replace(/[^a-z0-9]/gi, "").slice(0, 24), name = String(k.name || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 24);
    if (!id || !name || seen[id]) return; seen[id] = 1;
    out.push({ id, name, age: AGES.indexOf(k.age) >= 0 ? k.age : "4-5" });
  });
  return out;
}
export function kidsOf(r) { try { const k = JSON.parse(r.kids || "[]"); return Array.isArray(k) ? k : []; } catch (e) { return []; } }

/* ---------- the plan: Stripe for paid plans, the database for gifts, always Family for the owner ---------- */
export async function refreshPlan(env, D, r, force) {
  if (!r || r.owner) return r;
  if (r.customer && env.STRIPE_SECRET_KEY && (force || !r.checked || now() - r.checked > 6 * 3600000)) {
    try {
      const list = await stripe(env, "GET", "subscriptions", { customer: r.customer, status: "all", limit: 10 });
      const rank = { active: 0, trialing: 1, past_due: 2 };
      const sub = list.data.slice().sort((a, c) => (rank[a.status] ?? 9) - (rank[c.status] ?? 9) || c.created - a.created)[0];
      const d = sub ? await describe(env, sub) : null;
      const giftLive = r.status === "gift" && r.renews > now();
      if (d && (d.status !== "ended" || !giftLive)) { r.plan = d.plan; r.status = d.status; r.renews = d.renews; }
      r.checked = now();
      await D.prepare("UPDATE accounts SET plan = ?, status = ?, renews = ?, checked = ? WHERE email = ?").bind(r.plan, r.status, r.renews || 0, r.checked, r.email).run();
    } catch (e) { /* Stripe down: keep what we had */ }
  }
  return r;
}
// What the page gets back about an account. Never the password.
export async function view(env, r) {
  if (!r) return null;
  const out = { email: r.email, name: r.name || "", owner: !!r.owner, kids: kidsOf(r), active: r.active || "", plan: r.plan || null, status: r.status || null, renews: r.renews || 0, consent: r.consent_at || 0, consentVer: r.consent_ver || "" };
  if (r.owner) { out.plan = "family"; out.status = "active"; out.renews = now() + 100 * 365 * DAY; out.name = r.name || "Owner"; }
  if (r.gift) { try { out.gift = JSON.parse(r.gift); } catch (e) {} }
  if (r.customer && env.STRIPE_SECRET_KEY) out.stripe = { customer: r.customer, token: await makeToken(env, r.customer) };
  return out;
}
export async function progressOf(D, email) {
  const rs = await D.prepare("SELECT kid, data, updated FROM progress WHERE email = ?").bind(email).all();
  const out = {}; (rs.results || []).forEach((x) => { try { out[x.kid] = { data: JSON.parse(x.data), updated: x.updated }; } catch (e) {} }); return out;
}

/* ---------- merging two copies of a child's progress: nothing earned is ever lost ---------- */
const ATOMIC = { band: 1, day: 1, streak: 1, trial: 1, wear: 1, welcomed: 1, cbMode: 1, _t: 1 };
function isObj(o) { return !!o && typeof o === "object" && !Array.isArray(o); }
export function mergeProg(a, b, bNewer, depth) {
  if (!isObj(a)) return b; if (!isObj(b)) return a;
  const out = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k], y = b[k];
    if (!(k in a)) { out[k] = y; continue; }
    if (!(k in b)) { out[k] = x; continue; }
    if (ATOMIC[k]) { out[k] = bNewer ? y : x; continue; }
    if (typeof x === "number" && typeof y === "number") out[k] = Math.max(x, y);
    else if (isObj(x) && isObj(y) && (depth || 0) < 6) out[k] = mergeProg(x, y, bNewer, (depth || 0) + 1);
    else if (Array.isArray(x) && Array.isArray(y) && x.concat(y).every((v) => v === null || typeof v !== "object")) out[k] = [...new Set(x.concat(y))];
    else out[k] = bNewer ? y : x;
  }
  return out;
}

/* ---------- codes: the page's signed codes, allowed only when the owner's list has them ---------- */
const CODE_KEY = "ffk:7Hq2wP9z:codes:v1";
const CB32 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const L2P = { M: "monthly", Y: "yearly", F: "family" };
export function normCode(raw) { return String(raw || "").toUpperCase().replace(/\s+/g, "-").replace(/[^A-Z0-9-]/g, "").replace(/-+/g, "-").replace(/^-|-$/g, ""); }
export async function parseCode(raw) {
  const code = normCode(raw), parts = code.split("-");
  if (parts.length < 3 || parts.length > 4) return null;
  const body = parts.slice(0, -1).join("-"), h = await sha256hex(CODE_KEY + ":" + body);
  let sig = ""; for (let i = 0; i < 5; i++) sig += CB32.charAt(parseInt(h.substr(i * 2, 2), 16) % 32);
  if (parts[parts.length - 1] !== sig) return null;
  let until = 0;
  if (parts.length === 4) { const u = /^U(\d\d)(\d\d)(\d\d)$/.exec(parts[2]); if (!u) return null; until = Date.UTC(2000 + +u[1], +u[2] - 1, +u[3], 23, 59, 59) + 14 * 3600000; if (now() > until) return { code, ended: true }; }
  let m;
  if ((m = /^D(\d{1,3})([MYF]{0,3})$/.exec(parts[1])) && +m[1] >= 1 && +m[1] <= 100) return { code, kind: "discount", pct: +m[1], plans: m[2] ? m[2].split("").map((x) => L2P[x]) : ["monthly", "yearly", "family"], until };
  if ((m = /^G([MYF])(\d{1,2}|L)$/.exec(parts[1]))) { const months = m[2] === "L" ? 0 : +m[2]; if (m[2] !== "L" && months < 1) return null; return { code, kind: "gift", plan: L2P[m[1]], months, until }; }
  return null;
}
// Once the owner has saved their code list to the server, only codes on that list (and not switched off) work.
export async function codeAllowed(env, code) {
  const D = await db(env).catch(() => null);
  if (!D) return { ok: true, legacy: true };
  if ((await meta(D, "codes_synced")) !== "1") return { ok: true, legacy: true };
  const row = await D.prepare("SELECT off FROM codes WHERE code = ?").bind(code).first();
  if (!row) return { ok: false, msg: "That code isn't right. Check the spelling and try again." };
  if (row.off) return { ok: false, msg: "Sorry, that code has been switched off." };
  return { ok: true };
}
export function addMonths(t, n) { const d = new Date(t); d.setUTCMonth(d.getUTCMonth() + n); return d.getTime(); }
// Gives a gift code to an account: checks the code, one use per account, then saves the free time.
export async function redeemGift(env, D, r, raw) {
  const c = await parseCode(raw);
  if (!c) return "That code isn't right. Check the spelling and try again.";
  if (c.ended) return "Sorry, that code has ended.";
  if (c.kind !== "gift") return "That's a discount code. Use it when you choose a plan.";
  const al = await codeAllowed(env, c.code); if (!al.ok) return al.msg;
  const used = await D.prepare("SELECT 1 FROM redemptions WHERE code = ? AND email = ?").bind(c.code, r.email).first();
  if (used) return "This account has already used that code.";
  if (r.status === "active" && r.customer) return "You already have a paid plan, so a gift code isn't needed.";
  const t = now(), renews = c.months ? addMonths(Math.max(t, r.status === "gift" ? r.renews || 0 : 0), c.months) : t + 100 * 365 * DAY;
  const gift = JSON.stringify({ code: c.code, months: c.months, at: t });
  await D.batch([
    D.prepare("INSERT INTO redemptions (code, email, at) VALUES (?, ?, ?)").bind(c.code, r.email, t),
    D.prepare("UPDATE accounts SET plan = ?, status = 'gift', renews = ?, gift = ?, updated = ? WHERE email = ?").bind(c.plan, renews, gift, t, r.email),
  ]);
  r.plan = c.plan; r.status = "gift"; r.renews = renews; r.gift = gift;
  return null;
}
export { checkToken, PLANS, stripe };
