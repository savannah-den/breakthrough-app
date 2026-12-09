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
  allin:    { name: 'Coaching · All in (12 hours of 1:1 calls)', full: 880000, monthly: 220000, months: 4, desc: '4 months: group calls, group chat + 12 hours of 1:1 private calls with Sav.' },
  // 1:1 only, paid weekly: 26 weekly payments, then it stops by itself (stripe-webhook.js). Link: /pay/private-6-months
  private6: { name: 'Coaching · Private 6 months (weekly 1:1 call + private chat)', weekly: 57700, weeks: 26, desc: '6 months: a 1:1 call with Sav every week + private chat support. 26 weekly payments, then it stops by itself.' }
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
  // GET = a link you can send (e.g. /pay/private-6-months?email=them@x.com): makes a fresh Stripe checkout and redirects to it
  const isLink = event.httpMethod === 'GET';
  if (!isLink && event.httpMethod !== 'POST') return { statusCode: 405, headers: cors, body: '{"error":"POST only"}' };
  const key = process.env.STRIPE_CHECKOUT_KEY;
  if (!key) return isLink ? { statusCode: 503, headers: { 'Content-Type': 'text/plain' }, body: 'Payments aren’t set up yet. Please email savannah@colourmeneurospicy.com.au' } : { statusCode: 200, headers: cors, body: JSON.stringify({ setup: true }) };
  let b = {}; if (isLink) { b = Object.assign({}, event.queryStringParameters || {}); if (/private-6-months/.test(event.path || '') || /private-6-months/.test(event.rawUrl || '')) { b.pkg = 'private6'; b.plan = 'weekly'; } } else try { b = JSON.parse(event.body || '{}'); } catch (e) {}
  const pkg = PACKAGES[b.pkg], plan = b.plan === 'full' ? 'full' : pkg && pkg.weekly ? 'weekly' : 'monthly';
  if (!pkg || (plan === 'full' && !pkg.full) || (plan === 'monthly' && !pkg.monthly)) return { statusCode: 400, headers: cors, body: '{"error":"Unknown package"}' };
  const meta = { pkg: b.pkg, plan: plan, months: String(plan === 'monthly' ? pkg.months : 0), weeks: String(plan === 'weekly' ? pkg.weeks : 0) };
  const product = { name: pkg.name + (plan === 'monthly' && pkg.months ? ' · ' + pkg.months + ' monthly payments' : plan === 'weekly' ? ' · ' + pkg.weeks + ' weekly payments' : ''), description: pkg.desc };
  const amount = plan === 'full' ? pkg.full : plan === 'weekly' ? pkg.weekly : pkg.monthly;
  const email = String(b.email || '').trim();
  const params = {
    mode: plan === 'full' ? 'payment' : 'subscription',
    'line_items': { 0: { quantity: 1, price_data: Object.assign({ currency: 'aud', unit_amount: amount, product_data: product }, plan === 'full' ? {} : { recurring: { interval: plan === 'weekly' ? 'week' : 'month' } }) } },
    customer_email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined,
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
  if (!r.ok || !d.url) return isLink ? { statusCode: 502, headers: { 'Content-Type': 'text/plain' }, body: 'Sorry, the payment page didn’t open. Please email savannah@colourmeneurospicy.com.au' } : { statusCode: 502, headers: cors, body: JSON.stringify({ error: (d.error && d.error.message) || 'Stripe said ' + r.status }) };
  if (isLink) return { statusCode: 303, headers: { Location: d.url, 'Cache-Control': 'no-store' }, body: '' };
  return { statusCode: 200, headers: cors, body: JSON.stringify({ url: d.url }) };
};
