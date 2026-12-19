// Runs every hour (see netlify.toml): after each 1:1 call, emails the client their recap automatically.
//   1. Finds 1:1 calls in Sav's Google Calendar that ended 45 minutes to 2 days ago (same matching as the call reminders).
//   2. Gets that call's Zoom AI summary (waits until Zoom has made it).
//   3. Turns it into takeaways, their tasking and "what Sav is doing for you" in Sav's voice (Anthropic; falls back to
//      Zoom's own next steps), leaving out anything about health, diagnoses, therapy, sex, family or trauma.
//   4. Emails it to them (design #11) with Sav on BCC, puts it in their app (tasking on Home, notes in Profile),
//      and saves the summary on their page in the coach dashboard.
// Each call is only ever done once (logged on the client as client_data 'bt-recap-log').
// Off switch: app_settings 'autoRecap' = { "on": false }. One client off: coach dashboard → their page (noAutoRecap).
// Needs: GCAL_ICS_URL, SUPABASE_SERVICE_ROLE_KEY, ZOOM_*, RESEND_API_KEY + EMAIL_FROM. ANTHROPIC_API_KEY makes it read nicely.
const push = require('../lib/push');
const { calls } = require('./call-reminders');
const { findZoom, zoomReady } = require('../lib/zoom');
const { recapEmail, SITE } = require('../lib/emails');
const j = (r) => r.json().catch(() => null);
const SAV = 'savannah@colourmeneurospicy.com.au';

function nextSteps(summary) {
  const t = String(summary || ''), i = t.search(/\n\s*(next steps|action items)\s*:?\s*\n/i), out = { todo: [], coach: [] };
  if (i < 0) return out;
  t.slice(i).split('\n').forEach(l => { const m = /^\s*[•\-*·]\s*(?:([^:]{2,40}):\s*)?(.+)$/.exec(l); if (!m) return; (/^(savannah|sav|coach)\b/i.test(m[1] || '') ? out.coach : out.todo).push(m[2].trim()); });
  return out;
}
async function aiRecap(first, summary, weeksList) {
  const key = String(process.env.ANTHROPIC_API_KEY || '').replace(/\s+/g, '');
  const ns = nextSteps(summary);
  if (!key) return { points: [], todo: ns.todo.slice(0, 8), coach: ns.coach.slice(0, 6) };
  const prompt = 'This is the Zoom AI summary of a 1:1 coaching call between Savannah (the coach) and her client ' + first + '. Write 3 or 4 short takeaways for the session recap email Savannah will send ' + first + '. Write to them directly ("you"), in Savannah\'s warm, direct, Australian voice. Each under 30 words. Only coaching insights from the call: leave out anything about health, diagnoses, therapy, sex, family or trauma. Also rewrite their next steps (to do, written to them as "you") and Savannah\'s own actions (what she\'ll do, written to them, e.g. "Send you…", "Fix…"), keeping the meaning, short and plain. Also, if Savannah says which part of the Breakthrough course they should work on or finish before the next call, put its week number in "aim" (a number from the list below, or "money" for Money Magic); otherwise null. Reply with ONLY JSON: {"points": [], "todo": [], "coach": [], "aim": null}.\n\nCOURSE WEEKS:\n' + (weeksList || '') + '\n\nTHEIR NEXT STEPS:\n' + ns.todo.join('\n') + '\n\nSAVANNAH\'S ACTIONS:\n' + ns.coach.join('\n') + '\n\nSUMMARY:\n' + String(summary).slice(0, 12000);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5', max_tokens: 1500, messages: [{ role: 'user', content: prompt }] }) });
    const d = await r.json(), text = (d.content || []).filter(c => c.type === 'text').map(c => c.text).join(''), J = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    const L = a => (Array.isArray(a) ? a : []).map(x => String(x || '').trim().slice(0, 400)).filter(Boolean).slice(0, 8);
    // their app's week number → the course data's week (Week 1 = 0, Week 2 = 1 …, Money Magic = 99)
    const an = /money/i.test(String(J.aim)) ? 99 : Number(J.aim), aim = an === 99 ? { week: 99 } : an >= 1 && an <= 20 ? { week: an === 1 ? 0 : an - 1 } : null;
    return { points: L(J.points), todo: L(J.todo).length ? L(J.todo) : ns.todo.slice(0, 8), coach: L(J.coach).length ? L(J.coach) : ns.coach.slice(0, 6), aim };
  } catch (e) { return { points: [], todo: ns.todo.slice(0, 8), coach: ns.coach.slice(0, 6) }; }
}

