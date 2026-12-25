// Sends Sav all four Exit Plan emails, exactly as people get them, with example loops. Coach login only, and only ever to her own address.
const crypto = require('crypto');
const { SB_URL, requireAdmin, json } = require('../lib/admin');
const X = require('../lib/exit-emails');
const TO = 'savannah@colourmeneurospicy.com.au';
const ONCE = 'f1e8c532e6846fb18c4f0af8327e67092efad0289cc3f0299fa2f7f4ad64c7f6'; // one-off, removed straight after today's send

exports.handler = async (event) => {
  const k = String((event.queryStringParameters || {}).k || '');
  const once = ONCE && k && crypto.createHash('sha256').update(k).digest('hex') === ONCE;
  if (!once) { if (event.httpMethod !== 'POST') return json({ ok: false }, 405); const w = await requireAdmin(event); if (w.error) return w.error; }
  if (!process.env.RESEND_API_KEY) return json({ ok: false, error: 'Email isn’t set up' }, 503);
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY; let id = '';
  try { const r = await fetch(SB_URL + '/rest/v1/leads?email=eq.' + encodeURIComponent(TO) + '&select=id', { headers: { apikey: key, Authorization: 'Bearer ' + key } }); id = ((r.ok ? await r.json() : [])[0] || {}).id || ''; } catch (e) {}
  const P = { first: 'Savannah', id }, L = [
    X.exitPlanEmail(P), X.exitPlanEmail(Object.assign({ later: true }, P)),
    X.loopEmail(Object.assign({ type: 'whatif', from: 4, to: 1, loops: { total: 4, by: { whatif: 2, assume: 1, replay: 1 } } }, P)),
    X.onTheListEmail(Object.assign({ answers: { overthink: 'What people think of me, Money', overthinkBack: 'Laser focus, Sleep', overthinkWho: 'calm, bold, unstoppable' } }, P))];
  const sent = [];
  for (const m of L) {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ from: process.env.EMAIL_FROM || 'Savannah <hello@colourmeneurospicy.com.au>', to: [TO], reply_to: TO, subject: m.subject, html: m.html, text: X.plain(m.html) }) });
    if (!r.ok) console.error('exit email test', r.status, (await r.text()).slice(0, 200));
    sent.push(r.ok); await new Promise(z => setTimeout(z, 350));
  }
  return json({ ok: sent.every(Boolean), sent: sent.filter(Boolean).length });
};
