// Public: the waitlist page and the Breakthrough application save people into Sav's leads list (Supabase "leads" table).
//   POST { kind: 'waitlist', first_name, email, phone, country, interests: ['community'|'group'|'1:1'] }
//        → saves/updates the lead, tags them, and (first time only) sends the waitlist welcome email with the application link.
//   POST { kind: 'apply', id?, first_name, last_name, email, phone, country, interests, answers: {...} }
//        → saves their application, works out how warm they are (cold → on fire).
//   POST { kind: 'challenge', first_name, last_name, email, challenge: 'ta-da' }
//        → the To-Do to Ta-Da challenge early bird list: tagged, no Breakthrough welcome email.
//   POST { kind: 'challenge', challenge: 'overthinkers', first_name, last_name, email, phone, country, instagram, overthink, overthinkCost, overthinkBack, overthinkWho, at, done }
//        → the Overthinker to Action Taker waitlist. Sent after every answer, so half-finished ones are kept too. When they finish, the "You're on the list" email goes out, once.
//   POST { kind: 'challenge', challenge: 'goals', first_name, email, interests, goal? }
//        → the Goal Setting for AuDHD Brains waitlist (/goal-setting): tagged, and one "You're on the list" email, once.
//   POST { kind: 'freebie', freebie: 'overthinking-exit-plan', when: 'now'|'later', first_name, last_name, email, country }
//        → someone unlocked the Exit Plan: tagged, and emailed their link.
//   POST { kind: 'loop', email, type, from, to, at } → they finished a loop: adds to their count and emails the update. If their lock screen lines come with it (card: f, k, a) they go in that email only, and are never saved.
//   POST { kind: 'review', email, stars: 1-5, text, share, at } → what they thought of the Exit Plan: saved on their lead and emailed to Sav.
//   GET/POST ?stop=<lead id> → the unsubscribe page in the Exit Plan emails.
//   GET ?l=<lead id> → their name/email/country so the application form can fill those in for them.
// Needs SUPABASE_SERVICE_ROLE_KEY (already set for reminders). Email needs RESEND_API_KEY + EMAIL_FROM.
const { SB_URL } = require('../lib/admin');
const { waitlistEmail, challengeEmail, SITE } = require('../lib/emails');
const X = require('../lib/exit-emails');
const { goalListEmail } = require('../lib/goal-emails');
const { score } = require('../../public/js/lead-score.js');

const OK_ORIGIN = /^https:\/\/([a-z0-9-]+\.)*(colourmeneurospicy\.com\.au|netlify\.app|myshopify\.com)$/i;
// segments: everyone who signs up is on the Breakthrough waitlist, then they pick which program(s) to hear about
const TAG_FOR = { mini: 'mini course waitlist', self: 'self-paced waitlist', community: 'community waitlist', group: 'group waitlist', '1:1': '1:1 waitlist' };
const INTERESTS = Object.keys(TAG_FOR);

