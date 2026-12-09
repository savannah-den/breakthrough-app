// Payments for the coach dashboard's Finance tab: Stripe (invoices, payment links, Stan Store if it pays into your
// Stripe) and Shopify orders. Read-only. Clients are matched by email in the dashboard.
// Setup (Netlify → Site configuration → Environment variables, never paste these anywhere else):
//   STRIPE_KEY       a Stripe *restricted* key with Read access to Charges, Invoices, Customers and Payouts (starts rk_live_)
//   SHOPIFY_STORE          your store's myshopify address, e.g. 7at1m1-yy.myshopify.com
//   SHOPIFY_CLIENT_ID      from your app in Shopify's Dev Dashboard (scopes read_orders + read_customers, and
//                          read_shopify_payments_payouts so the lump-sum payouts show on the calendar,
//   SHOPIFY_CLIENT_SECRET  installed on your store). The app swaps these for a short-lived token each time.
//   (or SHOPIFY_TOKEN      an older-style Admin API access token, if you have one)
//   PAYPAL_CLIENT_ID       optional: a PayPal *live* REST app (developer.paypal.com → Apps & Credentials → Live),
//   PAYPAL_CLIENT_SECRET   with "Transaction search" ticked. Then the real weekly PayPal transfers to your bank show
//                          on the calendar. Without it, the dashboard estimates them (sales Mon–Sun → the next Monday).
// Scheduled payments (Stripe subscriptions still to charge) are read with STRIPE_CHECKOUT_KEY (it already has Subscriptions).
const { requireAdmin, json } = require('../lib/admin');

const DAYS = 400; // how far back to look
const cents = (n, cur) => (['jpy', 'krw'].includes(String(cur).toLowerCase()) ? n : n / 100);

async function stripeAll(path, key, max) {
  const out = []; let after = '', pages = 0;
  while (pages++ < (max || 6)) {
    const r = await fetch('https://api.stripe.com/v1/' + path + (path.includes('?') ? '&' : '?') + 'limit=100' + (after ? '&starting_after=' + after : ''), { headers: { Authorization: 'Bearer ' + key } });
    if (!r.ok) throw new Error('stripe ' + r.status);
    const d = await r.json(); out.push(...(d.data || []));
    if (!d.has_more || !d.data.length) break; after = d.data[d.data.length - 1].id;
  }
  return out;
}
async function stripe(key) {
  const since = Math.floor(Date.now() / 1000) - DAYS * 86400, items = [];
  const charges = await stripeAll('charges?created[gte]=' + since + '&expand[]=data.customer', key);
  charges.forEach(c => {
    const cu = c.customer && typeof c.customer === 'object' ? c.customer : {};
    const email = (c.billing_details && c.billing_details.email) || c.receipt_email || cu.email || '';
    items.push({ id: c.id, src: 'Stripe', date: new Date(c.created * 1000).toISOString(), amount: cents(c.amount - (c.amount_refunded || 0), c.currency), currency: (c.currency || '').toUpperCase(),
      status: c.refunded ? 'refunded' : c.status === 'succeeded' && c.paid ? 'paid' : c.status === 'failed' ? 'failed' : 'pending',
      email: email.toLowerCase(), name: (c.billing_details && c.billing_details.name) || cu.name || '', desc: (c.description || c.statement_descriptor || (c.metadata && c.metadata.pkg) || '').slice(0, 120), reason: c.failure_message || '' });
  });
  // payouts to the bank: shown on their own, never added to earnings again (it's the same money as the payments above)
  try {
    const pos = await stripeAll('payouts?created[gte]=' + since, key, 3);
    pos.forEach(po => { if (po.status === 'failed' || po.status === 'canceled') return; items.push({ id: po.id, src: 'Stripe payout', date: new Date((po.arrival_date || po.created) * 1000).toISOString(), amount: cents(po.amount, po.currency), currency: (po.currency || '').toUpperCase(), status: po.status === 'paid' ? 'paid' : 'pending', email: '', name: 'Stripe payout', desc: 'To your bank', payout: true }); });
  } catch (e) {}
  const invoices = await stripeAll('invoices?status=open', key, 3);
  invoices.forEach(i => {
    const due = (i.due_date || i.next_payment_attempt || i.created) * 1000;
    items.push({ id: i.id, src: 'Stripe invoice', date: new Date(due).toISOString(), amount: cents(i.amount_remaining, i.currency), currency: (i.currency || '').toUpperCase(),
      status: due < Date.now() ? 'overdue' : 'open', email: (i.customer_email || '').toLowerCase(), name: i.customer_name || '', desc: ('Invoice ' + (i.number || '')).trim(), link: i.hosted_invoice_url || '' });
  });
  return items;
}

