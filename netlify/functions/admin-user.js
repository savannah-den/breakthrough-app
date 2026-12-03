// Coach-only: set a new password for a client (passwords are stored scrambled, so they can't be read, only replaced),
// or delete a test account for good ({ action: 'delete', id }): their login, profile, answers and agreement all go.
// Your own login and your main admin login can never be deleted.
// Needs SUPABASE_SERVICE_ROLE_KEY in Netlify's environment variables (already set for notifications).
const { requireAdmin, json, SB_URL } = require('../lib/admin');
exports.handler = async (event) => {
  const w = await requireAdmin(event); if (w.error) return w.error;
  let b = {}; try { b = JSON.parse(event.body || '{}'); } catch (e) {}
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!k) return json({ ok: false, error: 'the service key isn’t set up in Netlify' });
  if (b.action === 'delete' && /^[0-9a-f-]{36}$/i.test(String(b.id || ''))) {
    if (b.id === w.user.id) return json({ ok: false, error: 'You can’t delete the login you’re using.' });
    const H = { apikey: k, Authorization: 'Bearer ' + k, 'content-type': 'application/json' };
    const pr = await fetch(SB_URL + '/rest/v1/profiles?select=email,is_admin&id=eq.' + b.id, { headers: H }).then(r => r.json()).catch(() => []);
    const em = String((pr[0] || {}).email || '').toLowerCase();
    if (/@colourmeneurospicy\.com\.au$/.test(em)) return json({ ok: false, error: 'That’s your main login, so it stays.' });
    const r = await fetch(SB_URL + '/auth/v1/admin/users/' + b.id, { method: 'DELETE', headers: H });
    if (!r.ok) return json({ ok: false, error: (await r.text()).slice(0, 160) });
    if (em) await fetch(SB_URL + '/rest/v1/invites?email=eq.' + encodeURIComponent(em), { method: 'DELETE', headers: H }).catch(() => {});
    return json({ ok: true, deleted: em });
  }
  if (b.action !== 'password' || !/^[0-9a-f-]{36}$/i.test(String(b.id || '')) || String(b.password || '').length < 8) return json({ ok: false, error: 'bad request' }, 400);
  const r = await fetch(SB_URL + '/auth/v1/admin/users/' + b.id, { method: 'PUT', headers: { apikey: k, Authorization: 'Bearer ' + k, 'content-type': 'application/json' }, body: JSON.stringify({ password: String(b.password) }) });
  if (!r.ok) return json({ ok: false, error: (await r.text()).slice(0, 160) });
  return json({ ok: true });
};
