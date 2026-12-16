// Zoom helpers shared by the coach dashboard (functions/zoom.js) and the automatic call recaps (functions/auto-recaps.js).
const Z = 'https://api.zoom.us/v2';
const WINDOW = 90 * 60000; // a meeting within 90 minutes of the booked time counts as that session

async function token() {
  const id = process.env.ZOOM_CLIENT_ID, secret = process.env.ZOOM_CLIENT_SECRET, acct = process.env.ZOOM_ACCOUNT_ID;
  const r = await fetch(`https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(acct)}`, { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(id + ':' + secret).toString('base64') } });
  if (!r.ok) throw new Error('Zoom login failed (' + r.status + ')');
  return (await r.json()).access_token;
}
const day = d => new Date(d).toISOString().slice(0, 10);
const uuidPath = u => (/^\/|\/\//.test(u) ? encodeURIComponent(encodeURIComponent(u)) : encodeURIComponent(u));
function vtt(text) {
  const out = []; let who = '';
  String(text || '').split(/\r?\n/).forEach(l => {
    if (!l.trim() || /^WEBVTT/.test(l) || /-->/.test(l) || /^\d+$/.test(l.trim())) return;
    const m = /^([^:]{1,40}):\s*(.*)$/.exec(l.trim());
    if (m) { if (m[1] !== who) { who = m[1]; out.push('\n' + who + ': ' + m[2]); } else out.push(m[2]); } else out.push(l.trim());
  });
  return out.join(' ').replace(/ \n/g, '\n').trim();
}
function summaryText(s) {
  if (!s) return '';
  const parts = [];
  if (s.summary_overview) parts.push(s.summary_overview);
  (s.summary_details || []).forEach(d => parts.push((d.label ? d.label + ': ' : '') + (d.summary || '')));
  if (s.next_steps && s.next_steps.length) parts.push('Next steps:\n• ' + s.next_steps.join('\n• '));
  if (!parts.length && s.summary_content) parts.push(s.summary_content);
  return parts.join('\n\n').trim();
}


const zoomReady = () => !!(process.env.ZOOM_ACCOUNT_ID && process.env.ZOOM_CLIENT_ID && process.env.ZOOM_CLIENT_SECRET);
// want: [{ key, start, zoom (the invite's Zoom link), names (the client's name bits), email, others (other clients' names), needSummary, needTranscript }] → { found: { key: { topic, video, transcript, summary } } } or { error }
async function findZoom(want) {
  let tok; try { tok = await token(); } catch (e) { return { error: String(e.message || e), found: {} }; }
  const H = { Authorization: 'Bearer ' + tok };
  const first = Math.min(...want.map(s => Date.parse(s.start))) - 864e5, last = Math.min(Date.now(), Math.max(...want.map(s => Date.parse(s.start))) + 864e5);
  // Zoom only lists 30 days at a time
  const meetings = [], summaries = [];
  for (let a = first; a < last; a += 30 * 864e5) {
    const from = day(a), to = day(Math.min(last, a + 29 * 864e5));
    try {
      const r = await fetch(`${Z}/users/${encodeURIComponent(process.env.ZOOM_USER_EMAIL || 'me')}/recordings?page_size=300&from=${from}&to=${to}`, { headers: H });
      if (r.ok) ((await r.json()).meetings || []).forEach(m => meetings.push(m));
    } catch (e) {}
    try {
      const r = await fetch(`${Z}/meetings/meeting_summaries?page_size=300&from=${from}T00:00:00Z&to=${to}T23:59:59Z`, { headers: H });
      if (r.ok) ((await r.json()).summaries || []).forEach(s => summaries.push(s));
    } catch (e) {}
  }
  const found = {};
  // who was in each meeting (Zoom's participant list). Used to make sure a summary really is that client's call.
  const people = {};
  const whoWasIn = async (uuid) => {
    if (!uuid) return null; if (people[uuid] !== undefined) return people[uuid];
    try { const r = await fetch(`${Z}/past_meetings/${uuidPath(uuid)}/participants?page_size=100`, { headers: H }); people[uuid] = r.ok ? ((await r.json()).participants || []).map(x => ({ name: String(x.name || '').toLowerCase(), email: String(x.user_email || '').toLowerCase() })) : null; }
    catch (e) { people[uuid] = null; }
    return people[uuid];
  };
  // ONE LIST OF CANDIDATES: every Zoom meeting (recording or AI summary) that started within 90 min of the booking
  const cands = {};
  meetings.forEach(m => { const k = m.uuid || String(m.id) + m.start_time; cands[k] = Object.assign(cands[k] || {}, { uuid: m.uuid, number: String(m.id || ''), topic: m.topic, start: m.start_time, mins: Number(m.duration) || 0, m }); });
  summaries.forEach(x => { const k = x.meeting_uuid || String(x.meeting_id) + x.meeting_start_time, st = x.meeting_start_time || x.summary_start_time, en = x.meeting_end_time || x.summary_end_time;
    cands[k] = Object.assign(cands[k] || {}, { uuid: x.meeting_uuid, number: String(x.meeting_id || x.meeting_number || ''), topic: (cands[k] || {}).topic || x.meeting_topic, start: (cands[k] || {}).start || st, mins: (cands[k] || {}).mins || (en ? (Date.parse(en) - Date.parse(st)) / 60000 : 0), sm: x }); });
  const all = Object.keys(cands).map(k => cands[k]);
  await Promise.all(want.map(async s => {
    // THE RULES (written up for Sav in the project doc "Zoom recap matching rules"):
    //  1. Only meetings that started within 90 minutes of the booked time are looked at.
    //  2. Never a meeting with only Sav in it, or one shorter than 10 minutes (e.g. waiting alone in the last client's room).
    //  3. SURE: the client is in Zoom's participant list (their email, full name or first name).
    //  4. LIKELY: no participant list, but the client's name is in the Zoom topic, or it's the Zoom room from their invite.
    //  5. Never a meeting whose participants or topic name a different client, even if it's the closest in time.
    //  6. If two meetings tie, the one closest to the booked time wins.
    //  7. If nothing is SURE or LIKELY, nothing is sent: the call is flagged for Sav to check in the coach dashboard.
    const t = Date.parse(s.start), num = String((/\/j\/(\d{9,12})/.exec(s.zoom || '') || [])[1] || '');
    const names = (s.names || []).map(x => String(x || '').toLowerCase().trim()).filter(x => x.length > 2), email = String(s.email || '').toLowerCase();
    const others = (s.others || []).map(x => String(x || '').toLowerCase().trim()).filter(x => x.length > 2 && names.indexOf(x) < 0);
    const has = (txt, list) => list.some(n => new RegExp('\\b' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(txt));
    const near = all.filter(c => c.start && Math.abs(Date.parse(c.start) - t) <= WINDOW && !(c.mins && c.mins < 10));
    const judged = [];
    for (const c of near.slice(0, 8)) {
      const ppl = await whoWasIn(c.uuid), topic = String(c.topic || '').toLowerCase();
      let level = 0, why = '';
      if (ppl && ppl.length) {
        const guests = ppl.filter(p => !/savannah|^sav\b/.test(p.name) && !/colourmeneurospicy/.test(p.email));
        if (!guests.length) { judged.push({ c, level: -1, why: 'only you were in it' }); continue; }
        if (guests.some(p => (email && p.email === email) || has(p.name, names))) { level = 3; why = 'they were in the meeting'; }
        else if (guests.some(p => has(p.name, others))) { judged.push({ c, level: -1, why: 'a different client was in it' }); continue; }
      }
      if (!level && has(topic, others) && !has(topic, names)) { judged.push({ c, level: -1, why: 'the Zoom topic names a different client' }); continue; }
      if (!level && names.length && has(topic, names)) { level = 2; why = 'their name is in the Zoom topic'; }
      if (!level && num && c.number === num) { level = 2; why = 'it was the Zoom room from their invite'; }
      judged.push({ c, level, why });
    }
    const ok = judged.filter(x => x.level >= 2).sort((a, b) => b.level - a.level || Math.abs(Date.parse(a.c.start) - t) - Math.abs(Date.parse(b.c.start) - t))[0];
    if (!ok) { if (near.length) found[s.key] = { unsure: true, why: judged.map(x => '“' + (x.c.topic || 'Zoom meeting') + '” at ' + new Date(x.c.start).toISOString().slice(11, 16) + ' UTC: ' + (x.why || 'couldn’t tell who was in it')).join('; ') }; return; }
    const m = ok.c.m || null, sm = ok.c.sm || null;
    if (!m && !sm) return;
    const rec = { topic: (m && m.topic) || (sm && sm.meeting_topic) || '', confidence: ok.level === 3 ? 'sure' : 'likely', why: ok.why };
    if (m) {
      rec.video = m.share_url || '';
      const tr = (m.recording_files || []).find(f => f.file_type === 'TRANSCRIPT' || f.recording_type === 'audio_transcript');
      if (tr && tr.download_url && s.needTranscript !== false) {
        try { const r = await fetch(tr.download_url, { headers: H, redirect: 'follow' }); if (r.ok) rec.transcript = vtt(await r.text()).slice(0, 80000); } catch (e) {}
      }
    }
    const uuid = (sm && sm.meeting_uuid) || (m && m.uuid);
    if (uuid && s.needSummary !== false) {
      try { const r = await fetch(`${Z}/meetings/${uuidPath(uuid)}/meeting_summary`, { headers: H }); if (r.ok) rec.summary = summaryText(await r.json()).slice(0, 20000); } catch (e) {}
    }
    found[s.key] = rec;
  }));
  return { found };
}
module.exports = { findZoom, zoomReady, summaryText };
