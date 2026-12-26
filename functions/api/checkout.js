// POST {plan, email, code?} -> {url} of a Stripe Checkout page for that plan.
import { stripe, priceIds, parseDiscount, json, fail, PLANS, currentSale } from "../_stripe.js";
import { codeAllowed } from "../_cloud.js";

const TRIAL_DAYS = 7;
// true if any Stripe customer with this email ever had a subscription (any status)
async function hadPlan(env, email) {
  const found = await stripe(env, "GET", "customers", { email, limit: 10 });
  for (const c of found.data || []) {
    const subs = await stripe(env, "GET", "subscriptions", { customer: c.id, status: "all", limit: 1 });
    if (subs.data && subs.data.length) return true;
  }
  return false;
}

export async function onRequestPost({ request, env }) {
  try {
    const b = await request.json().catch(() => ({}));
    const plan = String(b.plan || ""), email = String(b.email || "").trim().toLowerCase();
    if (!PLANS[plan] || PLANS[plan].classroom) return fail("Pick a plan first.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("Enter a real email address.");
    const ids = await priceIds(env);
    if (!ids[plan]) return fail("This plan isn't set up in Stripe yet.", 500);
    const origin = new URL(request.url).origin;
    const p = {
      mode: "subscription",
      managed_payments: { enabled: "false" }, // standard Stripe checkout; Managed Payments needs product tax codes
      line_items: { 0: { price: ids[plan], quantity: 1 } },
      customer_email: email,
      client_reference_id: email.slice(0, 200),
      metadata: { plan },
      subscription_data: { metadata: { plan } },
      success_url: origin + "/?paid={CHECKOUT_SESSION_ID}",
      cancel_url: origin + "/?unpaid=1#pricing",
    };
    if (b.code) {
      const d = await parseDiscount(b.code);
      if (!d) return fail("That discount code isn't right or has ended.");
      if (d.plans.indexOf(plan) < 0) return fail("That code doesn't work on this plan.");
      const al = await codeAllowed(env, d.code); // v68: only codes on the owner's list
      if (!al.ok) return fail(al.msg);
      const id = "ffk-" + d.code.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
      try { await stripe(env, "GET", "coupons/" + id); }
      catch (e) { if (e.status !== 404) throw e; await stripe(env, "POST", "coupons", { id, percent_off: d.pct, duration: "once", name: (d.pct + "% off " + d.code).slice(0, 40) }); }
      p.discounts = { 0: { coupon: id } };
      p.metadata.code = d.code;
      p.metadata.pct = d.pct;
    }
    // A sale coupon goes on unless a code already gives a bigger discount (Stripe takes one).
    const SALE = currentSale();
    const saleWins = SALE && !(p.metadata.code && p.metadata.pct > SALE.pct);
    if (saleWins) delete p.metadata.code; // the smaller code was not used, so the customer keeps it
    delete p.metadata.pct;
    // v240 (owner 2026-12-22): 7 days free for new families. A card is taken at checkout and nothing is charged
    // until day 8. Only for an email that never had a plan, and not when a discount code is used.
    // A sale still allows the free week (owner 2026-12-26 sale): the free week comes first, then the sale price.
    const trial = !p.metadata.code && !(await hadPlan(env, email));
    if (saleWins) {
      // With a free week, a "once" coupon would be spent on the $0 trial invoice, so that case uses a
      // 1-month repeating coupon: it covers the first paid invoice on day 8 (monthly or yearly) and nothing after.
      const id = trial ? SALE.id + "-fw" : SALE.id;
      const c = trial ? { duration: "repeating", duration_in_months: 1 } : { duration: "once" };
      try { await stripe(env, "GET", "coupons/" + id); }
      catch (e) { if (e.status !== 404) throw e; await stripe(env, "POST", "coupons", { id, percent_off: SALE.pct, ...c, name: SALE.name, redeem_by: Math.floor(SALE.end / 1000) }); }
      p.discounts = { 0: { coupon: id } };
      p.metadata.sale = id;
    }
    if (trial) {
      p.subscription_data.trial_period_days = TRIAL_DAYS;
      p.subscription_data.trial_settings = { end_behavior: { missing_payment_method: "cancel" } };
      p.payment_method_collection = "always";
      p.metadata.trial = String(TRIAL_DAYS);
    }
    let s;
    try { s = await stripe(env, "POST", "checkout/sessions", p); }
    catch (e) {
      if (!(trial && saleWins)) throw e;
      // Safety net: if Stripe ever refuses the free week together with the sale coupon, keep the sale and skip the free week.
      delete p.subscription_data.trial_period_days; delete p.subscription_data.trial_settings;
      delete p.payment_method_collection; delete p.metadata.trial;
      try { await stripe(env, "GET", "coupons/" + SALE.id); }
      catch (e2) { if (e2.status !== 404) throw e2; await stripe(env, "POST", "coupons", { id: SALE.id, percent_off: SALE.pct, duration: "once", name: SALE.name, redeem_by: Math.floor(SALE.end / 1000) }); }
      p.discounts = { 0: { coupon: SALE.id } }; p.metadata.sale = SALE.id;
      s = await stripe(env, "POST", "checkout/sessions", p);
      return json({ url: s.url, trial: false });
    }
    return json({ url: s.url, trial });
  } catch (e) { return fail(e.message || "Checkout failed.", 500); }
}
