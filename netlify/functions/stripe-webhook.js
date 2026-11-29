// Stripe webhook: makes the "4 monthly payments" plans stop by themselves after the 4th payment.
// When a coaching subscription is bought through checkout.js, this sets the subscription to cancel just after
// the last payment, so nobody has to remember to stop it. (Group stays rolling: months = 0, so it's left alone.)
// Setup:
//   1. Stripe → Developers → Webhooks → Add endpoint
//      URL: https://app.colourmeneurospicy.com.au/.netlify/functions/stripe-webhook
//      Event: checkout.session.completed
//   2. Copy its "Signing secret" (whsec_…) into Netlify as STRIPE_WEBHOOK_SECRET.
//   Uses STRIPE_CHECKOUT_KEY (see checkout.js) to update the subscription.
const crypto = require('crypto');

function verify(raw, header, secret) {
  const parts = {}; String(header || '').split(',').forEach(p => { const i = p.indexOf('='); if (i > 0) (parts[p.slice(0, i)] = parts[p.slice(0, i)] || []).push(p.slice(i + 1)); });
  const t = (parts.t || [])[0]; if (!t) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
  const want = crypto.createHmac('sha256', secret).update(t + '.' + raw, 'utf8').digest('hex');
  return (parts.v1 || []).some(sig => sig.length === want.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want)));
}
// the moment just after the last payment: start + (months - 1) months, plus a day
function cancelAt(startSec, months) {
  const d = new Date(startSec * 1000); d.setUTCMonth(d.getUTCMonth() + months - 1); d.setUTCDate(d.getUTCDate() + 1);
  return Math.floor(d.getTime() / 1000);
}

exports.handler = async (event) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET, key = process.env.STRIPE_CHECKOUT_KEY;
  if (!secret || !key) return { statusCode: 200, body: 'not set up' };
  const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : (event.body || '');
  if (!verify(raw, event.headers['stripe-signature'], secret)) return { statusCode: 400, body: 'bad signature' };
  let ev; try { ev = JSON.parse(raw); } catch (e) { return { statusCode: 400, body: 'bad body' }; }
  if (ev.type !== 'checkout.session.completed') return { statusCode: 200, body: 'ignored' };
  const s = ev.data && ev.data.object, months = Number(s && s.metadata && s.metadata.months) || 0;
  if (!s || s.mode !== 'subscription' || !s.subscription || months < 1) return { statusCode: 200, body: 'nothing to do' };
  const H = { Authorization: 'Bearer ' + key, 'Content-Type': 'application/x-www-form-urlencoded' };
  const sub = await (await fetch('https://api.stripe.com/v1/subscriptions/' + s.subscription, { headers: H })).json();
  const start = sub.billing_cycle_anchor || sub.start_date || Math.floor(Date.now() / 1000);
  const r = await fetch('https://api.stripe.com/v1/subscriptions/' + s.subscription, { method: 'POST', headers: H, body: 'cancel_at=' + cancelAt(start, months) + '&proration_behavior=none' });
  if (!r.ok) return { statusCode: 500, body: 'could not set the end date' }; // Stripe retries
  return { statusCode: 200, body: 'ends after ' + months + ' payments' };
};
