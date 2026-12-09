// Stripe webhook, the instant link between Stripe and the app. When someone pays for a coaching package:
//   1. "4 monthly payments" plans are set to stop by themselves after the 4th payment.
//   2. Their app is updated straight away: 1:1 access, a fresh agreement for the package they chose (sent, ready to sign),
//      their hours, and their Home resets to the 1:1 start (agreement, 3 tests, WhatsApp, goals).
//      Not in the app yet? They're added as an invite, so it's all waiting the first time they log in.
//   3. They get the "you did it" welcome email, and Sav gets an email saying who bought what.
// Works for the coaching page's checkout (tagged with the package) and for payment links made in Stripe
// (matched by product name or amount, see netlify/lib/packages.js).
// When a coaching subscription is bought through checkout.js, this sets the subscription to cancel just after
// the last payment, so nobody has to remember to stop it. (Group stays rolling: months = 0, so it's left alone.)
// Setup:
//   1. Stripe → Developers → Webhooks → Add endpoint
//      URL: https://app.colourmeneurospicy.com.au/.netlify/functions/stripe-webhook
//      Event: checkout.session.completed
//   2. Copy its "Signing secret" (whsec_…) into Netlify as STRIPE_WEBHOOK_SECRET.
//   Uses STRIPE_CHECKOUT_KEY (see checkout.js) to update the subscription, SUPABASE_SERVICE_ROLE_KEY to update the app,
//   and RESEND_API_KEY + EMAIL_FROM for the emails. All already in Netlify.
const crypto = require('crypto');
const { SB_URL } = require('../lib/admin');
const { PACKAGES, packageFromSession, planLine, termsFor } = require('../lib/packages');
const { packageWelcomeEmail, SITE } = require('../lib/emails');
const SAV = 'savannah@colourmeneurospicy.com.au';
const BOOK = 'https://calendly.com/savannah-colourmeneurospicy/colour-me-neurospicy-1-1-coaching-call';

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
  const s = ev.data && ev.data.object; if (!s) return { statusCode: 200, body: 'nothing to do' };
  const H = { Authorization: 'Bearer ' + key, 'Content-Type': 'application/x-www-form-urlencoded' };
  const out = [];
  // 1. payment plans stop by themselves
  const months = Number(s.metadata && s.metadata.months) || 0, weeks = Number(s.metadata && s.metadata.weeks) || 0;
  if (s.mode === 'subscription' && s.subscription && (months >= 1 || weeks >= 1)) {
    const sub = await (await fetch('https://api.stripe.com/v1/subscriptions/' + s.subscription, { headers: H })).json();
    const start = sub.billing_cycle_anchor || sub.start_date || Math.floor(Date.now() / 1000);
    // weekly plans: just after the last weekly payment (start + (weeks - 1) weeks + a day)
    const end = weeks >= 1 ? start + (weeks - 1) * 7 * 86400 + 86400 : cancelAt(start, months);
    const r = await fetch('https://api.stripe.com/v1/subscriptions/' + s.subscription, { method: 'POST', headers: H, body: 'cancel_at=' + end + '&proration_behavior=none' });
    if (!r.ok) return { statusCode: 500, body: 'could not set the end date' }; // Stripe retries
    out.push('ends after ' + (weeks || months) + ' payments');
  }
  // 2 + 3. update their app and send the emails
  try { out.push(await setUpClient(s, H)); } catch (e) { out.push('app update failed: ' + (e && e.message)); await mail(SAV, 'Stripe payment: please check the app by hand', '<p>Someone just paid (' + esc((s.customer_details || {}).email || 'unknown email') + ') but the app couldn’t update by itself: ' + esc(e && e.message) + '</p>').catch(function () {}); }
  return { statusCode: 200, body: out.join(' · ') || 'nothing to do' };
};

