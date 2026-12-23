// v270 Sales emails for the owner (2026-12-22, owner: "if we have any sales u should inform me by email").
// Stripe sends its events here (a webhook endpoint pointing at https://www.firstfoundationkids.com/api/sales-alert).
// No webhook secret is needed: the page never trusts the posted body. It reads the event id, fetches that event
// back from Stripe with STRIPE_SECRET_KEY, and only acts on what Stripe itself returns, so a fake post does nothing.
// Emails go out through Resend (RESEND_API_KEY, the same free key the forgot-password email uses) to
// SALES_EMAIL_TO, or firstfoundationkidsapp@gmail.com when that is not set.
//
// Emails (subject lines are worded so a free week can never look like money):
//   checkout.session.completed with $0 today   -> "New FREE WEEK sign-up (no money yet)"
//   invoice.paid with money                     -> "SALE: $9.99 paid" (new plan, first payment after the free week, or renewal)
//   customer.subscription.updated (cancel set) -> "Plan cancelled" (free week or paid plan, ends on date)
//   customer.subscription.deleted               -> "Plan ended"
//   charge.refunded                             -> "Refund"
// GET ?test=1 sends one sample email to the owner address only (at most once every 10 minutes), to check sending.
import { stripe, describe, json, fail } from "../_stripe.js";

const OWNER_TO = "firstfoundationkidsapp@gmail.com";
const NAMES = { monthly: "Monthly ($9.99/month)", yearly: "Yearly ($79.99/year)", family: "Family ($99.99/year)" };
const esc = (s) => String(s == null ? "" : s).replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]);
const money = (cents, cur) => (cur && cur.toLowerCase() !== "usd" ? cur.toUpperCase() + " " : "$") + (cents / 100).toFixed(2);
function day(sec) {
  if (!sec) return "";
  return new Date(sec * 1000).toLocaleDateString("en-CA", { timeZone: "America/Toronto", weekday: "short", year: "numeric", month: "short", day: "numeric" });
}
function when(sec) {
  return new Date(sec * 1000).toLocaleString("en-CA", { timeZone: "America/Toronto", dateStyle: "medium", timeStyle: "short" }) + " Toronto time";
}

