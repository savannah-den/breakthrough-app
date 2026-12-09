// Coach dashboard: "Cancel future payments" on a client's page. Stops a Stripe subscription (payment plan) right now,
// so nothing more is charged. Payments already made stay as they are (no refunds are made here).
// Uses STRIPE_CHECKOUT_KEY (Write access to Subscriptions, already set up for checkout.js). Admin only.
const { requireAdmin, json } = require('../lib/admin');
exports.handler = async (event) => {
  const w = await requireAdmin(event); if (w.error) return w.error;
  if (event.httpMethod !== 'POST') return json({ error: 'POST only' }, 405);
  let b = {}; try { b = JSON.parse(event.body || '{}'); } catch (e) {}
  const subs = [].concat(b.subs || []).filter(x => /^sub_[A-Za-z0-9]+$/.test(x)).slice(0, 10);
  const key = process.env.STRIPE_CHECKOUT_KEY;
  if (!subs.length) return json({ error: 'nothing to cancel' }, 400);
  if (!key) return json({ error: 'STRIPE_CHECKOUT_KEY is not set' }, 500);
  const done = [], failed = [];
  for (const id of subs) {
    const r = await fetch('https://api.stripe.com/v1/subscriptions/' + id, { method: 'DELETE', headers: { Authorization: 'Bearer ' + key } });
    (r.ok ? done : failed).push(id);
  }
  return json({ done, failed });
};
