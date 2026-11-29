// v68 codes checked on the server.
//  check   {code}                -> {ok, kind, pct?, plans?, plan?, months?}   (is this code real and switched on?)
//  redeem  {tok, code}           -> {account}                                  (a gift code gives free time to a signed-in account)
//  sync    {tok (owner), codes}  -> {ok, n}                                    (the owner's list of codes; only these work afterwards)
import { db, json, fail, now, authed, parseCode, codeAllowed, redeemGift, normCode, meta, refreshPlan, view } from "../_cloud.js";

export async function onRequestPost({ request, env }) {
  try {
    const b = await request.json().catch(() => ({}));
    const act = String(b.action || "");
    if (act === "check") {
      const c = await parseCode(b.code);
      if (!c) return json({ ok: false, error: "That code isn't right. Check the spelling and try again." });
      if (c.ended) return json({ ok: false, error: "Sorry, that code has ended." });
      const al = await codeAllowed(env, c.code);
      if (!al.ok) return json({ ok: false, error: al.msg });
      return json({ ok: true, ...c });
    }
    const D = await db(env);
    if (!D) return json({ cloud: false });
    const r = await authed(env, D, b.tok);
    if (!r) return fail("Please sign in again.", 401);
    if (act === "redeem") {
      if (r.stateless) return fail("Please sign in again.", 401);
      const e = await redeemGift(env, D, r, b.code);
      if (e) return fail(e);
      return json({ cloud: true, account: await view(env, await refreshPlan(env, D, r)) });
    }
    if (act === "sync") {
      if (!r.owner) return fail("Not allowed.", 403);
      const list = Array.isArray(b.codes) ? b.codes.slice(0, 2000) : [];
      const t = now(), st = D.prepare(`INSERT INTO codes (code, kind, data, off, created, updated) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(code) DO UPDATE SET kind = excluded.kind, data = excluded.data, off = excluded.off, updated = excluded.updated`);
      const rows = [];
      for (const x of list) {
        const code = normCode(x && x.code); if (!code) continue;
        const c = await parseCode(code); if (!c || c.ended) { if (c && c.ended) rows.push(st.bind(code, "ended", "{}", 1, t, t)); continue; }
        rows.push(st.bind(code, c.kind, JSON.stringify({ note: String(x.note || "").slice(0, 200), at: +x.at || t }), x.off ? 1 : 0, +x.at || t, t));
      }
      const gone = Array.isArray(b.gone) ? b.gone.slice(0, 2000).map(normCode).filter(Boolean) : [];
      gone.forEach((code) => rows.push(D.prepare("UPDATE codes SET off = 1, updated = ? WHERE code = ?").bind(t, code)));
      for (let i = 0; i < rows.length; i += 50) await D.batch(rows.slice(i, i + 50));
      await meta(D, "codes_synced", "1");
      return json({ cloud: true, ok: true, n: rows.length });
    }
    return fail("Unknown request.");
  } catch (e) { return fail(e.message || "Something went wrong. Please try again.", 500); }
}
