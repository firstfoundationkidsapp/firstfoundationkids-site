// v68 parent accounts. POST {action, ...}. GET answers {cloud:true|false} so the page knows if the database is set up.
//  signup  {email, name, pw, consent:true, kids, active, stripe?:{customer, token}, gift?}  -> {tok, account, progress}
//  login   {email, pw}                                    -> {tok, account, progress}
//  me      {tok}                                          -> {account, progress}
//  sync    {tok, account?:{name, kids, active}, progress?:{kidId:{data, updated}}, events?:[...]} -> {account, progress}
//  link    {tok, customer, token}                         -> {account}   (a Stripe plan bought on this device)
//  setpw   {tok | email+grant, pw}                        -> {tok}       (new password; other devices sign out)
//  delete  {tok}                                          -> {ok}        (account, children, progress and learning record)
import { db, noCloud, json, fail, now, cleanEmail, okEmail, hashPw, checkPw, isOwnerEmail, ownerPwOk, OWNER_EMAIL, makeSession, authed,
  getAcct, cleanKids, kidsOf, refreshPlan, view, progressOf, mergeProg, redeemGift, checkToken, checkGrant } from "../_cloud.js";

const CONSENT_VER = "2.0";
const MAX_EVENTS = 400;

async function out(env, D, r, extra) {
  r = await refreshPlan(env, D, r);
  const o = { cloud: true, account: await view(env, r), ...(extra || {}) };
  if (D && r && !r.stateless) o.progress = await progressOf(D, r.email);
  return json(o);
}

async function ownerLogin(env, D, pw) {
  if (!(await ownerPwOk(env, pw))) return null;
  let r = D ? await getAcct(D, OWNER_EMAIL) : null;
  if (D && !r) {
    const t = now(), kid = JSON.stringify([{ id: "owner1", name: "Owner", age: "4-5" }]);
    await D.prepare("INSERT INTO accounts (email, name, owner, kids, active, consent_at, consent_ver, created, updated) VALUES (?, 'Owner', 1, ?, 'owner1', ?, ?, ?, ?)")
      .bind(OWNER_EMAIL, kid, t, CONSENT_VER, t, t).run();
    r = await getAcct(D, OWNER_EMAIL);
  }
  return r || { email: OWNER_EMAIL, owner: 1, pw_ver: 0, stateless: true, kids: "[]" };
}

async function linkStripe(env, D, r, s) {
  if (!s || !s.customer || !(await checkToken(env, s.customer, s.token))) return false;
  r.customer = s.customer; r.checked = 0;
  await D.prepare("UPDATE accounts SET customer = ?, checked = 0, updated = ? WHERE email = ?").bind(s.customer, now(), r.email).run();
  await refreshPlan(env, D, r, true);
  return true;
}

async function saveProgress(D, r, prog) {
  if (!prog || typeof prog !== "object") return;
  const ids = {}; kidsOf(r).forEach((k) => (ids[k.id] = 1));
  for (const [kid, p] of Object.entries(prog).slice(0, 4)) {
    if (!ids[kid] || !p || typeof p.data !== "object") continue;
    let s = JSON.stringify(p.data); if (s.length > 900000) continue; // too big to keep; the device copy stays
    const old = await D.prepare("SELECT data, updated FROM progress WHERE email = ? AND kid = ?").bind(r.email, kid).first();
    let data = p.data, upd = +p.updated || now();
    if (old) { try { data = mergeProg(JSON.parse(old.data), p.data, upd >= old.updated); } catch (e) {} upd = Math.max(upd, old.updated || 0); }
    s = JSON.stringify(data); if (s.length > 900000) continue;
    await D.prepare("INSERT INTO progress (email, kid, data, updated) VALUES (?, ?, ?, ?) ON CONFLICT(email, kid) DO UPDATE SET data = excluded.data, updated = excluded.updated")
      .bind(r.email, kid, s, upd).run();
  }
}

