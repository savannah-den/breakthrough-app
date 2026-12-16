// Runs every hour (see netlify.toml). At the hour each client picked (in their own timezone) it sends
// at most ONE kind notification: come back to the course, add your day to the Energy Audit (in that week), today's reps, or a gentle 1% nudge.
// The rules live in netlify/lib/nudges.js. Scheduled runs only happen on the live site, not on previews.
const push = require('../lib/push');
const { pick } = require('../lib/nudges');
function dayIn(tz) { try { return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(new Intl.DateTimeFormat('en-AU', { timeZone: tz || 'Australia/Brisbane', weekday: 'short' }).format(new Date())); } catch (e) { return -1; } }
function hourIn(tz) { try { return Number(new Intl.DateTimeFormat('en-AU', { timeZone: tz || 'Australia/Brisbane', hour: 'numeric', hourCycle: 'h23' }).format(new Date())); } catch (e) { return -1; } }
const KEYS = ['bt-course', 'bt-vwork', 'bt-dose', 'cmn-companion', 'bt-energy-v1', 'coming-home-v3', 'bt-ch-sched', 'toward-or-away-v1'];

exports.handler = async () => {
  if (!push.ready()) return { statusCode: 200, body: 'not set up' };
  const rows = await (await push.svc('push_subs?select=endpoint,sub,tz,remind_hour,user_id')).json();
  // Sunday at 3pm (their time): look back on the week and plan the next one, for anyone using the Energy Audit
  const sunday = (rows || []).filter(r => dayIn(r.tz) === 0 && hourIn(r.tz) === 15);
  const due = (rows || []).filter(r => (r.remind_hour != null && hourIn(r.tz) === Number(r.remind_hour)) || sunday.indexOf(r) >= 0);
  if (!due.length) return { statusCode: 200, body: 'none due' };
  const ids = Array.from(new Set(due.map(r => r.user_id)));
  const [data, profs] = await Promise.all([
    push.svc('client_data?select=user_id,key,value&user_id=in.(' + ids.join(',') + ')&key=in.(' + KEYS.map(encodeURIComponent).join(',') + ')').then(r => r.json()),
    push.svc('profiles?select=id,full_name,created_at,is_admin&id=in.(' + ids.join(',') + ')').then(r => r.json())
  ]);
  const by = {}; (data || []).forEach(d => { (by[d.user_id] = by[d.user_id] || {})[d.key] = d.value; });
  const pr = {}; (profs || []).forEach(p => { pr[p.id] = p; });
  let sent = 0;
  for (const uid of ids) {
    const p = pr[uid] || {}; if (p.is_admin) continue;
    const subs = due.filter(r => r.user_id === uid);
    let msg = null;
    if (subs.some(r => sunday.indexOf(r) >= 0)) {
      let ea = {}; try { const v = (by[uid] || {})['bt-energy-v1']; ea = (typeof v === 'string' ? JSON.parse(v) : v) || {}; } catch (e) {}
      if (ea.setup || Object.keys(ea.days || {}).length) msg = { title: 'Sunday reset 🗓️', body: 'Look back at your week in your Energy Audit, then plan the next one to fill you up, not drain you.', url: '/?go=ea-audit#Energy' };
    }
    if (!msg && subs.some(r => r.remind_hour != null && hourIn(r.tz) === Number(r.remind_hour))) msg = pick(by[uid] || {}, { name: p.full_name, created: p.created_at ? Date.parse(p.created_at) : null, tz: subs[0].tz });
    if (msg) sent += await push.send(subs, { title: msg.title, body: msg.body, url: msg.url });
  }
  return { statusCode: 200, body: 'sent ' + sent };
};