function cors(event) {
  const o = (event.headers && (event.headers.origin || event.headers.Origin)) || '';
  return OK_ORIGIN.test(o) ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', Vary: 'Origin' } : {};
}
function out(event, body, code) { return { statusCode: code || 200, headers: Object.assign({ 'content-type': 'application/json', 'cache-control': 'no-store' }, cors(event)), body: JSON.stringify(body) }; }
function svc(path, opts) {
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return fetch(SB_URL + '/rest/v1/' + path, Object.assign({}, opts || {}, { headers: Object.assign({ apikey: k, Authorization: 'Bearer ' + k, 'content-type': 'application/json' }, (opts || {}).headers || {}) }));
}
const clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n || 200);
const uniq = (a) => a.filter((x, i) => x && a.indexOf(x) === i);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const OFF = 'unsubscribed';
async function mail(to, m, id) { // the Exit Plan emails, each with a working one-tap unsubscribe
  if (!process.env.RESEND_API_KEY) return false;
  const e = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ from: require('../lib/from')(), to: [to], reply_to: 'savannah@colourmeneurospicy.com.au', subject: m.subject, html: m.html, text: X.plain(m.html), headers: { 'List-Unsubscribe': '<' + X.stopLink(id) + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } })
  });
  if (!e.ok) console.error('exit plan email', e.status, (await e.text()).slice(0, 200));
  return e.ok;
}
const patch = (id, o) => svc('leads?id=eq.' + id, { method: 'PATCH', body: JSON.stringify(o) });
function stopPage(msg, form) { return { statusCode: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }, body: '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Exit Plan emails</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#350A16;color:#FFF8F4;font:17px/1.6 Poppins,Arial,sans-serif}main{max-width:420px;padding:32px;text-align:center}h1{font:500 38px/1.1 "Playfair Display",Georgia,serif;margin:0 0 24px}button{display:block;width:100%;margin:12px 0 0;padding:17px;border:0;border-radius:99px;background:#F1F9A6;color:#2A0604;font:600 16px Poppins,Arial,sans-serif;cursor:pointer}button+button{background:none;color:#FFF8F4;box-shadow:inset 0 0 0 1.5px #FFF8F4}</style><main><h1>' + msg + '</h1>' + (form || '') + '</main></html>' }; }
async function stop(event, id) {
  if (!UUID.test(id)) return stopPage('That link didn’t work. Email savannah@colourmeneurospicy.com.au and I’ll take you off.');
  // opening the page changes nothing (email scanners open links); the button, or the email app's own unsubscribe, does
  if (event.httpMethod === 'GET') return stopPage('Too many emails?', '<form method="post"><button name="what" value="loops">Just stop the loop updates</button><button name="what" value="all">Unsubscribe from everything</button></form>');
  const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString() : String(event.body || ''), loops = /what=loops/.test(raw);
  const r = await svc('leads?id=eq.' + id + '&select=id,tags'), row = r.ok ? (await r.json())[0] : null;
  if (row) await patch(id, { tags: uniq((row.tags || []).concat(loops ? ['loop updates off'] : ['loop updates off', OFF])) });
  return stopPage(loops ? 'Done. No more loop updates.' : 'Done. You’re unsubscribed.');
}
// they finished a loop: count it, then send the update. Only for people who already signed up themselves
async function loopDone(event, b, email) {
  const r = await svc('leads?email=eq.' + encodeURIComponent(email) + '&select=id,first_name,tags,application'), cur = r.ok ? (await r.json())[0] : null, tags = (cur && cur.tags) || [];
  if (!cur || (tags.indexOf('freebie: overthinking exit plan') < 0 && tags.indexOf('overthinkers waitlist') < 0)) return out(event, { ok: true });
  const type = X.TYPES.indexOf(b.type) >= 0 ? b.type : '', size = (v) => Number.isInteger(v) && v >= 0 && v <= 5 ? v : null, at = Number(b.at) || 0;
  const a = Object.assign({}, cur.application || {}), L = Object.assign({ total: 0, by: {}, seen: [] }, a.loops || {}); L.by = Object.assign({}, L.by);
  if (at && (L.seen || []).indexOf(at) >= 0) return out(event, { ok: true }); // the same loop, sent twice
  L.total += 1; if (type) L.by[type] = (L.by[type] || 0) + 1; L.seen = (at ? [at] : []).concat(L.seen || []).slice(0, 12);
  const day = new Date().toISOString().slice(0, 10); L.sent = L.day === day ? (L.sent || 0) : 0; L.day = day;
  const go = tags.indexOf('loop updates off') < 0 && tags.indexOf(OFF) < 0 && L.sent < 6; if (go) L.sent += 1;
  a.loops = L; const s = await patch(cur.id, { application: a, updated_at: new Date().toISOString() }); if (!s.ok) return out(event, { ok: false, error: 'save' }, 500);
  if (go) await mail(email, X.loopEmail({ first: cur.first_name, id: cur.id, type, from: size(b.from), to: size(b.to), loops: L, joined: tags.indexOf('overthinkers waitlist') >= 0, card: b.card && typeof b.card === 'object' ? b.card : null }), cur.id);
  return out(event, { ok: true, total: L.total });
}

