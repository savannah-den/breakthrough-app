// Pings Sav's phone when a client adds a win or signs their agreement (and emails the client their signed copy). Called by the app; the client must be logged in.
// GET ?key=1 hands the app the public notification key so phones can sign up.
const { whoIs, json } = require('../lib/admin');
const push = require('../lib/push');

exports.handler = async (event) => {
  if (event.httpMethod === 'GET') return json({ key: process.env.VAPID_PUBLIC_KEY || '' });
  const w = await whoIs(event); if (!w) return { statusCode: 401, body: 'Log in first' };
  let b = {}; try { b = JSON.parse(event.body || '{}'); } catch (e) {}
  const first = String(w.profile.full_name || w.profile.email || 'A client').split(' ')[0];
  const text = String(b.text || '').replace(/\s+/g, ' ').trim().slice(0, 110);
  const msg = b.type === 'signed' ? { title: '✍️ ' + first + ' signed their agreement', body: 'Their package is locked in. Time to welcome them!', url: '/admin.html' }
    : b.type === 'waiting' ? { title: '📝 ' + first + ' is waiting for their agreement', body: 'They can’t go any further until you send it. Open their profile to send it.', url: '/admin.html' }
    : b.type === 'win' ? { title: '🏆 ' + first + ' added a win', body: text ? '“' + text + '”' : 'Go celebrate it in the group chat!', url: '/admin.html' } : null;
  if (!msg) return json({ ok: false });
  // signed: email them their own copy (Sav on BCC). Once per agreement.
  if (b.type === 'signed' && process.env.RESEND_API_KEY) {
    try {
      const ct = ((await (await push.svc('contracts?select=terms,signed,signed_at,status&user_id=eq.' + w.user.id)).json()) || [])[0];
      if (ct && ct.status === 'signed' && !(ct.terms && ct.terms.copySentAt)) {
        const { agreementSignedEmail, SITE } = require('../lib/emails');
        const t = (ct.signed && ct.signed.terms) || ct.terms || {};
        const m = agreementSignedEmail({ first, terms: t, signedName: ct.signed && ct.signed.client && ct.signed.client.signedName, signedAt: ct.signed_at, site: SITE });
        const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' },
          body: JSON.stringify({ from: process.env.EMAIL_FROM || 'Savannah <hello@colourmeneurospicy.com.au>', to: [w.profile.email], bcc: ['savannah@colourmeneurospicy.com.au'], reply_to: 'savannah@colourmeneurospicy.com.au', subject: m.subject, html: m.html }) });
        if (r.ok) await push.svc('contracts?user_id=eq.' + w.user.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ terms: Object.assign({}, ct.terms || {}, { copySentAt: new Date().toISOString() }) }) });
      }
    } catch (e) {}
  }
  if (!push.ready()) return json({ setup: true });
  const admins = await (await push.svc('profiles?is_admin=eq.true&select=id')).json();
  const ids = (admins || []).map(a => a.id).filter(id => id !== w.user.id);
  if (!ids.length) return json({ sent: 0 });
  const rows = await (await push.svc('push_subs?select=endpoint,sub&user_id=in.(' + ids.join(',') + ')')).json();
  return json({ sent: await push.send(rows || [], msg) });
};
