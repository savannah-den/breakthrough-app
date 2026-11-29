// Coaching packages checkout (public): the buttons on /coaching send people straight to Stripe Checkout.
// No products or payment links to set up in Stripe: prices live here, in AUD.
//   pay in full         -> one payment
//   4 monthly payments  -> a monthly subscription that stops itself after the 4th payment (see stripe-webhook.js)
//   Group               -> $799 a month, rolling, until they cancel
// Setup (Netlify → Site configuration → Environment variables; never paste keys anywhere else):
//   STRIPE_CHECKOUT_KEY   a Stripe *restricted* key (rk_live_…) with Write access to "Checkout Sessions" and
//                         "Subscriptions" (stripe-webhook.js uses it too). Nothing else needed.
// Change a price: edit PACKAGES below, then push. Amounts are in cents.
const PACKAGES = {
  group:    { name: 'Coaching · Group (around the fire)', monthly: 79900, months: 0, desc: '2 group calls a week + the group chat. Month to month, cancel anytime.' },
  starter:  { name: 'Coaching · Starter (4 hours of 1:1 calls)', full: 480000, monthly: 120000, months: 4, desc: '4 months: group calls, group chat + 4 hours of 1:1 private calls with Sav.' },
  momentum: { name: 'Coaching · Momentum (8 hours of 1:1 calls)', full: 680000, monthly: 170000, months: 4, desc: '4 months: group calls, group chat + 8 hours of 1:1 private calls with Sav.' },
  allin:    { name: 'Coaching · All in (12 hours of 1:1 calls)', full: 880000, monthly: 220000, months: 4, desc: '4 months: group calls, group chat + 12 hours of 1:1 private calls with Sav.' }
};
const SITE = 'https://app.colourmeneurospicy.com.au';
const ALLOW = ['https://app.colourmeneurospicy.com.au', 'https://colourmeneurospicy.com.au', 'https://www.colourmeneurospicy.com.au'];

function form(obj, prefix, out) {
  out = out || [];
  Object.keys(obj).forEach(k => {
    const v = obj[k], key = prefix ? prefix + '[' + k + ']' : k;
    if (v === undefined || v === null) return;
    if (typeof v === 'object') form(v, key, out); else out.push(encodeURIComponent(key) + '=' + encodeURIComponent(String(v)));
  });
  return out.join('&');
}

exports.handler = async (event) => {
  const origin = event.headers.origin || '';
  const cors = { 'Access-Control-Allow-Origin': ALLOW.includes(origin) ? origin : SITE, 'Access-Control-Allow-Headers': 'content-type', 'Content-Type': 'application/json' };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: cors, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: cors, body: '{"error":"POST only"}' };
  const key = process.env.STRIPE_CHECKOUT_KEY;
  if (!key) return { statusCode: 200, headers: cors, body: JSON.stringify({ setup: true }) };
  let b = {}; try { b = JSON.parse(event.body || '{}'); } catch (e) {}
  const pkg = PACKAGES[b.pkg], plan = b.plan === 'full' ? 'full' : 'monthly';
  if (!pkg || (plan === 'full' && !pkg.full)) return { statusCode: 400, headers: cors, body: '{"error":"Unknown package"}' };
  const meta = { pkg: b.pkg, plan: plan, months: String(plan === 'monthly' ? pkg.months : 0) };
  const product = { name: pkg.name + (plan === 'monthly' && pkg.months ? ' · ' + pkg.months + ' monthly payments' : ''), description: pkg.desc };
  const params = {
    mode: plan === 'full' ? 'payment' : 'subscription',
    'line_items': { 0: { quantity: 1, price_data: Object.assign({ currency: 'aud', unit_amount: plan === 'full' ? pkg.full : pkg.monthly, product_data: product }, plan === 'full' ? {} : { recurring: { interval: 'month' } }) } },
    success_url: SITE + '/coaching?paid=' + encodeURIComponent(b.pkg) + '&session={CHECKOUT_SESSION_ID}',
    cancel_url: SITE + '/coaching#packages',
    allow_promotion_codes: 'true',
    billing_address_collection: 'auto',
    'phone_number_collection': { enabled: 'true' },
    metadata: meta
  };
  if (plan === 'full') { params.customer_creation = 'always'; params.payment_intent_data = { metadata: meta, description: product.name }; params.invoice_creation = { enabled: 'true' }; }
  else params.subscription_data = { metadata: meta, description: product.name };
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form(params) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.url) return { statusCode: 502, headers: cors, body: JSON.stringify({ error: (d.error && d.error.message) || 'Stripe said ' + r.status }) };
  return { statusCode: 200, headers: cors, body: JSON.stringify({ url: d.url }) };
};