// what they thought of the Exit Plan: kept on their lead, and emailed to Sav. Only from people who signed up, at most 3 a day each
async function review(event, b, email) {
  const stars = Number(b.stars); if (!Number.isInteger(stars) || stars < 1 || stars > 5) return out(event, { ok: false, error: 'Pick a star first.' }, 400);
  const r = await svc('leads?email=eq.' + encodeURIComponent(email) + '&select=id,first_name,tags,application'); if (!r.ok) return out(event, { ok: false, error: 'save' }, 500);
  const cur = (await r.json())[0], tags = (cur && cur.tags) || []; if (!cur || (tags.indexOf('freebie: overthinking exit plan') < 0 && tags.indexOf('overthinkers waitlist') < 0)) return out(event, { ok: true });
  const a = Object.assign({}, cur.application || {}), L = a.reviews || [], at = Number(b.at) || 0, now = Date.now();
  if (L.some(x => x.at === at) || L.filter(x => now - x.got < 864e5).length >= 3) return out(event, { ok: true });
  const x = { at, got: now, stars, text: clip(b.text, 1500), share: b.share === true }; a.reviews = [x].concat(L).slice(0, 10);
  a.review = a.reviews.map(v => '★'.repeat(v.stars) + '☆'.repeat(5 - v.stars) + (v.text ? ' “' + v.text + '”' : '') + (v.share ? ' (okay to share with their first name)' : ' (not for sharing)')).join('\n');
  const s = await patch(cur.id, { application: a, tags: uniq(tags.concat(['left a review'])), updated_at: new Date().toISOString() }); if (!s.ok) return out(event, { ok: false, error: 'save' }, 500);
  if (process.env.RESEND_API_KEY) { // plain and quick, so she can hit reply
    const h = t => String(t || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), n = clip(cur.first_name, 60) || 'Someone';
    const e = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ from: require('../lib/from')(), to: ['savannah@colourmeneurospicy.com.au'], reply_to: email, subject: 'Exit Plan review: ' + stars + (stars > 1 ? ' stars' : ' star') + ' from ' + n.replace(/[\r\n]/g, ' '), html: '<div style="font:17px/1.6 Arial,sans-serif;color:#2A0604"><p style="font-size:30px;margin:0;color:#A8231F">' + '★'.repeat(stars) + '☆'.repeat(5 - stars) + '</p><p style="white-space:pre-wrap">' + (h(x.text) || 'No words, just the stars.') + '</p><p>' + h(n) + ', ' + h(email) + '<br>' + (x.share ? 'Okay to share with their first name.' : 'They didn’t tick the box to share it.') + '</p></div>' }) }).catch(() => null);
    if (!e || !e.ok) console.error('review email', e && e.status);
  }
  return out(event, { ok: true });
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: cors(event), body: '' };
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return out(event, { ok: false, error: 'Not set up yet' }, 503);

  const st = (event.queryStringParameters || {}).stop; if (st != null && (event.httpMethod === 'GET' || event.httpMethod === 'POST')) return stop(event, String(st));
  if (event.httpMethod === 'GET') {
    const id = String((event.queryStringParameters || {}).l || '');
    if (!UUID.test(id)) return out(event, { ok: false }, 400);
    const r = await svc('leads?id=eq.' + id + '&select=id,first_name,last_name,email,phone,country,interests');
    const row = r.ok ? (await r.json())[0] : null;
    return out(event, row ? { ok: true, lead: row } : { ok: false }, row ? 200 : 404);
  }
  if (event.httpMethod !== 'POST') return out(event, { error: 'POST only' }, 405);

  let b = {}; try { b = JSON.parse(event.body || '{}'); } catch (e) { return out(event, { ok: false, error: 'Bad request' }, 400); }
  const email = clip(b.email, 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return out(event, { ok: false, error: 'Please check your email address.' }, 400);
  if (b.kind === 'loop') return loopDone(event, b, email);
  if (b.kind === 'review') return review(event, b, email);
  const over = b.kind === 'challenge' && b.challenge === 'overthinkers';
  const goals = b.kind === 'challenge' && b.challenge === 'goals';
  const kind = goals ? 'goals' : over ? 'overthinkers' : b.kind === 'apply' ? 'apply' : b.kind === 'challenge' ? 'challenge' : b.kind === 'freebie' ? 'freebie' : 'waitlist';
  const interests = uniq([].concat(b.interests || []).filter(x => INTERESTS.indexOf(x) >= 0));

  // what we already know about them (by link id, or by email)
  const id = UUID.test(String(b.id || '')) ? b.id : null;
  let r = await svc('leads?' + (id ? 'id=eq.' + id : 'email=eq.' + encodeURIComponent(email)) + '&select=*');
  let cur = r.ok ? (await r.json())[0] : null;
  if (cur && cur.email !== email) { // they changed their email on the form: keep the row, update the address
    const clash = await svc('leads?email=eq.' + encodeURIComponent(email) + '&select=id').then(x => x.ok ? x.json() : []);
    if (clash.length) cur = null;
  }
  const isNew = !cur; cur = cur || {};

  const row = {
    email,
    first_name: clip(b.first_name, 60) || cur.first_name || null,
    last_name: clip(b.last_name, 60) || cur.last_name || null,
    phone: clip(b.phone, 40) || cur.phone || null,
    country: clip(b.country, 80) || cur.country || null,
    interests: uniq((cur.interests || []).concat(interests)),
    source: cur.source || (kind === 'apply' ? 'application' : kind === 'goals' ? 'goal setting waitlist' : kind === 'challenge' ? 'ta-da challenge page' : kind === 'overthinkers' || kind === 'freebie' ? 'overthinking exit plan' : clip(b.source, 60) || 'waitlist page'),
    updated_at: new Date().toISOString()
  };
  let tags = (cur.tags || []).slice();
  if (kind === 'overthinkers') { // unfinished until they reach the end, so Sav can see who to nudge
    tags = tags.filter(t => t !== 'overthinkers: unfinished'); tags.push('overthinkers waitlist'); if (!b.done && (cur.tags || []).indexOf('overthinkers: finished') < 0) tags.push('overthinkers: unfinished'); if (b.done) tags.push('overthinkers: finished');
  } else if (kind === 'goals') tags.push('goal tool waitlist');
  else if (kind === 'freebie') tags.push('freebie: overthinking exit plan');
  else if (kind === 'challenge') tags.push(b.intent === 'pay' ? 'ta-da checkout started' : 'ta-da challenge waitlist'); else tags.push('breakthrough waitlist');
  if (kind === 'apply') tags.push('applied');
  row.interests.forEach(i => tags.push(TAG_FOR[i]));
  if (b.website && isNew) tags.push('check: maybe spam'); // the hidden box was filled in. Phones autofill it for real people too, so keep them and let Sav decide
  // the "find your fit" quiz on the waitlist page: what it suggested
  const QZ = { self: 'self-paced', community: 'community', group: 'group', one: '1:1', mini: 'mini course' };
  if (b.quiz && QZ[b.quiz.rec]) tags.push('quiz: ' + QZ[b.quiz.rec]);
  row.tags = uniq(tags);

  if (kind === 'apply') {
    const a = b.answers || {}, keep = {};
    ['age', 'location', 'work', 'diagnosis', 'otherDiagnosis', 'pronouns', 'kids', 'partner', 'partnerWork', 'challenges', 'tried', 'wand', 'future', 'worth', 'commitment', 'instagram']
      .forEach(k => { if (a[k] != null && String(a[k]).trim()) keep[k] = clip(a[k], 3000); });
    ['loops', 'exitMail', 'review', 'reviews', 'waitAt', 'waitDoneAt', 'instagram', 'overthink', 'overthinkCost', 'overthinkBack', 'overthinkWho', 'goalStuck'].forEach(k => { if (keep[k] == null && (cur.application || {})[k] != null) keep[k] = cur.application[k]; });
    row.application = keep; row.applied_at = new Date().toISOString();
  } else { row.application = cur.application || null; row.applied_at = cur.applied_at || null; }
  if (kind === 'challenge') { // what they procrastinate on most, and how it makes them feel
    const a = Object.assign({}, cur.application || {});
    if (clip(b.procrastinate, 300)) a.procrastinate = clip(b.procrastinate, 300);
    if (clip(b.procFeel, 300)) a.procFeel = clip(b.procFeel, 300);
    row.application = Object.keys(a).length ? a : null;
  }
  if (kind === 'overthinkers') { // keep what they've already told us; only overwrite with something real
    const a = Object.assign({}, cur.application || {});
    [['instagram', 80], ['overthink', 500], ['overthinkCost', 500], ['overthinkBack', 500], ['overthinkWho', 300]].forEach(([k, n]) => { if (clip(b[k], n)) a[k] = clip(b[k], n); });
    if (!a.waitAt) a.waitAt = Date.now(); if (b.done && !a.waitDoneAt) a.waitDoneAt = Date.now(); // for the live feed in Exit Plan HQ
    row.application = Object.keys(a).length ? a : null;
  }
  if (kind === 'goals' && clip(b.goal, 500)) row.application = Object.assign({}, cur.application || {}, { goalStuck: clip(b.goal, 500) });
  const sc = score(row); row.score = sc.score; row.heat = sc.heat;

  r = cur.id
    ? await svc('leads?id=eq.' + cur.id, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) })
    : await svc('leads', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) });
  if (!r.ok) { console.error('lead save', r.status, await r.text()); return out(event, { ok: false, error: 'Couldn’t save that. Please try again.' }, 500); }
  const saved = (await r.json())[0];
  const applyLink = SITE + '/apply.html?l=' + saved.id;

  // first time on the waitlist: the welcome email with the application (win-win: early access + first pick)
  if (kind === 'waitlist' && !saved.welcomed_at && process.env.RESEND_API_KEY) {
    const m = waitlistEmail({ first: row.first_name || 'friend', applyLink });
    const e = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ from: require('../lib/from')(), to: [email], reply_to: 'savannah@colourmeneurospicy.com.au', subject: m.subject, html: m.html })
    });
    if (e.ok) await svc('leads?id=eq.' + saved.id, { method: 'PATCH', body: JSON.stringify({ welcomed_at: new Date().toISOString() }) });
    else console.error('waitlist email', e.status, (await e.text()).slice(0, 200));
  }
  // To-Do to Ta-Da: the instant welcome, once per person (marked with a tag so it never double-sends)
  // sent to everyone who fills in the form, whether they picked the waitlist or Pay now (the email says to disregard it if they've paid on Stan)
  if (kind === 'challenge' && (saved.tags || []).indexOf('ta-da welcome sent') < 0 && process.env.RESEND_API_KEY) {
    const m = challengeEmail({ first: row.first_name || 'friend', proc: b.procrastinate, feel: b.procFeel });
    const e = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ from: require('../lib/from')(), to: [email], reply_to: 'savannah@colourmeneurospicy.com.au', subject: m.subject, html: m.html })
    });
    if (e.ok) await svc('leads?id=eq.' + saved.id, { method: 'PATCH', body: JSON.stringify({ tags: uniq((saved.tags || []).concat(['ta-da welcome sent'])) }) });
    else console.error('ta-da email', e.status, (await e.text()).slice(0, 200));
  }
  // the Exit Plan link: every time they put their details in, but never twice within ten minutes
  if (kind === 'freebie') {
    const a = Object.assign({}, saved.application || {});
    if (!a.exitMail || Date.now() - a.exitMail > 6e5) {
      a.exitMail = Date.now(); await patch(saved.id, { application: a });
      if (!await mail(email, X.exitPlanEmail({ first: row.first_name, id: saved.id, joined: (saved.tags || []).indexOf('overthinkers waitlist') >= 0 }), saved.id)) { delete a.exitMail; await patch(saved.id, { application: a }); }
    }
  }
  // the goal setting waitlist: "You're on the list", once
  if (goals && (saved.tags || []).indexOf('goal tool email sent') < 0) {
    const t = uniq((saved.tags || []).concat(['goal tool email sent'])); await patch(saved.id, { tags: t });
    if (!await mail(email, goalListEmail({ first: row.first_name, id: saved.id, goal: (saved.application || {}).goalStuck }), saved.id)) await patch(saved.id, { tags: saved.tags });
  }
  // the waitlist form is finished: "You're on the list", once
  if (over && b.done && (saved.tags || []).indexOf('overthinkers email sent') < 0) {
    const t = uniq((saved.tags || []).concat(['overthinkers email sent'])); await patch(saved.id, { tags: t });
    if (!await mail(email, X.onTheListEmail({ first: row.first_name, id: saved.id, answers: saved.application }), saved.id)) await patch(saved.id, { tags: saved.tags });
  }
  return out(event, { ok: true, id: saved.id, apply: applyLink, isNew });
};