function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
async function mail(to, subject, html) {
  if (!process.env.RESEND_API_KEY) return;
  await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || 'Savannah <hello@colourmeneurospicy.com.au>', to: [to], reply_to: SAV, subject, html }) });
}
async function sb(path, opts) {
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY; if (!k) throw new Error('SUPABASE_SERVICE_ROLE_KEY missing');
  opts = opts || {};
  const r = await fetch(SB_URL + '/rest/v1/' + path, Object.assign({}, opts, { headers: Object.assign({ apikey: k, Authorization: 'Bearer ' + k, 'content-type': 'application/json', Prefer: 'return=representation' }, opts.headers || {}) }));
  const txt = await r.text(); if (!r.ok) throw new Error(path.split('?')[0] + ': ' + txt.slice(0, 160));
  try { return JSON.parse(txt); } catch (e) { return null; }
}
async function setUpClient(s, H) {
  const cd = s.customer_details || {}, email = String(cd.email || s.customer_email || '').trim().toLowerCase();
  if (!email) return 'no email on the payment';
  // the product names on the payment (for payment links made in Stripe)
  let names = [];
  try { const li = await (await fetch('https://api.stripe.com/v1/checkout/sessions/' + s.id + '/line_items?limit=5', { headers: H })).json(); names = (li.data || []).map(function (x) { return x.description || ''; }); } catch (e) {}
  const hit = packageFromSession(s, names);
  if (!hit) return 'not a coaching package';
  // a "pay in 4" made as a payment link in Stripe: make it stop after the 4th payment too
  if (hit.plan === 'in4' && s.mode === 'subscription' && s.subscription && !Number(s.metadata && s.metadata.months)) {
    try { const sub = await (await fetch('https://api.stripe.com/v1/subscriptions/' + s.subscription, { headers: H })).json(); if (!sub.cancel_at) await fetch('https://api.stripe.com/v1/subscriptions/' + s.subscription, { method: 'POST', headers: H, body: 'cancel_at=' + cancelAt(sub.billing_cycle_anchor || sub.start_date || Math.floor(Date.now() / 1000), 4) + '&proration_behavior=none' }); } catch (e) {}
  }
  const P = PACKAGES[hit.key], today = new Date().toISOString().slice(0, 10), name = String(cd.name || '').trim(), first = name.split(/\s+/)[0] || '';
  const prof = (await sb('profiles?select=id,email,full_name,tier&email=ilike.' + encodeURIComponent(email)))[0];
  let where = '';
  // an existing 1:1 client moving onto a new package: keep their Home where it is (no restart, no welcome email)
  const already = !!(prof && prof.tier === 'private');
  if (prof) {
    const old = (await sb('contracts?select=*&user_id=eq.' + prof.id))[0];
    if (old && old.terms && (old.terms.paid || []).indexOf(s.id) >= 0) return 'already done';
    let terms = termsFor(hit.key, hit.plan, today, old && old.terms);
    terms.paid = ((old && old.terms && old.terms.paid) || []).concat([s.id]);
    if (old && old.signed) terms.archive = ((old.terms && old.terms.archive) || []).concat([{ signed: old.signed, signed_at: old.signed_at }]);
    terms.call = Object.assign({}, (old && old.terms && old.terms.call) || {}, { hours: P.hours || P.one.n || 0, done: [], upcoming: [], sessions: [] });
    await sb('contracts', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify({ user_id: prof.id, terms, status: 'sent', signed: null, signed_at: null, updated_at: new Date().toISOString() }) });
    if (P.oneOnOne && !already) await sb('profiles?id=eq.' + prof.id, { method: 'PATCH', body: JSON.stringify({ tier: 'private', program_start: today }) });
    where = 'their app';
  } else {
    const terms = Object.assign(termsFor(hit.key, hit.plan, today), { paid: [s.id], call: { hours: P.hours || P.one.n || 0 } });
    await sb('invites', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify({ email, full_name: name, tier: P.oneOnOne ? 'private' : 'self_paced', contract: terms, contract_status: 'sent' }) });
    where = 'an invite (ready for when they first log in)';
  }
  const pl = planLine(hit.key, hit.plan);
  if (P.oneOnOne && !already) {
    const m = packageWelcomeEmail({ first, pkg: P.package, hours: P.hours || P.one.n, months: P.months, plan: pl, book: BOOK, site: SITE });
    await mail(email, m.subject, m.html);
  }
  await mail(SAV, '💸 ' + (name || email) + ' just bought ' + P.label, '<p><b>' + esc(name || email) + '</b> (' + esc(email) + ') just paid for <b>' + esc(P.label) + '</b> · ' + esc(pl) + '.</p>'
    + '<p>Done for you: ' + esc(where) + ' now has 1:1 access, a ' + esc(P.package) + ' agreement waiting to be signed' + ((P.hours || P.one.n) ? ', ' + (P.hours || P.one.n) + ' hours to book' : '') + (already ? '. They were already a 1:1 client, so their Home stayed where it was and no welcome email went out' : P.oneOnOne ? ', and their welcome email has gone out' : '') + '.</p>'
    + '<p><a href="' + SITE + '/admin">Open the coach dashboard</a></p>');
  return 'set up ' + hit.key + ' (' + hit.plan + ') in ' + where;
}
