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
// "by our next call": what Sav set in the coach dashboard, else what the last call's notes say to work on
// (a week, a module or a lesson by name), else one more week per call. Same as aimFrom() in public/js/course.js
function aimFrom(weeks, all, call, callsDone, now) {
  call = call || {}; now = now || Date.now();
  var NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  var appNo = function (w) { return Number(w.week) === 0 ? 1 : Number(w.week) + 1; };
  var low = function (t) { return String(t || '').toLowerCase(); };
  var notes = Object.keys(call.notes || {}).map(function (k) { return call.notes[k]; }).filter(function (n) { return n && n.start && Date.parse(n.start) < now; })
    .sort(function (a, b) { return String(b.start).localeCompare(String(a.start)); });
  var last = notes[0] || null, coach = call.aim && call.aim.week != null && call.aim.week !== '' ? call.aim : null;
  var pick = function (wk, from) {
    if (Number(wk) === 99) { var mw = (all || []).filter(function (w) { return Number(w.week) === 99; })[0]; return { target: 0, label: (mw && mw.title) || 'Money Magic', side: true, from: from }; }
    var i = -1; weeks.forEach(function (w, k) { if (Number(w.week) === Number(wk)) i = k; });
    return i < 0 ? null : { target: i + 1, from: from };
  };
  // 1. Sav chose it (and no newer call since)
  if (coach && (!last || !coach.at || coach.at >= Date.parse(last.start))) { var c1 = pick(coach.week, 'coach'); if (c1) return c1; }
  // 2. the last call's notes
  if (last) {
    if (last.aim && last.aim.week != null) { var c2 = pick(last.aim.week, 'call'); if (c2) return c2; }
    var txt = low([].concat(last.todo || [], last.points || [], last.next || []).join(' \n ')), tasks = low([].concat(last.todo || [], last.next || []).join(' \n ')); // names of lessons only count in their tasking
    var best = 0, side = null, m, re = /week\s*(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\b/g;
    while ((m = re.exec(txt))) { var no = NUM[m[1]] || Number(m[1]); weeks.forEach(function (w, k) { if (appNo(w) === no) best = Math.max(best, k + 1); }); }
    weeks.forEach(function (w, k) {
      if (w.title && w.title.length >= 6 && !/coming soon/i.test(w.title) && tasks.indexOf(low(w.title)) >= 0) best = Math.max(best, k + 1);
      (w.lessons || []).forEach(function (l) { var t = low(l.title).replace(/^(lesson|step|activity|embodiment)\s*\d*\s*[:·.-]?\s*/, '').trim(); if (t.length >= 10 && tasks.indexOf(t) >= 0) best = Math.max(best, k + 1); });
    });
    (all || []).forEach(function (w) { if (Number(w.week) === 99 && (/\bmoney\b/.test(txt) || (w.title && txt.indexOf(low(w.title)) >= 0))) side = w.title || 'Money Magic'; });
    if (best) return { target: best, from: 'call' };
    if (side) return { target: 0, label: side, side: true, from: 'call' };
  }
  // 3. one week per call
  return { target: Math.min(weeks.length, callsDone + 1), from: 'auto' };
}
function pace(course, done, callsDone, call) {
  done = done || {};
  const weeks = ((course && course.weeks) || []).filter(w => w.week !== 99 && (w.lessons || []).some(l => !isAct(l) && !l.optional));
  if (!weeks.length) return null;
  const vids = w => (w.lessons || []).filter(l => !isAct(l) && !l.optional && !/^bonus/i.test(l.title || '') && !/^embodiment/i.test(l.title || ''));
  let doneWeeks = 0;
  for (let i = 0; i < weeks.length; i++) { const ws = weeks[i].week === 0 ? (weeks[i].lessons || []).filter(l => !l.optional) : vids(weeks[i]); if (ws.every(l => done[l.id]) || (weeks[i].week === 0 && call && call.wk1Done)) doneWeeks = i + 1; else break; }
  const aim = aimFrom(weeks, course.weeks, call, callsDone);
  const target = aim.side ? Math.max(1, Math.min(weeks.length, doneWeeks)) : Math.max(1, Math.min(weeks.length, aim.target));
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
  return { target, side: !!aim.side, targetLabel: aim.side ? aim.label : wl(weeks[target - 1]), labels: weeks.map(w => w.week === 0 ? '1' : String(w.week + 1)), doneWeeks, behind: Math.max(0, target - doneWeeks), good, better, best, left: todo.map(x => String(x.l.title || '').trim()) };
}
// one client's pace, read from their saved progress (client_data 'bt-course') and the course Sav has saved (or the default)
async function paceFor(userId, callsDone, course, call) {
  if (!course) { const r = await push.svc('app_settings?select=value&key=eq.course').then(j); course = (r && r[0] && r[0].value) || defCourse(); }
  const r = await push.svc('client_data?select=value&key=eq.bt-course&user_id=eq.' + userId).then(j);
  let p = {}; try { p = JSON.parse((r && r[0] && r[0].value) || '{}') || {}; } catch (e) {}
  return pace(course, p.done, callsDone, call);
}
module.exports = { pace, paceFor, defCourse, aimFrom };