const n = (x, lo, hi) => { x = Math.round(+x || 0); return Math.max(lo, Math.min(hi, x)); };
const str = (x, len) => String(x == null ? "" : x).slice(0, len);
async function saveEvents(D, r, evs) {
  if (!Array.isArray(evs) || !evs.length) return 0;
  const ids = {}; kidsOf(r).forEach((k) => (ids[k.id] = 1));
  const st = D.prepare(`INSERT OR IGNORE INTO events (email, kid, at, kind, game, band, level, round, skill, area, ok, first, tries, ms, skipped, stars, eid, tag, hint)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const rows = [];
  evs.slice(0, MAX_EVENTS).forEach((e) => {
    if (!e || !ids[e.kid] || !e.id) return;
    rows.push(st.bind(r.email, str(e.kid, 24), n(e.at, 0, now() + 60000), e.k === "game" ? "game" : "q", str(e.g, 40), n(e.b, 0, 9), n(e.l, 0, 99), n(e.r, 0, 99),
      str(e.sk, 60), str(e.ar, 30), e.ok ? 1 : 0, e.f ? 1 : 0, n(e.n, 0, 99), n(e.ms, 0, 3600000), e.s ? 1 : 0, n(e.st, 0, 9), str(e.id, 40), str(e.tg, 40), e.h ? 1 : 0));
  });
  for (let i = 0; i < rows.length; i += 50) await D.batch(rows.slice(i, i + 50));
  return rows.length;
}

export async function onRequestGet({ env }) {
  return json({ cloud: !!env.DB });
}

export async function onRequestPost({ request, env }) {
  try {
    const b = await request.json().catch(() => ({}));
    const act = String(b.action || "");
    const D = await db(env);

    if (act === "login") {
      const email = cleanEmail(b.email), pw = String(b.pw || "");
      if (isOwnerEmail(email)) {
        const r = await ownerLogin(env, D, pw);
        if (!r) return fail("That email and password don't match an account.", 401);
        return out(env, D, r, { tok: await makeSession(env, OWNER_EMAIL, r.pw_ver || 0) });
      }
      if (!D) return noCloud();
      const r = await getAcct(D, email);
      if (!r || !r.pw) return fail("That email and password don't match an account.", 401);
      if (r.lock_until && r.lock_until > now()) return fail("Too many tries. Please wait 15 minutes, or tap Forgot your password.", 429);
      if (!(await checkPw(pw, r.pw))) {
        const f = (r.fails || 0) + 1;
        await D.prepare("UPDATE accounts SET fails = ?, lock_until = ? WHERE email = ?").bind(f >= 8 ? 0 : f, f >= 8 ? now() + 15 * 60000 : 0, email).run();
        return fail("That email and password don't match an account.", 401);
      }
      await D.prepare("UPDATE accounts SET fails = 0, lock_until = 0, last_login = ? WHERE email = ?").bind(now(), email).run();
      return out(env, D, r, { tok: await makeSession(env, email, r.pw_ver || 0) });
    }

    if (!D) return noCloud();

    if (act === "signup") {
      const email = cleanEmail(b.email), pw = String(b.pw || ""), name = String(b.name || "").replace(/[<>]/g, "").trim().slice(0, 60);
      if (!okEmail(email) || isOwnerEmail(email)) return fail("Enter a real email address.");
      if (pw.length < 8) return fail("Use a password with at least 8 characters.");
      if (b.consent !== true) return fail("Please tick the box to agree as the parent or guardian.");
      const old = await getAcct(D, email);
      if (old) {
        if (old.pw && (await checkPw(pw, old.pw))) {
          if (b.stripe) await linkStripe(env, D, old, b.stripe);
          return out(env, D, old, { tok: await makeSession(env, email, old.pw_ver || 0), existed: true });
        }
        return fail("That email already has an account. Sign in instead, or tap Forgot your password.", 409);
      }
      const kids = cleanKids(b.kids, 4), t = now();
      if (!kids.length) return fail("Add your child's first name.");
      const active = kids.some((k) => k.id === b.active) ? b.active : kids[0].id;
      await D.prepare(`INSERT INTO accounts (email, name, pw, pw_ver, kids, active, consent_at, consent_ver, created, updated, last_login)
        VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)`).bind(email, name || "Grown-up", await hashPw(pw), JSON.stringify(kids), active, t, CONSENT_VER, t, t, t).run();
      const r = await getAcct(D, email);
      if (b.stripe) await linkStripe(env, D, r, b.stripe);
      if (b.gift) { const e = await redeemGift(env, D, r, b.gift); if (e) { await D.prepare("DELETE FROM accounts WHERE email = ?").bind(email).run(); return fail(e); } }
      if (b.giftSoft) await redeemGift(env, D, r, b.giftSoft); // a gift used on this device before accounts were saved: kept if the code is still good
      if (b.progress) await saveProgress(D, r, b.progress);
      if (b.events) await saveEvents(D, r, b.events);
      return out(env, D, r, { tok: await makeSession(env, email, 0), created: true });
    }

    if (act === "setpw" && b.grant) {
      const email = cleanEmail(b.email), pw = String(b.pw || "");
      if (!(await checkGrant(env, email, b.grant))) return fail("This reset has ended. Ask for a new link.", 403);
      if (pw.length < 8) return fail("Use a password with at least 8 characters.");
      const r = await getAcct(D, email);
      if (!r) return json({ cloud: true, none: true });
      const v = (r.pw_ver || 0) + 1;
      await D.prepare("UPDATE accounts SET pw = ?, pw_ver = ?, fails = 0, lock_until = 0, updated = ? WHERE email = ?").bind(await hashPw(pw), v, now(), email).run();
      r.pw_ver = v;
      return out(env, D, r, { tok: await makeSession(env, email, v) });
    }

    const r = await authed(env, D, b.tok);
    if (!r) return fail("Please sign in again.", 401);

    if (act === "me") return out(env, D, r);

    if (act === "sync") {
      if (b.account && !r.stateless && (+b.account.at || 0) >= (r.acct_t || 0)) { // older changes from another device don't undo newer ones
        const kids = cleanKids(b.account.kids, 4);
        if (kids.length) {
          const active = kids.some((k) => k.id === b.account.active) ? b.account.active : kids[0].id;
          const name = String(b.account.name || r.name || "").replace(/[<>]/g, "").trim().slice(0, 60) || r.name;
          await D.prepare("UPDATE accounts SET kids = ?, active = ?, name = ?, acct_t = ?, updated = ? WHERE email = ?").bind(JSON.stringify(kids), active, name, Math.min(+b.account.at || now(), now()), now(), r.email).run();
          r.kids = JSON.stringify(kids); r.active = active; r.name = name;
          const keep = new Set(kids.map((k) => k.id));
          const gone = (await D.prepare("SELECT kid FROM progress WHERE email = ?").bind(r.email).all()).results.map((x) => x.kid).filter((k) => !keep.has(k));
          for (const k of gone) await D.batch([D.prepare("DELETE FROM progress WHERE email = ? AND kid = ?").bind(r.email, k), D.prepare("DELETE FROM events WHERE email = ? AND kid = ?").bind(r.email, k)]);
        }
      }
      if (!r.stateless) { await saveProgress(D, r, b.progress); }
      const saved = r.stateless ? 0 : await saveEvents(D, r, b.events);
      return out(env, D, r, { saved });
    }

    if (act === "link") {
      if (!(await linkStripe(env, D, r, { customer: b.customer, token: b.token }))) return fail("Not allowed.", 403);
      return out(env, D, r);
    }

    if (act === "setpw") {
      const pw = String(b.pw || "");
      if (r.owner) return fail("The owner password is set in Cloudflare.", 400);
      if (pw.length < 8) return fail("Use a password with at least 8 characters.");
      const v = (r.pw_ver || 0) + 1;
      await D.prepare("UPDATE accounts SET pw = ?, pw_ver = ?, updated = ? WHERE email = ?").bind(await hashPw(pw), v, now(), r.email).run();
      r.pw_ver = v;
      return json({ cloud: true, tok: await makeSession(env, r.email, v) });
    }

    if (act === "delete") {
      if (r.owner) return fail("The owner account can't be deleted here.");
      await D.batch([
        D.prepare("DELETE FROM events WHERE email = ?").bind(r.email),
        D.prepare("DELETE FROM progress WHERE email = ?").bind(r.email),
        D.prepare("DELETE FROM accounts WHERE email = ?").bind(r.email),
      ]);
      return json({ cloud: true, ok: true });
    }

    return fail("Unknown request.");
  } catch (e) { return fail(e.message || "Something went wrong. Please try again.", 500); }
}
