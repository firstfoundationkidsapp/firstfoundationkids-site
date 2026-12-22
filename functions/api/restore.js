// v240: "Already paid? Get your plan on this device" without the database or email.
// POST {email, last4, exp:"MM/YY"} -> the plan + a token, like /api/verify, when the email has a live plan in Stripe
// and the card on that plan ends in those 4 digits with that expiry date. Wrong tries are counted on the Stripe
// customer (metadata), and after 6 wrong tries in an hour that email has to wait.
import { stripe, describe, makeToken, json, fail } from "../_stripe.js";

const HOUR = 3600000, MAX_FAILS = 6;

async function cardOf(env, sub, cus) {
  const pm = sub.default_payment_method || (cus.invoice_settings && cus.invoice_settings.default_payment_method);
  if (!pm) return null;
  const m = typeof pm === "string" ? await stripe(env, "GET", "payment_methods/" + pm) : pm;
  return m && m.card ? m.card : null;
}

export async function onRequestPost({ request, env }) {
  try {
    const b = await request.json().catch(() => ({}));
    const email = String(b.email || "").trim().toLowerCase();
    const last4 = String(b.last4 || "").replace(/\D/g, "");
    const ex = String(b.exp || "").replace(/[^\d/]/g, "").split("/");
    const mm = +ex[0], yy = +(ex[1] || 0) % 100;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("Type the email you used when you paid.");
    if (last4.length !== 4) return fail("Type the last 4 numbers of the card you paid with.");
    if (!(mm >= 1 && mm <= 12) || !ex[1]) return fail("Type the card's end date like 08/28.");
    const found = await stripe(env, "GET", "customers", { email, limit: 10 });
    const live = [];
    for (const c of found.data || []) {
      const subs = await stripe(env, "GET", "subscriptions", { customer: c.id, status: "all", limit: 10 });
      for (const s of subs.data || []) if (["active", "trialing", "past_due"].indexOf(s.status) >= 0) live.push({ c, s });
    }
    if (!live.length) return fail("We couldn't find a plan for that email. Check the spelling, or try the other email you might have used.", 404);
    const t = Date.now();
    for (const { c } of live) {
      const md = c.metadata || {};
      if (+md.ffk_rfail >= MAX_FAILS && t - (+md.ffk_rfail_at || 0) < HOUR) return fail("Too many tries. Please wait an hour, or email us and we'll help.", 429);
    }
    for (const { c, s } of live) {
      const card = await cardOf(env, s, c);
      if (card && card.last4 === last4 && card.exp_month === mm && card.exp_year % 100 === yy) {
        if (+(c.metadata || {}).ffk_rfail) await stripe(env, "POST", "customers/" + c.id, { metadata: { ffk_rfail: "", ffk_rfail_at: "" } });
        const d = await describe(env, s);
        return json({ ...d, email, name: c.name || "", customer: c.id, token: await makeToken(env, c.id) });
      }
    }
    for (const { c } of live) {
      const md = c.metadata || {}, old = t - (+md.ffk_rfail_at || 0) < HOUR ? +md.ffk_rfail || 0 : 0;
      await stripe(env, "POST", "customers/" + c.id, { metadata: { ffk_rfail: String(old + 1), ffk_rfail_at: String(t) } });
    }
    return fail("That card doesn't match the plan for this email. Check the last 4 numbers and the end date on the card.", 403);
  } catch (e) { return fail(e.message || "Could not check the plan.", 500); }
}