async function sendMail(env, subject, lines, color) {
  if (!env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is missing");
  const rows = lines.filter(Boolean).map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#667">${esc(k)}</td><td style="padding:4px 0;font-weight:bold">${esc(v)}</td></tr>`).join("");
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;color:#223;max-width:560px">
<h2 style="color:${color};margin:0 0 12px">${esc(subject)}</h2><table style="border-collapse:collapse">${rows}</table>
<p style="font-size:13px;color:#889;margin-top:18px">Sent by your FirstFoundationkids website from Stripe. Full details are in your Stripe dashboard under Customers.</p></div>`;
  const text = subject + "\n\n" + lines.filter(Boolean).map(([k, v]) => k + ": " + v).join("\n");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ from: env.RESET_FROM || "FirstFoundationkids <hello@firstfoundationkids.com>", to: [env.SALES_EMAIL_TO || OWNER_TO], subject, html, text }),
  });
  if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error("Resend: " + (d.message || r.status)); }
}

async function planName(env, subId) {
  if (!subId) return { name: "", sub: null };
  const sub = await stripe(env, "GET", "subscriptions/" + subId);
  const d = await describe(env, sub).catch(() => ({}));
  return { name: NAMES[d.plan] || d.plan || "", sub };
}
async function customerEmail(env, id, fallback) {
  if (fallback) return fallback;
  if (!id) return "";
  const c = await stripe(env, "GET", "customers/" + id).catch(() => null);
  return (c && c.email) || "";
}

// Returns [subject, lines, color] or null for events that need no email.
async function build(env, ev) {
  const o = ev.data.object, at = ["Time", when(ev.created)];
  if (ev.type === "checkout.session.completed") {
    if (o.mode !== "subscription" || (o.amount_total || 0) > 0) return null; // paid sign-ups are emailed by invoice.paid
    const p = await planName(env, o.subscription);
    const end = p.sub && p.sub.trial_end;
    return ["New FREE WEEK sign-up (no money yet)", [
      ["Parent email", (o.customer_details && o.customer_details.email) || o.customer_email || ""],
      ["Plan picked", p.name], ["Paid today", "$0.00 (7-day free week)"],
      end ? ["First payment", day(end) + " if they don't cancel"] : null, at,
    ], "#2b7bd6"];
  }
  if (ev.type === "invoice.paid") {
    if (!(o.amount_paid > 0)) return null; // the $0 free-week invoice
    const subId = o.subscription || (o.parent && o.parent.subscription_details && o.parent.subscription_details.subscription);
    const p = await planName(env, subId);
    let kind = "Payment";
    if (o.billing_reason === "subscription_create") kind = "New plan, paid right away";
    else if (o.billing_reason === "subscription_cycle") {
      const te = p.sub && p.sub.trial_end, ps = o.period_start || (o.lines && o.lines.data[0] && o.lines.data[0].period && o.lines.data[0].period.start);
      kind = te && ps && Math.abs(ps - te) < 2 * 86400 ? "First payment after the free week" : "Renewal";
    }
    return ["SALE: " + money(o.amount_paid, o.currency) + " paid", [
      ["What", kind], ["Parent email", o.customer_email || (await customerEmail(env, o.customer))],
      ["Plan", p.name], ["Amount", money(o.amount_paid, o.currency)],
      p.sub ? ["Next payment", day(p.sub.items && p.sub.items.data[0] && p.sub.items.data[0].current_period_end || p.sub.current_period_end)] : null, at,
    ], "#2a9d4b"];
  }
  if (ev.type === "customer.subscription.updated") {
    const prev = (ev.data.previous_attributes) || {};
    const nowCancel = o.cancel_at_period_end || !!o.cancel_at;
    const wasCancel = "cancel_at_period_end" in prev ? prev.cancel_at_period_end : ("cancel_at" in prev ? !!prev.cancel_at : nowCancel);
    if (!nowCancel || wasCancel) return null;
    const d = await describe(env, o).catch(() => ({}));
    const trial = o.status === "trialing";
    return [trial ? "Free week cancelled (no money)" : "Plan cancelled", [
      ["Parent email", await customerEmail(env, o.customer)], ["Plan", NAMES[d.plan] || d.plan || ""],
      ["Access ends", day(o.cancel_at || (d.renews ? Math.floor(d.renews / 1000) : 0))], trial ? ["Charged", "Nothing, they cancelled in the free week"] : null, at,
    ], "#c77700"];
  }
  if (ev.type === "customer.subscription.deleted") {
    const d = await describe(env, o).catch(() => ({}));
    return ["Plan ended", [["Parent email", await customerEmail(env, o.customer)], ["Plan", NAMES[d.plan] || d.plan || ""], ["Status", o.status], at], "#8a8f98"];
  }
  if (ev.type === "charge.refunded") {
    return ["Refund: " + money(o.amount_refunded, o.currency), [
      ["Parent email", (o.billing_details && o.billing_details.email) || (await customerEmail(env, o.customer))],
      ["Refunded", money(o.amount_refunded, o.currency) + " of " + money(o.amount, o.currency)], at,
    ], "#c0392b"];
  }
  return null;
}

export async function onRequestPost({ request, env }) {
  const b = await request.json().catch(() => null);
  const id = b && typeof b.id === "string" && /^evt_[A-Za-z0-9]+$/.test(b.id) ? b.id : null;
  if (!id) return fail("Not a Stripe event.", 400);
  let ev;
  try { ev = await stripe(env, "GET", "events/" + id); } // the real event, straight from Stripe
  catch (e) { return fail("Unknown event.", e.status === 404 ? 400 : 500); }
  try {
    const m = await build(env, ev);
    if (!m) return json({ ok: true, skipped: ev.type });
    await sendMail(env, m[0], m[1], m[2]);
    return json({ ok: true, sent: ev.type });
  } catch (e) { return fail(e.message || "Could not send.", 500); } // Stripe tries again later
}

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  if (u.searchParams.get("test") !== "1") return json({ ok: true, mail: !!env.RESEND_API_KEY, key: !!env.STRIPE_SECRET_KEY });
  const cache = caches.default, k = new Request(u.origin + "/__sales-alert-test-lock");
  if (await cache.match(k)) return json({ ok: true, sent: false, note: "A test email was sent in the last 10 minutes." });
  try {
    await sendMail(env, "TEST: sales emails are working", [
      ["What this is", "A test from your website. No sale happened."],
      ["You will get", "FREE WEEK sign-ups (no money), SALES with the amount paid, cancellations and refunds"],
      ["Time", when(Math.floor(Date.now() / 1000))],
    ], "#6b4fd6");
  } catch (e) { return fail(e.message, 500); }
  await cache.put(k, new Response("1", { headers: { "cache-control": "max-age=600" } }));
  return json({ ok: true, sent: true });
}