// payments still to come on Stripe subscriptions (the coaching payment plans), up to their end date
async function stripeScheduled(key) {
  const subs = await stripeAll('subscriptions?status=active&expand[]=data.customer', key, 3), items = [], horizon = Date.now() + 365 * 864e5;
  subs.forEach(su => {
    const cu = su.customer && typeof su.customer === 'object' ? su.customer : {};
    const it = (su.items && su.items.data && su.items.data[0]) || {}, pr = it.price || {}, rec = pr.recurring || {};
    const per = cents((pr.unit_amount || 0) * (it.quantity || 1), pr.currency || su.currency);
    const end = su.cancel_at ? su.cancel_at * 1000 : 0, step = rec.interval || 'month', every = rec.interval_count || 1;
    let t = (su.current_period_end || it.current_period_end || 0) * 1000, n = 0;
    while (t && t < horizon && (!end || t < end - 3600e3) && n < (end ? 48 : 6)) {
      items.push({ id: su.id + '_' + n, sub: su.id, src: 'Stripe', date: new Date(t).toISOString(), amount: per, currency: (pr.currency || '').toUpperCase(), status: 'scheduled', scheduled: true,
        email: String(cu.email || '').toLowerCase(), name: cu.name || '', desc: ((su.description || (su.metadata && su.metadata.pkg) || 'Payment plan') + (end ? '' : ' · rolling, until cancelled')).slice(0, 120), rolling: !end });
      const d = new Date(t);
      if (step === 'week') t += 7 * every * 864e5; else if (step === 'day') t += every * 864e5; else if (step === 'year') t = d.setFullYear(d.getFullYear() + every); else t = d.setMonth(d.getMonth() + every);
      n++;
    }
  });
  return items;
}
// PayPal's transfers to your bank (withdrawals), so PayPal is tracked by what lands, like Shopify payouts
async function paypal() {
  const base = 'https://api-m.paypal.com';
  const tr = await fetch(base + '/v1/oauth2/token', { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(process.env.PAYPAL_CLIENT_ID + ':' + process.env.PAYPAL_CLIENT_SECRET).toString('base64'), 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
  if (!tr.ok) throw new Error('paypal login ' + tr.status);
  const tok = (await tr.json()).access_token, items = [], wins = [];
  for (let end = Date.now(); end > Date.now() - DAYS * 864e5; end -= 31 * 864e5) wins.push([new Date(end - 31 * 864e5), new Date(end)]);
  await Promise.all(wins.map(async ([a, b]) => {
    const r = await fetch(base + '/v1/reporting/transactions?fields=transaction_info&page_size=500&start_date=' + a.toISOString().replace(/\.\d+Z$/, 'Z') + '&end_date=' + b.toISOString().replace(/\.\d+Z$/, 'Z'), { headers: { Authorization: 'Bearer ' + tok } });
    if (!r.ok) throw new Error('paypal ' + r.status);
    ((await r.json()).transaction_details || []).forEach(t => {
      const ti = t.transaction_info || {};
      if (!/^T04/.test(ti.transaction_event_code || '')) return; // T04xx = money moved from PayPal to your bank
      const amt = Math.abs(Number((ti.transaction_amount || {}).value) || 0); if (!amt) return;
      items.push({ id: 'ppo_' + ti.transaction_id, src: 'PayPal payout', date: ti.transaction_initiation_date || ti.transaction_updated_date, amount: amt, currency: (ti.transaction_amount || {}).currency_code || '', status: ti.transaction_status === 'S' ? 'paid' : 'pending', email: '', name: 'PayPal payout', desc: 'Transfer to your bank', lump: true });
    });
  }));
  return items;
}
const shopHost = s => String(s || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
async function shopifyToken() {
  if (process.env.SHOPIFY_TOKEN) return process.env.SHOPIFY_TOKEN;
  const r = await fetch(`https://${shopHost(process.env.SHOPIFY_STORE)}/admin/oauth/access_token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.SHOPIFY_CLIENT_ID || '', client_secret: process.env.SHOPIFY_CLIENT_SECRET || '' }).toString() });
  if (!r.ok) throw new Error('shopify login ' + r.status);
  return (await r.json()).access_token;
}
async function shopify(store, token) {
  token = token || await shopifyToken();
  const since = new Date(Date.now() - DAYS * 864e5).toISOString(), items = [];
  let url = `https://${shopHost(store)}/admin/api/2025-10/orders.json?status=any&limit=250&created_at_min=${encodeURIComponent(since)}&fields=id,name,created_at,total_price,current_total_price,currency,financial_status,email,customer,line_items,payment_gateway_names`;
  for (let pages = 0; url && pages < 6; pages++) {
    const r = await fetch(url, { headers: { 'X-Shopify-Access-Token': token } });
    if (!r.ok) throw new Error('shopify ' + r.status);
    const d = await r.json();
    (d.orders || []).forEach(o => {
      const fs = o.financial_status;
      const gw = (o.payment_gateway_names || []).join(' ').toLowerCase();
      items.push({ id: 'shp_' + o.id, src: /paypal/.test(gw) ? 'PayPal (Shopify)' : 'Shopify', gateway: gw, date: o.created_at, amount: Number(o.current_total_price || o.total_price) || 0, currency: o.currency || '',
        status: fs === 'paid' || fs === 'partially_refunded' ? 'paid' : fs === 'refunded' || fs === 'voided' ? 'refunded' : fs === 'pending' || fs === 'authorized' ? 'pending' : fs || 'pending',
        email: String(o.email || (o.customer && o.customer.email) || '').toLowerCase(), name: o.customer ? [o.customer.first_name, o.customer.last_name].filter(Boolean).join(' ') : '',
        desc: (o.name + ' · ' + (o.line_items || []).map(l => l.title).join(', ')).slice(0, 120) });
    });
    const next = /<([^>]+)>;\s*rel="next"/.exec(r.headers.get('link') || ''); url = next ? next[1] : '';
  }
  // Shopify Payments pays out in lump sums: those are what lands in the bank, so they're what counts on the calendar.
  // (Card sales through Shopify Payments are kept for the numbers but marked "in a payout", so nothing counts twice.)
  try {
    const pr = await fetch(`https://${shopHost(store)}/admin/api/2025-10/shopify_payments/payouts.json?limit=250&date_min=${since.slice(0, 10)}`, { headers: { 'X-Shopify-Access-Token': token } });
    if (pr.ok) {
      const pd = await pr.json();
      (pd.payouts || []).forEach(po => { if (po.status === 'failed' || po.status === 'cancelled') return; items.push({ id: 'shpo_' + po.id, src: 'Shopify payout', date: po.date + 'T12:00:00+10:00', amount: Number(po.amount) || 0, currency: po.currency || '', status: po.status === 'paid' ? 'paid' : 'pending', email: '', name: 'Shopify payout', desc: 'Lump sum from Shopify', lump: true }); });
      items.forEach(x => { if (x.src === 'Shopify' && /shopify_payments|shopify payments/.test(x.gateway || '')) x.inPayout = true; });
      items.payouts = true;
    }
  } catch (e) {}
  return items;
}

exports.handler = async (event) => {
  const w = await requireAdmin(event); if (w.error) return w.error;
  const out = { stripe: { connected: !!process.env.STRIPE_KEY }, shopify: { connected: !!(process.env.SHOPIFY_STORE && (process.env.SHOPIFY_TOKEN || (process.env.SHOPIFY_CLIENT_ID && process.env.SHOPIFY_CLIENT_SECRET))) }, items: [] };
  const jobs = [];
  if (out.stripe.connected) jobs.push(stripe(process.env.STRIPE_KEY).then(x => { out.items.push(...x); }, e => { out.stripe.error = String(e.message || e); }));
  if (out.shopify.connected) jobs.push(shopify(process.env.SHOPIFY_STORE, '').then(x => { out.shopify.payouts = !!x.payouts; out.items.push(...x); }, e => { out.shopify.error = String(e.message || e); }));
  const subKey = process.env.STRIPE_CHECKOUT_KEY || process.env.STRIPE_KEY;
  if (subKey) jobs.push(stripeScheduled(subKey).then(x => { out.stripe.scheduled = true; out.items.push(...x); }, e => { out.stripe.scheduledError = String(e.message || e); }));
  out.paypal = { connected: !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET) };
  if (out.paypal.connected) jobs.push(paypal().then(x => { out.items.push(...x); }, e => { out.paypal.error = String(e.message || e); }));
  await Promise.all(jobs);
  // PayPal sales count when PayPal pays them out to you, not on the day of the sale (no double counting)
  if (out.paypal.connected && !out.paypal.error) out.items.forEach(x => { if (/^PayPal/.test(x.src) && !x.lump) x.inPayout = true; });
  out.items.sort((a, b) => a.date.localeCompare(b.date));
  return json(out);
};
