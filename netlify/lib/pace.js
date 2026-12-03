// Where a 1:1 client is up to vs where they should be: Week 1 done before call 1, Week 2 before call 2, and so on.
// Same rules as paceInfo() in public/js/course.js (the "Where you are · where you're heading" card on their Home).
const push = require('./push');
const j = (r) => r.json().catch(() => null);
let DEFAULT = null;
function defCourse() { if (!DEFAULT) { try { DEFAULT = require('../../src/course-outline.json'); } catch (e) { DEFAULT = { weeks: [] }; } } return DEFAULT; }
const tx = (v) => String(v || '').trim();
const WEEK_MINS = { 0: { v: 90, a: 20, j: 15 } }; // Week 1: about 1.5 hours of videos + 20 minutes of activities (Sav). Keep in step with course.js
const isAct = (l) => (l.res || []).length && ((!tx(l.video) && !tx(l.vimeo)) || /^(activity|embodiment)/i.test(l.title || ''));
function est(l) {
  const t = l.title || '', vid = tx(l.vimeo) || tx(l.video), v = l.mins || (vid ? 12 : 0), jn = (l.prompts || []).length;
  const jm = jn ? Math.min(20, 5 + (jn - 1) * 3) : 0, a = /^Embodiment: Energy Audit/i.test(t) ? 30 : (isAct(l) || /^(activity|embodiment|step \d)/i.test(t)) ? (/^embodiment/i.test(t) ? 20 : 15) : 0;
  return { v, j: jm, a };
}
function pace(course, done, callsDone) {
  done = done || {};
  const weeks = ((course && course.weeks) || []).filter(w => w.week !== 99 && (w.lessons || []).some(l => !isAct(l) && !l.optional));
  if (!weeks.length) return null;
  const vids = w => (w.lessons || []).filter(l => !isAct(l) && !l.optional && !/^bonus/i.test(l.title || '') && !/^embodiment/i.test(l.title || ''));
  const target = Math.min(weeks.length, callsDone + 1); let doneWeeks = 0;
  for (let i = 0; i < weeks.length; i++) { const ws = weeks[i].week === 0 ? (weeks[i].lessons || []).filter(l => !l.optional) : vids(weeks[i]); if (ws.every(l => done[l.id])) doneWeeks = i + 1; else break; }
  const todo = []; weeks.slice(0, target).forEach(w => (w.lessons || []).forEach(l => { if (!done[l.id] && !l.optional && !/^bonus/i.test(l.title || '')) todo.push({ l, e: est(l), act: isAct(l) || /^embodiment/i.test(l.title || '') }); }));
  // Sav's own week times win (a week's "mins", or WEEK_MINS); otherwise worked out from the lessons
  let good = 0, better = 0, best = 0;
  weeks.slice(0, target).forEach(w => {
    const ls = (w.lessons || []).filter(l => !l.optional && !/^bonus/i.test(l.title || '')), left = ls.length ? ls.filter(l => !done[l.id]).length / ls.length : 0;
    let v = 0, a = 0, jn = 0; ls.forEach(l => { const e = est(l); if (isAct(l) || /^embodiment/i.test(l.title || '')) a += e.a; else { v += e.v; jn += e.j; } });
    const o = w.mins || WEEK_MINS[w.week]; if (o) { v = Number(o.v) || v; if (o.a != null) a = Number(o.a); if (o.j != null) jn = Number(o.j); }
    good += v * left; better += (v + a) * left; best += (v + a + jn) * left;
  });
  good = Math.round(good); better = Math.round(better); best = Math.round(best);
  const wl = w => w.week === 0 ? 'Week 1' : 'Week ' + (w.week + 1); // same numbering the app shows
  return { target, targetLabel: wl(weeks[target - 1]), labels: weeks.map(w => w.week === 0 ? '1' : String(w.week + 1)), doneWeeks, behind: Math.max(0, target - doneWeeks), good, better, best, left: todo.map(x => String(x.l.title || '').trim()) };
}
// one client's pace, read from their saved progress (client_data 'bt-course') and the course Sav has saved (or the default)
async function paceFor(userId, callsDone, course) {
  if (!course) { const r = await push.svc('app_settings?select=value&key=eq.course').then(j); course = (r && r[0] && r[0].value) || defCourse(); }
  const r = await push.svc('client_data?select=value&key=eq.bt-course&user_id=eq.' + userId).then(j);
  let p = {}; try { p = JSON.parse((r && r[0] && r[0].value) || '{}') || {}; } catch (e) {}
  return pace(course, p.done, callsDone);
}
module.exports = { pace, paceFor, defCourse };