// the course weeks as the app numbers them, so the recap can say which one to work on next
let WEEKS_TXT = null;
async function weeksText() {
  if (WEEKS_TXT != null) return WEEKS_TXT;
  let course = null; try { const r = await push.svc('app_settings?select=value&key=eq.course').then(x => x.json()); course = r && r[0] && r[0].value; } catch (e) {}
  if (!course) course = require('../lib/pace').defCourse();
  WEEKS_TXT = ((course && course.weeks) || []).map(w => Number(w.week) === 99 ? 'money: ' + (w.title || 'Money Magic') : 'Week ' + (Number(w.week) === 0 ? 1 : Number(w.week) + 1) + ': ' + (w.title || '')).join('\n');
  return WEEKS_TXT;
}

// which of the open action items (theirs and Sav's, from earlier calls) the new call says are now done
const tickKey = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 80);
async function aiDone(items, summary) {
  const key = String(process.env.ANTHROPIC_API_KEY || '').replace(/\s+/g, '');
  if (!key || !items.length) return [];
  const prompt = 'Here are open action items from earlier coaching calls (some for the client, some for Savannah the coach), then the summary of the newest call. List ONLY the items the newest call clearly says are now done or completed. Copy each one word for word. If none, return an empty list. Reply with ONLY JSON: {"done": []}.\n\nOPEN ITEMS:\n' + items.map(t => '- ' + t).join('\n') + '\n\nNEWEST CALL SUMMARY:\n' + String(summary).slice(0, 10000);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5', max_tokens: 800, messages: [{ role: 'user', content: prompt }] }) });
    const d = await r.json(), text = (d.content || []).filter(c => c.type === 'text').map(c => c.text).join(''), J = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    const want = {}; items.forEach(t => { want[tickKey(t)] = t; });
    return (Array.isArray(J.done) ? J.done : []).map(t => want[tickKey(t)]).filter(Boolean);
  } catch (e) { return []; }
}

exports.handler = async () => {
  if (!process.env.GCAL_ICS_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY || !zoomReady() || !process.env.RESEND_API_KEY) return { statusCode: 200, body: 'not set up' };
  const st = ((await push.svc('app_settings?select=value&key=eq.autoRecap').then(j)) || [])[0];
  if (st && st.value && st.value.on === false) return { statusCode: 200, body: 'switched off' };
  const now = Date.now();
  const list = (await calls(now - 2 * 864e5, now)).filter(c => c.kind === '1:1' && c.who.length === 1 && (c.ev.end ? Date.parse(c.ev.end) : c.ev.ms + 3600e3) < now - 45 * 60e3);
  if (!list.length) return { statusCode: 200, body: 'no calls to recap' };
  const ids = Array.from(new Set(list.map(c => c.who[0].id)));
  const [logs, coaches, contracts] = await Promise.all([
    push.svc('client_data?select=user_id,value&key=eq.bt-recap-log&user_id=in.(' + ids.join(',') + ')').then(j),
    push.svc('coach_clients?select=client_id,data&client_id=in.(' + ids.join(',') + ')').then(j),
    push.svc('contracts?select=user_id,terms,status&user_id=in.(' + ids.join(',') + ')').then(j)
  ]);
  const logOf = {}; (logs || []).forEach(r => { try { logOf[r.user_id] = JSON.parse(r.value) || {}; } catch (e) { logOf[r.user_id] = {}; } });
  const coachOf = {}; (coaches || []).forEach(r => { coachOf[r.client_id] = r.data || {}; });
  const ctOf = {}; (contracts || []).forEach(r => { ctOf[r.user_id] = r; });
  // the coach dashboard knows each booking by its calendar UID, so that's the key everywhere
  // a repeating series shares one uid, so each occurrence gets its own key (uid@time); one-off events keep the plain uid they always had
  list.forEach(c => { c.key = c.ev.recurring ? (c.ev.calId || c.ev.id) : (c.ev.uid || c.ev.id); });
  const todo = list.filter(c => { const p = c.who[0], L = logOf[p.id] || {}, notes = ((ctOf[p.id] || {}).terms || {}).call || {}; return !L[c.key] && !((notes.notes || {})[c.key]) && !(coachOf[p.id] || {}).noAutoRecap && !(((coachOf[p.id] || {}).sessions || {})[c.key] || {}).recapAt; });
  if (!todo.length) return { statusCode: 200, body: 'all done already' };
  // what this call is called (Discovery call, Breakthrough call 3, ECT call 1…): counted from their past calls in the calendar,
  // using the names Sav set in the coach dashboard (1:1 calls → Settings → Call names)
  let hist = []; try { hist = (await calls(now - 400 * 864e5, now)).filter(h => h.kind === '1:1' && h.who.length === 1); } catch (e) {}
  const labelOf = (c) => {
    const p = c.who[0], cp = (coachOf[p.id] || {}).callPlan || {}, mine = hist.filter(h => h.who[0].id === p.id).sort((a, b) => a.ev.ms - b.ev.ms);
    const i = mine.findIndex(h => h.ev.ms === c.ev.ms); if (i < 0) return '';
    if (cp.discovery && i === 0) return 'discovery call';
    const k = i + 1 - (cp.discovery ? 1 : 0), prog = cp.prog != null ? String(cp.prog) : 'Breakthrough call', progN = cp.progN != null ? Number(cp.progN) || 0 : 8;
    if (prog && k <= progN) return prog + ' ' + k;
    const pn = prog ? progN : 0, bn = Number(cp.bonus) || 0;
    if (bn && k <= pn + bn) { const b = /call$/i.test(prog || 'Call') ? (prog || 'Call').replace(/\s*call$/i, ' bonus call') : prog + ' bonus call'; return b + (bn > 1 ? ' ' + (k - pn) : ''); }
    if (cp.after) return cp.after + ' ' + (k - pn - bn);
    return 'session ' + k;
  };
  const hist0 = () => hist;
  // other clients' names, so a meeting that clearly belongs to someone else is never used (rule 5)
  const allNames = Array.from(new Set(hist0().map(h => String(h.who[0].full_name || '').trim()).filter(Boolean)));
  const z = await findZoom(todo.map(c => { const fn = String(c.who[0].full_name || '').trim(); return { key: c.key, start: c.ev.start, zoom: c.ev.zoom || c.zoom || '', email: c.who[0].email || '', names: [fn, fn.split(' ')[0]], others: allNames.filter(n => n !== fn).flatMap(n => [n, n.split(' ')[0]]), needTranscript: false }; }));
  let sent = 0;
  for (const c of todo) {
    const p = c.who[0], rec = (z.found || {})[c.key];
    if (rec && rec.unsure) { // rule 7: couldn't be sure which Zoom meeting was theirs, so nothing is sent. Flag it for Sav
      const cd0 = Object.assign({}, coachOf[p.id] || {}); cd0.sessions = Object.assign({}, cd0.sessions || {});
      if (!(cd0.sessions[c.key] || {}).needsCheck) { cd0.sessions[c.key] = Object.assign({}, cd0.sessions[c.key] || {}, { needsCheck: rec.why || 'Couldn’t tell which Zoom meeting was this call', checkAt: now });
        await push.svc('coach_clients?on_conflict=client_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ client_id: p.id, data: cd0, updated_at: new Date().toISOString() }]) }); }
      continue;
    }
    if (!rec || !rec.summary) continue; // Zoom hasn't finished it yet: try again next hour
    // never write over a different call's notes (on 10 Dec a moved repeat call landed on the first call's record and replaced its summary)
    { const ex = ((coachOf[p.id] || {}).sessions || {})[c.key] || {}, day = x => new Date(x).toDateString();
      if (ex.summary && ((ex.start && day(ex.start) !== day(c.ev.start)) || (typeof ex.zoom === 'number' && ex.zoom < c.ev.ms - 864e5))) {
        const cd1 = Object.assign({}, coachOf[p.id] || {}); cd1.sessions = Object.assign({}, cd1.sessions || {});
        if (!(cd1.sessions[c.key] || {}).needsCheck) { cd1.sessions[c.key] = Object.assign({}, cd1.sessions[c.key], { needsCheck: 'This call shares a record with an earlier call, so nothing was sent. Re-pull it from Zoom.', checkAt: now });
          await push.svc('coach_clients?on_conflict=client_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ client_id: p.id, data: cd1, updated_at: new Date().toISOString() }]) }); }
        continue;
      } }
    const first = String(p.full_name || '').split(' ')[0];
    const R = await aiRecap(first, rec.summary, await weeksText());
    if (!R.points.length && !R.todo.length) continue;
    // log first, so a retry can never send twice
    const L = Object.assign({}, logOf[p.id] || {}); L[c.key] = now; Object.keys(L).forEach(k => { if (now - L[k] > 60 * 864e5) delete L[k]; });
    const sv = await push.svc('client_data?on_conflict=user_id,key', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ user_id: p.id, key: 'bt-recap-log', value: JSON.stringify(L), updated_at: new Date().toISOString() }]) });
    if (!sv.ok) continue;
    // into their app
    const ct = ctOf[p.id];
    if (ct) {
      const t = Object.assign({}, ct.terms || {}); t.call = Object.assign({}, t.call || {}); t.call.notes = Object.assign({}, t.call.notes || {});
      t.call.notes[c.key] = Object.assign({ start: c.ev.start, points: R.points, todo: R.todo, coach: R.coach, at: now, auto: true }, R.aim ? { aim: R.aim } : {});
      await push.svc('contracts?user_id=eq.' + p.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ terms: t, updated_at: new Date().toISOString() }) });
    }
    // onto their page in the coach dashboard
    const cd = Object.assign({}, coachOf[p.id] || {}); cd.sessions = Object.assign({}, cd.sessions || {});
    // tick off anything from before that this call says is done (theirs and Sav's), so Sav doesn't have to
    try {
      const ticks = Object.assign({}, cd.ticks || {}), loops = (cd.loops || []).map(l => Object.assign({}, l)), br = cd.brief || {};
      const prevNotes = Object.keys((((ct || {}).terms || {}).call || {}).notes || {}).filter(k => k !== c.key).map(k => ct.terms.call.notes[k]);
      const open = Array.from(new Set([].concat(br.accountable || [], br.mine || [], ...prevNotes.map(n => [].concat(n.todo || [], n.coach || [])), loops.filter(l => !l.done).map(l => l.text))))
        .filter(t => t && !ticks[tickKey(t)]).slice(0, 40);
      const done = await aiDone(open, rec.summary);
      done.forEach(t => { ticks[tickKey(t)] = { at: now, auto: true, call: c.key }; loops.forEach(l => { if (!l.done && tickKey(l.text) === tickKey(t)) { l.done = now; l.auto = 'Done, from your call on ' + new Date(c.ev.start).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }); } }); });
      if (done.length) { cd.ticks = ticks; cd.loops = loops; }
    } catch (e) {}
    cd.sessions[c.key] = Object.assign({}, cd.sessions[c.key] || {}, { summary: rec.summary, video: rec.video || (cd.sessions[c.key] || {}).video || '', zoom: true, recapAt: now, autoRecap: true, start: c.ev.start });
    await push.svc('coach_clients?on_conflict=client_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ client_id: p.id, data: cd, updated_at: new Date().toISOString() }]) });
    // the email
    const n = Object.keys(((ct || {}).terms || {}).call && ct.terms.call.notes || {}).length + 1;
    const m = recapEmail({ first, n, label: labelOf(c), points: R.points, todo: R.todo, coach: R.coach, site: SITE, tier: p.tier === 'self_paced' ? 'self' : '' });
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || 'Savannah <hello@colourmeneurospicy.com.au>', to: [p.email], bcc: [SAV], reply_to: SAV, subject: m.subject, html: m.html }) });
    if (r.ok) sent++;
  }
  return { statusCode: 200, body: 'sent ' + sent };
};
