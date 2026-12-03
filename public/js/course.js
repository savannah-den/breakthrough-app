/* The in-app Breakthrough course, profile, home reminders and the avatar in the header.
   - Course content (weeks, lessons, Vimeo links, descriptions, journal prompts, resources,
     transcripts) comes from app_settings "course", which Sav edits in the coach dashboard.
     Until she saves one, the outline from the self-paced companion is used (course-data.js).
   - Self-paced: each lesson unlocks when the one before it is finished (no drip).
   - Journal answers share storage with the Journal tab (cmn-companion → j[lessonId_questionIndex]).
   - Progress lives in localStorage "bt-course" and syncs to the account like everything else. */
(function () {
  'use strict';
  var APP = null, h = null, DAY = 86400000;
  var K = { notes: 'bt-notes', jlog: 'bt-jlog', wins: 'bt-wins', prog: 'bt-course', prof: 'bt-profile', comp: 'cmn-companion', one: 'cmn-1to1-dashboard', rep: 'cmn-rep-results', dis: 'bt-dismissed' };

  function rd(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function tx(v) { return String(v == null ? '' : v).trim(); }
  function fmt(d) { return d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* Hand-drawn look for every logo/illustration (same wobble as the What If and Breaking Out logos) */
  function handDefs() {
    if (document.getElementById('bt-hand-defs') || !document.body) return;
    var d = document.createElement('div'); d.id = 'bt-hand-defs'; d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.innerHTML = '<svg width="0" height="0" focusable="false"><defs>' +
      '<filter id="bt-hand-s" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="41"/><feDisplacementMap in="SourceGraphic" scale="1.7"/></filter>' +
      '<filter id="bt-hand" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="41"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter>' +
      '<filter id="bt-hand-b" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="17"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter>' +
      '<filter id="bt-hand-l" x="-6%" y="-6%" width="112%" height="112%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="63"/><feDisplacementMap in="SourceGraphic" scale="3.4"/></filter>' +
      '</defs></svg>';
    document.body.appendChild(d);
  }
  function handify(svg, id) { if (!svg || svg.indexOf('bt-hand') >= 0) return svg; handDefs(); var i = svg.indexOf('>', svg.indexOf('<svg')) + 1, j = svg.lastIndexOf('</svg>'); if (i <= 0 || j < 0) return svg; return svg.slice(0, i) + '<g filter="url(#' + (id || 'bt-hand') + ')">' + svg.slice(i, j) + '</g>' + svg.slice(j); }
  window.BT_HAND = { defs: handDefs, wrap: handify };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', handDefs); else handDefs();
  function playground() { return !!window.BT_DEMO || (window.BT_CONFIG || {}).supabaseUrl === 'playground'; }

  /* ---------------- course content ---------------- */
  function fromDefault() { var d = window.BT_COURSE_DEFAULT; return JSON.parse(JSON.stringify(d && d.weeks ? d : { weeks: [] })); }
  var DEF = null;
  function course() {
    var c = APP && APP.state.settings.course;
    if (c && c.weeks && c.weeks.length) { if (!c.__patched && window.BT_PATCH_COURSE) { window.BT_PATCH_COURSE(c); c.__patched = 1; } return c; }
    return DEF || (DEF = fromDefault());
  }
  function allLessons() {
    var out = [];
    course().weeks.forEach(function (w) { (w.lessons || []).forEach(function (l) { out.push({ w: w, l: l }); }); });
    return out;
  }
  function findLesson(id) { return allLessons().filter(function (x) { return x.l.id === id; })[0] || null; }
  // a resource opens with its week, or (if it has "after") only once that lesson is done, e.g. the Energy Audit after Week 3 Lesson 6
  function resOpen(r) { if (!r) return false; var wk = !r.week || isOpen(r.week); if (r.after && !peek()) return wk && !!prog().done[r.after]; return wk; }
  function resWhy(r) { if (r && r.after && !peek() && (!r.week || isOpen(r.week)) && !prog().done[r.after]) { var f = findLesson(r.after); return 'Unlocks when you finish ' + (f ? wkL(f.w.week) + ', ' + f.l.title.replace(/^Lesson (\d+):.*/, 'Lesson $1') : 'the lesson before it'); } return r ? unlockText(r.week) : ''; }
  function resource(id) { return (window.BT_RESOURCES || []).filter(function (r) { return r.id === id; })[0] || null; }

  /* ---------------- unlocking ----------------
     No drip: a lesson opens as soon as every earlier lesson is finished (bonus/optional ones don't count),
     so she goes at her own pace.
     Sav can open weeks early per student in the coach dashboard. */
  function startDate() {
    var p = APP && APP.state.profile, d = p && p.program_start ? new Date(p.program_start + 'T00:00:00') : p && p.created_at ? new Date(p.created_at) : null;
    if (d && !isNaN(d)) d.setHours(0, 0, 0, 0);
    if (!d || isNaN(d)) { d = new Date(); d.setHours(0, 0, 0, 0); }
    return d;
  }
  function opensOn(n) { return new Date(startDate().getTime() + Math.max(0, n - 1) * 7 * DAY); }
  // Sav's own admin login (not 'view as' or the new-client trial): everything open
  // playground "new client" journeys: Sav sees exactly what a client sees, locks and all
  // Sav's "Open the app" button (?asclient=1): everything stays unlocked, but she sees it the way a client does,
  // without her own 1:1 setup tests or the coach-only bits. Lasts for this browser tab.
  function coachAsClient() { try { if (/[?&]asclient=1/.test(location.search)) sessionStorage.setItem('bt-asclient', '1'); return !!(APP && APP.state && APP.state.isAdmin && sessionStorage.getItem('bt-asclient') === '1'); } catch (e) { return false; } }
  function asClient() { var d = window.BT_DEMO; return !!(d && (d.fresh || d.skip || d.asClient)); }
  // Week 1 is the Set yourself up for success mini course, so course weeks show one higher than their number in the data
  function wkN(n) { n = Number(n); return n >= 1 ? n + 1 : n; }
  // the BONUS week (Money Magic) is week 99 in the data
  function wkL(n) { return Number(n) === 99 ? 'BONUS' : 'Week ' + wkN(n); } window.BT_WKL = wkL;
  window.BT_WK = wkN;
  function peek() { return !!(window.BT_DEMO && window.BT_DEMO.peek) || !!(APP && APP.state && APP.state.isAdmin && !asClient()); }
  function override() { if ((window.BT_DEMO && window.BT_DEMO.unlock) || (APP && APP.state && APP.state.isAdmin && !asClient())) return 'all'; if (window.BT_DEMO && window.BT_DEMO.openTo) return window.BT_DEMO.openTo; /* playground walkthroughs: weeks open up to here */ /* playground: everything unlocked */ var uid = APP && APP.state.user && APP.state.user.id; return ((APP && APP.state.settings.unlocks) || {})[uid]; }
  function bypass(week) { var ov = override(); if (founder()) { var fc = founderCap(); return fc == null || week <= fc; } return ov === 'all' || (typeof ov === 'number' && week <= ov); }
  function dripped(week) { return true; } // no drip: everything opens at her own pace, in order
  // Founding Members (the 'Founding Member' tag on their client profile): they've done Breakthrough before, so they can explore
  // in any order, everything up to and including the Energy Audit (Week 2 in the data), plus any later week Sav opens for
  // her 1:1 clients (spCap) or for them personally. Everything after that says Coming soon.
  function founder() { if (peek()) return false; var t = APP && APP.state && APP.state.profile && APP.state.profile.tags; return Array.isArray(t) && t.some(function (x) { return /founding/i.test(String((x && x.t) || x || '')); }); }
  // The BONUS week (Money Magic) is locked for clients unless Sav gives them the 'Money Magic' tag on their client profile.
  // Sav's own login (and the playground 'everything unlocked' views) always see it.
  function bonusOk() { if (peek() || (window.BT_DEMO && window.BT_DEMO.unlock)) return true; var t = APP && APP.state && APP.state.profile && APP.state.profile.tags; return Array.isArray(t) && t.some(function (x) { return x && /money\s*magic/i.test(String(x.t || x || '')); }); }
  window.BT_BONUS_OK = bonusOk;
  function founderCap() { var ov = override(); if (ov === 'all') return null; return Math.max(2, spCapSetting(), typeof ov === 'number' ? ov : 0); }
  // 1:1 clients: Sav opens each week herself from the coach dashboard (Week 1 to start), so they can't run ahead of what she's built
  function oneCap() {
    if (founder()) return founderCap();
    if (!APP || APP.state.tier !== 'private') return null;
    if (peek()) return null;
    var ov = override(); return ov === 'all' ? null : typeof ov === 'number' ? ov : 1;
  }
  // Self-paced: a new week every 7 days from their start, but never past the week Sav has opened for her 1:1 clients
  // (app setting "spCap": Week 1 until she opens Week 2 for a 1:1 client). Sav can still open more for one person from the coach dashboard.
  function timeWeek() { return 1 + Math.floor((Date.now() - startDate().getTime()) / (7 * DAY)); }
  function spCapSetting() { var v = Number(APP && APP.state.settings.spCap); return v >= 1 ? v : 1; }
  function selfCap() {
    if (founder()) return founderCap();
    if (!APP || APP.state.tier === 'private' || peek()) return null;
    var ov = override(); if (ov === 'all') return null;
    var cap = Math.min(timeWeek(), spCapSetting());
    return typeof ov === 'number' ? Math.max(cap, ov) : cap;
  }
  function heldWhy(week) {
    if (founder()) return 'Coming soon';
    if (APP && APP.state.tier === 'private') return 'Sav opens Week ' + wkN(week) + ' for you when you’re ready';
    return week > spCapSetting() || week <= timeWeek() ? 'Opening soon. You’ll get a notification and an email the moment it’s ready' : 'Opens ' + fmt(opensOn(week));
  }
  // activities that do hold the next lesson back: they tick off as soon as she opens that resource
  var GATE_ACTS = { w4b2: 1 };
  var BONUS_WHY = 'A bonus. Ask Sav if you’d like it opened for you';
  function locks() {
    var p = prog(), info = { lessons: {}, weeks: {} }, blocked = null, prevW = null;
    course().weeks.forEach(function (w) {
      var ls = w.lessons || [], dr = dripped(w.week), cap = oneCap(); if (cap == null) cap = selfCap(); var held = cap != null && w.week > cap && w.week !== 99;
      var wOpen = w.week === 99 ? bonusOk() : dr && !held && (((cap == null || founder()) && bypass(w.week)) || !blocked);
      var after = prevW ? (prevW.week === 0 ? 'the Introduction' : wkL(prevW.week)) : '';
      info.weeks[w.week] = { open: wOpen, why: w.week === 99 ? (wOpen ? '' : BONUS_WHY) : held ? heldWhy(w.week) : !dr ? 'Opens ' + fmt(opensOn(w.week)) : !wOpen ? (after && blocked.w !== w ? 'Unlocks when you finish ' + after : 'Unlocks when you finish “' + blocked.l.title + '”') : '' };
      if (ls.length) prevW = w;
      ls.forEach(function (l) {
        var open = w.week === 99 ? bonusOk() : dr && !held && (((cap == null || founder()) && bypass(w.week)) || !blocked || ((l.res || [])[0] === 'intent' && w.week === 0)); // Setting Intentions is never locked
        info.lessons[l.id] = { open: open, why: w.week === 99 ? (open ? '' : BONUS_WHY) : held ? heldWhy(w.week) : !dr ? 'Opens ' + fmt(opensOn(w.week)) : !open ? 'Finish “' + blocked.l.title + '” first' : '' };
        if (!blocked && !p.done[l.id] && !l.optional && (!isActivityCard(l) || GATE_ACTS[l.id]) && !/^embodiment/i.test(l.title || '')) blocked = { w: w, l: l }; // activities never block, except the ones in GATE_ACTS
      });
    });
    return info;
  }
  function lessonOpen(id) { var x = locks().lessons[id]; return !!(x && x.open); }
  function lessonWhy(id) { var x = locks().lessons[id]; return x ? x.why : ''; }
  function isOpen(week) { var x = locks().weeks[week]; return !!(x && x.open); }
  function unlockedWeek() {
    var lw = locks().weeks, max = 0;
    Object.keys(lw).forEach(function (k) { if (lw[k].open && +k !== 99) max = Math.max(max, +k); });
    return max;
  }
  function unlockText(n) { var x = locks().weeks[n]; return !x ? '' : x.open ? 'Open now' : x.why; }

  /* ---------------- progress ---------------- */
  // Founding Members: noted in their course progress so the resource pages (which can't see the profile) open fully too
  function syncFounder() { try { if (!APP || !APP.state || !APP.state.profile) return; var f = founder(), p = prog(); if (!!p.founder !== f) { if (f) p.founder = true; else delete p.founder; wr(K.prog, p); } } catch (e) {} }
  function prog() { var p = rd(K.prog) || {}; p.done = p.done || {}; p.pct = p.pct || {}; p.pos = p.pos || {}; return p; }
  function saveProg(fn) { var p = prog(); fn(p); wr(K.prog, p); return p; }
  function openLessons() { var L = locks().lessons; return allLessons().filter(function (x) { return L[x.l.id] && L[x.l.id].open; }); }
  // activities she's moved past (a later lesson is done) but hasn't done yet
  function skippedActs() {
    var all = allLessons(), p = prog(), lastDone = -1;
    all.forEach(function (x, i) { if (p.done[x.l.id]) lastDone = i; });
    return all.filter(function (x, i) { return i < lastDone && isActivityCard(x.l) && !p.done[x.l.id] && lessonOpen(x.l.id); });
  }
  function upNext() {
    var list = openLessons(), p = prog(), skip = {};
    skippedActs().forEach(function (x) { skip[x.l.id] = 1; });
    list = list.filter(function (x) { return !skip[x.l.id]; });
    if (!list.length) return null;
    if (p.last) {
      var i = list.map(function (x) { return x.l.id; }).indexOf(p.last);
      if (i >= 0 && !p.done[p.last]) return list[i];
    }
    return list.filter(function (x) { return !p.done[x.l.id] && !x.l.optional; })[0] || list.filter(function (x) { return !p.done[x.l.id]; })[0] || null;
  }
  function stats() {
    var all = allLessons(), p = prog();
    var done = all.filter(function (x) { return p.done[x.l.id]; }).length;
    return { total: all.length, done: done, open: openLessons().length, pct: all.length ? Math.round(100 * done / all.length) : 0 };
  }

  /* ---------------- journal (shared with the Journal tab) ---------------- */
  function comp() { return rd(K.comp) || {}; }
  function setJournal(key, val) { var d = comp(); d.j = Object.assign({}, d.j || {}); d.j[key] = val; wr(K.comp, d); if (/^mm\d+_/.test(key)) mmBookSoon(); }
  function journalFor(J) {
    // the Journal tab uses this shape: [{ week, title, res, soon, lessons: [{ id, t, tip, qs, res, notes }] }]
    return course().weeks.map(function (w) {
      var ls = (w.lessons || []).map(function (l) { return { id: l.id, t: l.title, tip: l.tip || '', qs: l.prompts || [], res: (l.res || [])[0], notes: !!l.notes }; });
      var o = { week: w.week, title: w.title, res: w.res || [], lessons: ls };
      if (!ls.length) o.soon = true;
      return o;
    });
  }

  function logJournal(key, val) {
    if (!tx(val)) return;
    var jl = rd(K.jlog) || {}, e = jl[key], now = Date.now();
    if (!e) jl[key] = { first: val, firstAt: now, at: now };
    else { e.at = now; if (!e.first) { e.first = val; e.firstAt = now; } }
    wr(K.jlog, jl);
  }
  var jWatch = false;
  function watchJournal() {
    if (jWatch) return; jWatch = true;
    var proto = Storage.prototype, prev = proto.setItem;
    proto.setItem = function (k, v) {
      var before = null;
      if (this === window.localStorage && k === K.comp) before = (comp().j) || {};
      prev.call(this, k, v);
      if (before) { var after = {}; try { after = (JSON.parse(v) || {}).j || {}; } catch (e) {} Object.keys(after).forEach(function (key) { if (after[key] !== before[key]) logJournal(key, after[key]); }); }
    };
  }

  /* ---------------- search: lesson transcripts + descriptions ---------------- */
  function search(q) {
    var words = tx(q).toLowerCase().split(/[^a-z0-9’']+/).filter(function (w) { return w.length > 3; });
    if (!words.length) return [];
    var hits = [];
    openLessons().forEach(function (x) {
      var hay = (x.l.title + ' ' + (x.l.desc || '') + ' ' + (x.l.transcript || '')).toLowerCase(), score = 0, first = -1;
      words.forEach(function (w) { var i = hay.indexOf(w); if (i >= 0) { score++; if (first < 0 || i < first) first = i; } });
      if (score && (score >= Math.min(2, words.length))) {
        var src = (x.l.transcript || x.l.desc || '').replace(/\s+/g, ' '), at = Math.max(0, src.toLowerCase().indexOf(words.filter(function (w) { return src.toLowerCase().indexOf(w) >= 0; })[0] || '') - 60);
        var snip = src ? (at > 0 ? '…' : '') + src.slice(at, at + 180).trim() + '…' : '';
        hits.push({ score: score, e: { id: 'tr-' + x.l.id, label: 'From the course: ' + x.l.title, line: snip || (wkL(x.w.week) + ' · ' + x.w.title), watch: [x.l.id], res: x.l.res || [] } });
      }
    });
    return hits.sort(function (a, b) { return b.score - a.score; }).slice(0, 3).map(function (x) { return x.e; });
  }

  /* ---------------- the search bubble: "find anything" ----------------
     Floating magnifying glass. Type where you're stuck or how you're feeling and it points you to
     the right place: your next video, your notebook, a tool, a lesson, or how to get help. */
  var FIND_INTENTS = [
    { re: /(lost|up to|where am i|where was i|next (video|lesson)|what('?s| is) next|which (video|lesson)|carry on|keep going|continue)/, go: function () { var nx = upNext(); return nx ? { t: 'You’re up to: ' + nx.l.title, s: (nx.w.week === 0 ? 'Introduction' : wkL(nx.w.week) + ' · ' + nx.w.title) + '. Tap to go straight there.', href: lessonHref(nx.l), cta: 'Take me there →' } : { t: 'You’re all caught up', s: 'Nothing waiting right now. Have a look at your course.', href: '#Course', cta: 'Open my course →' }; } },
    { re: /(notebook|journal|entr(y|ies)|what i wrote|my answers|questions? under)/, go: function () { return { t: 'Your Becoming Notebook', s: 'Every entry from every lesson lives in My Book → Becoming Notebook. You can edit them there too.', href: '#Book', cta: 'Open my notebook →', before: function () { bookState.tab = 'journal'; bookState.day = ''; bookState.q = ''; } }; } },
    { re: /(reps|tick|daily (list|check)|today'?s)/, go: function () { return { t: 'Today’s reps', s: 'Your daily ticks live on Home, in Today’s reps.', href: '#Dashboard', cta: 'Go to Home →' }; } },
    { re: /(calendar|progress|streak|how far|achievement|milestone)/, go: function () { return { t: 'Your progress', s: 'My Book has your calendar, streaks and every milestone, dated.', href: '#Book', cta: 'Open My Book →' }; } },
    { re: /(dose|dopamine|happy hormone)/, go: function () { return { t: 'Your daily DOSE', s: 'Your DOSE plan, your menu, and “Get more dopamine”.', href: '#Dose', cta: 'Open DOSE →' }; } },
    { re: /(zoom|call|session|appointment|book (a|my) call)/, go: function () { return APP.state.tier === 'private' ? { t: 'Your calls with Sav', s: 'Your call times and Zoom link are in your profile. Zoom works best on a laptop.', href: '#Profile', cta: 'Open my calls →' } : { t: 'Want to work with Sav 1:1?', s: 'Email savannah@colourmeneurospicy.com.au and ask about the next 1:1 or live round.', href: 'mailto:savannah@colourmeneurospicy.com.au', cta: 'Email Sav →' }; } },
    { re: /(photo|name|profile|password|log ?out|sign ?out|email address|terms|privacy|agreement|contract)/, go: function () { return { t: 'Your profile', s: 'Your photo, name, reminders, terms and your agreement all live in your profile.', href: '#Profile', cta: 'Open my profile →' }; } },
    { re: /(notification|remind|alert|ping)/, go: function () { return { t: 'Reminders', s: 'Turn on a daily reminder in your profile, under Notifications. On iPhone, add the app to your Home Screen first.', href: '#Profile', cta: 'Set up reminders →' }; } },
    { re: /(tour|how (does|do) (this|the app)|show me around|how it works|confus)/, go: function () { return { t: 'Take the app tour', s: 'A walk through every page and how it all connects.', tour: true, cta: 'Start the tour →' }; } },
    { re: /(video (won'?t|not|doesn'?t)|can'?t (play|watch|hear)|no sound|buffer|black screen|loading)/, go: function () { return { t: 'Video not playing?', s: 'Check you’re online, then close the app fully and open it again. Still stuck? Try it on a laptop, or message Sav and tell her which lesson.', href: 'https://wa.me/' + String((APP.viewProps('OneOnOne.dc.html') || {}).whatsappNumber || '+61 438 400 622').replace(/[^0-9]/g, ''), cta: 'Message Sav →' }; } },
    { re: /(lost (my|all)|disappear|gone|not sav|didn'?t save|missing|deleted)/, go: function () { return { t: 'Something missing?', s: 'Everything saves to your account. Make sure you’re logged in with the same email, then pull down to refresh. Still missing? Message Sav.', href: 'https://wa.me/' + String((APP.viewProps('OneOnOne.dc.html') || {}).whatsappNumber || '+61 438 400 622').replace(/[^0-9]/g, ''), cta: 'Message Sav →' }; } },
    { re: /(home ?screen|install|app icon|add to)/, go: function () { return { t: 'Add the app to your Home Screen', s: 'iPhone, in Safari: tap the three lines left of the web address, then Share, scroll down, and tap Add to Home Screen.', href: '#Setup-1', cta: 'Show me the steps →' }; } },
    { re: /(help|stuck|talk to|contact|message sav|ask sav|question for sav)/, go: function () { return { t: 'Ask Sav', s: 'Can’t find it here? Send Sav a message.', href: 'https://wa.me/' + String((APP.viewProps('OneOnOne.dc.html') || {}).whatsappNumber || '+61 438 400 622').replace(/[^0-9]/g, ''), cta: 'Message Sav →' }; } }
  ];
  var CRISIS = /(suicid|kill myself|end it all|self[- ]?harm|hurt myself|don'?t want to (live|be here)|want to die)/;
  function findSheet() {
    if (!APP) return;
    var old = document.getElementById('bt-find'); if (old) { old.remove(); return; }
    var close = function () { var m = document.getElementById('bt-find'); if (m) m.remove(); document.body.classList.remove('bt-finding'); };
    var input = h('input', { class: 'bt-in bt-find-in', id: 'bt-find-q', type: 'search', placeholder: 'Try “what video am I up to?” or “I’m overwhelmed”', 'aria-label': 'What are you looking for?', autocomplete: 'off' });
    var out = h('div', { class: 'bt-find-out', 'aria-live': 'polite' });
    function link(r) {
      var a = h('a', { class: 'bt-find-r' + (r.big ? ' big' : ''), href: r.href || '#', onclick: function (e) { if (r.before) r.before(); if (r.tour) { e.preventDefault(); close(); goHref('#Dashboard'); setTimeout(appTour, 700); return; } if (/^https?:|^mailto:/.test(r.href || '')) { close(); return; } e.preventDefault(); close(); goHref(r.href); } }, [r.kind ? h('span', { class: 'bt-find-kind ' + r.kind, 'aria-label': r.kind === 'video' ? 'Video' : 'Activity' }, r.kind === 'act' && r.emb ? [emblem(r.emb)] : [h('span', { 'aria-hidden': 'true', text: r.kind === 'video' ? '▶' : '✎' }), h('small', { text: r.kind === 'video' ? 'Video' : 'Activity' })]) : null, h('span', { class: 'bt-find-rt' }, [h('b', { text: r.t }), r.s ? h('span', { text: r.s }) : null]), h('span', { class: 'bt-find-go', 'aria-hidden': 'true', text: r.cta ? '' : '→' }), r.cta ? h('span', { class: 'bt-find-cta', text: r.cta }) : null]);
      if (/^https?:/.test(r.href || '')) { a.target = '_blank'; a.rel = 'noopener'; }
      return a;
    }
    function group(title, rows) { if (!rows.length) return; out.appendChild(h('span', { class: 'bt-find-h', text: title })); rows.forEach(function (r) { out.appendChild(link(r)); }); }
    function chips() {
      out.appendChild(h('span', { class: 'bt-find-h', text: 'Try one of these' }));
      out.appendChild(h('div', { class: 'bt-find-chips' }, ['What video am I up to?', 'Where are my notebook entries?', 'I’m overwhelmed', 'I can’t sleep', 'My video won’t play', 'How does this app work?'].map(function (c) { return h('button', { class: 'bt-find-chip', type: 'button', text: c, onclick: function () { input.value = c; run(); } }); })));
    }
    function run() {
      var q = tx(input.value).toLowerCase().replace(/[’‘]/g, "'"); out.innerHTML = '';
      if (!q) { chips(); return; }
      if (CRISIS.test(q)) { out.appendChild(h('div', { class: 'bt-find-care' }, [h('b', { text: 'You don’t have to hold this on your own.' }), h('span', { text: 'If you’re in danger right now, call 000. You can talk to someone any time at Lifeline on 13 11 14, or Beyond Blue on 1300 22 4636. Then let Sav know how you’re going.' }), h('a', { class: 'bt-btn lime', href: 'tel:131114', text: 'Call Lifeline 13 11 14' })])); return; }
      try { var pfm = proofForFeeling(q); if (pfm) out.appendChild(pfm); } catch (e) {}
      try { var bf = boxBeliefsFor([], q); if (bf.length) { var bfe = h('div', { class: 'bt-find-box bt-light' }); boxNowResults(bf, bfe); out.appendChild(bfe); } } catch (e) {}
      var quick = FIND_INTENTS.filter(function (x) { return x.re.test(q); }).slice(0, 2).map(function (x) { var r = x.go(); r.big = true; return r; });
      group('Here you go', quick);
      // feelings + problems: what helps (tools, lessons, a tip)
      var STOP = ['what', 'video', 'videos', 'your', 'with', 'have', 'this', 'that', 'keep', 'feel', 'feeling', 'want', 'need', 'about', 'where', 'when', 'how', 'the', 'and', 'can', 'cant', "can't", 'dont', "don't", 'wont', "won't", 'just', 'really', 'some', 'from', 'into', 'like', 'lesson', 'lessons', 'app', 'help', 'find', 'does', 'work', 'am', 'are', 'my', 'me', 'i\'m', 'im'];
      var words = q.split(/[^a-z0-9']+/).filter(function (w) { return w.length > 2 && STOP.indexOf(w) < 0; });
      if (quick.length) words = words.filter(function (w) { return w.length > 5; });
      var kb = (window.BT_SEARCH_DB || []).map(function (e) { var sc = 0; (e.kw || []).forEach(function (k) { if (q.indexOf(k) >= 0) sc += k.length > 5 ? 3 : 2; }); words.forEach(function (w) { if ((e.label || '').toLowerCase().indexOf(w) >= 0) sc += 1; }); return { e: e, sc: sc }; }).filter(function (x) { return x.sc > 1; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 2);
      kb.forEach(function (x) {
        var e = x.e, rows = [];
        out.appendChild(h('div', { class: 'bt-find-kb' }, [h('b', { text: e.label }), h('span', { text: e.line }), e.tip ? h('span', { class: 'bt-find-tip', text: 'Right now: ' + e.tip }) : null]));
        (e.res || []).slice(0, 3).forEach(function (rid) { var r = resource(rid); if (!r) return; var op = resOpen(r); rows.push(op ? { kind: 'act', emb: r.id, t: r.title, s: r.desc, href: resHref(r) } : { kind: 'act', emb: r.id, t: '🔒 ' + r.title, s: 'Opens in Week ' + wkN(r.week), href: '#Resources' }); });
        (e.watch || []).slice(0, 2).forEach(function (lid) { var f = findLesson(lid); if (!f) return; rows.push(lessonOpen(lid) ? { kind: 'video', t: 'Rewatch: ' + f.l.title, s: wkL(f.w.week) + ' · ' + f.w.title, href: lessonHref(f.l) } : { kind: 'video', t: '🔒 ' + f.l.title, s: lessonWhy(lid), href: '#Course' }); });
        rows.forEach(function (r) { out.appendChild(link(r)); });
      });
      // lessons and tools by name
      var ls = allLessons().filter(function (x) { var t = (x.l.title + ' ' + (x.l.desc || '')).toLowerCase(); return words.some(function (w) { return w.length > 3 && t.indexOf(w) >= 0; }); }).slice(0, 4).map(function (x) { var kd = isActivityCard(x.l) ? 'act' : 'video', em = kd === 'act' ? (x.l.res || [])[0] : null; return lessonOpen(x.l.id) ? { kind: kd, emb: em, t: x.l.title, s: x.w.week === 0 ? 'Introduction' : wkL(x.w.week) + ' · ' + x.w.title, href: lessonHref(x.l) } : { kind: kd, emb: em, t: '🔒 ' + x.l.title, s: lessonWhy(x.l.id), href: '#Course' }; });
      var rs = (window.BT_RESOURCES || []).filter(function (r) { var t = (r.title + ' ' + (r.desc || '')).toLowerCase(); return words.some(function (w) { return w.length > 3 && t.indexOf(w) >= 0; }); }).filter(function (r) { return !kb.some(function (x) { return (x.e.res || []).indexOf(r.id) >= 0; }); }).slice(0, 3).map(function (r) { var op = resOpen(r); return op ? { kind: 'act', emb: r.id, t: r.title, s: r.desc, href: resHref(r) } : { kind: 'act', emb: r.id, t: '🔒 ' + r.title, s: 'Opens in Week ' + wkN(r.week), href: '#Resources' }; });
      group('In the course', ls); group('Tools', rs);
      // from inside the videos (transcripts)
      var tr = search(q).filter(function (e) { return !ls.some(function (l) { return e.watch && l.href === lessonHref(findLesson(e.watch[0]).l); }); }).map(function (e) { var f = findLesson(e.watch[0]); return { kind: 'video', t: e.label, s: e.line, href: lessonHref(f.l) }; });
      group('Mentioned in a video', tr);
      if (!out.children.length) { out.appendChild(h('p', { class: 'bt-find-none', text: 'Hmm, nothing for that yet. Try different words, or ask Sav.' })); out.appendChild(link({ t: 'Ask Sav', s: 'Send her a message.', href: 'https://wa.me/' + String((APP.viewProps('OneOnOne.dc.html') || {}).whatsappNumber || '+61 438 400 622').replace(/[^0-9]/g, ''), cta: 'Message Sav →' })); }
    }
    var t; input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 180); });
    var box = h('div', { id: 'bt-find', class: 'bt-find', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Find anything', onclick: function (e) { if (e.target === box) close(); } }, [
      h('div', { class: 'bt-find-card' }, [
        h('div', { class: 'bt-find-top' }, [h('span', { class: 'bt-find-k', text: '🔎 Find anything' }), h('button', { class: 'bt-find-x', type: 'button', 'aria-label': 'Close', text: '✕', onclick: close })]),
        h('b', { class: 'bt-find-t', text: 'What are you looking for?' }),
        h('span', { class: 'bt-find-s', text: 'Lost, stuck, or something’s going on for you? Type it how you’d say it.' }),
        input, out
      ])
    ]);
    document.body.appendChild(box); document.body.classList.add('bt-finding');
    run(); setTimeout(function () { input.focus(); }, 60);
  }

  /* ---------------- avatar + characters ---------------- */
  var CHARS = [
    { id: 'spark', name: 'Spark', bg: '#F1F9A6', fg: '#D3302B', draw: '<path class="cb" d="M32 8C33.6 22 42 30.4 56 32C42 33.6 33.6 42 32 56C30.4 42 22 33.6 8 32C22 30.4 30.4 22 32 8Z" fill="#D3302B"/>' },
    { id: 'flame', name: 'Flame', bg: '#F4C2F7', draw: '<path class="cf" d="M32 9C36 19 46 23 46 37C46 46 40 53 32 53C24 53 18 46 18 37C18 29 24 26 26 18C29 23 31 24 32 9Z" fill="#D3302B"/><path class="cf" d="M32 30C35 36 39 38 39 43C39 47.5 36 50 32 50C28 50 25 47.5 25 43C25 39 29 37 32 30Z" fill="#F28C3B"/>' },
    { id: 'ember', name: 'Ember', bg: '#4E0C08', draw: '<circle class="cg" cx="32" cy="34" r="20" fill="#F28C3B"/><circle cx="32" cy="34" r="13" fill="#F9B36B"/>' },
    { id: 'candle', name: 'Candle', bg: '#FFF4EE', draw: '<rect x="21" y="26" width="22" height="30" rx="6" fill="#F4C2F7" stroke="#4E0C08" stroke-width="2"/><path class="cf" d="M32 8C35 14 38 16 38 20C38 23.5 35.5 25 32 25C28.5 25 26 23.5 26 20C26 16 29 14 32 8Z" fill="#D3302B"/>' },
    { id: 'match', name: 'Match', bg: '#F1F9A6', draw: '<rect x="29" y="28" width="6" height="30" rx="3" fill="#C98A52"/><ellipse class="cb" cx="32" cy="22" rx="12" ry="14" fill="#D3302B"/>' },
    { id: 'sparkler', name: 'Sparkler', bg: '#74140E', draw: '<path d="M32 30L32 58" stroke="#A39A97" stroke-width="3" stroke-linecap="round"/><g class="cs" stroke="#F1F9A6" stroke-width="2.4" stroke-linecap="round"><path d="M32 6V14M32 38V46M12 26H20M44 26H52M18 12L23 17M46 12L41 17M18 40L23 35M46 40L41 35"/></g><circle cx="32" cy="26" r="10" fill="#F1F9A6"/>' },
    { id: 'moonglow', name: 'Moonglow', bg: '#2A0F0C', draw: '<g class="cb"><circle cx="32" cy="32" r="21" fill="#F1F9A6"/><circle cx="42" cy="24" r="16" fill="#2A0F0C"/></g>' },
    { id: 'northstar', name: 'North Star', bg: '#F4C2F7', draw: '<path class="cg" d="M32 4L36 26L58 32L36 38L32 60L28 38L6 32L28 26Z" fill="#4E0C08"/><circle cx="32" cy="32" r="9" fill="#F1F9A6"/>' }
  ];
  var FACE = { spark: [32, 32, '#1F1412'], flame: [32, 41, '#1F1412'], ember: [32, 34, '#4E0C08'], candle: [32, 40, '#4E0C08'], match: [32, 23, '#FFF4EE'], sparkler: [32, 27, '#4E0C08'], moonglow: [24, 39, '#2A0F0C'], northstar: [32, 32, '#4E0C08'] };
  function charSvg(id) {
    var c = CHARS.filter(function (x) { return x.id === id; })[0] || CHARS[0], f = FACE[c.id];
    var face = '<g class="cface"><circle cx="' + (f[0] - 4.5) + '" cy="' + (f[1] - 2) + '" r="1.9" fill="' + f[2] + '"/><circle cx="' + (f[0] + 4.5) + '" cy="' + (f[1] - 2) + '" r="1.9" fill="' + f[2] + '"/><path d="M' + (f[0] - 4) + ' ' + (f[1] + 2.5) + 'Q' + f[0] + ' ' + (f[1] + 6) + ' ' + (f[0] + 4) + ' ' + (f[1] + 2.5) + '" fill="none" stroke="' + f[2] + '" stroke-width="1.8" stroke-linecap="round"/></g>';
    return '<svg viewBox="0 0 64 64" class="bt-char" aria-hidden="true"><rect width="64" height="64" fill="' + c.bg + '"/><g filter="url(#bt-hand-s)">' + c.draw + face + '</g></svg>';
  }
  function profileData() { return rd(K.prof) || {}; }
  function avatarNode(cls) {
    var p = profileData(), el = h('span', { class: 'bt-av ' + (cls || '') });
    if (p.photo) el.appendChild(h('img', { src: p.photo, alt: '' }));
    else if (p.char) el.innerHTML = charSvg(p.char);
    else { var n = tx(APP.state.profile && APP.state.profile.full_name) || tx(APP.state.profile && APP.state.profile.email) || '?'; el.appendChild(h('span', { class: 'bt-av-i', text: n.charAt(0).toUpperCase() })); }
    return el;
  }
  /* Top navigation: always at the top of every page */
  var NAV = [['Home', '#Dashboard', /^(Dashboard|Setup|Intentions)/], ['Course', '#Course', /^(Course|Lesson)/], ['My Book', '#Book', /^(Book|Journal)/], ['Resources', '#Resources', /^Resources/]];
  // a skinny branding banner above the menu, so the name shows on every screenshot and screen recording
  // the app's logo: the North Star (also the home-screen icon). Used in the header, the footer and the log-in screen.
  var LOGO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAQDAwMDAgQDAwMEBAQFBgoGBgUFBgwICQcKDgwPDg4MDQ0PERYTDxAVEQ0NExoTFRcYGRkZDxIbHRsYHRYYGRj/2wBDAQQEBAYFBgsGBgsYEA0QGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBj/wAARCACAAIADASIAAhEBAxEB/8QAHAAAAgIDAQEAAAAAAAAAAAAAAgMEBwEGCAAF/8QAMBAAAQMCBQMCBAcBAQAAAAAAAQACEQMhBAUGMUESUWEHcSKBkaETFDKxwdHwUnL/xAAaAQACAwEBAAAAAAAAAAAAAAACBAABAwYF/8QAJBEAAgICAgICAwEBAAAAAAAAAAECBAMRBSETMRJBFVFhInH/2gAMAwEAAhEDEQA/AOO2gdUHvyjDbAX+q8GmbbzseyNu4B5K8xs7KMTwbbZE1psPuiDQebjYdkYbcIGzaMQYtIRdIPG26MNA2I8WRdJ6do7odmqiBAmARK8W/FYzxfgpsfF0plLDVKnHyU02GseyOGhxAItwFgtDBN/opdTDOpgCI+ySGwItEKaaI8ehLmkC1ouhLYBtHiLJ5bHYDvKDp3tBU2A4iOmBf7HZBAtE2TnN+E7f0sO/TbbdEmZSiRy2Da0JZbtG0KQQBAFxuEt4AJ4HdGmYyiGGwJbbuEyI337BCAC2E1ohvFkDZtFGaYm3zTGgkARYoWi8xZNa2SO6E3jEwGgO90yBI8+ETW8XPsmNYItMlEkbKILKZLoNv2W0ZJlJrtiJ5XwsLS6qrWiCfdW9oLIHYzpa1kym6uH5y0MQh1sr7PMqOHBBbx7LVnUyHdNrK6te5C/BlzSzYKosTRLKxEd1LWH4T0ScOtnz+niP8EBbeRupLmgN2ullotcRxCUaF3EiuFoSyPhOx+6kkE33/dLcL2t5Q+jGUSO8WAOyB4gwd051htCW6xifZEmYSiE0SIO3ZNbMQWgjwgG3jZNAiDfeOyFmkEGwGQZi3Ka1s3Db/RAwRBifcKQ0G1j81aQxFGWtJFzMJoYeqI2XmNtEGFNwuEfUrBobM8LWK2Mwhsm5JgX18WwdJJ5hdRekOmxUr0+tlg3sqe0TpqpXxVN5YYldbemWRDB4MVjTi0Bepj1Vrzsy+kXbmsWFsqj1f02KeJqdNOxE2XL+dYN1DFOBbBld6+p2RfnMJ+MGTZck6201Uo4qo9jLT2UyatV4WY/aJUmsuFMqYtEx9iluZG0H2X0MVhnUqpERHyUIiCRAn9l5co6KnDRFIg82gpTxcWEKS4ACQISHsP8AgsmhaSEOF+3cSlujp34hOcCNpglKOxtPZRC8kE2I5kCQmNkxf6pTdpEqXhaYq1Ok3vzyq9h41sJjXOMDcKZSwr32b9Avv5RkLcQRO0DYKwsh0AMW5oawGfCdw1Zz9DsIL7K2wOTYiu8RTd2lWDprRFevXY59Ix7K4NOekVaoGO/BaB5Vq5F6Z0MH0GsBbgJ3xV6q+dmaQU7eHCu2aNonRLmuptbStyYV+6fytmFbQwtNvImPG6zlen/y1IU8NhSB/wBEQPqtny/LxhGl7yHVCItsAuZ5vmvyOqlRNY99v9/xHOchyHl6Xo1bUGVsxTa+Fe3kx/CoHW2iXOdUDqM7xZdT5hl4xYD2ENqARfYhavmunhiqZZicKf8A1Ej6q+E5r8fupbT8e+n+v4ycdyPh6ZwHqTRNehWe5tIkDwtAxuS4jDvLTTdbwu9c99MqGLDzRDb8EKqtR+kVakHP/BB5sum8Ve0vnWmmdHC3hyrpnJFbCvY+7YvdRHtLbOtHlXVn2gPyj3NczpVf5tkQoEgj2SOarOHsGcV9Glk9Ow2KUQemTAPdS8TSFJ5aPkopE7GNklrT0JZFo82J3UvDVRTqgjj7BQ2k9R3ATWRIPyur3pkxvRumVZ4MOR4AVhZBr8YN7S18RCpCnUc2C0Xm6m0sVVYbH7pvDanD0OQmvs67056wVqYYz8VpAjcq1sh9TcNjQ0Vi2TyCuBcFnVbDvb0VCOd1YOmdb1qFVjX1SfmnvJXtf5swTCnUw5l2jvvLM/GKpiphsU6N4mfstoy/MBigadQBtQCbbOXLWiNbFz6RFaRaRO6v7IcyZiRh8TTdNxN/quY5vhfx2rdRvxt9r9f1HO8hx/i7Xo2bMMwGFinTAdUIm+zVrGZ6gGFpuficU72mB9FjP80ZhWV8VUdyY/hUDrfW5a+oTWte0q+E4X8hu3bb8e+l+/8ApOP4/wAvb9G+Z96nYbBNcKJE9yVVWo/V+rUa9gqtjwqb1LritWrua2rYngrQMbneIr1CHVHeLrpllr1V8a0EjooVMOJdIsnPtf8A5x7yXgyq9zXPRiSSCI2Wv1sXUfckqJUeSJ53uEjmtTn7KnNfRjE1hVqOOwKiHciTPhNeemdh5hKeQLg/PslN7EpvZhhix3hMDgQAPsk9UWg7bd0bHAG6jRnFkmmbWv8AJNaQN5FuFFaYvaDe/Cc0gHwOFExiLJLSbSIvup2ExdSlVBBO6+ax1gDv3TGujnnbstIyGIT0W7ofU76OKZTdUi6659Ms9GNwIpF/Ei64FyXHuoYtp7FdS+kGpBTrs632IuvUxpWq860vtBW4LNhaLR9Ts+GDwpoB8Wk3XJGt9S1K2KqU21DElXB6v6k/ExFXpeYA4XL+c451bFvcXSZNyVeXVWvCtH6RKsFhwpEHE4l9SqSXXUN5JIJWC+5IIBSy64AvaV5TkDOewXk3ubd0o7conOiTuSlOPPVcWhZti8mCTYeO6Sbti31RumZ29uyAmd+VELyYDTED+UbJJi3lKYRvclG1x6QbQiaMoyHtIjZGHKO11+3lNBaN/qgaN4yHtcA4QeJhGCIglIBgxwOwRdUblRM1UifhKwp1QZkyri0Fn7sE1pD7gKkWVIeCNh81tWRZt+XE9UTwnKubxz2MwydaZYGvs/OLL3ufMjdVDia01XSRJ4X3c8zY4hsl8+y1d1Ql5M77QqtZvnPZJ5OtBdQaQexQuN4m4Sy9pNj7+EE73kJTYs5GXui+yXMOi4iFlxgb3SyQDCiRlKR5zjJJuUBLgPtJXi6RNv7S3Emw47o0jCUgQdpm45KNrvh/rhIafhkWtwja4k+d0TRjGQ5pLjFrHlGHAujv4SWkk7mfKKTAEnvuhaNoyHh1p3RdQiTx3SQQBIXg4ExCHRopjw4z4KbSxDqYkT+yihw4Mdws9Z2mTHAUXQayaJNXEOqi8n3KUXWH6bf7dLBm0wsdc7qNbI8mxnUb+O6wXfDJm3HZLLgG7AeVjrsBHupoByMuNwLC6AmCByvEx7+bIeom0Ce6JIzlIy5xB8wlH9MbEfNe6hFzZAXQZB2iyJIxlI//2Q==';
  window.BT_LOGO = LOGO;
  function brandStrip() { return h('div', { class: 'bt-brand', 'aria-hidden': 'true' }, [h('img', { class: 'bt-brand-logo', src: LOGO, alt: '' }), h('span', { class: 'bt-brand-n', text: 'Colour Me Neurospicy' })]); }
  // the footer on every page: logo, Instagram and email
  function ensureFooter() {
    if (document.getElementById('bt-foot')) return;
    var app = document.getElementById('app'); if (!app || !app.parentNode) return;
    var IG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>';
    var EM = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 7l9 6 9-6"/></svg>';
    var f = document.createElement('footer'); f.id = 'bt-foot'; f.className = 'bt-foot';
    f.innerHTML = '<img class="bt-foot-logo" src="' + LOGO + '" alt="Colour Me Neurospicy"><span class="bt-foot-n">Colour Me Neurospicy</span>' +
      '<div class="bt-foot-l"><a class="bt-foot-b" href="https://www.instagram.com/colour_me_neurospicy/" target="_blank" rel="noopener">' + IG + 'Instagram</a>' +
      '<a class="bt-foot-b" href="mailto:savannah@colourmeneurospicy.com.au">' + EM + 'Email Sav</a></div>' +
      '<span class="bt-foot-e">savannah@colourmeneurospicy.com.au</span>';
    app.parentNode.insertBefore(f, app.nextSibling);
  }
  function renderTopNav(route) {
    var key = String(route || '').replace('.dc.html', '');
    var old = document.getElementById('bt-top'); if (old) old.remove();
    var av = document.getElementById('bt-avbtn'); if (av) av.remove();
    var nav = h('nav', { id: 'bt-top', class: 'bt-top', 'aria-label': 'Main' }, [
      brandStrip(),
      h('div', { class: 'bt-top-in' }, NAV.map(function (n) {
        var on = n[2].test(key);
        return h('a', { class: 'bt-top-i' + (on ? ' on' : ''), href: n[1], 'aria-current': on ? 'page' : null, text: n[0] });
      }).concat([h('a', { class: 'bt-top-av' + (/^Profile/.test(key) ? ' on' : ''), href: '#Profile', 'aria-label': 'My profile' }, [avatarNode()])]))
    ]);
    document.body.insertBefore(nav, document.body.firstChild);
    document.body.classList.add('bt-has-top');
  }


  /* ---------------- home: continue card + reminders ---------------- */
  function dismissed(id) { var d = rd(K.dis) || {}; return d[id] && (d[id] === 'forever' || Date.now() - d[id] < 3 * DAY); }
  function dismiss(id, forever) { var d = rd(K.dis) || {}; d[id] = forever ? 'forever' : Date.now(); wr(K.dis, d); }
  function reminders() {
    var out = [], p = prog(), d = comp(), uw = unlockedWeek(), c = course();
    // Sav's own announcements first
    ((APP.state.settings.announcements || {}).items || []).forEach(function (a) {
      if (!tx(a.text)) return;
      if (a.until && new Date(a.until + 'T23:59:59') < new Date()) return;
      if (a.who && a.who !== 'all' && a.who !== APP.state.tier) return;
      out.push({ id: 'a-' + a.id, kind: 'sav', title: a.title || 'From Sav', text: a.text, href: a.link || '', cta: a.link ? (a.cta || 'Open') : '', forever: true });
    });
    // a new week opened in the last 7 days and they haven't started it
    var nw = c.weeks.filter(function (w) { return w.week === uw && w.week >= 2 && (w.lessons || []).length; })[0];
    if (nw && !nw.lessons.some(function (l) { return p.done[l.id]; }))
      out.push({ id: 'week-' + nw.week, kind: 'new', title: wkL(nw.week) + ' is open', text: nw.title + '. Your new lessons and resources are ready.', href: lessonHref(nw.lessons[0]), cta: 'Start Week ' + wkN(nw.week) });
    // been a while
    if (p.lastAt && Date.now() - p.lastAt > 3 * DAY && upNext()) {
      var days = Math.floor((Date.now() - p.lastAt) / DAY);
      out.push({ id: 'idle-' + new Date().toDateString(), kind: 'nudge', title: 'It’s been ' + days + ' days', text: 'Ten minutes today keeps the momentum going. Pick up where you left off.', href: lessonHref(upNext().l), cta: 'Keep going' });
    }
    // journal questions waiting from lessons they've finished
    var waiting = 0, firstW = null;
    allLessons().forEach(function (x) { if (!p.done[x.l.id]) return; (x.l.prompts || []).forEach(function (q, i) { if (!tx((d.j || {})[x.l.id + '_' + i])) { waiting++; if (!firstW) firstW = x.l.id; } }); });
    if (waiting) out.push({ id: 'journal-' + waiting, kind: 'journal', title: waiting + ' Becoming Notebook entr' + (waiting === 1 ? 'y' : 'ies') + ' waiting', text: 'From lessons you’ve watched. Writing it down is where the rewiring sticks.', href: '#Lesson-' + firstW, cta: 'Answer now' });
    // her daily DOSE plan
    if (window.BT_VAGAL) { try { var dsd = window.BT_VAGAL.doseData(), tdk = dayKey(Date.now()), dn0 = dsd.plan.filter(function (x) { return (dsd.days[tdk] || {})[x]; }).length; if (dsd.plan.length && dn0 < dsd.plan.length) out.push({ id: 'dose-' + tdk, kind: 'act', title: 'Today’s DOSE: ' + dn0 + ' of ' + dsd.plan.length, text: dn0 ? 'Nice start. One more little hit of the good stuff?' : 'Your daily plan is ready. Tick off just one to start.', href: '#Dose', cta: 'Open my DOSE plan' }); } catch (e) {} }
    // activities she skipped past: the doing is what creates the change
    var sk = skippedActs();
    if (sk.length) {
      var DOING = ['The doing creates the change, not the learning alone.', 'Knowing it is step one. Doing it is where the rewiring happens.', 'Watching is learning. Doing is changing.', 'Your brain changes when you practise, not when you just listen.'];
      var r0 = resource(sk[0].l.res[0]);
      out.push({ id: 'acts-' + sk.map(function (x) { return x.l.id; }).join('.') + '-' + Math.floor(Date.now() / (3 * DAY)), kind: 'act', title: sk.length === 1 ? (r0 ? r0.title : sk[0].l.title) + ' is waiting for you' : sk.length + ' activities waiting for you', text: DOING[Math.floor(Date.now() / DAY) % DOING.length] + (sk.length > 1 ? ' Start with ' + (r0 ? r0.title : sk[0].l.title) + '.' : ''), href: lessonHref(sk[0].l), cta: 'Do it now' });
    }
    // Coming Home: the few-times-a-month ones ("you wanted to go to pilates this month, book it in"), every 3 days until they've done it once this month
    try { var sdT = chSched().d[chDK(new Date())] || {}, AT = chActs(); Object.keys(sdT).forEach(function (id) { if (!AT[id] || sdT[id] === 1) return; out.push({ id: 'chday-' + id + '-' + chDK(new Date()), kind: 'chm', title: 'Today’s the day: ' + AT[id][0].toLowerCase(), text: 'You booked it in for today. Enjoy it, and tick it off in Your day when you’re done.', img: AT[id][3], acts: [{ t: '✓ Done it', fn: function () { chSchedSet(chDK(new Date()), id, 1); chMonthBox(id, true, id + '|s' + chDK(new Date())); APP.toast('Ticked off for this month. Counted in today’s reps.'); APP.reload(); } }] }); }); } catch (e) {}
    try { chMonthly().forEach(function (m) { if (m.done || m.booked) return; out.push({ id: 'chm-' + m.id + '-' + m.mk + '-' + Math.floor(Date.now() / (3 * DAY)), kind: 'chm', title: 'You wanted to do ' + m.name.toLowerCase() + ' this month', text: 'It’s on your Coming Home plan for a few times a month. Have you booked it in? Pick a day on your month calendar so future you doesn’t have to remember.', img: m.img, acts: [{ t: '📅 Pick a day', fn: function () { calView = 'month'; calMOff = 0; calMSel = null; var el = document.querySelector('.bt-day'); if (el && window.BT_REPS_CHANGED) { window.BT_REPS_CHANGED(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } } }, { t: '✓ Done it', fn: function () { chMonthTick(m.id); } }] }); }); } catch (e) {}
    // intentions
    if (!(tx(d.intention) && tx(d.nsToward))) out.push({ id: 'intent', kind: 'nudge', title: 'Set your intentions', text: 'Your North Star and your why become your lock screen.', href: '#Intentions', cta: 'Set my intentions' });
    // 1:1 setup is its own card at the top of the home page
    if (false) {
      var o = rd(K.one) || {}, rep = rd(K.rep);
      var left = [!o.homeSaved, !o.wa, !((rep && rep.ranks) || o.repDone) || !o.hd || !o.disc].filter(Boolean).length;
      if (left) out.push({ id: 'setup-' + left, kind: 'one', title: 'Finish your 1:1 setup', text: left + ' step' + (left === 1 ? '' : 's') + ' left before your first call.', href: '#OneOnOne', cta: 'Go to 1:1 setup' });
    }
    return out.filter(function (r) { return !dismissed(r.id); });
  }
  function continueCard() {
    var nx = upNext(), st = stats(), p = prog();
    if (!allLessons().length) return null;
    var card = h('section', { class: 'bt-cont' });
    if (nx) {
      var pct = p.done[nx.l.id] ? 100 : (p.pct[nx.l.id] || 0);
      card.appendChild(h('span', { class: 'bt-cont-k', text: pct > 0 ? 'Pick up where you left off' : (st.done ? 'Up next' : 'Start here') }));
      card.appendChild(h('span', { class: 'bt-cont-w', text: nx.w.week === 0 ? 'Introduction' : wkL(nx.w.week) + ' · ' + nx.w.title }));
      card.appendChild(h('b', { class: 'bt-cont-t', text: nx.l.title }));
      card.appendChild(h('div', { class: 'bt-bar' }, [h('span', { style: 'width:' + Math.max(pct, 3) + '%' })]));
      card.appendChild(h('div', { class: 'bt-cont-row' }, [
        h('a', { class: 'bt-btn lime', href: lessonHref(nx.l), text: isActivityCard(nx.l) && !tx(nx.l.video) ? 'Open ' + ((resource(nx.l.res[0]) || {}).title || 'the activity') : pct > 0 ? 'Keep watching' : 'Watch now' }),
        h('a', { class: 'bt-cont-all', href: '#Course', text: st.done + ' of ' + st.total + ' lessons done · See course' })
      ]));
    } else {
      var nextWeek = course().weeks.filter(function (w) { return !isOpen(w.week); })[0];
      card.appendChild(h('span', { class: 'bt-cont-k', text: 'You’re all caught up' }));
      card.appendChild(h('b', { class: 'bt-cont-t', text: nextWeek ? wkL(nextWeek.week) + ': ' + unlockText(nextWeek.week).replace(/^Opens/, 'opens') : 'You’ve finished every lesson. Proud of you.' }));
      card.appendChild(h('a', { class: 'bt-cont-all', href: '#Course', text: 'See the course' }));
    }
    return card;
  }
  function reminderList() {
    var rs = reminders();
    if (!rs.length) return null;
    return h('section', { class: 'bt-rem', 'aria-label': 'Open loops' }, [h('span', { class: 'bt-rem-k', text: 'Open loops' })].concat(rs.map(function (r) {
      var row = h('div', { class: 'bt-rem-i ' + r.kind }, [
        h('span', { class: 'bt-rem-dot', 'aria-hidden': 'true' }),
        r.img ? h('img', { class: 'bt-rem-img', src: r.img, alt: '' }) : null,
        h('div', { class: 'bt-rem-b' }, [h('b', { text: r.title }), h('span', { text: r.text }),
          r.href ? h('a', { class: 'bt-rem-cta', href: r.href, target: /^https?:/.test(r.href) ? '_blank' : null, rel: 'noopener', text: r.cta + ' →' }) : null,
          r.acts ? h('div', { class: 'bt-rem-acts' }, r.acts.map(function (a) { return h('button', { class: 'bt-btn lime sm', type: 'button', text: a.t, onclick: a.fn }); })) : null]),
        h('button', { class: 'bt-rem-x', type: 'button', 'aria-label': 'Dismiss', text: '×', onclick: function () { dismiss(r.id, r.forever); row.remove(); } })
      ]);
      return row;
    })));
  }
  /* 1:1 clients: the full start-here steps from their 1:1 page sit at the top of home.
     Once everything's done it tucks away into a small button they can reopen. */
  var oneInst = null;
  function oneSetupDone() {
    var o = rd(K.one) || {}, rep = rd(K.rep);
    return !!(o.homeSaved && o.wa && ((rep && rep.ranks) || o.repDone || o.repImg) && o.hd && o.disc);
  }
  function mountOne(box) {
    var v = APP.views && APP.views['OneOnOne.dc.html'], tpl = v && document.getElementById('t-' + v.slug);
    if (!v || !tpl) return false;
    if (oneInst) { oneInst._dead = true; oneInst = null; }
    var root = h('div', { id: 'v-' + v.slug, class: 'bt-embed-one' });
    box.appendChild(root);
    var inst = new v.cls(Object.assign({}, APP.viewProps('OneOnOne.dc.html'), { embed: true }));
    inst._root = root; inst._tpl = Array.prototype.slice.call(tpl.content.childNodes);
    inst._render(); if (inst.componentDidMount) inst.componentDidMount();
    oneInst = inst;
    return true;
  }
  function oneStart(slot, startPage) {
    if (APP.state.tier !== 'private' && !startPage) return;
    var box = h('section', { class: 'bt-onebox' });
    slot.appendChild(box);
    var compact = function () {
      if (oneInst) { oneInst._dead = true; oneInst = null; }
      box.innerHTML = ''; box.className = 'bt-onebox mini';
      box.appendChild(h('button', { class: 'bt-one-mini', type: 'button', onclick: expand }, [icon('tick', 'bt-one-ic'), h('span', null, [h('b', { text: 'Your 1:1 setup is done' }), h('span', { text: 'Tap to reopen your start-here steps' })]), h('span', { class: 'bt-one-open', text: 'Reopen' })]));
    };
    var expand = function () {
      box.innerHTML = ''; box.className = 'bt-onebox';
      box.appendChild(h('div', { class: 'bt-onebox-h' }, [h('span', { class: 'bt-cont-k', text: 'Start here · your 1:1' }), h('b', { class: 'bt-cont-t', text: 'Before our first call' })]));
      if (!mountOne(box)) { box.appendChild(h('a', { class: 'bt-btn', href: '#OneOnOne', text: 'Open my 1:1 setup' })); return; }
      var tuck = h('button', { class: 'bt-btn ghost bt-one-tuck', type: 'button', text: 'All done, tuck this away', onclick: compact });
      box.appendChild(tuck);
      var sync = function () { tuck.hidden = !oneSetupDone(); };
      sync(); box.addEventListener('click', function () { setTimeout(sync, 300); }); box.addEventListener('change', function () { setTimeout(sync, 600); });
    };
    if (oneSetupDone()) compact(); else expand();
  }
  function waButton() {
    if (APP.state.tier !== 'private') return null;
    var o = rd(K.one) || {}; if (!o.wa) return null;
    var num = String((APP.viewProps('OneOnOne.dc.html') || {}).whatsappNumber || '+61 438 400 622').replace(/[^0-9]/g, '');
    if (!num) return null;
    var a = h('a', { class: 'bt-wa', href: 'https://wa.me/' + num, target: '_blank', rel: 'noopener' });
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.6-5.4A8.4 8.4 0 1 1 21 11.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
    a.appendChild(h('span', { text: 'Message Savannah on WhatsApp' }));
    return a;
  }
  /* 1:1 calls with Sav: booked dates + each call's own Zoom link (copied from Sav's calendar invite) */
  function callInfo() {
    var call = ((APP.state.contract || {}).terms || {}).call || {}, cut = Date.now() - 75 * 60000;
    var list = (call.sessions && call.sessions.length ? call.sessions : (call.upcoming || []).map(function (t) { return { start: t }; }))
      .filter(function (x) { return x && x.start && new Date(x.end || x.start).getTime() + (x.end ? 0 : 3600000) > cut; })
      .sort(function (a, b) { return String(a.start).localeCompare(String(b.start)); })
      .map(function (x) { return { start: x.start, end: x.end, zoom: x.zoom || call.zoom || '' }; });
    return { list: list, zoom: call.zoom || '', times: call.times || '' };
  }
  function callWhen(t) {
    var tz0 = (window.BT_TIME && BT_TIME.tz()) || undefined, d = new Date(t);
    return { day: d.toLocaleDateString('en-AU', { timeZone: tz0, weekday: 'long', day: 'numeric', month: 'long' }), time: d.toLocaleTimeString('en-AU', { timeZone: tz0, hour: 'numeric', minute: '2-digit' }) };
  }
  function zoomBtn(url, big) { return url ? h('a', { class: 'bt-btn ' + (big ? 'lime' : 'lime sm') + ' bt-zoom', href: url, target: '_blank', rel: 'noopener', text: '🎥 Join on Zoom' }) : null; }
  // Home: your next call, with the Zoom button right there
  function nextCallCard() {
    if (APP.state.tier !== 'private') return null;
    var ci = callInfo(), nx = ci.list[0]; if (!nx) return null;
    var w = callWhen(nx.start), ms = new Date(nx.start).getTime() - Date.now(), live = ms < 15 * 60000;
    var when = live ? (ms > 0 ? 'Starting in ' + Math.max(1, Math.round(ms / 60000)) + ' min' : 'On now') : ms < 864e5 && w.day === callWhen(Date.now()).day ? 'Today' : w.day;
    return h('section', { class: 'bt-nextcall' + (live ? ' live' : '') }, [
      h('span', { class: 'bt-cont-k', text: 'Your next call with Sav' }),
      h('div', { class: 'bt-nextcall-row' }, [h('div', null, [h('b', { class: 'bt-nextcall-d', text: when }), h('span', { class: 'bt-nextcall-t', text: w.time + ' your time' })]),
        nx.zoom ? zoomBtn(nx.zoom, true) : h('span', { class: 'bt-sub small', text: 'Your Zoom link will show up here.' })])
    ]);
  }
  /* ---------------- Home: My week calendar = your DOSE + your Coming Home plan. Every tick lands in Today's reps ---------------- */
  var CH_K = 'coming-home-v3', CH_SLOTN = { daily: 'Daily routine', weekly: 'A few times a week', monthly: 'A few times a month' };
  var CH_REP = { breath: 'breathe', sound: 'breathe', move: 'move' }, CH_REPN = { breathe: 'Did some breathwork', pause: 'Took a pause', move: 'Moved my body' };
  var chCalDay = null;
  function chMon() { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
  function chMonKey() { var d = chMon(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function chMonthK() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1); }
  // Coming Home's saved state, with last week's ticks cleared the same way the resource does it
  function chState() {
    var s = rd(CH_K); if (!s || typeof s !== 'object') return null;
    var wk = chMonKey(), mk = chMonthK(), t = s.ticks || {}, keep = {};
    Object.keys(t).forEach(function (k) { if (k.indexOf('m|') === 0) { if (s.monthKey === mk) keep[k] = true; } else if (s.weekStart === wk) keep[k] = true; });
    s.ticks = keep; s.weekStart = wk; s.monthKey = mk; s.plan = s.plan || {}; s.wdays = s.wdays || {}; return s;
  }
  function chActs() { return window.BT_CH_ACTS || {}; }
  function chPart(id) { var a = chActs()[id]; return (a && CH_REP[a[1]]) || 'pause'; }
  function chDayItems(s, i) {
    var A = chActs(), out = [];
    ((s.plan || {}).daily || []).forEach(function (id) { if (A[id]) out.push({ id: id, slot: 'daily', key: 'd|' + i + '|daily|' + id }); });
    ((s.plan || {}).weekly || []).forEach(function (id) { var days = Array.isArray(s.wdays[id]) ? s.wdays[id] : [1, 3, 5]; if (A[id] && days.indexOf(i) >= 0) out.push({ id: id, slot: 'weekly', key: 'd|' + i + '|weekly|' + id }); });
    return out;
  }
  function chDayKey(i) { var d = chMon(); d.setDate(d.getDate() + i); d.setHours(12); return window.BT_VAGAL && window.BT_VAGAL.dayKey ? window.BT_VAGAL.dayKey(d.getTime()) : dayKey(d.getTime()); }
  // ticks made inside the Coming Home resource count in Today's reps too (runs every time Home draws)
  function chReconcile() {
    var V = window.BT_VAGAL, s = chState(); if (!V || !V.calRep || !s) return;
    var today = (new Date().getDay() + 6) % 7, vd = (rd('bt-vwork') || {}).days || {};
    for (var i = 0; i <= today; i++) {
      var k = chDayKey(i);
      chDayItems(s, i).forEach(function (it) { if (!s.ticks[it.key]) return; var pt = chPart(it.id), cur = (vd[k] || {})[pt] || {}; if ((cur.ch || []).indexOf(it.id) < 0) V.calRep(k, pt, it.id, true); });
    }
  }
  // Coming Home: when they've scheduled their few-times-a-month ones (from the month view on Home). { d: { 'Y-M-D': { id: 0 | 1 done } } }
  var CHS_K = 'bt-ch-sched', calView = 'today', calMOff = 0, calMSel = null;
  function chDK(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function chSched() { var x = rd(CHS_K); x = x && typeof x === 'object' ? x : {}; x.d = x.d || {}; return x; }
  function chBookedThisMonth(id) { var x = chSched().d, mk = chMonthK() + '-'; return Object.keys(x).filter(function (k) { return k.indexOf(mk) === 0 && x[k] && (id in x[k]); }); }
  // tick or untick one of the few-times-a-month boxes (no reload)
  function chMonthBox(id, on, src) {
    var s2 = chState(); if (!s2) return; var mk = chMonthK(), boxes = [0, 1, 2].map(function (x) { return 'm|' + mk + '|' + id + '|' + x; });
    if (on) { var free = boxes.filter(function (b) { return !s2.ticks[b]; })[0]; if (free) s2.ticks[free] = true; }
    else { var last = boxes.filter(function (b) { return s2.ticks[b]; }).pop(); if (last) delete s2.ticks[last]; }
    wr(CH_K, s2);
    if (window.BT_VAGAL && window.BT_VAGAL.calRep) window.BT_VAGAL.calRep(dayKey(Date.now()), chPart(id), src || id, on);
  }
  function chSchedSet(dk, id, val) { var x = chSched(); if (val === null) { if (x.d[dk]) { delete x.d[dk][id]; if (!Object.keys(x.d[dk]).length) delete x.d[dk]; } } else { x.d[dk] = x.d[dk] || {}; x.d[dk][id] = val; } wr(CHS_K, x); }
  // Coming Home's few-times-a-month list for this month: { id, name, img, done (times ticked this month) }
  function chMonthly() {
    var s = chState(), A = chActs(); if (!s) return [];
    var mk = chMonthK();
    return ((s.plan || {}).monthly || []).filter(function (id) { return A[id]; }).map(function (id) { var n = [0, 1, 2].filter(function (x) { return s.ticks['m|' + mk + '|' + id + '|' + x]; }).length; return { id: id, name: A[id][0], img: A[id][3], mk: mk, done: n, booked: chBookedThisMonth(id).length > 0 }; });
  }
  function chMonthTick(id) {
    var s2 = chState(); if (!s2) return; var mk = chMonthK(), n = [0, 1, 2].filter(function (x) { return !s2.ticks['m|' + mk + '|' + id + '|' + x]; })[0]; if (n == null) return;
    void n; chMonthBox(id, true, id + '|m' + Date.now());
    APP.toast('Ticked off for this month. Counted in today’s reps.'); APP.reload();
  }
  // "Book it in": a calendar file for this Saturday at 10am that opens in Apple, Google or Outlook (they move it to whenever suits)
  function chIcs(name, on) {
    var d = on ? new Date(on.getTime()) : new Date(); if (!on) d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); d.setHours(10, 0, 0, 0);
    var f = function (t) { return t.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }, e = new Date(d.getTime() + 3600e3);
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Colour Me Neurospicy//Coming Home//EN', 'BEGIN:VEVENT', 'UID:ch-' + Date.now() + '@colourmeneurospicy', 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(d), 'DTEND:' + f(e),
      'SUMMARY:' + name + ' 💛 (Coming Home)', 'DESCRIPTION:Part of your Coming Home plan. Move this to whenever suits you.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = name.replace(/[^\w ]+/g, '') + '.ics'; document.body.appendChild(a); a.click(); a.remove(); APP.toast('Open the file to add it to your calendar, then move it to a day that suits you.'); } catch (x) {}
  }
  // Home: "Your day" = the week calendar + Today's reps + your Energy Audit plan + your Coming Home plan, as one card.
  // Every tick on the calendar is a rep, and every rep shows on the calendar.
  var calWinOpen = false, calDoseOpen = false, eaAddOpen = false;
  /* ================= One master calendar =================
     Their own Google / Apple / Outlook calendar, read-only and one way in: it shows in the app, nothing from the app
     goes back out. Stored once in bt-mcal and every calendar in the app (Home, the Energy Audit, the Becoming Book)
     reads from it. It quietly refreshes when it's more than a few hours old. */
  var MCAL_K = 'bt-mcal', MCAL_SRC = { google: 'Google Calendar', apple: 'Apple Calendar', outlook: 'Outlook' };
  var MCAL_HOW = {
    google: ['On a computer, open Google Calendar and click the ⚙️ cog, then Settings.', 'On the left, click your calendar’s name.', 'Scroll to “Integrate calendar” and copy the “Secret address in iCal format”.', 'Paste it below and tap Link it.'],
    apple: ['On your iPhone, open the Calendar app and tap Calendars at the bottom.', 'Tap the ⓘ next to your calendar and turn on “Public Calendar”.', 'Tap Share Link, then Copy.', 'Paste it below and tap Link it.'],
    outlook: ['In Outlook on the web, go to ⚙️ Settings, Calendar, Shared calendars.', 'Under “Publish a calendar”, pick your calendar and “Can view all details”, then Publish.', 'Copy the ICS link.', 'Paste it below and tap Link it.']
  };
  function mcal() { var c = rd(MCAL_K) || {}; c.events = Array.isArray(c.events) ? c.events : []; return c; }
  function mcalSave(c) { wr(MCAL_K, c); }
  function mcalOn(dt) {
    var a = new Date(dt); a.setHours(0, 0, 0, 0); var a0 = a.getTime(), a1 = a0 + DAY;
    return mcal().events.filter(function (e) { var s = Date.parse(e.start); return s >= a0 && s < a1; }).sort(function (x, y) { return Date.parse(x.start) - Date.parse(y.start); });
  }
  function minsAgo(t) { var m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : agoText(t); }
  // the playground's pretend calendar: a believable few weeks either side of today
  function mcalExample() {
    var base = new Date(); base.setHours(0, 0, 0, 0); var out = [];
    for (var d = -42; d <= 21; d++) {
      var t = new Date(base); t.setDate(t.getDate() + d); var wd = (t.getDay() + 6) % 7;
      var add = function (h1, m1, h2, m2, title) { var s = new Date(t), e = new Date(t); s.setHours(h1, m1, 0, 0); e.setHours(h2, m2, 0, 0); out.push({ id: 'ex' + d + '-' + h1 + '-' + m1, start: s.toISOString(), end: e.toISOString(), title: title }); };
      if (wd < 5) add(9, 0, 9, 30, 'Team stand-up');
      if (wd === 0) add(13, 0, 14, 0, 'Planning meeting');
      if (wd === 1 || wd === 3) add(15, 0, 15, 30, 'School pickup');
      if (wd === 2) add(11, 0, 12, 0, 'Client call');
      if (wd === 3) add(19, 0, 20, 0, 'Pilates');
      if (wd === 4) add(16, 30, 17, 30, 'Drinks with the team');
      if (wd === 5) add(9, 30, 11, 0, 'Kids’ swimming');
      if (wd === 6) add(17, 30, 20, 0, 'Dinner at Mum’s');
      if ((d + 42) % 13 === 5) add(10, 0, 11, 0, 'Dentist');
      if ((d + 42) % 14 === 8) add(12, 0, 13, 0, 'Session with Sav');
    }
    return out;
  }
  function mcalRefresh(force, cb) {
    var c = mcal(); cb = cb || function () {};
    if (!APP) return cb(null, c);
    if (playground() || !APP.live) {
      if (c.url && (force || !c.events.length || Date.now() - (c.at || 0) > 6 * 3600e3)) { c.events = mcalExample(); c.at = Date.now(); c.err = ''; mcalSave(c); }
      return cb(null, c);
    }
    if (!c.url) return cb(null, c);
    if (!force && c.at && Date.now() - c.at < 3 * 3600e3) return cb(null, c);
    APP.sb().auth.getSession().then(function (r) {
      var tok = r && r.data && r.data.session && r.data.session.access_token;
      return fetch('/.netlify/functions/my-calendar', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ url: c.url, range: 'wide' }) });
    }).then(function (r) { return r.ok ? r.json() : r.text().then(function (t) { throw new Error(t || 'Couldn’t load it'); }); }).then(function (j) {
      var c2 = mcal(); c2.events = j.events || []; c2.at = Date.now(); c2.err = ''; mcalSave(c2); cb(null, c2);
    }).catch(function (e) { var c2 = mcal(); c2.err = String(e.message || e).slice(0, 160); mcalSave(c2); cb(e, c2); });
  }
  // the one place they link it. compact: folded away until they want it
  function mcalLink(onDone, compact) {
    var box = h('div', { class: 'mc-link' }), state = { src: '' };
    function draw() {
      box.innerHTML = ''; var c = mcal(); box.className = 'mc-link' + (c.url ? ' on' : '');
      if (c.url) {
        box.appendChild(h('div', { class: 'mc-on' }, [h('span', { class: 'mc-ic', 'aria-hidden': 'true', text: '📅' }),
          h('span', { class: 'mc-t' }, [h('b', { text: 'Linked to ' + (MCAL_SRC[c.src] || 'your calendar') }), h('span', { text: c.err ? 'Couldn’t update just now. ' + c.err : 'Updated ' + minsAgo(c.at || Date.now()) + '. It only reads your calendar.' })]),
          h('button', { class: 'mc-mini', type: 'button', 'aria-label': 'Update now', title: 'Update now', text: '↻', onclick: function (e) { e.currentTarget.disabled = true; mcalRefresh(true, function () { draw(); if (onDone) onDone(); }); } }),
          h('button', { class: 'mc-mini txt', type: 'button', text: 'Unlink', onclick: function () { var c2 = mcal(); c2.url = ''; c2.events = []; c2.at = 0; c2.src = ''; mcalSave(c2); draw(); if (onDone) onDone(); } })]));
        return;
      }
      var inner = h('div', { class: 'mc-in' });
      inner.appendChild(h('p', { class: 'mc-sub', text: 'Your real day shows up in here. It only reads your calendar. Nothing from the app ever goes into it.' }));
      inner.appendChild(h('div', { class: 'mc-pick', role: 'radiogroup', 'aria-label': 'Which calendar?' }, ['google', 'apple', 'outlook'].map(function (k) {
        var on = state.src === k; return h('button', { class: 'mc-src' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', onclick: function () { state.src = k; draw(); var d0 = box.querySelector('details'); if (d0) d0.open = true; } }, [h('span', { class: 'mc-dot mc-' + k, 'aria-hidden': 'true' }), MCAL_SRC[k]]);
      })));
      if (state.src) {
        inner.appendChild(h('ol', { class: 'mc-steps' }, MCAL_HOW[state.src].map(function (t) { return h('li', { text: t }); })));
        var demo = playground() || !APP.live;
        var inp = h('input', { class: 'bt-in', type: 'url', placeholder: demo ? 'Playground: just tap Link it' : 'Paste the link here', 'aria-label': 'Your calendar link' });
        var msg = h('p', { class: 'ea-err', 'aria-live': 'polite' });
        var go = h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Link it', onclick: function () {
          var u = tx(inp.value); if (demo) u = 'example';
          else if (!/^(https?|webcals?):\/\//i.test(u)) { msg.textContent = 'Paste the link first. It starts with https:// or webcal://'; return; }
          var c2 = mcal(); c2.url = u; c2.src = state.src; c2.at = 0; mcalSave(c2); go.disabled = true; go.textContent = 'Linking…';
          mcalRefresh(true, function (err, c3) {
            if (err) { var c4 = mcal(); c4.url = ''; mcalSave(c4); go.disabled = false; go.textContent = 'Link it'; msg.textContent = String(err.message || err).slice(0, 160); return; }
            APP.toast('Linked. ' + c3.events.length + ' events are in.' + (demo ? ' (Example events in the playground.)' : '')); draw(); if (onDone) onDone();
          });
        } });
        inner.appendChild(h('div', { class: 'mc-row' }, [inp, go])); inner.appendChild(msg);
      }
      if (compact) box.appendChild(h('details', { class: 'mc-fold', open: state.src ? true : null }, [h('summary', null, [h('span', { class: 'mc-ic', 'aria-hidden': 'true', text: '📅' }), h('span', { class: 'mc-t' }, [h('b', { text: 'Link your Google or Apple calendar' }), h('span', { text: 'So your real day shows here' })])]), inner]));
      else { box.appendChild(h('div', { class: 'mc-hd' }, [h('span', { class: 'mc-ic', 'aria-hidden': 'true', text: '📅' }), h('b', { text: 'Link your Google or Apple calendar' })])); box.appendChild(inner); }
    }
    draw(); return box;
  }

  /* ================= The day, like a Google calendar =================
     Their linked calendar events, their Energy Audit blocks (in the audit colours), today's plan (dotted),
     and on the right, everything they ticked off, at the time they did it. Tap an event to say how it felt. */
  // one time picker for the whole Energy Audit: every 15 minutes across all 24 hours, plus "type an exact time"
  // for anything in between (a 10-minute recharge, 7:52am…). .value is minutes, as a string.
  function eaTimePick(val, lab) {
    val = Math.max(0, Math.min(24 * 60 - 1, Math.round(+val || 0)));
    var wrap = h('span', { class: 'ea-tp' }), sel = h('select', { class: 'bt-in ea-sel', 'aria-label': lab }), inp = h('input', { class: 'bt-in ea-tp-in', type: 'time', step: '60', 'aria-label': lab + ' (exact)', hidden: true });
    for (var m = 0; m < 24 * 60; m += 15) sel.appendChild(h('option', { value: String(m), text: eaTime(m) }));
    sel.appendChild(h('option', { value: 'x', text: 'Type an exact time…' }));
    var hhmm = function (m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
    var setV = function (m) { m = Math.max(0, Math.min(24 * 60 - 1, Math.round(+m || 0))); if (m % 15) { sel.value = 'x'; inp.hidden = false; inp.value = hhmm(m); } else { sel.value = String(m); inp.hidden = true; inp.value = hhmm(m); } };
    sel.addEventListener('change', function () { if (sel.value === 'x') { inp.hidden = false; try { inp.focus(); } catch (e) {} } else { inp.hidden = true; inp.value = hhmm(+sel.value); } wrap.dispatchEvent(new Event('change')); });
    inp.addEventListener('change', function () { wrap.dispatchEvent(new Event('change')); });
    Object.defineProperty(wrap, 'value', { get: function () { if (sel.value !== 'x') return sel.value; var q = /^(\d+):(\d+)/.exec(inp.value || ''); return q ? String(+q[1] * 60 + +q[2]) : '0'; }, set: setV });
    wrap.appendChild(sel); wrap.appendChild(inp); setV(val);
    return wrap;
  }
  var DT0 = 0, DT1 = 24 * 60; // the day calendar covers all 24 hours (it scrolls to the useful part)
  function dtKeyV(dt) { var t = new Date(dt).getTime() + 12 * 3600e3; return window.BT_VAGAL && window.BT_VAGAL.dayKey ? window.BT_VAGAL.dayKey(t) : dayKey(t); }
  function dtItems(dt) {
    var k = eaKey(dt), ea = eaData(), bl = eaBlocks(ea.days[k]), used = {}; bl.forEach(function (b) { if (b.calId) used[b.calId] = 1; });
    var mn = function (d) { return d.getHours() * 60 + d.getMinutes(); };
    var ev = mcalOn(dt).filter(function (e) { return !used[e.id]; }).map(function (e) { var s = new Date(e.start), en = new Date(e.end || Date.parse(e.start) + 3600e3), a = mn(s); return { t: 'cal', s: a, e: Math.max(a + 15, eaKey(en) === eaKey(s) ? mn(en) : DT1), title: e.title || 'Busy', ev: e }; });
    var logs = bl.map(function (b) { return { t: 'ea', s: eaMins(b.start), e: Math.max(eaMins(b.start) + 15, eaMins(b.end)), title: b.what, b: b, k: eaKind(b.kind) }; });
    var t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var nowM = eaKey(dt) === eaKey(new Date()) ? new Date().getHours() * 60 + new Date().getMinutes() : 0;
    var plan = new Date(dt) >= t0 ? eaPlanBlocks(ea, eaWd(new Date(dt).getTime())).filter(function (b) { var a = eaMins(b.start), z = eaMins(b.end); return !b.cal && z > nowM && !bl.some(function (x) { return eaMins(x.start) < z && eaMins(x.end) > a; }); }).map(function (b) { return { t: 'plan', s: eaMins(b.start), e: eaMins(b.end), title: b.what, k: eaKind(b.kind), b: b }; }) : [];
    return ev.concat(logs, plan);
  }
  function dtDone(dt) {
    var out = [], V = window.BT_VAGAL, vk = dtKeyV(dt), a0 = new Date(dt).setHours(0, 0, 0, 0), a1 = a0 + DAY;
    var inDay = function (t) { return t && t >= a0 && t < a1; }, mins = function (t) { var d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
    var NM = { breathe: 'Breathe', pause: 'Pause', move: 'Move', water: 'Water' };
    if (V && V.calStatus) { try { var cs = V.calStatus(vk); Object.keys(NM).forEach(function (p) { if (cs[p]) { var t = (cs.at || {})[p]; out.push({ m: inDay(t) ? mins(t) : 12 * 60, g: p, label: NM[p] }); } }); } catch (e) {} }
    if (V && V.doseData) { try { var dts = (V.doseData().days || {})[vk] || {}; Object.keys(dts).forEach(function (id) { var it = V.doseItem(id), t = dts[id]; out.push({ m: inDay(t) ? mins(t) : 12 * 60, g: 'dose', label: it ? it.text : 'DOSE' }); }); } catch (e) {} }
    evidence().forEach(function (e) { var t = evAt(e); if (inDay(t)) out.push({ m: mins(t), g: 'proof', label: e.text }); });
    var jl = rd(K.jlog) || {}; Object.keys(jl).forEach(function (key) { var t = (jl[key] || {}).at; if (inDay(t)) out.push({ m: mins(t), g: 'journal', label: 'Reflection' }); });
    notesAll().forEach(function (n) { if (inDay(n.at)) out.push({ m: mins(n.at), g: 'note', label: tx(n.title) || 'Note to self' }); });
    return out.sort(function (a, b) { return a.m - b.m; });
  }
  var DT_GLY = { water: '💧', proof: '✦', journal: '✎', note: '✎', dose: 'D', breathe: '≈', pause: '☕', move: '↟' };
  function dtIcon(g) { var em = ['breathe', 'pause', 'move', 'dose'].indexOf(g) >= 0 ? emblem(g) : null; return h('span', { class: 'dt-gi', 'aria-hidden': 'true' }, [em || document.createTextNode(DT_GLY[g] || '•')]); }
  function dayTimeline(dt, o) {
    o = o || {}; var PX = o.px || 0.8, H = Math.round((DT1 - DT0) * PX), now = new Date();
    var wrap = h('div', { class: 'dt' + (o.mini ? ' mini' : '') });
    var scroller = h('div', { class: 'dt-scroll', style: o.height ? 'max-height:' + o.height + 'px' : null });
    var grid = h('div', { class: 'dt-grid', style: 'height:' + H + 'px' });
    for (var hr = 0; hr <= 24; hr++) { var y = Math.round((hr * 60 - DT0) * PX); grid.appendChild(h('span', { class: 'dt-ln', style: 'top:' + y + 'px' })); if (hr > 0 && hr < 24 && !o.mini) grid.appendChild(h('span', { class: 'dt-hr', style: 'top:' + y + 'px', text: eaTime(hr * 60) })); }
    var lane = h('div', { class: 'dt-lane' }), side = h('div', { class: 'dt-side' }); grid.appendChild(lane); grid.appendChild(side);
    var items = dtItems(dt).concat(!o.readOnly && !o.mini && sgOn() ? sgFor(dt) : []).filter(function (x) { return x.e > DT0 && x.s < DT1; }).sort(function (a, b) { return a.s - b.s || b.e - a.e; });
    var cols = []; items.forEach(function (it) { var c = 0; while (cols[c] != null && cols[c] > it.s) c++; cols[c] = it.e; it.col = c; });
    items.forEach(function (it) { it.n = 1 + Math.max.apply(null, items.filter(function (x) { return x.s < it.e && x.e > it.s; }).map(function (x) { return x.col; })); });
    var form = h('div', { class: 'dt-form-slot' });
    function openForm(it) { form.innerHTML = ''; var fin = function (changed) { form.innerHTML = ''; if (changed && o.onChange) o.onChange(); }; form.appendChild(it.t === 'sug' || it.t === 'plan' ? sgForm(dt, it, fin) : dtForm(dt, it, fin)); setTimeout(function () { try { form.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (x) {} }, 30); }
    items.forEach(function (it) {
      var a = Math.max(DT0, it.s), e = Math.min(DT1, it.e), top = Math.round((a - DT0) * PX), ht = Math.max(o.mini ? 6 : 20, Math.round((e - a) * PX) - 2);
      var st = 'top:' + top + 'px;height:' + ht + 'px;left:calc(' + (it.col * 100 / it.n) + '% + 1px);width:calc(' + (100 / it.n) + '% - 3px)' + (it.k ? ';--c:' + it.k.c + ';--l:' + it.k.light : '');
      var kids = o.mini ? [] : [h('b', { text: (it.t === 'cal' ? '📅 ' : '') + it.title }), ht >= 34 ? h('span', { text: eaTime(it.s) + '–' + eaTime(it.e) + (it.t === 'plan' ? ' · planned' : it.t === 'cal' ? ' · tap to add how it felt' : '') }) : null];
      if (it.t === 'sug' && !o.mini) kids = [h('b', { text: '✨ ' + it.title }), ht >= 34 ? h('span', { text: eaTime(it.s) + '–' + eaTime(it.e) + ' · suggested' }) : null];
      var evEl = h(o.readOnly ? 'div' : 'button', { class: 'dt-ev ' + it.t + (ht < 34 ? ' short' : ''), type: o.readOnly ? null : 'button', style: st, title: eaTime(it.s) + ' ' + it.title + (it.k ? ' · ' + it.k.name : ''), 'aria-label': o.readOnly ? null : eaTime(it.s) + ', ' + it.title, onclick: o.readOnly ? null : function (ev) { ev.stopPropagation(); if (evEl.__dragged) return; openForm(it); } }, kids);
      if (!o.readOnly && (it.t === 'sug' || it.t === 'plan')) dtDrag(evEl, it, dt, PX, o.onChange);
      lane.appendChild(evEl);
    });
    if (!o.noDone) {
      var last = -99; dtDone(dt).forEach(function (d) {
        var m = Math.min(DT1 - 15, Math.max(DT0, d.m)), top = Math.round((m - DT0) * PX); var step = o.mini ? 9 : 24; if (top < last + step) top = last + step; last = top;
        side.appendChild(h('span', { class: 'dt-done g-' + d.g, style: 'top:' + top + 'px', title: eaTime(d.m) + ' · ' + d.label }, [dtIcon(d.g), o.mini ? null : h('span', { class: 'dt-dl', text: d.label })]));
      });
    }
    if (eaKey(now) === eaKey(dt)) { var nm = now.getHours() * 60 + now.getMinutes(); if (nm > DT0 && nm < DT1) grid.appendChild(h('span', { class: 'dt-now', style: 'top:' + Math.round((nm - DT0) * PX) + 'px' })); }
    if (!o.readOnly) grid.addEventListener('click', function (e) { if (e.target.closest('.dt-ev,.dt-done')) return; var r = grid.getBoundingClientRect(), m = DT0 + Math.floor((e.clientY - r.top) / PX / 30) * 30; openForm({ t: 'new', s: m, e: m + 60 }); });
    scroller.appendChild(grid); wrap.appendChild(scroller); if (!o.readOnly) wrap.appendChild(form);
    if (o.height) setTimeout(function () { var target = eaKey(now) === eaKey(dt) ? now.getHours() * 60 - 90 : (items[0] ? items[0].s - 30 : 8 * 60); scroller.scrollTop = Math.max(0, (target - DT0) * PX); }, 0);
    return wrap;
  }
  function dtForm(dt, it, done) {
    var k = eaKey(dt), editing = it.t === 'ea' ? it.b : null, fromCal = it.t === 'cal' ? it.ev : null, fromPlan = it.t === 'plan' ? it.b : null;
    var kind = editing ? editing.kind : fromPlan ? fromPlan.kind : '';
    var sel = function (val, lab) { return eaTimePick(val, lab); };
    var st = sel(it.s, 'Start time'), en = sel(it.e, 'End time');
    var what = h('input', { class: 'bt-in', placeholder: 'What were you doing?', 'aria-label': 'What were you doing?', value: editing ? editing.what : (it.title || '') });
    var kr = h('div', { class: 'dt-kinds', role: 'radiogroup', 'aria-label': 'How did it affect your energy?' });
    function drawK() { kr.innerHTML = ''; EA_KINDS.forEach(function (x) { var on = kind === x.k; kr.appendChild(h('button', { type: 'button', class: 'dt-k' + (on ? ' on' : ''), role: 'radio', 'aria-checked': on ? 'true' : 'false', style: '--c:' + x.c + ';--l:' + x.light, onclick: function () { kind = x.k; drawK(); } }, [h('i', { 'aria-hidden': 'true' }), x.name.replace(' / disassociating', '')])); }); }
    drawK();
    var err = h('p', { class: 'ea-err', 'aria-live': 'polite' });
    var head = editing ? editing.what : fromCal ? 'How did “' + fromCal.title + '” feel?' : fromPlan ? 'How did “' + fromPlan.what + '” go?' : 'Add to your Energy Audit';
    var save = h('button', { class: 'bt-btn lime sm', type: 'button', text: editing ? 'Save' : 'Add it', onclick: function (e) {
      var a = +st.value, b = +en.value;
      if (!tx(what.value)) { err.textContent = 'What were you doing?'; what.focus(); return; }
      if (b <= a) { err.textContent = 'The end needs to be after the start.'; return; }
      if (!kind) { err.textContent = 'Pick one: did it recharge you or drain you?'; return; }
      var d = eaData(), day = d.days[k] = d.days[k] || { blocks: [] }; day.blocks = day.blocks || [];
      var blk = { start: eaT24(a), end: eaT24(b), what: tx(what.value), kind: kind };
      if (editing) day.blocks = day.blocks.map(function (x) { return x.id === editing.id ? Object.assign({}, x, blk) : x; });
      else day.blocks.push(Object.assign({ id: String(Date.now()), rate: null, ns: null }, blk, fromCal ? { calId: fromCal.id } : {}));
      d.setup = true; eaSave(d); try { sparkleBurst(e.currentTarget); } catch (x) {}
      APP.toast(editing ? 'Updated.' : 'Added to your Energy Audit.'); setTimeout(function () { done(true); }, 250);
    } });
    var del = editing ? h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Delete', onclick: function () { var d = eaData(), day = d.days[k]; if (day) { day.blocks = (day.blocks || []).filter(function (x) { return x.id !== editing.id; }); eaSave(d); } done(true); } }) : null;
    return h('div', { class: 'dt-form' }, [h('div', { class: 'dt-form-h' }, [h('b', { text: head }), h('button', { class: 'dt-x', type: 'button', 'aria-label': 'Close', text: '×', onclick: function () { done(false); } })]),
      what, h('div', { class: 'dt-times' }, [h('label', null, ['From ', st]), h('label', null, ['To ', en])]), h('span', { class: 'ea-q', text: 'How did it affect your energy?' }), kr, err, h('div', { class: 'bt-row' }, [save, del])]);
  }
  // a week of little day columns (the Becoming Book calendar)
  function weekTimeline(mon, onPick) {
    var row = h('div', { class: 'dt-week' }), NM = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], today = eaKey(new Date());
    row.appendChild(h('div', { class: 'dt-wk-gut' }, [h('div', { class: 'dt-wk-hd' })].concat([6, 9, 12, 15, 18, 21].map(function (hr) { return h('span', { class: 'dt-wk-hr', style: 'top:' + (40 + Math.round((hr * 60 - DT0) * 0.42)) + 'px', text: eaTime(hr * 60).replace(':00', '') }); }))));
    for (var i = 0; i < 7; i++) (function (i) {
      var d = new Date(mon); d.setDate(mon.getDate() + i);
      var col = h('button', { class: 'dt-wk-day' + (eaKey(d) === today ? ' today' : ''), type: 'button', 'aria-label': 'Open ' + d.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }), onclick: function () { onPick(d); } },
        [h('div', { class: 'dt-wk-hd' }, [h('span', { text: NM[i] }), h('b', { text: String(d.getDate()) })]), dayTimeline(d, { mini: true, readOnly: true, px: 0.42 })]);
      row.appendChild(col);
    })(i);
    return row;
  }

  /* ================= Suggested balance: recharges placed around the drains =================
     A toggle on the calendar. When it's on, the day shows ✨ suggestions: a recharge straight after each drain
     (about 20 minutes per hour of slow drain, 30 per hour of fast drain), an energy lift in the morning and a wind-down
     at night. Tap one to change it, add it, or say no thanks. Add the whole day or the whole week at once. Drag to move. */
  var SG_ON = 'bt-sg-on', SG_X = 'bt-sg-x';
  var SG_IDEAS = ['A walk outside', 'Breathwork: 3 physiological sighs', 'Music + dancing', 'Sit in the sun', 'Stretch on the floor', 'Cuppa outside, no phone', 'Call or voice-note a friend', 'Legs up the wall', 'Shake it out for 2 minutes', 'Time with my pets', 'Read something fun', 'Cold water on my face'];
  function sgOn() { try { return localStorage.getItem(SG_ON) === '1'; } catch (e) { return false; } }
  function sgSet(on) { try { localStorage.setItem(SG_ON, on ? '1' : '0'); } catch (e) {} }
  function sgX() { return rd(SG_X) || {}; }
  function sgIdeas() { var mine = []; try { mine = eaLists(eaData()).fills.map(function (x) { return x.t; }); } catch (e) {} var out = [], seen = {}; mine.concat(SG_IDEAS).forEach(function (t) { var n = eaNorm(t); if (!seen[n]) { seen[n] = 1; out.push(t); } }); return out; }
  function sgFor(dt) {
    var k = eaKey(dt), x = sgX()[k] || {}, items = dtItems(dt), busy = items.map(function (i) { return [i.s, i.e]; });
    var t0 = new Date(); t0.setHours(0, 0, 0, 0); if (new Date(dt) < t0) return [];
    var nowM = eaKey(dt) === eaKey(new Date()) ? new Date().getHours() * 60 + new Date().getMinutes() : 0;
    var free = function (s, e) { return s >= Math.max(DT0, nowM) && e <= 22 * 60 + 30 && !busy.some(function (b) { return b[0] < e && b[1] > s; }); };
    var ideas = sgIdeas(), ii = 0, out = [];
    var place = function (s0, dur, what, why) { for (var s = s0; s <= s0 + 90; s += 15) { if (free(s, s + dur)) { var id = 'sg' + s0; if (x[id] === 0) return; var ed = x[id] && typeof x[id] === 'object' ? x[id] : null; var it = { t: 'sug', id: id, s: ed ? ed.s : s, e: ed ? ed.e : s + dur, title: ed ? ed.what : what, why: why, k: eaKind('green') }; busy.push([it.s, it.e]); out.push(it); return; } } };
    var raised = items.some(function (i) { return i.s < 9 * 60 && i.k && i.k.k === 'green'; });
    if (!raised) place(7 * 60, 15, 'Morning sunlight + a big glass of water', 'Lifts your energy for the day');
    items.filter(function (i) { return i.t === 'cal' || (i.k && (i.k.k === 'red' || i.k.k === 'yellow')); }).sort(function (a, b) { return a.e - b.e; }).forEach(function (d) {
      var len = Math.max(15, d.e - d.s), rate = d.k && d.k.k === 'red' ? 30 : 20, need = Math.min(45, Math.max(15, Math.round(len / 60 * rate / 15) * 15));
      var after = items.some(function (i) { return i.k && i.k.k === 'green' && i.s >= d.e - 5 && i.s <= d.e + 45; }); if (after) return;
      place(d.e, need, ideas[ii++ % ideas.length], 'A recharge after “' + d.title + '”');
    });
    place(21 * 60, 30, 'Wind down: screens off, slow breathing', 'Helps your body switch off for sleep');
    return out.slice(0, 8);
  }
  function sgSave(dt, id, val) { var x = sgX(), k = eaKey(dt); x[k] = x[k] || {}; x[k][id] = val; wr(SG_X, x); }
  function planAdd(dt, it) { var d = eaData(), p = eaPlan(d), wd = eaWd(new Date(dt).getTime()); p.days[wd] = (p.days[wd] || []).concat([{ id: 'pl' + Date.now() + Math.floor(Math.random() * 999), start: eaT24(it.s), end: eaT24(it.e), what: it.title, kind: 'green' }]); eaSave(d); }
  function sgAddDay(dt) { var n = 0; sgFor(dt).forEach(function (it) { planAdd(dt, it); sgSave(dt, it.id, 0); n++; }); return n; }
  function sgBar(dt, onChange) {
    var on = sgOn(), mon = new Date(dt); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    return h('div', { class: 'sg-bar' + (on ? ' on' : '') }, [
      h('button', { class: 'sg-tog', type: 'button', role: 'switch', 'aria-checked': on ? 'true' : 'false', onclick: function () { sgSet(!on); onChange(); } }, [h('span', { class: 'sg-sw', 'aria-hidden': 'true' }, [h('i')]), '✨ Suggest my best balance']),
      on ? h('button', { class: 'sg-act', type: 'button', text: 'Add all today', onclick: function () { var n = sgAddDay(dt); APP.toast(n ? 'Added ' + n + ' recharges to your plan. Drag them to move them.' : 'Nothing new to add today. You’re balanced.'); onChange(); } }) : null,
      on ? h('button', { class: 'sg-act', type: 'button', text: 'Add for the whole week', onclick: function () { var n = 0; for (var i = 0; i < 7; i++) { var d = new Date(mon); d.setDate(mon.getDate() + i); n += sgAddDay(d); } APP.toast(n ? 'Added ' + n + ' recharges across your week.' : 'Nothing new to add this week.'); onChange(); } }) : null]);
  }
  function sgForm(dt, it, done) {
    var sel = function (val, lab) { return eaTimePick(val, lab); };
    var st = sel(it.s, 'Start time'), en = sel(it.e, 'End time'), what = h('input', { class: 'bt-in', value: it.title, 'aria-label': 'Activity' });
    var chips = h('div', { class: 'sg-chips' }, sgIdeas().slice(0, 10).map(function (t) { return h('button', { type: 'button', class: 'rp-ea-chip', text: t, onclick: function () { what.value = t; } }); }));
    var cur = function () { return { s: +st.value, e: Math.max(+st.value + 15, +en.value), title: tx(what.value) || it.title }; };
    var isPlan = it.t === 'plan';
    return h('div', { class: 'dt-form sg-form' }, [h('div', { class: 'dt-form-h' }, [h('b', { text: isPlan ? 'Your planned recharge' : '✨ ' + (it.why || 'A suggestion') }), h('button', { class: 'dt-x', type: 'button', 'aria-label': 'Close', text: '×', onclick: function () { done(false); } })]),
      what, h('span', { class: 'ea-q', text: 'Or pick something else:' }), chips, h('div', { class: 'dt-times' }, [h('label', null, ['From ', st]), h('label', null, ['To ', en])]),
      h('div', { class: 'bt-row' }, isPlan ? [
        h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Save changes', onclick: function () { var c = cur(), d = eaData(), p = eaPlan(d), wd = eaWd(new Date(dt).getTime()); p.days[wd] = (p.days[wd] || []).map(function (b) { return b.id === it.b.id ? Object.assign({}, b, { start: eaT24(c.s), end: eaT24(c.e), what: c.title }) : b; }); eaSave(d); done(true); } }),
        h('button', { class: 'bt-btn ghost sm', type: 'button', text: '✓ I did it', onclick: function (e) { var c = cur(), d = eaData(), k = eaKey(dt), day = d.days[k] = d.days[k] || { blocks: [] }; day.blocks = (day.blocks || []).concat([{ id: String(Date.now()), start: eaT24(c.s), end: eaT24(c.e), what: c.title, kind: it.b.kind || 'green', rate: null, ns: null }]); eaSave(d); try { sparkleBurst(e.currentTarget); } catch (x) {} APP.toast('Logged in your Energy Audit.'); setTimeout(function () { done(true); }, 200); } }),
        h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Take it off my plan', onclick: function () { var d = eaData(), p = eaPlan(d), wd = eaWd(new Date(dt).getTime()); p.days[wd] = (p.days[wd] || []).filter(function (b) { return b.id !== it.b.id; }); eaSave(d); done(true); } })
      ] : [
        h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Add to my day', onclick: function (e) { var c = cur(); planAdd(dt, Object.assign({}, it, c)); sgSave(dt, it.id, 0); try { sparkleBurst(e.currentTarget); } catch (x) {} APP.toast('Added. It’s on your plan now.'); setTimeout(function () { done(true); }, 200); } }),
        h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Save changes', onclick: function () { var c = cur(); sgSave(dt, it.id, { s: c.s, e: c.e, what: c.title }); done(true); } }),
        h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Not for me', onclick: function () { sgSave(dt, it.id, 0); done(true); } })])]);
  }
  // drag a suggestion or a planned block up and down to move it (snaps to 15 minutes)
  function dtDrag(el, it, dt, PX, onChange) {
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', function (ev) {
      if (ev.button > 0) return; var y0 = ev.clientY, moved = false, s0 = it.s, len = it.e - it.s;
      try { el.setPointerCapture(ev.pointerId); } catch (x) {}
      var mv = function (e2) { var dy = e2.clientY - y0; if (!moved && Math.abs(dy) < 6) return; moved = true; el.classList.add('drag'); var ns = Math.max(DT0, Math.min(DT1 - len, s0 + Math.round(dy / PX / 15) * 15)); el.style.top = Math.round((ns - DT0) * PX) + 'px'; it._ns = ns; };
      var up = function () { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.classList.remove('drag');
        if (!moved || it._ns == null) return; el.__dragged = true; setTimeout(function () { el.__dragged = false; }, 50);
        var ns = it._ns, ne = ns + len;
        if (it.t === 'sug') sgSave(dt, it.id, { s: ns, e: ne, what: it.title });
        else { var d = eaData(), p = eaPlan(d), wd = eaWd(new Date(dt).getTime()); p.days[wd] = (p.days[wd] || []).map(function (b) { return b.id === it.b.id ? Object.assign({}, b, { start: eaT24(ns), end: eaT24(ne) }) : b; }); eaSave(d); }
        APP.toast('Moved to ' + eaTime(ns) + '.'); if (onChange) onChange(); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  }
  // the Becoming Book week: the same swipeable day cards as Home
  function weekGallery(mon, onOpen) {
    var gal = h('div', { class: 'wkg', role: 'list', 'aria-label': 'Your week, one day per card' }), NM = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], tk = eaKey(new Date()), ti = -1;
    var REPN = { breathe: 'Breathe', pause: 'Pause', move: 'Move', water: 'Water', dose: 'DOSE', proof: 'Proof', journal: 'Reflection', note: 'Note' };
    for (var i = 0; i < 7; i++) (function (i) {
      var dt = new Date(mon); dt.setDate(mon.getDate() + i); dt.setHours(0, 0, 0, 0); var isT = eaKey(dt) === tk, fut = dt > new Date(); if (isT) ti = i;
      var bl = eaBlocks(eaData().days[eaKey(dt)]), kindAt = function (m) { var b = bl.filter(function (x) { return eaMins(x.start) <= m && eaMins(x.end) > m; })[0]; return b ? eaKind(b.kind) : null; };
      var done = dtDone(dt);
      var reps = h('ul', { class: 'wkg-reps' }, done.map(function (r) { var k = kindAt(r.m); return h('li', { class: 'wkg-r on', style: k ? '--c:' + k.c + ';--l:' + k.light : null, title: k ? 'During: ' + k.name : null }, [dtIcon(r.g), h('span', { class: 'wkg-rl' }, [h('b', { text: (REPN[r.g] || '') + (r.label && r.label !== REPN[r.g] ? ': ' : '') }), r.label && r.label !== REPN[r.g] ? r.label : '']), h('span', { class: 'wkg-rt', text: eaTime(r.m) })]); }));
      gal.appendChild(h('article', { class: 'wkg-c' + (isT ? ' today' : '') + (fut && !isT ? ' fut' : ''), role: 'listitem', id: 'bkg-' + i }, [
        h('div', { class: 'wkg-h' }, [h('div', null, [h('span', { class: 'wkg-dn', text: isT ? 'Today' : NM[i] }), h('b', { text: dt.getDate() + ' ' + dt.toLocaleDateString('en-AU', { month: 'short' }) })]),
          h('span', { class: 'wkg-n', text: fut && !isT ? 'Coming up' : done.length ? done.length + (done.length === 1 ? ' rep' : ' reps') : 'Rest day' }),
          h('button', { class: 'wkg-open', type: 'button', text: 'Open', onclick: function () { onOpen(dt); } })]),
        dayTimeline(dt, { readOnly: true, px: 0.5, height: 250 }),
        h('span', { class: 'wkg-k', text: 'What you did' }), done.length ? reps : h('p', { class: 'wkg-none', text: fut && !isT ? 'Nothing yet.' : 'Nothing ticked this day. That’s okay.' })]));
    })(i);
    setTimeout(function () { var c = document.getElementById('bkg-' + (ti >= 0 ? ti : 0)); if (c && gal.scrollTo) gal.scrollTo({ left: c.offsetLeft - gal.offsetLeft - 8 }); }, 0);
    return gal;
  }
  /* ================= Energy Audit on Home: their day as a calendar ================= */
  var eaCardOff = 0;
  function eaDayCard() {
    if (!eaRepsOn() && !mcal().url) return null;
    var card = h('section', { class: 'bt-eaday', 'aria-labelledby': 'bt-eaday-h' });
    function draw() {
      card.innerHTML = '';
      var dt = new Date(); dt.setHours(0, 0, 0, 0); dt.setDate(dt.getDate() + eaCardOff);
      var bl = eaBlocks(eaData().days[eaKey(dt)]), g = eaBalanceGame(bl), w = eaWeekInfo();
      card.appendChild(h('div', { class: 'chc-top' }, [h('span', { class: 'chc-k', text: 'Energy Audit' }),
        h('h2', { id: 'bt-eaday-h', text: eaCardOff === 0 ? 'Your day' : dt.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'short' }) }),
        h('span', { class: 'chc-s', text: (w ? 'Day ' + w.day + ' of 7 · ' : '') + 'Tap anything to add how it felt.' })]));
      card.appendChild(h('div', { class: 'eaday-nav' }, [
        h('button', { class: 'chc-arr', type: 'button', 'aria-label': 'Day before', text: '‹', onclick: function () { eaCardOff--; draw(); } }),
        h('button', { class: 'eaday-today' + (eaCardOff === 0 ? ' on' : ''), type: 'button', text: 'Today', onclick: function () { eaCardOff = 0; draw(); } }),
        h('button', { class: 'chc-arr', type: 'button', 'aria-label': 'Next day', text: '›', onclick: function () { eaCardOff++; draw(); } }),
        bl.length ? h('span', { class: 'eaday-bal ' + (g.ok ? 'ok' : 'no') }, [h('i', { 'aria-hidden': 'true', text: g.ok ? '⚖️' : '🔋' }), g.ok ? 'Balanced' : 'Needs ~' + (g.short >= 60 ? (Math.round(g.short / 30) / 2) + 'h' : g.short + 'm') + ' more recharge']) : null]));
      card.appendChild(dayTimeline(dt, { height: 430, onChange: draw }));
      card.appendChild(h('div', { class: 'eaday-key', 'aria-hidden': 'true' }, EA_KINDS.map(function (x) { return h('span', null, [h('i', { style: 'background:' + x.light + ';border-color:' + x.c }), x.name.replace(' / disassociating', '')]); }).concat([h('span', null, [h('i', { class: 'cal' }), 'Your calendar'])])));
      card.appendChild(mcalLink(draw, true));
      card.appendChild(h('a', { class: 'rp-link', href: '#Energy', text: 'Open my full Energy Audit →' }));
    }
    draw(); return card;
  }

  /* ================= Becoming Book: calendar + analytics ================= */
  var bkCal = { mode: 'day', off: 0 }, bkAn = { range: 'month' };
  function bookCalendar(root, redraw) {
    var box = h('section', { class: 'bk-mcal' });
    var base = new Date(); base.setHours(0, 0, 0, 0);
    var dt = new Date(base); if (bkCal.mode === 'day') dt.setDate(dt.getDate() + bkCal.off); else { dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7) + bkCal.off * 7); }
    var label = bkCal.mode === 'day' ? (bkCal.off === 0 ? 'Today, ' : '') + dt.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }) : (function () { var e = new Date(dt); e.setDate(dt.getDate() + 6); return dt.getDate() + ' ' + dt.toLocaleDateString('en-AU', { month: 'short' }) + ' – ' + e.getDate() + ' ' + e.toLocaleDateString('en-AU', { month: 'short' }); })();
    box.appendChild(h('div', { class: 'bk-mcal-top' }, [
      h('div', { class: 'chc-view', role: 'tablist', 'aria-label': 'Calendar view' }, [['day', 'Day'], ['week', 'Week']].map(function (v) { var on = bkCal.mode === v[0]; return h('button', { class: on ? 'on' : '', type: 'button', role: 'tab', 'aria-selected': on ? 'true' : 'false', text: v[1], onclick: function () { bkCal.mode = v[0]; bkCal.off = 0; redraw(); } }); })),
      h('div', { class: 'bk-mcal-nav' }, [h('button', { class: 'chc-arr', type: 'button', 'aria-label': 'Back', text: '‹', onclick: function () { bkCal.off--; redraw(); } }), h('b', { text: label }), h('button', { class: 'chc-arr', type: 'button', 'aria-label': 'Forward', text: '›', onclick: function () { bkCal.off++; redraw(); } })]),
      bkCal.off ? h('button', { class: 'eaday-today', type: 'button', text: 'Today', onclick: function () { bkCal.off = 0; redraw(); } }) : null]));
    if (bkCal.mode === 'day') { if (!COACH) box.appendChild(sgBar(dt, redraw)); box.appendChild(dayTimeline(dt, { height: 620, onChange: redraw, readOnly: !!COACH })); }
    else box.appendChild(weekGallery(dt, function (d) { bkCal.mode = 'day'; bkCal.off = Math.round((d - base) / DAY); redraw(); }));
    box.appendChild(h('div', { class: 'eaday-key', 'aria-label': 'Key' }, [h('span', null, [h('i', { class: 'cal' }), 'Your calendar']), h('span', null, [h('i', { style: 'background:#DDF0D6;border-color:#5FA052' }), 'Energy Audit']), h('span', null, [h('i', { class: 'plan' }), 'Planned']), h('span', null, [h('span', { class: 'dt-gi sm', text: '✦' }), 'What you did, when you did it'])]));
    if (!COACH) box.appendChild(mcalLink(redraw, false));
    root.appendChild(box);
  }
  function anDays(range) {
    var end = new Date(); end.setHours(0, 0, 0, 0); var n = range === 'week' ? 7 : range === 'month' ? 30 : range === '90' ? 90 : Math.max(7, Math.min(400, Math.round((end - startDate()) / DAY) + 1));
    var out = []; for (var i = n - 1; i >= 0; i--) { var d = new Date(end); d.setDate(end.getDate() - i); out.push(d); } return out;
  }
  function anDay(d) {
    var V = window.BT_VAGAL, vk = dtKeyV(d), r = { reps: {}, n: 0, proof: 0, refl: 0, green: 0, drain: 0 };
    if (V && V.calStatus) { try { var cs = V.calStatus(vk); ['dose', 'breathe', 'pause', 'move', 'water'].forEach(function (p) { if (cs[p]) { r.reps[p] = 1; r.n++; } }); } catch (e) {} }
    var a0 = d.getTime(), a1 = a0 + DAY;
    evidence().forEach(function (e) { var t = evAt(e); if (t >= a0 && t < a1) r.proof++; }); if (r.proof) { r.reps.proof = 1; r.n++; }
    var jl = rd(K.jlog) || {}; Object.keys(jl).forEach(function (k) { var t = (jl[k] || {}).at; if (t >= a0 && t < a1) r.refl++; });
    eaBlocks(eaData().days[eaKey(d)]).forEach(function (b) { var m = Math.max(15, eaMins(b.end) - eaMins(b.start)); if (b.kind === 'green') r.green += m; else if (b.kind === 'red' || b.kind === 'yellow') r.drain += m; });
    if (r.green + r.drain) r.reps.energy = 1;
    return r;
  }
  // how much they've used each tool, since they started
  function anTools() {
    var out = [], vw0 = rd('bt-vwork') || { days: {} }, vd = vw0.days || {}, dd = rd('bt-dose') || {}, ea = eaData();
    var cnt = function (p) { return Object.keys(vd).filter(function (k) { return vd[k][p] && vd[k][p].done; }).length; };
    var chDays = Object.keys(vd).filter(function (k) { return ['breathe', 'pause', 'move'].some(function (p) { return ((vd[k][p] || {}).ch || []).length; }); }).length;
    var saves = []; try { saves = window.BT_SAVES ? window.BT_SAVES.list() : []; } catch (e) {}
    var sv = function (t) { return saves.filter(function (x) { return x.tool === t; }).length; };
    var eb = (rd('emotional-blueprint-v1') || {}).history || [], j = Object.keys(comp().j || {}).filter(function (k) { return tx((comp().j || {})[k]); }).length, pk = 0; try { pk = boxPicked().length; } catch (e) {}
    [['proof', 'Proof portfolio', evidence().length, 'pieces of proof'], ['dose', 'DOSE', Object.keys(dd.days || {}).filter(function (k) { return Object.keys(dd.days[k] || {}).length; }).length, 'days'],
     ['breathe', 'Breathe', cnt('breathe'), 'days'], ['pause', 'Pause', cnt('pause'), 'days'], ['move', 'Move', cnt('move'), 'days'], ['comehome', 'Coming Home', chDays, 'days'],
     ['energy', 'Energy Audit', Object.keys(ea.days || {}).filter(function (k) { return eaBlocks(ea.days[k]).length; }).length, 'days logged'], ['blueprint', 'Emotional Blueprint', eb.length, 'check-ins'],
     ['whatif', 'What If Workout', sv('what-if-workout'), 'workouts'], ['rewind', 'Pause and Rewind', sv('rewind'), 'rewinds'], ['ub', 'Understanding Bridge', sv('understanding-bridge'), 'bridges'],
     ['box', 'Breaking Out of Your Box', pk, 'beliefs mapped'], ['intent', 'Becoming Notebook', j, 'reflections']
    ].forEach(function (t) { if (t[2] > 0) out.push({ id: t[0], name: t[1], n: t[2], unit: t[3] }); });
    return out.sort(function (a, b) { return b.n - a.n; });
  }
  function bookAnalytics(root, redraw) {
    var V = window.BT_VAGAL, box = h('section', { class: 'bk-an' });
    var first = tx(((APP.state.profile || {}).full_name || profileData().name || '').split(' ')[0]);
    var since = Math.max(1, Math.round((Date.now() - startDate().getTime()) / DAY)), all = bookEntries(), ev = evidence();
    // the hero: how far you've come
    var hero = h('div', { class: 'an-hero' }, [h('span', { class: 'an-sp s1', 'aria-hidden': 'true' }), h('span', { class: 'an-sp s2', 'aria-hidden': 'true' }), h('span', { class: 'an-sp s3', 'aria-hidden': 'true' }),
      h('span', { class: 'an-k', text: 'Your progress' }), h('h2', { text: 'Look how far you’ve come' + (first ? ', ' + first : '') + '.' }),
      h('div', { class: 'an-big' }, [h('b', { text: String(since) }), h('span', { text: since === 1 ? 'day into becoming you' : 'days into becoming you' })]),
      h('div', { class: 'an-hstats' }, [[ev.length, 'pieces of proof'], [all.filter(function (e) { return e.kind === 'milestone'; }).length, 'milestones'], [(V ? V.streak().best : 0), 'best streak']].map(function (x) { return h('span', null, [h('b', { text: String(x[0]) }), x[1]]); }))]);
    box.appendChild(hero);
    // where you started → where you are now, in their own words
    var c0 = comp(), jl = rd(K.jlog) || {}, jk = Object.keys(jl).filter(function (k) { return jl[k] && jl[k].first; }).sort(function (a, b) { return (jl[a].firstAt || 0) - (jl[b].firstAt || 0); });
    var then = [], now = [];
    if (tx(c0.nsAway)) then.push(['You were done being', c0.nsAway]);
    if (jk.length) then.push(['One of the first things you wrote', jl[jk[0]].first]);
    if (tx(c0.nsToward)) now.push(['Who you said you’re becoming', c0.nsToward]);
    var evS = ev.slice().sort(function (a, b) { return (evAt(b) || 0) - (evAt(a) || 0); });
    if (evS.length) now.push(['Your latest proof', evS[0].text]);
    if (jk.length > 1) { var lk = jk.slice().sort(function (a, b) { return (jl[b].at || 0) - (jl[a].at || 0); })[0]; if (lk !== jk[0]) now.push(['Something you wrote recently', (comp().j || {})[lk] || jl[lk].first]); }
    if (then.length || now.length) box.appendChild(h('div', { class: 'an-card an-tn' }, [h('h3', { text: 'Where you started, and where you are now' }),
      h('div', { class: 'an-tn-g' }, [h('div', { class: 'an-then' }, [h('span', { class: 'an-tag', text: 'Then · ' + startDate().toLocaleDateString('en-AU', { month: 'short', year: 'numeric' }) })].concat(then.map(function (q) { return h('figure', null, [h('figcaption', { text: q[0] }), h('blockquote', { text: '“' + tx(q[1]) + '”' })]); }))),
        h('div', { class: 'an-arrow', 'aria-hidden': 'true', text: '→' }),
        h('div', { class: 'an-now' }, [h('span', { class: 'an-tag lime', text: 'Now' })].concat(now.map(function (q) { return h('figure', null, [h('figcaption', { text: q[0] }), h('blockquote', { text: '“' + tx(q[1]) + '”' })]); })))])]));
    // biggest wins
    var big = ev.slice().sort(function (a, b) { return ((b.proves || []).length - (a.proves || []).length) || ((evAt(b) || 0) - (evAt(a) || 0)); }).slice(0, 8);
    if (big.length) box.appendChild(h('div', { class: 'an-card' }, [h('h3', { text: '✦ Your biggest wins, so you never forget them' }), h('div', { class: 'an-wins' }, big.map(function (e) { var t = evAt(e); return h('figure', { class: 'an-win' }, [h('span', { class: 'an-wd', text: t ? new Date(t).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '' }), h('blockquote', { text: e.text }), (e.proves || []).length ? h('figcaption', { text: 'Proof that ' + e.proves.slice(0, 2).join(' and ') }) : null]); }))]));
    // milestones, oldest first
    var ms = all.filter(function (e) { return e.at && (e.kind === 'milestone' || (e.kind === 'activity' && e.title)); }).sort(function (a, b) { return a.at - b.at; }).slice(-12);
    if (ms.length) box.appendChild(h('div', { class: 'an-card' }, [h('h3', { text: 'Your milestones' }), h('ol', { class: 'an-tl' }, ms.map(function (e, i) { return h('li', { class: i === ms.length - 1 ? 'last' : '' }, [h('span', { class: 'an-dot', 'aria-hidden': 'true' }), h('div', null, [h('b', { text: e.title }), h('span', { text: new Date(e.at).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) + (e.text ? ' · ' + e.text : '') })])]); }))]));
    // the tools they've been using
    var tools = anTools();
    if (tools.length) box.appendChild(h('div', { class: 'an-card' }, [h('h3', { text: 'The tools you’ve been using' }), h('div', { class: 'an-tools' }, tools.map(function (t) { var r = resource(t.id); return h(r ? 'a' : 'div', { class: 'an-tool', href: r ? resHref(r) : null }, [h('span', { class: 'an-ti', 'aria-hidden': 'true' }, [emblem(t.id) || document.createTextNode('◆')]), h('b', { text: String(t.n) }), h('span', { class: 'an-tu', text: t.unit }), h('span', { class: 'an-tn2', text: t.name })]); })),
      h('p', { class: 'bk-an-note', text: tools[0] ? 'You keep coming back to ' + tools[0].name + '. That’s the one your brain is learning from most.' : '' })]));
    box.appendChild(h('h3', { class: 'an-sec', text: 'Your reps, by the numbers' }));
    var RANGES = [['week', 'This week'], ['month', '30 days'], ['90', '3 months'], ['all', 'All time']];
    box.appendChild(h('div', { class: 'bk-an-f', role: 'radiogroup', 'aria-label': 'Show' }, RANGES.map(function (r) { var on = bkAn.range === r[0]; return h('button', { class: 'bk-an-rg' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', text: r[1], onclick: function () { bkAn.range = r[0]; redraw(); } }); })));
    var days = anDays(bkAn.range), data = days.map(function (d) { return { d: d, r: anDay(d) }; });
    var active = data.filter(function (x) { return x.r.n; }).length, totalReps = data.reduce(function (s, x) { return s + x.r.n; }, 0);
    var proofs = data.reduce(function (s, x) { return s + x.r.proof; }, 0), refl = data.reduce(function (s, x) { return s + x.r.refl; }, 0);
    var green = data.reduce(function (s, x) { return s + x.r.green; }, 0), drain = data.reduce(function (s, x) { return s + x.r.drain; }, 0);
    var wk = V ? V.streak() : { current: 0, best: 0 }, ws = winStreak(), pct = Math.round(active / Math.max(1, days.length) * 100);
    // always encouraging, whatever the numbers
    var head = active === 0 ? 'A fresh page. Your first tick starts the streak.' : pct >= 80 ? 'Look at you. Showing up is becoming who you are.' : pct >= 50 ? 'You’re showing up more often than not. That’s a habit forming.' : pct >= 25 ? 'Every one of these days is a rep for your brain. Keep stacking them.' : 'You started. That’s the hardest part, and you’ve already done it.';
    var ring = h('div', { class: 'bk-an-ring', role: 'img', 'aria-label': active + ' of ' + days.length + ' days' }); var R = 46, C = 2 * Math.PI * R;
    ring.innerHTML = '<svg viewBox="0 0 110 110" width="110" height="110"><circle cx="55" cy="55" r="' + R + '" fill="none" stroke="#F3E7E3" stroke-width="10"/><circle cx="55" cy="55" r="' + R + '" fill="none" stroke="#4E0C08" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (C * pct / 100).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 55 55)"/></svg><b>' + active + '</b><span>of ' + days.length + ' days</span>';
    box.appendChild(h('div', { class: 'bk-an-hero' }, [ring, h('div', null, [h('span', { class: 'chc-k', text: 'Days you showed up' }), h('h2', { text: head }), h('p', { text: totalReps + ' reps ticked off' + (proofs ? ', ' + proofs + ' pieces of proof' : '') + (refl ? ', ' + refl + ' reflections' : '') + '.' })])]));
    box.appendChild(h('div', { class: 'bk-an-tiles' }, [
      ['🔥', wk.current, 'day reps streak', wk.best > wk.current ? 'Best ever: ' + wk.best : wk.current ? 'Your best yet!' : 'Starts with one tick'],
      ['✦', ws.current, 'day proof streak', ws.best > ws.current ? 'Best ever: ' + ws.best : ws.current ? 'Your best yet!' : 'Add one today'],
      ['★', proofs, 'pieces of proof', 'Evidence for the new you'],
      ['🔋', green ? (Math.round(green / 30) / 2) + 'h' : '0', 'recharge logged', drain ? Math.round(green / Math.max(1, green + drain) * 100) + '% of your logged energy' : 'From your Energy Audit']
    ].map(function (t) { return h('div', { class: 'bk-an-t' }, [h('span', { class: 'bk-an-ic', 'aria-hidden': 'true', text: t[0] }), h('b', { text: String(t[1]) }), h('span', { text: t[2] }), h('small', { text: t[3] })]); })));
    // reps per day (or per week for the longer views)
    var buckets = [];
    if (days.length <= 31) data.forEach(function (x) { buckets.push({ l: days.length <= 7 ? x.d.toLocaleDateString('en-AU', { weekday: 'short' }) : String(x.d.getDate()), v: x.r.n, max: 7, t: x.d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) + ': ' + x.r.n + ' reps' }); });
    else for (var i = 0; i < data.length; i += 7) { var ch = data.slice(i, i + 7), v = ch.reduce(function (s, x) { return s + x.r.n; }, 0); buckets.push({ l: ch[0].d.getDate() + '/' + (ch[0].d.getMonth() + 1), v: v, max: 49, t: 'Week of ' + ch[0].d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) + ': ' + v + ' reps' }); }
    var mx = Math.max(1, Math.max.apply(null, buckets.map(function (b) { return b.v; })));
    var bars = h('div', { class: 'bk-an-bars' + (buckets.length > 20 ? ' dense' : '') }, buckets.map(function (b, i) { return h('div', { class: 'bk-an-b', title: b.t, tabindex: '0', 'aria-label': b.t }, [h('i', { style: 'height:' + Math.max(b.v ? 6 : 2, Math.round(b.v / mx * 100)) + '%', class: b.v ? '' : 'z' }), (buckets.length <= 16 || i % 3 === 0 || i === buckets.length - 1) ? h('span', { text: b.l }) : h('span', { text: '' })]); }));
    box.appendChild(h('div', { class: 'bk-an-card' }, [h('h3', { text: days.length <= 31 ? 'Reps each day' : 'Reps each week' }), bars]));
    // what you've been doing most
    var TYPES = [['proof', 'Proof', '✦'], ['dose', 'DOSE', null], ['breathe', 'Breathe', null], ['pause', 'Pause', null], ['move', 'Move', null], ['water', 'Water', '💧'], ['energy', 'Energy Audit', '🔋']];
    var cnt = {}; TYPES.forEach(function (t) { cnt[t[0]] = data.filter(function (x) { return x.r.reps[t[0]]; }).length; });
    var top = Math.max(1, Math.max.apply(null, TYPES.map(function (t) { return cnt[t[0]]; })));
    box.appendChild(h('div', { class: 'bk-an-card' }, [h('h3', { text: 'What you’ve been doing' }), h('div', { class: 'bk-an-list' }, TYPES.map(function (t) {
      return h('div', { class: 'bk-an-row' }, [h('span', { class: 'bk-an-ri', 'aria-hidden': 'true' }, [t[2] ? document.createTextNode(t[2]) : (emblem(t[0]) || document.createTextNode('•'))]), h('span', { class: 'bk-an-rl', text: t[1] }), h('span', { class: 'bk-an-rb' }, [h('i', { style: 'width:' + Math.round(cnt[t[0]] / top * 100) + '%' })]), h('b', { text: cnt[t[0]] + (cnt[t[0]] === 1 ? ' day' : ' days') })]);
    }))]));
    // energy balance + your strongest day
    if (green + drain) box.appendChild(h('div', { class: 'bk-an-card' }, [h('h3', { text: 'Your energy balance' }), h('div', { class: 'bk-an-bal', role: 'img', 'aria-label': Math.round(green / (green + drain) * 100) + '% recharge' }, [h('i', { class: 'g', style: 'flex:' + green }), h('i', { class: 'd', style: 'flex:' + drain })]), h('p', { class: 'bk-an-note', text: (Math.round(green / 30) / 2) + 'h recharging, ' + (Math.round(drain / 30) / 2) + 'h draining. ' + (green >= drain * 0.5 ? 'You’re giving your battery real attention. That’s how you avoid the crash.' : 'Noticing this is the first step. One more recharge a day tips the balance.') })]));
    var byWd = [0, 0, 0, 0, 0, 0, 0]; data.forEach(function (x) { byWd[(x.d.getDay() + 6) % 7] += x.r.n; });
    var bestWd = byWd.indexOf(Math.max.apply(null, byWd)), WDN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    if (totalReps) box.appendChild(h('div', { class: 'bk-an-card lime' }, [h('h3', { text: '✨ Little things worth noticing' }), h('ul', { class: 'bk-an-ul' }, [
      'Your strongest day is ' + WDN[bestWd] + '. Whatever you’re doing on ' + WDN[bestWd] + 's, it’s working.',
      active ? 'You showed up on ' + active + ' of the last ' + days.length + ' days. Each one wired the new you in a little deeper.' : null,
      cnt.proof ? 'You found proof on ' + cnt.proof + ' days. That’s ' + cnt.proof + ' days your brain saw evidence for the new story.' : 'Add a piece of proof today and watch this grow.',
      wk.best >= 3 ? 'Your best streak is ' + wk.best + ' days in a row. You’ve done it before, you can do it again.' : null
    ].filter(Boolean).map(function (t) { return h('li', { text: t }); }))]));
    box.appendChild(h('div', { class: 'an-end' }, [h('b', { text: 'Keep going. You’re doing it.' }), h('span', { text: 'Every tick, every piece of proof, every hard moment you got through is the new you, wiring in. The person who started this would be so proud of you.' })]));
    root.appendChild(box);
  }
  /* ================= Playground: "Everything unlocked" filled with six weeks of real-looking data =================
     Modelled on Tyler's 1:1 journey (head-first, connection, perfectionism, procrastination, self-worth), so Sav can
     see the app the way a client who's really using it does. Runs once per version, only in the playground. */
  var RICH_V = 'v2';
  function richSeed() {
    if (!playground() || !window.BT_DEMO || !window.BT_DEMO.unlock) return;
    if (localStorage.getItem('bt-rich-seed') === RICH_V) return;
    var now = Date.now(), base = new Date(); base.setHours(0, 0, 0, 0);
    var rnd = (function () { var x = 20261125; return function () { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; })();
    var at = function (dOff, hh, mm) { var t = new Date(base); t.setDate(t.getDate() + dOff); t.setHours(hh, mm || 0, 0, 0); return Math.min(t.getTime(), now - 60000); };
    var DAYS = 42;
    // DOSE plan + Today's reps (breathe, pause, move, water) on most days, more as the weeks go on
    var dose = rd('bt-dose') || {}; dose.plan = ['D0', 'O0', 'S0', 'E0']; dose.days = dose.days || {}; dose.loves = dose.loves || ['D0', 'O0', 'S0', 'E0', 'S3']; dose.custom = dose.custom || [];
    var vw0 = rd('bt-vwork') || {}; vw0.days = vw0.days || {};
    var MOVES = [['Walk'], ['Stretch'], ['Walk', 'Stretch'], ['Gym'], ['Dance'], ['Yoga']], BR = ['sigh', 'box', 'coherent', 'four78'], PAUSES = ['Coffee outside, no phone', 'Five minutes in the car before going in', 'Lay on the floor with the dog', 'Sat in the sun at lunch'];
    for (var d = -DAYS; d <= 0; d++) {
      var k = dayKey(at(d, 12)), wd = (new Date(at(d, 12)).getDay() + 6) % 7, keen = 0.55 + (d + DAYS) / DAYS * 0.35; // gets more consistent over time
      if (rnd() > keen && d !== 0) continue;
      var v = vw0.days[k] = vw0.days[k] || {};
      var dd = dose.days[k] = dose.days[k] || {};
      dose.plan.forEach(function (id, i) { if (rnd() < keen + 0.1) dd[id] = at(d, [7, 12, 8, 19][i], Math.floor(rnd() * 50)); });
      if (Object.keys(dd).length) v.dose = { done: true, at: dd[Object.keys(dd)[0]], D: !!dd.D0, O: !!dd.O0, S: !!dd.S0, E: !!dd.E0 };
      if (rnd() < keen) v.breathe = { done: true, at: at(d, 7, 15), ps: [BR[Math.floor(rnd() * BR.length)]] };
      if (rnd() < keen - 0.1) v.pause = { done: true, at: at(d, 13, 20), items: [PAUSES[Math.floor(rnd() * PAUSES.length)]] };
      if (rnd() < keen - 0.05) v.move = { done: true, at: at(d, wd < 5 ? 17 : 9, 30), types: MOVES[Math.floor(rnd() * MOVES.length)] };
      if (rnd() < keen + 0.05) v.water = { level: 'good', n: 0, ml: null, at: at(d, 15) };
      v.at = at(d, 20);
      if (d === 0) { delete v.pause; delete v.move; }
    }
    wr('bt-dose', dose); wr('bt-vwork', vw0);
    // proof: what Tyler-style wins look like, spread across the six weeks
    var PROOF = [
      ['Spoke up in the team meeting instead of saving it for later', 'connection'], ['Sent the email without rewriting it four times', 'perfectionism'], ['Started the task I’d been avoiding for a week. Took 20 minutes.', 'procrastination'],
      ['Said yes to drinks after work and actually enjoyed it', 'connection'], ['Noticed I was overthinking and did a physiological sigh instead of spiralling', 'body'], ['Told my partner I was struggling instead of going quiet', 'connection'],
      ['Took a lunch break away from my desk', 'rest'], ['Finished the first draft and let it be messy', 'perfectionism'], ['Asked a question in the group chat even though I thought it was dumb', 'connection'],
      ['Went to bed at a decent time instead of scrolling', 'rest'], ['Got a compliment and said thank you, no deflecting', 'worth'], ['Rested on Sunday without feeling lazy', 'rest'],
      ['Called Mum back the same day', 'connection'], ['Shipped the thing at 80% instead of waiting for perfect', 'perfectionism'], ['Did my DOSE four days in a row', 'body'],
      ['Felt anxious walking into the party and stayed anyway', 'connection'], ['Made a decision without asking three people first', 'worth'], ['Went for a walk when I felt flat instead of pushing through', 'body'],
      ['Shared something real in my session with Sav', 'connection'], ['Noticed the “I’m lazy” story and didn’t believe it', 'worth'], ['Cleared the inbox I’d been avoiding', 'procrastination'],
      ['Laughed so hard at dinner I forgot to be self-conscious', 'connection'], ['Booked the doctor’s appointment I kept putting off', 'procrastination'], ['Said no to extra work without over-explaining', 'worth'],
      ['Felt the tightness in my chest and named it: fear, not failure', 'body'], ['Introduced myself to someone new at the gym', 'connection'], ['Made my bed every day this week', 'procrastination']
    ];
    var PROVES = { connection: ['people want me around', 'I can be myself with people'], perfectionism: ['done is better than perfect', 'I’m enough as I am'], procrastination: ['I can start before I’m ready', 'I’m not lazy'], rest: ['rest is productive', 'I’m allowed to slow down'], body: ['I can calm my body down', 'I can trust myself'], worth: ['I’m enough as I am', 'my voice matters'] };
    var pd = rd('program-decoder-v1') || {}; pd.evidence = pd.evidence || [];
    var have = {}; pd.evidence.forEach(function (e) { have[e.text] = 1; });
    PROOF.forEach(function (p, i) {
      if (have[p[0]]) return;
      var dOff = -DAYS + Math.round(i * (DAYS / PROOF.length)) + (i % 3 === 0 ? 1 : 0), t = at(Math.min(0, dOff), 10 + (i * 3) % 10, (i * 17) % 60);
      pd.evidence.push({ id: String(t), date: new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }), text: p[0], photo: null, belief: null, win: true, spark: i % 4 === 0 ? 'joy' : 'win', proves: PROVES[p[1]] || [] });
      var vk = dayKey(t), vv = vw0.days[vk] = vw0.days[vk] || {}; vv.win = { done: true, at: t };
    });
    pd.evidence.sort(function (a, b) { return Number(b.id) - Number(a.id); }); wr('program-decoder-v1', pd); wr('bt-vwork', vw0);
    try { if (!rd('bt-hunt-done')) wr('bt-hunt-done', 1); } catch (e) {}
    // Energy Audit: logged days across the six weeks (on top of the example week)
    var ea = eaData(), EAD = [
      [['07:00', '07:30', 'Morning sunlight + coffee', 'green'], ['09:00', '09:30', 'Team stand-up', 'red'], ['09:30', '12:00', 'Deep focus work', 'yellow'], ['12:30', '13:00', 'Walk outside', 'green'], ['13:00', '16:30', 'Emails + admin', 'yellow'], ['17:30', '18:00', 'Gym', 'green'], ['20:00', '21:30', 'Scrolling my phone', 'pink']],
      [['07:30', '08:00', 'Breathwork', 'green'], ['09:00', '09:30', 'Team stand-up', 'red'], ['10:00', '12:00', 'Meetings', 'red'], ['12:00', '12:30', 'Lunch away from desk', 'green'], ['13:00', '17:00', 'Project work', 'yellow'], ['18:00', '19:00', 'Cooking dinner', 'pink'], ['19:30', '20:30', 'Called a friend', 'green']],
      [['08:00', '09:00', 'Sleep in + slow breakfast', 'green'], ['09:30', '11:00', 'Kids’ swimming', 'red'], ['11:30', '13:00', 'Groceries + errands', 'yellow'], ['14:00', '15:30', 'Reading in the sun', 'green'], ['17:30', '20:00', 'Dinner at Mum’s', 'red'], ['20:30', '21:30', 'Music + dancing', 'green']]
    ];
    for (var e = -DAYS; e <= 0; e++) {
      var dt = new Date(base); dt.setDate(dt.getDate() + e); var ek = eaKey(dt), w2 = (dt.getDay() + 6) % 7;
      if ((ea.days[ek] && eaBlocks(ea.days[ek]).length) || rnd() < 0.45) continue;
      var tpl = w2 >= 5 ? EAD[2] : EAD[rnd() < 0.5 ? 0 : 1], nowM = e === 0 ? new Date().getHours() * 60 : 24 * 60;
      ea.days[ek] = { blocks: tpl.filter(function (b) { return eaMins(b[1]) <= nowM; }).map(function (b, i) { return { id: 'rs' + e + '-' + i, start: b[0], end: b[1], what: b[2], kind: b[3], rate: 1 + Math.floor(rnd() * 5), ns: null }; }) };
    }
    eaSave(ea);
    // reflections under the lessons, with the dates she wrote them
    var cp = comp(); cp.j = cp.j || {}; var jl = rd(K.jlog) || {};
    var REFL = ['I hold back because if they really saw me they might not like me. Writing that down feels huge.', 'The busier I get the less I have to feel. I can see it now.', 'I learned early that being good meant being quiet. I’m allowed to take up space.', 'When I procrastinate it’s not laziness, it’s fear of it not being perfect.', 'I want to feel connected without performing. That’s my north star.', 'My body knew before my head did. The tight chest is my early warning.', 'I’m starting to catch the “I’m lazy” story mid-sentence.', 'I can rest and still be worthy. Still practising believing it.'];
    var pi = 0; allLessons().forEach(function (x) { (x.l.prompts || []).forEach(function (pr, i) { if (pi >= REFL.length) return; var key = x.l.id + '_' + i; if (tx(cp.j[key])) return; cp.j[key] = REFL[pi]; var t = at(-DAYS + 2 + pi * 5, 20, 15); jl[key] = { first: REFL[pi], firstAt: t, at: t }; pi++; }); });
    if (!tx(cp.nsAway)) cp.nsAway = 'Stuck in my head. Holding back from people in case they judge me. Waiting until it’s perfect before I start anything.'; if (!tx(cp.nsToward)) cp.nsToward = 'Someone who says what they think, connects for real, and starts before it’s perfect.'; if (!tx(cp.intention)) cp.intention = 'I want to feel connected to people without performing.';
    wr(K.comp, cp); wr(K.jlog, jl);
    // a few notes to self
    var nl = notesAll(); if (!nl.length) { [['After session 1', 'Sav said: notice it, name it, let it move. Try the chair thing with money too?', -30], ['Meltdown signs', 'Short with everyone, can’t decide what to eat, skipping meals. That’s the 48-hour warning.', -18], ['Remember', 'Done is better than perfect. Ship it at 80.', -6]].forEach(function (n, i) { var t = at(n[2], 21, 10); nl.push({ id: 'rs-n' + i, at: t, title: n[0], text: n[1] }); }); notesSave(nl); }
    // Coming Home plan, ticked this week
    var ch = rd(CH_K) || {}; ch.plan = ch.plan && (ch.plan.daily || []).length ? ch.plan : { daily: ['sigh', 'feet'], weekly: ['five', 'legs'], monthly: ['narrate'] }; ch.wdays = ch.wdays || { five: [0, 2, 4], legs: [1, 3] }; ch.ticks = ch.ticks || {};
    ch.weekStart = chMonKey(); ch.monthKey = chMonthK(); var tdy = (new Date().getDay() + 6) % 7;
    for (var c = 0; c <= tdy; c++) { if (c < tdy || new Date().getHours() > 9) ch.ticks['d|' + c + '|daily|sigh'] = true; if (c < tdy && c % 2 === 0) ch.ticks['d|' + c + '|daily|feet'] = true; }
    wr(CH_K, ch);
    // their Google calendar, linked
    var mc = mcal(); if (!mc.url) { mc.url = 'example'; mc.src = 'google'; mc.at = 0; mcalSave(mc); mcalRefresh(true); }
    localStorage.setItem('bt-rich-seed', RICH_V);
  }
  function dayCard() {
    var V = window.BT_VAGAL; if (!V || !V.repsCard) return null;
    var reps0 = V.repsCard({ compact: true }); if (reps0.classList.contains('rp-locked') || !V.calStatus) return reps0;
    var A = chActs(), today = (new Date().getDay() + 6) % 7; if (chCalDay == null) chCalDay = today;
    var card = h('section', { class: 'bt-day', 'aria-labelledby': 'bt-day-h' });
    card.appendChild(h('div', { class: 'chc-top' }, [h('span', { class: 'chc-k', text: 'The key to rewiring' }), h('h2', { id: 'bt-day-h', text: 'Your daily reps' }), h('span', { class: 'chc-s', text: 'Every tick is a rep.' })]));
    var calPart = h('div', { class: 'chc-cal' }), repsSlot = h('div', { class: 'rp-in' });
    card.appendChild(calPart);
    var newReps = function () { repsSlot.innerHTML = ''; repsSlot.appendChild(V.repsCard({ compact: true })); };
    repsSlot.appendChild(reps0);
    function msg(t) { var m = calPart.querySelector('.chc-msg'); if (m && t) { m.textContent = t; m.hidden = false; } }
    function after(t, repsToo) { drawCal(); if (repsToo !== false) newReps(); msg(t); }
    function calRow(img, name, tag, on, future, onTick) {
      return h('button', { class: 'chc-it' + (on ? ' on' : '') + (future ? ' later' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', disabled: future ? true : null, onclick: function (e) { if (!on) sparkleBurst(e.currentTarget); onTick(!on, e); } },
        [img, h('span', { class: 'chc-t' }, [h('span', { class: 'chc-tag', text: tag }), h('b', { text: name })]), h('span', { class: 'chc-tk', 'aria-hidden': 'true', text: on ? '✓' : '' })]);
    }
    // the DOSE drop-down: their chosen DOSE, each one tickable on its own
    function doseDrop(k, future) {
      var dd = null; try { dd = V.doseData(); } catch (e) {}
      var plan = (dd && dd.plan) || [], dayD = V.calDoseDay ? V.calDoseDay(k) : {};
      var nOn = plan.filter(function (id) { return dayD[id]; }).length;
      var det = h('div', { class: 'chc-dose open' + (plan.length && nOn === plan.length ? ' full' : '') }, [h('span', { class: 'chc-dose-k', text: plan.length ? 'Your bare-ass minimum. Tick each one as you do it.' : 'You haven’t picked your DOSE yet.' })]);
      if (!plan.length) { det.appendChild(h('a', { class: 'rp-link', href: '#Dose', text: 'Build my bare-ass minimum DOSE →' })); return det; }
      var L = h('div', { class: 'chc-dl' });
      plan.forEach(function (id) {
        var it = V.doseItem(id); if (!it) return; var on = !!dayD[id];
        L.appendChild(h('button', { class: 'chc-di' + (on ? ' on' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', disabled: future ? true : null, onclick: function (e) { if (!on) sparkleBurst(e.currentTarget); V.calDoseItem(k, id, !on); after(!on ? 'Feel-good chemical: delivered. Counted in your reps.' : ''); setTimeout(function () { var d2 = calPart.querySelector('.chc-dose'); if (d2) d2.open = true; }, 0); } },
          [h('span', { class: 'chc-dl-l', text: it.letters.split('').join(' ') }), h('span', { text: it.text }), h('span', { class: 'chc-tk sm', 'aria-hidden': 'true', text: on ? '✓' : '' })]));
      });
      det.appendChild(L); det.appendChild(h('a', { class: 'rp-link sm', href: '#Dose', text: 'Did something different? →' }));
      return det;
    }
    function tabsBar() {
      return h('div', { class: 'chc-view', role: 'tablist', 'aria-label': 'Calendar view' }, [['today', 'Today'], ['week', 'Week'], ['month', 'Month']].map(function (v) {
        var on = calView === v[0]; return h('button', { class: on ? 'on' : '', type: 'button', role: 'tab', 'aria-selected': on ? 'true' : 'false', text: v[1], onclick: function () { calView = v[0]; if (v[0] === 'today') chCalDay = today; drawCal(); } });
      }));
    }
    function drawMonth() {
      calPart.innerHTML = ''; calPart.appendChild(tabsBar()); repsSlot.hidden = true;
      var s = chState(), sched = chSched().d, now = new Date(); now.setHours(0, 0, 0, 0);
      var first = new Date(now.getFullYear(), now.getMonth() + calMOff, 1), mName = first.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' });
      var monthly = s ? ((s.plan || {}).monthly || []).filter(function (id) { return A[id]; }) : [];
      calPart.appendChild(h('div', { class: 'chc-mhd' }, [h('button', { class: 'chc-arr', type: 'button', 'aria-label': 'Previous month', disabled: calMOff <= 0 ? true : null, text: '‹', onclick: function () { calMOff--; calMSel = null; drawCal(); } }), h('b', { text: mName }), h('button', { class: 'chc-arr', type: 'button', 'aria-label': 'Next month', disabled: calMOff >= 2 ? true : null, text: '›', onclick: function () { calMOff++; calMSel = null; drawCal(); } })]));
      if (monthly.length) calPart.appendChild(h('p', { class: 'chc-s', text: 'Tap a day to book in your few-times-a-month Coming Home things. They show up on that day, and you’ll get a nudge if you haven’t booked one yet.' }));
      var grid = h('div', { class: 'chc-mgrid', role: 'grid' });
      ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach(function (x) { grid.appendChild(h('span', { class: 'chc-wd', 'aria-hidden': 'true', text: x })); });
      var lead = (first.getDay() + 6) % 7, nDays = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      for (var b = 0; b < lead; b++) grid.appendChild(h('span'));
      for (var dnum = 1; dnum <= nDays; dnum++) (function (dnum) {
        var dt = new Date(first.getFullYear(), first.getMonth(), dnum), dk = chDK(dt), sd = sched[dk] || {}, ids = Object.keys(sd).filter(function (id) { return A[id]; });
        var past = dt < now, isT = dt.getTime() === now.getTime(), done = false;
        if (past || isT) { try { var cs = V.calStatus(V.dayKey(dt.getTime() + 12 * 3600e3)); done = cs.win || cs.dose; } catch (e) {} }
        grid.appendChild(h('button', { class: 'chc-md' + (isT ? ' today' : '') + (past ? ' past' : '') + (calMSel === dk ? ' on' : '') + (done ? ' did' : ''), type: 'button', 'aria-label': dt.toDateString() + (ids.length ? ', ' + ids.length + ' booked' : ''), onclick: function () { calMSel = calMSel === dk ? null : dk; drawCal(); } },
          [h('b', { text: String(dnum) }), ids.length ? h('span', { class: 'chc-mi' }, ids.slice(0, 2).map(function (id) { return h('img', { src: A[id][3], alt: '', class: sd[id] === 1 ? 'ok' : '' }); })) : (done ? h('i', { class: 'chc-mdot' }) : null)]));
      })(dnum);
      calPart.appendChild(grid);
      if (calMSel) {
        var p = calMSel.split('-'), sel = new Date(+p[0], p[1] - 1, +p[2]), selPast = sel < now, selToday = sel.getTime() === now.getTime(), sd2 = sched[calMSel] || {};
        var panel = h('div', { class: 'chc-mpan' }, [h('b', { class: 'chc-mpan-h', text: (selToday ? 'Today, ' : '') + sel.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }) })]);
        var selFut = !selPast && !selToday, kd = V.dayKey(sel.getTime() + 12 * 3600e3), csd = V.calStatus(kd), pOn = csd.on, wd = (sel.getDay() + 6) % 7;
        var monDt = chMon(), inWeek = sel >= monDt && sel < new Date(monDt.getTime() + 7 * 864e5), dl = h('div', { class: 'chc-list' }), dd2 = null; try { dd2 = V.doseData(); } catch (e) {}
        if (pOn.win) dl.appendChild(calRow(h('span', { class: 'chc-glyph', text: '✦' }), csd.nWins ? csd.nWins + (csd.nWins === 1 ? ' win' : ' wins') : 'Had a win', 'Wins · they become proof', csd.win, selFut, function (on) { V.calSet(kd, 'win', on); after(on ? 'Win ticked. Counted in your reps.' : ''); }));
        if (pOn.dose) {
          if (!(dd2 && dd2.plan.length)) dl.appendChild(calRow(emblem('dose') || h('span', { class: 'chc-glyph', text: 'D' }), 'Got my DOSE', dd2 && dd2.plan.length ? 'Bare-ass minimum' : 'Any happy-chemical hit counts', csd.dose, selFut, function (on) { if (dd2 && dd2.plan.length) V.calDose(kd, on); else V.calSet(kd, 'dose', on); after(on ? 'Feel-good chemicals: delivered. Counted in your reps.' : ''); }));
          if (dd2 && dd2.plan.length) dl.appendChild(doseDrop(kd, selFut));
        }
        if (s) {
          var dItems = []; ((s.plan || {}).daily || []).forEach(function (id) { if (A[id]) dItems.push({ id: id, slot: 'daily' }); });
          ((s.plan || {}).weekly || []).forEach(function (id) { var ds = Array.isArray(s.wdays[id]) ? s.wdays[id] : [1, 3, 5]; if (A[id] && ds.indexOf(wd) >= 0) dItems.push({ id: id, slot: 'weekly' }); });
          dItems.forEach(function (it) {
            var pt = chPart(it.id), key = 'd|' + wd + '|' + it.slot + '|' + it.id, on = inWeek ? !!s.ticks[key] : V.calChOn(kd, pt, it.id);
            dl.appendChild(calRow(h('img', { src: A[it.id][3], alt: '', class: 'chc-img' }), A[it.id][0], 'Coming Home · ' + CH_SLOTN[it.slot], on, selFut, function (on2) {
              if (inWeek) { var s2 = chState(); if (on2) s2.ticks[key] = true; else delete s2.ticks[key]; wr(CH_K, s2); }
              V.calRep(kd, pt, it.id, on2); after(on2 ? 'Back in your body. Counted in your reps as “' + CH_REPN[pt] + '”.' : '');
            }));
          });
        }
        if (selFut && dl.children.length) dl.appendChild(h('p', { class: 'chc-none', text: 'Coming up. You can tick these off on the day.' }));
        if (dl.children.length) panel.appendChild(dl);
        Object.keys(sd2).filter(function (id) { return A[id]; }).forEach(function (id) {
          var on = sd2[id] === 1;
          panel.appendChild(h('div', { class: 'chc-mrow' }, [h('img', { src: A[id][3], alt: '', class: 'chc-img' }), h('span', { class: 'chc-t' }, [h('span', { class: 'chc-tag', text: on ? 'Done ✓' : selPast || selToday ? 'Booked in' : 'Booked in · I’ll remind you on the day' }), h('b', { text: A[id][0] })]),
            h('span', { class: 'chc-macts' }, [
              (selPast || selToday) ? h('button', { class: 'bt-btn sm ' + (on ? 'ghost' : 'lime'), type: 'button', text: on ? 'Undo' : '✓ Done', onclick: function () { chSchedSet(calMSel, id, on ? 0 : 1); chMonthBox(id, !on, id + '|s' + calMSel); after(!on ? 'Done! Ticked off for this month and counted in today’s reps.' : ''); } }) : h('button', { class: 'bt-btn sm ghost', type: 'button', text: '📅 Add to my calendar', onclick: function () { chIcs(A[id][0], sel); } }),
              on ? null : h('button', { class: 'chc-rm', type: 'button', 'aria-label': 'Take ' + A[id][0] + ' off this day', text: '×', onclick: function () { chSchedSet(calMSel, id, null); drawCal(); } })])]));
        });
        var free = monthly.filter(function (id) { return !(id in sd2); });
        if (!selPast && free.length) panel.appendChild(h('div', { class: 'chc-book' }, [h('span', { class: 'chc-tag', text: 'Book in a few-times-a-month one:' }), h('div', { class: 'chc-chips' }, free.map(function (id) {
          return h('button', { class: 'chc-chip', type: 'button', onclick: function (e) { sparkleBurst(e.currentTarget); chSchedSet(calMSel, id, 0); after('Booked in. It’ll show on that day, and you can add it to your phone calendar too.', false); } }, [h('img', { src: A[id][3], alt: '' }), h('span', { text: '+ ' + A[id][0] })]);
        }))]));
        if (!monthly.length) panel.appendChild(h('p', { class: 'chc-none', text: 'Add some few-times-a-month things to your Coming Home plan, then book them in here.' }));
        if (selPast && !Object.keys(sd2).length) panel.appendChild(h('p', { class: 'chc-none', text: 'This day has been and gone. Pick today or a day coming up to book something in.' }));
        calPart.appendChild(panel);
      }
      if (monthly.length) {
        var mk = chMonthK();
        calPart.appendChild(h('div', { class: 'chc-month' }, [h('span', { class: 'chc-tag', text: 'This month so far' })].concat(monthly.map(function (id) {
          var n = [0, 1, 2].filter(function (x) { return (s.ticks || {})['m|' + mk + '|' + id + '|' + x]; }).length, bk = chBookedThisMonth(id).length;
          return h('div', { class: 'chc-mrow' }, [h('img', { src: A[id][3], alt: '', class: 'chc-img' }), h('b', { text: A[id][0] }), h('span', { class: 'chc-tag', text: n + ' done · ' + bk + ' booked' })]);
        }))));
      }
      calPart.appendChild(h('p', { class: 'chc-msg', 'aria-live': 'polite', hidden: true }));
      calPart.appendChild(h('div', { class: 'chc-links' }, [h('a', { class: 'rp-link', href: '/tools/coming-home.html?tab=plan', text: monthly.length ? 'My Coming Home plan →' : 'Add few-times-a-month things to my plan →' })]));
    }
    // Week: one card per day you can swipe through. The top is the day like Google Calendar (what was planned and
    // what they did), the bottom lists every rep, coloured by the Energy Audit block it happened in.
    function drawWeekGallery(dayInfo, mon, NM, parts, hasDosePlan, dd) {
      var gal = h('div', { class: 'wkg', role: 'list', 'aria-label': 'Your week, one day per card' });
      var s = chState(), REPN = { breathe: 'Breathe', pause: 'Pause', move: 'Move', water: 'Water', dose: 'DOSE', proof: 'Proof', journal: 'Reflection', note: 'Note' };
      for (var i = 0; i < 7; i++) (function (i) {
        var dt = new Date(mon.getTime()); dt.setDate(mon.getDate() + i); dt.setHours(0, 0, 0, 0); var inf = dayInfo(i), fut = i > today;
        var bl = eaBlocks(eaData().days[eaKey(dt)]);
        var kindAt = function (m) { var b = bl.filter(function (x) { return eaMins(x.start) <= m && eaMins(x.end) > m; })[0]; return b ? eaKind(b.kind) : null; };
        var done = dtDone(dt);
        // Coming Home ticks don't carry a time, so they list without one
        var chDone = inf.its.filter(function (x) { return x.slot === 'sched' ? x.done : s && s.ticks[x.key]; }), chTodo = inf.its.filter(function (x) { return !(x.slot === 'sched' ? x.done : s && s.ticks[x.key]); });
        var todo = [];
        if (parts.dose && hasDosePlan) { var dday = V.calDoseDay(inf.k) || {}; dd.plan.forEach(function (id) { if (!dday[id]) { var it = V.doseItem(id); if (it) todo.push({ g: 'dose', label: it.text }); } }); }
        chTodo.forEach(function (x) { todo.push({ g: 'ch', label: A[x.id][0] }); });
        if (parts.win && !inf.cs.win) todo.push({ g: 'proof', label: 'A piece of proof' });
        var n = done.length + chDone.length;
        var repRow = function (r, isDone) { var k = isDone && r.m != null ? kindAt(r.m) : null; return h('li', { class: 'wkg-r' + (isDone ? ' on' : ' todo'), style: k ? '--c:' + k.c + ';--l:' + k.light : null, title: k ? 'During: ' + k.name : null },
          [dtIcon(r.g === 'ch' ? 'breathe' : r.g), h('span', { class: 'wkg-rl' }, [h('b', { text: (REPN[r.g] || 'Coming Home') + (r.label && r.label !== REPN[r.g] ? ': ' : '') }), r.label && r.label !== REPN[r.g] ? r.label : '']), h('span', { class: 'wkg-rt', text: isDone ? (r.m != null ? eaTime(r.m) : '✓') : fut ? 'planned' : 'not yet' })]); };
        var reps = h('ul', { class: 'wkg-reps' }, done.map(function (r) { return repRow(r, true); }).concat(chDone.map(function (x) { return repRow({ g: 'ch', label: A[x.id][0], m: null }, true); }), todo.map(function (r) { return repRow(r, false); })));
        gal.appendChild(h('article', { class: 'wkg-c' + (i === today ? ' today' : '') + (fut ? ' fut' : ''), role: 'listitem', id: 'wkg-' + i }, [
          h('div', { class: 'wkg-h' }, [h('div', null, [h('span', { class: 'wkg-dn', text: i === today ? 'Today' : NM[i] }), h('b', { text: dt.getDate() + ' ' + dt.toLocaleDateString('en-AU', { month: 'short' }) })]),
            h('span', { class: 'wkg-n', text: fut ? 'Coming up' : n ? n + (n === 1 ? ' rep' : ' reps') : 'Rest day' }),
            h('button', { class: 'wkg-open', type: 'button', text: 'Open', 'aria-label': 'Open ' + dt.toLocaleDateString('en-AU', { weekday: 'long' }), onclick: function () { calView = 'today'; chCalDay = i; drawCal(); } })]),
          dayTimeline(dt, { readOnly: true, px: 0.5, height: 250, noDone: false }),
          h('span', { class: 'wkg-k', text: fut ? 'Planned' : 'Your reps' }), reps.children.length ? reps : h('p', { class: 'wkg-none', text: fut ? 'Nothing planned yet.' : 'Nothing ticked this day. That’s okay.' })]));
      })(i);
      calPart.appendChild(gal);
      calPart.appendChild(h('div', { class: 'eaday-key wkg-key', 'aria-hidden': 'true' }, EA_KINDS.map(function (x) { return h('span', null, [h('i', { style: 'background:' + x.light + ';border-color:' + x.c }), x.name.replace(' / disassociating', '')]); }).concat([h('span', null, [h('i', { class: 'cal' }), 'Your calendar'])])));
      setTimeout(function () { var c = document.getElementById('wkg-' + today); if (c && gal.scrollTo) gal.scrollTo({ left: c.offsetLeft - gal.offsetLeft - 8 }); }, 0);
      repsSlot.hidden = true;
    }
    function drawCal() {
      if (calView === 'month') { drawMonth(); return; }
      calPart.innerHTML = ''; calPart.appendChild(tabsBar());
      var s = chState(), dd = null; try { dd = V.doseData(); } catch (e) {}
      var P = (s && s.plan) || {}, hasDosePlan = !!(dd && dd.plan && dd.plan.length), mon = chMon(), NM = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      var parts = V.calStatus(chDayKey(today)).on;
      var dayInfo = function (i) {
        var k = chDayKey(i), cs = V.calStatus(k), its = s ? chDayItems(s, i) : [];
        var dd0 = new Date(mon.getTime()); dd0.setDate(mon.getDate() + i); var sk = chDK(dd0), sd = chSched().d[sk] || {};
        Object.keys(sd).forEach(function (id) { if (A[id]) its.push({ id: id, slot: 'sched', key: 's|' + sk + '|' + id, sk: sk, done: sd[id] === 1 }); });
        var tot = its.length + (parts.win ? 1 : 0) + (parts.dose ? 1 : 0);
        var dn = its.filter(function (x) { return x.slot === 'sched' ? x.done : s && s.ticks[x.key]; }).length + (parts.win && cs.win ? 1 : 0) + (parts.dose && cs.dose ? 1 : 0);
        return { k: k, cs: cs, its: its, tot: tot, dn: dn };
      };
      var days = h('div', { class: 'chc-days', role: 'tablist', 'aria-label': 'Days this week' });
      for (var i = 0; i < 7; i++) (function (i) {
        var dt = new Date(mon.getTime()); dt.setDate(mon.getDate() + i); var inf = dayInfo(i);
        days.appendChild(h('button', { class: 'chc-d' + (i === chCalDay ? ' on' : '') + (i === today ? ' today' : '') + (inf.tot && inf.dn === inf.tot && i <= today ? ' full' : ''), type: 'button', role: 'tab', 'aria-selected': i === chCalDay ? 'true' : 'false', onclick: function () { chCalDay = i; calWinOpen = false; drawCal(); } },
          [h('span', { class: 'chc-dn', text: i === today ? 'Today' : NM[i] }), h('b', { text: String(dt.getDate()) }), h('span', { class: 'chc-dots typed', 'aria-label': inf.dn + ' of ' + inf.tot + ' done' }, (function () { var ty = []; if (inf.cs.win) ty.push('proof'); if (inf.cs.dose) ty.push('dose'); ['breathe', 'pause', 'move', 'water'].forEach(function (p) { if (inf.cs[p]) ty.push(p); }); return ty.length ? ty.slice(0, 6).map(function (t) { return h('i', { class: 't-' + t, title: t }); }) : (i <= today ? [h('i', { class: 'none' })] : []); })())]));
      })(i);
      if (calView === 'week') { drawWeekGallery(dayInfo, mon, NM, parts, hasDosePlan, dd); return; }
      if (chCalDay !== today) { var vd = new Date(mon.getTime()); vd.setDate(mon.getDate() + chCalDay); calPart.appendChild(h('div', { class: 'chc-dayhd' }, [h('b', { text: vd.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }) }), h('button', { class: 'eaday-today', type: 'button', text: '← Back to today', onclick: function () { chCalDay = today; drawCal(); } })])); }
      var di = chCalDay, inf = dayInfo(di), k = inf.k, future = di > today, isToday = di === today, list = h('div', { class: 'chc-list' });
      // the day as a calendar first: their own calendar + Energy Audit blocks. Tap a block to colour it for the audit.
      var auditOn = eaRepsOn() || !!mcal().url, dayDt = new Date(mon.getTime()); dayDt.setDate(mon.getDate() + di); dayDt.setHours(0, 0, 0, 0);
      if (auditOn) { var dbl = eaBlocks(eaData().days[eaKey(dayDt)]), dg = eaBalanceGame(dbl);
        calPart.appendChild(h('div', { class: 'chc-calhd' }, [h('b', { text: isToday ? 'Your day' : dayDt.toLocaleDateString('en-AU', { weekday: 'long' }) }), h('span', { class: 'chc-s', text: 'Tap a block to colour it for your Energy Audit' }), dbl.length ? h('span', { class: 'eaday-bal ' + (dg.ok ? 'ok' : 'no') }, [h('i', { 'aria-hidden': 'true', text: dg.ok ? '⚖️' : '🔋' }), dg.ok ? 'Balanced' : 'Needs ~' + (dg.short >= 60 ? (Math.round(dg.short / 30) / 2) + 'h' : dg.short + 'm') + ' more recharge']) : null]));
        calPart.appendChild(sgBar(dayDt, drawCal));
        calPart.appendChild(dayTimeline(dayDt, { height: 360, onChange: drawCal })); }
      var row = function (img, name, tag, on, onTick, extraCls) {
        return h('button', { class: 'chc-it' + (on ? ' on' : '') + (future ? ' later' : '') + (extraCls || ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', disabled: future ? true : null, onclick: function (e) { if (!on) sparkleBurst(e.currentTarget); onTick(!on, e); } },
          [img, h('span', { class: 'chc-t' }, [h('span', { class: 'chc-tag', text: tag }), h('b', { text: name })]), h('span', { class: 'chc-tk', 'aria-hidden': 'true', text: on ? '✓' : '' })]);
      };
      // proof: opens the same add-proof card as the Becoming Book
      if (parts.win) {
        var nW = inf.cs.nWins;
        list.appendChild(row(h('span', { class: 'chc-glyph', text: '✦' }), 'Proof', isToday ? (nW ? nW + (nW === 1 ? ' piece today · add another' : ' pieces today · add another') : 'Tap to add today’s proof') : (inf.cs.win ? 'You found proof' : 'Tap to tick'), inf.cs.win, function (on) {
          if (isToday) { calWinOpen = !calWinOpen; calDoseOpen = false; drawCal(); return; }
          V.calSet(k, 'win', on); after(on ? 'Proof ticked. Counted in your reps.' : '');
        }, (isToday && calWinOpen ? ' open' : '')));
        if (isToday && calWinOpen) { var pc = h('div', { class: 'chc-open' }); try { pc.appendChild(proofHome(false, true)); } catch (e) {} list.appendChild(pc); }
      }
      // your DOSE: opens to show the ones they picked
      if (parts.dose) {
        var nOn2 = hasDosePlan ? dd.plan.filter(function (id) { return (V.calDoseDay(k) || {})[id]; }).length : 0;
        list.appendChild(row(emblem('dose') || h('span', { class: 'chc-glyph', text: 'D' }), 'DOSE', hasDosePlan ? nOn2 + ' of ' + dd.plan.length + ' · tap to see your plan' : 'Tap to tick', inf.cs.dose, function (on) {
          if (hasDosePlan) { calDoseOpen = !calDoseOpen; calWinOpen = false; drawCal(); return; }
          V.calSet(k, 'dose', on); after(on ? 'Feel-good chemicals: delivered. Counted in your reps.' : '');
        }, (calDoseOpen && hasDosePlan ? ' open' : '')));
        if (calDoseOpen && hasDosePlan) { var dc = h('div', { class: 'chc-open' }); dc.appendChild(doseDrop(k, future)); list.appendChild(dc); }
      }
      // Coming Home
      inf.its.forEach(function (it) {
        var a = A[it.id], pt = chPart(it.id);
        if (it.slot === 'sched') {
          list.appendChild(row(h('img', { src: a[3], alt: '', class: 'chc-img' }), a[0], 'Coming Home · booked in for today', it.done, function (on2) {
            chSchedSet(it.sk, it.id, on2 ? 1 : 0); chMonthBox(it.id, on2, it.id + '|s' + it.sk);
            after(on2 ? 'Done! Ticked off for this month and counted in your reps.' : '');
          }));
          return;
        }
        var on = !!s.ticks[it.key];
        list.appendChild(row(h('img', { src: a[3], alt: '', class: 'chc-img' }), a[0], 'Coming Home · ' + CH_SLOTN[it.slot], on, function (on2) {
          var s2 = chState(); if (on2) s2.ticks[it.key] = true; else delete s2.ticks[it.key]; wr(CH_K, s2);
          V.calRep(k, pt, it.id, on2);
          after(on2 ? 'Back in your body. Counted in your reps as “' + CH_REPN[pt] + '”.' : '');
        }));
      });
      if (future) list.appendChild(h('p', { class: 'chc-none', text: 'Coming up. You can tick these off on the day.' }));
      calPart.appendChild(list);
      if (isToday) calPart.appendChild(repsSlot); // breathe, pause, move, water: a list running on under Coming Home
      // then the full Energy Audit logger, folded away until they want it
      if (auditOn && isToday && eaRepsOn()) {
        var fold = h('details', { class: 'chc-eaadd', open: eaAddOpen ? true : null, ontoggle: function () { eaAddOpen = fold.open; } }, [h('summary', null, [emblem('energy') || h('span', { text: '🔋' }), h('span', { class: 'chc-t' }, [h('b', { text: 'Add to my Energy Audit' }), h('span', { class: 'chc-tag', text: (function () { var w = eaWeekInfo(), n = eaBlocks(eaData().days[eaKey()]).length; return (w ? 'Day ' + w.day + ' of 7 · ' : '') + (n ? n + (n === 1 ? ' block' : ' blocks') + ' today' : 'What drained you, what filled you up'); })() })]), h('span', { class: 'chc-tk', 'aria-hidden': 'true', text: '+' })]), eaRepsSection()]);
        calPart.appendChild(fold);
      }
      if (auditOn) calPart.appendChild(mcalLink(drawCal, true));
      calPart.appendChild(h('p', { class: 'chc-msg', 'aria-live': 'polite', hidden: true }));
      repsSlot.hidden = !isToday;
    }
    drawCal();
    window.BT_REPS_CHANGED = function () { if (document.body.contains(card)) drawCal(); };
    window.BT_EA_CHANGED = function () { if (document.body.contains(card)) drawCal(); };
    window.BT_DAY_PROOF = function () { calView = 'today'; chCalDay = today; calWinOpen = true; calDoseOpen = false; drawCal(); setTimeout(function () { var el = card.querySelector('.chc-open'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80); };
    return card;
  }
  function fillHomeTop(slot) {
    slot.innerHTML = ''; syncFounder();
    var wa = waButton(); if (wa) slot.appendChild(wa);
    try { var nc = nextCallCard(); if (nc) slot.appendChild(nc); } catch (e) {}
    try { var pc = pushCard(); if (pc) slot.appendChild(pc); } catch (e) {}
    try { eaSeedPlayground(false); } catch (e) {}
    try { var ed = eaData(), el = eaLoggedDays(ed).length; if (el >= 3 && (ed.patSeen || 0) < el) slot.appendChild(h('a', { class: 'ea-home-pat', href: '#Energy', onclick: function () { try { sessionStorage.setItem('bt-ea-tab', 'audit'); } catch (x) {} } }, [emblem('energy') || h('span', { text: '🔋' }), h('span', null, [h('b', { text: 'I’ve found patterns in your energy 👀' }), h('span', { text: 'Your Energy Audit has something to show you. Take a look →' })])])); } catch (e) {}
    // once the 1:1 setup is done it's tucked away (the tests and agreement live in the profile)
    if (APP.state.tier === 'private' && !oneSetupDone() && !coachAsClient()) oneStart(slot);
    var c = continueCard(), r = reminderList();
    var pages = 0; try { pages = bookEntries().length; } catch (e) {}
    var bk = h('a', { class: 'bt-bookln', href: '#Book' }, [icon('star', 'bt-bookln-ic'), h('span', null, [h('b', { text: 'Your Becoming Book' }), h('span', { text: 'Your notebook + ' + pages + ' page' + (pages === 1 ? '' : 's') + ' of your story' })]), h('span', { class: 'bt-bookln-go', text: 'Open →' })]);
    if (c) slot.appendChild(c);
    var tw = thisWeek(); if (tw) slot.appendChild(tw);
    try { chReconcile(); } catch (e) {}
    try { var dc = dayCard(); if (dc) slot.appendChild(dc); } catch (e) { if (window.console) console.warn(e); if (window.BT_VAGAL && window.BT_VAGAL.repsCard) { try { slot.appendChild(window.BT_VAGAL.repsCard()); } catch (x) {} } }
    try { slot.appendChild(notesBox({ home: true })); } catch (e) {}
    if (!document.querySelector || !slot.querySelector('.bt-day')) slot.appendChild(proofHome());
    // (the belief map lives in Breaking Out of Your Box and the Becoming Book, not on Home)
    // (the Becoming Book link card was removed from Home: it's in the top nav as My Book)
    if (r) slot.appendChild(r);
  }

  /* ---------------- wins = proof (shared with Breaking Out's proof portfolio) ---------------- */
  var PD = 'program-decoder-v1', MEMK = 'bt-memories';
  function pdData() { var d = rd(PD); return d && typeof d === 'object' ? d : {}; }
  function evidence() { return (pdData().evidence || []).slice(); }
  function evAt(e) { return parseDate(Number(e.id)) || parseDate(e.date) || null; }
  function addEvidence(text, extra) {
    var d = pdData(), now = Date.now();
    var e = Object.assign({ id: String(now), date: new Date(now).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }), text: text, photo: null, belief: null, win: true }, extra || {});
    d.evidence = [e].concat(d.evidence || []); wr(PD, d); return e;
  }
  function removeEvidence(id) { var d = pdData(); d.evidence = (d.evidence || []).filter(function (x) { return String(x.id) !== String(id); }); wr(PD, d); }
  function migrateWins() {
    var old = rd(K.wins); if (!old || !(old.items || []).length) return;
    var d = pdData(), have = {}; (d.evidence || []).forEach(function (x) { have[x.id] = 1; });
    old.items.forEach(function (w) { var id = String(w.at || Date.now()); if (have[id]) return; d.evidence = (d.evidence || []).concat([{ id: id, date: new Date(w.at || Date.now()).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }), text: w.text, photo: null, belief: null, win: true }]); });
    d.evidence.sort(function (a, b) { return Number(b.id) - Number(a.id); });
    wr(PD, d); wr(K.wins, { items: [], moved: true });
  }
  function backfillProof() {
    var d = pdData(), ch = false;
    (d.evidence || []).forEach(function (e) { if (e.win && !e.belief && !(e.beliefs && e.beliefs.length)) { var ab = autoBeliefs(e.text, e.spark || 'win', e.proves || []); e.beliefs = ab.beliefs; e.belief = ab.beliefs[0] || null; e.proves = ab.proves; ch = true; } });
    if (ch) wr(PD, d);
  }
  function proofOpen() { try { return isOpen(2); } catch (e) { return false; } }
  function openProof() { if (location.hash === '#Proof') APP.reload(); else goHref('#Proof'); }
  var T = window.BT_TIME || { key: function (t) { var d = new Date(t == null ? Date.now() : t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }, wallKey: function (d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }, now: Date.now, today: function () { var d = new Date(); d.setHours(0, 0, 0, 0); return d; } };
  function dayKey(t) { return T.key(t); }
  function wallKey(d) { return T.wallKey(d); }
  function winStreak() {
    var days = {}; evidence().forEach(function (e) { if (e.win) { var a = evAt(e); if (a) days[dayKey(a)] = 1; } });
    var keys = Object.keys(days).map(function (k) { var p = k.split('-'); return new Date(+p[0], p[1] - 1, +p[2]).getTime(); }).sort(function (a, b) { return a - b; });
    var best = 0, run = 0, prev = null;
    keys.forEach(function (t) { run = prev != null && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = t; });
    var cur = 0, d = T.today();
    if (!days[wallKey(d)]) d.setDate(d.getDate() - 1);
    while (days[wallKey(d)]) { cur++; d.setDate(d.getDate() - 1); }
    return { current: cur, best: best, today: !!days[dayKey(Date.now())] };
  }
  function sparkleBurst(el) {
    var b = h('span', { class: 'bt-burst', 'aria-hidden': 'true' });
    for (var i = 0; i < 12; i++) { var x = h('i'); x.style.setProperty('--a', (i * 30) + 'deg'); x.style.background = ['#F1F9A6', '#F4C2F7', '#F28C3B'][i % 3]; b.appendChild(x); }
    el.appendChild(b); setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 1000);
  }
  var MEMQ = [
    'Look how far you’ve come. Have you grown even more since then?',
    'Is this still true for you? Has it grown into something bigger?',
    'What would you say to the you who wrote this?',
    'What’s the next layer of proof sitting on top of this one?',
    'How does this feel now, looking back?'
  ];
  function memoryWin() {
    var m = rd(MEMK) || {}, seen = m.seen || {}, now = Date.now();
    if (m.last && now - m.last < 2 * DAY) return null;
    var pool = evidence().filter(function (e) { var a = evAt(e); return a && now - a > 3 * DAY && !e.builds && (!seen[e.id] || now - seen[e.id] > 21 * DAY); });
    if (!pool.length) return null;
    var dayN = Math.floor(now / DAY), pick = pool[dayN % pool.length];
    return { e: pick, q: MEMQ[(dayN + String(pick.id).length) % MEMQ.length] };
  }
  function memSeen(id) { var m = rd(MEMK) || {}; m.seen = m.seen || {}; m.seen[id] = Date.now(); m.last = Date.now(); wr(MEMK, m); }
  function agoText(t) { var d = Math.round((Date.now() - t) / DAY); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? d + ' days ago' : d < 60 ? Math.round(d / 7) + ' weeks ago' : Math.round(d / 30) + ' months ago'; }
  function streakPill(st, light) {
    if (!st.current) return null;
    return h('span', { class: 'bt-streak' + (light ? ' light' : '') }, [h('span', { class: 'bt-streak-f', 'aria-hidden': 'true', text: '✦' }), st.current + '-day win streak' + (st.best > st.current ? ' · best ' + st.best : '')]);
  }
  function winList(items, light) {
    return h('ul', { class: 'bt-wins-list' + (light ? ' light' : '') }, items.map(function (e) {
      var a = evAt(e);
      return h('li', { class: 'bt-wins-i' }, [h('span', { class: 'bt-wins-d', text: a ? new Date(a).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '' }), h('span', { class: 'bt-wins-g', 'aria-hidden': 'true', text: (SPARK[e.spark] || SPARK.win)[1] }), h('span', { class: 'bt-wins-x', text: e.text }), e.builds ? h('span', { class: 'bt-wins-s', text: '↑ built on an earlier win' }) : null]);
    }));
  }
  var SPARK = { win: ['Win', '✦'], ach: ['Achievement', '★'], joy: ['Sparked joy', '♥'], proof: ['Proof', '✓'], sparkle: ['Sparkle of life', '✧'] };
  /* Limiting beliefs (same list and keywords as Breaking Out of Your Box) and the new truth each piece of proof backs up */
  var BELIEF_PID = {"I'm not good enough":'notgood',"I'm too much":'toomuch',"I'm not enough":'notenough',"I'm broken":'broken','Something is wrong with me':'broken',"I'm lazy":'lazy',"I'm a failure":'messup',"I'm behind everyone else":'notenough','I always get it wrong':'messup',"I can't trust myself":'canttrust',"I don't belong":'dontbelong',"I don't fit in":'dontbelong',"I'm different in a bad way":'different',"I'm difficult":'toomuch',"I'm a burden":'needs',"I'm hard to love":'love','I ruin everything':'messup',"I'll never reach my potential":'potential',"I'm not capable":'capable',"I can't cope":'cope',
    "If people knew the real me, they wouldn't like me":'realme',"If I disappoint people, they'll leave me":'disappoint','Love has to be earned':'earned','I have to keep everyone happy':'keephappy',"I'm responsible for other people's feelings":'responsible','Conflict is dangerous':'conflict','My needs are too much':'needs','I need to be useful to be loved':'earned','I have to prove my worth':'prove','People always leave':'leave',"I can't rely on anyone":'onlytrust','I can only trust myself':'onlytrust','I have to do everything myself':'everything','Asking for help is weakness':'strong',"I'll be rejected if I speak up":'speakup',"If I set boundaries people won't like me":'disappoint',
    "If I rest, I'm lazy":'rest','My worth comes from what I achieve':'worth','I have to work hard to succeed':'workhard','I must be productive to be worthy':'worth','I have to earn rest':'rest','I have to prove myself':'prove',"If I'm not exceptional, I'm worthless":'worth',"If I'm not improving, I'm failing":'notenough','If I slow down, everything will fall apart':'slowdown','Success must be difficult':'workhard',"Easy means I'm cheating":'workhard','I can never do enough':'notenough','I should be further ahead':'notenough','Other people are doing better than me':'notgood',
    'I have to get it right the first time':'rightfirst','Mistakes are dangerous':'mistake',"If I make a mistake, I'll be rejected":'mistake',"Failure means I'm not good enough":'notgood','I need certainty before I act':'certainty','I must avoid looking stupid':'mistake','I should already know how to do this':'rightfirst',"I can't let people see me struggle":'strong',"If I try and fail, it'll prove something is wrong with me":'messup',"If I don't do it perfectly, there's no point doing it":'rightfirst',
    "If I'm seen, I'll be judged":'seen','Being successful will make people reject me':'seen',"It's safer to stay small":'seen','Standing out is dangerous':'different','Attention is unsafe':'seen','People are always judging me':'seen',"I shouldn't take up space":'toomuch','I need to shrink myself to be accepted':'toomuch',"My opinions don't matter":'opinions','Other people are more qualified than me':'notgood',
    "The world isn't safe":'unsafe',"People can't be trusted":'onlytrust','I need to stay in control':'slowdown','If I let go, everything will fall apart':'slowdown','I have to stay prepared':'relaxing','I need to expect the worst':'worst','Relaxing is dangerous':'relaxing',"I can't let my guard down":'relaxing','Being vulnerable is risky':'strong','If I stop worrying, something bad will happen':'relaxing'};
  BELIEF_PID["I'm not smart"] = 'smart'; BELIEF_PID["I'm stupid"] = 'smart'; BELIEF_PID["I'm dumb"] = 'smart'; BELIEF_PID["I'm not worthy"] = 'worth';
  var BELIEF_KEYS = {notgood:['good enough','compliment','proud','praise','nailed','did well','win','pb','personal best','best','first place','won'],notenough:['enough','compliment','proud','achieved','progress','win','pb','personal best','finished'],toomuch:['excited','passion','loud','laughed','enthusias','too much','myself'],lazy:['finished','completed','got through','started','ticked off','done','ran','run','gym','workout','walk','trained','pb'],rest:['rest','relax','nap','day off','slept','slow','break'],relaxing:['relax','calm','peace','still','switched off'],slowdown:['slow','delegat','let go','day off','break',"didn't check"],worth:['day off','just because','enjoyed','rest','without achieving'],workhard:['easy','easily','effortless','flowed'],needs:['asked for','needed','support','help'],strong:['help','asked','cried','vulnerable','support','struggl'],everything:['delegat','asked','help','someone else','handed'],onlytrust:['trusted','relied','someone else','delegat','help'],disappoint:['said no','boundar','no to','cancel','disappoint'],keephappy:['said no','boundar','upset','my needs','for me'],responsible:['their feelings',"didn't fix",'let them','boundar'],conflict:['conflict','argument','disagree','hard conversation','told them'],speakup:['spoke up','speak up','shared my','told','voice','opinion'],opinions:['opinion','idea','shared my','listened','agreed'],seen:['posted','post','visible','video','live','seen','presented','shared'],mistake:['mistake','wrong','messed up','error','forgot'],rightfirst:['first try','tried','attempt','practi','beginner','messy','learn'],certainty:['decided','decision','took the step','before i was ready','leap'],canttrust:['trusted myself','gut','instinct','backed myself','decided','figured'],messup:['fixed','solved','sorted','went well','worked','figured','pb','personal best','nailed'],broken:['understood','handled','coped','proud'],realme:['real me','authentic','opened up','vulnerable','myself'],different:['different','weird','special interest','unmasked','interest'],dontbelong:['belong','friend','connected','community','invited','group','team'],love:['loved','love','hug','cared','kind message','partner','mum','husband','friend'],prove:["didn't explain",'just because','no proof'],potential:['progress','grew','learned','achieved','step','pb','personal best','goal'],capable:['figured','handled','learned','managed','did it','capable','pb','personal best','ran','finished'],cope:['coped','handled','got through','managed','calm'],leave:['stayed','checked in','reached out','still here','friend'],unsafe:['new','tried','went out','left the house','travel','change','somewhere'],worst:['went well','good news','turned out','better than','fine']};
  BELIEF_KEYS.earned = ['just because', 'without doing', 'did nothing', 'for who i am', 'as i am', 'unconditional', 'even when i', 'still loved', 'still love', 'loved me anyway', 'love me anyway', 'no reason', 'wanted me there', 'just to hang', 'just to see me', 'messy and', 'at my worst', 'a mess', 'a wreck', 'not at my best', "didn't have to"];
  /* keywords that are too vague to sort anything on their own */
  ['toomuch', 'realme'].forEach(function (k) { BELIEF_KEYS[k] = BELIEF_KEYS[k].filter(function (w) { return w !== 'myself'; }); });
  BELIEF_KEYS.keephappy = BELIEF_KEYS.keephappy.filter(function (w) { return w !== 'for me'; });
  BELIEF_KEYS.messup = BELIEF_KEYS.messup.filter(function (w) { return w !== 'worked'; });
  BELIEF_KEYS.unsafe = BELIEF_KEYS.unsafe.filter(function (w) { return ['new', 'change'].indexOf(w) < 0; });
  BELIEF_KEYS.worst = BELIEF_KEYS.worst.filter(function (w) { return w !== 'fine'; });
  BELIEF_KEYS.relaxing = BELIEF_KEYS.relaxing.filter(function (w) { return w !== 'still'; });
  BELIEF_KEYS.notenough = BELIEF_KEYS.notenough.filter(function (w) { return w !== 'enough'; });
  BELIEF_KEYS.love = BELIEF_KEYS.love.filter(function (w) { return ['friend', 'mum', 'husband', 'partner'].indexOf(w) < 0; });
  BELIEF_KEYS.different = BELIEF_KEYS.different.filter(function (w) { return w !== 'interest'; });
  BELIEF_KEYS.seen = BELIEF_KEYS.seen.concat(['socials', 'instagram', 'stand out', 'stood out', 'in front of', 'on stage', 'spoke to a', 'public']);
  BELIEF_KEYS.speakup = BELIEF_KEYS.speakup.concat(['spoke in front', 'spoke at', 'speech', 'presented', 'spoke to']);
  /* whole words for short keywords ("ran" isn't "brand", "rest" isn't "interest") */
  function kwHit(low, w) {
    var i = low.indexOf(w); if (i < 0) return false;
    var esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var lc = w.slice(-1); return new RegExp('(^|[^a-z])' + esc + (w.length <= 5 ? '(s|es|d|ed|ing|' + lc + 'ed|' + lc + 'ing|' + lc + 'er)?([^a-z]|$)' : '')).test(low);
  }
  BELIEF_KEYS.smart = ['learned', 'figured out', 'figured it out', 'worked out', 'solved', 'understood', 'smart', 'clever', 'idea', 'studied', 'passed', 'exam', 'degree', 'fixed', 'taught', 'explained', 'research', 'qualification', 'certificate'];
  BELIEF_KEYS.worth = BELIEF_KEYS.worth.concat(['deserve', 'treated myself', 'boundar', 'said no', 'looked after myself', 'chose me', 'worthy']);
  BELIEF_KEYS.notgood = BELIEF_KEYS.notgood.concat(['feedback', 'great job', 'well done', 'thanked', 'recognised', 'promoted', 'chosen']);
  var TRUTHS = [
    ['I am smart', ['smart']],
    ['I am good enough', ['notgood']], ['I am enough', ['notenough']], ['I am loved', ['love', 'leave']], ['I’m loved for who I am, not what I do', ['earned']], ['I am capable', ['capable', 'cope', 'potential']],
    ['I can trust myself', ['canttrust', 'messup']], ['I belong', ['dontbelong', 'different']], ['I am safe to be seen', ['seen']], ['My needs matter', ['needs', 'keephappy', 'responsible']],
    ['I am worthy as I am', ['worth', 'prove', 'broken']], ['Rest is safe', ['rest', 'relaxing', 'slowdown']], ['I show up for myself', ['lazy']], ['Mistakes help me grow', ['mistake', 'rightfirst', 'certainty']],
    ['My voice matters', ['opinions', 'speakup', 'conflict']], ['I can take up space', ['toomuch', 'realme']], ['I can ask for help', ['strong', 'everything', 'onlytrust']],
    ['Success can be easy', ['workhard']], ['Good things happen for me', ['worst', 'unsafe']], ['I can say no', ['disappoint']]
  ];
  var TYPE_PIDS = { win: ['notgood', 'notenough', 'capable', 'lazy'], ach: ['notgood', 'notenough', 'capable', 'potential', 'messup', 'worth'], joy: ['worst', 'worth', 'rest'], proof: [] };
  function pidsOf(truths) { var out = {}; TRUTHS.forEach(function (t) { if (truths.indexOf(t[0]) >= 0) t[1].forEach(function (p) { out[p] = 1; }); }); return out; }
  function autoBeliefs(text, type, truths) {
    var low = ' ' + String(text || '').toLowerCase() + ' ', pids = {};
    (TYPE_PIDS[type] || []).forEach(function (p) { pids[p] = 1; });
    Object.keys(BELIEF_KEYS).forEach(function (p) { if (BELIEF_KEYS[p].some(function (k) { return kwHit(low, k); })) pids[p] = 1; });
    Object.assign(pids, pidsOf(truths || []));
    var beliefs = Object.keys(BELIEF_PID).filter(function (b) { return pids[BELIEF_PID[b]]; });
    var proves = TRUTHS.filter(function (t) { return t[1].some(function (p) { return pids[p]; }); }).map(function (t) { return t[0]; });
    (truths || []).forEach(function (t) { if (proves.indexOf(t) < 0) proves.push(t); });
    return { beliefs: beliefs, proves: proves };
  }
  var LEVELS = [[0, 'New spark', 'Add a win today to light your first spark.'], [3, 'Sparkler', 'Three days of finding the good. Your RAS is catching on.'], [7, 'Streaker', 'A whole week. This is what rewiring looks like.'], [17, 'Mega streaker', 'Seventeen days straight. You’re a proof-collecting machine.'], [30, 'Supernova', 'A month of daily proof. Absolute legend.'], [60, 'Glow icon', 'Sixty days. Finding the good is just who you are now.'], [100, 'Living proof', 'One hundred days. You ARE the proof.']];
  function levelOf(n) { var cur = LEVELS[0], next = null; LEVELS.forEach(function (l, i) { if (n >= l[0]) { cur = l; next = LEVELS[i + 1] || null; } }); return { cur: cur, next: next }; }
  var JAR = '<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="1" y="1" width="118" height="118" rx="29" fill="#FFFFFF" stroke="#4E0C08" stroke-width="2"/>' +
    '<path d="M38 40 Q36 50 32 58 Q26 72 28 92 Q30 104 44 106 L76 106 Q90 104 92 92 Q94 72 88 58 Q84 50 82 40 Z" fill="#FBE6FC" stroke="#4E0C08" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<rect x="34" y="28" width="52" height="13" rx="5" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2.6"/>' +
    '<path d="M40 70 Q60 64 80 70" fill="none" stroke="#4E0C08" stroke-width="1.6" opacity=".35"/>' +
    '<g class="jar-s"><path transform="translate(42 76) scale(.75)" d="M12 1C12.7 7.3 16.7 11.3 23 12C16.7 12.7 12.7 16.7 12 23C11.3 16.7 7.3 12.7 1 12C7.3 11.3 11.3 7.3 12 1Z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2.4" stroke-linejoin="round"/></g>' +
    '<g class="jar-s s2"><path transform="translate(62 84) scale(.6)" d="M12 1C12.7 7.3 16.7 11.3 23 12C16.7 12.7 12.7 16.7 12 23C11.3 16.7 7.3 12.7 1 12C7.3 11.3 11.3 7.3 12 1Z" fill="#F28C3B" stroke="#4E0C08" stroke-width="2.8" stroke-linejoin="round"/></g>' +
    '<g class="jar-s s3"><path transform="translate(60 56) scale(.55)" d="M12 1C12.7 7.3 16.7 11.3 23 12C16.7 12.7 12.7 16.7 12 23C11.3 16.7 7.3 12.7 1 12C7.3 11.3 11.3 7.3 12 1Z" fill="#F4C2F7" stroke="#4E0C08" stroke-width="3" stroke-linejoin="round"/></g>' +
    '<circle cx="50" cy="94" r="3" fill="#D3302B" stroke="#4E0C08" stroke-width="1"/><circle cx="76" cy="74" r="2.6" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1"/>' +
    '<g class="jar-s s2"><path transform="translate(84 10) scale(.8)" d="M12 1C12.7 7.3 16.7 11.3 23 12C16.7 12.7 12.7 16.7 12 23C11.3 16.7 7.3 12.7 1 12C7.3 11.3 11.3 7.3 12 1Z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2.4" stroke-linejoin="round"/></g></svg>';
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1C12.7 7.3 16.7 11.3 23 12C16.7 12.7 12.7 16.7 12 23C11.3 16.7 7.3 12.7 1 12C7.3 11.3 11.3 7.3 12 1Z" fill="currentColor" stroke="#4E0C08" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  var COUNT_CHEERS = { 1: ['Your first piece of proof!', 'That’s your RAS getting its first lesson in finding the good. Come back tomorrow and give it another.'], 5: ['5 pieces of proof!', 'Your brain is starting to notice. Keep feeding it.'], 10: ['10 pieces of proof!', 'Ten times you caught yourself doing life well. That’s a pattern now, not a fluke.'], 25: ['25 pieces of proof!', 'Your portfolio is getting heavy, and the old story is getting lighter.'], 50: ['50 pieces of proof!', 'Fifty. Read back through them on a hard day. This is who you are.'], 100: ['100 pieces of proof!', 'One hundred. You’ve rewired what your brain looks for. I’m so proud of you.'] };
  var STREAK_CHEERS = {}; LEVELS.slice(1).forEach(function (l) { STREAK_CHEERS[l[0]] = ['You’re a ' + l[1] + '!', l[2]]; });
  function cheerProof(after) {
    var m = rd(MEMK) || {}, done = m.cel || {}, n = evidence().filter(function (e) { return e.win; }).length, st = winStreak(), c = null, k = '';
    if (STREAK_CHEERS[st.current] && !done['s' + st.current + '_' + dayKey(Date.now())]) { c = STREAK_CHEERS[st.current]; k = 's' + st.current + '_' + dayKey(Date.now()); }
    else if (COUNT_CHEERS[n] && !done['c' + n]) { c = COUNT_CHEERS[n]; k = 'c' + n; }
    if (!c) return false;
    done[k] = Date.now(); m.cel = done; wr(MEMK, m);
    setTimeout(function () { party(c[0], c[1], 'Hell yes', after); }, 700);
    return true;
  }
  var proofType = 'win', proofSel = {}, proofDraft = '', beliefPick = {};
  function proofSuggest(text, custom) {
    var low = String(text || '').toLowerCase(), out = autoBeliefs(text, 'proof', []).proves.slice(0, 6);
    (custom || []).forEach(function (c) { var w = c.toLowerCase().replace(/^i am |^i'm |^i /, '').split(' ').filter(function (x) { return x.length > 3; }); if (w.some(function (x) { return low.indexOf(x.slice(0, 5)) >= 0; }) && out.indexOf(c) < 0) out.push(c); });
    if (!out.length) out = ['I am good enough', 'I am capable', 'I am worthy as I am'];
    return out;
  }
  function streakCal(st) {
    var days = {}; evidence().forEach(function (e) { if (e.win) { var a = evAt(e); if (a) days[dayKey(a)] = (days[dayKey(a)] || 0) + 1; } });
    var t0 = T.today(); var start = new Date(t0); start.setDate(start.getDate() - 13);
    var grid = h('div', { class: 'bt-sc', role: 'list', 'aria-label': 'Your last 14 days' });
    for (var i = 0; i < 14; i++) {
      var d = new Date(start); d.setDate(start.getDate() + i); var k = wallKey(d), n = days[k] || 0, today = i === 13;
      grid.appendChild(h('span', { class: 'bt-sc-d' + (n ? ' on' : '') + (today ? ' today' : ''), role: 'listitem', 'aria-label': d.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'short' }) + (n ? ': ' + n + ' piece' + (n === 1 ? '' : 's') + ' of proof' : today ? ': not yet' : ': none') }, [
        h('span', { class: 'bt-sc-w', 'aria-hidden': 'true', text: d.toLocaleDateString('en-AU', { weekday: 'narrow' }) }),
        h('span', { class: 'bt-sc-c', 'aria-hidden': 'true', text: n ? (n > 1 ? '✦' + n : '✦') : today ? '+' : String(d.getDate()) })]));
    }
    var nTd = days[wallKey(t0)] || 0;
    var lv = levelOf(st.current), nx = lv.next;
    var pct = nx ? Math.round((st.current - lv.cur[0]) / (nx[0] - lv.cur[0]) * 100) : 100;
    return h('div', { class: 'bt-sc-wrap' }, [
      h('div', { class: 'bt-sc-top' }, [
        h('span', { class: 'bt-lv' }, [h('span', { 'aria-hidden': 'true', text: '✦' }), lv.cur[1]]),
        h('span', { class: 'bt-sc-n' }, [h('b', { text: String(st.current) }), ' day streak' + (st.best > st.current ? ' · best ' + st.best : '')])]),
      grid,
      h('p', { class: 'bt-sc-today' + (nTd ? ' on' : '') }, nTd ? [h('b', { text: '✦ ' + nTd + (nTd === 1 ? ' win' : ' wins') }), ' today'] : ['No wins yet today']),
      nx ? h('div', { class: 'bt-lv-next' }, [h('div', { class: 'bt-lv-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct), 'aria-label': 'Progress to ' + nx[1] }, [h('span', { style: 'width:' + pct + '%' })]),
        h('span', { text: (nx[0] - st.current) + ' more day' + (nx[0] - st.current === 1 ? '' : 's') + ' in a row and you’re a ' + nx[1] + (st.today ? '' : '. Keep it alive today!') })]) : null
    ]);
  }
  /* ---------------- proof portfolio art: the scales tipping toward the good folders ---------------- */
  function proofScaleSvg(opt) {
    // Proof portfolio art: a folder already full of stars, and the magnifying glass out looking for more to add
    opt = opt || {};
    var anim = !!opt.anim, icon = !!opt.icon, INK = '#1F1412';
    function star(cx, cy, r, fill, cls) { var p = ''; for (var k = 0; k < 10; k++) { var a = Math.PI / 5 * k - Math.PI / 2, rr = k % 2 ? r * 0.45 : r; p += (k ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); } return '<path' + (cls ? ' class="' + cls + '"' : '') + ' d="' + p + 'Z" fill="' + (fill || '#F1F9A6') + '" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>'; }
    function spark(x, y, r, cls) { return '<path class="' + (cls || '') + '" d="M' + x + ' ' + (y - r) + 'c' + (r * .12) + ' ' + (r * .62) + ' ' + (r * .38) + ' ' + (r * .88) + ' ' + r + ' ' + r + 'c-' + (r * .62) + ' ' + (r * .12) + '-' + (r * .88) + ' ' + (r * .38) + '-' + r + ' ' + r + 'c-' + (r * .12) + '-' + (r * .62) + '-' + (r * .38) + '-' + (r * .88) + '-' + r + '-' + r + 'c' + (r * .62) + '-' + (r * .12) + ' ' + (r * .88) + '-' + (r * .38) + ' ' + r + '-' + r + 'z" fill="#F1F9A6" stroke="' + INK + '" stroke-width="1.2"/>'; }
    var bg = icon ? '<rect width="200" height="170" rx="34" fill="#FBE6FC"/>' : '<rect width="200" height="170" rx="22" fill="#FBE6FC"/>';
    // folder back, stars spilling out the top, papers, front pocket with a tick
    var folder =
      '<path d="M22 66v-8a4 4 0 0 1 4-4h26l8 8h52a4 4 0 0 1 4 4v80H22z" fill="#E9A6EE" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<rect x="34" y="60" width="66" height="44" rx="3" fill="#FFFDF5" stroke="' + INK + '" stroke-width="1.8" transform="rotate(-6 67 82)"/>' +
      '<path d="M44 72h34M44 80h26" stroke="#E6C3BC" stroke-width="3" stroke-linecap="round" transform="rotate(-6 67 82)"/>' +
      star(40, 66, 11, '#F1F9A6') + star(62, 56, 13, '#E4F27A') + star(88, 62, 10, '#F1F9A6') + star(104, 72, 8, '#F28C3B') + star(74, 74, 9, '#F1F9A6') +
      '<path d="M18 84h102l-6 66H24z" fill="#F4C2F7" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M26 92h86" stroke="#FFF4EE" stroke-width="2" stroke-linecap="round" opacity=".7"/>' +
      '<circle cx="69" cy="118" r="13" fill="#4E0C08" stroke="' + INK + '" stroke-width="1.8"/><path d="M62 118l5 5 9-10" fill="none" stroke="#F1F9A6" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>';
    // the found star that flies from the lens into the folder (hero only)
    var found = anim ? '<g class="pa-found">' + star(150, 66, 9, '#F1F9A6') + '</g>' : '';
    var glass = '<g class="pa-glass"><path d="M164 92l20 20" stroke="' + INK + '" stroke-width="13" stroke-linecap="round"/><path d="M164 92l20 20" stroke="#4E0C08" stroke-width="9" stroke-linecap="round"/>' +
      '<circle cx="150" cy="66" r="28" fill="#FFFFFF" fill-opacity=".72" stroke="' + INK + '" stroke-width="4"/><circle cx="150" cy="66" r="23.5" fill="none" stroke="#F4C2F7" stroke-width="2.4"/>' +
      '<path d="M136 56a18 18 0 0 1 10-8" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>' + (anim ? '' : spark(150, 66, 10)) + '</g>';
    var around = spark(126, 22, 6, 'ps-tw') + spark(186, 40, 5, 'ps-tw t2') + spark(176, 140, 6, 'ps-tw t3') + (icon ? '' : spark(132, 150, 4.5, 'ps-tw t2') + spark(14, 30, 5, 'ps-tw t3'));
    return '<svg class="ps-svg pa' + (anim ? ' ps-anim' : '') + '" viewBox="0 0 200 170" aria-hidden="true">' + bg + '<g filter="url(#bt-hand)">' + around + folder + glass + found + '</g></svg>';
  }
  /* ---------------- share a piece of proof: a branded JPEG for Instagram, saving, or WhatsApp (1:1) ---------------- */
  var IG = '@colour_me_neurospicy';
  function wrapLines(ctx, text, maxW) { var words = String(text).split(/\s+/), lines = [], cur = ''; words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines; }
  function proofImage(text, spark, photo) {
    var W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
    var ready = (document.fonts && document.fonts.load) ? Promise.all(['700 80px "Playfair Display"', 'italic 600 60px "Playfair Display"', '600 40px Poppins', '40px "Patrick Hand SC"'].map(function (f) { return document.fonts.load(f).catch(function () {}); })) : Promise.resolve();
    var imgP = photo ? new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = photo; }) : Promise.resolve(null);
    return Promise.all([ready, imgP]).then(function (rr) { var pic = rr[1];
      var g = x.createRadialGradient(W / 2, 380, 60, W / 2, 600, 1000); g.addColorStop(0, '#7A1712'); g.addColorStop(1, '#2A0F0C'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      // sparkles
      function spk(cx, cy, r, col) { x.fillStyle = col; x.beginPath(); x.moveTo(cx, cy - r); x.bezierCurveTo(cx + r * .12, cy - r * .38, cx + r * .38, cy - r * .12, cx + r, cy); x.bezierCurveTo(cx + r * .38, cy + r * .12, cx + r * .12, cy + r * .38, cx, cy + r); x.bezierCurveTo(cx - r * .12, cy + r * .38, cx - r * .38, cy + r * .12, cx - r, cy); x.bezierCurveTo(cx - r * .38, cy - r * .12, cx - r * .12, cy - r * .38, cx, cy - r); x.fill(); }
      [[120, 150, 34, '#F1F9A6'], [960, 210, 26, '#F4C2F7'], [910, 1080, 40, '#F1F9A6'], [150, 1010, 22, '#F4C2F7'], [540, 120, 18, '#FFFDF5'], [990, 640, 16, '#F1F9A6'], [80, 620, 14, '#FFFDF5']].forEach(function (s) { spk(s[0], s[1], s[2], s[3]); });
      var label = { win: 'A WIN', ach: 'AN ACHIEVEMENT', joy: 'THIS SPARKED JOY', proof: 'NEW PROOF' }[spark] || 'NEW PROOF';
      x.textAlign = 'center'; x.fillStyle = '#F4C2F7'; x.font = '44px "Patrick Hand SC", "Comic Sans MS", cursive'; x.fillText('Proof I’m becoming her', W / 2, 300);
      // card
      var cx = 110, cw = W - 220, cy = 360, ch = 640; x.fillStyle = '#1F1412'; roundRect(x, cx + 14, cy + 14, cw, ch, 48); x.fill(); x.fillStyle = '#F1F9A6'; roundRect(x, cx, cy, cw, ch, 48); x.fill(); x.lineWidth = 5; x.strokeStyle = '#1F1412'; x.stroke();
      x.fillStyle = '#4E0C08'; roundRect(x, W / 2 - 190, cy - 34, 380, 68, 34); x.fill(); x.fillStyle = '#F1F9A6'; x.font = '600 32px Poppins, sans-serif'; x.fillText(label, W / 2, cy + 12);
      var tTop = cy, tH = ch;
      if (pic) { var px = cx + 40, py = cy + 64, pw = cw - 80, phh = 300, sc = Math.max(pw / pic.width, phh / pic.height), sw = pw / sc, shh = phh / sc; x.save(); roundRect(x, px, py, pw, phh, 28); x.clip(); x.drawImage(pic, (pic.width - sw) / 2, (pic.height - shh) / 2, sw, shh, px, py, pw, phh); x.restore(); x.lineWidth = 4; x.strokeStyle = '#1F1412'; roundRect(x, px, py, pw, phh, 28); x.stroke(); tTop = py + phh; tH = cy + ch - tTop; }
      var size = pic ? 56 : 76, lines; x.fillStyle = '#1F1412';
      do { x.font = 'italic 600 ' + size + 'px "Playfair Display", Georgia, serif'; lines = wrapLines(x, '“' + text + '”', cw - 120); size -= 4; } while (lines.length * size * 1.3 > tH - (pic ? 60 : 140) && size > 28);
      var lh = (size + 4) * 1.28, ty = tTop + tH / 2 - (lines.length - 1) * lh / 2 + size / 3;
      lines.forEach(function (l, i) { x.fillText(l, W / 2, ty + i * lh); });
      x.fillStyle = '#FFF4EE'; x.font = '700 50px "Playfair Display", Georgia, serif'; x.fillText(IG, W / 2, 1140);
      x.fillStyle = '#F6D6CF'; x.font = '30px Poppins, sans-serif'; x.fillText('The Neurodivergent Breakthrough Program', W / 2, 1195);
      return new Promise(function (res) { c.toBlob(function (b) { res({ blob: b, url: c.toDataURL('image/jpeg', 0.92) }); }, 'image/jpeg', 0.92); });
    });
  }
  function roundRect(x, X, Y, w, hh, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + hh, r); x.arcTo(X + w, Y + hh, X, Y + hh, r); x.arcTo(X, Y + hh, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  function shareProof(text, spark, note, photo) {
    var old = document.getElementById('bt-share'); if (old) old.remove();
    var img = h('img', { class: 'bt-share-img', alt: 'Your proof as an image' }), file = null;
    var msg = h('p', { class: 'bt-msg', role: 'status' });
    function save() { if (!file) return; var a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = 'my-proof.jpg'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); msg.textContent = 'Saved. Share it to your story or a post, and tag ' + IG + '!'; }
    function shareFile(extra) { if (!file) return; var data = { files: [file], text: (extra || '') }; if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share(data).then(function () { msg.textContent = 'Shared! Sav will love this.'; }, function () {}); save(); return null; }
    var isOne = APP.state.tier === 'private';
    var waNum = String((APP.viewProps('OneOnOne.dc.html') || {}).whatsappNumber || '+61 438 400 622').replace(/[^0-9]/g, '');
    var btns = h('div', { class: 'bt-share-btns' }, [
      h('button', { class: 'bt-btn lime', type: 'button', onclick: function () { shareFile('Proof I’m becoming her ✨ ' + IG); } }, [h('span', { 'aria-hidden': 'true', text: '📸 ' }), 'Share to Instagram']),
      h('button', { class: 'bt-btn', type: 'button', onclick: save }, [h('span', { 'aria-hidden': 'true', text: '⬇ ' }), 'Save the image']),
      isOne ? h('button', { class: 'bt-btn wa', type: 'button', onclick: function () { if (file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], text: 'Look what I did!' }).catch(function () {}); } else { save(); setTimeout(function () { window.open('https://wa.me/' + waNum + '?text=' + encodeURIComponent('Look what I did! (image saved to my phone) “' + text + '”'), '_blank'); }, 400); } } }, [h('span', { 'aria-hidden': 'true', text: '💬 ' }), 'Send on WhatsApp']) : null
    ]);
    var ov = h('div', { id: 'bt-share', class: 'bt-share', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'bt-share-h' }, [h('div', { class: 'bt-share-in' }, [
      h('button', { class: 'bt-share-x', type: 'button', 'aria-label': 'Close', text: '✕', onclick: function () { ov.remove(); } }),
      h('p', { class: 'bt-wel-k', text: note || 'Added to your proof portfolio' }),
      h('h2', { id: 'bt-share-h', class: 'bt-share-h', text: 'Share your proof?' }),
      img, btns, msg,
      h('p', { class: 'bt-share-tag' }, ['Sharing online? Tag ', h('b', { text: IG }), ' so Sav can celebrate you 💛'])
    ])]);
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
    proofImage(text, spark, photo).then(function (r) { img.src = r.url; try { file = new File([r.blob], 'my-proof.jpg', { type: 'image/jpeg' }); } catch (e) { file = r.blob; } });
  }
  var proofPhoto = '';
  function proofLocked() { return !(prog().done[PROOF_LESSON] || peek()); }
  var PROOF_IDEAS = [['✦', 'A win', '(I finally sent that email)'], ['★', 'An achievement', '(I finished the course)'], ['♥', 'Something that made you smile', '(the sunset on my walk)'], ['✓', 'Proof you were wrong about yourself', '(a friend asked for my advice)']];
  function sparkOf(v) { var t = String(v || '').toLowerCase(); if (/achiev|finish|complet|graduat|promot|award|\bwon\b|passed|qualif|bought|saved up|paid off|launched|certif/.test(t)) return 'ach'; if (/smil|joy|laugh|beautiful|grateful|happy|loved it|sunset|sunrise|cuddl|delicious|fun\b/.test(t)) return 'joy'; return 'win'; }
  // keep "Had a win" in Today's reps showing today's count after adding proof on the same page
  function refreshWinChip() {
    var n = evidence().filter(function (e) { var a = evAt(e); return e.win && a && dayKey(a) === dayKey(Date.now()); }).length; if (!n) return;
    document.querySelectorAll('.rp-qi[data-rp="win"]').forEach(function (b) { b.classList.add('on'); var t = b.querySelector('b'); if (t) t.textContent = n === 1 ? '1 win today' : n + ' wins today'; var k = b.querySelector('.rp-tick'); if (k) { k.textContent = '+'; k.classList.add('num'); } });
    document.querySelectorAll('.rp-row[data-rp="win"] .rp-q b').forEach(function (t) { t.textContent = 'Wins today: ' + n + '. Got another?'; });
  }
  function proofHome(full, force, pp) {
    if (!force && proofLocked()) {
      var f = findLesson(PROOF_LESSON), lk = h('section', { class: 'bt-proof simple locked', 'aria-label': 'Proof portfolio, locked' });
      var ic = h('span', { class: 'bt-proof-jar bt-ps-ic' }); ic.innerHTML = proofScaleSvg({ icon: true });
      lk.appendChild(h('div', { class: 'bt-proof-in' }, [h('div', { class: 'bt-proof-top' }, [ic, h('div', { class: 'bt-proof-tt' }, [h('span', { class: 'bt-wins-k', text: '🔒 Opens soon' }), h('h2', { class: 'bt-wins-h', text: 'Your proof portfolio' })])]),
        h('p', { class: 'bt-wins-t', text: 'This opens after ' + (f ? (f.w.week ? wkL(f.w.week) + ': ' : '') + f.l.title.replace(/^Lesson \d+:\s*/, '“') + '”' : 'the Proof Portfolio lesson') + '. It’ll make so much more sense once you’ve watched it.' })]));
      return lk;
    }
    if (!force && !pp && !rd('bt-hunt-done') && !evidence().length) {
      var lk2 = h('section', { class: 'bt-proof simple locked', 'aria-label': 'Daily proof, not open yet' });
      var ic2 = h('span', { class: 'bt-proof-jar bt-ps-ic' }); ic2.innerHTML = proofScaleSvg({ icon: true });
      lk2.appendChild(h('div', { class: 'bt-proof-in' }, [h('div', { class: 'bt-proof-top' }, [ic2, h('div', { class: 'bt-proof-tt' }, [h('span', { class: 'bt-wins-k', text: '🔒 Your daily proof' }), h('h2', { class: 'bt-wins-h', text: 'Opens after Step 1' })])]),
        h('p', { class: 'bt-wins-t', text: 'Dig up the proof from your whole life first, in your proof portfolio. Then this opens here, ready for you to add proof every day.' }),
        h('a', { class: 'bt-btn lime', href: '#Proof', onclick: function () { proofTabNext = proofTabState = 'life'; }, text: 'Go to Step 1: Dig it up →' })]));
      return lk2;
    }
    var box = h('section', { class: 'bt-proof simple' + (pp ? ' pp' : ''), id: pp ? null : 'bt-home-proof', 'aria-labelledby': 'bt-proof-h' });
    var glints = h('span', { class: 'bt-glints', 'aria-hidden': 'true' });
    [0, 1, 2].forEach(function (i) { var x = h('span', { class: 'bt-glint g' + i }); x.innerHTML = STAR; glints.appendChild(x); });
    var inner = h('div', { class: 'bt-proof-in' });
    box.appendChild(inner); box.appendChild(glints);
    function draw() {
      inner.innerHTML = '';
      var ev = evidence(), wins = ev.filter(function (e) { return e.win; }), st = winStreak(), pd = pdData(), custom = pd.customProves || [];
      var jar = h('span', { class: 'bt-proof-jar bt-ps-ic' }); jar.innerHTML = proofScaleSvg({ icon: true });
      inner.appendChild(h('div', { class: 'bt-proof-top' }, [jar, h('div', { class: 'bt-proof-tt' }, [
        h('span', { class: 'bt-wins-k', text: 'Train your brain to find the good' }),
        h('h2', { id: 'bt-proof-h', class: 'bt-wins-h', text: 'Add proof to your proof portfolio' })])]));
      inner.appendChild(h('p', { class: 'bt-wins-t', text: 'Add as many as you like, every day. Tiny counts.' }));
      var nToday = wins.filter(function (e) { var a = evAt(e); return a && dayKey(a) === dayKey(Date.now()); }).length;
      inner.appendChild(h('span', { class: 'bt-proof-today' + (nToday ? ' on' : '') }, nToday ? [h('b', { text: '✦ ' + nToday }), nToday === 1 ? ' win today. Got another?' : ' wins today. Keep them coming!'] : ['No wins yet today. What went well?']));
      if (pp) { if (st.current) inner.appendChild(h('span', { class: 'bt-proof-streak' }, [h('span', { 'aria-hidden': 'true', text: '🔥 ' }), st.current + ' day streak' + (st.today ? '' : ' · add one today to keep it going')])); }
      else if (full) inner.appendChild(streakCal(st));
      else if (st.current) inner.appendChild(h('span', { class: 'bt-proof-streak' }, [h('span', { 'aria-hidden': 'true', text: '🔥 ' }), st.current + ' day streak' + (st.today ? '' : ' · add one today to keep it going')]));
      // no picking a type: these are just ideas. We sort it for them (win, achievement or joy) from what they wrote.
      inner.appendChild(h('div', { class: 'bt-proof-ideas' }, [h('span', { class: 'bt-proof-ik', text: 'Anything counts, like:' })].concat(PROOF_IDEAS.map(function (x) { return h('span', { class: 'bt-proof-idea' }, [h('span', { 'aria-hidden': 'true', text: x[0] + ' ' }), h('b', { text: x[1] }), ' ' + x[2]]); }))));
      var inp = h('input', { class: 'bt-in', id: 'bt-win-in', placeholder: 'Today I…', 'aria-label': 'Add a piece of proof' });
      var add = function () {
        var v = tx(inp.value); if (!v) return; var tickB = Object.keys(beliefPick).filter(function (b) { return beliefPick[b]; }); beliefPick = {};
        var kind = sparkOf(v), truths = proofSuggest(v, pdData().customProves || []).slice(0, 3);
        var ab = autoBeliefs(v, kind, truths);
        setTimeout(refreshWinChip, 50); var newE = addEvidence(v, Object.assign({ spark: kind, beliefs: ab.beliefs, belief: ab.beliefs[0] || null, proves: ab.proves, photo: proofPhoto || null }, tickB.length ? { mine: tickB, picked: true } : {})); var vPhoto = proofPhoto; proofPhoto = '';
        var flipped = matchesMine(newE); if (!tickB.length) aiMatch(newE, function () { if (location.hash === '#Proof') APP.reload(); });
        try { var pf = lessonForRes('proof'); if (pf && lessonOpen(pf.l.id) && !prog().done[pf.l.id]) markDone(pf.l.id, true); } catch (e) {}
        proofSel = {}; proofDraft = ''; sparkleBurst(box);
        var vText = v, vType = kind, shareNow = function () { shareProof(vText, vType, (ab.beliefs.length ?  'Proof against ' + ab.beliefs.length + ' old belief' + (ab.beliefs.length === 1 ? '' : 's') + '. Look at you!' : ''), vPhoto); }; if (flipped.length) { flipMoment(flipped, function () { if (location.hash === '#Proof') APP.reload(); setTimeout(shareNow, 300); }); } else if (!cheerProof(shareNow)) setTimeout(shareNow, 500); else if (0) APP.toast(ab.beliefs.length ? 'Proof against ' + ab.beliefs.length + ' old belief' + (ab.beliefs.length === 1 ? '' : 's') + '. Look at you!' : 'Added to your proof portfolio. Look at you!');
        setTimeout(function () { draw(); pdChanged(); }, 650);
      };
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
      inp.value = proofDraft;
      var phIn = h('input', { type: 'file', accept: 'image/*', class: 'bt-file', id: 'bt-proof-ph', onchange: function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; resizeImage(f, 900).then(function (u) { proofPhoto = u; draw(); }, function () { APP.toast('Couldn’t read that photo. Try another one.'); }); } });
      var phSlot = proofPhoto ? h('div', { class: 'bt-proof-ph has' }, [h('img', { src: proofPhoto, alt: 'Your photo for this proof' }), h('button', { class: 'bt-proof-phx', type: 'button', 'aria-label': 'Remove photo', text: '✕', onclick: function () { proofPhoto = ''; draw(); } })])
        : h('label', { class: 'bt-proof-ph', for: 'bt-proof-ph' }, [h('span', { 'aria-hidden': 'true', text: '＋' }), h('span', { text: 'Add a photo' }), phIn]);
      inner.appendChild(h('div', { class: 'bt-proof-entry' }, [h('div', { class: 'bt-proof-entry-l' }, [inp, h('button', { class: 'bt-btn lime', type: 'button', text: 'Add proof', onclick: add })]), phSlot]));
      // before it goes in: which old beliefs does it prove wrong? My guesses are there to tick. Tick none and I'll sort it.
      var myB = l2Open() ? myBeliefs() : [];
      if (myB.length) {
        var bp = h('div', { class: 'bt-bpick', role: 'group', 'aria-label': 'Which old beliefs does this prove wrong?' }), bpAll = false, bT = null;
        var drawBP = function () {
          bp.innerHTML = ''; var v = tx(inp.value); if (!v) return;
          var sug = ppSuggest(v, myB), ticked = Object.keys(beliefPick).filter(function (b) { return beliefPick[b]; });
          var show = bpAll ? myB : ticked.concat(sug.filter(function (b) { return ticked.indexOf(b) < 0; }));
          bp.appendChild(h('p', { class: 'bt-bpick-h' }, [h('b', { text: 'Which old beliefs does this prove wrong?' }), h('span', { text: sug.length ? ' Here’s what I think it fits. Tick the ones that feel right.' : ' Tick any that fit.' })]));
          bp.appendChild(h('div', { class: 'bt-bpick-l' }, show.map(function (b) { var on = !!beliefPick[b]; return h('button', { class: 'pp4-fc' + (on ? ' on' : '') + (sug.indexOf(b) >= 0 && !on ? ' sug' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', style: '--c:' + boxF5(f5For(b) || 'worthy').c, onclick: function () { beliefPick[b] = !on; drawBP(); } }, [h('span', { 'aria-hidden': 'true', text: on ? '✓ ' : '+ ' }), '“' + b + '”']); })));
          bp.appendChild(h('div', { class: 'bt-bpick-f' }, [h('button', { class: 'bt-wins-link', type: 'button', text: bpAll ? 'Show fewer' : 'Show all my beliefs', onclick: function () { bpAll = !bpAll; drawBP(); } }), h('span', { class: 'bt-bpick-n', text: ticked.length ? 'It’ll count for the ' + ticked.length + ' you ticked.' : 'Tick none and I’ll sort it for you.' })]));
        };
        inp.addEventListener('input', function () { clearTimeout(bT); bT = setTimeout(drawBP, 300); }); drawBP();
        inner.appendChild(bp);
      }
      if (proofType === 'proof') {
        // suggestions come from what she wrote, not a giant list
        var tbox = h('div', { class: 'bt-truths' }), tT = null;
        var own = h('input', { class: 'bt-in sm', id: 'bt-own', placeholder: 'Something else: I am…', 'aria-label': 'Add your own' });
        var addOwn = function () { var v = tx(own.value); if (!v) return; var d = pdData(); d.customProves = (d.customProves || []).filter(function (x) { return x !== v; }).concat([v]); wr(PD, d); proofSel[v] = true; own.value = ''; drawTruths(); };
        own.addEventListener('keydown', function (e) { if (e.key === 'Enter') addOwn(); });
        var drawTruths = function () {
          tbox.innerHTML = '';
          var v = tx(inp.value);
          if (!v) { tbox.appendChild(h('span', { class: 'bt-truths-k', text: 'Type what happened and I’ll show you what it proves.' })); return; }
          var sug = proofSuggest(v, pdData().customProves || []);
          Object.keys(proofSel).forEach(function (k) { if (proofSel[k] && sug.indexOf(k) < 0) sug.push(k); });
          tbox.appendChild(h('span', { class: 'bt-truths-k', text: 'This is proof that… (tap what fits)' }));
          tbox.appendChild(h('div', { class: 'bt-truths-l' }, sug.map(function (t) { return h('button', { class: 'bt-truth' + (proofSel[t] ? ' on' : ''), type: 'button', 'aria-pressed': proofSel[t] ? 'true' : 'false', text: t, onclick: function () { proofSel[t] = !proofSel[t]; drawTruths(); } }); })));
          tbox.appendChild(h('div', { class: 'bt-wins-row' }, [own, h('button', { class: 'bt-btn ghost', type: 'button', text: '+ Add', onclick: addOwn })]));
        };
        inp.addEventListener('input', function () { proofDraft = inp.value; clearTimeout(tT); tT = setTimeout(drawTruths, 350); });
        drawTruths();
        inner.appendChild(tbox);
      } else inp.addEventListener('input', function () { proofDraft = inp.value; });
      var mem = full ? memoryWin() : null;
      if (mem) {
        var a = evAt(mem.e), more = h('input', { class: 'bt-in', id: 'bt-mem-in', placeholder: 'Since then I’ve…', 'aria-label': 'Add more proof on top of this' });
        var stack = function () { var v = tx(more.value); if (!v) return; var ab = autoBeliefs(v + ' ' + mem.e.text, mem.e.spark || 'win', mem.e.proves || []); addEvidence(v, { builds: mem.e.id, spark: mem.e.spark || 'win', beliefs: ab.beliefs, belief: ab.beliefs[0] || null, proves: ab.proves }); memSeen(mem.e.id); sparkleBurst(box); if (!cheerProof()) APP.toast('Stacked. That’s more proof.'); setTimeout(draw, 650); };
        more.addEventListener('keydown', function (e) { if (e.key === 'Enter') stack(); });
        var form = h('div', { class: 'bt-wins-row', hidden: true }, [more, h('button', { class: 'bt-btn lime', type: 'button', text: 'Add', onclick: stack })]);
        inner.appendChild(h('div', { class: 'bt-mem' }, [
          h('span', { class: 'bt-mem-k', text: 'A memory from ' + agoText(a) }),
          h('p', { class: 'bt-mem-w', text: '“' + mem.e.text + '”' }),
          h('p', { class: 'bt-mem-q', text: mem.q }),
          h('div', { class: 'bt-mem-acts' }, [
            h('button', { class: 'bt-btn lime', type: 'button', text: 'Add more proof', onclick: function () { form.hidden = false; more.focus(); } }),
            h('button', { class: 'bt-btn ghost', type: 'button', text: 'Still proud ✓', onclick: function () { memSeen(mem.e.id); APP.toast('Proud of you too.'); draw(); } })
          ]), form
        ]));
      }
      if (full && !pp && wins.length) inner.appendChild(winList(wins.slice(0, 3)));
      if (!pp) inner.appendChild(h('div', { class: 'bt-wins-foot' }, [
        h('span', { class: 'bt-wins-s', text: wins.length + ' piece' + (wins.length === 1 ? '' : 's') + ' of proof' }),
        h('button', { class: 'bt-wins-link', type: 'button', text: 'Open my proof portfolio →', onclick: openProof })
      ]));
    }
    draw();
    return box;
  }

  var PD_TEXT = {"self":["I'm not good enough","I'm too much","I'm not enough","I'm broken","Something is wrong with me","I'm lazy","I'm a failure","I'm behind everyone else","I always get it wrong","I can't trust myself","I don't belong","I don't fit in","I'm different in a bad way","I'm difficult","I'm a burden","I'm hard to love","I ruin everything","I'll never reach my potential","I'm not capable","I can't cope"],"rel":["If people knew the real me, they wouldn't like me","If I disappoint people, they'll leave me","Love has to be earned","I have to keep everyone happy","I'm responsible for other people's feelings","Conflict is dangerous","My needs are too much","I need to be useful to be loved","I have to prove my worth","People always leave","I can't rely on anyone","I can only trust myself","I have to do everything myself","Asking for help is weakness","I'll be rejected if I speak up","If I set boundaries people won't like me"],"ach":["If I rest, I'm lazy","My worth comes from what I achieve","I have to work hard to succeed","I must be productive to be worthy","I have to earn rest","I have to prove myself","If I'm not exceptional, I'm worthless","If I'm not improving, I'm failing","If I slow down, everything will fall apart","Success must be difficult","Easy means I'm cheating","I can never do enough","I should be further ahead","Other people are doing better than me"],"perf":["I have to get it right the first time","Mistakes are dangerous","If I make a mistake, I'll be rejected","Failure means I'm not good enough","I need certainty before I act","I must avoid looking stupid","I should already know how to do this","I can't let people see me struggle","If I try and fail, it'll prove something is wrong with me","If I don't do it perfectly, there's no point doing it"],"vis":["If I'm seen, I'll be judged","Being successful will make people reject me","It's safer to stay small","Standing out is dangerous","Attention is unsafe","People are always judging me","I shouldn't take up space","I need to shrink myself to be accepted","My opinions don't matter","Other people are more qualified than me"],"safe":["The world isn't safe","People can't be trusted","I need to stay in control","If I let go, everything will fall apart","I have to stay prepared","I need to expect the worst","Relaxing is dangerous","I can't let my guard down","Being vulnerable is risky","If I stop worrying, something bad will happen"]}; // Breaking Out of Your Box belief list (same order as its audit), so ticked keys map to words
  /* ---------------- Proof Portfolio: its own page, connected to My Book and Breaking Out of Your Box ----------------
     Every piece of proof is checked against her old beliefs. When it disproves one, the belief gets crossed out
     and the new truth written over it. The search (magnifying glass) brings that proof back when she feels it. */
  var EXTRA_BELIEFS = ["I'm not smart", "I'm not worthy", "I'm not good enough", "I'm not enough", "I'm not capable", "I'm a failure"];
  var FEEL_PID = [[/(do(n'?t| not) (really )?like me|nobody likes me|no ?one likes me|people hate me|they hate me|everyone hates me)/, 'realme', 'like people don’t like you'], [/(dumb|stupid|idiot|not smart|thick|clueless|slow learner)/, 'smart', 'dumb'], [/(not good enough|useless|rubbish|hopeless|crap at|suck at|not good at)/, 'notgood', 'not good enough'],
    [/(worthless|not worthy|unworthy|don'?t deserve)/, 'worth', 'not worthy'], [/(failure|failed|fail at|messed up|stuffed up|screwed up)/, 'messup', 'like a failure'], [/(lazy|unmotivated|can'?t get started)/, 'lazy', 'lazy'],
    [/(too much|annoying|too loud|too intense)/, 'toomuch', 'too much'], [/(don'?t belong|left out|don'?t fit|outsider)/, 'dontbelong', 'like you don’t belong'], [/(not enough|behind everyone|behind)/, 'notenough', 'not enough'],
    [/(incapable|can'?t do (it|anything)|not capable)/, 'capable', 'not capable'], [/(can'?t trust myself|bad decision)/, 'canttrust', 'like you can’t trust yourself'], [/(unlovable|hard to love|nobody loves)/, 'love', 'unlovable']];
  function pidForText(b) {
    var p = BELIEF_PID[b]; if (p) return p;
    var low = String(b || '').toLowerCase().replace(/[’‘]/g, "'");
    for (var i = 0; i < FEEL_PID.length; i++) if (FEEL_PID[i][0].test(low)) return FEEL_PID[i][1];
    return null;
  }
  function truthFor(b) {
    var own = (pdData().ownBeliefs || []).filter(function (x) { return x.b === b; })[0]; if (own && own.t) return own.t;
    var pid = pidForText(b), t = pid && TRUTHS.filter(function (x) { return x[1].indexOf(pid) >= 0; })[0]; if (t) return t[0];
    var low = String(b || '').replace(/[’‘]/g, "'"), m;
    if ((m = /^i'?m not (.+)$|^i am not (.+)$/i.exec(low))) return 'I am ' + (m[1] || m[2]);
    if ((m = /^i can'?t (.+)$/i.exec(low))) return 'I can ' + m[1];
    if ((m = /^i don'?t (.+)$/i.exec(low))) return 'I do ' + m[1];
    if ((m = /^i'?m (?:a |an )?(.+)$/i.exec(low))) return 'I’m not ' + m[1] + '. That was an old story.';
    return 'That’s not the whole truth';
  }
  // her beliefs: the ones she said are true (all the time / sometimes) in Breaking Out of Your Box, plus her own
  function myBeliefs() {
    var d = pdData(), t = d.ticked || {}, f = d.freq || {}, out = [];
    Object.keys(PD_TEXT).forEach(function (cid) { PD_TEXT[cid].forEach(function (b, i) { var k = cid + '-' + i; if ((t[k] || f[k] === 'all' || f[k] === 'some') && f[k] !== 'never' && out.indexOf(b) < 0) out.push(b); }); });
    (d.ownBeliefs || []).forEach(function (x) { if (out.indexOf(x.b) < 0) out.push(x.b); });
    return out;
  }
  // what a piece of proof really speaks to: the words she used, the truths she picked, the beliefs she linked it to
  function evPicked(e) { return !!(e.picked || (e.mine || []).length); }
  function evPids(e) {
    var p = {};
    (e.mine || []).forEach(function (b) { var x = pidForText(b); if (x) p[x] = 1; });
    if (evPicked(e)) return p;
    var low = ' ' + String(e.text || '').toLowerCase().replace(/[’‘]/g, "'") + ' ';
    Object.keys(BELIEF_KEYS).forEach(function (k) { if (BELIEF_KEYS[k].some(function (w) { return kwHit(low, w); })) p[k] = 1; });
    var x2 = pidForText(e.text); if (x2) p[x2] = 1;
    return p;
  }
  // the beliefs she picked are the only ones it counts for. Proof she never sorted is matched on what it actually says.
  function isFor(e, b) { if ((e.notFor || []).indexOf(b) >= 0) return false; if ((e.mine || []).indexOf(b) >= 0) return true; if (evPicked(e)) return false; var pid = pidForText(b); return !!(pid && evPids(e)[pid]); }
  // which of her beliefs a piece of proof might fit, best first (for her to tick, never auto-ticked)
  function ppSuggest(text, list) {
    var low = ' ' + String(text || '').toLowerCase().replace(/[’‘]/g, "'") + ' ', words = low.split(/[^a-z']+/).filter(function (w) { return w.length > 3; });
    return (list || myBeliefs()).map(function (b) {
      var pid = pidForText(b), sc = 0;
      if (pid && (BELIEF_KEYS[pid] || []).some(function (w) { return kwHit(low, w); })) sc += 2;
      var bl = String(b).toLowerCase().replace(/[’‘]/g, "'"); words.forEach(function (w) { if (bl.indexOf(w.slice(0, 5)) >= 0) sc += 1; });
      return { b: b, sc: sc };
    }).filter(function (x) { return x.sc > 0; }).sort(function (a, c) { return c.sc - a.sc; }).slice(0, 4).map(function (x) { return x.b; });
  }
  function setFor(id, list) { var d = pdData(); (d.evidence || []).forEach(function (x) { if (String(x.id) === String(id)) { x.mine = list.slice(); x.notFor = []; x.picked = true; } }); wr(PD, d); pdChanged(); }
  function proofFor(b) { return evidence().filter(function (e) { return isFor(e, b); }); }
  // tell Breaking Out of Your Box (and any open portfolio page) that the proof changed
  function pdChanged() { try { window.dispatchEvent(new Event('bt-pd-changed')); } catch (e) {} }
  function l2Open() { return !!(rd('bt-pp-l2') || peek() || evidence().some(function (e) { return e.disprove; }) || myBeliefs().length); } // named beliefs in Breaking Out of Your Box = unlocked
  // Breaking Out of Your Box's Proof step now lives in the proof portfolio: See the proof
  function openBoxProof(b) { try { if (b) sessionStorage.setItem('bt-pp-add', b); } catch (e) {} wr('bt-pp-l2', 1); try { var pd = rd(PD) || {}; if (!pd.stepsDone) { pd.stepsDone = Date.now(); wr(PD, pd); } } catch (e) {} proofTabNext = proofTabState = 'beliefs'; goHref('#Proof'); }
  function matchesMine(e) { return myBeliefs().filter(function (b) { return isFor(e, b); }); }
  // smarter matching on the live app: ask the AI which of her beliefs this proof disproves
  function aiMatch(e, done) {
    var mine = myBeliefs(); if (!mine.length || !window.claude || !APP.live) return;
    window.claude.use('sample').then(function (ai) {
      if (!ai) return;
      return ai.json('A coaching client wrote this as proof against her old limiting beliefs: "' + e.text + '". Her limiting beliefs: ' + JSON.stringify(mine) + '. Which of these beliefs does this DIRECTLY disprove? Be strict and literal: only pick a belief if this proof is the opposite of it. Proof of achieving, performing or being useful does NOT disprove beliefs about having to earn love or be useful to be loved; standing out or being visible does NOT disprove beliefs about needs. Pick at most 3, or none. Reply only with JSON: {"beliefs": [exact belief strings from the list]}', {}).then(function (r) {
        var got = ((r || {}).beliefs || []).filter(function (b) { return mine.indexOf(b) >= 0; }); if (!got.length) return;
        var d = pdData(); (d.evidence || []).forEach(function (x) { if (String(x.id) === String(e.id) && !x.picked) { x.mine = Array.from(new Set((x.mine || []).concat(got))); x.picked = true; } }); wr(PD, d);
        if (done) done(got);
      });
    }).catch(function () {});
  }
  function flipEl(b, big) {
    var w = h('div', { class: 'bt-flip' + (big ? ' big' : '') }, [h('span', { class: 'bt-flip-old' }, [h('s', { text: b })]), h('span', { class: 'bt-flip-new', text: truthFor(b) })]);
    return w;
  }
  // the moment proof lands: old belief crossed out, the truth written over it
  function flipMoment(list, after) {
    var close = function () { m.remove(); if (after) after(); };
    var m = h('div', { class: 'bt-flipm', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Your proof just tipped the scales' }, [h('div', { class: 'bt-flipm-c' }, [
      h('span', { class: 'bt-wel-k', text: 'Your proof just tipped the scales' }),
      h('div', { class: 'bt-flipm-l' }, list.slice(0, 3).map(function (b, i) { var f = flipEl(b, true); f.style.animationDelay = (i * 0.35) + 's'; return f; })),
      h('p', { class: 'bt-sub', text: 'Every piece of proof is a vote for the new truth. Your brain is keeping count.' }),
      h('p', { class: 'hand bt-dis-tag', text: BOX_TAGS[Math.floor(Math.random() * BOX_TAGS.length)] }),
      h('button', { class: 'bt-btn lime', type: 'button', text: 'Hell yes', onclick: close })])]);
    document.body.appendChild(m);
  }
  function whenLabel(w) { if (!w) return ''; var m = /^(\d{4})-(\d{2})$/.exec(w); return m ? new Date(+m[1], +m[2] - 1, 1).toLocaleDateString('en-AU', { month: 'short', year: 'numeric' }) : String(w); }
  function whenSort(e) { var w = e.when; if (w) { var m = /^(\d{4})(?:-(\d{2}))?/.exec(w); if (m) return Date.UTC(+m[1], m[2] ? +m[2] - 1 : 0, 1); } return evAt(e) || 0; }

  // little hand-drawn pictures for "Why we collect proof" (they loop gently)
  var WHY_ART = {
    velcro: '<svg viewBox="0 0 120 96" aria-hidden="true"><rect x="6" y="54" width="48" height="12" rx="3" class="s"/><path class="s thin" d="M10 54v-4M15 54v-4M20 54v-4M25 54v-4M30 54v-4M35 54v-4M40 54v-4M45 54v-4M50 54v-4"/>' +
      '<g class="pw-cloud"><path class="s" fill="#C9B8C9" d="M14 46c-6 0-7-9 0-9 1-7 11-8 13-2 6-3 12 2 9 8 4 1 3 7-2 7H14z"/><path class="s thin" d="M22 52l-3 6M29 52l-3 6"/></g><text class="t" x="12" y="84">velcro</text>' +
      '<path class="s" d="M66 58h40l-4 10H70z"/><path class="s" d="M106 60l10-3"/><g class="pw-slide"><path class="s" fill="#F1F9A6" d="M80 40l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></g><text class="t" x="72" y="84">teflon</text></svg>',
    confirm: '<svg viewBox="0 0 120 96" aria-hidden="true"><circle cx="18" cy="60" r="5" class="s" fill="#9A8A87"/><path class="s" fill="#F1F9A6" d="M38 52l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z"/><circle cx="58" cy="62" r="5" class="s" fill="#9A8A87"/><path class="s" fill="#F1F9A6" d="M78 52l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z"/><circle cx="98" cy="60" r="5" class="s" fill="#9A8A87"/>' +
      '<g class="pw-glass"><circle cx="20" cy="30" r="13" class="s" fill="#FBE6FC" fill-opacity=".7"/><path class="s" d="M29 40l8 9"/><text class="t" x="12" y="33" style="font-size:9px">see?</text></g><text class="t" x="60" y="88" text-anchor="middle">sees what it expects</text></svg>',
    ras: '<svg viewBox="0 0 120 96" aria-hidden="true"><path class="s" fill="#FBE6FC" d="M28 26h64L68 56v18l-16 6V56z"/><text class="t" x="49" y="44">RAS</text>' +
      '<circle class="pw-drop" cx="36" cy="10" r="3" fill="#9A8A87"/><circle class="pw-drop d2" cx="52" cy="6" r="3" fill="#E8338A"/><circle class="pw-drop d3" cx="70" cy="10" r="3" fill="#9A8A87"/><circle class="pw-drop d4" cx="84" cy="6" r="3" fill="#F1F9A6" stroke="#4E0C08"/><circle class="pw-pass" cx="60" cy="80" r="3.5" fill="#E8338A"/><text class="t" x="76" y="90">noticed</text></svg>',
    scales: '<svg viewBox="0 0 120 96" aria-hidden="true"><path class="s" d="M60 40v40M44 84h32"/><g class="pw-beam"><path class="s" d="M20 40h80"/><path class="s" d="M20 40l-10 18h20zM100 40l-10 18h20z"/><rect x="8" y="58" width="24" height="9" rx="2" fill="#9A8A87" class="s"/><text class="t" x="11" y="76" style="font-size:9px">old</text>' +
      '<g class="pw-peb"><circle cx="95" cy="54" r="4" class="s" fill="#F1F9A6"/><circle cx="104" cy="54" r="4" class="s" fill="#F4C2F7"/><circle cx="100" cy="47" r="4" class="s" fill="#E8338A"/></g><text class="t" x="90" y="76" style="font-size:9px">proof</text></g><circle cx="60" cy="40" r="3" fill="#4E0C08"/></svg>'
  };
  function whyRow(art, p) { var a = h('span', { class: 'bt-pw-art' }); a.innerHTML = WHY_ART[art]; return h('div', { class: 'bt-pw' }, [a, p]); }
  /* ---------------- Your lifetime of proof (top of the proof portfolio) ----------------
     A page of "Have you ever…?" sentence starters for each of the Fierce 5 (plus hard seasons).
     Ticking one counts as proof straight away; finishing the sentence adds as many pieces as they like.
     Everything is saved as proof tagged to that Fierce 5 root (e.f5), so when they tick their beliefs
     in Breaking Out of Your Box, the proof against them is already waiting. */
  var HUNT_PAGES = [
    { k: 'good', dump: ['Anything else that proves I’m good enough', ['Awards', 'Qualifications', 'Achievements', 'Compliments', 'Great feedback', 'Things I’ve made', 'Skills I’m proud of', 'Goals I’ve hit', 'Times I nailed it']], truth: 'I am good enough', title: 'You are good enough. Let me prove it to you.', art: '★', items: [
      ['g1', 'Someone noticed I did something really well', 'when', ['a friend said my spag bol is the best they’ve had', 'my manager said my work was spot on', 'I won an award or got promoted']],
      ['g2', 'I learned something that didn’t come easily', ':', ['how to change a tyre', 'passing my driving test', 'finishing a qualification while juggling everything else']],
      ['g3', 'I finished something I started', ':', ['a whole book', 'an online course', 'a degree, a renovation or a business plan']],
      ['g5', 'People come to me for help with', ':', ['setting up their phone', 'fixing their CV or anything at work', 'the big life stuff, because they trust how I think']],
      ['g8', 'I was chosen', 'when', ['I got picked for a team at school', 'I got the job over lots of other people', 'I was asked to be in a wedding party or to be a godparent']],
      ['g10', 'I did something for the very first time', ':', ['tried a new food', 'spoke in front of a group', 'moved cities or countries']]
    ] },
    { k: 'worthy', dump: ['Anything else that proves I’m worthy', ['Times I put myself first', 'Boundaries I kept', 'Kind words about me', 'Things I let myself have', 'Times I backed myself', 'Times I was valued']], truth: 'I am worthy', title: 'You are worthy. Let me prove it to you.', art: '♛', items: [
      ['w1', 'I rested without earning it first', 'when', ['I had a nap on a Sunday', 'I took a sick day without guilt', 'I took a whole holiday']],
      ['w2', 'Someone celebrated me just for being me', 'when', ['I got a birthday message out of the blue', 'friends threw me a surprise', 'someone told me the world is better with me in it']],
      ['w3', 'I said no and the world didn’t end', 'when', ['I skipped an event I didn’t want to go to', 'I turned down extra work', 'I ended something that wasn’t right for me']],
      ['w4', 'I asked for what I needed', 'when', ['I asked for a glass of water', 'I asked for adjustments at work', 'I asked for a pay rise']],
      ['w5', 'I took up space', 'when', ['I picked the restaurant', 'I spoke up in a meeting', 'I started my own thing']],
      ['w9', 'A compliment stayed with me', ':', ['“you’ve got the best laugh”', '“you made my day”', '“you changed my life”']]
    ] },
    { k: 'loved', dump: ['Anything else that proves I’m loved', ['People in my corner', 'Kind messages', 'Friendships that lasted', 'Family moments', 'Pets who adore me', 'Hugs that mattered']], truth: 'I am loved', title: 'You are loved. Let me prove it to you.', art: '♥', items: [
      ['l1', 'Someone showed up for me', 'when', ['a friend dropped off snacks', 'someone drove me to an appointment', 'people came running when I needed them most']],
      ['l2', 'Someone remembered something small about me', ':', ['my coffee order', 'my favourite song', 'the date that’s hard for me every year']],
      ['l4', 'I let someone see the real me and they stayed', 'when', ['I shared a weird interest', 'I told a friend I was struggling', 'I told someone something I’d never said out loud']],
      ['l6', 'Someone lit up when they saw me', 'when', ['my dog lost their mind at the door', 'a little one ran to me', 'someone said I feel like home']],
      ['l7', 'I was loved at my messiest', 'when', ['someone saw my messy house and didn’t care', 'someone sat with me while I cried', 'someone loved me through my lowest point']],
      ['l9', 'Someone told me they were proud of me', 'when', ['a teacher wrote it on my report', 'a parent or a friend said it out loud', 'someone wrote me a letter about it']]
    ] },
    { k: 'safe', dump: ['Anything else that proves I’m safe', ['People I trust', 'Places I feel calm', 'Times I trusted myself', 'Scary things I did anyway', 'Times I was looked after']], truth: 'I am safe', title: 'You are safe. Let me prove it to you.', art: '⌂', items: [
      ['s1', 'I spoke up and it was okay', 'when', ['I sent food back at a café', 'I said “that doesn’t work for me”', 'I told someone the truth about how I felt']],
      ['s2', 'I trusted someone and they came through', 'when', ['a friend kept a secret', 'a colleague had my back', 'someone kept their promise for years']],
      ['s3', 'I kept myself safe', 'when', ['I left a party early because it felt off', 'I built a savings buffer', 'I left a place that wasn’t safe for me']],
      ['s5', 'I trusted myself and I was right', 'when', ['I took a different way home and missed the traffic', 'I said no to a job that felt off', 'I made a big call people doubted and it worked out']],
      ['s6', 'I got through something I was scared of', ':', ['a phone call I’d been avoiding', 'a flight, an operation or an interview', 'a huge life change']],
      ['s10', 'I felt my feelings and came out the other side', 'when', ['I had a good cry and felt lighter', 'I let myself be angry and it passed', 'I grieved and I’m still here']]
    ] },
    { k: 'capable', dump: ['Anything else that proves I’m capable', ['Problems I solved', 'Things I taught myself', 'Hard things I did', 'Money wins', 'People I cared for', 'Comebacks']], truth: 'I am capable', title: 'You are capable. Let me prove it to you.', art: '⚡', items: [
      ['c1', 'I kept going on a day I wanted to quit', 'when', ['I finished my shift after no sleep', 'I got the kids to school on a hard morning', 'I finished something huge when I wanted to give up']],
      ['c2', 'I figured it out on my own', 'when', ['I set up the new phone', 'I fixed something at home with a YouTube video', 'I worked out a whole new career or business']],
      ['c4', 'I handled money', 'when', ['I paid a bill on time', 'I saved up for something I wanted', 'I paid off a debt or bought a car or a home']],
      ['c5', 'I looked after someone', 'when', ['I fed a friend’s cat', 'I nursed someone through being sick', 'I raised a little human or cared for a family member']],
      ['c9', 'I got back up after a setback', 'when', ['I didn’t get the job and applied again', 'a plan fell through and I made a new one', 'I rebuilt after everything fell apart']],
      ['c10', 'I did something people said I couldn’t', 'when', ['I proved a teacher wrong', 'I got the qualification anyway', 'I built the life they said wasn’t possible']]
    ] },
    { k: 'hard', dump: ['Anything else I got through', ['Hard years', 'Big changes', 'Losses', 'Times I started again', 'Times I asked for help'], 'capable'], truth: 'I got through it', title: 'You got through every hard day so far. Let me prove it to you.', art: '☾', soft: true, items: [
      ['h1', 'I got through a season I didn’t think I would', ':', ['a rough first year at a new school', 'a breakup that flattened me', 'a year I’d rather forget, and I’m still here'], 'capable'],
      ['h2', 'I kept going while I was grieving', ':', ['I still fed the dog', 'I went back to work', 'I learned to live with a loss that changed everything'], 'capable'],
      ['h3', 'I started again after things fell apart', 'when', ['I found a new routine', 'I moved and started fresh', 'I rebuilt my life from the ground up'], 'capable'],
      ['h4', 'I reached out in a hard time', 'when', ['I texted a friend “can you call?”', 'I told someone the truth about how I was', 'I got professional support'], 'safe'],
      ['h5', 'I protected myself when I needed to', ':', ['I muted someone', 'I set a boundary and kept it', 'I left'], 'safe'],
      ['h7', 'I found a reason to smile in a hard time', 'when', ['a song came on at the right moment', 'a friend made me laugh', 'I found joy again after a long time without it'], 'loved']
    ] }
  ];
  var HUNT_CHEERS = {
    1: ['Your first piece of lifetime proof!', 'It was always there. Now your brain can see it too.'],
    5: ['5 pieces of proof!', 'Look at that. You’ve been showing up for a long time.'],
    10: ['10 pieces of proof!', 'Ten pieces of proof your old stories never told you about.'],
    25: ['25 pieces of proof!', 'This is who you’ve always been. You just hadn’t written it down yet.'],
    50: ['50 pieces of proof!', 'Fifty. Your old beliefs don’t stand a chance.'],
    100: ['100 pieces of proof!', 'A hundred times you were enough, worthy, loved, safe and capable. Read this back on the hard days.']
  };
  var HUNT_JOGGERS = [
    ['📸', 'Scroll your camera roll back 1, 5 and 10 years. What were you doing? Who were you with?'],
    ['💌', 'Dig out old birthday cards, school reports, certificates or your CV.'],
    ['💬', 'Search your messages for “thank you”, “proud of you” or “love you”.'],
    ['🗺️', 'Think of every home, school and job you’ve had. What did you get through in each one?']
  ];
  var HUNT_ASK = 'Random question, but I’m doing an exercise about remembering my wins: what’s something you’ve seen me do or get through that you think I should be proud of? 💛';
  function f5Truth(k) { var r = F5_ROOTS.filter(function (x) { return x[0] === k; })[0]; return r ? r[1] : ''; }
  function huntRoot(page, it) { return it[4] || page.k; }
  function huntItems() { return evidence().filter(function (e) { return e.hunt; }); }
  var HUNT_STAR = function (n) { var s = [10, 14, 20][n]; return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.1 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/></svg>'; };
  // the lolly jar: every piece they found pours in, one symbol per page, then a button straight back to the course
  function huntCelebrate() {
    var all = huntItems(), n = all.length, artOf = {}, counts = [];
    HUNT_PAGES.forEach(function (p) { var c = 0; p.items.forEach(function (it) { artOf[it[0]] = p.art; }); artOf[p.k + '-all'] = p.art; all.forEach(function (e) { if (artOf[e.hunt] === p.art && (p.items.some(function (it) { return it[0] === e.hunt; }) || e.hunt === p.k + '-all')) c++; }); if (c) counts.push([p.art, p.truth, c]); });
    var syms = all.map(function (e) { return artOf[e.hunt] || '★'; });
    for (var i = syms.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = syms[i]; syms[i] = syms[j]; syms[j] = t; }
    var shown = syms.slice(0, 63), pile = h('div', { class: 'bt-hj-pile', 'aria-hidden': 'true' });
    shown.forEach(function (sy, i) {
      var r = Math.floor(i / 7), c = i % 7, x = 14 + c * 18 + (r % 2 ? 8 : 0) + (Math.random() * 4 - 2), y = 14 + r * 18;
      pile.appendChild(h('span', { class: 'bt-hj-s', style: 'left:' + x + 'px;bottom:' + y + 'px;--d:' + (0.35 + i * 0.07).toFixed(2) + 's;--r:' + Math.round(Math.random() * 60 - 30) + 'deg', text: sy }));
    });
    var jarArt = h('span', { class: 'bt-hj-glass', 'aria-hidden': 'true' });
    jarArt.innerHTML = '<svg viewBox="0 0 200 240"><path class="lid" d="M58 8h84v26H58z"/><path class="glass" d="M62 34c-24 14-40 32-40 62v108c0 18 14 30 34 30h88c20 0 34-12 34-30V96c0-30-16-48-40-62z"/><path class="shine" d="M44 104v70"/></svg>';
    var nx = null; try { nx = findLesson('w2l4') || upNext(); } catch (e) {}
    var close = function () { m.remove(); var b = document.querySelector('.bt-hunt'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    var m = h('div', { class: 'bt-flipm bt-hj', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Look at all of that' }, [h('div', { class: 'bt-flipm-c bt-hj-c' }, [
      h('span', { class: 'bt-wel-k', text: n ? 'Look at all of that' : 'Your jar is ready' }),
      h('div', { class: 'bt-hj-jar' }, [pile, jarArt]),
      h('h2', { class: 'bt-hj-h' }, n ? [h('b', { text: String(n) }), n === 1 ? ' piece of proof from your whole life' : ' pieces of proof from your whole life'] : ['Come back any time a memory pops up']),
      syms.length > shown.length ? h('p', { class: 'bt-sub', text: '(The jar’s overflowing. Only ' + shown.length + ' fit in the picture.)' }) : null,
      counts.length ? h('div', { class: 'bt-hj-counts' }, counts.map(function (c) { return h('span', { class: 'bt-hj-cnt' }, [h('span', { 'aria-hidden': 'true', text: c[0] + ' ' }), c[1] + ' · ', h('b', { text: String(c[2]) })]); })) : null,
      h('p', { class: 'bt-sub', text: 'This is who you’ve always been. It’s all saved in your proof portfolio, ready for the days your brain forgets. Add more any time.' }),
      h('button', { class: 'bt-btn lime', type: 'button', text: 'Next: how to add proof every day →', onclick: function () { m.remove(); collectTour(nx); } }),
      null])]);
    document.body.appendChild(m);
  }
  // Step 2 tour: how the Collect page works, then where it lives on Home as a daily rep
  function collectTour(nx) {
    var toMine = function () { proofTabNext = proofTabState = 'mine'; }, toSee = function () { proofTabNext = proofTabState = 'beliefs'; };
    runTour([
      { route: '#Proof', before: toMine, sel: '.bt-pp-pane:not([hidden]) .bt-proof', title: 'Step 2: Add the proof', text: 'You’ve dug up your past. Now we keep it going. This is where you add proof as you go through life: something that went well today, something you found joy in, something you achieved.' },
      { route: '#Proof', before: toMine, sel: '#pp-cal', title: 'Your proof calendar', text: 'Every day you add proof lights up here. Add a few in one day and it counts them all.' },
      { route: '#Proof', before: toSee, sel: '#pp-find', title: 'Your proof, on tap', text: 'On the days your brain tells you you’re not good enough, worthy, loved, safe or capable, come here. Tap “Open this when…” or type how you feel, and your proof comes up.' },
      { route: '#Proof', before: toSee, sel: '#pp-feed', title: 'Everything you’ve collected', text: 'All of it, in one place. Including everything you just dug up from your whole life.' },
      { route: '#Dashboard', pick: function () { var el = document.getElementById('bt-home-proof') || document.querySelector('.bt-proof'); if (el) setTimeout(function () { el.scrollIntoView({ block: 'center' }); }, 600); return el; }, title: 'It lives on your Home page now', text: 'This is a daily rep. Come in every day and add something that went well, something you found joy in, or something you achieved. Even if it’s as small as “I didn’t snooze my alarm” or “I saw a cute dog”. Small still counts. My overachievers, you’re about to learn just how much you achieve every single day. Come in at least once a day, but more is always better. It will always live right here on your Home page.' },
      { route: '#Dashboard', title: 'Back to the course', text: nx ? 'Next up: ' + nx.l.title + '.' : 'On to the next one.', last: true, cta: nx ? 'Watch ' + nx.l.title + ' →' : 'Back to the course →' }
    ], { kicker: 'Your proof portfolio', label: 'Step 2: Add the proof', noSkip: false, last: function () { goHref(nx ? (isActivityCard(nx.l) ? lessonHref(nx.l) : '#Lesson-' + nx.l.id) : '#Course'); } });
  }
  function proofHunt() {
    var done = !!rd('bt-hunt-done'), tab = rd('bt-hunt-tab') || 'good', drafts = {};
    // on its own page now, so it's always open (never folds away)
    var box = h('details', { class: 'bt-card2 bt-hunt always', open: 'open' });
    var sum = h('summary'), body = h('div', { class: 'bt-hunt-b' });
    sum.addEventListener('click', function (e) { e.preventDefault(); });
    box.appendChild(sum); box.appendChild(body);
    function save(fn) { var d = pdData(); d.evidence = d.evidence || []; fn(d); wr(PD, d); }
    function cheer(before) {
      var n = huntItems().length, m = rd(MEMK) || {}, cel = m.cel || {};
      Object.keys(HUNT_CHEERS).forEach(function (k) { k = +k; if (before < k && n >= k && !cel['hunt' + k]) { cel['hunt' + k] = 1; m.cel = cel; wr(MEMK, m); var c = HUNT_CHEERS[k]; setTimeout(function () { party(c[0], c[1], 'Hell yes'); }, 500); } });
    }
    function jar(n) {
      var stars = '', pts = [[30, 92], [48, 96], [66, 92], [38, 80], [58, 82], [28, 68], [48, 70], [68, 66], [36, 56], [58, 56], [46, 44], [30, 44], [66, 44]];
      for (var i = 0; i < Math.min(n, pts.length); i++) stars += '<text x="' + pts[i][0] + '" y="' + pts[i][1] + '" class="st" style="animation-delay:' + (i * 0.23).toFixed(2) + 's">★</text>';
      var el = h('span', { class: 'bt-hunt-jar', 'aria-hidden': 'true' });
      el.innerHTML = '<svg viewBox="0 0 96 112"><path class="lid" d="M28 10h40v12H28z"/><path class="glass" d="M30 22c-10 6-16 14-16 28v40c0 10 8 16 18 16h32c10 0 18-6 18-16V50c0-14-6-22-16-28z"/>' + stars + '<path class="shine" d="M24 52v30"/></svg>';
      return el;
    }
    function pageCount(p, all) { return all.filter(function (e) { return p.items.some(function (it) { return it[0] === e.hunt; }); }).length; }
    function drawSum() {
      var n = huntItems().length;
      sum.innerHTML = '';
      sum.appendChild(jar(n));
      sum.appendChild(h('span', { class: 'bt-hunt-st' }, [h('span', { class: 'bt-wins-k', text: 'Your lifetime of proof' }), h('b', { class: 'bt-hunt-tag', text: 'The proof was always there. Let’s go find it.' }),
        h('span', { class: 'bt-hunt-n' }, n ? [h('b', { text: String(n) }), n === 1 ? ' piece found so far' : ' pieces found so far'] : ['A brain dump game. Tiny counts.'])]));
    }
    function addFor(page, it, text, photo) {
      var before = huntItems().length, root = huntRoot(page, it), bel = f5Truth(root);
      if (!before) { var wy = document.querySelector('.bt-pp-why'); if (wy) wy.open = false; }
      addEvidence(text, { spark: 'proof', hunt: it[0], f5: root, mine: bel ? [bel] : [], photo: photo || null, proves: [page.truth] });
      pdChanged(); cheer(before);
    }
    function lead(it) { return it[1] + (it[2] === ':' ? ':' : ' ' + it[2] + '…'); }
    function go(k) { tab = k; wr('bt-hunt-tab', tab); drawBody(); box.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    function drawBody() {
      body.innerHTML = '';
      var all = huntItems(), page = HUNT_PAGES.filter(function (p) { return p.k === tab; })[0] || HUNT_PAGES[0], pi = HUNT_PAGES.indexOf(page);
      body.appendChild(h('div', { class: 'bt-hunt-how' }, [h('b', { text: 'It’s a brain dump. Add as many as you can remember.' }),
        h('p', { text: 'Your brain kept the receipts for every time it went wrong. You just misplaced the ones that prove it went right. So let’s go collect them. Finish each sentence as many times as you like. Tiny counts just as much as huge.' })]));
      // the levels: one page for each of the Fierce 5, plus hard seasons
      body.appendChild(h('div', { class: 'bt-hunt-lv', role: 'tablist', 'aria-label': 'Pages' }, HUNT_PAGES.map(function (p, i) {
        var c = pageCount(p, all), on = p.k === page.k;
        return h('button', { class: 'bt-hunt-dot' + (on ? ' on' : '') + (c ? ' got' : '') + (p.soft ? ' soft' : ''), type: 'button', role: 'tab', 'aria-selected': on ? 'true' : 'false', 'aria-label': 'Page ' + (i + 1) + ': ' + p.truth + (c ? ', ' + c + ' found' : ''), title: p.truth, onclick: function () { go(p.k); } },
          [h('span', { class: 'bt-hunt-di', 'aria-hidden': 'true', text: p.art }), c ? h('span', { class: 'bt-hunt-dc', text: String(c) }) : null]);
      })));
      var pc = pageCount(page, all);
      var pg = h('section', { class: 'bt-hunt-pg' + (page.soft ? ' soft' : ''), role: 'tabpanel' });
      pg.appendChild(h('span', { class: 'bt-hunt-pk', text: 'Page ' + (pi + 1) + ' of ' + HUNT_PAGES.length + (pc ? ' · ' + pc + ' found' : '') }));
      pg.appendChild(h('h3', { class: 'bt-hunt-h', text: page.title }));
      if (page.soft) pg.appendChild(h('p', { class: 'bt-hunt-soft', text: 'Only if and when you want to. You never need to say what happened. Just that you got through it, because you did. If anything here feels heavy, skip it and come back another day, or bring it to a call with Sav.' }));
      var dumpIt = page.dump ? [page.k + '-all', page.dump[0], ':', null, page.dump[2]] : null;
      page.items.concat(dumpIt ? [dumpIt] : []).forEach(function (it) {
        var isDump = it === dumpIt;
        var mine = all.filter(function (e) { return e.hunt === it[0]; }).sort(function (a, b) { return Number(a.id) - Number(b.id); });
        var q = h('div', { class: 'bt-hunt-q' + (mine.length ? ' on' : '') + (isDump ? ' dump' : ''), 'data-k': it[0] });
        if (isDump) q.appendChild(h('span', { class: 'bt-hunt-dk', text: 'Free for all · go rogue' }));
        q.appendChild(h('p', { class: 'bt-hunt-s', text: lead(it) }));
        if (isDump) {
          q.appendChild(h('p', { class: 'bt-hunt-exk', text: 'Ideas to get you going' }));
          q.appendChild(h('div', { class: 'bt-hunt-cats' }, page.dump[1].map(function (c) { return h('span', { class: 'bt-hunt-cat', text: c }); })));
        } else {
          q.appendChild(h('p', { class: 'bt-hunt-exk', text: 'Examples' }));
          var ex = h('ul', { class: 'bt-hunt-ex', 'aria-label': 'Examples, tiny to huge' });
          it[3].forEach(function (x, i) { var li = h('li', { class: 'z' + i }); var st = h('span', { class: 'bt-hunt-star' }); st.innerHTML = HUNT_STAR(i); li.appendChild(st); li.appendChild(h('span', { class: 'sz', text: ['tiny', 'bigger', 'huge'][i] })); li.appendChild(h('span', { text: x })); ex.appendChild(li); });
          q.appendChild(ex);
        }
        // what they've added, then the brain-dump lines
        if (mine.length) q.appendChild(h('ul', { class: 'bt-hunt-list' }, mine.map(function (e) {
          return h('li', null, [h('span', { class: 'bt-hunt-li', 'aria-hidden': 'true', text: page.art }), e.photo ? h('img', { src: e.photo, alt: '' }) : null, h('span', { class: 'bt-hunt-lt', text: e.text.indexOf(it[1]) === 0 ? e.text.slice(it[1].length).replace(/^\s*(when|:)?\s*/, '') || e.text : e.text }),
            h('button', { class: 'bt-hunt-x', type: 'button', 'aria-label': 'Remove this one', text: '✕', onclick: function () { save(function (d) { d.evidence = d.evidence.filter(function (x) { return String(x.id) !== String(e.id); }); }); pdChanged(); drawSum(); drawBody(); } })]);
        })));
        var dr = drafts[it[0]] || (drafts[it[0]] = [{ t: '', p: '' }, { t: '', p: '' }]);
        var rows = h('div', { class: 'bt-hunt-rows' });
        dr.forEach(function (r, ri) {
          var act = true;
          var inp = h('textarea', { class: 'bt-in bt-hunt-in' + (ri ? ' more' : ''), rows: '1', value: r.t, placeholder: ri ? 'Add another…' : !mine.length && !isDump ? 'e.g. ' + it[3][1] : 'Type it here…', 'aria-label': lead(it) + (ri ? ' (add another)' : '') });
          inp.value = r.t || '';
          var grow = function () { inp.style.height = 'auto'; inp.style.height = inp.scrollHeight + 'px'; };
          inp.addEventListener('input', function () { r.t = inp.value; grow(); });
          setTimeout(grow, 0);
          var addIt = function (ev) {
            var v = tx(r.t); if (!v && !r.p) { inp.focus(); return; }
            var txt = isDump ? (v || 'A photo of proof') : v ? it[1] + (it[2] === ':' ? ': ' : ' ' + it[2] + ' ') + v : it[1] + ' (photo)';
            var first = !mine.length;
            addFor(page, it, txt, r.p); dr.splice(ri, 1); dr.push({ t: '', p: '' });
            try { sparkleBurst(ev && ev.currentTarget ? ev.currentTarget : q); } catch (x) {}
            drawSum(); drawBody();
            var nq = body.querySelector('.bt-hunt-q[data-k="' + it[0] + '"] .bt-hunt-in'); if (nq) nq.focus();
            
          };
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addIt(); } });
          var fid = 'bt-hunt-ph-' + it[0] + '-' + ri, fin = h('input', { type: 'file', accept: 'image/*', class: 'bt-file', id: fid, onchange: function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; resizeImage(f, 900).then(function (u) { r.p = u; drawBody(); }, function () { APP.toast('Couldn’t read that photo. Try another one.'); }); } });
          var ph = r.p ? h('span', { class: 'bt-dis-ph has' }, [h('img', { src: r.p, alt: 'Your photo' }), h('button', { type: 'button', 'aria-label': 'Remove photo', text: '✕', onclick: function () { r.p = ''; drawBody(); } })])
            : h('label', { class: 'bt-dis-ph', for: fid, title: 'Add a photo' }, [h('span', { 'aria-hidden': 'true', text: '📷' }), h('span', { class: 'bt-vh', text: 'Add a photo' }), fin]);
          // (no photo here: words only, so the box can use the whole width)
          void ph; rows.appendChild(h('div', { class: 'bt-hunt-r nopic' }, [inp, h('button', { class: 'bt-btn lime sm bt-hunt-addb', type: 'button', text: 'Add', onclick: addIt })]));
        });
        q.appendChild(rows);
        pg.appendChild(q);
      });
      // stuck? memory joggers + a message to send someone who loves them
      var cp = h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Copy the message', onclick: function (e) { var b = e.currentTarget; (navigator.clipboard ? navigator.clipboard.writeText(HUNT_ASK) : Promise.reject()).then(function () { b.textContent = 'Copied ✓'; }, function () {}); } });
      pg.appendChild(h('details', { class: 'bt-hunt-jog' }, [h('summary', { text: 'Stuck? Memory joggers' }),
        h('ul', null, HUNT_JOGGERS.map(function (j) { return h('li', null, [h('span', { 'aria-hidden': 'true', text: j[0] + ' ' }), j[1]]); })),
        h('div', { class: 'bt-hunt-askw' }, [h('b', { text: 'Ask someone who loves you' }), h('p', { class: 'bt-hunt-ask', text: HUNT_ASK }), cp])]));
      var nxt = HUNT_PAGES[pi + 1], prv = HUNT_PAGES[pi - 1];
      pg.appendChild(h('div', { class: 'bt-row bt-hunt-nav' }, [
        prv ? h('button', { class: 'bt-btn ghost', type: 'button', text: '← Back', onclick: function () { go(prv.k); } }) : null,
        nxt ? h('button', { class: 'bt-btn lime', type: 'button', text: 'Next page: ' + nxt.truth + ' →', onclick: function () { go(nxt.k); } })
          : h('button', { class: 'bt-btn lime', type: 'button', text: 'I’m done for now ✓', onclick: function () {
            wr('bt-hunt-done', 1); huntCelebrate();
          } })]));
      body.appendChild(pg);
    }
    drawSum(); drawBody();
    var onCh = function () { if (!document.body.contains(box)) { window.removeEventListener('bt-pd-changed', onCh); return; } drawSum(); };
    window.addEventListener('bt-pd-changed', onCh);
    return box;
  }
  var proofTabState = null, proofTabNext = null;
  var PP_HAND = '<filter id="ppw" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="2.4"/></filter>';
  var PP_STEPS = [
    ['life', 'Dig it up', 'Dig up the proof from your whole life,', '<svg viewBox="0 0 150 110">' + PP_HAND + '<g filter="url(#ppw)" fill="none" stroke="#4E0C08" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 62h80v36H20z" fill="#F4C2F7"/><path d="M20 62l12-14h80l-12 14" fill="#FBE6FC"/><path d="M100 62l12-14v36l-12 14"/><rect x="34" y="40" width="22" height="26" rx="2" fill="#FFFFFF" transform="rotate(-10 45 53)"/><rect x="58" y="36" width="22" height="26" rx="2" fill="#FFFFFF" transform="rotate(8 69 49)"/><path d="M40 50h10M62 46h10" stroke-width="1.4"/><g class="pp-mag"><circle cx="110" cy="34" r="15" fill="#FFFFFF" fill-opacity=".7"/><path d="M121 45l14 14" stroke-width="4"/><path d="M104 30l2.5 5 5.5.8-4 4 1 5.5-5-2.6-5 2.6 1-5.5-4-4 5.5-.8z" fill="#F2B705" stroke-width="1.2"/></g></g></svg>'],
    ['mine', 'Add the proof', 'add a little more every day,', '<svg viewBox="0 0 150 110">' + PP_HAND + '<g filter="url(#ppw)" fill="none" stroke="#4E0C08" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M58 30h34v10H58z" fill="#E8338A"/><path d="M60 40c-12 6-18 14-18 26v22c0 8 6 14 14 14h38c8 0 14-6 14-14V66c0-12-6-20-18-26z" fill="#FFFFFF"/><path d="M52 66v18" stroke="#BFD7F2" stroke-width="3"/><g fill="#F2B705" stroke-width="1.4"><path d="M70 82l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5z"/><path d="M86 88l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5z"/></g><path class="pp-drop" d="M75 6l2.5 5 5.5.8-4 4 1 5.5-5-2.6-5 2.6 1-5.5-4-4 5.5-.8z" fill="#F1F9A6" stroke-width="1.6"/></g></svg>'],
    ['beliefs', 'See the proof', 'and come back whenever a limiting belief pops up, to see the proof of the opposite.', '<svg viewBox="0 0 150 110">' + PP_HAND + '<g filter="url(#ppw)" fill="none" stroke="#4E0C08" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M75 30l-14 70h28z" fill="#F4C2F7"/><path d="M58 102h34"/><g class="pp-tip"><path d="M25 32l100 8" stroke-width="4"/><path d="M25 32v12M125 40v12" stroke-width="1.4"/><path d="M8 44h34c-2 12-10 18-17 18S10 56 8 44z" fill="#FFF4EE"/><path d="M108 52h34c-2 12-10 18-17 18s-15-6-17-18z" fill="#FFF4EE"/><rect x="14" y="34" width="22" height="10" rx="3" fill="#BFD7F2" stroke-width="1.6"/><text x="25" y="42" font-size="7" text-anchor="middle" stroke="none" fill="#4E0C08">old</text><g fill="#F2B705" stroke-width="1.2"><path d="M116 44l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5z"/><path d="M128 42l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5z"/><path d="M122 34l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5z"/></g></g><circle cx="75" cy="36" r="5" fill="#F1F9A6"/></g></svg>']
  ];
  var PP_FIND = [
    { k: 'good', w: 'good enough', t: 'you are good enough', i: '★', c: '#F2B705' },
    { k: 'worthy', w: 'worthy', t: 'you are worthy', i: '♛', c: '#E8338A' },
    { k: 'loved', w: 'loved', t: 'you are loved', i: '♥', c: '#F2675A' },
    { k: 'safe', w: 'safe', t: 'you are safe', i: '⌂', c: '#5B8DD9' },
    { k: 'capable', w: 'capable', t: 'you are capable', i: '⚡', c: '#5FA052' }
  ];
  // words in how they're feeling -> which of the Fierce 5 they need proof for
  var FIND_KEYS = {
    good: ['good enough', 'not good', 'good at', 'failure', 'fail', 'useless', 'stupid', 'dumb', 'not smart', 'job', 'work', 'qualified', 'mess', 'wrong', 'mistake', 'compare', 'behind', 'better than me', 'not enough', 'criticis', 'feedback', 'won', 'award', 'promot', 'nailed', 'compliment'],
    worthy: ['worthy', 'worth', 'deserve', 'burden', 'too much', 'selfish', 'lazy', 'rest', 'guilty', 'guilt', 'prove', 'space', 'ask for', 'needs', 'celebrat'],
    loved: ['loved', 'love', 'alone', 'lonely', 'left out', 'reject', 'unwanted', 'ignored', 'nobody', 'no one', 'friend', 'sad', 'hurt', 'miss', 'broke up', 'breakup', 'family', 'partner', 'proud of me', 'hug'],
    safe: ['safe', 'scared', 'afraid', 'anxious', 'anxiety', 'worried', 'worry', 'panic', 'overwhelm', 'nervous', 'fear', 'unsafe', 'risk', 'calm', 'spoke up', 'speak up', 'boundar'],
    capable: ['capable', "can't", 'cant', 'cannot', 'cope', 'too hard', 'hard', 'give up', 'quit', 'trust myself', 'new job', 'learn', 'figure', 'handle', 'stuck', 'finished', 'solved', 'kept going', 'did it']
  };
  var FIND_ANYWAY = /anyway|warned|doubt|said i couldn|said i wouldn|proved|told me i|people said|they said/;
  var FIND_TRUST = /trust(ed)? (myself|my gut|me)|gut|backed myself|instinct|i knew|my call|went with my/;
  var FIND_STOP = ['that', 'this', 'with', 'have', 'they', 'them', 'what', 'when', 'feel', 'feeling', 'really', 'just', 'about', 'would', 'should', "shouldn't", 'someone', 'told', 'think', "don't", 'like', 'been', 'from', 'there', 'their', 'your', 'very', 'some', 'want', 'need', 'today', 'right', 'sort', 'proof'];
  // learning their patterns: what they search for and tap, so the buttons become theirs
  var PP_PAT = 'bt-pp-pat';
  var PID_LABEL = { realme: 'People don’t like me', love: 'I’m hard to love', notgood: 'I’m not good enough', worth: 'I’m not worthy', messup: 'I’m a failure', toomuch: 'I’m too much', dontbelong: 'I don’t belong', capable: 'I’m not capable', canttrust: 'I can’t trust myself', smart: 'I’m not smart enough', notenough: 'I’m not enough', lazy: 'I’m lazy', burden: 'I’m a burden', needs: 'My needs are too much' };
  var PP_COLS = ['#E8338A', '#7B5BA6', '#F2675A', '#2E8B84'];
  function low1(t) { t = String(t || ''); return /^I[ ’']/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }
  // extra words that count as proof for the patterns people search for most
  var PID_MORE = { realme: ['friend', 'invited', 'party', 'liked', 'likes me', 'wanted me', 'missed me', 'hug', 'loved', 'kind', 'checked in', 'reached out', 'thank'], dontbelong: ['invited', 'party', 'friend', 'welcomed', 'included'], love: ['hug', 'kind', 'thank', 'missed me'] };
  var PID_TRUTH = { realme: 'Proof that people do like you', dontbelong: 'Proof that you belong', love: 'Proof that you’re easy to love' };
  function ppLearn(q) {
    q = String(q || '').trim(); if (q.length < 5) return;
    var pat = rd(PP_PAT) || {}; pat.roots = pat.roots || {}; pat.pid = pat.pid || {}; pat.n = (pat.n || 0) + 1;
    var low = q.toLowerCase().replace(/[’‘]/g, "'");
    Object.keys(FIND_KEYS).forEach(function (k) { if (FIND_KEYS[k].some(function (w) { return low.indexOf(w) >= 0; })) pat.roots[k] = (pat.roots[k] || 0) + 1; });
    var pid = pidForText(low); if (pid) pat.pid[pid] = (pat.pid[pid] || 0) + 1;
    wr(PP_PAT, pat);
  }
  function ppLearnRoot(k) { var pat = rd(PP_PAT) || {}; pat.roots = pat.roots || {}; pat.roots[k] = (pat.roots[k] || 0) + 1; wr(PP_PAT, pat); }
  function ppPersonal() {
    var pat = rd(PP_PAT) || {}, pidN = pat.pid || {}, out = [], seen = {};
    var d = pdData(), fq = d.freq || {}, core = [];
    Object.keys(PD_TEXT).forEach(function (cid) { PD_TEXT[cid].forEach(function (b, i) { if (fq[cid + '-' + i] === 'all') core.push(b); }); });
    (d.ownBeliefs || []).forEach(function (x) { if (x && x.b) core.push(x.b); });
    // what they search for most comes first, then their core beliefs
    Object.keys(pidN).sort(function (a, b) { return pidN[b] - pidN[a]; }).forEach(function (pid) {
      var b = core.filter(function (x) { return pidForText(x) === pid; })[0] || null, label = PID_LABEL[pid] || b; if (!label || seen[pid]) return; seen[pid] = 1;
      out.push({ key: 'p:' + pid, pid: pid, belief: b, label: label.replace(/'/g, '’'), w: pidN[pid] + 10 });
    });
    core.forEach(function (b) { var pid = pidForText(b) || b; if (seen[pid]) return; seen[pid] = 1; out.push({ key: 'b:' + b, pid: pidForText(b), belief: b, label: b.replace(/'/g, '’'), w: 1 }); });
    return out.slice(0, 4).map(function (it, i) { it.root = f5For(it.belief || '') || F5_BY_PROG[it.pid] || ''; it.c = PP_COLS[i % PP_COLS.length]; return it; });
  }
  function ppScoreItem(e, it) {
    var sc = 0;
    if (it.belief && isFor(e, it.belief)) sc += 3;
    if (it.pid && evPids(e)[it.pid]) sc += 3;
    if (it.pid && PID_MORE[it.pid]) { var tl = String(e.text || '').toLowerCase(); if (PID_MORE[it.pid].some(function (w) { return tl.indexOf(w) >= 0; })) sc += 2; }
    if (it.root && (e.f5 === it.root || isFor(e, f5RootText(it.root)))) sc += 1;
    return sc;
  }
  function f5RootText(k) { var r = F5_ROOTS.filter(function (x) { return x[0] === k; })[0]; return r ? r[1] : ''; }
  function proofScore(e, roots, extra, words) {
    var t = String(e.text || '').toLowerCase(), sc = 0;
    roots.forEach(function (k) { if (e.f5 === k || isFor(e, f5RootText(k)) || (FIND_KEYS[k] || []).some(function (w) { return t.indexOf(w) >= 0; })) sc += 2; });
    if (extra.indexOf('anyway') >= 0 && FIND_ANYWAY.test(t)) sc += 3;
    if (extra.indexOf('trust') >= 0 && (FIND_TRUST.test(t) || e.hunt === 's5')) sc += 3;
    words.forEach(function (w) { if (t.indexOf(w) >= 0) sc += 1; });
    return sc;
  }
  function findProof(all, st) {
    if (st.item) {
      var li = all.map(function (e) { return { e: e, sc: ppScoreItem(e, st.item) }; }).filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc || (evAt(b.e) || 0) - (evAt(a.e) || 0); }).map(function (x) { return x.e; });
      var tr = truthFor(st.item.belief || st.item.label);
      if (st.item.key.indexOf('p:') === 0 && PID_TRUTH[st.item.pid]) return { list: li, title: PID_TRUTH[st.item.pid] };
      return { list: li, title: tr && tr !== 'That’s not the whole truth' ? 'Proof that ' + low1(tr) : 'Proof that “' + st.item.label + '” isn’t true' };
    }
    var q = String(st.q || '').toLowerCase().replace(/[’‘]/g, "'"), roots = st.root ? [st.root] : [], extra = [];
    if (q) {
      Object.keys(FIND_KEYS).forEach(function (k) { if (FIND_KEYS[k].some(function (w) { return q.indexOf(w) >= 0; }) && roots.indexOf(k) < 0) roots.push(k); });
      if (/told me|said|warned|shouldn|should not|don't think|dont think|doubt|won't be|wouldn't be/.test(q)) { extra.push('anyway'); if (roots.indexOf('capable') < 0) roots.push('capable'); }
      if (/trust|should|shouldn|decide|decision|gut|not sure|unsure/.test(q)) extra.push('trust');
    }
    var words = q ? q.split(/[^a-z']+/).filter(function (w) { return w.length > 3 && FIND_STOP.indexOf(w) < 0; }) : [];
    var list = all.map(function (e) { return { e: e, sc: proofScore(e, roots, extra, words) }; }).filter(function (x) { return x.sc > 0; })
      .sort(function (a, b) { return b.sc - a.sc || (evAt(b.e) || 0) - (evAt(a.e) || 0); }).map(function (x) { return x.e; });
    var parts = roots.map(function (k) { var f = PP_FIND.filter(function (x) { return x.k === k; })[0]; return f ? f.t : ''; }).filter(Boolean);
    if (extra.indexOf('anyway') >= 0) parts.push('the times you did it anyway');
    if (extra.indexOf('trust') >= 0) parts.push('the times you trusted yourself');
    var title = parts.length ? 'Proof ' + (parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0]) : 'Proof that matches';
    return { list: list, title: title.charAt(0).toUpperCase() + title.slice(1) };
  }
  var openF5 = {}, PP_NEED = 4;
  // Every time a belief comes up, it takes 4 pieces of proof to outweigh it. The belief itself (from the audit) counts as the
  // first time; each "it came up again" adds another 4 to collect. Proof is matched to each time in order, oldest first.
  function ppTrigs(b) { return ((pdData().triggers || []).filter(function (t) { return t.b === b; })).map(function (t) { return t.at; }).sort(); }
  function ppState(b) {
    var occ = [0].concat(ppTrigs(b)), pr = proofFor(b).map(function (e) { return evAt(e) || 0; }).sort(function (a, c) { return a - c; }), used = 0, done = 0, have = 0, active = null;
    var left = pr.slice();
    occ.forEach(function (at, i) {
      var got = 0; for (var j = 0; j < left.length && got < PP_NEED; j++) { if (left[j] >= at) { left.splice(j, 1); j--; got++; } }
      used += got; if (got >= PP_NEED) done++; else if (!active) active = { at: at, have: got, n: i };
    });
    return { occ: occ.length, again: occ.length - 1, done: done, used: used, need: occ.length * PP_NEED, total: pr.length, active: active };
  }
  function ppComeUp(b) { var d = pdData(); d.triggers = d.triggers || []; d.triggers.push({ b: b, at: Date.now() }); wr(PD, d); try { window.dispatchEvent(new Event('bt-pd-changed')); } catch (e) {} }
  // which of their beliefs a feeling points at ("I feel lazy" → "If I rest, I'm lazy"), adding it to their list if it's not there
  function ppBeliefForPid(pid) {
    var b = myBeliefs().filter(function (x) { return pidForText(x) === pid; })[0]; if (b) return b;
    var lab = PID_LABEL[pid]; if (!lab) return null;
    var d = pdData(); d.ownBeliefs = d.ownBeliefs || []; if (!d.ownBeliefs.some(function (x) { return x.b === lab; })) { d.ownBeliefs.push({ b: lab, at: Date.now() }); wr(PD, d); }
    return lab;
  }
  // the Fierce 5 with filling bars, used to pick a belief (Disprove it). Same look as the See the proof tab.
  function ppF5Pick(mine, openMap, cur, onPick, redraw) {
    var wrap = h('div', { class: 'pp5' });
    BOX_F5.forEach(function (f) {
      var bs = mine.filter(function (b) { var r = f5For(b); if (!BOX_F5.some(function (x) { return x.k === r; })) r = 'worthy'; return r === f.k; });
      if (!bs.length) return;
      var sum = 0, uniq = {}; bs.forEach(function (b) { var st0 = ppState(b); sum += st0.used / Math.max(1, st0.need); proofFor(b).forEach(function (e) { uniq[e.id] = 1; }); });
      var tot = Object.keys(uniq).length, pc = Math.round(sum / bs.length * 100), on = !!openMap[f.k] || bs.indexOf(cur) >= 0;
      var card = h('div', { class: 'pp5-c' + (on ? ' open' : ''), style: '--c:' + f.c });
      card.appendChild(h('button', { class: 'pp5-h', type: 'button', 'aria-expanded': on ? 'true' : 'false', onclick: function () { openMap[f.k] = !on; redraw(); } }, [
        h('span', { class: 'pp5-top' }, [h('b', { text: '“' + f.name + '”' }), h('span', { class: 'pp5-n', text: pc >= 100 ? '⚖️ outweighed' : pc + '%' })]),
        h('span', { class: 'pp5-bar', role: 'img', 'aria-label': pc + '% outweighed' }, [h('i', { style: 'width:' + Math.min(100, pc) + '%' })]),
        h('span', { class: 'pp5-sub', text: bs.length + (bs.length === 1 ? ' belief' : ' beliefs') + ' · ' + tot + (tot === 1 ? ' piece' : ' pieces') + ' of proof' + (on ? '' : ' · tap to open') })]));
      if (on) card.appendChild(h('div', { class: 'pp5-in', role: 'radiogroup', 'aria-label': f.name }, bs.map(function (b) {
        var st = ppState(b), ac = st.active, bp = ac ? Math.round(ac.have / PP_NEED * 100) : 100, sel = b === cur;
        return h('button', { class: 'pp5-b pp5-pick' + (sel ? ' sel' : ''), type: 'button', role: 'radio', 'aria-checked': sel ? 'true' : 'false', onclick: function () { onPick(b); } }, [h('span', { class: 'pp5-bh' }, [
          h('span', { class: 'pp5-bt' }, [h('span', { class: 'pp5-radio', 'aria-hidden': 'true' }), h('span', { text: '“' + b + '”' }), st.again ? h('em', { class: 'ag', text: 'came up ' + st.again + '×' }) : null]),
          h('span', { class: 'pp5-bar sm' }, [h('i', { style: 'width:' + bp + '%' })]),
          h('span', { class: 'pp5-sub', text: ac ? ac.have + ' of 4 to outweigh it' + (ac.n ? ' (it came up again)' : '') : '⚖️ Outweighed · ' + st.total + ' pieces of proof' })])]);
      })));
      wrap.appendChild(card);
    });
    return wrap;
  }
  function PP_GROOVE() { return h('div', { class: 'pp-groove' }, [h('span', { class: 'pp-groove-ic', 'aria-hidden': 'true', text: '🛤️' }), h('p', null, [h('b', { text: 'Remember the well-worn groove. ' }), 'That old belief is a path you’ve walked so many times it runs on autopilot. Every piece of proof you add is a step on the new path. The more proof that outweighs the old belief, the more automatic the new path becomes, and the old one shrivels, bit by bit.'])]); }
  function ppExample() { return h('details', { class: 'pp-ex' }, [h('summary', null, [h('b', { text: 'See an example' })]), h('div', { class: 'pp-ex-b' }, [h('b', { text: '“I’m not good enough”' }), h('div', { class: 'pp-ex-c' }, [h('div', { class: 'old' }, [h('span', { text: 'The old proof' }), h('ul', null, ['I didn’t finish uni', 'I got passed over for that promotion', 'I was always told I could do better', 'Everyone on Instagram seems further ahead'].map(function (t) { return h('li', { text: t }); }))]), h('div', { class: 'new' }, [h('span', { text: 'The new proof' }), h('ul', null, ['My best friend comes to me first when things go wrong', 'I taught myself a whole new skill this year', 'I got through the hardest year of my life', 'A client said I changed how they see themselves', 'I held a boundary last week and it felt good', 'I’m doing this work right now'].map(function (t) { return h('li', { text: t }); }))])]), h('p', { class: 'bt-sub', text: 'See how the new side is already heavier? The old proof is real, but it was never the whole story.' })])]); }
  function pp41Box() {
    var sc = h('div', { class: 'pp41' }); sc.innerHTML = pp41Svg();
    return h('div', { class: 'pp41-w' }, [sc, h('p', { class: 'pp41-t' }, [h('b', { text: 'It takes 4 to 1, every time. ' }), 'Your brain gives a “not good enough” moment about four times the weight of a good one. So every time a belief comes up, you need 4 pieces of proof to outweigh it. Felt it again today? That’s another 4.']), PP_GROOVE()]);
  }
  // the "it came up again" box: everything they've already proven, then 4 new ones
  function ppAddFour(bs, onDone, trig) {
    var B = [].concat(bs).filter(Boolean), b = B[0], seen = {}, pr = [];
    B.forEach(function (x) { proofFor(x).forEach(function (e) { if (!seen[e.id]) { seen[e.id] = 1; pr.push(e); } }); });
    pr.sort(function (a, c) { return (evAt(c) || 0) - (evAt(a) || 0); });
    var truths = B.map(truthFor), truth = truths[0];
    var box = h('section', { class: 'pp4', style: '--c:' + boxF5(f5For(b) || 'worthy').c });
    box.appendChild(h('span', { class: 'bt-wins-k', text: trig ? 'It came up again' : 'Outweigh it' }));
    if (B.length === 1) {
      var st = ppState(b);
      box.appendChild(flipEl(b, true));
      box.appendChild(h('span', { class: 'pp5-bar' }, [h('i', { style: 'width:' + (trig ? 0 : st.active ? Math.round(st.active.have / PP_NEED * 100) : 100) + '%' })]));
      box.appendChild(h('p', { class: 'pp4-lead', text: (st.again ? 'It’s come up ' + (st.again + (trig ? 1 : 0)) + ' times now. ' : '') + 'It takes 4 to outweigh it, every time it comes up.' }));
    } else {
      box.appendChild(h('h3', { text: B.length + ' beliefs at once' }));
      box.appendChild(h('div', { class: 'pp4-multi' }, B.map(function (x) { var st = ppState(x); return h('div', { class: 'pp4-mb', style: '--c:' + boxF5(f5For(x) || 'worthy').c }, [h('b', { text: '“' + x + '”' }), h('span', { class: 'pp5-bar sm' }, [h('i', { style: 'width:' + (trig ? 0 : st.active ? Math.round(st.active.have / PP_NEED * 100) : 100) + '%' })])]); })));
      box.appendChild(h('p', { class: 'pp4-lead', text: 'Every piece of proof you add counts for all ' + B.length + '.' }));
    }
    box.appendChild(h('p', { class: 'bt-sub pp4-have', text: pr.length ? 'You’ve already shown it isn’t true ' + pr.length + (pr.length === 1 ? ' time' : ' times') + '. It’s all in your proof folders.' : 'Nothing saved for this yet. That’s okay. Start now.' }));
    box.appendChild(h('p', { class: 'pp4-now' }, [h('b', { text: 'Now add 4 more to keep outweighing it. ' }), (B.length === 1 ? 'Proof that “' + truth + '”' : 'Proof that ' + truths.slice(0, 3).map(function (t) { return '“' + t + '”'; }).join(', ')) + ', recent if you can.']));
    var ins = [0, 1, 2, 3].map(function (i) { return h('input', { class: 'bt-in', placeholder: (i + 1) + '. ' + ['Something I did this week…', 'Something someone said or noticed…', 'A time I showed up anyway…', 'A small thing that counts…'][i], 'aria-label': 'Proof ' + (i + 1) }); });
    var meter = h('div', { class: 'pp4-m', 'aria-live': 'polite' });
    var upd = function () { var n = ins.filter(function (x) { return tx(x.value); }).length; meter.innerHTML = ''; meter.appendChild(h('span', { class: 'pp4-dots' }, [0, 1, 2, 3].map(function (i) { return h('i', { class: i < n ? 'on' : '' }); }))); meter.appendChild(h('span', { text: n >= 4 ? '⚖️ That outweighs it!' : n + ' of 4' })); };
    ins.forEach(function (x) { x.addEventListener('input', upd); }); upd();
    // more than one belief: each piece of proof shows which ones it counts for. Untick any it doesn't fit.
    var rowFor = ins.map(function () { var o = {}; B.forEach(function (x) { o[x] = true; }); return o; });
    var rowEls = ins.map(function (inp, i) {
      var chips = h('div', { class: 'pp4-for', role: 'group', 'aria-label': 'Proof ' + (i + 1) + ' counts for' });
      var drawChips = function () { chips.innerHTML = ''; chips.hidden = !tx(inp.value); chips.appendChild(h('span', { class: 'pp4-for-k', text: 'Counts for:' })); var extra = tx(inp.value) ? ppSuggest(inp.value).filter(function (y) { return B.indexOf(y) < 0; }).slice(0, 2) : []; B.concat(extra).forEach(function (x) { if (rowFor[i][x] == null) rowFor[i][x] = false; var on = !!rowFor[i][x]; chips.appendChild(h('button', { class: 'pp4-fc' + (on ? ' on' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', style: '--c:' + boxF5(f5For(x) || 'worthy').c, onclick: function () { rowFor[i][x] = !on; if (!Object.keys(rowFor[i]).some(function (y) { return rowFor[i][y]; })) rowFor[i][x] = true; drawChips(); } }, [h('span', { 'aria-hidden': 'true', text: on ? '✓ ' : '+ ' }), '“' + x + '”'])); }); };
      inp.addEventListener('input', drawChips); drawChips();
      return h('div', { class: 'pp4-row' }, [inp, chips]);
    });
    box.appendChild(h('p', { class: 'bt-sub pp4-tip', text: (B.length > 1 ? 'Each one counts for every belief you ticked. ' : '') + 'Under each line you’ll see what it counts for, plus any other beliefs I think it fits. Tick or untick so it lands where it belongs.' }));
    box.appendChild(h('div', { class: 'pp4-ins' }, rowEls)); box.appendChild(meter);
    box.appendChild(h('button', { class: 'bt-btn lime', type: 'button', text: 'Add my proof', onclick: function () {
      var rowsB = [], rows = []; ins.forEach(function (x, i) { var v = tx(x.value); if (v) { rows.push(v); rowsB.push(Object.keys(rowFor[i]).filter(function (y) { return rowFor[i][y]; })); } }); if (!rows.length) { ins[0].focus(); return; }
      if (trig) { var dt = pdData(); dt.triggers = dt.triggers || []; B.forEach(function (x) { dt.triggers.push({ b: x, at: Date.now() - 50 }); }); wr(PD, dt); }
      var d = pdData(), base = Date.now(); d.evidence = d.evidence || [];
      rows.forEach(function (t, i) { var ab = autoBeliefs(t, 'proof', truths); d.evidence.unshift({ id: String(base - i), date: new Date(base).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }), text: t, win: true, spark: 'proof', beliefs: ab.beliefs, belief: ab.beliefs[0] || null, proves: ab.proves, mine: rowsB[i].length ? rowsB[i] : B.slice(), picked: true, disprove: rowsB[i][0] || b }); });
      wr(PD, d); try { sparkleBurst(box); } catch (e) {}
      APP.toast(rows.length >= 4 ? (B.length > 1 ? 'Outweighed, all ' + B.length + ' of them.' : 'Outweighed. “' + b + '” doesn’t get the last word.') : rows.length + ' added' + (B.length > 1 ? ' to all ' + B.length : '') + '. ' + (4 - rows.length) + ' more to outweigh it.');
      try { window.dispatchEvent(new Event('bt-pd-changed')); } catch (e) {} if (onDone) onDone();
    } }));
    return box;
  }

  // one dark marble ("not good enough") balanced by four gold stars
  function pp41Svg() {
    var star = function (x, y) { return '<path d="M' + x + ' ' + (y - 9) + ' l2.6 5.6 6.1.7 -4.5 4.2 1.2 6 -5.4 -3 -5.4 3 1.2 -6 -4.5 -4.2 6.1 -.7z" fill="#F2B705" stroke="#4E0C08" stroke-width="1.4" stroke-linejoin="round"/>'; };
    return '<svg viewBox="0 0 300 130" role="img" aria-label="A balanced scale: one piece of not-good-enough on one side, four pieces of proof on the other">'
      + '<path d="M138 120 L150 92 L162 120 Z" fill="#E9C9E8" stroke="#4E0C08" stroke-width="2.4" stroke-linejoin="round"/><rect x="40" y="88" width="220" height="6" rx="3" fill="#4E0C08"/>'
      + '<path d="M70 88 L60 62 M70 88 L80 62 M230 88 L214 62 M230 88 L246 62" stroke="#4E0C08" stroke-width="1.6"/><path d="M48 62 h44 q-4 12 -22 12 q-18 0 -22 -12z M200 62 h60 q-4 12 -30 12 q-26 0 -30 -12z" fill="#FFF4EE" stroke="#4E0C08" stroke-width="2"/>'
      + '<circle cx="70" cy="52" r="10" fill="#4A3A38" stroke="#1F1412" stroke-width="2"/>' + star(212, 54) + star(228, 54) + star(244, 54) + star(228, 38)
      + '<text x="70" y="22" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="15" fill="#4A3A38">1 “not enough”</text><text x="228" y="16" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="15" fill="#A8231F">4 pieces of proof</text>'
      + '<text x="150" y="80" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="700" font-size="20" fill="#4E0C08">=</text></svg>';
  }
  function ProofView(root) {
    // same look as the other resources (Breaking Out of Your Box, the What If Workout): light page, header, three steps
    root.classList.add('bt-light');
    var wrap = h('div', { class: 'bt-wrap bt-pp' }, [PP_FROM_BOX ? h('a', { class: 'bt-back', href: '#BreakingOut', onclick: function (e) { e.preventDefault(); PP_FROM_BOX = false; APP.go('BreakingOut.dc.html'); }, text: '← Back to Breaking Out of Your Box' }) : back('Back to Breakthrough', '#Dashboard')]);
    root.appendChild(wrap);
    var ic = emblem('proof'); ic.classList.add('bt-rh-ic');
    wrap.appendChild(h('header', { class: 'bt-rh' }, [h('div', { class: 'bt-rh-k' }, [ic, h('span', { text: 'Breakthrough Program · resource' })]),
      h('h1', { text: 'Your Proof Portfolio' }), h('p', { class: 'bt-rh-tag', text: 'The proof was always there.' }),
      h('p', { class: 'bt-rh-lead', text: 'This is where you train your brain to find the good, on purpose, and to believe in you.' })]));
    var stepsEl = h('div', { class: 'bt-rsteps' });
    PP_STEPS.forEach(function (st, i) {
      var art = h('span', { class: 'bt-rs-art', 'aria-hidden': 'true' }); art.innerHTML = st[3];
      var lockd = st[0] === 'beliefs' && !l2Open();
      stepsEl.appendChild(h('button', { class: 'bt-rs' + (lockd ? ' locked' : ''), type: 'button', onclick: function () { if (!tabsEl) return; ptab = proofTabState = st[0]; showTab(); try { tabsEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} } },
        [h('span', { class: 'bt-rs-h' }, [h('b', { text: lockd ? '🔒' : String(i + 1) }), h('span', { text: st[1] })]), art, h('span', { class: 'bt-rs-t', text: st[2] }), lockd ? h('span', { class: 'bt-rs-lock', text: 'Unlocks once you’ve picked your beliefs in Breaking Out of Your Box' }) : null]));
    });
    wrap.appendChild(stepsEl);
    // why, with a little drawing for each idea: open until she closes it herself, then it stays how she left it
    var whyMin = null; try { whyMin = localStorage.getItem('bt-pp-why-min'); } catch (e) {}
    var whyOpen = whyMin === null ? !huntItems().length : whyMin !== '1';
    var why = h('details', { class: 'bt-card2 bt-pp-why', open: whyOpen ? 'open' : null }, [h('summary', null, [h('h2', { text: 'Why we collect proof' }), h('span', { class: 'bt-pp-whyt', 'aria-hidden': 'true' })]),
      whyRow('velcro', h('p', { text: 'Your brain has a negativity bias. It’s wired to notice what went wrong, because back in the day, missing a threat could kill you. Missing a win never did. So the bad stuff sticks like velcro and the good stuff slides off like teflon.' })),
      whyRow('confirm', h('p', { text: 'Then there’s confirmation bias. Once you believe something, like “I’m not good enough”, your brain goes looking for evidence that it’s true. And it always finds some, because it’s ignoring everything that says otherwise.' })),
      whyRow('ras', h('p', { text: 'That’s where your reticular activating system (your RAS) comes in. It’s the filter that decides what you notice out of the millions of things happening around you. Right now it’s been trained to find proof for your old beliefs.' })),
      whyRow('scales', h('p', null, [h('b', { text: 'This portfolio retrains it. ' }), 'Every time you write down a win, a compliment, a thing you nailed, you’re teaching your RAS to look for the good stuff instead. And every piece is evidence that the old belief is outdated and simply not true. Enough proof, and the scales tip.'])),
      h('div', { class: 'bt-pp-howuse' }, [h('span', { class: 'hand', text: 'How to use it' }),
        h('p', { text: 'Whenever you don’t feel good enough, worthy, loved, safe or capable, go to See the proof and tell me how you’re feeling, in your own words or by tapping one of the Fierce 5. I’ll show you the proof you already have and help you add 4 more.' }),
        h('p', { text: 'The more proof you add from your past, and the more you keep adding as you go through life, the more you retrain your brain to believe in you, instead of believing it’s right to stop you. That’s how you become confident and empowered: one piece of proof at a time.' })]),
      h('div', { class: 'pp-why41' }, [h('span', { class: 'hand', text: 'Outweigh your old beliefs' }), pp41Box(), ppExample()]),
      h('p', { class: 'bt-pw-tiny', text: 'Tiny counts. One a day is plenty.' })]);
    why.addEventListener('toggle', function () { try { localStorage.setItem('bt-pp-why-min', why.open ? '0' : '1'); } catch (e) {} });
    why.addEventListener('toggle', function () { wr('bt-pp-why', why.open ? 'open' : 'closed'); wr('bt-pp-seen', 1); });
    if (proofLocked()) { wrap.appendChild(why); var f0 = findLesson(PROOF_LESSON); wrap.appendChild(h('div', { class: 'bt-card2' }, [h('p', { text: 'Your proof portfolio opens after the Proof Portfolio lesson.' }), f0 ? h('a', { class: 'bt-btn lime', href: lessonHref(f0.l), text: 'Go to the lesson →' }) : null])); return; }
    wr('bt-pp-seen', 1);
    // three tabs: My proof (add, calendar, find + everything), Lifetime proof (why + the brain-dump game), My old beliefs (after Breaking Out of Your Box)
    // until they finish the lifetime proof game it opens on that tab; after that, always on My proof
    // which tab it opens on: from the course (the lesson's next button or the course page) always Dig it up;
    // from Home, Resources or anywhere else, Collect. Staying on this page keeps whatever tab they were on.
    var ptab;
    if (proofTabNext) { ptab = proofTabNext; proofTabNext = null; }
    else if (!/^Proof/.test(curRoute || '')) ptab = /^(Lesson|Course)/.test(curRoute || '') ? 'life' : 'mine';
    else ptab = proofTabState || 'mine';
    proofTabState = ptab;
    var tabsEl = h('div', { class: 'bt-pp-tabs', role: 'tablist', 'aria-label': 'Proof portfolio' });
    var paneMine = h('div', { class: 'bt-pp-pane' }), paneLife = h('div', { class: 'bt-pp-pane' }), paneBel = h('div', { class: 'bt-pp-pane' });
    function showTab() {
      tabsEl.innerHTML = '';
      [['life', '1', 'Dig it up'], ['mine', '2', 'Add the proof'], ['beliefs', '3', 'See the proof']].forEach(function (t) {
        var on = ptab === t[0];
        tabsEl.appendChild(h('button', { class: 'bt-pp-tab' + (on ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': on ? 'true' : 'false', onclick: function () { ptab = proofTabState = t[0]; showTab(); } }, [h('span', { class: 'bt-pp-tn', text: t[1] }), t[2]]));
      });
      paneMine.hidden = ptab !== 'mine'; paneLife.hidden = ptab !== 'life'; paneBel.hidden = ptab !== 'beliefs';
    }
    wrap.appendChild(why); wrap.appendChild(tabsEl); wrap.appendChild(paneLife); wrap.appendChild(paneMine); wrap.appendChild(paneBel);
    paneLife.appendChild(proofHunt());
    paneMine.appendChild(proofHome(true, true, true));
    var cal = h('section', { class: 'bt-card2 bt-pp-cal', id: 'pp-cal' }), finder = h('section', { class: 'bt-card2 bt-pp-find', id: 'pp-find' }), feed = h('section', { class: 'bt-card2 bt-pp-feed', id: 'pp-feed' });
    var l2 = h('section', { class: 'bt-card2 bt-pp-flips', id: 'pp-flips' });
    paneMine.appendChild(cal);
    // 3 · See the proof: your old beliefs + the 4 to 1 at the top, then "how do you feel?" → it came up again, then everything
    finder.hidden = true; finder.id = 'pp-find-old';
    var see = h('section', { class: 'bt-card2 pp-see', id: 'pp-find' }), seeRes = h('div', { class: 'pp-see-res', 'aria-live': 'polite' }), seeBody = h('div', { class: 'pp-see-b' }), seeT = null, seeCur = null, seeSel = [];
    var seeIn = h('input', { class: 'bt-in bt-pp-q', type: 'search', placeholder: 'e.g. I feel so lazy today', 'aria-label': 'How are you feeling? Tell me and I’ll find the belief and your proof' });
    see.appendChild(h('span', { class: 'bt-wins-k', text: 'Your proof, on tap' }));
    see.appendChild(h('h2', { text: 'How are you feeling right now? What proof do you need to see?' }));
    see.appendChild(h('p', { class: 'bt-sub', text: 'Type it how you’d say it and I’ll find the beliefs behind it, or tap one of the Fierce 5. Then tick what feels true, see the proof you already have, and add 4 more to outweigh it.' }));
    var seeF5 = h('div', { class: 'pp-f5b', role: 'group', 'aria-label': 'Or start from one of the Fierce 5' }), seeF5k = null;
    var drawF5b = function () { seeF5.innerHTML = ''; seeF5.appendChild(h('span', { class: 'bt-sub', text: 'Or tap the one that’s loudest:' })); BOX_F5.forEach(function (f) { var on = seeF5k === f.k; seeF5.appendChild(h('button', { class: 'pp-f5b-i' + (on ? ' on' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', style: '--c:' + f.c, onclick: function () { seeIn.value = ''; seeF5k = on ? null : f.k; seeSel = []; drawF5b(); if (seeF5k) seeShow(seeGroup(f.k), false); else { seeRes.innerHTML = ''; seeBody.innerHTML = ''; } } }, [f.name.replace(/^I’m /, '')])); }); };
    var seeGroup = function (k) { var mine = myBeliefs(), out = mine.filter(function (b) { var r = f5For(b); if (!BOX_F5.some(function (x) { return x.k === r; })) r = 'worthy'; return r === k; }).map(function (b) { return { b: b, sc: 1 }; }); var root = boxF5(k).name, nrm = function (t) { return String(t).replace(/[’‘]/g, "'").toLowerCase(); }; if (!out.some(function (x) { return nrm(x.b) === nrm(root); })) out.unshift({ b: root, sc: 1, root: true }); else out.sort(function (a, b) { return (nrm(b.b) === nrm(root)) - (nrm(a.b) === nrm(root)); }); return out; };
    see.appendChild(seeIn); see.appendChild(seeF5); see.appendChild(seeRes); see.appendChild(seeBody);
    var seeMatches = function (q) {
      var mine = myBeliefs(), ql = q.toLowerCase().replace(/[’‘]/g, "'"), hits = [];
      try { boxBeliefsFor([], q).forEach(function (x) { if (mine.indexOf(x.b) >= 0) hits.push({ b: x.b, sc: x.sc + (x.core ? 1 : 0) }); }); } catch (e) {}
      FEEL_PID.forEach(function (f) { if (!f[0].test(ql)) return; mine.forEach(function (b) { if (pidForText(b) === f[1]) { var o = hits.filter(function (x) { return x.b === b; })[0]; if (o) o.sc += 5; else hits.push({ b: b, sc: 5 }); } }); if (!hits.length && PID_LABEL[f[1]]) hits.push({ b: PID_LABEL[f[1]], pid: f[1], sc: 4 }); });
      mine.forEach(function (b) { if (b.toLowerCase().indexOf(ql) >= 0 && !hits.some(function (x) { return x.b === b; })) hits.push({ b: b, sc: 2 }); });
      return hits.sort(function (a, b) { return b.sc - a.sc; }).slice(0, 4);
    };
    function seeOpen(b, trig) {
      seeIn.value = ''; seeF5k = f5For(b) || 'worthy'; drawF5b(); seeSel = [b];
      var g = seeGroup(seeF5k); if (!g.some(function (x) { return x.b === b; })) g.unshift({ b: b, sc: 1 });
      seeShow(g, false);
      if (ptab !== 'beliefs') { ptab = proofTabState = 'beliefs'; showTab(); }
      try { see.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
    }

    // the possible beliefs, as tick boxes; ticking opens "it came up again" for all the ticked ones
    var seeLast = [], seeAuto = false;
    function seeShow(hits, autoTick) {
      seeLast = hits; seeAuto = autoTick; seeRes.innerHTML = '';
      seeSel = seeSel.filter(function (b) { return hits.some(function (x) { return x.b === b; }); });
      if (autoTick && !seeSel.length && hits.length) { if (hits[0].pid) ppBeliefForPid(hits[0].pid); seeSel = [hits[0].b]; }
      seeRes.appendChild(h('p', { class: 'pp-tick-h', text: 'Tick all that feel true right now' }));
      seeRes.appendChild(h('span', { class: 'bt-sub', text: 'Your proof will count for every one you tick.' }));
      hits.forEach(function (x) { var st = ppState(x.b), on = seeSel.indexOf(x.b) >= 0; seeRes.appendChild(h('button', { class: 'bt-dis-fhit chk' + (on ? ' on' : ''), type: 'button', role: 'checkbox', 'aria-checked': on ? 'true' : 'false', style: '--c:' + boxF5(f5For(x.b) || 'worthy').c, onclick: function () { if (x.pid) ppBeliefForPid(x.pid); if (x.root) { var d0 = pdData(); d0.ownBeliefs = d0.ownBeliefs || []; if (myBeliefs().indexOf(x.b) < 0) { d0.ownBeliefs.push({ b: x.b, at: Date.now() }); wr(PD, d0); } } if (on) seeSel = seeSel.filter(function (y) { return y !== x.b; }); else seeSel.push(x.b); seeShow(seeLast, false); } }, [h('span', { class: 'pp-chk', 'aria-hidden': 'true', text: on ? '✓' : '' }), h('span', { class: 'pp-chk-t' }, [h('b', { text: '“' + x.b + '”' }), h('span', { text: boxF5(f5For(x.b) || 'worthy').name + ' · ' + st.total + (st.total === 1 ? ' piece' : ' pieces') + ' of proof so far' })])])); });
      if (hits.length > 1 && seeSel.length && seeSel.length < hits.length) seeRes.appendChild(h('p', { class: 'pp-more', text: '☝️ More than one feel true? Tick them too. One lot of proof outweighs them all.' }));
      seeBody.innerHTML = ''; seeCur = seeSel[0] || null;
      if (seeSel.length) seeBody.appendChild(ppAddFour(seeSel.slice(), function () { seeCur = null; seeSel = []; seeF5k = null; drawF5b(); seeBody.innerHTML = ''; seeIn.value = ''; seeRes.innerHTML = ''; drawFlips(); drawFeed(); }, true));
    }
    var seeRun = function () {
      var q = tx(seeIn.value);
      if (q.length < 3) { if (!seeF5k) { seeRes.innerHTML = ''; seeBody.innerHTML = ''; seeCur = null; seeSel = []; } return; }
      seeF5k = null; drawF5b();
      var hits = seeMatches(q);
      // proof that has those words in it ("husband", "work", "my body")
      var ws = q.toLowerCase().replace(/[’‘]/g, "'").split(/[^a-z']+/).filter(function (w) { return w.length > 2 && ['the', 'and', 'that', 'feel', 'like', 'proof', 'about', 'with', 'for', 'me', 'my', 'i\'m', 'im'].indexOf(w) < 0; });
      var txt = ws.length ? evidence().filter(function (e) { var t = ' ' + String(e.text || '').toLowerCase().replace(/[’‘]/g, "'") + ' '; return ws.every(function (w) { return t.indexOf(w) >= 0 || (w.length > 4 && t.indexOf(w.slice(0, -1)) >= 0); }); }).sort(function (a, b) { return (evAt(b) || 0) - (evAt(a) || 0); }) : [];
      var textBox = txt.length ? h('div', { class: 'pp-txthits' }, [h('p', { class: 'pp-tick-h', text: txt.length + (txt.length === 1 ? ' piece' : ' pieces') + ' of proof about “' + ws.join(' ') + '”' }), winList(txt.slice(0, 8)), txt.length > 8 ? h('button', { class: 'bt-wins-link', type: 'button', text: 'See all ' + txt.length + ' →', onclick: function () { pfQ = ws.join(' '); pfOpen = null; drawFeed(); try { feed.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) {} } }) : null]) : null;
      if (!hits.length) { seeRes.innerHTML = ''; seeBody.innerHTML = ''; if (textBox) seeRes.appendChild(textBox); else seeRes.appendChild(h('p', { class: 'bt-sub', text: 'I can’t match that to a belief or any proof yet. Try how it makes you feel (lazy, not good enough, too much, a burden), or tap one of the Fierce 5 above.' })); return; }
      seeShow(hits, true);
      if (textBox) seeRes.insertBefore(textBox, seeRes.firstChild);
    };
    drawF5b();
    seeIn.addEventListener('input', function () { clearTimeout(seeT); seeT = setTimeout(seeRun, 450); });
    var note = h('details', { class: 'bt-card2 pp-note' }, [h('summary', null, [h('span', { class: 'bt-wins-k', text: 'A note from Sav' }), h('b', { text: 'So… what now?' })]),
      h('p', { text: 'First of all, take a breath. If you’ve just worked your way through Breaking Out of Your Box, there’s a good chance you’ve had a few “holy shit” moments. Maybe some of the things you’ve spent years criticising yourself for aren’t personality flaws at all. They’re protective programs.' }),
      h('p', { text: 'You don’t need to dismantle every limiting belief by Tuesday. They weren’t built overnight, so they won’t disappear overnight either. Become a detective: every time something good happens, big or tiny, drop it in here. A compliment, a win, a kind message, a boundary you held. Screenshots count too.' }),
      h('p', { text: 'And on the days the old belief gets loud, come here and read every piece of proof. Your brain isn’t telling you the truth. It’s running an old, outdated program. Just because you’ve thought something for years doesn’t make it true. It might just mean you’ve practised thinking it, and anything you’ve practised can be practised differently.' })]);
    paneMine.appendChild(h('div', { class: 'bt-row bt-pp-links' }, [h('a', { class: 'bt-btn ghost', href: '#Book', text: 'My Becoming Book' }), h('a', { class: 'bt-btn ghost', href: '#BreakingOut', onclick: function (e) { e.preventDefault(); APP.go('BreakingOut.dc.html'); }, text: 'Breaking Out of Your Box' })]));
    paneBel.appendChild(see); paneBel.appendChild(l2); paneBel.appendChild(feed);
    showTab();
    // find the proof you need right now: one tap for each of the Fierce 5, or say how you feel
    var findState = {}, findTimer = null;
    function drawFind() {
      finder.innerHTML = '';
      var all = evidence(), pat = rd(PP_PAT) || {}, rootN = pat.roots || {};
      finder.appendChild(h('span', { class: 'bt-wins-k', text: 'Your proof, on tap' }));
      finder.appendChild(h('h2', { text: 'What do you need to see right now?' }));
      var q = h('input', { class: 'bt-in bt-pp-q', type: 'search', value: findState.q, placeholder: 'e.g. someone told me I wouldn’t be good at my new job', 'aria-label': 'How are you feeling, and what proof do you need to see right now?' });
      q.addEventListener('input', function () { clearTimeout(findTimer); findTimer = setTimeout(function () { findState = { q: q.value }; drawFeed(); }, 350); });
      q.addEventListener('change', function () { ppLearn(q.value); });
      q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { ppLearn(q.value); try { feed.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) {} } });
      finder.appendChild(h('label', { class: 'bt-pp-ql' }, [h('span', { text: 'How are you feeling, and what sort of proof do you need to see right now?' }), q]));
      // made for them: the beliefs they've named in Breaking Out of Your Box + what they keep searching for
      var mine = ppPersonal();
      if (mine.length) {
        finder.appendChild(h('span', { class: 'bt-pp-sub', text: 'Made for you' }));
        finder.appendChild(h('div', { class: 'bt-pp-open mine' }, mine.map(function (it) {
          var n = all.filter(function (e) { return ppScoreItem(e, it) > 0; }).length, on = findState.item && findState.item.key === it.key;
          return h('button', { class: 'bt-pp-ob' + (on ? ' on' : ''), type: 'button', style: '--c:' + it.c, 'aria-pressed': on ? 'true' : 'false', onclick: function () { findState = on ? {} : { item: it }; drawFind(); drawFeed(); if (!on) setTimeout(function () { feed.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50); } },
            [h('span', { class: 'bt-pp-ok', text: 'Open this when you think' }), h('b', { text: '“' + it.label + '”' }), h('span', { class: 'bt-pp-on', text: n === 1 ? '1 piece of proof it’s not true' : n + ' pieces of proof it’s not true' })]);
        })));
      }
      finder.appendChild(h('span', { class: 'bt-pp-sub', text: mine.length ? 'The big five' : 'Quick access' }));
      finder.appendChild(h('div', { class: 'bt-pp-open' }, PP_FIND.slice().sort(function (x, y) { return (rootN[y.k] || 0) - (rootN[x.k] || 0); }).map(function (f) {
        var n = all.filter(function (e) { return proofScore(e, [f.k], [], []) > 0; }).length, on = findState.root === f.k;
        return h('button', { class: 'bt-pp-ob' + (on ? ' on' : ''), type: 'button', style: '--c:' + f.c, 'aria-pressed': on ? 'true' : 'false', onclick: function () { findState = on ? {} : { root: f.k }; if (!on) ppLearnRoot(f.k); drawFind(); drawFeed(); if (!on) setTimeout(function () { feed.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50); } },
          [h('span', { class: 'bt-pp-oi', 'aria-hidden': 'true', text: f.i }), h('span', { class: 'bt-pp-ok', text: 'Open this when' }), h('b', { text: 'you don’t feel ' + f.w }), h('span', { class: 'bt-pp-on', text: n === 1 ? '1 piece of proof' : n + ' pieces of proof' })]);
      })));
    }
    function drawCal() { cal.innerHTML = ''; cal.appendChild(h('h2', { text: 'Your proof calendar' })); cal.appendChild(streakCal(winStreak())); }
    var tagPick = null, feedN = 24, editEv = null, pfOpen = null, pfQ = '', pfOne = false, pfIdx = 0, pfFly = false, pfF5 = null, pfAdd = false;
    function drawFeed() {
      feed.innerHTML = '';
      var all = evidence().sort(function (a, b) { return (evAt(b) || 0) - (evAt(a) || 0); }), open = l2Open(), mine = open ? myBeliefs() : [];
      var finding = !!(findState.root || findState.item || String(findState.q || '').trim()), fr = finding ? findProof(all, findState) : null;
      // looking for something: the answer sits right under the search; otherwise everything sits at the bottom

      if (finding) {
        feed.appendChild(h('span', { class: 'bt-wins-k', text: 'Here’s what you need to see' }));
        feed.appendChild(h('h2', { text: fr.title + ' · ' + fr.list.length }));
        feed.appendChild(h('button', { class: 'bt-wins-link', type: 'button', text: '← Show everything', onclick: function () { findState = {}; drawFind(); drawFeed(); } }));
        var fq = String(findState.q || '').toLowerCase().replace(/[’‘]/g, "'"), fhit = null; FEEL_PID.forEach(function (f) { if (!fhit && f[0].test(fq)) fhit = f; });
        if (fhit && l2Open()) feed.appendChild(h('button', { class: 'pp4-cta', type: 'button', onclick: function () { var b = ppBeliefForPid(fhit[1]); if (!b) return; ppComeUp(b); addFor = b; var r0 = f5For(b); openF5[BOX_F5.some(function (x) { return x.k === r0; }) ? r0 : 'worthy'] = true; ptab = proofTabState = 'beliefs'; showTab(); drawFlips(); try { tabsEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} } }, [h('span', { 'aria-hidden': 'true', text: '⚖️' }), h('span', null, [h('b', { text: 'Feeling ' + fhit[2] + ' today? Outweigh it with 4' }), h('span', { text: 'See everything you’ve already proven, then add 4 recent ones →' })])]));
        if (!fr.list.length) { feed.appendChild(h('p', { class: 'bt-sub', text: all.length ? 'Nothing matches that yet. Try different words, or tap one of the buttons above. And add this one when you get through it, because you will.' : 'Your proof shows up here as you collect it.' })); return; }
        all = fr.list;
      }
      if (!all.length) { feed.appendChild(h('p', { class: 'bt-sub', text: 'Your first piece of proof shows up here. A win, a compliment, a photo of something you’re proud of.' })); return; }
      // which old beliefs this proof counts against. Tap to fix it if it landed in the wrong place.
      var pfFor = function (e) {
        var on = mine.filter(function (b) { return isFor(e, b); });
        if (editEv !== String(e.id)) return h('button', { class: 'bt-pf-edit', type: 'button', text: '✎', title: 'Change which beliefs this counts against', 'aria-label': 'Change which beliefs this proof counts against', onclick: function () { editEv = String(e.id); drawFeed(); } });
        var sel = {}; on.forEach(function (b) { sel[b] = 1; });
        var order = on.concat(mine.filter(function (b) { return !sel[b]; }));
        var pick = h('div', { class: 'bt-pf-pick', role: 'group', 'aria-label': 'Which beliefs does this prove wrong?' });
        var draw = function () { pick.innerHTML = ''; pick.appendChild(h('p', { class: 'bt-pf-for-k', text: 'Which old beliefs does this prove wrong? Tap to tick or untick.' })); pick.appendChild(h('div', { class: 'bt-pf-pl' }, order.map(function (b) { var y = !!sel[b]; return h('button', { class: 'pp4-fc' + (y ? ' on' : ''), type: 'button', 'aria-pressed': y ? 'true' : 'false', style: '--c:' + boxF5(f5For(b) || 'worthy').c, onclick: function () { if (y) delete sel[b]; else sel[b] = 1; draw(); } }, [h('span', { 'aria-hidden': 'true', text: y ? '✓ ' : '+ ' }), '“' + b + '”']); })));
          pick.appendChild(h('div', { class: 'bt-wins-row' }, [h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Save', onclick: function () { setFor(e.id, order.filter(function (b) { return sel[b]; })); editEv = null; APP.toast('Sorted. It only counts where it fits now.'); drawFeed(); } }), h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Cancel', onclick: function () { editEv = null; drawFeed(); } })])); };
        draw(); return pick;
      };
      // one piece of proof, as a piece of paper
      var paper = function (e, i, big) {
        var a = evAt(e), sp = SPARK[e.spark] || SPARK.win;
        return h('article', { class: 'bt-pf-i pf-paper' + (e.photo ? ' ph' : '') + (big ? ' big' : ''), style: '--i:' + Math.min(i, 14) + ';--rot:' + (((i * 37) % 7) - 3) * 0.6 + 'deg' }, [
          e.photo ? h('img', { class: 'bt-pf-img', src: e.photo, alt: 'Your photo for this proof', loading: 'lazy' }) : null,
          h('div', { class: 'bt-pf-b' }, [
            h('span', { class: 'bt-pf-k' }, [h('span', { 'aria-hidden': 'true', text: sp[1] + ' ' }), sp[0] + (e.when ? ' · ' + whenLabel(e.when) : a ? ' · ' + new Date(a).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: new Date(a).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }) : '')]),
            h('p', { class: 'bt-pf-t', text: e.text }),
            open && mine.length ? pfFor(e) : null])]);
      };
      // a stack of papers: scroll them all, or read one at a time
      var papers = function (list, fly) {
        if (pfOne && list.length > 1) {
          pfIdx = Math.max(0, Math.min(pfIdx, list.length - 1));
          var stage = h('div', { class: 'pf-one' }, [h('div', { class: 'pf-one-pile', 'aria-hidden': 'true' }), paper(list[pfIdx], 0, true)]);
          var sx = null; stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
          stage.addEventListener('touchend', function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) { pfIdx += dx < 0 ? 1 : -1; drawFeed(); } });
          feed.appendChild(stage);
          feed.appendChild(h('div', { class: 'pf-one-nav' }, [h('button', { class: 'bt-btn ghost sm', type: 'button', text: '‹ Back', disabled: pfIdx === 0 ? '' : null, onclick: function () { pfIdx--; drawFeed(); } }), h('span', { text: (pfIdx + 1) + ' of ' + list.length }), h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Next ›', disabled: pfIdx >= list.length - 1 ? '' : null, onclick: function () { pfIdx++; drawFeed(); } })]));
          return;
        }
        feed.appendChild(h('div', { class: 'bt-pf pf-pile' + (fly ? ' fly' : '') }, list.slice(0, feedN).map(function (e, i) { return paper(e, i); })));
        if (list.length > feedN) feed.appendChild(h('button', { class: 'bt-btn ghost', type: 'button', text: 'Show more', onclick: function () { feedN += 24; drawFeed(); } }));
      };
      var modeRow = function (n) { return n > 1 ? h('div', { class: 'pf-mode', role: 'group', 'aria-label': 'How to read' }, [h('button', { class: 'pf-mb' + (pfOne ? '' : ' on'), type: 'button', 'aria-pressed': pfOne ? 'false' : 'true', text: '☰ Scroll them all', onclick: function () { pfOne = false; drawFeed(); } }), h('button', { class: 'pf-mb' + (pfOne ? ' on' : ''), type: 'button', 'aria-pressed': pfOne ? 'true' : 'false', text: '🗂 One at a time', onclick: function () { pfOne = true; pfIdx = 0; drawFeed(); } })]) : null; };
      if (finding) { papers(all, false); return; }
      // everything they've collected: a search bar, then a folder for each belief. Tap one and the papers fly out.
      feed.appendChild(h('span', { class: 'bt-wins-k', text: 'Everything you’ve collected' }));
      var pq = h('input', { class: 'bt-in pf-q', type: 'search', placeholder: 'Search your proof, e.g. husband, work, my body', 'aria-label': 'Search your proof', value: pfQ });
      var pqT = null; pq.addEventListener('input', function () { clearTimeout(pqT); pqT = setTimeout(function () { pfQ = pq.value; pfOpen = null; pfIdx = 0; pfOne = false; drawFeed(); var x = feed.querySelector('.pf-q'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 350); });
      var qq = tx(pfQ).toLowerCase();
      if (qq) {
        var ws = qq.split(/\s+/).filter(Boolean), hit = all.filter(function (e) { var t = String(e.text || '').toLowerCase(); return ws.every(function (w) { return t.indexOf(w) >= 0 || (w.length > 4 && t.indexOf(w.slice(0, -1)) >= 0); }); });
        feed.appendChild(h('h2', { text: hit.length + (hit.length === 1 ? ' piece' : ' pieces') + ' of proof about “' + tx(pfQ) + '”' }));
        feed.appendChild(h('div', { class: 'pf-qrow' }, [pq, h('button', { class: 'bt-wins-link', type: 'button', text: 'Clear', onclick: function () { pfQ = ''; drawFeed(); } })]));
        if (!hit.length) { feed.appendChild(h('p', { class: 'bt-sub', text: 'Nothing with those words yet. Try a different word, or add it as proof next time it happens.' })); return; }
        var mr1 = modeRow(hit.length); if (mr1) feed.appendChild(mr1); papers(hit, true); return;
      }
      var folders = [{ k: '__all', name: 'All my proof', sub: 'Everything, newest first', c: '#F1F9A6', list: all }];
      var f5k = function (b) { var r = f5For(b); return BOX_F5.some(function (x) { return x.k === r; }) ? r : 'worthy'; };
      if (open) BOX_F5.forEach(function (F) { mine.filter(function (b) { return f5k(b) === F.k; }).forEach(function (b) { var l = all.filter(function (e) { return isFor(e, b); }); folders.push({ k: b, f5: F.k, name: '“' + b + '”', sub: truthFor(b), c: F.c, list: l, belief: b }); }); });
      // the ones with proof first, the empty ones after, waiting for their first piece
      folders = folders.filter(function (f) { return f.list.length; }).concat(folders.filter(function (f) { return !f.list.length; }));
      if (open) { var loose = all.filter(function (e) { return !mine.some(function (b) { return isFor(e, b); }); }); if (loose.length) folders.push({ k: '__loose', name: 'Not sorted yet', sub: 'Tap ✎ on one to file it', c: '#E8E0DD', list: loose }); }
      var fo = pfOpen && folders.filter(function (f) { return f.k === pfOpen; })[0];
      if (!fo) {
        feed.appendChild(h('h2', { text: 'Your proof folders' }));
        feed.appendChild(pq);
        // jump to a Fierce 5 category
        var f5have = open ? BOX_F5 : [];
        if (pfF5 && !f5have.some(function (F) { return F.k === pfF5; })) pfF5 = null;
        if (f5have.length) feed.appendChild(h('div', { class: 'pf-f5', role: 'group', 'aria-label': 'Show folders for' }, [h('button', { class: 'pf-f5b' + (pfF5 ? '' : ' on'), type: 'button', 'aria-pressed': pfF5 ? 'false' : 'true', text: 'All', onclick: function () { pfF5 = null; drawFeed(); } })].concat(f5have.map(function (F) { var on = pfF5 === F.k; return h('button', { class: 'pf-f5b' + (on ? ' on' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', style: '--c:' + F.c, text: '“' + F.name + '”', onclick: function () { pfF5 = on ? null : F.k; drawFeed(); } }); }))));
        if (pfF5 && !folders.some(function (f) { return f.f5 === pfF5; })) { feed.appendChild(h('p', { class: 'bt-sub', text: 'No proof filed under “' + boxF5(pfF5).name + '” yet. Next time you add some, tick a belief from this one and it’ll get its own folder here.' })); return; }
        feed.appendChild(h('div', { class: 'pf-folders' }, folders.filter(function (f) { return !pfF5 || f.f5 === pfF5; }).map(function (f) {
          if (!f.list.length) return h('button', { class: 'pf-folder empty', type: 'button', style: '--c:' + f.c, 'aria-label': 'Add proof to ' + f.name.replace(/[“”]/g, ''), onclick: function () { pfOpen = f.k; pfAdd = true; drawFeed(); try { feed.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) {} } }, [
            h('span', { class: 'pf-f-tab', 'aria-hidden': 'true' }), h('span', { class: 'pf-f-front' }, [h('b', { text: f.name }), h('span', { class: 'pf-f-sub', text: f.sub }), h('span', { class: 'pf-f-plus' }, [h('i', { 'aria-hidden': 'true', text: '+' }), 'Add proof'])])]);
          return h('button', { class: 'pf-folder', type: 'button', style: '--c:' + f.c, 'aria-label': 'Open ' + f.name.replace(/[“”]/g, '') + ', ' + f.list.length + (f.list.length === 1 ? ' piece' : ' pieces') + ' of proof', onclick: function () { pfOpen = f.k; pfIdx = 0; feedN = 24; pfFly = true; drawFeed(); try { feed.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) {} } }, [
            h('span', { class: 'pf-f-tab', 'aria-hidden': 'true' }), h('span', { class: 'pf-f-peek', 'aria-hidden': 'true' }, [h('i'), h('i'), h('i')]),
            h('span', { class: 'pf-f-front' }, [h('b', { text: f.name }), h('span', { class: 'pf-f-sub', text: f.sub }), h('span', { class: 'pf-f-n', text: f.list.length + (f.list.length === 1 ? ' piece' : ' pieces') })])]);
        })));
        return;
      }
      feed.appendChild(h('button', { class: 'bt-wins-link pf-back', type: 'button', text: '← All my folders', onclick: function () { pfOpen = null; pfAdd = false; drawFeed(); } }));
      feed.appendChild(h('div', { class: 'pf-head', style: '--c:' + fo.c }, [h('h2', { text: fo.name }), h('p', { class: 'pf-head-s', text: fo.k.indexOf('__') === 0 ? fo.sub : 'The truth: ' + fo.sub }), h('span', { class: 'pf-f-n', text: fo.list.length + (fo.list.length === 1 ? ' piece of proof' : ' pieces of proof') })]));
      // add proof straight into this folder
      if (fo.belief) {
        if (pfAdd) feed.appendChild(ppAddFour([fo.belief], function () { pfAdd = false; pfFly = true; drawFeed(); try { drawFlips(); } catch (x) {} }, false));
        else feed.appendChild(h('button', { class: 'pf-addbtn', type: 'button', onclick: function () { pfAdd = true; drawFeed(); } }, [h('i', { 'aria-hidden': 'true', text: '+' }), 'Add proof to this folder']));
      }
      if (!fo.list.length) return;
      var mr0 = modeRow(fo.list.length); if (mr0) feed.appendChild(mr0);
      var flyNow = pfFly; pfFly = false; papers(fo.list, flyNow);
    }
    // layer 2: their old beliefs, flipped. Opens in Breaking Out of Your Box (the Disprove it activity)
    var openB = {};
    var addFor = null;
    function drawFlips() {
      l2.innerHTML = '';
      l2.className = 'bt-card2 bt-pp-flips' + (l2Open() ? '' : ' locked');
      if (!l2Open()) {
        l2.appendChild(h('div', { class: 'bt-pp-lock' }, [h('span', { class: 'bt-pp-lock-i', 'aria-hidden': 'true', text: '🔒' }), h('div', null, [h('span', { class: 'bt-wins-k', text: 'Next layer' }), h('h2', { text: 'Your old beliefs, flipped' }),
          h('p', { class: 'bt-sub', text: 'Opens as soon as you’ve picked your beliefs in Breaking Out of Your Box. Then you can disprove them with the proof you’ve already collected here.' }), lessonOpen('w2a1') ? h('a', { class: 'bt-btn lime', href: '#BreakingOut', text: 'Pick my beliefs →' }) : null])]));
        return;
      }
      var mine = myBeliefs();
      l2.appendChild(h('span', { class: 'bt-wins-k', text: 'Your old beliefs' }));
      l2.appendChild(h('h2', { text: 'The Fierce 5' }));
      l2.appendChild(h('p', { class: 'bt-sub', text: 'Every belief needs 4 pieces of proof each time it comes up. Tap one to see the beliefs underneath and how close each one is.' }));
      var sc = { };
      // came here from Breaking Out of Your Box or a search: open that belief in the flow below
      var pend = null; try { pend = sessionStorage.getItem('bt-pp-add'); sessionStorage.removeItem('bt-pp-add'); } catch (e) {}
      if (pend) { var pr0 = f5For(pend); openF5[BOX_F5.some(function (x) { return x.k === pr0; }) ? pr0 : 'worthy'] = true; setTimeout(function () { seeOpen(pend, true); }, 60); }
      // the Fierce 5, each with its beliefs inside
      var core = {}; boxPicked().forEach(function (x) { if (x.core) core[x.b] = 1; });
      var groups = BOX_F5.map(function (f) { return { f: f, bs: mine.filter(function (b) { var r = f5For(b); if (!BOX_F5.some(function (x) { return x.k === r; })) r = 'worthy'; return r === f.k; }) }; });
      var f5w = h('div', { class: 'pp5' });
      groups.forEach(function (g) {
        // the umbrella: how far each belief is (averaged), and each piece of proof counted once, even if it sits under several beliefs
        var agn = 0, sum = 0, uniq = {}; g.bs.forEach(function (b) { var st0 = ppState(b); agn += st0.again; sum += st0.used / Math.max(1, st0.need); proofFor(b).forEach(function (e) { uniq[e.id] = 1; }); });
        var tot = Object.keys(uniq).length, pc = g.bs.length ? Math.round(sum / g.bs.length * 100) : 0, on = !!openF5[g.f.k];
        var card = h('div', { class: 'pp5-c' + (on ? ' open' : '') + (g.bs.length ? '' : ' empty'), style: '--c:' + g.f.c });
        card.appendChild(h('button', { class: 'pp5-h', type: 'button', 'aria-expanded': on ? 'true' : 'false', disabled: g.bs.length ? null : 'disabled', onclick: function () { openF5[g.f.k] = !on; drawFlips(); } }, [
          h('span', { class: 'pp5-top' }, [h('b', { text: '“' + g.f.name + '”' }), h('span', { class: 'pp5-n', text: g.bs.length ? (pc >= 100 ? '⚖️ outweighed' : pc + '%') : 'none yet' })]),
          h('span', { class: 'pp5-bar', role: 'img', 'aria-label': pc + '% outweighed' }, [h('i', { style: 'width:' + Math.min(100, pc) + '%' })]),
          h('span', { class: 'pp5-sub', text: g.bs.length ? g.bs.length + (g.bs.length === 1 ? ' belief' : ' beliefs') + (agn ? ' · came up ' + agn + '× lately' : '') + ' · ' + tot + (tot === 1 ? ' piece' : ' pieces') + ' of proof' + (on ? '' : ' · tap to open') : 'No beliefs from your audit sit here.' })]));
        if (on) {
          var inner = h('div', { class: 'pp5-in' });
          g.bs.forEach(function (b) {
            var pr = proofFor(b), n = pr.length, st = ppState(b), ac = st.active, bp = ac ? Math.round(ac.have / PP_NEED * 100) : 100;
            var row = h('div', { class: 'pp5-b' + (openB[b] ? ' open' : '') + (ac && ac.n ? ' again' : '') });
            row.appendChild(h('button', { class: 'pp5-bh', type: 'button', 'aria-expanded': openB[b] ? 'true' : 'false', onclick: function () { openB[b] = !openB[b]; drawFlips(); } }, [
              h('span', { class: 'pp5-bt' }, [h('span', { text: '“' + b + '”' }), core[b] ? h('em', { text: 'core' }) : null, st.again ? h('em', { class: 'ag', text: 'came up ' + st.again + '×' }) : null]),
              h('span', { class: 'pp5-bar sm' }, [h('i', { style: 'width:' + bp + '%' })]),
              h('span', { class: 'pp5-sub', text: !ac ? '⚖️ Outweighed' + (st.again ? ' every time it came up' : '') + ' · ' + n + ' pieces of proof' : (ac.n ? 'Came up again ' + new Date(ac.at).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' : '') + ac.have + ' of 4 to outweigh it' })]));
            row.appendChild(h('button', { class: 'pp5-again', type: 'button', text: 'It came up again →', onclick: function () { seeOpen(b, true); } }));
            if (openB[b]) { if (n) row.appendChild(winList(pr.slice(0, 20))); row.appendChild(h('button', { class: 'bt-wins-link', type: 'button', text: 'Add proof against this one →', onclick: function () { seeOpen(b, false); } })); }
            inner.appendChild(row);
          });
          card.appendChild(inner);
        }
        f5w.appendChild(card);
      });
      if (!mine.length) l2.appendChild(h('p', { class: 'bt-sub', text: 'The beliefs you find in Breaking Out of Your Box show up here, sorted into the Fierce 5.' }));
      l2.appendChild(f5w);
      var list = h('div', { class: 'bt-pp-fl', hidden: true });
      [].forEach(function (b) {
        var pr = proofFor(b), n = pr.length, tilt = Math.min(n, 10);
        var card = h('div', { class: 'bt-pp-b' + (n ? ' has' : '') + (openB[b] ? ' open' : ''), style: '--tilt:' + tilt });
        card.appendChild(h('button', { class: 'bt-pp-bh', type: 'button', 'aria-expanded': openB[b] ? 'true' : 'false', onclick: function () { openB[b] = !openB[b]; drawFlips(); } }, [
          n ? flipEl(b) : h('div', { class: 'bt-flip none' }, [h('span', { class: 'bt-flip-old', text: b }), h('span', { class: 'bt-flip-wait', text: 'No proof against this yet' })]),
          h('span', { class: 'bt-pp-n' }, [h('b', { text: String(n) }), n === 1 ? ' piece of proof' : ' pieces of proof'])]));
        if (openB[b]) {
          if (n) card.appendChild(winList(pr.slice(0, 20)));
          card.appendChild(h('button', { class: 'bt-wins-link', type: 'button', text: 'Disprove this one →', onclick: function () { openBoxProof(b); } }));
        }
        list.appendChild(card);
      });
      l2.appendChild(list);
    }
    function drawAll() { drawCal(); drawFind(); drawFeed(); drawFlips(); showTab(); }
    drawAll();
    var onCh = function () { if (!document.body.contains(feed)) { window.removeEventListener('bt-pd-changed', onCh); return; } drawAll(); };
    window.addEventListener('bt-pd-changed', onCh);
    try { var fe = sessionStorage.getItem('bt-pp-focus'); if (fe) { sessionStorage.removeItem('bt-pp-focus'); setTimeout(function () { var el = document.getElementById(fe); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 400); } } catch (e) {}
  }
  /* ---------------- Activity · Disprove it (inside Breaking Out of Your Box, Step 3) ----------------
     Pick a belief, tick the proof already in the portfolio that proves it wrong, then dig for more.
     Everything lands in the proof portfolio, tagged to that belief. Reaching this opens layer 2 of the portfolio. */
  // the Fierce 5 roots, same tags as the Breaking Out of Your Box audit
  var F5_ROOTS = [['worthy', "I'm not worthy"], ['good', "I'm not good enough"], ['loved', "I'm not loved"], ['safe', "I'm not safe"], ['capable', "I'm not capable"]];
  var F5_BY_PROG = {
    notgood: 'good', mistake: 'good', rightfirst: 'good', lazy: 'good', potential: 'good',
    notenough: 'worthy', needs: 'worthy', worth: 'worthy', rest: 'worthy', workhard: 'worthy', prove: 'worthy', broken: 'worthy', opinions: 'worthy',
    toomuch: 'loved', disappoint: 'loved', love: 'loved', keephappy: 'loved', responsible: 'loved', realme: 'loved', different: 'loved', dontbelong: 'loved', leave: 'loved',
    conflict: 'safe', seen: 'safe', certainty: 'safe', slowdown: 'safe', onlytrust: 'safe', emotions: 'safe', relaxing: 'safe', speakup: 'safe', unsafe: 'safe', worst: 'safe',
    strong: 'capable', everything: 'capable', canttrust: 'capable', money: 'capable', messup: 'capable', capable: 'capable', cope: 'capable'
  };
  var F5_BY_BELIEF = {
    "I'm a failure": 'good', "I'm behind everyone else": 'good', "Failure means I'm not good enough": 'good', 'Other people are more qualified than me': 'good', 'I should be further ahead': 'good', 'Other people are doing better than me': 'good',
    "I'm a burden": 'loved', "I'm hard to love": 'loved', 'I need to be useful to be loved': 'loved', "I can't let people see me struggle": 'loved',
    'I have to prove my worth': 'worthy', "If I'm not exceptional, I'm worthless": 'worthy', 'I shouldn\'t take up space': 'worthy', 'I need to shrink myself to be accepted': 'loved',
    'Being vulnerable is risky': 'safe', "I can't rely on anyone": 'safe', "People can't be trusted": 'safe', 'Asking for help is weakness': 'capable', 'If I try and fail, it\'ll prove something is wrong with me': 'good'
  };
  function f5For(b) { return F5_BY_BELIEF[b] || F5_BY_PROG[pidForText(b)] || ''; }
  var BOX_TAGS = ['You’re not failing. You just forgot all the times you won.', 'It’s not that you’re not good enough. You just forgot all the proof that you are.'];
  function disproveActivity(el) {
    wr('bt-pp-l2', 1);
    var cur = null, rows = [0, 1, 2, 3].map(function () { return { t: '', w: '', p: '' }; }), showAll = false, disOpen = {}, disQ = '';
    var box = h('div', { class: 'bt-dis' });
    el.innerHTML = ''; el.appendChild(box);
    function opts() { var m = myBeliefs(), o = m.slice(); F5_ROOTS.forEach(function (r) { if (m.some(function (b) { return f5For(b) === r[0]; }) && o.indexOf(r[1]) < 0) o.push(r[1]); }); return o; }
    function setBelief(b) { var o = opts(); cur = b && o.indexOf(b) >= 0 ? b : (cur && o.indexOf(cur) >= 0 ? cur : o[0]); draw(); }
    function save(fn) { var d = pdData(); d.evidence = d.evidence || []; fn(d); wr(PD, d); pdChanged(); }
    function draw() {
      box.innerHTML = '';
      var o = opts(); if (!cur || o.indexOf(cur) < 0) cur = o[0];
      var have = proofFor(cur).length;
      box.appendChild(h('span', { class: 'hand bt-dis-k', text: 'Your turn · 1 · Disprove it' }));
      box.appendChild(h('h3', { class: 'bt-dis-h', text: 'Every reason it isn’t true' }));
      box.appendChild(h('p', { class: 'bt-dis-p', text: 'Take your time with this one. Pick a belief, then find every bit of proof that it’s wrong. Start with what’s already in your proof portfolio, then go digging: school, work, friendships, family, the hard years you got through. Every piece goes into your proof portfolio.' }));
      if (!o.length) { box.appendChild(h('p', { class: 'bt-dis-p' }, [h('b', { text: 'Tick your beliefs in Step 1 first. ' }), 'The ones you tick show up here, grouped under the Fierce 5, ready to disprove.'])); return; }
      box.appendChild(pp41Box());
      var pick = function (b) { var on = b === cur; return h('button', { class: 'bt-truth' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', text: b, onclick: function () { cur = b; draw(); } }); };
      var mine = myBeliefs(), groups = h('div', { class: 'bt-dis-f5', role: 'radiogroup', 'aria-label': 'Which belief?', hidden: true });
      F5_ROOTS.forEach(function (r) {
        var subs = mine.filter(function (b) { return b !== r[1] && f5For(b) === r[0]; });
        if (!subs.length && mine.indexOf(r[1]) < 0) return;
        groups.appendChild(h('div', { class: 'bt-dis-grp' + (cur === r[1] || subs.indexOf(cur) >= 0 ? ' on' : ''), style: '--c:' + boxF5(r[0]).c }, [h('div', { class: 'bt-dis-root' }, [pick(r[1])]), subs.length ? h('div', { class: 'bt-dis-subs' }, subs.map(pick)) : null]));
      });
      var loose = mine.filter(function (b) { return !f5For(b) && !F5_ROOTS.some(function (r) { return r[1] === b; }); });
      if (loose.length) groups.appendChild(h('div', { class: 'bt-dis-grp' }, [h('div', { class: 'bt-dis-root' }, [h('span', { class: 'bt-dis-own', text: 'Your own' })]), h('div', { class: 'bt-dis-subs' }, loose.map(pick))]));
      // tell me how you feel → the belief that needs shifting
      var fres = h('div', { class: 'bt-dis-fres', 'aria-live': 'polite' }), fT = null;
      var fin = h('input', { class: 'bt-in', type: 'search', value: disQ, placeholder: 'e.g. I feel lazy for resting today', 'aria-label': 'Tell me how you feel and I’ll find the belief that needs shifting' });
      var findB = function () {
        disQ = fin.value; fres.innerHTML = ''; var q = tx(disQ); if (q.length < 3) return;
        var ql = q.toLowerCase().replace(/[’‘]/g, "'"), hits = [];
        try { boxBeliefsFor([], q).forEach(function (x) { if (mine.indexOf(x.b) >= 0) hits.push({ b: x.b, sc: x.sc + (x.core ? 1 : 0) }); }); } catch (e) {}
        FEEL_PID.forEach(function (f) { if (!f[0].test(ql)) return; mine.forEach(function (b) { if (pidForText(b) === f[1]) { var o = hits.filter(function (x) { return x.b === b; })[0]; if (o) o.sc += 5; else hits.push({ b: b, sc: 5 }); } }); if (!hits.length && PID_LABEL[f[1]]) hits.push({ b: PID_LABEL[f[1]], pid: f[1], sc: 4 }); });
        hits.sort(function (a, b) { return b.sc - a.sc; }); hits = hits.slice(0, 3);
        if (!hits.length) { fres.appendChild(h('p', { class: 'bt-sub', text: 'I can’t match that to one of your beliefs yet. Try saying how it makes you feel: lazy, not good enough, too much, like a burden…' })); return; }
        fres.appendChild(h('span', { class: 'bt-sub', text: hits.length > 1 ? 'Sounds like one of these. Tap the one that fits:' : 'Sounds like this one:' }));
        hits.forEach(function (x) { var st = ppState(x.b); fres.appendChild(h('button', { class: 'bt-dis-fhit', type: 'button', style: '--c:' + boxF5(f5For(x.b) || 'worthy').c, onclick: function () { if (x.pid) ppBeliefForPid(x.pid); cur = x.b; disOpen[f5For(x.b) || 'worthy'] = true; rows = [0, 1, 2, 3].map(function () { return { t: '', w: '', p: '' }; }); disQ = ''; draw(); try { box.querySelector('.bt-flip').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} } }, [h('b', { text: '“' + x.b + '”' }), h('span', { text: boxF5(f5For(x.b) || 'worthy').name + ' · ' + (st.active ? st.active.have + ' of 4' : '⚖️ outweighed') + ' →' })])); });
      };
      fin.addEventListener('input', function () { clearTimeout(fT); fT = setTimeout(findB, 250); });
      box.appendChild(h('div', { class: 'bt-dis-find' }, [h('label', { class: 'bt-dis-fl' }, [h('span', { class: 'bt-dis-fk', text: '🔎 Tell me how you feel, and I’ll find the belief that needs shifting' }), fin]), fres]));
      if (disQ) findB();
      box.appendChild(h('p', { class: 'bt-sub', text: 'Or pick one yourself. Your beliefs, sorted into the Fierce 5. The bars fill as you outweigh them.' }));
      box.appendChild(ppF5Pick(mine, disOpen, cur, function (b) { cur = b; rows = [0, 1, 2, 3].map(function () { return { t: '', w: '', p: '' }; }); draw(); }, draw));
      if (loose.length) { box.appendChild(h('p', { class: 'bt-sub', text: 'Your own beliefs:' })); box.appendChild(h('div', { class: 'bt-dis-subs' }, loose.map(pick))); }
      box.appendChild(flipEl(cur, true));
      var cst = ppState(cur), cac = cst.active;
      box.appendChild(h('div', { class: 'pp5-cur', style: '--c:' + boxF5(f5For(cur) || 'worthy').c }, [h('span', { class: 'pp5-bar' }, [h('i', { style: 'width:' + (cac ? Math.round(cac.have / PP_NEED * 100) : 100) + '%' })]),
        h('p', { class: 'bt-dis-n' }, cac ? [h('b', { text: cac.have + ' of 4' }), ' to outweigh it' + (cac.n ? ' this time it came up' : '') + '. ', have + (have === 1 ? ' piece' : ' pieces') + ' of proof against it so far.'] : [h('b', { text: '⚖️ Outweighed. ' }), have + ' pieces of proof against it. If it comes up again, add 4 more.'])]));
      box.appendChild(h('div', { class: 'bt-dis-tags' }, BOX_TAGS.map(function (t) { return h('p', { class: 'hand bt-dis-tag', text: t }); })));

      // 1. what they already have
      var ev = evidence();
      var sec1 = h('div', { class: 'bt-dis-sec' }, [h('h4', { text: '1 · Proof you already have' }),
        h('p', { class: 'bt-sub', text: ev.length ? 'From your proof portfolio. Tap everything that proves “' + cur + '” wrong.' : 'Nothing in your proof portfolio yet. That’s okay, start in step 2.' })]);
      if (ev.length) {
        var shown = showAll ? ev : ev.slice(0, 12);
        sec1.appendChild(h('div', { class: 'bt-dis-have' }, shown.map(function (e) {
          var on = isFor(e, cur), sp = SPARK[e.spark] || SPARK.win;
          return h('button', { class: 'bt-dis-ev' + (on ? ' on' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', onclick: function () {
            save(function (d) { d.evidence.forEach(function (x) { if (String(x.id) !== String(e.id)) return; if (!evPicked(x)) x.mine = myBeliefs().filter(function (y) { return isFor(x, y); }); x.mine = (x.mine || []).filter(function (b) { return b !== cur; }); x.notFor = (x.notFor || []).filter(function (b) { return b !== cur; }); if (on) x.notFor.push(cur); else x.mine.push(cur); x.picked = true; }); });
            if (!on) sparkleBurst(box); draw();
          } }, [h('span', { class: 'bt-dis-tick', 'aria-hidden': 'true', text: on ? '✓' : '' }), e.photo ? h('img', { src: e.photo, alt: '' }) : h('span', { class: 'bt-dis-g', 'aria-hidden': 'true', text: sp[1] }), h('span', { class: 'bt-dis-t', text: e.text })]);
        })));
        if (ev.length > 12 && !showAll) sec1.appendChild(h('button', { class: 'bt-wins-link', type: 'button', text: 'Show all ' + ev.length + ' →', onclick: function () { showAll = true; draw(); } }));
      }
      box.appendChild(sec1);

      // 2. dig for more
      var filled = rows.filter(function (r) { return tx(r.t) || r.p; }).length, need4 = cac ? PP_NEED - cac.have : PP_NEED;
      var sec2 = h('div', { class: 'bt-dis-sec' }, [h('h4', { text: '2 · Find more: 1, 2, 3, 4' }), h('p', { class: 'bt-sub', text: (cac ? 'You need ' + need4 + ' more to outweigh it. ' : 'Four more, for the next time it creeps back. ') + 'Every compliment, every thing you finished, every time you figured it out or got through it. Add a photo or screenshot if you have one.' }),
        h('div', { class: 'pp4-m' }, [h('span', { class: 'pp4-dots' }, [0, 1, 2, 3].map(function (i) { return h('i', { class: i < filled ? 'on' : '' }); })), h('span', { class: 'pp4-mt', text: filled >= 4 ? '⚖️ That’s 4. It’s outweighed.' : filled + ' of 4' })])]);
      var listEl = h('div', { class: 'bt-pp-rows' });
      rows.forEach(function (r, i) {
        var t = h('input', { class: 'bt-in', value: r.t, placeholder: ['e.g. My friend asked me for advice because I always know what to do', 'Something I finished or figured out…', 'Something someone said or noticed…', 'A hard time I got through…'][i] || 'Another one…', 'aria-label': 'Proof ' + (i + 1) });
        var w = h('input', { class: 'bt-in sm bt-pp-when', value: r.w, placeholder: 'When? e.g. 2019', 'aria-label': 'When was this? (optional)' });
        t.addEventListener('input', function () { r.t = t.value; var n2 = rows.filter(function (x) { return tx(x.t) || x.p; }).length; sec2.querySelectorAll('.pp4-dots i').forEach(function (d0, k) { d0.className = k < n2 ? 'on' : ''; }); var mt = sec2.querySelector('.pp4-mt'); if (mt) mt.textContent = n2 >= 4 ? '⚖️ That’s 4. It’s outweighed.' : n2 + ' of 4'; }); w.addEventListener('input', function () { r.w = w.value; });
        var fid = 'bt-dis-ph-' + i, fin = h('input', { type: 'file', accept: 'image/*', class: 'bt-file', id: fid, onchange: function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; resizeImage(f, 900).then(function (u) { r.p = u; draw(); }, function () { APP.toast('Couldn’t read that photo. Try another one.'); }); } });
        var ph = r.p ? h('span', { class: 'bt-dis-ph has' }, [h('img', { src: r.p, alt: 'Your photo' }), h('button', { type: 'button', 'aria-label': 'Remove photo', text: '✕', onclick: function () { r.p = ''; draw(); } })])
          : h('label', { class: 'bt-dis-ph', for: fid, title: 'Add a photo' }, [h('span', { 'aria-hidden': 'true', text: '📷' }), h('span', { class: 'bt-vh', text: 'Add a photo' }), fin]);
        listEl.appendChild(h('div', { class: 'bt-pp-row' }, [h('span', { class: 'bt-pp-i', text: String(i + 1) }), t, w, ph]));
      });
      sec2.appendChild(listEl);
      sec2.appendChild(h('div', { class: 'bt-row' }, [
        h('button', { class: 'bt-btn ghost', type: 'button', text: '+ Another', onclick: function () { rows.push({ t: '', w: '', p: '' }); draw(); var ins = box.querySelectorAll('.bt-pp-row .bt-in:not(.bt-pp-when)'); if (ins.length) ins[ins.length - 1].focus(); } }),
        h('button', { class: 'bt-btn lime', type: 'button', text: 'Add these to my proof portfolio', onclick: function () {
          var good = rows.filter(function (r) { return tx(r.t) || r.p; }); if (!good.length) return;
          var truth = truthFor(cur), base = Date.now(), b = cur;
          save(function (d) { good.forEach(function (r, i) {
            var yr = /^\s*(\d{4})\s*$/.exec(r.w), when = yr ? yr[1] : tx(r.w) || null, ab = autoBeliefs(r.t, 'proof', [truth]);
            d.evidence.unshift({ id: String(base - i), date: new Date(base).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }), text: tx(r.t) || 'A photo of proof', photo: r.p || null, win: true, spark: when ? 'ach' : 'proof', beliefs: ab.beliefs, belief: ab.beliefs[0] || null, proves: ab.proves, mine: [b], when: when, disprove: b });
          }); });
          rows = [0, 1, 2, 3].map(function () { return { t: '', w: '', p: '' }; });
          draw(); flipMoment([b]);
        } })]));
      box.appendChild(sec2);
      box.appendChild(h('div', { class: 'bt-row' }, [h('button', { class: 'bt-btn ghost', type: 'button', text: 'See it in my proof portfolio →', onclick: function () { try { sessionStorage.setItem('bt-pp-focus', 'pp-flips'); } catch (e) {} goHref('#Proof'); } })]));
    }
    el.__dis = { setBelief: setBelief };
    setBelief(pdData().focus);
  }
  // the magnifying glass: "I feel dumb" -> your proof that you're smart
  function proofForFeeling(q) {
    var hit = null; FEEL_PID.forEach(function (f) { if (!hit && f[0].test(q)) hit = f; }); if (!hit) return null;
    var pid = hit[1], truth = (TRUTHS.filter(function (t) { return t[1].indexOf(pid) >= 0; })[0] || ['That’s not the whole truth'])[0];
    var pr = evidence().filter(function (e) { return evPids(e)[pid]; }).slice(0, 4);
    var box = h('div', { class: 'bt-find-proof' }, [h('span', { class: 'bt-find-h', text: 'Feeling ' + hit[2] + '? Your proof says otherwise' }),
      h('div', { class: 'bt-flip big' }, [h('span', { class: 'bt-flip-old' }, [h('s', { text: 'I’m ' + hit[2].replace(/^like /, '') })]), h('span', { class: 'bt-flip-new', text: truth })])]);
    if (pr.length) box.appendChild(winList(pr)); else box.appendChild(h('p', { class: 'bt-sub', text: 'No proof saved for this one yet. Let’s find some: think of one time it wasn’t true.' }));
    var pall = evidence().filter(function (e) { return evPids(e)[pid]; }).length;
    box.appendChild(h('p', { class: 'bt-find-41' }, [h('b', { text: 'It takes 4 to 1. ' }), (pall ? 'You’ve already got ' + pall + (pall === 1 ? ' piece' : ' pieces') + ' of proof. ' : '') + 'Every time this comes up, add 4 more to outweigh it.']));
    box.appendChild(h('a', { class: 'bt-btn lime sm', href: '#Proof', text: 'It came up today: outweigh it with 4 →', onclick: function () { var b = ppBeliefForPid(pid); if (b) { ppComeUp(b); try { sessionStorage.setItem('bt-pp-add', b); } catch (x) {} } proofTabNext = proofTabState = 'beliefs'; var m = document.getElementById('bt-find'); if (m) m.remove(); document.body.classList.remove('bt-finding'); } }));
    return box;
  }

  /* ---------------- coming back from an activity ----------------
     Remember where an activity was opened from: the course (Done takes her straight back to that page)
     or Resources (Done takes her back there). Anywhere else, the activity's own buttons apply. */
  var RETK = 'bt-return', curRoute = '', PP_FROM_BOX = false; // PP_FROM_BOX: came into the proof portfolio from Breaking Out of Your Box
  function retGet(resId) {
    var r = rd(RETK); if (!r || !r.at || Date.now() - r.at > 6 * 3600000) return null;
    if (resId && r.res && r.res !== resId) return null;
    return r;
  }
  function retKind(r) { return !r ? '' : /^#(Course|Lesson-)/.test(r.from) ? 'course' : /^#Resources/.test(r.from) ? 'res' : ''; }
  function resForHref(href) {
    href = String(href || '').replace(/^(\.\.\/)?app\.html/, '').replace(/^\//, '');
    return (window.BT_RESOURCES || []).filter(function (r) { var x = resHref(r).replace(/^\//, ''); return x && x !== '#' && (href === x || href === x.replace(/^\.\.\//, '')); })[0] || null;
  }
  function watchReturns() {
    window.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
      var r = resForHref(a.getAttribute('href')) || resForHref(String(a.getAttribute('href') || '').split('?')[0]); if (!r) return;
      try { allLessons().forEach(function (x) { if (GATE_ACTS[x.l.id] && (x.l.res || [])[0] === r.id && lessonOpen(x.l.id) && !prog().done[x.l.id]) markDone(x.l.id, true); }); } catch (er) {} // opening the resource ticks off a gate step
      var from = '#' + String(curRoute || 'Dashboard').replace('.dc.html', '');
      if (/^#(Course|Lesson-|Resources)/.test(from)) wr(RETK, { from: from, res: r.id, at: Date.now(), y: window.scrollY || 0 }); else wr(RETK, null);
    }, true);
  }
  function lessonForRes(resId) { var hit = null, any = null; allLessons().forEach(function (x) { if ((x.l.res || [])[0] !== resId) return; if (!any) any = x; if (!hit && isActivityCard(x.l)) hit = x; }); return hit || any; }
  function nextAfter(id) {
    var all = allLessons(), i = -1; all.forEach(function (x, k) { if (x.l.id === id) i = k; });
    for (var k = i + 1; k < all.length; k++) { var l = all[k].l; if (lessonOpen(l.id) && !prog().done[l.id]) return l; }
    return null;
  }
  function goHref(href) {
    if (href.charAt(0) === '#') { if (location.hash === href) APP.reload(); else location.hash = href; return; }
    if (/\.dc\.html$/.test(href)) { APP.go(href); return; }
    if (window.parent !== window && window.parent.BT_OPEN) window.parent.BT_OPEN(href.replace(/^\//, '')); else location.href = href;
  }
  function doneLabel(resId, dflt) { var r = retGet(resId), k = retKind(r); return k === 'course' ? 'Done · back to the course →' : k === 'res' ? 'Done, back to resources' : dflt; }
  function backLabel(resId, dflt) { var k = retKind(retGet(resId)); return k === 'course' ? '← Back to the course' : k === 'res' ? '← Back to resources' : dflt; }
  // returns true when it took her somewhere
  // "I am ready to change my world": tick the set-up activity off, move straight on to Setting Intentions,
  // with a little pop-up on the way (closes with the ✕, a tap anywhere, or by itself after 5 seconds)
  function setupReady() {
    var f = lessonForRes('setup'); if (f && !prog().done[f.l.id]) markDone(f.l.id, true);
    wr(RETK, null);
    goHref('#Intentions');
    setTimeout(function () {
      var old = document.getElementById('bt-next-pop'); if (old) old.remove();
      var box, close = function () { if (box && box.parentNode) box.remove(); document.removeEventListener('pointerdown', close, true); };
      box = h('div', { id: 'bt-next-pop', class: 'bt-party bt-next-pop', role: 'dialog', 'aria-label': 'Next step' }, [
        h('div', { class: 'bt-party-card bt-vdone-card' }, [
          h('button', { class: 'bt-vdone-x', type: 'button', 'aria-label': 'Close', text: '✕' }),
          h('span', { class: 'bt-vdone-ic', 'aria-hidden': 'true', text: '✨' }),
          h('h2', { text: 'You’re set up for success' }),
          h('p', { text: 'Ticked off for you. Next up: Setting Intentions, where you write your North Star and your why.' }),
          h('span', { class: 'bt-next-pop-bar', 'aria-hidden': 'true' })
        ])
      ]);
      document.body.appendChild(box);
      setTimeout(function () { document.addEventListener('pointerdown', close, true); }, 50);
      setTimeout(close, 5000);
      try { window.scrollTo(0, 0); } catch (e) {}
    }, 350);
  }
  function activityDone(resId) {
    var r = retGet(resId), k = retKind(r), f = lessonForRes(resId);
    if (f && lessonOpen(f.l.id) && !prog().done[f.l.id]) { markDone(f.l.id, true); setTimeout(celebrate, 600); }
    wr(RETK, null);
    if (k === 'course') {
      // back to the course page, scrolled to what's next, so she can see where she's at and keep going
      var nx = f ? nextAfter(f.l.id) : null;
      try { sessionStorage.setItem('bt-scrollto', nx ? lessonHref(nx) : (f ? lessonHref(f.l) : '')); } catch (e) {}
      goHref('#Course');
      return true;
    }
    if (k === 'res') { goHref('#Resources'); return true; }
    return false;
  }
  function activityBack(resId) {
    var r = retGet(resId), k = retKind(r);
    if (k === 'course' || k === 'res') { wr(RETK, null); if (k === 'course') { var f0 = lessonForRes(resId); try { sessionStorage.setItem('bt-scrollto', f0 ? lessonHref(f0.l) : ''); } catch (e) {} goHref('#Course'); } else goHref(r.from); return true; }
    return false;
  }
  // a little bar at the top of in-app activities (Breaking Out, STAR) when she came from the course or Resources
  var RET_ROUTES = { Energy: 'energy', 'BreakingOut.dc.html': 'box', 'StarHome.dc.html': 'star', Vagal: 'vagal', Breathe: 'breathe', Dose: 'dose', Pause: 'pause', Move: 'move', Proof: 'proof' };
  function retStrip(resId) {
    var k = retKind(retGet(resId)); if (!k) return null;
    return h('div', { class: 'bt-ret', role: 'navigation', 'aria-label': 'Back to where you were' }, [
      h('button', { class: 'bt-ret-b', type: 'button', text: backLabel(resId, '← Back'), onclick: function () { activityBack(resId); } }),
      h('button', { class: 'bt-btn lime bt-ret-d', type: 'button', text: k === 'course' ? 'Done · back to the course' : 'Done', onclick: function () { activityDone(resId); } })
    ]);
  }
  function ActDoneView(root, resId) {
    root.appendChild(h('div', { class: 'bt-wrap' }, [h('p', { class: 'bt-sub', text: 'Saving your progress…' })]));
    setTimeout(function () { if (!activityDone(resId)) goHref('#Dashboard'); }, 30);
  }

  /* ---------------- embodiment: the weekly practice ----------------
     Each week ends with an embodiment practice. It runs for 7 days from the day she finishes the
     week's last lesson, and keeps going until she starts the next week if that takes longer.
     If she moved on without doing it, its 7 days start from the day she first fills in its card. */
  var EMBK = 'bt-embody';
  function isEmbody(l) { return /^embodiment/i.test(l.title || ''); }
  function embodyLogFirst(l) {
    if ((l.res || [])[0] === 'vagal' && window.BT_VAGAL) return window.BT_VAGAL.firstLog();
    var d = ((rd(EMBK) || {})[l.id] || {}).days || {}, ks = Object.keys(d).filter(function (k) { return d[k]; });
    return ks.length ? Math.min.apply(null, ks.map(function (k) { var p = k.split('-'); return new Date(+p[0], p[1] - 1, +p[2]).getTime(); })) : null;
  }
  function embodyDay(l, key) {
    if ((l.res || [])[0] === 'vagal' && window.BT_VAGAL) { var st = window.BT_VAGAL.todayStatus(key); return { parts: [['D', st.dose || st.doseN > 0], ['B', st.breathe], ['P', st.pause], ['M', st.move]], any: !!(st.doseN || st.breathe || st.pause || st.move) }; }
    var d = ((rd(EMBK) || {})[l.id] || {}).days || {}; return { parts: null, any: !!d[key] };
  }
  function embodyNow() {
    var p = prog(), doneAt = p.doneAt || {}, ws = course().weeks, best = null;
    ws.forEach(function (w, wi) {
      (w.lessons || []).forEach(function (l) {
        if (!isEmbody(l)) return;
        var core = (w.lessons || []).filter(function (x) { return !isEmbody(x) && !x.optional && !isActivityCard(x); });
        var last = core[core.length - 1], start = last && p.done[last.id] ? (doneAt[last.id] || null) : null;
        var nw = ws[wi + 1], first = nw && (nw.lessons || [])[0], nextStart = first && p.done[first.id] ? (doneAt[first.id] || Date.now()) : (first && p.last === first.id ? p.lastAt : null);
        var from = null;
        if (start && (!nextStart || nextStart >= start + 7 * DAY)) from = start;
        else if (start && nextStart && nextStart < start + 7 * DAY) { var fl = embodyLogFirst(l); from = fl && fl >= start ? fl : (Date.now() < start + 7 * DAY ? start : null); }
        if (!from) return;
        var day0 = new Date(from); day0.setHours(0, 0, 0, 0);
        var until = Math.max(day0.getTime() + 7 * DAY, nextStart && nextStart > from ? nextStart : 0);
        var active = Date.now() < day0.getTime() + 7 * DAY || (!nextStart && Date.now() >= from) || Date.now() < until;
        if (active && (!best || from > best.from)) best = { l: l, w: w, from: day0.getTime(), dayN: Math.floor((Date.now() - day0.getTime()) / DAY) + 1 };
      });
    });
    return best;
  }
  function weekStrip(l, from) {
    var t0 = T.today();
    var start = from ? new Date(Math.max(from, t0.getTime() - 6 * DAY)) : new Date(t0.getTime() - ((t0.getDay() + 6) % 7) * DAY);
    var row = h('div', { class: 'bt-wkcal', role: 'list' });
    for (var i = 0; i < 7; i++) {
      (function (i) {
        var d = new Date(start); d.setDate(start.getDate() + i); var k = wallKey(d), today = k === dayKey(Date.now()), fut = d.getTime() > T.now();
        var st = l ? embodyDay(l, k) : { parts: null, any: false };
        var kids = [h('span', { class: 'bt-wkcal-w', text: d.toLocaleDateString('en-AU', { weekday: 'short' }) }), h('b', { text: String(d.getDate()) })];
        if (st.parts) kids.push(h('span', { class: 'bt-wkcal-p', 'aria-hidden': 'true' }, st.parts.map(function (x) { return h('i', { class: x[1] ? 'on' : '', text: x[0] }); })));
        else kids.push(h('span', { class: 'bt-wkcal-t', 'aria-hidden': 'true', text: st.any ? '✓' : fut ? '' : '·' }));
        var label = d.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }) + (st.parts ? ': ' + st.parts.filter(function (x) { return x[1]; }).map(function (x) { return { D: 'DOSE', B: 'Breathe', P: 'Pause', M: 'Move' }[x[0]]; }).join(', ') : st.any ? ': done' : '');
        var cls = 'bt-wkcal-d' + (st.any ? ' on' : '') + (today ? ' today' : '') + (fut ? ' fut' : '');
        if (l && !st.parts && !fut) row.appendChild(h('button', { class: cls, type: 'button', role: 'listitem', 'aria-pressed': st.any ? 'true' : 'false', 'aria-label': label + '. Tap to tick it off', onclick: function () { var all = rd(EMBK) || {}, e = all[l.id] = all[l.id] || { days: {} }; e.days[k] = !e.days[k]; wr(EMBK, all); var slot = document.querySelector('.bt-thisweek'); if (slot) slot.replaceWith(thisWeek()); } }, kids));
        else if (l && st.parts && !fut) row.appendChild(h('a', { class: cls, href: '#Vagal', role: 'listitem', 'aria-label': label }, kids));
        else row.appendChild(h('span', { class: cls, role: 'listitem', 'aria-label': label }, kids));
      })(i);
    }
    return row;
  }
  function thisWeek() {
    var e = embodyNow();
    if (!e) return null;
    var name = e.l.title.replace(/^embodiment:\s*/i, ''), over = e.dayN > 7;
    var r = resource((e.l.res || [])[0]);
    return h('section', { class: 'bt-thisweek bt-tw-emb', 'aria-label': 'This week’s embodiment exercise' }, [
      h('div', { class: 'bt-tw-band' }, [
        h('span', { class: 'bt-embc-bolt bt-tw-bolt', 'aria-hidden': 'true', text: '⚡' }),
        h('div', { class: 'bt-tw-bt' }, [
          h('div', { class: 'bt-tw-chips' }, [h('span', { class: 'bt-embc-k', text: 'Take action · Embodiment' }), h('span', { class: 'bt-embc-day', text: over ? 'Day ' + e.dayN : 'Day ' + e.dayN + ' of 7' })]),
          h('span', { class: 'bt-tw-k', text: 'This week’s embodiment exercise' }),
          h('h2', { class: 'bt-tw-t', text: name }),
          r && r.parts ? h('span', { class: 'bt-embc-parts' }, r.parts.slice(0, 4).map(function (pid) { var pr = resource(pid); return pr ? h('span', { class: 'bt-embc-p' }, [emblem(pid), h('span', { text: pr.title })]) : null; })) : null
        ])
      ]),
      h('p', { class: 'bt-tw-s', text: over ? 'Keep it going until you start Week ' + wkN(e.w.week + 1) + '. The doing creates the change.' : (e.l.res || [])[0] === 'vagal' ? 'Your four daily practices: DOSE, Breathe, Pause, Move. Tap a day to see it.' : 'Tick off each day you do it.' }),
      weekStrip(e.l, e.from),
      h('a', { class: 'bt-btn lime bt-tw-go', href: lessonHref(e.l), text: '⚡ Do today’s ' + name + ' →' })
    ]);
  }
  function embodyCard(l, li, dn) {
    var name = l.title.replace(/^embodiment:\s*/i, ''), r = resource((l.res || [])[0]), e = embodyNow(), cur = e && e.l.id === l.id;
    var card = li.open ? h('a', { class: 'bt-embc' + (dn ? ' done' : '') + (cur ? ' cur' : ''), href: lessonHref(l) }) : h('div', { class: 'bt-embc lock' });
    card.appendChild(h('span', { class: 'bt-embc-bolt', 'aria-hidden': 'true', text: '⚡' }));
    card.appendChild(h('div', { class: 'bt-embc-top' }, [h('span', { class: 'bt-embc-k', text: 'Take action · Embodiment' }), cur ? h('span', { class: 'bt-embc-day', text: e.dayN > 7 ? 'Day ' + e.dayN : 'Day ' + e.dayN + ' of 7' }) : null, li.open ? null : icon('lock', 'bt-embc-lock')]));
    card.appendChild(h('b', { class: 'bt-embc-t', text: name }));
    card.appendChild(h('span', { class: 'bt-embc-d', text: li.open ? 'Learning is step one. This is the doing: the part that moves the needle the most.' : li.why }));
    if (r && r.parts) card.appendChild(h('span', { class: 'bt-embc-parts' }, r.parts.slice(0, 4).map(function (pid) { var pr = resource(pid); return pr ? h('span', { class: 'bt-embc-p' }, [emblem(pid), h('span', { text: pr.title })]) : null; })));
    if (li.open) card.appendChild(h('span', { class: 'bt-embc-go', text: dn ? '✓ Keep it going →' : 'Start doing →' }));
    if (li.open) {
      var tick = h('button', { class: 'bt-act-tick' + (dn ? ' on' : ''), type: 'button', 'aria-pressed': dn ? 'true' : 'false', 'aria-label': dn ? 'Done' : 'Mark as done', onclick: function (ev) { ev.preventDefault(); ev.stopPropagation(); markDone(l.id, !prog().done[l.id]); var y = window.scrollY; APP.reload(); window.scrollTo(0, y); setTimeout(celebrate, 300); } });
      tick.appendChild(icon('tick')); tick.appendChild(h('span', { text: dn ? 'Done' : 'Done?' }));
      card.appendChild(tick);
    }
    return card;
  }

  var mo = null;
  function watchSlots() {
    if (mo) return;
    var host = document.getElementById('app');
    var scan = function () {
      host.querySelectorAll('[data-slot="home-top"]').forEach(function (el) { if (!el.__filled) { el.__filled = true; fillHomeTop(el); } });
      host.querySelectorAll('[data-slot="act-video"]').forEach(function (el) { if (!el.__filled) { el.__filled = true; var f = findLesson(el.getAttribute('data-lesson')); if (f && (tx(f.l.video) || tx(f.l.vimeo))) { el.appendChild(videoBlock(f.l, f.l.id)); if (tx(f.l.desc)) el.appendChild(h('p', { class: 'bt-act-desc', text: f.l.desc })); } } });
      host.querySelectorAll('[data-slot="disprove"]').forEach(function (el) { var f = pdData().focus || ''; if (!el.__dis) { el.__focus = f; disproveActivity(el); } else if (el.__focus !== f) { el.__focus = f; el.__dis.setBelief(f); } });
      host.querySelectorAll('[data-slot="proof-scale"]').forEach(function (el) { if (!el.__ps) { el.__ps = 1; el.innerHTML = proofScaleSvg({ anim: true }); } });
      host.querySelectorAll('section.rs-vagal:not(.lock)').forEach(function (el) { if (!el.querySelector('.bt-vparts')) el.appendChild(vagalParts()); });
      host.querySelectorAll('section.rs-breathe').forEach(function (el) { if (!el.querySelector('.bt-alsoin')) { var rr = el.querySelector('.rrow'); if (rr) rr.insertBefore(h('span', { class: 'bt-alsoin' }, ['⚡ Part of your Vagal Tone Workout']), rr.firstChild); } });
      host.querySelectorAll('[data-slot="emb"]').forEach(function (el) { var id = el.getAttribute('data-res'); if (el.__res !== id) { el.__res = id; el.innerHTML = ''; el.appendChild(emblem(id)); } });
    };
    mo = new MutationObserver(scan); mo.observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-res'] }); scan(); return;
    mo = new MutationObserver(scan); mo.observe(host, { childList: true, subtree: true }); scan();
  }

  /* ---------------- native views ---------------- */
  function pageHead(kicker, title, sub) {
    return h('header', { class: 'bt-ph' }, [
      h('span', { class: 'bt-ph-k', text: kicker }), h('h1', { class: 'bt-ph-t', text: title }), sub ? h('p', { class: 'bt-ph-s', text: sub }) : null,
      h('span', { class: 'bt-ph-wave', 'aria-hidden': 'true' })
    ]);
  }
  function waves(root) { root.querySelectorAll('.bt-ph-wave').forEach(function (s) { s.innerHTML = '<svg viewBox="0 0 400 30" preserveAspectRatio="none"><path d="M0 15 Q 25 0 50 15 T 100 15 T 150 15 T 200 15 T 250 15 T 300 15 T 350 15 T 400 15" fill="none" stroke="#F1F9A6" stroke-width="2.5" stroke-linecap="round"/></svg>'; }); }
  var ICONS = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
    tick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1C12.7 7.3 16.7 11.3 23 12C16.7 12.7 12.7 16.7 12 23C11.3 16.7 7.3 12.7 1 12C7.3 11.3 11.3 7.3 12 1Z" fill="currentColor"/></svg>'
  };
  function icon(name, cls) { var s = h('span', { class: 'bt-ic ' + (cls || ''), 'aria-hidden': 'true' }); s.innerHTML = ICONS[name]; return s; }
  function back(label, hash) { return h('a', { class: 'bt-back', href: hash, text: '← ' + label }); }

  /* ---------------- progress journey + celebrations ---------------- */
  var CHEERS = [
    [0, 'Your journey starts here', 'Every lesson you finish lights up the path.'],
    [1, 'You’ve lit the spark', 'The hardest part is starting, and you’ve started.'],
    [25, 'Look at you go', 'You’re building the habit of showing up for yourself.'],
    [50, 'Over halfway there', 'Half the program done. Your brain is literally rewiring.'],
    [75, 'The finish line’s in sight', 'Keep going, future you is cheering.'],
    [100, 'You did the damn thing', 'Every single lesson. I’m so proud of you.']
  ];
  function journey() {
    var p = prog(), L = locks(), weeks = course().weeks, st = stats();
    var pct = st.total ? Math.round(100 * st.done / st.total) : 0;
    var cheer = CHEERS.filter(function (c) { return pct >= c[0] && (c[0] > 0 || st.done === 0); }).pop() || CHEERS[0];
    if (st.done > 0 && pct < 25) cheer = CHEERS[1];
    var cur = upNext(), curWeek = cur ? cur.w.week : null;
    var nodes = weeks.map(function (w) {
      var ls = w.lessons || [], done = ls.filter(function (l) { return p.done[l.id]; }).length;
      var state = ls.length && done === ls.length ? 'done' : w.week === curWeek ? 'here' : (L.weeks[w.week] && L.weeks[w.week].open && done) ? 'here' : (L.weeks[w.week] || {}).open ? 'open' : 'lock';
      return { w: w, state: state, frac: ls.length ? done / ls.length : 0 };
    });
    var weeksDone = nodes.filter(function (n) { return n.state === 'done'; }).length;
    // winding path, one stop per week
    var gap = 86, W = 40 + gap * (nodes.length - 1) + 40, H = 150, pts = nodes.map(function (n, i) { return [40 + i * gap, i % 2 ? 98 : 52]; });
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], mx = (a[0] + b[0]) / 2; d += ' C' + mx + ' ' + a[1] + ' ' + mx + ' ' + b[1] + ' ' + b[0] + ' ' + b[1]; }
    var lastDone = -1; nodes.forEach(function (n, i) { if (n.state === 'done') lastDone = i; });
    var hereIdx = nodes.map(function (n) { return n.state; }).indexOf('here');
    var reach = hereIdx >= 0 ? hereIdx : lastDone;
    var svg = '<svg class="bt-jy-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Your progress through the program: ' + weeksDone + ' of ' + nodes.length + ' parts finished">';
    svg += '<path d="' + d + '" fill="none" stroke="rgba(246,214,207,.25)" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/>';
    if (reach > 0) { var dd = 'M' + pts[0][0] + ' ' + pts[0][1]; for (var k = 1; k <= reach; k++) { var a2 = pts[k - 1], b2 = pts[k], m2 = (a2[0] + b2[0]) / 2; dd += ' C' + m2 + ' ' + a2[1] + ' ' + m2 + ' ' + b2[1] + ' ' + b2[0] + ' ' + b2[1]; } svg += '<path class="bt-jy-lit" d="' + dd + '" fill="none" stroke="#F1F9A6" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 8"/>'; }
    nodes.forEach(function (n, i) {
      var x = pts[i][0], y = pts[i][1], lab = 'Wk ' + (n.w.week === 0 ? 1 : wkN(n.w.week)), ly = i % 2 ? y + 34 : y - 26;
      svg += '<g class="bt-jy-n ' + n.state + '" style="animation-delay:' + (i * 0.08) + 's">';
      if (n.state === 'here') svg += '<circle class="bt-jy-glow" cx="' + x + '" cy="' + y + '" r="24" fill="#F4C2F7" opacity=".35"/>';
      if (n.state === 'here' && n.frac > 0) { var r = 21, c = 2 * Math.PI * r; svg += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="#F1F9A6" stroke-width="3" stroke-dasharray="' + (c * n.frac).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 ' + x + ' ' + y + ')"/>'; }
      svg += '<circle cx="' + x + '" cy="' + y + '" r="17" fill="' + (n.state === 'done' ? '#3E9B4F' : n.state === 'here' ? '#F4C2F7' : n.state === 'open' ? '#FFF4EE' : '#74140E') + '" stroke="' + (n.state === 'lock' ? 'rgba(232,185,174,.5)' : '#1F1412') + '" stroke-width="2"/>';
      if (n.state === 'done') svg += '<path d="M' + (x - 7) + ' ' + y + 'l5 5 9-10" fill="none" stroke="#FFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
      else if (n.state === 'lock') svg += '<rect x="' + (x - 5.5) + '" y="' + (y - 1) + '" width="11" height="8" rx="2" fill="#E8B9AE"/><path d="M' + (x - 3.5) + ' ' + (y - 1) + 'v-2.5a3.5 3.5 0 0 1 7 0V' + (y - 1) + '" fill="none" stroke="#E8B9AE" stroke-width="1.8"/>';
      else svg += '<text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="700" font-size="15" fill="#4E0C08">' + (n.w.week === 0 ? '★' : Number(n.w.week) === 99 ? '$' : wkN(n.w.week)) + '</text>';
      svg += '<text x="' + x + '" y="' + ly + '" text-anchor="middle" font-family="Poppins, sans-serif" font-size="11" font-weight="600" fill="' + (n.state === 'lock' ? 'rgba(246,214,207,.55)' : '#F6D6CF') + '">' + lab + '</text>';
      if (n.state === 'here') svg += '<g class="bt-jy-you"><path d="M' + x + ' ' + (y - 50) + 'C' + (x + 1) + ' ' + (y - 43) + ' ' + (x + 5) + ' ' + (y - 39) + ' ' + (x + 11) + ' ' + (y - 38) + 'C' + (x + 5) + ' ' + (y - 37) + ' ' + (x + 1) + ' ' + (y - 33) + ' ' + x + ' ' + (y - 26) + 'C' + (x - 1) + ' ' + (y - 33) + ' ' + (x - 5) + ' ' + (y - 37) + ' ' + (x - 11) + ' ' + (y - 38) + 'C' + (x - 5) + ' ' + (y - 39) + ' ' + (x - 1) + ' ' + (y - 43) + ' ' + x + ' ' + (y - 50) + 'Z" fill="#F1F9A6" stroke="#1F1412" stroke-width="1.2"/></g>';
      svg += '</g>';
    });
    svg += '</svg>';
    var map = h('div', { class: 'bt-jy-map' }); map.innerHTML = svg;
    var ring = h('div', { class: 'bt-jy-ring', style: '--p:' + pct }, [h('b', { text: pct + '%' }), h('span', { text: 'done' })]);
    var box = h('section', { class: 'bt-jy' }, [
      h('div', { class: 'bt-jy-top' }, [ring, h('div', { class: 'bt-jy-txt' }, [
        h('span', { class: 'bt-jy-k', text: 'Your Breakthrough journey' }),
        h('b', { class: 'bt-jy-t', text: cheer[1] }),
        h('span', { class: 'bt-jy-s', text: cheer[2] })
      ])]),
      map,
      h('div', { class: 'bt-jy-stats' }, [
        h('div', null, [h('b', { text: String(st.done) }), h('span', { text: 'lessons done' })]),
        h('div', null, [h('b', { text: String(weeksDone) }), h('span', { text: weeksDone === 1 ? 'part complete' : 'parts complete' })]),
        h('div', null, [h('b', { text: String(Object.keys((comp().j) || {}).filter(function (k) { return tx(comp().j[k]); }).length) }), h('span', { text: 'notebook entries' })])
      ])
    ]);
    setTimeout(function () { var here = map.querySelector('.bt-jy-n.here'); if (here && map.scrollWidth > map.clientWidth) { var bb = here.getBBox(); map.scrollLeft = Math.max(0, bb.x - map.clientWidth / 2 + 20); } }, 60);
    return box;
  }
  // a party the first time each week (and the whole program) is finished
  function celebrate() {
    var p = prog(), seen = p.cheered || {}, fresh = null;
    course().weeks.forEach(function (w) { var ls = w.lessons || []; if (ls.length && ls.every(function (l) { return p.done[l.id]; }) && !seen[w.week]) fresh = w; });
    var st = stats(), all = st.total && st.done === st.total && !seen.all;
    if (!fresh && !all) return;
    saveProg(function (q) { q.cheered = q.cheered || {}; if (fresh) q.cheered[fresh.week] = Date.now(); if (all) q.cheered.all = Date.now(); });
    var title = all ? 'You finished the whole program!' : (fresh.week === 0 ? 'Introduction complete!' : wkL(fresh.week) + ' complete!');
    var msg = all ? 'Every lesson, every question, every bit of showing up. Take a second and let that land. I’m so proud of you.' : (fresh.week === 0 ? 'You’ve set your intentions and set yourself up for success. Now the real work begins.' : 'That’s a whole week of showing up for yourself. Give yourself the credit, you earned it.');
    if (!all && fresh.week === 0 && !(isSelf() && startedBefore())) { readyForCall(); return; }
    party(title, msg, 'Hell yes');
  }
  // 1:1: the introduction is done, so they're ready for the first call. Two ways forward.
  function readyForCall() {
    if (document.getElementById('bt-tour')) { setTimeout(readyForCall, 900); return; }
    var bg = h('div', { class: 'bt-party', role: 'dialog', 'aria-label': 'You’re ready for your first call' });
    var conf = h('div', { class: 'bt-confetti', 'aria-hidden': 'true' }), cols = ['#F1F9A6', '#F4C2F7', '#F28C3B', '#D3302B', '#FFF4EE', '#3E9B4F'];
    for (var i = 0; i < 70; i++) conf.appendChild(h('i', { style: 'left:' + Math.round(Math.random() * 100) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (Math.random() * 0.8).toFixed(2) + 's;animation-duration:' + (2.2 + Math.random() * 1.6).toFixed(2) + 's' }));
    var close = function () { bg.remove(); };
    var wk1 = (course().weeks.filter(function (w) { return w.week === 1; })[0] || {}).lessons || [];
    var card = h('div', { class: 'bt-party-card bt-ready-card' }, [
      h('button', { class: 'bt-vdone-x', type: 'button', 'aria-label': 'Close', text: '✕', onclick: close }),
      icon('star', 'bt-party-star'),
      h('b', { text: isSelf() ? 'You’re all set up. Week 2 is open!' : 'Great! You’re ready for your first call with Sav' }),
      h('p', { text: isSelf() ? (isOpen(2) ? 'Week 3 is open for you too. You’ll get a notification and an email each time a new week opens.' : 'Each lesson unlocks once you’ve finished the one before it. Week 3 is opening soon, and you’ll get a notification and an email the moment it’s ready.') : 'You can either wait, or get ahead on your Week 2 lessons.' }),
      h('p', { class: 'bt-ready-q' }, [h('span', { text: 'If you want to change…' }), h('span', { text: 'When do we take action? ' }), h('strong', { text: 'NOW.' })]),
      h('div', { class: 'bt-ready-btns' }, [
        h('button', { class: 'bt-btn lime', type: 'button', text: 'Start Week 2 →', onclick: function () { close(); goHref(wk1[0] ? lessonHref(wk1[0]) : '#Course'); } }),
        h('button', { class: 'bt-btn ghost', type: 'button', text: 'Take a tour of the app', onclick: function () { close(); goHref('#Dashboard'); setTimeout(appTour, 700); } })
      ])
    ]);
    bg.appendChild(conf); bg.appendChild(card);
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    document.body.appendChild(bg);
  }
  function party(title, msg, btn, onClose) {
    if (document.getElementById('bt-tour')) { setTimeout(function () { party(title, msg, btn, onClose); }, 900); return; }
    var done0 = false, closeIt = function () { bg.remove(); if (!done0 && onClose) { done0 = true; setTimeout(onClose, 250); } };
    var bg = h('div', { class: 'bt-party', role: 'dialog', 'aria-label': title });
    var conf = h('div', { class: 'bt-confetti', 'aria-hidden': 'true' });
    var cols = ['#F1F9A6', '#F4C2F7', '#F28C3B', '#D3302B', '#FFF4EE', '#3E9B4F'];
    for (var i = 0; i < 70; i++) conf.appendChild(h('i', { style: 'left:' + Math.round(Math.random() * 100) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (Math.random() * 0.8).toFixed(2) + 's;animation-duration:' + (2.2 + Math.random() * 1.6).toFixed(2) + 's;transform:rotate(' + Math.round(Math.random() * 360) + 'deg)' }));
    var card = h('div', { class: 'bt-party-card' }, [icon('star', 'bt-party-star'), h('b', { text: title }), h('p', { text: msg }),
      h('button', { class: 'bt-btn lime', type: 'button', text: btn || 'Hell yes', onclick: function () { closeIt(); } })]);
    bg.appendChild(conf); bg.appendChild(card);
    bg.addEventListener('click', function (e) { if (e.target === bg) closeIt(); });
    document.body.appendChild(bg);
  }

  function CourseView(root) {
    var st = stats(), p = prog(), L = locks();
    root.appendChild(pageHead('Breakthrough', 'Your course', st.done + ' of ' + st.total + ' lessons done'));
    var wrap = h('div', { class: 'bt-wrap' }, [back('Home', '#Dashboard'), journey()]);
    setTimeout(celebrate, 500);
    var cc = continueCard(); if (cc) wrap.appendChild(cc);
    wrap.appendChild(h('p', { class: 'bt-course-note', text: paceNote() }));
    course().weeks.forEach(function (w) {
      var wl = L.weeks[w.week] || {}, open = !!wl.open, ls = w.lessons || [];
      var done = ls.filter(function (l) { return p.done[l.id]; }).length;
      var current = ls.some(function (l) { return L.lessons[l.id] && L.lessons[l.id].open && !p.done[l.id]; });
      var box = h('details', { class: 'bt-wk' + (open ? '' : ' lock'), open: current ? 'open' : null }, [
        h('summary', null, [
          w.week === 0 ? icon('star', 'bt-wk-n') : h('span', { class: 'bt-wk-n', text: Number(w.week) === 99 ? '$' : String(wkN(w.week)) }),
          h('span', { class: 'bt-wk-t' }, [h('b', { text: w.week === 0 ? 'Week 1 · ' + w.title : wkL(w.week) + (w.title && w.title !== 'Coming soon' ? ' · ' + w.title : '') }),
            h('span', { text: !open ? wl.why + (ls.length ? '' : ' · lessons coming soon') : !ls.length ? 'Lessons coming soon' : done + ' of ' + ls.length + ' done' })]),
          !open ? icon('lock', 'bt-wk-lock') : ls.length && done === ls.length ? icon('tick', 'bt-wk-done') : h('span', { class: 'bt-wk-ring', style: '--p:' + (ls.length ? Math.round(100 * done / ls.length) : 0), 'aria-hidden': 'true' })
        ])
      ]);
      var list = h('div', { class: 'bt-ls' });
      var inline = {}, upId = (upNext() || { l: {} }).l.id;
      ls.forEach(function (l) {
        var li = L.lessons[l.id] || {}, dn = !!p.done[l.id], pc = dn ? 100 : (p.pct[l.id] || 0);
        if (isEmbody(l)) { var ec = embodyCard(l, li, dn); if ((l.res || [])[0]) inline[l.res[0]] = 1; list.appendChild(ec); return; }
        if (isActivityCard(l)) { var ac = activityCard(l, li, dn); if (ac) { inline[l.res[0]] = 1; list.appendChild(ac); return; } }
        var row = li.open ? h('a', { class: 'bt-l' + (dn ? ' done' : '') + (!dn && l.id === upId ? ' cur' : ''), href: '#Lesson-' + l.id }) : h('div', { class: 'bt-l lock' });
        if (li.open && !dn && l.id === upId) row.setAttribute('aria-label', 'You’re up to: ' + l.title);
        row.appendChild(icon(!li.open ? 'lock' : dn ? 'tick' : 'play', 'bt-l-ic'));
        row.appendChild(h('span', { class: 'bt-l-t' }, [h('span', { text: l.title }),
          !li.open ? h('span', { class: 'bt-l-why', text: li.why }) : null,
          pc > 0 && !dn ? h('span', { class: 'bt-bar sm' }, [h('span', { style: 'width:' + pc + '%' })]) : null]));
        var tt = timeTag(l); if (tt) row.appendChild(tt);
        list.appendChild(row);
      });
      var wres = (w.res || []).filter(function (id) { return !inline[id]; }).map(resource).filter(Boolean);
      if (wres.length) list.appendChild(h('div', { class: 'bt-wk-res' }, [h('span', { text: w.week === 0 ? 'Start-here resources' : 'This week’s resources' })].concat(wres.map(function (r) { return resChip(r, open); }))));
      if (!ls.length && !wres.length) list.appendChild(h('p', { class: 'bt-l-why', style: 'padding:4px 10px 0', text: 'Lessons for this week are on their way.' }));
      box.appendChild(list);
      wrap.appendChild(box);
    });
    root.appendChild(wrap); waves(root);
  }
  /* little logo for each app tool, so activity cards are easy to spot */
  var EMBLEM = {
    energy: '<rect x="12" y="20" width="36" height="24" rx="5" fill="#FFF4EE" stroke="#1F1412" stroke-width="2.5"/><rect x="48" y="27" width="5" height="10" rx="1.5" fill="#1F1412"/><rect class="em-fill" x="16" y="24" width="20" height="16" rx="2.5" fill="#5FA052"/><path d="M30 16l-6 14h7l-4 12 11-16h-7l4-10z" fill="#F1F9A6" stroke="#1F1412" stroke-width="2" stroke-linejoin="round"/>',
    vagal: '<path d="M8 40c6-10 10-10 16 0s10 10 16 0 10-10 16 0" fill="none" stroke="#1F1412" stroke-width="3" stroke-linecap="round"/><path class="em-beat" d="M32 30c-8-6-10-9.5-8-13 1.8-2.8 5.6-2.3 8 1.2 2.4-3.5 6.2-4 8-1.2 2 3.5 0 7-8 13z" fill="#D3302B" stroke="#1F1412" stroke-width="1.5"/>',
    breathe: '<circle class="em-breathe" cx="32" cy="32" r="14" fill="#BFD7F2" stroke="#1F1412" stroke-width="2.5"/><circle cx="32" cy="32" r="23" fill="none" stroke="#1F1412" stroke-width="1.8" stroke-dasharray="3 5"/><circle cx="32" cy="9" r="4" fill="#F1F9A6" stroke="#1F1412" stroke-width="1.8"/>',
    dose: '<rect x="8" y="14" width="22" height="16" rx="5" fill="#F1F9A6" stroke="#1F1412" stroke-width="2.2"/><rect x="34" y="14" width="22" height="16" rx="5" fill="#F4C2F7" stroke="#1F1412" stroke-width="2.2"/><rect x="8" y="34" width="22" height="16" rx="5" fill="#FFD9A8" stroke="#1F1412" stroke-width="2.2"/><rect x="34" y="34" width="22" height="16" rx="5" fill="#BFE3D0" stroke="#1F1412" stroke-width="2.2"/><g font-family="Poppins,sans-serif" font-weight="700" font-size="11" fill="#1F1412" text-anchor="middle"><text x="19" y="26">D</text><text x="45" y="26">O</text><text x="19" y="46">S</text><text x="45" y="46">E</text></g>',
    pause: '<path class="em-steam" d="M24 18c-3-4 3-6 0-10M32 18c-3-4 3-6 0-10M40 18c-3-4 3-6 0-10" fill="none" stroke="#A8231F" stroke-width="2" stroke-linecap="round"/><path d="M12 24h36v14a14 14 0 0 1-14 14h-8a14 14 0 0 1-14-14z" fill="#F4C2F7" stroke="#1F1412" stroke-width="2.5" stroke-linejoin="round"/><path d="M48 28h3a6 6 0 0 1 0 12h-4" fill="none" stroke="#1F1412" stroke-width="2.5"/><ellipse cx="30" cy="57" rx="20" ry="3" fill="#1F1412" opacity=".15"/><circle cx="30" cy="37" r="9.5" fill="#4E0C08"/><rect x="26.2" y="32.5" width="2.8" height="9" rx="1.1" fill="#F1F9A6"/><rect x="31" y="32.5" width="2.8" height="9" rx="1.1" fill="#F1F9A6"/>',
    move: '<circle cx="36" cy="12" r="5" fill="#F4C2F7" stroke="#1F1412" stroke-width="2.2"/><path d="M34 19l-6 14 8 6-4 14M28 33l-10 4M34 22l10 8 8-2M36 39l10 8" fill="none" stroke="#1F1412" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path class="em-twinkle" d="M12 14c.6 4 2.4 5.8 6 6.4-3.6.6-5.4 2.4-6 6.4-.6-4-2.4-5.8-6-6.4 3.6-.6 5.4-2.4 6-6.4z" fill="#F1F9A6" stroke="#1F1412" stroke-width="1.4"/>',
    proof: '<path d="M8 26v-4a2 2 0 0 1 2-2h10l3 3h17a2 2 0 0 1 2 2v31H8z" fill="#E9A6EE" stroke="#1F1412" stroke-width="2" stroke-linejoin="round"/><path class="em-twinkle" d="M16 18l2 4 4 .5-3 2.8.8 4.2-3.8-2-3.8 2 .8-4.2-3-2.8 4-.5z" fill="#F1F9A6" stroke="#1F1412" stroke-width="1.2"/><path d="M28 16l1.6 3.3 3.6.4-2.6 2.4.7 3.6-3.3-1.8-3.3 1.8.7-3.6-2.6-2.4 3.6-.4z" fill="#E4F27A" stroke="#1F1412" stroke-width="1.2"/><path d="M6 32h38l-2 24H8z" fill="#F4C2F7" stroke="#1F1412" stroke-width="2" stroke-linejoin="round"/><path d="M50 42l9 9" stroke="#4E0C08" stroke-width="6" stroke-linecap="round"/><circle cx="44" cy="34" r="11" fill="#FFFFFF" stroke="#1F1412" stroke-width="2.6"/><path d="M44 28c.5 3.2 1.8 4.5 5 5-3.2.5-4.5 1.8-5 5-.5-3.2-1.8-4.5-5-5 3.2-.5 4.5-1.8 5-5z" fill="#F1F9A6" stroke="#1F1412" stroke-width="1"/>',
    whatif: '<circle cx="32" cy="30" r="17" fill="#F4C2F7" stroke="#1F1412" stroke-width="2.5"/><circle cx="18" cy="50" r="4" fill="#F4C2F7" stroke="#1F1412" stroke-width="2"/><circle cx="11" cy="57" r="2.5" fill="#F4C2F7" stroke="#1F1412" stroke-width="1.6"/><text x="32" y="38" text-anchor="middle" font-family="Playfair Display,Georgia,serif" font-weight="700" font-size="22" fill="#4E0C08">?</text>',
    box: '<rect x="14" y="28" width="36" height="26" rx="3" fill="#E8B9AE" stroke="#1F1412" stroke-width="2.5"/><path d="M14 28l-6-10M50 28l6-10" stroke="#1F1412" stroke-width="2.5" stroke-linecap="round"/><g class="em-burst"><path d="M32 6v10M22 10l4 8M42 10l-4 8" stroke="#D3302B" stroke-width="2.5" stroke-linecap="round"/></g>',
    ub: '<path d="M6 46h52" stroke="#1F1412" stroke-width="3" stroke-linecap="round"/><path d="M10 46C18 24 46 24 54 46" fill="none" stroke="#D3302B" stroke-width="3.5"/><path d="M18 46V36M26 46V31M32 46V30M38 46V31M46 46V36" stroke="#1F1412" stroke-width="2"/>',
    rewind: '<circle cx="32" cy="32" r="22" fill="#F1F9A6" stroke="#1F1412" stroke-width="2.5"/><g class="em-spin"><path d="M31 22l-11 10 11 10zM45 22l-11 10 11 10z" fill="#4E0C08"/></g>',
    comehome: '<path d="M12 32L32 14l20 18v20H12z" fill="#FFD9A8" stroke="#1F1412" stroke-width="2.5" stroke-linejoin="round"/><path class="em-beat" d="M32 46c-7-5-9-8-7-11 1.6-2.4 5-2 7 1 2-3 5.4-3.4 7-1 2 3 0 6-7 11z" fill="#D3302B"/>',
    blueprint: '<rect x="10" y="12" width="44" height="40" rx="4" fill="#BFD7F2" stroke="#1F1412" stroke-width="2.5"/><path d="M10 24h44M10 36h44M24 12v40M40 12v40" stroke="#FFFFFF" stroke-width="1.4"/><path class="em-beat" d="M32 42c-7-5-9-8-7-11 1.6-2.4 5-2 7 1 2-3 5.4-3.4 7-1 2 3 0 6-7 11z" fill="#D3302B"/>',
    setup: '<rect x="14" y="10" width="36" height="46" rx="5" fill="#FFF4EE" stroke="#1F1412" stroke-width="2.5"/><path d="M21 24l3 3 6-6M21 37l3 3 6-6" stroke="#3E9B4F" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 25h10M34 38h10" stroke="#1F1412" stroke-width="2.2" stroke-linecap="round"/><path class="em-twinkle" d="M50 6c.5 4 2.5 6 6 6.5-3.5.5-5.5 2.5-6 6.5-.5-4-2.5-6-6-6.5 3.5-.5 5.5-2.5 6-6.5z" fill="#D3302B"/>',
    intent: '<path d="M3 50q4-3 8 0t8 0t8 0t8 0t8 0" fill="none" stroke="#6E7FB0" stroke-width="1.6" stroke-linecap="round"/><path d="M13 54V20M17 54V20M29 54V20M33 54V20" stroke="#BF4630" stroke-width="2.4" stroke-linecap="round"/><path d="M12.5 23h5M12.5 31h5M28.5 23h5M28.5 31h5" stroke="#BF4630" stroke-width="1.8"/><path d="M3 41Q9 33 15 20Q23 40 31 20Q36 31 44 41" fill="none" stroke="#1F1412" stroke-width="1.8" stroke-linecap="round"/><path d="M7 41v-3M11 41v-8M19 41v-14M23 41v-8M27 41v-14M35 41v-9M39 41v-4" stroke="#1F1412" stroke-width=".9"/><path d="M3 42H47" stroke="#1F1412" stroke-width="3.2" stroke-linecap="round"/><path d="M54 42V27" stroke="#1F1412" stroke-width="2"/><rect x="41" y="12" width="22" height="15" rx="3" fill="#1F1412"/><g class="em-neon"><rect x="41" y="12" width="22" height="15" rx="3" fill="none" stroke="#FF5FCB" stroke-width="1.2" opacity=".55"/><text x="52" y="23" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="700" font-size="8" fill="#FFD6F4" stroke="#FF5FCB" stroke-width=".5">WHY</text></g><path class="em-twinkle" d="M58 4c.4 2.6 1.6 3.8 4 4.2-2.4.4-3.6 1.6-4 4.2-.4-2.6-1.6-3.8-4-4.2 2.4-.4 3.6-1.6 4-4.2z" fill="#F1F9A6" stroke="#1F1412" stroke-width=".8"/>',

    star: '<path class="em-twinkle" d="M32 8l6.5 14.5L54 24l-11.5 10.5L46 50l-14-8-14 8 3.5-15.5L10 24l15.5-1.5z" fill="#F1F9A6" stroke="#1F1412" stroke-width="2.5" stroke-linejoin="round"/>'
  };
  function emblem(id) { var e = document.createElement('span'); e.className = 'bt-emb'; e.setAttribute('aria-hidden', 'true'); handDefs(); e.innerHTML = '<svg viewBox="0 0 64 64"><g filter="url(#bt-hand-s)">' + (EMBLEM[id] || EMBLEM.intent) + '</g></svg>'; return e; }
  var IN_PAGE = { intent: 1, setup: 1 };
  var PROOF_LESSON = 'w2l3';
  // files to download under a lesson (Google Drive), with a preview
  // Bonus: Nervous System Regulation (RSD edition) — Sav's reset steps, drawn out, right under the video
  var RSD_IG = 'https://www.instagram.com/reel/DYrKyjkzh_-/';
  var RSD_F = '<defs><filter id="rsf" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter></defs>';
  var INK = 'stroke="#4E0C08" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"';
  function rsdHead(cx, cy, face) { return '<circle cx="' + cx + '" cy="' + cy + '" r="9" fill="#FFF4EE" stroke="#4E0C08" stroke-width="2.4"/>' + (face === 'calm' ? '<path d="M' + (cx - 4) + ' ' + (cy - 1) + ' q2 -2 4 0 M' + (cx + 1) + ' ' + (cy - 1) + ' q2 -2 4 0 M' + (cx - 3) + ' ' + (cy + 4) + ' q3 2 6 0" ' + INK.replace('2.6', '1.5') + '/>' : '<path d="M' + (cx - 3) + ' ' + (cy + 3) + ' q3 3 6 0" ' + INK.replace('2.6', '1.5') + '/>'); }
  var RSD_ART = [
    // 1 breathe
    rsdHead(50, 26, 'calm') + '<path d="M50 35 L50 62 M50 62 L42 80 M50 62 L58 80 M50 44 L38 54 M50 44 L62 54" ' + INK + '/><path d="M40 52 q10 8 20 0" stroke="#E8338A" stroke-width="2" fill="none" stroke-dasharray="3 3"/><path d="M64 22 q10 -4 18 2 M64 30 q12 0 20 6" stroke="#7FB8E6" stroke-width="2.4" fill="none" stroke-linecap="round"/><text x="70" y="16" font-size="11" font-family="Patrick Hand SC,cursive" fill="#4E0C08">5 in</text><text x="68" y="50" font-size="11" font-family="Patrick Hand SC,cursive" fill="#4E0C08">5 out</text>',
    // 2 sway + check in
    rsdHead(50, 24) + '<path d="M50 33 C47 46 53 52 50 64 M50 64 L42 82 M50 64 L58 82 M50 42 L40 54 M50 42 L60 54" ' + INK + '/><path d="M26 40 q-6 10 0 20 M74 40 q6 10 0 20" stroke="#B9ADAA" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="50" cy="31" r="2.4" fill="#E5534B"/><circle cx="43" cy="38" r="2.4" fill="#E5534B"/><circle cx="57" cy="38" r="2.4" fill="#E5534B"/>',
    // 3 hand flapping
    rsdHead(50, 26) + '<path d="M50 35 L50 62 M50 62 L42 80 M50 62 L58 80 M50 44 L34 38 M50 44 L66 38" ' + INK + '/><path d="M28 34 l-6 -6 M30 30 l-2 -9 M34 30 l3 -8 M66 30 l-3 -8 M70 30 l2 -9 M72 34 l6 -6" stroke="#F2994A" stroke-width="2.2" stroke-linecap="round"/><path d="M22 44 q-4 -4 -2 -8 M78 44 q4 -4 2 -8" stroke="#B9ADAA" stroke-width="2" fill="none" stroke-linecap="round"/>',
    // 4 left + right tapping
    rsdHead(50, 24) + '<path d="M50 33 L50 62 M50 62 L42 80 M50 62 L58 80 M50 42 L60 50 L42 44 M50 42 L40 52 L58 46" ' + INK + '/><text x="22" y="40" font-size="12" font-family="Patrick Hand SC,cursive" fill="#E8338A">tap</text><text x="64" y="64" font-size="12" font-family="Patrick Hand SC,cursive" fill="#5FA052">tap</text>',
    // 5 grounding: lying down
    '<path d="M10 70 L90 70" stroke="#A5D88F" stroke-width="5" stroke-linecap="round"/>' + rsdHead(20, 56, 'calm') + '<path d="M29 58 L62 58 M62 58 L80 54 M62 58 L80 62 M40 58 L46 50 M48 58 L54 50" ' + INK + '/><path d="M30 76 l4 -4 M44 76 l4 -4 M58 76 l4 -4 M72 76 l4 -4" stroke="#5FA052" stroke-width="2" stroke-linecap="round"/>',
    // 6 weight on chest: a dog on the chest
    '<path d="M10 72 L90 72" stroke="#A5D88F" stroke-width="5" stroke-linecap="round"/>' + rsdHead(20, 58, 'calm') + '<path d="M29 60 L62 60 M62 60 L82 56 M62 60 L82 64" ' + INK + '/><path d="M34 52 C34 40 58 40 58 52 Z" fill="#E9C9A8" stroke="#4E0C08" stroke-width="2.2"/><circle cx="60" cy="44" r="7" fill="#E9C9A8" stroke="#4E0C08" stroke-width="2.2"/><path d="M58 37 l-3 -6 l5 3 M64 38 l3 -6 l-1 6" fill="#C9A27E" stroke="#4E0C08" stroke-width="1.6" stroke-linejoin="round"/><circle cx="62" cy="44" r="1.2" fill="#4E0C08"/><path d="M40 30 q4 -6 8 0 q4 -6 8 0 q-8 10 -8 10 q0 0 -8 -10z" fill="#F4C2F7" stroke="#4E0C08" stroke-width="1.6"/>',
    // 7 gratitude + reality check
    '<rect x="22" y="12" width="56" height="66" rx="8" fill="#FFF" stroke="#4E0C08" stroke-width="2.4"/><path d="M30 28 l4 4 l7 -8 M30 44 l4 4 l7 -8 M30 60 l4 4 l7 -8" stroke="#3DAA4A" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M46 30 h24 M46 46 h22 M46 62 h18" stroke="#E6C3E8" stroke-width="3" stroke-linecap="round"/><path d="M80 14 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.4"/>',
    // 8 reconnect with purpose: north star
    rsdHead(40, 52, 'calm') + '<path d="M40 61 L40 80 M40 68 L50 58 M40 68 L30 74" ' + INK + '/><path d="M70 10 C71 22 76 27 88 28 C76 29 71 34 70 46 C69 34 64 29 52 28 C64 27 69 22 70 10 Z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2" stroke-linejoin="round"/><path d="M50 56 L62 40" stroke="#B9ADAA" stroke-width="2" stroke-dasharray="3 3"/>',
    // 9 somatic dancing
    rsdHead(48, 22) + '<path d="M48 31 C52 44 46 50 50 60 M50 60 L38 78 M50 60 L64 72 L60 82 M49 40 L34 28 M49 40 L66 30" ' + INK + '/><text x="70" y="22" font-size="16" fill="#E8338A">♪</text><text x="18" y="52" font-size="14" fill="#5FA052">♫</text><path d="M24 70 q4 -4 8 0 M70 50 q4 -4 8 0" stroke="#B9ADAA" stroke-width="2" fill="none" stroke-linecap="round"/>',
    // 10 more swaying + movement
    rsdHead(50, 22, 'calm') + '<path d="M50 31 C46 44 54 50 50 62 M50 62 L44 82 M50 62 L56 82 M50 40 C40 44 36 52 30 50 M50 40 C60 46 64 40 70 48" ' + INK + '/><path d="M22 30 q-6 12 0 24 M78 30 q6 12 0 24" stroke="#B9ADAA" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
  ];
  var RSD_STEPS = [
    ['Breathe 5 seconds in, 5 seconds out', ['Slow diaphragmatic stomach breathing. In through the nose, out through the mouth.', 'I wasn’t trying to force myself to calm down. I was reminding my body: “Hey babe, we’re safe.”']],
    ['Swaying', ['I start gently swaying and checking in with my body.', 'Jaw tight? Shoulders up around my ears? Chest tight? Then, consciously relax those muscles.']],
    ['Hand flapping', ['Yep… hand flapping 😂', 'Stimming helps me release energy instead of bottling it all up.']],
    ['Left + right arm tapping', ['Alternating tapping between left and right arms.']],
    ['Grounding', ['Laying down and letting my body feel supported.']],
    ['Weight on chest', ['Hazel entered emotional support mode 🐶 You can also use a weighted blanket.', 'Deep pressure can help your body feel safe and held.']],
    ['Gratitude + reality checking', ['Reminding myself:'], ['I am here', 'I am safe', 'The words and the video cannot physically hurt me', 'I am in control of what I do next']],
    ['Reconnect with purpose', ['My purpose is bigger than one hard moment online, and shrinking or hiding won’t solve anything.']],
    ['Somatic dancing', ['Moving any leftover emotion out of my body.', 'Sometimes emotions need somewhere to go.']],
    ['More swaying + movement', ['Standing, swaying my torso and letting my arms just do their thing. A bit like the left and right body tapping.']]
  ];
  function rsdSteps() {
    var sec = h('section', { class: 'rsd' });
    sec.appendChild(h('div', { class: 'rsd-top' }, [h('span', { class: 'rsd-k', text: 'Breakdown of the reset steps 👇🏼' }),
      h('p', { text: 'You do NOT need a fancy device to regulate your nervous system, by the way. Though I find the Pulsetto vagus nerve stimulator really helpful.' }),
      h('a', { class: 'rsd-ig', href: RSD_IG, target: '_blank', rel: 'noopener' }, [h('span', { class: 'rsd-ig-ic', 'aria-hidden': 'true', text: '▶' }), h('span', null, [h('b', { text: 'Watch the original Instagram video' }), h('span', { text: 'Instagram · opens in a new tab' })])])]));
    sec.appendChild(h('ol', { class: 'rsd-steps' }, RSD_STEPS.map(function (st, i) {
      var art = h('div', { class: 'rsd-art' }); art.innerHTML = '<svg viewBox="0 0 100 90" role="img" aria-label="' + st[0] + '">' + RSD_F + '<g filter="url(#rsf)">' + RSD_ART[i] + '</g></svg>';
      return h('li', { class: 'rsd-s' }, [h('span', { class: 'rsd-n', text: String(i + 1) }), art, h('div', { class: 'rsd-t' }, [h('b', { text: st[0] })].concat(st[1].map(function (t) { return h('p', { text: t }); })).concat(st[2] ? [h('ul', { class: 'rsd-truths' }, st[2].map(function (t) { return h('li', { text: '✨ ' + t }); }))] : []))]);
    })));
    sec.appendChild(h('div', { class: 'rsd-music' }, [h('span', { class: 'rsd-mic', 'aria-hidden': 'true', text: '🎵' }), h('div', null, [h('b', { text: 'Also… music matters BIG TIME for me' }),
      h('p', { text: 'I started with my cortisol detox / 741hz playlist while laying down, then switched over to a nervous system regulation playlist.' }),
      h('p', { text: 'That last song in the video is connected to a really powerful memory for me and acts like an anchor to my purpose.' }),
      h('p', { class: 'rsd-em', text: 'Find songs that remind you who you are and why you’re here 🤍' })])]));
    sec.appendChild(h('p', { class: 'rsd-take', text: 'Take what works. Leave what doesn’t.' }));
    sec.appendChild(h('p', { class: 'rsd-save', text: 'Save this for the next time RSD or overwhelm decides to rock up uninvited 🤍' }));
    sec.appendChild(h('a', { class: 'rsd-pulse', href: 'https://pulsetto.tech', target: '_blank', rel: 'noopener' }, [h('span', { class: 'rsd-pulse-ic', 'aria-hidden': 'true', text: '🛒' }), h('span', null, [h('b', { text: 'Pulsetto vagus nerve stimulator' }), h('span', null, ['Use code ', h('code', { text: 'Neurospicy' }), ' at checkout for 10% off 🥹❤️'])])]));
    return sec;
  }
  /* ---------------- Money Magic (BONUS week): little activities right under the videos ----------------
     All saved together in 'bt-money-magic' (syncs like everything else). */
  var MM_K = 'bt-money-magic', MM_PLAYLIST = 'https://open.spotify.com/playlist/2szR02iEOewaYkWKufielC';
  function mmGet() { var d = rd(MM_K) || {}; return d; }
  function mmSet(fn) { var d = mmGet(); fn(d); d.at = Date.now(); wr(MM_K, d); mmBookSoon(); return d; }
  function mmTa(val, ph, rows, onv) { var t = h('textarea', { class: 'mm-in', rows: String(rows || 3), placeholder: ph || 'Write whatever comes up…' }); t.value = val || ''; var tm; t.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { onv(t.value); }, 350); }); t.addEventListener('blur', function () { onv(t.value); }); return t; }
  function mmIn(val, ph, onv, cls) { var t = h('input', { class: 'mm-in ' + (cls || ''), type: 'text', placeholder: ph || '' }); t.value = val || ''; t.addEventListener('input', function () { onv(t.value); }); return t; }
  function mmBox(kicker, title, sub, kids) { return h('section', { class: 'mm' }, [h('span', { class: 'mm-k', text: kicker }), h('h2', { class: 'mm-h', text: title }), sub ? h('p', { class: 'mm-s', text: sub }) : null].concat(kids)); }
  function mmToday() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  // Part 2: finish the sentences (the in-video activity)
  var MM_STEMS = ['Money is…', 'People with money are…', 'If I had more money…', 'If I lost all my money…', 'Money always…', 'Money never…', 'I deserve…', 'Rich people…', 'Poor people…', 'Success means…', 'Wealthy people…', 'Growing up, money was…', 'The hardest thing about money is…', 'The best thing about money is…', 'I wish money…'];
  function mmStems() {
    var st = mmGet().stems || {};
    return mmBox('Do it with me', 'Finish the sentences', 'First thing that pops into your head. Don’t edit, don’t judge, don’t try to sound positive. Pause the video and write at least three answers for each, or keep going until the flow runs out.',
      [h('ol', { class: 'mm-stems' }, MM_STEMS.map(function (q, i) {
        return h('li', null, [h('b', { text: q }), mmTa(st[i], 'Three quick answers…', 2, function (v) { mmSet(function (d) { d.stems = d.stems || {}; d.stems[i] = v; }); })]);
      })), h('p', { class: 'mm-done', text: 'Now zoom out. What keeps showing up?' })]);
  }
  // Part 2: money story timeline
  function mmStory() {
    var list = h('div', { class: 'mm-rows' });
    function draw() {
      list.innerHTML = ''; var rows = mmGet().story || [];
      if (!rows.length) rows = [{}];
      rows.forEach(function (r, i) {
        var set = function (k) { return function (v) { mmSet(function (d) { d.story = d.story || []; d.story[i] = Object.assign({}, d.story[i] || {}, (function () { var o = {}; o[k] = v; return o; })()); }); }; };
        var whose = h('div', { class: 'mm-seg' }, [['mine', 'Mine'], ['borrowed', 'Borrowed']].map(function (o) { return h('button', { type: 'button', class: 'mm-chip' + (r.whose === o[0] ? ' on' : ''), text: o[1], onclick: function () { set('whose')(r.whose === o[0] ? '' : o[0]); draw(); } }); }));
        list.appendChild(h('div', { class: 'mm-row' }, [
          h('span', { class: 'mm-row-n', text: String(i + 1) }),
          h('div', { class: 'mm-row-b' }, [
            mmIn(r.when, 'When? e.g. age 8, my first job', set('when'), 'sm'),
            mmTa(r.what, 'What happened, or what did you see or hear about money?', 2, set('what')),
            mmIn(r.rule, 'The money rule I picked up, e.g. “Money is hard to come by”', set('rule')),
            h('div', { class: 'mm-q' }, [h('span', { text: 'Is this rule mine, or did I pick it up from someone else?' }), whose])])]));
      });
    }
    draw();
    return mmBox('Your money story', 'Map where your money rules came from', 'One moment per card: something you saw, heard or lived around money growing up. Then name the rule it taught you.', [list,
      h('button', { type: 'button', class: 'mm-add', text: '+ Add another moment', onclick: function () { mmSet(function (d) { d.story = d.story || [{}]; if (!d.story.length) d.story.push({}); d.story.push({}); }); draw(); } })]);
  }

  // Part 3 + the bonus: money language swaps
  var MM_SWAPS = [['I can’t afford it', 'How can I afford it?'], ['It’s not in the budget', 'It’s not a priority right now'], ['I have to pay this bill', 'This is an investment in the life I’ve created'], ['I’m terrible with money', 'I’m becoming someone who manages money well'], ['There’s never enough', 'There’s enough, and more is on its way'], ['I don’t want to be broke', 'I want money to feel easy and safe']];
  function mmSwaps(bonus) {
    var SK = bonus ? 'flips' : 'swaps', mine = h('div', { class: 'mm-rows' });
    function draw() {
      mine.innerHTML = ''; var rows = (mmGet()[SK] || []).concat([{}]);
      rows.forEach(function (r, i) {
        var set = function (k) { return function (v) { mmSet(function (d) { d[SK] = d[SK] || []; d[SK][i] = Object.assign({}, d[SK][i] || {}); d[SK][i][k] = v; }); }; };
        mine.appendChild(h('div', { class: 'mm-swap mine' }, [mmIn(r.old, bonus ? 'I don’t want…' : 'What I say now', set('old')), h('span', { class: 'mm-arrow', 'aria-hidden': 'true', text: '→' }), mmIn(r.nw, bonus ? 'What I want instead' : 'What I’ll say instead', set('nw'))]));
      });
    }
    draw();
    var rf = resource('reframe');
    return mmBox(bonus ? 'Flip it' : 'Watch your language', bonus ? 'Give your RAS something useful to look for' : 'Swap your money words', bonus ? 'Your brain can’t look for a “don’t”. Turn each “I don’t want…” into what you do want.' : 'Here are some swaps to start with. Then catch your own and rewrite them, aiming for the next believable step.', [
      h('ul', { class: 'mm-swaps' }, MM_SWAPS.filter(function (s, i) { return bonus ? i >= 4 : i < 5; }).map(function (s) { return h('li', { class: 'mm-swap' }, [h('s', { text: s[0] }), h('span', { class: 'mm-arrow', 'aria-hidden': 'true', text: '→' }), h('b', { text: s[1] })]); })),
      h('h3', { class: 'mm-h3', text: 'Your own' }), mine,
      h('button', { type: 'button', class: 'mm-add', text: '+ Add another', onclick: function () { var s = mmGet()[SK] || []; if (s.length && !tx((s[s.length - 1] || {}).old) && !tx((s[s.length - 1] || {}).nw)) return; mmSet(function (d) { d[SK] = d[SK] || []; d[SK].push({}); }); draw(); } }),
      rf ? h('a', { class: 'mm-link', href: resHref(rf) }, [h('b', { text: 'Stuck on one? Try the Reframe Generator →' }), h('span', { text: 'It gives you new angles on any belief.' })]) : null]);
  }

  // Part 4: the conversation with money. Three chairs, one under the other, each with a sketch of where you sit.
  var MM_CHAIRS = [
    ['Chair one · You', 'Sit in your chair and talk to money. Say all of it: the frustration, the blame, the begging, the anger.', 'Money, I want to tell you…'],
    ['Chair two · Money', 'Get up and sit in money’s chair. Shake off being you. Now answer as money: how does it feel being treated this way? Where would it love to hang out more?', 'As money, I want you to know…'],
    ['Chair three · The observer', 'Move to the third chair and watch the two of them like a fly on the wall. What do you notice? What would make this relationship healthier? What advice would you give them both to reconcile their relationship?', 'Watching the two of them, I notice…']];
  function mmChairSide(x, y, right, fill) { // a chair from the side; right = facing right (back on the left)
    var b = right ? x - 44 : x + 44, f = right ? x + 40 : x - 40;
    return '<path d="M' + b + ' ' + (y - 96) + ' L' + b + ' ' + (y + 62) + ' M' + b + ' ' + y + ' L' + f + ' ' + y + ' M' + f + ' ' + y + ' L' + f + ' ' + (y + 62) + '" stroke="#4E0C08" stroke-width="7" stroke-linecap="round" fill="none"/>' +
      '<path d="M' + b + ' ' + (y - 12) + ' L' + f + ' ' + (y - 12) + ' L' + f + ' ' + (y + 6) + ' L' + b + ' ' + (y + 6) + 'Z" fill="' + fill + '" stroke="#4E0C08" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M' + b + ' ' + (y - 92) + ' q' + (right ? 14 : -14) + ' 40 0 76" fill="' + fill + '" stroke="#4E0C08" stroke-width="5"/>';
  }
  function mmChairFront(x, y, fill) {
    return '<rect x="' + (x - 40) + '" y="' + (y - 92) + '" width="80" height="70" rx="12" fill="' + fill + '" stroke="#4E0C08" stroke-width="5"/>' +
      '<path d="M' + (x - 50) + ' ' + (y - 18) + ' L' + (x + 50) + ' ' + (y - 18) + ' L' + (x + 44) + ' ' + y + ' L' + (x - 44) + ' ' + y + 'Z" fill="' + fill + '" stroke="#4E0C08" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M' + (x - 40) + ' ' + y + ' L' + (x - 44) + ' ' + (y + 50) + ' M' + (x + 40) + ' ' + y + ' L' + (x + 44) + ' ' + (y + 50) + '" stroke="#4E0C08" stroke-width="7" stroke-linecap="round"/>';
  }
  function mmChairSketch(at) {
    var P = [[190, 300], [610, 300], [400, 150]], p = P[at];
    var s = '<svg viewBox="0 -50 800 490" role="img" aria-label="Three chairs: you and money facing each other, the observer set back between them. You’re in chair ' + (at + 1) + '.">' +
      '<defs><filter id="mmrough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></defs>' +
      '<g filter="url(#mmrough)">' +
      '<path d="M40 372 Q400 356 760 374" stroke="#B9ADAA" stroke-width="4" fill="none" stroke-dasharray="14 12" stroke-linecap="round"/>' +
      '<path d="M372 168 Q300 220 240 268 M428 168 Q500 220 560 268" stroke="#B9ADAA" stroke-width="3.5" fill="none" stroke-dasharray="6 10" stroke-linecap="round"/>' +
      '<path d="M268 286 L532 286" stroke="#E8338A" stroke-width="3.5" fill="none" stroke-dasharray="4 12" stroke-linecap="round"/>' +
      mmChairSide(P[0][0], P[0][1], true, at === 0 ? '#F4C2F7' : '#FFF4EE') + mmChairSide(P[1][0], P[1][1], false, at === 1 ? '#F4C2F7' : '#FFF4EE') + mmChairFront(P[2][0], P[2][1], at === 2 ? '#F4C2F7' : '#FFF4EE') +
      '<circle cx="610" cy="236" r="26" fill="#F1F9A6" stroke="#4E0C08" stroke-width="4"/><text x="610" y="247" text-anchor="middle" font-family="Playfair Display,Georgia,serif" font-weight="700" font-size="32" fill="#4E0C08">$</text>' +
      '<path d="M362 34 q12 -16 24 0 q12 -16 24 0" stroke="#4E0C08" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="386" cy="40" r="5" fill="#4E0C08"/>' +
      '</g>' +
      '<g font-family="Patrick Hand SC,Patrick Hand,cursive" font-size="30" fill="#4E0C08" text-anchor="middle"><text x="190" y="418">1 · You</text><text x="610" y="418">2 · Money</text><text x="462" y="120" text-anchor="start">3 · Observer</text></g>' +
      '<g class="mm-ring"><ellipse cx="' + p[0] + '" cy="' + (p[1] - 10) + '" rx="96" ry="128" fill="none" stroke="#C9D400" stroke-width="7" stroke-linecap="round" transform="rotate(-6 ' + p[0] + ' ' + p[1] + ')"/><ellipse cx="' + (p[0] + 4) + '" cy="' + (p[1] - 14) + '" rx="104" ry="122" fill="none" stroke="#C9D400" stroke-width="3.5" stroke-dasharray="26 16" transform="rotate(4 ' + p[0] + ' ' + p[1] + ')"/>' +
      '<rect x="' + (p[0] - 92) + '" y="' + (p[1] - 186) + '" width="184" height="44" rx="22" fill="#F1F9A6" stroke="#1F1412" stroke-width="3"/><text x="' + p[0] + '" y="' + (p[1] - 156) + '" text-anchor="middle" font-family="Patrick Hand SC,Patrick Hand,cursive" font-size="26" fill="#1F1412">YOU’RE HERE</text></g></svg>';
    var d = h('figure', { class: 'mm-sketch' }); d.innerHTML = s; return d;
  }
  function mmChairs() {
    var d = mmGet().chairs || {};
    return mmBox('Do it with me', 'The conversation with money', 'Set up three chairs (or three spots on the floor) like the sketch. Pause the video when it’s time, and write as you go, one chair at a time.',
      MM_CHAIRS.map(function (c, i) {
        return h('div', { class: 'mm-chair' }, [
          h('div', { class: 'mm-chair-h' }, [h('span', { class: 'mm-row-n', text: String(i + 1) }), h('b', { class: 'mm-chair-t', text: c[0] })]),
          mmChairSketch(i),
          h('p', { class: 'mm-s', text: c[1] }),
          mmTa(d[i], c[2], 6, function (v) { mmSet(function (x) { x.chairs = x.chairs || {}; x.chairs[i] = v; }); }),
          i < 2 ? h('p', { class: 'mm-next', text: '↓ Now move to chair ' + (i + 2) }) : h('p', { class: 'mm-done', text: 'Beautiful. Take a breath, then answer your notebook questions below.' })]);
      }));
  }

  // Part 5: the $1,000 list + the money playlist
  function mmThousand() {
    var list = h('ol', { class: 'mm-list' }), count = h('span', { class: 'mm-count' }), nudge = h('p', { class: 'mm-nudge' });
    function upd() { var n = (mmGet().k1 || []).filter(function (x) { return tx(x); }).length; count.textContent = n + ' / 50'; count.style.setProperty('--p', Math.min(100, n * 2)); nudge.textContent = n >= 50 ? 'Fifty! Read it back. That’s what $1,000 can do. 🎉' : n >= 30 ? 'Past 30: this is where your brain starts to flip. Keep going.' : n >= 10 ? 'Keep pushing. Somewhere around 30, it starts to feel different.' : ''; }
    function draw() {
      list.innerHTML = ''; var it = mmGet().k1 || [], shown = 50;
      var add = function (i) { list.appendChild(h('li', null, [mmIn(it[i], i === 0 ? 'e.g. Feed my dogs for months' : '', function (v) { mmSet(function (d) { d.k1 = d.k1 || []; d.k1[i] = v; }); upd(); })])); };
      for (var i = 0; i < shown; i++) add(i);
      upd();
    }
    draw();
    var play = h('div', { class: 'mm-rows' }), pl = (mmGet().play || []);
    for (var i = 0; i < 5; i++) (function (i) { play.appendChild(mmIn(pl[i], ['I enjoy receiving money', 'I am safe while building wealth', 'Money supports me', 'I make thoughtful money decisions', 'I’m becoming someone who manages money well'][i], function (v) { mmSet(function (d) { d.play = d.play || []; d.play[i] = v; }); })); })(i);
    return h('div', { class: 'mm-stack' }, [
      mmBox('The $1,000 list', 'Write 50 things $1,000 could get you', 'Not 10, not 20. Fifty. Big, small, silly, practical.', [count, list, nudge]),
      mmBox('Your money playlist', 'Five lines to play on repeat', 'New beliefs that feel possible right now. Read them, record yourself saying them, play them in the car. The goal is familiarity, not motivation.', [play,
        h('a', { class: 'mm-link spot', href: MM_PLAYLIST, target: '_blank', rel: 'noopener' }, [h('span', { class: 'mm-spot', 'aria-hidden': 'true', text: '♫' }), h('span', null, [h('b', { text: 'Sav’s money manifestation playlist' }), h('span', { text: 'The one I played every morning in the shower. Spotify · opens in a new tab' })])])])]);
  }

  // Part 9: which money state are you in?
  var MM_STATES = [
    ['Straight through you', 'Money comes in and goes straight out.', 'The dropped potato. Put your oven mitts on: next time money lands, pause before it goes. Hold it a little longer, and notice any “I don’t deserve this” feeling.'],
    ['Held too tight', 'You save it and you’re scared to spend it.', 'The potato left in the oven. Money is meant to move. Spend a little on something you truly enjoy this week, and notice it comes back.'],
    ['Spend, guilt, save, repeat', 'The rollercoaster between the two.', 'Feast and famine. Before you spend or save, feet on the floor and breathe. Choose from calm, not from guilt.'],
    ['Flow', 'It comes, it goes, you enjoy it, you trust it’ll come back.', 'This is the goal. Keep celebrating money in and money out, and keep it moving.']];
  function mmState() {
    var out = h('div', { class: 'mm-state-out' }), btns = h('div', { class: 'mm-states' });
    function draw() {
      var s = mmGet().state; btns.innerHTML = '';
      MM_STATES.forEach(function (st, i) { btns.appendChild(h('button', { type: 'button', class: 'mm-st' + (s === i + 1 ? ' on' : ''), onclick: function () { mmSet(function (d) { d.state = i + 1; }); draw(); } }, [h('span', { class: 'mm-st-n', text: String(i + 1) }), h('span', null, [h('b', { text: st[0] }), h('span', { text: st[1] })])])); });
      out.innerHTML = ''; if (s) out.appendChild(h('p', null, [h('b', { text: 'Your next step: ' }), MM_STATES[s - 1][2]]));
    }
    draw();
    return mmBox('Quick check', 'Which money state are you in most?', 'Tap the one that sounds most like you right now. It can change, and that’s the point.', [btns, out]);
  }

  // Part 11: then vs now
  function mmEnd() {
    var then = tx((comp().j || {}).mm1_0);
    return mmBox('Then and now', 'What you wrote about money in Part 1', then ? null : 'You didn’t write one in Part 1. That’s okay: write how money felt back then in your notebook below, then today’s version.', then ? [h('blockquote', { class: 'mm-then', text: then }), h('p', { class: 'mm-s', text: 'Read it back. Then write today’s version in your notebook below.' })] : []);
  }

  // Part 12: find your frequency. Their answers become a picture of money, before and after.
  var MM_PIC = [['colour', 'Colour', 'e.g. dull green'], ['shape', 'Shape', 'e.g. a round bowl'], ['temp', 'Temperature', 'e.g. cold'], ['sound', 'Sound', 'e.g. silent'], ['move', 'Still or moving?', 'e.g. still, floating']];
  var MM_COL = [[/gold/, '#E7B416'], [/yellow|sun/, '#F6D531'], [/orange/, '#F2994A'], [/red|crimson/, '#E5534B'], [/pink|rose/, '#F4A3D6'], [/purple|violet|lilac|lavender/, '#A77BDB'], [/teal|aqua|turquoise/, '#36B3A8'], [/blue|navy/, '#5B8DEF'], [/green|emerald/, '#5DBB63'], [/silver/, '#C9D2DA'], [/grey|gray/, '#9C9393'], [/brown/, '#8B5E3C'], [/black/, '#2A2222'], [/white|clear/, '#F7F3F0'], [/rainbow/, 'rainbow']];
  function mmPicSvg(o, x, label) {
    o = o || {}; var c = String(o.colour || '').toLowerCase(), sh = String(o.shape || '').toLowerCase(), tp = String(o.temp || '').toLowerCase(), so = String(o.sound || '').trim(), mv = String(o.move || '').toLowerCase();
    var col = '#D9CFCB'; MM_COL.some(function (m) { if (m[0].test(c)) { col = m[1]; return true; } });
    var dull = /dull|dark|muddy|faded|grey|gray|dead/.test(c + ' ' + mv), bright = /bright|glow|radiant|shin|sparkl|vibrant|neon/.test(c + ' ' + sh + ' ' + mv);
    var fill = col === 'rainbow' ? 'url(#mmrb)' : col, op = dull ? 0.55 : 1, y = 200, r = 78;
    var hot = /hot|warm|burn|fire|toasty|summer/.test(tp), cold = /cold|cool|icy|ice|freez|chilly/.test(tp);
    var still = /still|stuck|static|dead|frozen|not moving|nothing|sitting/.test(mv) && !/not still/.test(mv), fast = /fast|vibrat|buzz|excit|bounc|danc|run|zoom|shak|wild/.test(mv), drift = !still && !fast && mv;
    var shape;
    if (/star/.test(sh)) shape = '<path d="M0 -84 L22 -26 L84 -26 L34 10 L52 72 L0 36 L-52 72 L-34 10 L-84 -26 L-22 -26 Z"/>';
    else if (/heart/.test(sh)) shape = '<path d="M0 70 C-90 10 -70 -70 0 -36 C70 -70 90 10 0 70 Z"/>';
    else if (/triang|pyramid/.test(sh)) shape = '<path d="M0 -84 L80 66 L-80 66 Z"/>';
    else if (/diamond|gem|crystal/.test(sh)) shape = '<path d="M0 -86 L66 0 L0 86 L-66 0 Z"/>';
    else if (/square|box|cube|brick|block|rect|note|bill|card|paper/.test(sh)) shape = '<rect x="-80" y="-56" width="160" height="112" rx="10"/>';
    else if (/bowl/.test(sh)) shape = '<path d="M-84 -14 L84 -14 Q80 70 0 70 Q-80 70 -84 -14 Z"/>';
    else if (/blob|cloud|morph|chang|wav|liquid|water|flow/.test(sh)) shape = '<path d="M-70 -30 C-80 -80 -10 -90 10 -60 C40 -96 96 -60 74 -10 C108 20 70 80 20 62 C-10 92 -76 76 -66 30 C-100 14 -92 -20 -70 -30 Z"/>';
    else shape = '<circle r="' + r + '"/>';
    var halo = hot ? '<circle r="118" fill="url(#mmhot)"/>' : cold ? '<circle r="118" fill="url(#mmcold)"/>' : bright ? '<circle r="112" fill="url(#mmglow)"/>' : '';
    var frost = cold ? '<g stroke="#9CC9F2" stroke-width="3" stroke-linecap="round"><path d="M-104 -60 l12 0 m-6 -6 l0 12"/><path d="M98 -40 l12 0 m-6 -6 l0 12"/><path d="M86 70 l12 0 m-6 -6 l0 12"/></g>' : '';
    var heat = hot ? '<g stroke="#F2994A" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"><path d="M-30 -110 q-8 -10 0 -20 q8 -10 0 -20"/><path d="M0 -112 q-8 -10 0 -20 q8 -10 0 -20"/><path d="M30 -110 q-8 -10 0 -20 q8 -10 0 -20"/></g>' : '';
    var motion = fast ? '<g stroke="#4E0C08" stroke-width="4" stroke-linecap="round" fill="none"><path d="M-118 -20 l-22 0 M-120 10 l-30 0 M-116 40 l-20 0 M118 -20 l22 0 M120 10 l30 0 M116 40 l20 0"/></g>' : drift ? '<g stroke="#4E0C08" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".7"><path d="M-130 60 q20 -14 40 0 q20 14 40 0"/><path d="M90 -70 q16 -10 32 0"/></g>' : '<g stroke="#B9ADAA" stroke-width="3" stroke-linecap="round" opacity=".8"><path d="M-70 98 L70 98"/></g>';
    var quiet = !so || /silen|quiet|nothing|none|no sound/i.test(so);
    var sound = quiet ? '<text x="0" y="148" text-anchor="middle" font-family="Patrick Hand SC,Patrick Hand,cursive" font-size="22" fill="#8A7471">' + (so ? '…' + mmEsc(so) + '…' : '') + '</text>'
      : '<g stroke="#E8338A" stroke-width="4" fill="none" stroke-linecap="round"><path d="M96 -10 q12 12 0 24"/><path d="M110 -24 q24 26 0 52"/></g><text x="0" y="148" text-anchor="middle" font-family="Patrick Hand SC,Patrick Hand,cursive" font-size="24" fill="#E8338A">♪ ' + mmEsc(so).slice(0, 34) + ' ♪</text>';
    var anim = fast ? 'mm-buzz' : drift ? 'mm-float' : '';
    return '<g transform="translate(' + x + ' 0)"><text x="0" y="52" text-anchor="middle" font-family="Patrick Hand SC,Patrick Hand,cursive" font-size="30" fill="#A8231F">' + label + '</text>' +
      '<g transform="translate(0 ' + y + ')">' + halo + heat + frost + motion + '<g class="' + anim + '"><g fill="' + fill + '" fill-opacity="' + op + '" stroke="#4E0C08" stroke-width="5" stroke-linejoin="round" filter="url(#mmrough2)">' + shape + '</g>' +
      (bright ? '<g fill="#FFF" opacity=".9"><path d="M-40 -40 l4 -10 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4z"/></g>' : '') + '</g>' + sound + '</g>' +
      '<text x="0" y="392" text-anchor="middle" font-family="Poppins,sans-serif" font-size="15" fill="#4A3A38">' + mmEsc([o.colour, o.shape, o.temp, o.move].filter(function (v) { return tx(v); }).join(' · ')).slice(0, 60) + '</text></g>';
  }
  function mmEsc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mmPicFull(pic) {
    pic = pic || {};
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 420" width="800" height="420"><defs>' +
      '<filter id="mmrough2" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>' +
      '<radialGradient id="mmhot"><stop offset="0" stop-color="#FFB25B" stop-opacity=".7"/><stop offset="1" stop-color="#FFB25B" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="mmcold"><stop offset="0" stop-color="#9CC9F2" stop-opacity=".7"/><stop offset="1" stop-color="#9CC9F2" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="mmglow"><stop offset="0" stop-color="#F1F9A6" stop-opacity=".9"/><stop offset="1" stop-color="#F1F9A6" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="mmrb" x1="0" x2="1"><stop offset="0" stop-color="#E5534B"/><stop offset=".25" stop-color="#F6D531"/><stop offset=".5" stop-color="#5DBB63"/><stop offset=".75" stop-color="#5B8DEF"/><stop offset="1" stop-color="#A77BDB"/></linearGradient>' +
      '<style>.mm-buzz{animation:mmbz .18s linear infinite}.mm-float{animation:mmfl 3s ease-in-out infinite}@keyframes mmbz{0%{transform:translate(0,0)}25%{transform:translate(2px,-2px)}50%{transform:translate(-2px,1px)}75%{transform:translate(1px,2px)}}@keyframes mmfl{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}@media (prefers-reduced-motion:reduce){.mm-buzz,.mm-float{animation:none}}</style></defs>' +
      '<rect width="800" height="420" rx="28" fill="#FFF4EE"/>' + mmPicSvg(pic.before, 200, 'Money, before') +
      '<path d="M372 196 q28 -14 56 0 m-14 -12 l14 12 l-16 10" stroke="#4E0C08" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' + mmPicSvg(pic.after, 600, 'My new money') + '</svg>';
  }
  function mmPic() {
    var view = h('figure', { class: 'mm-picview' }), t = null;
    function draw() { view.innerHTML = mmPicFull(mmGet().pic); clearTimeout(t); t = setTimeout(mmPicPng, 900); }
    function col(which, title, sub) {
      var v = (mmGet().pic || {})[which] || {};
      return h('div', { class: 'mm-pic ' + which }, [h('b', { class: 'mm-chair-t', text: title }), h('p', { class: 'mm-s', text: sub })].concat(MM_PIC.map(function (q) {
        return h('label', { class: 'mm-pl' }, [h('span', { text: q[1] }), mmIn(v[q[0]], q[2], function (x) { mmSet(function (dd) { dd.pic = dd.pic || {}; dd.pic[which] = Object.assign({}, dd.pic[which] || {}); dd.pic[which][q[0]] = x; }); draw(); })]);
      })));
    }
    draw();
    return mmBox('Do it with me', 'Find your money frequency', 'Close your eyes and picture money while Sav talks you through it. Write down what you see before you change anything. Your answers draw the picture.', [
      h('div', { class: 'mm-pics' }, [col('before', 'How money looks to me now', 'Don’t judge it, just describe it.'), col('after', 'My new picture of money', 'Now change it: warmer, brighter, more movement. One quality at a time.')]),
      view,
      h('button', { type: 'button', class: 'bt-btn lime', text: '⬇ Save my money picture', onclick: function () { mmPicPng(function (url) { if (!url) return; var a = document.createElement('a'); a.href = url; a.download = 'my-money-picture.png'; document.body.appendChild(a); a.click(); a.remove(); }); } }),
      h('p', { class: 'mm-done', text: 'Every time you think about money, think about your new picture.' })]);
  }
  // a still picture of it for their Becoming Book (and to download)
  function mmPicPng(cb) {
    try {
      var pic = mmGet().pic; if (!pic || !(pic.before || pic.after)) { if (cb) cb(null); return; }
      var img = new Image(), svg = mmPicFull(pic).replace(/<style>.*?<\/style>/, '');
      img.onload = function () { try { var c = document.createElement('canvas'); c.width = 800; c.height = 420; c.getContext('2d').drawImage(img, 0, 0, 800, 420); var url = c.toDataURL('image/png'); var cur = mmGet(); if (cur.picImg !== url) { cur.picImg = url; wr(MM_K, cur); mmBookSoon(); } if (cb) cb(url); } catch (e) { if (cb) cb(null); } };
      img.onerror = function () { if (cb) cb(null); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    } catch (e) { if (cb) cb(null); }
  }

  // Everything from Money Magic (activities + notebook answers) lives in ONE "My Money Story" entry in their Becoming Book,
  // kept up to date as they go.
  var mmBookT = null;
  function mmBookSoon() { clearTimeout(mmBookT); mmBookT = setTimeout(mmBook, 600); }
  function mmBook() {
    try {
      var m = mmGet(), j = comp().j || {}, w = course().weeks.filter(function (x) { return x.week === 99; })[0], data = {}, nonEmpty = function (v) { return Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : tx(v); };
      var clean = function (o) { Object.keys(o).forEach(function (k) { if (!nonEmpty(o[k])) delete o[k]; }); return o; };
      if (!w) return;
      (w.lessons || []).forEach(function (l) {
        var sec = {}, id = l.id;
        if (id === 'mm2') { var stv = m.stems || {}, so = {}; MM_STEMS.forEach(function (q, i) { if (tx(stv[i])) so[q] = tx(stv[i]); }); sec['Finish the sentences'] = so; }
        if (id === 'mm2') sec['My money story'] = (m.story || []).map(function (r) { return clean({ 'When': tx(r && r.when), 'What happened': tx(r && r.what), 'The rule I picked up': tx(r && r.rule), 'Mine or borrowed': r && r.whose === 'mine' ? 'Mine' : r && r.whose === 'borrowed' ? 'Borrowed' : '' }); }).filter(nonEmpty);
        if (id === 'mm3' || id === 'mm13') sec[id === 'mm3' ? 'My money language swaps' : 'My flips'] = (m[id === 'mm3' ? 'swaps' : 'flips'] || []).filter(function (r) { return r && (tx(r.old) || tx(r.nw)); }).map(function (r) { return tx(r.nw) ? (tx(r.old) ? tx(r.old) + ' → ' : '') + tx(r.nw) : tx(r.old); });
        if (id === 'mm4') sec['The conversation with money'] = clean({ 'Chair one: me': tx((m.chairs || {})[0]), 'Chair two: money': tx((m.chairs || {})[1]), 'Chair three: the observer': tx((m.chairs || {})[2]) });
        if (id === 'mm5') { sec['My $1,000 list'] = (m.k1 || []).map(tx).filter(Boolean); sec['My money playlist'] = (m.play || []).map(tx).filter(Boolean); }
        if (id === 'mm9' && m.state) sec['My money state'] = MM_STATES[m.state - 1][0];
        if (id === 'mm12') { var pic = m.pic || {}, lab = function (o) { var r = {}; MM_PIC.forEach(function (q) { if (tx((o || {})[q[0]])) r[q[1]] = tx(o[q[0]]); }); return r; }; if (m.picImg) sec['My money picture'] = m.picImg; sec['How money looked to me'] = lab(pic.before); sec['My new picture of money'] = lab(pic.after); }
        (l.prompts || []).forEach(function (q, i) { var a = tx(j[id + '_' + i]); if (a) sec[q[0]] = a; });
        if (tx(j[id + '_n'])) sec['My notes'] = tx(j[id + '_n']);
        clean(sec); if (Object.keys(sec).length) data[l.title] = sec;
      });
      var raw = rd('bt-saves'), d = raw && raw.items ? raw : { items: [] }, it = d.items.filter(function (x) { return x.id === 'money-story'; })[0], has = Object.keys(data).length;
      if (!has && !it) return;
      if (!has) { d.items = d.items.filter(function (x) { return x.id !== 'money-story'; }); wr('bt-saves', d); return; }
      if (it && JSON.stringify(it.data) === JSON.stringify(data)) return;
      if (!it) { it = { id: 'money-story', tool: 'money-magic', title: 'My Money Story' }; d.items.push(it); }
      it.data = data; it.at = Date.now(); wr('bt-saves', d);
    } catch (e) { console.warn('money story', e); }
  }
  function mmActivity(id) {
    try {
      if (id === 'mm2') return h('div', { class: 'mm-stack' }, [mmStems(), mmStory()]);
      if (id === 'mm3') return mmSwaps(false);
      if (id === 'mm4') return mmChairs();
      if (id === 'mm5') return mmThousand();
      if (id === 'mm9') return mmState();
      if (id === 'mm11') return mmEnd();
      if (id === 'mm12') return mmPic();
      if (id === 'mm13') return mmSwaps(true);
    } catch (e) { console.warn('money magic', e); }
    return null;
  }
  // Lesson 5 (week 4): ECT. What it changed for the people who did it, in their words, and the way to the ECT page
  var LESSON_ECT = { w4l5: 1 };
  var ECT_SHOTS = [
    ['et-tahlia-thanks.jpg', 'Thank you Sav for showing me I can have my body back. I am in control of my life and my decisions.', 'Tahlia'],
    ['t-tahlia-ptsd.jpg', 'This year I didn’t have a big PTSD flare up. This year was just another day. I never thought I would be able to say that.', 'Tahlia'],
    ['et-tahlia-learnt.jpg', 'What I learnt through the program and through ECT is that I was holding onto a lot of anger. That anger was making it harder for me to be in my body.', 'Tahlia'],
    ['et-fear.jpg', 'Had ECT this morning and released a lot of fear and hurt. Woke up super refreshed and the most energetic I’ve been in days.'],
    ['et-grief.jpg', 'After ECT, and being able to move through my grief, I have found myself having a bigger container for compassion and empathy.'],
    ['et-perfect.jpg', 'I’m less of a perfectionist since the last ECT session. I’m letting things go.'],
    ['et-guilt.jpg', 'ECT today was even more empowering because it was guilt and shame. Super stoked how things are going and how I’m feeling.'],
    ['et-grateful.jpg', 'You held space for me in ECT and helped get me to where I wanted to be and to let go. I have felt an incredible change in myself.'],
    ['et-tahlia-2sessions.jpg', 'Now I have done 2 sessions of ECT, the question I brought up in this call doesn’t feel as heavy.', 'Tahlia'],
    ['et-confidence.jpg', 'My confidence has improved even more since the last ECT session.'],
    ['et-help.jpg', 'Since I’ve had ECT, asking for help is easier and I actually do it.'],
    ['et-halfway.jpg', 'I’m half way through ECT and it has eased many knots.']
  ];
  // Week 3 embodiment: the Energy Audit, part 2. Why plan with your energy, and how, step by step. Then off to the Plan tab.
  /* ---------------- Lesson 3: Naming Emotions. The video is also an activity: build your anger or sadness blueprint underneath it.
     Answers save straight into the Emotional Blueprint (same place the resource keeps them). ---------------- */
  var EBK = 'emotional-blueprint-v1';
  var BP_Q = [
    ['body', 'What happens in your body when you feel this emotion?', 'How do you know you’re experiencing it? What changes?', 'I clench my jaw, furrow my brows, squint my eyes and ball my fists. My whole body tightens and my breathing gets shallow, sometimes I hold my breath. I get hot, my heart races, sometimes I shake, and my head can throb. It feels like pressure building inside me.'],
    ['triggers', 'What tends to trigger it?', 'Think about the times you’ve felt it before. What happened beforehand?', 'Feeling disrespected or treated unfairly, being misunderstood, feeling trapped, having my boundaries crossed, seeing an injustice, people being cruel to animals or vulnerable people. Sometimes it’s lots of little things building up over time.'],
    ['signs', 'What are the signs it’s building?', 'What happens between the trigger and it getting really intense? What tells you it’s time to release before the jar overflows?', 'I get irritable, snap at people, get sarcastic and resentful. Everything starts to annoy me. I hold a lot of tension in my body, I’m less patient, and I feel like I’m carrying pressure around all day.'],
    ['express', 'When you express it, what does it look like?', 'Not suppress. Express. What does your body naturally want to do?', 'Yelling or screaming, throwing things, tensing my whole body and letting out a big frustrated grunt, or moving the energy, like bouncing around ready to fight someone. It feels like a pressure cooker finally letting off steam.']
  ];
  var BP_CHIPS = {
    anger: { body: ['Clenched jaw', 'Furrowed brows', 'Balled fists', 'Whole body tightens', 'Shallow breathing', 'Holding my breath', 'Getting hot', 'Racing heart', 'Shaking', 'Throbbing head', 'Pressure building'],
      triggers: ['Feeling disrespected', 'Being treated unfairly', 'Being misunderstood', 'Feeling trapped', 'Boundaries crossed', 'Seeing an injustice', 'Cruelty to animals or vulnerable people', 'Little things building up'],
      signs: ['Irritable', 'Snapping at people', 'Sarcastic', 'Resentful', 'Everything annoys me', 'Constantly triggered', 'Tension in my body', 'Less patient', 'Carrying pressure all day'],
      express: ['Yelling or screaming', 'Throwing things', 'A big frustrated grunt', 'Tensing my whole body', 'Moving the energy', 'Stomping', 'Hitting a pillow', 'Ripping paper'] },
    sadness: { body: ['Heavy chest', 'Lump in my throat', 'Tears welling up', 'Tight throat', 'Drooping shoulders', 'Heavy arms and legs', 'Tired all over', 'A hollow feeling', 'Slow, sighing breaths', 'Wanting to curl up'],
      triggers: ['Feeling left out', 'Loss or change', 'Feeling unseen', 'Being let down', 'Disappointment', 'Missing someone', 'Rejection', 'Feeling alone'],
      signs: ['Withdrawing', 'Quieter than usual', 'Low energy', 'Teary at little things', 'Not wanting to talk', 'Scrolling to numb out', 'Sleeping more', 'Nothing feels fun'],
      express: ['Crying', 'Sobbing', 'Curling up', 'Rocking or swaying', 'Wanting a hug', 'Writing it out', 'Sad music', 'Wrapping up in a blanket'] }
  };
  var BP_EMO = { anger: ['Anger', '#D3302B', '#FBE1DF', '🔥', 'Quicker to lash out?'], sadness: ['Sadness', '#3B6FB6', '#DFEAF8', '💧', 'Quicker to cry?'] };
  var bpPick = null;
  function bpData() { var d = rd(EBK) || {}; d.blueprints = d.blueprints || {}; return d; }
  function bpHasAny(k) { var b = bpData().blueprints[k] || {}; return BP_Q.some(function (q) { return tx(b[q[0]] || ''); }); }
  function bpVideoPop() {
    if (bpHasAny('anger') || bpHasAny('sadness')) return;
    setTimeout(function () {
      if (document.getElementById('bt-bppop')) return;
      var close = function () { var m = document.getElementById('bt-bppop'); if (m) m.remove(); };
      document.body.appendChild(h('div', { id: 'bt-bppop', class: 'bt-party', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'This video is also an activity' }, [h('div', { class: 'bt-party-card bt-vdone-card' }, [
        h('button', { class: 'bt-vdone-x', type: 'button', 'aria-label': 'Close', text: '✕', onclick: close }),
        h('span', { class: 'bt-vdone-ic', 'aria-hidden': 'true', text: '✍️' }),
        h('h2', { text: 'Heads up: this video is also an activity' }),
        h('p', { text: 'Pick anger or sadness underneath the video. As I go through each question, write your answers below it, or tap the ones that fit. They save straight into your Emotional Blueprint.' }),
        h('div', { class: 'bt-row bt-nbn-btns' }, [h('button', { class: 'bt-btn lime', type: 'button', text: 'Got it, let’s go', onclick: function () { close(); var el = document.querySelector('.bpb'); if (el) try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) {} } })])])]));
    }, 700);
  }
  function bpBuilder() {
    var sec = h('section', { class: 'bt-card2 bpb' });
    var draw = function () {
      sec.innerHTML = '';
      var d = bpData(), k = bpPick || (bpHasAny('anger') ? 'anger' : bpHasAny('sadness') ? 'sadness' : null);
      sec.appendChild(h('span', { class: 'bt-wins-k', text: 'Build it as you watch' }));
      sec.appendChild(h('h2', { text: 'Your first emotional blueprint' }));
      sec.appendChild(h('p', { class: 'bt-sub', text: 'Every emotion has a pattern: how it shows up in your body, what sets it off, the signs it’s building, and how it wants to come out. There are no right or wrong answers. You’re not writing a textbook definition, you’re mapping how it shows up for you.' }));
      sec.appendChild(h('p', { class: 'bpb-q0', text: 'Start with anger or sadness, whichever comes more naturally to you right now.' }));
      sec.appendChild(h('div', { class: 'bpb-pick', role: 'radiogroup', 'aria-label': 'Which blueprint?' }, ['anger', 'sadness'].map(function (e) {
        var E = BP_EMO[e], on = k === e, has = bpHasAny(e);
        return h('button', { class: 'bpb-emo' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', style: '--c:' + E[1] + ';--l:' + E[2], onclick: function () { bpPick = e; draw(); } }, [h('span', { class: 'bpb-emo-i', 'aria-hidden': 'true', text: E[3] }), h('b', { text: E[0] }), h('span', { text: has ? '✓ Started' : E[4] })]);
      })));
      if (!k) return;
      var E = BP_EMO[k], bp = d.blueprints[k] || {};
      var box = h('div', { class: 'bpb-qs', style: '--c:' + E[1] + ';--l:' + E[2] });
      BP_Q.forEach(function (q, i) {
        var ta = h('textarea', { class: 'bt-in bpb-ta', rows: '3', placeholder: 'Write it your way…', 'aria-label': q[1] }); ta.value = bp[q[0]] || '';
        var st = h('span', { class: 'bpb-saved', 'aria-live': 'polite' }), t = null;
        var save = function () { var d2 = bpData(); d2.blueprints[k] = Object.assign({}, d2.blueprints[k] || {}); d2.blueprints[k][q[0]] = ta.value; wr(EBK, d2); st.textContent = '✓ Saved'; clearTimeout(t); t = setTimeout(function () { st.textContent = ''; }, 1600); };
        ta.addEventListener('input', function () { clearTimeout(ta.__t); ta.__t = setTimeout(save, 500); }); ta.addEventListener('blur', save);
        var chips = h('div', { class: 'bpb-chips' }, (BP_CHIPS[k][q[0]] || []).map(function (c) {
          var on0 = function () { return ta.value.toLowerCase().indexOf(c.toLowerCase()) >= 0; };
          var b = h('button', { class: 'bpb-chip' + (on0() ? ' on' : ''), type: 'button', 'aria-pressed': on0() ? 'true' : 'false', text: c, onclick: function () {
            if (on0()) { ta.value = ta.value.replace(new RegExp('(^|[,.]\\s*)' + c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[,.]|$)', 'i'), '$1').replace(/^[,.\s]+|[,\s]+$/g, '').replace(/,\s*,/g, ','); }
            else ta.value = tx(ta.value) ? ta.value.replace(/[\s.]+$/, '') + ', ' + c.toLowerCase() : c;
            b.classList.toggle('on', on0()); b.setAttribute('aria-pressed', on0() ? 'true' : 'false'); save();
          } });
          return b;
        }));
        box.appendChild(h('div', { class: 'bpb-q' }, [h('div', { class: 'bpb-qh' }, [h('span', { class: 'bpb-n', text: String(i + 1) }), h('div', null, [h('b', { text: q[1] }), h('span', { text: q[2] })])]),
          h('span', { class: 'bpb-tap', text: 'Tap any that fit, then add your own:' }), chips, ta, st,
          h('details', { class: 'bpb-ex' }, [h('summary', { text: 'Sav’s example (anger)' }), h('p', { text: q[3] })])]));
      });
      sec.appendChild(box);
      var other = k === 'anger' ? 'sadness' : 'anger';
      sec.appendChild(h('div', { class: 'bpb-end' }, [h('p', null, [h('b', { text: '✓ It all saves to your ' + E[0].toLowerCase() + ' blueprint as you go. ' }), 'Next, make your ' + other + ' one too, so you’ve got both.']),
        h('div', { class: 'bt-row' }, [h('button', { class: 'bt-btn lime', type: 'button', text: (bpHasAny(other) ? 'Back to my ' : 'Now make my ') + other + ' blueprint', onclick: function () { bpPick = other; draw(); try { sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) {} } }),
          h('a', { class: 'bt-btn ghost', href: '/tools/emotional-blueprint.html?tab=mine', text: 'See my blueprints →' })])]));
    };
    draw();
    return sec;
  }
  function eaPlanLesson() {
    var goPlan = function (cls) { return h('a', { class: 'bt-btn lime' + (cls || ''), href: '#Energy', onclick: function () { try { sessionStorage.setItem('bt-ea-tab', 'plan'); } catch (e) {} }, text: '🗓️ Open my Plan →' }); };
    var logged = 0; try { logged = eaLoggedDays(eaData()).length; } catch (e) {}
    var sec = h('section', { class: 'bt-card2 eapl' });
    var P = function (t) { return h('p', { text: t }); };
    var box = function (ic, title, kids) { return h('div', { class: 'eapl-box' }, [h('span', { class: 'eapl-ic', 'aria-hidden': 'true', text: ic }), h('div', null, [h('b', { text: title })].concat(kids))]); };
    sec.appendChild(h('span', { class: 'bt-wins-k', text: 'This week’s embodiment' }));
    sec.appendChild(h('h2', { text: 'Plan a week that works with your energy' }));
    sec.appendChild(P('Last week you tracked your energy. You noticed what drains you, what fills you back up, and where your battery tends to crash. That’s the data. This week you use it.'));
    sec.appendChild(P('Instead of waiting until you’re running on empty and then trying to recover, you plan your recharge in before you need it. Same week, same commitments, a completely different experience of it.'));
    if (logged < 3) sec.appendChild(h('p', { class: 'eapl-warn', text: '🔒 Your Plan opens once you’ve logged 3 days in your Energy Audit tracker. If you haven’t yet, start there: log today and the next two days, then come back.' }));
    sec.appendChild(h('div', { class: 'bt-row' }, [goPlan()]));

    sec.appendChild(h('h3', { text: 'Why plan your energy, not just your time?' }));
    sec.appendChild(box('🔋', 'Your capacity is a battery, not a bottomless tank', [P('Every day starts with a certain amount of charge, and everything you do either drains it or fills it back up. When you only plan your time, you fill every gap with more drain and hope the battery holds. It doesn’t. That’s the 3pm crash, the snapping at the people you love, the whole weekend lost to recovering.')]));
    sec.appendChild(box('🧠', 'Your brain is bad at guessing, so give it the data', [P('Time blindness, overstimulation that sneaks up on you, the “I’ll be fine” before a big day: neurodivergent brains are notoriously bad at predicting how much something will take out of them. Your log isn’t a guess. It’s what actually happened. Planning from it means you stop being ambushed by your own week.')]));
    sec.appendChild(box('⚖️', 'Recharge before you crash', [P('A rough rule from the research on focus and recovery: about 20 minutes of real recharge for every hour that drains you slowly, and about 30 for every hour that drains you fast. Twenty minutes after a big meeting costs you far less than the half day you lose when you hit empty.')]));
    sec.appendChild(box('🛡️', 'Fewer decisions, less overwhelm', [P('When your recharges are already in the plan, you don’t have to decide in the moment, while you’re fried, whether you’re “allowed” to stop. It’s already decided. You just follow it.')]));
    sec.appendChild(box('🌱', 'Your capacity grows', [P('When you recharge regularly, with your DOSE, breathwork, pauses, movement and all the vagus nerve work you’re doing, your nervous system gets stronger. Things that used to flatten you start taking less out of you. Your plan grows with you.')]));

    sec.appendChild(h('h3', { text: 'How to do it, step by step' }));
    var steps = [
      ['Lock in what’s already in your diary', 'Start with the stuff that can’t move: work hours, school runs, appointments, the standing meetings. Add each one and tick “Lock it in”. These are the walls of your week. Everything else gets planned around them, and when you tap Fill the gaps they stay exactly where they are.'],
      ['Fill the gaps for me', 'Tap the button and I’ll build the rest from your log: your usual drains where you tend to have the most in the tank, a recharge straight after the big ones, a calm start and a proper wind-down, and extra buffer on the day your audit showed was your hardest. You can tap it again any time. Your locked blocks never move.'],
      ['Re-arrange it to suit you', 'Now make it yours. Drag a block to move it, even to another day (on your phone, press and hold it first). Drag the bottom edge to make it longer. Tap a block to change what it is, or tap an empty spot to add something there. Swap my suggestions for the recharges you actually love.'],
      ['Check each day is balanced', 'Look at the bottom of each day: ⚖️ means it’s balanced, otherwise it tells you how much more recharge that day needs. Then check the see-saw for the whole week. A day that won’t balance is a sign: can something move, shrink, or get a buffer before and after it?'],
      ['Follow it, and adjust as you go', 'Live the week as closely to the plan as you can, and keep logging in your tracker. The plan is a placeholder, not a promise. When something isn’t working, move it. At the end of the week your Plan shows you whether the days you followed it felt different from the days you didn’t.']
    ];
    sec.appendChild(h('ol', { class: 'eapl-steps' }, steps.map(function (x, i) { return h('li', null, [h('span', { class: 'ea-step-n', text: String(i + 1) }), h('div', null, [h('b', { text: x[0] }), h('p', { text: x[1] })])]); })));

    sec.appendChild(h('h3', { text: 'A few things that make it work' }));
    sec.appendChild(h('ul', { class: 'eapl-tips' }, [
      'Make small gaps. Ten minutes between back-to-back drains is the difference between coping and crashing. Your Plan points out where they’d help most.',
      'Put your hardest thing where you have the most in the tank. If your audit showed you’re sharpest in the morning, that’s where the deep focus goes.',
      'Plan the right kind of recharge. Frazzled and wired? Something calming: slow breathing, soft music, a gentle walk. Flat and foggy? Something energising: upbeat music, a dance, a brisk walk, a friend.',
      'Protect your recharges like a meeting. They’re not a reward for finishing everything. They’re what makes finishing anything possible.',
      'Rate your battery honestly as you go. If a planned drain took less out of you than it used to, that’s your nervous system getting stronger. Notice it.'
    ].map(function (t) { return h('li', { text: t }); })));
    sec.appendChild(h('div', { class: 'eapl-exp' }, [h('b', { text: '🧪 Life is an experiment' }), h('p', { text: 'So fuck around and find out. You’re not trying to build the perfect week. You’re running a one-week experiment and paying attention to what happens. Worst case, you learn something about yourself. Best case, you get your energy back.' })]));
    sec.appendChild(h('div', { class: 'bt-row eapl-go' }, [goPlan()]));
    return sec;
  }
  function ectProof() {
    var strip = h('div', { class: 'bt-ectp-strip', tabindex: '0', 'aria-label': 'What clients say after ECT, scroll sideways' }, ECT_SHOTS.map(function (x) {
      return h('figure', { class: 'bt-ectp-shot' }, [h('img', { src: 'img/landing/' + x[0], alt: (x[2] ? x[2] + ': ' : 'Client message: ') + '“' + x[1] + '”', loading: 'lazy' })]);
    }));
    return h('section', { class: 'bt-ectp' }, [
      h('span', { class: 'bt-ectp-k', text: 'In their words' }),
      h('h2', { text: 'What ECT changed for them' }),
      h('p', { text: 'Real messages from people who’ve done ECT with Sav. Scroll →' }),
      strip,
      h('div', { class: 'bt-ectp-cta' }, [
        h('a', { class: 'bt-btn lime', href: 'ect.html', text: 'Learn more about ECT →' }),
        h('span', { text: 'Six 1:1 sessions. All seven emotions, plus two limiting beliefs, released at the root.' })])
    ]);
  }
  var LESSON_FILES = {};
  // course cards that open one part of a resource straight away (the Emotional Blueprint's Start here, blueprints, What am I feeling?, Process it)
  var RES_TAB = { w4b1: 'mine', w4b2: 'tune', w4b3: 'more', w4a3: 'process', w4a1: 'learn' };
  function resTab(l) { return l.restab || RES_TAB[l.id] || ''; }
  function lessonHref(l) {
    if (resTab(l) && (l.res || []).length && !tx(l.video) && !tx(l.vimeo)) { var rt = resource(l.res[0]); if (rt && rt.href) return rt.href + (rt.href.indexOf('?') >= 0 ? '&' : '?') + 'tab=' + resTab(l); }
    if ((l.res || []).length && IN_PAGE[l.res[0]]) { var ri = resource(l.res[0]); if (ri) return resHref(ri); }
    if ((l.res || []).length && !tx(l.video) && !tx(l.vimeo)) { var r = resource(l.res[0]); if (r) return resHref(r); }
    // activities and embodiments always open the activity itself, never an in-between lesson page
    if ((l.res || []).length && /^(activity|embodiment)/i.test(l.title || '')) { var ra = resource(l.res[0]); if (ra) return resHref(ra); }
    return '#Lesson-' + l.id;
  }
  // video length on the right of each lesson, so they know if it fits in right now (from Vimeo: Sync with Vimeo fills l.mins)
  function lessonMins(l) {
    if (l.mins) return { m: l.mins, sample: false };
    if (playground() && (tx(l.vimeo) || tx(l.video) || l.n != null)) { var h2 = 0; String(l.id || '').split('').forEach(function (c) { h2 = (h2 * 31 + c.charCodeAt(0)) % 997; }); return { m: 4 + h2 % 14, sample: true }; }
    return null;
  }
  function timeTag(l) {
    var t = lessonMins(l); if (!t) return null;
    return h('span', { class: 'bt-l-time' + (t.sample ? ' sample' : ''), title: t.sample ? 'Sample time: the real one comes from Vimeo' : 'Video length', 'aria-label': t.m + ' minute video', text: t.m + ' min' });
  }
  function isActivityCard(l) { return (l.res || []).length && ((!tx(l.video) && !tx(l.vimeo)) || /^(activity|embodiment)/i.test(l.title)); }
  function activityCard(l, li, dn) {
    var r = resource(l.res[0]); if (!r) return null;
    var hasVid = tx(l.video) || tx(l.vimeo);
    var card = li.open ? h('a', { class: 'bt-act' + (dn ? ' done' : ''), href: lessonHref(l), style: '--cv:' + (r.cover || '#FFF4EE') }) : h('div', { class: 'bt-act lock', style: '--cv:' + (r.cover || '#FFF4EE') });
    card.appendChild(h('span', { class: 'bt-act-art' }, [emblem(r.id)]));
    card.appendChild(h('span', { class: 'bt-act-b' }, [
      h('span', { class: 'bt-act-k', text: r.id === 'setup' ? 'Week 1 · ' + ((suCourse().time || '2 hours') + ' to complete lessons + videos') : l.title.replace(/:.*/, '') + (r.id === 'intent' && APP && APP.state.tier === 'private' ? ' · Must do before your first 1:1 call' : '') }),
      h('b', { text: resTab(l) && /:/.test(l.title) ? l.title.replace(/^[^:]*:\s*/, '') : r.title }),
      h('span', { class: 'bt-act-d', text: li.open && resTab(l) && tx(l.desc) ? l.desc : li.open ? (hasVid && !IN_PAGE[r.id] && lessonHref(l).indexOf('#Lesson-') === 0 ? 'Watch the video, then open ' + r.title + '.' : (r.desc || '')) : li.why }),
      li.open && !dn && skippedActs().some(function (x) { return x.l.id === l.id; }) ? h('span', { class: 'bt-act-wait', text: 'Keep coming back to this one. The doing creates the change.' }) : null
    ]));
    if (hasVid) { var at = timeTag(l), ab = card.querySelector('.bt-act-b'); if (at && ab) { at.className += ' on-card'; ab.appendChild(at); } }
    if (r.parts && r.parts.length && li.open) { var wrapP = h('div', { class: 'bt-act-group' }); setTimeout(function () { if (card.parentNode && !card.__grouped) { card.__grouped = true; card.parentNode.insertBefore(wrapP, card); wrapP.appendChild(card); wrapP.appendChild(h('div', { class: 'bt-act-parts' }, r.parts.map(function (pid) { var pr = resource(pid); if (!pr) return null; var op = pr.week <= 1 || isOpen(pr.week); return op ? h('a', { class: 'bt-act-part', href: resHref(pr) }, [emblem(pid), h('span', { text: pr.title })]) : h('span', { class: 'bt-act-part lock' }, [emblem(pid), h('span', { text: pr.title + ' · Week ' + wkN(pr.week) })]); }))); } }, 0); }
    if (li.open) {
      var tick = h('button', { class: 'bt-act-tick' + (dn ? ' on' : ''), type: 'button', 'aria-pressed': dn ? 'true' : 'false', 'aria-label': dn ? 'Done' : 'Mark as done', title: dn ? 'Done' : 'Mark as done', onclick: function (e) {
        e.preventDefault(); e.stopPropagation(); markDone(l.id, !prog().done[l.id]); var y = window.scrollY; APP.reload(); window.scrollTo(0, y); setTimeout(celebrate, 300);
      } });
      tick.appendChild(icon('tick'));
      tick.appendChild(h('span', { text: dn ? 'Done' : 'Done?' }));
      card.appendChild(tick);
    } else card.appendChild(icon('lock', 'bt-act-lock'));
    return card;
  }
  var VP_LINE = { dose: 'Your daily happy hormones', breathe: 'Calm in a few breaths', pause: 'Little pockets of slow', move: 'Shake it out' };
  function vagalParts() {
    return h('div', { class: 'bt-vparts', role: 'list', 'aria-label': 'Inside the Vagal Tone Workout' }, ['dose', 'breathe', 'pause', 'move'].map(function (id) {
      var r = resource(id); if (!r) return null;
      return h('a', { class: 'bt-vp bt-vp-' + id, href: resHref(r), role: 'listitem' }, [emblem(id), h('span', { class: 'bt-vp-t' }, [h('b', { text: r.title }), h('span', { text: VP_LINE[id] })]), h('span', { class: 'bt-vp-go', 'aria-hidden': 'true', text: '→' })]);
    }));
  }
  function resHref(r) { return r.id === 'intent' ? '#Intentions' : (r.href || '#'); }
  function resChip(r, open) { return open === false ? h('span', { class: 'bt-chip lock' }, [icon('lock'), r.title]) : h('a', { class: 'bt-chip', href: resHref(r), text: r.title + ' →' }); }

  function vimeoEmbed(u) {
    var m, url; if (!tx(u)) return null;
    try { url = new URL(tx(u)); } catch (e) { return null; }
    var host = url.hostname.replace(/^www\./, '');
    if (host === 'player.vimeo.com' && (m = url.pathname.match(/\/video\/(\d+)/))) return 'https://player.vimeo.com/video/' + m[1] + (url.searchParams.get('h') ? '?h=' + url.searchParams.get('h') + '&' : '?');
    if (/vimeo\.com$/.test(host) && (m = url.pathname.match(/^\/(?:channels\/[\w-]+\/|groups\/[\w-]+\/videos\/|video\/)?(\d+)(?:\/(\w+))?/))) return 'https://player.vimeo.com/video/' + m[1] + (m[2] ? '?h=' + m[2] + '&' : '?');
    var other = APP.embedUrl(tx(u)); return other ? other + (other.indexOf('?') >= 0 ? '&' : '?') : null;
  }
  var vimeoListener = null;
  function trackVimeo(iframe, id) {
    if (vimeoListener) window.removeEventListener('message', vimeoListener);
    var lastSave = 0, post = function (msg) { try { iframe.contentWindow.postMessage(JSON.stringify(msg), 'https://player.vimeo.com'); } catch (e) {} };
    vimeoListener = function (e) {
      if (e.origin !== 'https://player.vimeo.com' || e.source !== iframe.contentWindow) return;
      var d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
      if (!d) return;
      if (d.event === 'ready') {
        ['timeupdate', 'ended'].forEach(function (ev) { post({ method: 'addEventListener', value: ev }); });
        var pos = prog().pos[id]; if (pos && pos > 5 && !prog().done[id]) post({ method: 'setCurrentTime', value: pos - 3 });
      }
      if (d.event === 'timeupdate' && d.data && Date.now() - lastSave > 4000) {
        lastSave = Date.now();
        var pct = Math.round(100 * (d.data.percent || 0));
        saveProg(function (p) { p.pct[id] = Math.max(p.pct[id] || 0, pct); p.pos[id] = d.data.seconds; p.last = id; p.lastAt = Date.now(); }); if (pct >= 95) videoFinished(id);
      }
      if (d.event === 'ended') videoFinished(id);
    };
    window.addEventListener('message', vimeoListener);
  }

  function videoBlock(l, id) {
    var src = vimeoEmbed(l.vimeo);
    if (src && !playground()) {
      var ifr = h('iframe', { src: src + 'title=0&byline=0&portrait=0&dnt=1&api=1&player_id=bt', allow: 'autoplay; fullscreen; picture-in-picture; encrypted-media', allowfullscreen: 'true', title: l.title });
      if (/player\.vimeo\.com/.test(src)) trackVimeo(ifr, id);
      return h('div', { class: 'bt-video' }, [ifr]);
    }
    if (tx(l.video) && playground()) return h('div', { class: 'bt-video empty' }, [h('div', { class: 'bt-video-ph' }, [icon('play', 'bt-play'), h('span', { text: 'The video plays here in the real app.' })])]);
    if (tx(l.video) && /\.(mp4|m4v|mov|webm)(\?|$)/i.test(l.video)) {
      // placeholder until the Vimeo link is in: the lesson's existing video file
      var v = h('video', { controls: 'true', playsinline: 'true', preload: 'metadata', src: tx(l.video), title: l.title });
      var lastSave = 0;
      v.addEventListener('loadedmetadata', function () { var pos = prog().pos[id]; if (pos && pos > 5 && !prog().done[id] && pos < v.duration - 5) v.currentTime = pos - 3; });
      v.addEventListener('timeupdate', function () {
        if (Date.now() - lastSave < 4000 || !v.duration) return; lastSave = Date.now();
        var pct = Math.round(100 * v.currentTime / v.duration);
        saveProg(function (p) { p.pct[id] = Math.max(p.pct[id] || 0, pct); p.pos[id] = v.currentTime; p.last = id; p.lastAt = Date.now(); }); if (pct >= 95) videoFinished(id);
      });
      v.addEventListener('ended', function () { videoFinished(id); });
      v.addEventListener('error', function () { var ph = v.parentNode; if (ph) { ph.className = 'bt-video empty'; ph.innerHTML = ''; ph.appendChild(h('div', { class: 'bt-video-ph' }, [icon('play', 'bt-play'), h('span', { text: 'This video can’t play here yet. It’ll be swapped for the Vimeo version soon.' })])); } });
      return h('div', { class: 'bt-video' }, [v]);
    }
    return h('div', { class: 'bt-video empty' }, [h('div', { class: 'bt-video-ph' }, [
      icon('play', 'bt-play'),
      h('span', { text: src ? 'The video plays here in the real app.' : (l.res && l.res.length && !l.video ? 'This one’s an activity. Open it below.' : 'Video coming soon.') }),
      src && playground() ? h('a', { href: tx(l.vimeo), target: '_blank', rel: 'noopener', text: 'Open it on Vimeo' }) : null
    ])]);
  }
  // when they reach the end of a lesson video: a pop-up to mark it as done (once per visit)
  var finishedShown = {};
  function videoFinished(id) {
    if (finishedShown[id] || prog().done[id] || !findLesson(id) || document.getElementById('bt-vdone')) return;
    finishedShown[id] = true;
    var close = function () { var m = document.getElementById('bt-vdone'); if (m) m.remove(); };
    var box = h('div', { id: 'bt-vdone', class: 'bt-party', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Video finished', onclick: function (e) { if (e.target === box) close(); } }, [
      h('div', { class: 'bt-party-card bt-vdone-card' }, [
        h('button', { class: 'bt-vdone-x', type: 'button', 'aria-label': 'Close', text: '✕', onclick: close }),
        h('span', { class: 'bt-vdone-ic', 'aria-hidden': 'true', text: '🎉' }),
        h('h2', { text: 'That’s the video done!' }),
        h('p', { text: 'Mark it as done to unlock what’s next.' }),
        h('button', { class: 'bt-btn lime', type: 'button', text: 'Mark as done ✓', onclick: function () { close(); var b = document.getElementById('bt-done'); if (b && !prog().done[id]) b.click(); else markDone(id, true); } })
      ])
    ]);
    document.body.appendChild(box);
  }
  var onDone = null;
  function markDone(id, now) {
    saveProg(function (q) { q.done[id] = now; q.doneAt = q.doneAt || {}; if (now) { q.pct[id] = 100; q.doneAt[id] = q.doneAt[id] || Date.now(); } else delete q.doneAt[id]; });
    if (onDone) onDone(now);
  }

  function LessonView(root, id) {
    var f = findLesson(id);
    if (!f) { root.appendChild(pageHead('Course', 'Lesson not found')); root.appendChild(h('div', { class: 'bt-wrap' }, [back('Course', '#Course')])); waves(root); return; }
    var w = f.w, l = f.l, open = lessonOpen(id);
    var list = allLessons(), idx = list.map(function (x) { return x.l.id; }).indexOf(id), next = list[idx + 1], prev = list[idx - 1];
    var wrap = h('div', { class: 'bt-wrap bt-lesson' }, [back('Course', '#Course')]);
    var lt = lessonMins(l); wrap.appendChild(h('span', { class: 'bt-les-k', text: (w.week === 0 ? 'Introduction' : wkL(w.week) + ' · ' + w.title) + (lt ? ' · ' + lt.m + ' min video' : '') }));
    wrap.appendChild(h('h1', { class: 'bt-les-t', text: l.title }));
    if (!open) {
      wrap.appendChild(h('div', { class: 'bt-locked' }, [icon('lock'), h('b', { text: lessonWhy(id) }), h('span', { text: paceNote() }),
        upNext() ? h('a', { class: 'bt-btn lime', href: lessonHref(upNext().l), text: 'Go to ' + upNext().l.title }) : null]));
      root.appendChild(wrap); return;
    }
    saveProg(function (p) { p.last = id; p.lastAt = Date.now(); });
    var direct = lessonHref(l);
    if (direct.indexOf('#Lesson-') !== 0) { setTimeout(function () { if (direct.charAt(0) === '#') location.hash = direct; else if (window.parent !== window && window.parent.BT_OPEN) window.parent.BT_OPEN(direct.replace(/^\//, '')); else location.href = direct; }, 0); return; }
    wrap.appendChild(videoBlock(l, id));
    var p = prog(), nextSlot = h('span', { class: 'bt-next-slot' });
    // Beliefs and Programs lessons open Breaking Out of Your Box on the matching step
    var BOXT = { w2l4: 'audit', w2l5: 'decoder' }[id];
    var toBox = function () { if (!BOXT) return; try { localStorage.setItem('cmn-open-tab', BOXT); } catch (e) {} wr(RETK, { from: '#Lesson-' + id, res: 'box', at: Date.now(), y: 0 }); };
    var drawNext = function () {
      nextSlot.innerHTML = '';
      if (BOXT && prog().done[id]) nextSlot.appendChild(h('button', { class: 'bt-btn lime', type: 'button', text: BOXT === 'audit' ? 'Next: Breaking Out of Your Box · Beliefs →' : 'Next: back to Breaking Out · Programs →', onclick: function () { toBox(); APP.go('BreakingOut.dc.html'); } }));
      else if (next && lessonOpen(next.l.id)) nextSlot.appendChild(h('a', { class: 'bt-btn', href: lessonHref(next.l), text: 'Next lesson →' }));
      else if (next && !prog().done[id] && !l.optional) nextSlot.appendChild(h('span', { class: 'bt-next-hint', text: 'Mark this as done to unlock the next lesson.' }));
      else if (next) nextSlot.appendChild(h('span', { class: 'bt-next-hint', text: 'Next: ' + next.l.title + ' · ' + lessonWhy(next.l.id) }));
    };
    var doneBtn = h('button', { id: 'bt-done', class: 'bt-btn ' + (p.done[id] ? 'ghost' : 'lime'), type: 'button', text: p.done[id] ? '✓ Done' : 'Mark as done', onclick: function () {
      if (prog().done[id]) { markDone(id, false); return; }
      saveNotebook();
      if (notebookEmpty()) nbNudge('top', function () { markDone(id, true); }); else markDone(id, true);
    } });
    onDone = function (now) {
      doneBtn.textContent = now ? '✓ Done' : 'Mark as done'; doneBtn.className = 'bt-btn ' + (now ? 'ghost' : 'lime'); drawNext();
      if (now && next && lessonOpen(next.l.id) && !leaving) APP.toast('Nice work. Unlocked: ' + next.l.title);
      if (now && !leaving) setTimeout(celebrate, 300);
    };
    drawNext();
    wrap.appendChild(h('div', { class: 'bt-les-actions' }, [doneBtn, nextSlot]));
    if (id === 'w3b1') wrap.appendChild(rsdSteps());
    var mmA = /^mm\d+$/.test(id) ? mmActivity(id) : null; if (mmA) wrap.appendChild(mmA);
    // an in-app version of this lesson's activity goes right at the top, under the video, so it doesn't get missed
    // Lesson 3: Naming Emotions: the What am I feeling? check-in lives in the Emotional Blueprint
    if (id === 'w4a2') { wrap.appendChild(bpBuilder()); bpVideoPop(); }
    (LESSON_FILES[id] || []).forEach(function (fl) { if (fl.app) wrap.appendChild(h('a', { class: 'bt-lfile-app top', href: fl.app }, [emblem('energy') || h('span', { text: '🔋' }), h('span', { class: 'bt-lfa-t' }, [h('span', { class: 'bt-lfa-k', text: 'Do this one in the app' }), h('b', { text: 'Start your Energy Audit →' }), h('span', { text: 'Make your lists, log your day in blocks, see it as a chart, and after 3 days I’ll show you your patterns.' })])])); });
    if (tx(l.desc) || tx(l.tip)) wrap.appendChild(h('div', { class: 'bt-desc' }, [h('p', { text: tx(l.desc) || tx(l.tip) })]));
    (LESSON_FILES[id] || []).forEach(function (fl) {
      wrap.appendChild(h('section', { class: 'bt-lfile' }, [
        h('div', { class: 'bt-lfile-h' }, [h('span', { class: 'bt-lfile-ic', 'aria-hidden': 'true', text: '📄' }), h('div', null, [h('b', { text: fl.title }), h('span', { text: fl.sub })])]),
        h('div', { class: 'bt-lfile-pv' }, [h('iframe', { src: 'https://drive.google.com/file/d/' + fl.drive + '/preview', title: fl.title + ' preview', loading: 'lazy', allow: 'autoplay' })]),
        h('div', { class: 'bt-row' }, [h('a', { class: 'bt-btn lime', href: 'https://drive.google.com/uc?export=download&id=' + fl.drive, target: '_blank', rel: 'noopener', text: '⬇ Download it' }), h('a', { class: 'bt-btn ghost', href: 'https://drive.google.com/file/d/' + fl.drive + '/view', target: '_blank', rel: 'noopener', text: 'Open it in Google Drive' })])]));
    });
    if (LESSON_ECT[id]) wrap.appendChild(ectProof());
    if (id === 'w3a3') wrap.appendChild(eaPlanLesson());
    if (id === PROOF_LESSON) { wrap.appendChild(proofHome(false, true)); wrap.appendChild(h('a', { class: 'bt-btn ghost', href: '#Proof', text: 'Explore the proof part of your Becoming Book →' })); }
    var lres = (l.res || []).map(resource).filter(Boolean);
    // a lesson followed by an activity: show that activity here too, so they know what's coming
    var nextAct = next && isActivityCard(next.l) && !lres.length ? resource(next.l.res[0]) : null;
    if (lres.length) wrap.appendChild(h('section', { class: 'bt-lres' }, [h('h2', { text: lres.length > 1 ? 'Open the activities' : 'Open the activity' })].concat(lres.map(function (r) {
      return h('a', { class: 'bt-rcard', href: resHref(r), style: 'background:' + (r.cover || '#FFF4EE'), onclick: function () { if (r.id === 'box') setTimeout(toBox, 0); } }, [h('b', { text: r.title + ' →' }), h('span', { text: r.desc || '' })]);
    }))));
    else if (nextAct) wrap.appendChild(h('section', { class: 'bt-lres' }, [h('h2', { text: 'Your activity after this lesson' }), h('p', { class: 'bt-jr-s', text: 'Do your Becoming Notebook entry first, tap Done, and I’ll take you straight to it.' }),
      h('a', { class: 'bt-rcard', href: resHref(nextAct), style: 'background:' + (nextAct.cover || '#FFF4EE'), onclick: function () { if (!prog().done[id]) { leaving = true; saveNotebook(); markDone(id, true); } if (nextAct.id === 'box') setTimeout(toBox, 0); } }, [h('b', { text: nextAct.title + ' →' }), h('span', { text: nextAct.desc || '' })])]));
    // any lesson about DOSE / the happy chemicals: a way back to her saved DOSE page
    if (window.BT_VAGAL && !(l.res || []).some(function (r) { return r === 'dose'; }) && /\bDOSE\b|neurotransmitter|dopamine|oxytocin|serotonin|endorphin/i.test(l.title + ' ' + (l.desc || '') + ' ' + (l.tip || '')) && !(nextAct && nextAct.id === 'dose')) {
      try { var ddv = window.BT_VAGAL.doseData(); wrap.appendChild(h('a', { class: 'bt-dose-ln', href: '#Dose' }, [emblem('dose'), h('span', null, [h('b', { text: ddv.plan.length ? 'My DOSE menu + daily plan' : 'Your DOSE activity' }), h('span', { text: ddv.plan.length ? 'Everything you picked is saved here' : 'Build your menu of happy-chemical hits' })]), h('span', { 'aria-hidden': 'true', text: '→' })])); } catch (e) {}
    }
    // Becoming Notebook entry (same answers as the Becoming Notebook in My Book)
    var prompts = l.prompts || [], j = comp().j || {}, boxes = [];
    function saveNotebook() { boxes.forEach(function (b) { if ((comp().j || {})[b[0]] !== b[1].value) setJournal(b[0], b[1].value); }); }
    function notebookEmpty() { return prompts.length > 0 && boxes.some(function (b) { return /_\d+$/.test(b[0]) && !tx(b[1].value); }); }
    function goOn() {
      leaving = true; saveNotebook();
      if (!prog().done[id]) markDone(id, true);
      if (BOXT) { toBox(); APP.go('BreakingOut.dc.html'); setTimeout(celebrate, 600); return; }
      var nx = nextAfter(id), act = nx && isActivityCard(nx);
      try { sessionStorage.setItem('bt-scrollto', nx ? lessonHref(nx) : lessonHref(l)); if (act) sessionStorage.setItem('bt-scrollto-act', '1'); } catch (e) {}
      var pd = profileData(), wrote = prompts.length && boxes.some(function (b) { return tx(b[1].value); });
      if (wrote && !pd.nbTour) { pd.nbTour = Date.now(); wr(K.prof, pd); notebookTour(id, function () { setTimeout(celebrate, 400); goHref('#Course'); }); return; }
      goHref('#Course'); setTimeout(celebrate, 600);
    }
    function nbNudge(kind, later) {
      var old = document.getElementById('bt-nbn'); if (old) old.remove();
      var close = function () { var m = document.getElementById('bt-nbn'); if (m) m.remove(); };
      document.body.appendChild(h('div', { id: 'bt-nbn', class: 'bt-party', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Your Becoming Notebook entry' }, [
        h('div', { class: 'bt-party-card bt-vdone-card' }, [
          h('button', { class: 'bt-vdone-x', type: 'button', 'aria-label': 'Close', text: '✕', onclick: close }),
          h('span', { class: 'bt-vdone-ic', 'aria-hidden': 'true', text: '✎' }),
          h('h2', { text: kind === 'top' ? 'Don’t forget your Becoming Notebook entry' : 'You haven’t filled in your Becoming Notebook entry' }),
          h('p', { text: 'Writing it down is where the rewiring sticks. It only takes a couple of minutes.' }),
          h('div', { class: 'bt-row bt-nbn-btns' }, [
            h('button', { class: 'bt-btn ghost', type: 'button', text: 'Remind me later', onclick: function () { close(); later(); } }),
            h('button', { class: 'bt-btn lime', type: 'button', text: 'Do it now', onclick: function () { close(); var jb = document.querySelector('.bt-jr'); if (jb) { jb.scrollIntoView({ behavior: 'smooth', block: 'start' }); var empty = boxes.filter(function (b) { return !tx(b[1].value); })[0]; setTimeout(function () { (empty ? empty[1] : boxes[0][1]).focus({ preventScroll: true }); }, 500); jb.classList.add('bt-here'); setTimeout(function () { jb.classList.remove('bt-here'); }, 2600); } } })
          ])
        ])
      ]));
    }
    var leaving = false;
    if (prompts.length || l.notes) {
      var jbox = h('section', { class: 'bt-jr' }, [h('span', { class: 'bt-jr-k', text: '✎ Becoming Notebook' }), h('h2', { text: 'Your Becoming Notebook entry' }), h('p', { class: 'bt-jr-s', text: 'Type straight in. It saves as you go and lives in your Becoming Notebook in My Book, so you can look back and see who you’re becoming.' })]);
      prompts.forEach(function (q, i) {
        var key = id + '_' + i, ta = h('textarea', { id: 'jq-' + key, rows: '4', placeholder: 'Write whatever comes up…' });
        ta.value = j[key] || ''; boxes.push([key, ta]);
        var t; ta.addEventListener('input', function () { clearTimeout(t); var v = ta.value; t = setTimeout(function () { setJournal(key, v); }, 400); });
        ta.addEventListener('blur', function () { setJournal(key, ta.value); });
        jbox.appendChild(h('label', { class: 'bt-q', for: 'jq-' + key }, [h('b', { text: q[0] }), q[1] ? h('span', { class: 'bt-q-n', text: q[1] }) : null]));
        jbox.appendChild(ta);
      });
      if (l.notes) {
        var nk = id + '_n', nt = h('textarea', { id: 'jq-' + nk, rows: '4', placeholder: 'Notes from this lesson…' }); nt.value = j[nk] || ''; boxes.push([nk, nt]);
        nt.addEventListener('input', function () { setJournal(nk, nt.value); });
        jbox.appendChild(h('label', { class: 'bt-q', for: 'jq-' + nk }, [h('b', { text: 'My notes' })])); jbox.appendChild(nt);
      }
      wrap.appendChild(jbox);
    }
    wrap.appendChild(notesBox({ lesson: id }));
    // a plain Done at the bottom: notebook entry → Done → on to what's next (the activity card, if there is one)
    wrap.appendChild(h('div', { class: 'bt-les-end' }, [h('button', { class: 'bt-btn lime bt-les-done', type: 'button', text: 'Done', onclick: function (e) {
      saveNotebook(); sparkleBurst(e.currentTarget);
      if (notebookEmpty()) nbNudge('done', goOn); else goOn();
    } })]));
    wrap.appendChild(h('div', { class: 'bt-les-nav' }, [
      prev ? h('a', { href: lessonHref(prev.l), text: '← ' + prev.l.title }) : h('span'),
      next && lessonOpen(next.l.id) ? h('a', { href: lessonHref(next.l), text: next.l.title + ' →' }) : null
    ]));
    root.appendChild(wrap);
  }

  /* Routes that show the home view on a particular tab or page (#Journal, #Resources, #Setup, #Intentions) */
  /* ---------------- Mini course: Set yourself up for success ----------------
     9 short lessons (Intro + Steps 1–8), one video each, with that step's activity under the video.
     Built so it can also run on its own later as a free mini course: its lessons live in course().mini.setup
     (videos set in the coach dashboard), and progress is kept in the companion data (cmn-companion .su). */
  var SU_LESSON = 'i3'; // its card in the Breakthrough course
  function suDef() { var D = window.BT_COURSE_DEFAULT || {}; return JSON.parse(JSON.stringify((D.mini && D.mini.setup) || { title: 'Set yourself up for success', lessons: [] })); }
  function suCourse() {
    var c = course(), m = c.mini && c.mini.setup, d = suDef();
    if (!m || !(m.lessons || []).length) return d;
    // keep the built-in titles/text, take her video links from the saved course
    var byId = {}; m.lessons.forEach(function (l) { byId[l.id] = l; });
    d.lessons.forEach(function (l) { var s2 = byId[l.id]; if (s2) { if (tx(s2.vimeo)) l.vimeo = s2.vimeo; if (s2.mins) l.mins = s2.mins; if (tx(s2.title)) l.title = s2.title; if (s2.desc != null && tx(s2.desc)) l.desc = s2.desc; } });
    return d;
  }
  var suInst = null;
  function suDone() { return Object.assign({}, comp().su || {}); }
  function suStats() { var L = suCourse().lessons, d = suDone(), n = L.filter(function (l) { return d[l.n]; }).length; return { done: n, total: L.length, all: L.length > 0 && n === L.length }; }
  function suMark(n, on) {
    var d = suDone(); if (on) d[n] = d[n] || Date.now(); else delete d[n];
    var patch = { su: d };
    if (n >= 1 && n <= 5) { var old = Object.assign({}, comp().done || {}); if (on) old[n] = true; else delete old[n]; patch.done = old; }
    if (suInst && !suInst._dead) suInst.save(patch); else { var c = comp(); Object.keys(patch).forEach(function (k) { c[k] = patch[k]; }); wr(K.comp, c); }
    var st = suStats();
    if (st.all && findLesson(SU_LESSON) && !prog().done[SU_LESSON]) saveProg(function (q) { q.done[SU_LESSON] = true; q.pct[SU_LESSON] = 100; q.doneAt = q.doneAt || {}; q.doneAt[SU_LESSON] = q.doneAt[SU_LESSON] || Date.now(); });
    return st;
  }
  function suBar(st) {
    return h('div', { class: 'bt-su-prog' }, [
      h('div', { class: 'bt-su-prog-t' }, [h('span', { text: st.all ? 'Week 1 complete' : 'Your progress' }), h('b', { text: st.done + ' of ' + st.total + ' done' })]),
      h('div', { class: 'bt-su-segs', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(st.total), 'aria-valuenow': String(st.done), 'aria-label': st.done + ' of ' + st.total + ' lessons done' },
        suCourse().lessons.map(function (l) { return h('span', { class: suDone()[l.n] ? 'on' : '' }); }))
    ]);
  }
  function suIntentCard(st) {
    var r = resource('intent') || { title: 'Setting Intentions', desc: '' };
    return h('a', { class: 'bt-act bt-su-next' + (st.all ? ' ready' : ''), href: '#Intentions', style: '--cv:#F1F9A6' }, [
      h('span', { class: 'bt-act-art' }, [emblem('intent')]),
      h('span', { class: 'bt-act-b' }, [h('span', { class: 'bt-act-k', text: st.all ? 'Up next · your first activity' : 'When you’ve finished · try this next' }), h('b', { text: 'Try the Setting Intentions activity' }),
        h('span', { class: 'bt-act-d', text: 'Anchor into why you signed up: write your North Star and your why, and turn them into your lock screen.' })]),
      h('span', { class: 'bt-su-go', 'aria-hidden': 'true', text: '→' })
    ]);
  }
  function SetupView(root, arg) {
    if (arg !== '' && arg != null && !isNaN(+arg)) return SetupLessonView(root, +arg);
    var M = suCourse(), st = suStats(), d = suDone(), up = M.lessons.filter(function (l) { return !d[l.n]; })[0];
    root.appendChild(pageHead('Week 1' + (M.time ? ' · ' + M.time + ' to complete' : ''), M.title, M.lessons.length + ' short videos · do each step as you go'));
    var wrap = h('div', { class: 'bt-wrap bt-su' }, [back('Course', '#Course'), suBar(st)]);
    if (st.all) wrap.appendChild(h('div', { class: 'bt-su-done' }, [h('span', { class: 'bt-su-done-ic', 'aria-hidden': 'true', text: '🎉' }), h('div', null, [h('b', { text: 'You’re set up for success!' }), h('span', { text: 'Come back to any lesson whenever you’ve been avoiding the course or you’ve lapsed.' })])]));
    else if (up) wrap.appendChild(h('a', { class: 'bt-btn lime bt-su-cont', href: '#Setup-' + up.n, text: (st.done ? 'Keep going: ' : 'Start: ') + up.title + ' →' }));
    wrap.appendChild(h('p', { class: 'bt-course-note', text: M.intro || 'As I go through each step, pause the video and actually do the thing. The activity for each step is right under its video.' }));
    var box = h('section', { class: 'bt-wk bt-su-list', 'aria-label': 'Lessons' });
    var list = h('div', { class: 'bt-ls' });
    M.lessons.forEach(function (l) {
      var dn = !!d[l.n], cur = up && up.n === l.n, pc = dn ? 100 : (prog().pct['su' + l.n] || 0);
      var row = h('a', { class: 'bt-l' + (dn ? ' done' : '') + (cur ? ' cur' : ''), href: '#Setup-' + l.n });
      if (cur) row.setAttribute('aria-label', 'You’re up to: ' + l.title);
      row.appendChild(icon(dn ? 'tick' : 'play', 'bt-l-ic'));
      row.appendChild(h('span', { class: 'bt-l-t' }, [h('span', { text: l.title }), h('span', { class: 'bt-l-mins', text: l.sub }),
        pc > 0 && !dn ? h('span', { class: 'bt-bar sm' }, [h('span', { style: 'width:' + pc + '%' })]) : null]));
      var tt = timeTag(l); if (tt) row.appendChild(tt);
      list.appendChild(row);
    });
    box.appendChild(list); wrap.appendChild(box);
    wrap.appendChild(suIntentCard(st));
    root.appendChild(wrap); waves(root);
    if (st.all) setTimeout(celebrate, 400);
  }
  function SetupLessonView(root, n) {
    var M = suCourse(), L = M.lessons, i = L.map(function (l) { return l.n; }).indexOf(n), l = L[i];
    if (!l) { goHref('#Setup'); return; }
    var next = L[i + 1], prev = L[i - 1], id = 'su' + n;
    saveProg(function (p) { p.suLast = n; });
    var wrap = h('div', { class: 'bt-wrap bt-lesson bt-su' }, [back('All lessons', '#Setup')]);
    var barSlot = h('div'); barSlot.appendChild(suBar(suStats())); wrap.appendChild(barSlot);
    var slt = lessonMins(l); wrap.appendChild(h('span', { class: 'bt-les-k', text: M.title + ' · ' + (i + 1) + ' of ' + L.length + (slt ? ' · ' + slt.m + ' min video' : '') }));
    wrap.appendChild(h('h1', { class: 'bt-les-t', text: l.title }));
    wrap.appendChild(videoBlock(l, id));
    if (tx(l.desc)) wrap.appendChild(h('div', { class: 'bt-desc' }, [h('p', { text: tx(l.desc) })]));
    // this step's activity, straight from the set-up page
    var act = h('div', { class: 'bt-su-act' }); wrap.appendChild(act);
    var v = APP.views && APP.views['Dashboard.dc.html'], tpl = v && document.getElementById('t-' + v.slug);
    if (v && tpl) {
      var vroot = h('div', { id: 'v-' + v.slug, class: 'bt-su-embed' }); act.appendChild(vroot);
      window.BT_START_VIEW = 'setup'; window.BT_START_TAB = 'home';
      var inst = new v.cls(Object.assign({}, APP.viewProps('Dashboard.dc.html'), { embed: true, setupStep: n }));
      inst._root = vroot; inst._tpl = Array.prototype.slice.call(tpl.content.childNodes); inst._render(); if (inst.componentDidMount) inst.componentDidMount();
      suInst = inst;
    }
    var nextSlot = h('span', { class: 'bt-next-slot' });
    var doneBtn = h('button', { class: 'bt-btn', type: 'button' });
    var draw = function () {
      var dn = !!suDone()[n];
      doneBtn.textContent = dn ? '✓ Done' : (next ? 'Done, next lesson →' : 'Done, finish the mini course →'); doneBtn.className = 'bt-btn ' + (dn ? 'ghost' : 'lime');
      nextSlot.innerHTML = '';
      if (dn && next) nextSlot.appendChild(h('a', { class: 'bt-btn', href: '#Setup-' + next.n, text: 'Next: ' + next.title + ' →' }));
      else if (dn && !next) nextSlot.appendChild(h('a', { class: 'bt-btn', href: '#Setup', text: 'Back to all lessons' }));
      barSlot.innerHTML = ''; barSlot.appendChild(suBar(suStats()));
    };
    doneBtn.addEventListener('click', function () {
      if (suDone()[n]) { suMark(n, false); draw(); return; }
      var st = suMark(n, true);
      if (st.all) { goHref('#Setup'); return; }
      if (next) { APP.toast('Nice work. Up next: ' + next.title); goHref('#Setup-' + next.n); } else { goHref('#Setup'); }
    });
    draw();
    wrap.appendChild(h('div', { class: 'bt-les-actions bt-su-actions' }, [doneBtn, nextSlot]));
    if (!next) wrap.appendChild(suIntentCard(suStats()));
    wrap.appendChild(notesBox({ lesson: id, title: l.title }));
    root.appendChild(wrap);
  }
  // "I am ready to change my world" inside lesson 8: that lesson's done
  function suReady() { var st = suMark(8, true); goHref('#Setup'); return st; }

  function homeOn(tab, view) { return { view: 'Dashboard.dc.html', before: function () { window.BT_START_TAB = tab || null; window.BT_START_VIEW = view || null; } }; }

  /* ---------------- The Becoming Book ----------------
     Her whole journey, dated: milestones, activities she saved, journal answers, wins, proof she's
     collected, and "before vs now" where her answers have changed. */
  var KINDS = {
    milestone: ['Milestone', '#6B1510', 'star'], activity: ['Activity', '#F4C2F7', 'tick'], journal: ['Reflection', '#FFF4EE', 'play'],
    win: ['Wins & joy', '#E4F27A', 'star'], proof: ['Proof', '#E4F27A', 'tick'], vagal: ['Vagal tone', '#BFE3D0', 'play'], energy: ['Energy', '#DDF0D6', 'play'], change: ['Before & now', '#F28C3B', 'star'], note: ['My note', '#F1F9A6', 'play']
  };
  function parseDate(v) { if (!v) return null; var n = typeof v === 'number' ? v : Date.parse(v); return isNaN(n) ? null : n; }
  /* ---------------- My notes: sticky notes on any lesson, on Home, and in the Becoming Book ----------------
     Stored in bt-notes: { list: [{ id, at, edited, lesson, title, text }] }. Each note is a page in the Becoming Book. */
  var NOTE_COLS = ['#F1F9A6', '#F4C2F7', '#FFD9C2', '#CDEFC0', '#D8E8FA'];
  function notesAll() { var d = rd(K.notes) || {}; return Array.isArray(d.list) ? d.list : []; }
  function notesSave(list) { wr(K.notes, { list: list }); }
  function noteUpsert(n) { var list = notesAll(), i = -1; list.forEach(function (x, k) { if (x.id === n.id) i = k; }); if (i >= 0) list[i] = n; else list.push(n); notesSave(list); }
  function noteRemove(id) { notesSave(notesAll().filter(function (x) { return x.id !== id; })); }
  function noteWhere(n) { var f = n.lesson ? findLesson(n.lesson) : null; return f ? (f.w.week === 0 ? 'Introduction' : wkL(f.w.week)) + ' · ' + f.l.title : ''; }
  function noteColour(n) { var x = 0; String(n.id).split('').forEach(function (c) { x = (x * 31 + c.charCodeAt(0)) % 997; }); return NOTE_COLS[x % NOTE_COLS.length]; }
  function noteDate(t) { return new Date(t).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); }
  // one sticky note, with Edit (and Remove) right on it
  function stickyNote(n, onChange, showWhere) {
    var c = h('article', { class: 'bt-sticky', style: '--nc:' + noteColour(n) + ';--rot:' + ((parseInt(String(n.id).slice(-2), 10) || 0) % 5 - 2) + 'deg' });
    function view() {
      c.innerHTML = ''; c.classList.remove('editing');
      c.appendChild(h('span', { class: 'bt-sticky-pin', 'aria-hidden': 'true' }));
      c.appendChild(h('span', { class: 'bt-sticky-d', text: noteDate(n.at) + (n.edited ? ' · edited' : '') }));
      if (tx(n.title)) c.appendChild(h('b', { class: 'bt-sticky-t', text: n.title }));
      c.appendChild(h('p', { class: 'bt-sticky-x', text: n.text }));
      // where it was written: a link straight back to that video (or activity)
      var fw = showWhere && n.lesson ? findLesson(n.lesson) : null;
      var suM = showWhere && /^su\d+$/.test(n.lesson || '') ? n.lesson.slice(2) : null, suL = suM !== null ? (suCourse().lessons || []).filter(function (x) { return String(x.n) === suM; })[0] : null;
      if (suL) c.appendChild(h('a', { class: 'bt-sticky-w', href: '#Setup-' + suL.n }, [h('span', { class: 'bt-sticky-wi', 'aria-hidden': 'true', text: '▶' }), h('span', { text: 'Watch again: ' + suL.title + ' · Set yourself up for success →' })]));
      if (fw) { var act = isActivityCard(fw.l); c.appendChild(h('a', { class: 'bt-sticky-w', href: act ? lessonHref(fw.l) : '#Lesson-' + fw.l.id }, [h('span', { class: 'bt-sticky-wi', 'aria-hidden': 'true', text: act ? '◆' : '▶' }), h('span', { text: (act ? 'Activity: ' : 'Watch again: ') + fw.l.title + ' · ' + (fw.w.week === 0 ? 'Introduction' : wkL(fw.w.week)) + ' →' })])); }
      var rm = h('button', { class: 'bt-sticky-b rm', type: 'button', text: 'Remove', onclick: function () { if (!rm.dataset.sure) { rm.dataset.sure = 1; rm.textContent = 'Tap again to remove'; return; } noteRemove(n.id); if (onChange) onChange(); } });
      c.appendChild(h('div', { class: 'bt-sticky-acts' }, [h('button', { class: 'bt-sticky-b', type: 'button', text: 'Edit ✎', onclick: edit }), rm]));
    }
    function edit() {
      c.innerHTML = ''; c.classList.add('editing');
      var ti = h('input', { class: 'bt-in bt-note-ti', type: 'text', maxlength: '80', placeholder: 'Title', 'aria-label': 'Note title', value: n.title || '' });
      var ta = h('textarea', { class: 'bt-in bt-note-ta', rows: '4', 'aria-label': 'Your note' }); ta.value = n.text || '';
      c.appendChild(ti); c.appendChild(ta);
      c.appendChild(h('div', { class: 'bt-sticky-acts' }, [
        h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Save', onclick: function () { var v = tx(ta.value); if (!v) { ta.focus(); return; } n = Object.assign({}, n, { title: tx(ti.value), text: v, edited: Date.now() }); noteUpsert(n); APP.toast('Note saved. It’s in your Becoming Book too.'); view(); if (onChange) onChange(); } }),
        h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Cancel', onclick: view })
      ]));
      setTimeout(function () { ta.focus(); }, 30);
    }
    view();
    return c;
  }
  // the "add a note" box: on a lesson (opts.lesson), on Home (opts.home, folded up) and in the Becoming Book (opts.book)
  function notesBox(opts) {
    opts = opts || {};
    var sec = h('section', { class: 'bt-notes' + (opts.home ? ' home' : '') + (opts.book ? ' book' : '') });
    var wall = h('div', { class: 'bt-sticky-wall' });
    function mine() { var l = notesAll(); if (opts.lesson) l = l.filter(function (x) { return x.lesson === opts.lesson; }); return l.sort(function (a, b) { return b.at - a.at; }); }
    function drawWall(fresh) {
      wall.innerHTML = '';
      var l = mine(); if (opts.home) l = l.slice(0, 3); if (opts.book) l = [];
      l.forEach(function (n) { var st = stickyNote(n, function () { drawWall(); if (opts.onChange) opts.onChange(); }, !opts.lesson); if (fresh && n.id === fresh) st.classList.add('new'); wall.appendChild(st); });
      if (opts.home && notesAll().length > 3) wall.appendChild(h('a', { class: 'bt-sticky-more', href: '#Book', onclick: function () { bookState.tab = 'note'; bookState.q = ''; bookState.day = ''; }, text: 'All ' + notesAll().length + ' notes in my Becoming Book →' }));
    }
    var ti = h('input', { class: 'bt-in bt-note-ti', type: 'text', maxlength: '80', placeholder: opts.lesson ? 'Title (e.g. the big lightbulb moment)' : 'Title', 'aria-label': 'Note title' });
    var ta = h('textarea', { class: 'bt-in bt-note-ta', rows: '3', placeholder: 'Write anything you want to remember…', 'aria-label': 'Your note' });
    var post = h('button', { class: 'bt-btn lime', type: 'button', text: 'Post note', onclick: function (e) {
      var v = tx(ta.value); if (!v) { ta.focus(); APP.toast('Write your note first ✎'); return; }
      var n = { id: String(Date.now()), at: Date.now(), lesson: opts.lesson || '', title: tx(ti.value) || (opts.title || (opts.lesson && findLesson(opts.lesson) ? findLesson(opts.lesson).l.title : 'A note to self')), text: v };
      noteUpsert(n); ti.value = ''; ta.value = ''; try { sparkleBurst(e.currentTarget); } catch (x) {}
      APP.toast(opts.book ? 'Posted! It’s in your Becoming Book.' : 'Posted! It’s in your Becoming Book too.');
      drawWall(n.id); if (opts.onChange) opts.onChange();
      if (opts.home) { form.hidden = true; open.textContent = '+ Add a note'; }
    } });
    var form = h('div', { class: 'bt-note-form' }, [ti, ta, h('div', { class: 'bt-row' }, [post])]);
    var head = h('div', { class: 'bt-notes-h' }, [h('span', { class: 'bt-jr-k', text: '✎ My notes' }), h('h2', { text: opts.lesson ? 'Notes on this lesson' : opts.book ? 'Add a note to your book' : 'Jot something down' }),
      h('p', { class: 'bt-jr-s', text: opts.lesson ? 'Anything you want to remember. Post it and it sticks here, dated, and goes in your Becoming Book. Add as many as you like.' : 'A thought, a lightbulb moment, something to bring to your next call. It goes straight into your Becoming Book.' })]);
    if (opts.home) {
      // a little sticky note with a pencil, so the box is easy to spot on Home
      var art = h('span', { class: 'bt-notes-art', 'aria-hidden': 'true' });
      art.innerHTML = '<svg viewBox="0 0 96 96"><g class="nt-pad"><path d="M18 20 h56 v44 l-14 14 h-42 z" fill="#F1F9A6" stroke="#1F1412" stroke-width="2.5" stroke-linejoin="round"/><path d="M74 64 h-14 v14" fill="#E4EC86" stroke="#1F1412" stroke-width="2.5" stroke-linejoin="round"/>'
        + '<rect x="34" y="12" width="26" height="12" rx="2" fill="#F4C2F7" opacity=".9" transform="rotate(-6 47 18)"/>'
        + '<path class="nt-l1" d="M28 38 h34" stroke="#B5281E" stroke-width="2.5" stroke-linecap="round"/><path class="nt-l2" d="M28 48 h28" stroke="#B5281E" stroke-width="2.5" stroke-linecap="round"/><path class="nt-l3" d="M28 58 h18" stroke="#B5281E" stroke-width="2.5" stroke-linecap="round"/></g>'
        + '<g class="nt-pen"><path d="M70 30 l14 -14 l6 6 l-14 14 z" fill="#E8338A" stroke="#1F1412" stroke-width="2" stroke-linejoin="round"/><path d="M70 30 l-4 10 l10 -4 z" fill="#FFE3C2" stroke="#1F1412" stroke-width="2" stroke-linejoin="round"/></g></svg>';
      head.insertBefore(art, head.firstChild); head.classList.add('has-art');
    }
    sec.appendChild(head);
    if (opts.home) {
      form.hidden = true;
      var open = h('button', { class: 'bt-btn ghost bt-note-open', type: 'button', text: '+ Add a note', onclick: function () { form.hidden = !form.hidden; open.textContent = form.hidden ? '+ Add a note' : 'Close'; if (!form.hidden) setTimeout(function () { ti.focus(); }, 30); } });
      sec.appendChild(open);
    }
    sec.appendChild(form); sec.appendChild(wall);
    drawWall();
    return sec;
  }
  function bookEntries() {
    var out = [], p = prog(), doneAt = p.doneAt || {}, cheered = p.cheered || {};
    var push = function (e) { out.push(e); };
    push({ kind: 'milestone', at: startDate().getTime(), title: 'You started your Breakthrough', text: 'Day one. The decision that changes everything.' });
    course().weeks.forEach(function (w) {
      var ls = w.lessons || []; if (!ls.length || !ls.every(function (l) { return p.done[l.id]; })) return;
      var at = Math.max.apply(null, ls.map(function (l) { return doneAt[l.id] || 0; })) || (typeof cheered[w.week] === 'number' ? cheered[w.week] : null);
      push({ kind: 'milestone', at: at || null, title: (w.week === 0 ? 'Introduction' : wkL(w.week) + ': ' + w.title) + ' complete', text: ls.length + ' lessons done.' });
    });
    var st = stats(); if (st.total && st.done === st.total) push({ kind: 'milestone', at: typeof cheered.all === 'number' ? cheered.all : null, title: 'You finished the whole program', text: 'Every lesson. Every question. You did it.' });
    if (APP.state.tier === 'private') {
      var one = rd(K.one) || {}, rep = rd(K.rep);
      if (rep && rep.ranks) push({ kind: 'milestone', at: parseDate(rep.date), title: 'Representational System Test done', text: 'You learned how your brain takes things in.', href: '#RepTest' });
      if (one.hd && one.hd.type !== 'skip') push({ kind: 'milestone', at: parseDate(one.hd.date), title: 'Human Design chart added', img: /^data:image/.test(one.hd.data || '') ? one.hd.data : '' });
      if (one.disc) push({ kind: 'milestone', at: parseDate(one.disc.date), title: 'DISC profile added', img: /^data:image/.test(one.disc.data || '') ? one.disc.data : '' });
    }
    if (window.BT_VAGAL && window.BT_VAGAL.bookEntries) { try { window.BT_VAGAL.bookEntries().forEach(push); } catch (e) {} }
    if (window.BT_SAVES) window.BT_SAVES.list().forEach(function (x) { push({ kind: 'activity', at: x.at, title: x.title, text: ((window.BT_SAVES.tools[x.tool] || {}).name || ''), item: x, img: x.img || '', res: { 'what-if-workout': 'whatif', 'rewind': 'rewind', 'coming-home': 'comehome', 'emotional-blueprint': 'blueprint', 'breaking-out': 'box' }[x.tool] || '' }); });
    try { var bms = boxSaved(); if (bms && boxPicked().length) push({ kind: 'milestone', at: bms, title: 'My belief map & Fierce 5 jars', text: 'Where my limiting beliefs show up, and the roots they grow from.', boxMap: true }); } catch (e) {}
    notesAll().forEach(function (n) { push({ kind: 'note', at: n.at, title: tx(n.title) || 'A note to self', text: n.text, sub: noteWhere(n), note: n }); });
    var j = comp().j || {}, jl = rd(K.jlog) || {}, idx = {};
    allLessons().forEach(function (x) { idx[x.l.id] = x; });
    Object.keys(j).forEach(function (key) {
      var val = tx(j[key]); if (!val) return;
      var m = /^(.*)_(\d+|n)$/.exec(key); if (!m) return;
      var f = idx[m[1]], q = m[2] === 'n' ? 'My notes' : f && f.l.prompts && f.l.prompts[+m[2]] ? f.l.prompts[+m[2]][0] : 'Becoming Notebook entry';
      var log = jl[key] || {};
      push({ kind: 'journal', key: key, at: log.at || null, title: q, text: val, sub: f ? f.l.title : '', lesson: f ? f.l.id : '', tag: m[2] === 'n' ? 'My note' : 'Reflection' });
    });
    // a page for every day of their Energy Audit
    try { var ead = eaData(); Object.keys(ead.days || {}).forEach(function (k) { var bl = eaBlocks(ead.days[k]); if (!bl.length) return; var g = eaBalanceGame(bl), p = k.split('-'), last = bl[bl.length - 1], t = new Date(+p[0], p[1] - 1, +p[2]); t.setHours(Math.floor(eaMins(last.end) / 60), eaMins(last.end) % 60, 0, 0);
      push({ kind: 'energy', at: Math.min(t.getTime(), Date.now()), title: 'Energy Audit: ' + bl.length + (bl.length === 1 ? ' block' : ' blocks'), text: (g.green ? (Math.round(g.green / 30) / 2) + 'h recharge' : 'No recharge logged') + ' · ' + (g.drain ? (Math.round(g.drain / 30) / 2) + 'h drain' : 'no drain logged') + (g.ok ? ' · Balanced ⚖️' : ''), sub: bl.slice(0, 4).map(function (b) { return b.what; }).join(' · ') }); }); } catch (e) {}
    var evIdx = {}; evidence().forEach(function (e) { evIdx[e.id] = e; });
    evidence().forEach(function (e) {
      var base = e.builds && evIdx[e.builds], ba = base && evAt(base);
      push({ kind: e.win ? 'win' : 'proof', spark: e.spark || 'win', at: evAt(e), title: e.text, img: e.photo || '', id: e.id,
        sub: base ? 'More proof on top of your win from ' + (ba ? new Date(ba).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : 'before') : (e.proves || []).length ? 'Proof that ' + e.proves.slice(0, 3).join(', ') + (e.proves.length > 3 ? ' +' + (e.proves.length - 3) + ' more' : '') + ((e.beliefs || []).length > 1 ? ' · busts ' + e.beliefs.length + ' old beliefs' : '') : e.belief ? 'Proof against: ' + String(e.belief).replace(/[-_]+/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); }) : e.win ? (SPARK[e.spark] || SPARK.win)[0] + ((e.proves || []).length ? ' · proof that ' + e.proves.slice(0, 3).join(', ') + (e.proves.length > 3 ? ' +' + (e.proves.length - 3) : '') : '') : 'Proof portfolio' });
    });
    return out.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
  }
  function setJournal(key, val) { var c = comp(); c.j = c.j || {}; c.j[key] = val; wr(K.comp, c); if (/^mm\d+_/.test(key)) mmBookSoon(); }
  function journalEditor(key, val, onDone) {
    var ta = h('textarea', { class: 'bt-in bk-ta', rows: '4', 'aria-label': 'Your answer' }); ta.value = val || '';
    return h('div', { class: 'bk-edit' }, [ta, h('div', { class: 'bt-row' }, [
      h('button', { class: 'bt-btn lime', type: 'button', text: 'Save', onclick: function () { var v = tx(ta.value); setJournal(key, v); APP.toast('Saved to your Becoming Notebook. It’s under the lesson too.'); onDone(); } }),
      val ? h('button', { class: 'bt-btn ghost', type: 'button', text: 'Cancel', onclick: function () { onDone(true); } }) : null])]);
  }
  function waitingPrompts() {
    var j = comp().j || {}, out = [];
    openLessons().forEach(function (x) { (x.l.prompts || []).forEach(function (p, i) { var k = x.l.id + '_' + i; if (!tx(j[k])) out.push({ key: k, q: p[0], lesson: x.l }); }); });
    return out;
  }
  // Sav's coach dashboard: show a client's Becoming Book exactly as they see it (read only).
  // Runs inside public/coach-book.html, where localStorage reads come from the client's synced data.
  var COACH = null;
  function coachBook(root, opts) {
    COACH = opts || {};
    var mk = function (tag, attrs, kids) { var el = document.createElement(tag); if (attrs) Object.keys(attrs).forEach(function (k) { var v = attrs[k]; if (v == null || v === false) return; if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v; else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v); else el.setAttribute(k, v); }); (kids || []).forEach(function (c) { if (c == null) return; el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return el; };
    APP = { h: mk, live: false, state: { settings: { course: COACH.course || null }, profile: COACH.profile || null, tier: COACH.tier || 'self_paced', user: { id: COACH.id }, isAdmin: false }, toast: function () {}, go: function () {}, reload: function () { root.innerHTML = ''; BookView(root); if (COACH.onDraw) COACH.onDraw(); } };
    window.BT_APP = APP; h = mk;
    root.innerHTML = ''; BookView(root); if (COACH.onDraw) COACH.onDraw();
  }
  var bookState = { tab: 'all', q: '', day: '', month: null, range: 'all', from: '', to: '' };
  /* ---------------- app tour: first time in, before the start-here steps ---------------- */
  // A short, calm tour: just the four places they'll use. Nothing that won't make sense yet.
  function tourSteps() {
    var one = APP.state.tier === 'private', first = tx((APP.state.profile || {}).full_name).split(' ')[0];
    var reps = 'Today’s reps: the key to rewiring. One tap each day for your DOSE, breathwork, a pause, moving your body, water and a win. Each part switches on as you do its activity in Week 2, and every tick lands in My Book as evidence you’re growing.';
    var steps = [
      { route: '#Dashboard', title: 'Nice work' + (first ? ', ' + first : '') + '!', text: (one ? 'You’ve finished the Introduction. ' : 'You’ve done the start-here bit. ') + 'Now a proper look around: every page, each part of it, and how it all connects. About two minutes.', photo: true },
      { route: '#Dashboard', sel: '#bt-top .bt-top-in', title: 'Your menu', text: 'Four places: Home, Course, My Book and Resources. Your profile is the circle on the right. It’s always at the top, wherever you are.' },
      { route: '#Dashboard', sel: '#app header', title: 'Home', text: 'Home is your daily base. Open the app, start here. Let’s scroll down and see what’s on it.' },
      { route: '#Dashboard', sel: '.bt-onebox', title: 'Your 1:1 bits', text: 'Anything to do with our 1:1 work shows up here first.' },
      { route: '#Dashboard', sel: '.bt-cont', title: 'Your next step', text: 'Your next lesson always sits right here, so you never have to hunt for your place. Tap it and it takes you straight into that lesson in the Course.' },
      { route: '#Dashboard', sel: '.rp', title: 'Today’s reps', text: reps },
      { route: '#Dashboard', sel: '.bt-proof', title: 'Your proof portfolio', text: 'Opens in Week 3. Proof that you’re changing (wins, joy, things you did differently) goes in here and builds up in My Book.' },
      { route: '#Dashboard', sel: '.bt-rem', title: 'Open loops', text: 'Gentle nudges for anything you started and didn’t finish: a notebook entry waiting, an activity to come back to. Tap one and it takes you there. Swipe it away with the ✕.' },
      { route: '#Dashboard', sel: '#bt-top a[href="#Course"]', title: 'Next: your Course', text: 'This is where all the lessons live. Let’s go.' },
      { route: '#Course', sel: '.bt-jy', title: 'Your learning journey', text: 'Where you are, where you’re heading, and how far you’ve come. It fills up as you tick lessons off.' },
      { route: '#Course', sel: '#app .bt-cont', title: 'Pick up where you left off', text: 'The same next step you saw on Home. Home and Course always point at the same place.' },
      { route: '#Course', pick: function () { var c = document.querySelector('#app .bt-l.cur'), d = c && c.closest('details.bt-wk'); d = d || document.querySelector('details.bt-wk:not(.lock)'); if (d && !d.open) d.open = true; return d; }, title: 'Your weeks', text: 'Every lesson, in order. The videos are the lessons. The coloured cards with a little drawing are activities: that’s where you do the work, and they live in Resources too. Your current lesson has the pulsing red play button.' },
      { route: '#Course', sel: 'details.bt-wk.lock', title: 'What’s still to come', text: one ? 'Each new week opens for you as we go. You’ll get a little celebration when it does.' : 'Each lesson opens when you finish the one before, and the weeks open as you go.' },
      { route: '#Course', sel: '#bt-top a[href="#Book"]', title: 'Next: My Book', text: 'Your Becoming Book. This is where everything you do ends up.' },
      { route: '#Book', sel: '.bt-bkh', title: 'Your Becoming Book', text: 'The story of who you’re becoming, written as you go. You don’t have to add anything here yourself: it fills up from everything else.' },
      { route: '#Book', sel: '.bk-cal', title: 'Your calendar', text: 'Every day you show up gets marked. Tap a day to see exactly what you did.' },
      { route: '#Book', sel: '.bk-tabs', title: 'Find anything', text: 'Filter it: your Becoming Notebook entries (the questions under each lesson), wins, proof, your daily reps, saved activities and milestones.' },
      { route: '#Book', sel: '.bk-pages', title: 'Every page, dated', text: 'Newest first. Change your mind about a notebook entry? Edit it here, and it changes under the lesson too.' },
      { route: '#Book', sel: '#bt-top a[href="#Resources"]', title: 'Next: Resources', text: 'Your toolbox.' },
      { route: '#Resources', sel: '.srch', title: 'What’s going on for you?', text: 'Not sure what you need? Type how you’re feeling (or tap one) and it points you to the tool that helps.' },
      { route: '#Resources', sel: '#app section.rs', title: 'Every tool you unlock', text: 'Each activity from the Course lives here too, so you can come back to it any time, not just during the lesson. Locked ones open as you reach them.' },
      { route: '#Resources', sel: '#bt-top .bt-top-av', title: 'Last stop: your profile', text: 'Tap the circle any time.' },
      { route: '#Profile', sel: '.bt-pro-av', title: 'Your profile', text: 'Your photo (or character) and name.' },
      { route: '#Profile', find: ['section.bt-card2', /Notifications/], title: 'Reminders', text: 'Turn on a daily reminder to your phone, at the time that suits you.' },
      { route: '#Profile', sel: '.bt-calls', title: 'Your calls with me', text: 'Your call times and Zoom link live here. Zoom works best on a laptop: log in to the app on your computer and open the link from there.' },
      { route: '#Profile', find: ['section.bt-card2', /app tour/i], title: 'This tour lives here', text: 'Want to see it again? It’s right here.' }
    ];
    if (one) steps.push({ route: '#Course', title: 'Want to start Week 2?', text: 'Everything’s unlocked now. You don’t need to start Week 2 before our first call, but you can if you’d like a head start. Totally up to you.', last: true, cta: 'Yes, start Week 2 →', alt: 'Not yet, I’ll wait for our call' });
    else steps.push({ route: '#Course', title: 'That’s it!', text: 'Now you know where everything lives and how it connects. Let’s start your next lesson.', last: true });
    return steps;
  }
  function appTour() {
    runTour(tourSteps(), {
      kicker: 'How it works', id: 'app',
      finish: function () { var d = profileData(); d.tourDone = Date.now(); wr(K.prof, d); },
      skip: function () { if (location.hash !== '#Course') goHref('#Course'); else APP.reload(); },
      last: function (st) { var nx = upNext(); if (st.alt) { var w1 = allLessons().filter(function (x) { return x.w.week === 1; })[0]; if (w1) nx = w1; } try { if (nx) sessionStorage.setItem('bt-scrollto', lessonHref(nx.l)); } catch (x) {} if (location.hash === '#Course') APP.reload(); else goHref('#Course'); },
      alt: function () { goHref('#Dashboard'); }
    });
  }
  // the tour engine: one step at a time, it goes to the page, scrolls to the part and lights it up
  // step: { route, sel | find:[sel, /text/], title, text, photo, before(), last, cta, alt, noSkip }
  function tourTarget(st) {
    if (st.pick) return st.pick();
    if (st.find) { var all = document.querySelectorAll(st.find[0]); for (var i = 0; i < all.length; i++) if (st.find[1].test(all[i].textContent)) return all[i]; return null; }
    return st.sel ? document.querySelector(st.sel) : null;
  }
  function runTour(steps, o) {
    o = o || {};
    if (document.getElementById('bt-tour')) return;
    var ask0 = document.getElementById('bt-tourask'); if (ask0) ask0.remove();
    var i = 0, back = false, ov = h('div', { id: 'bt-tour', class: 'bt-tour', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.label || 'How the app works' });
    var spot = h('div', { class: 'bt-tour-spot', 'aria-hidden': 'true' }), scrim = h('div', { class: 'bt-tour-scrim', 'aria-hidden': 'true' }), card = h('div', { class: 'bt-tour-card' });
    ov.appendChild(scrim); ov.appendChild(spot); ov.appendChild(card); document.body.appendChild(ov);
    document.body.classList.add('bt-touring');
    function finish() { if (o.finish) o.finish(); ov.remove(); document.body.classList.remove('bt-touring'); window.removeEventListener('resize', place); window.removeEventListener('scroll', place); }
    function target(st) { var el = tourTarget(st); if (!el) return null; var r = el.getBoundingClientRect(); return r.width && r.height ? el : null; }
    function place() {
      var st = steps[i], el = target(st);
      if (!el) { spot.hidden = true; scrim.hidden = false; card.className = 'bt-tour-card mid'; card.style.top = ''; card.style.bottom = ''; return; }
      var r = el.getBoundingClientRect(), pad = 6, vh = window.innerHeight, chh = card.offsetHeight || 230;
      var top = Math.max(r.top - pad, 4), bot = Math.min(r.bottom + pad, vh - 4);
      spot.hidden = false; scrim.hidden = true;
      spot.style.left = (r.left - pad) + 'px'; spot.style.top = top + 'px'; spot.style.width = (r.width + pad * 2) + 'px'; spot.style.height = Math.max(20, bot - top) + 'px';
      var fitsBelow = vh - bot - 16 >= chh, fitsAbove = top - 16 >= chh;
      if (fitsBelow) { card.className = 'bt-tour-card below'; card.style.top = (bot + 14) + 'px'; card.style.bottom = ''; }
      else if (fitsAbove) { card.className = 'bt-tour-card above'; card.style.bottom = (vh - top + 14) + 'px'; card.style.top = ''; }
      else { card.className = 'bt-tour-card pinned'; card.style.top = ''; card.style.bottom = '12px'; }
      var ax = Math.max(24, Math.min(r.left + r.width / 2, window.innerWidth - 24));
      card.style.setProperty('--ax', ax + 'px');
    }
    function draw() {
      var st = steps[i]; card.innerHTML = '';
      if (st.before && !st._ran) { st._ran = true; st.before(); if (location.hash === st.route) { spot.hidden = true; APP.reload(); setTimeout(draw, 450); return; } }
      if (st.route && location.hash.split('?')[0] !== st.route && !(st.route === '#Dashboard' && !location.hash)) {
        spot.hidden = true; scrim.hidden = false; location.hash = st.route; var tries = 0;
        (function waitFor() { if ((location.hash === st.route && (!(st.sel || st.find || st.pick) || tourTarget(st))) || tries++ > 20) { window.scrollTo(0, 0); draw(); } else setTimeout(waitFor, 150); })(); return;
      }
      // skip a step whose part isn't on this screen (e.g. 1:1-only bits)
      if ((st.sel || st.find || st.pick) && !target(st)) { if (back && i > 0) { i--; return draw(); } if (i < steps.length - 1) { i++; return draw(); } }
      back = false;
      var el = target(st);
      if (el) { var r0 = el.getBoundingClientRect(), topNav = document.getElementById('bt-top'), tn = topNav ? topNav.getBoundingClientRect().bottom : 0; if (!topNav || !topNav.contains(el)) { if (r0.height > window.innerHeight * 0.45) window.scrollBy({ top: r0.top - tn - 16, behavior: 'smooth' }); else window.scrollBy({ top: r0.top + r0.height / 2 - window.innerHeight * 0.38, behavior: 'smooth' }); } }
      if (st.photo) card.appendChild(h('img', { class: 'bt-tour-photo', src: (window.BT_DEMO ? '' : '/') + 'img/sav/jump.jpg', alt: 'Sav with her arms in the air' }));
      if (st.last) { var big = h('div', { class: 'bt-tour-done', 'aria-hidden': 'true' }); big.innerHTML = '<svg viewBox="0 0 120 120"><path d="M60 8C63 42 78 57 112 60C78 63 63 78 60 112C57 78 42 63 8 60C42 57 57 42 60 8Z" fill="#F1F9A6" stroke="#1F1412" stroke-width="3" stroke-linejoin="round"/></svg>'; card.appendChild(big); }
      var many = steps.length > 1;
      card.appendChild(h('div', { class: 'bt-tour-b' }, [
        h('span', { class: 'bt-tour-k', text: (o.kicker || 'How it works') + (many ? ' · ' + (i + 1) + ' of ' + steps.length : '') }),
        h('h2', { class: 'bt-tour-t', text: st.title }), h('p', { class: 'bt-tour-p', text: st.text }),
        many && steps.length <= 30 ? h('div', { class: 'bt-tour-dots', 'aria-hidden': 'true' }, steps.map(function (_, k) { return h('span', { class: k === i ? 'on' : k < i ? 'done' : '' }); })) : null,
        h('div', { class: 'bt-tour-btns' }, [
          i > 0 && !st.last ? h('button', { class: 'bt-tour-back', type: 'button', text: 'Back', onclick: function () { i--; back = true; draw(); } }) : null,
          o.noSkip && !st.alt ? null : h('button', { class: 'bt-tour-skip', type: 'button', text: st.last ? (st.alt || 'I’ll look around') : 'Skip tour', onclick: function () { finish(); if (st.alt && o.alt) o.alt(st); else if (o.skip) o.skip(st); } }),
          h('button', { class: 'bt-tour-next', type: 'button', text: st.last ? (st.cta || 'Take me to my next lesson →') : i === 0 && st.photo ? 'Show me around →' : (st.next || 'Next →'), onclick: function (e) {
            if (st.last) { sparkleBurst(e.currentTarget); finish(); if (o.last) o.last(st); return; }
            i++; draw(); } })
        ])
      ]));
      setTimeout(place, 60); setTimeout(place, 450); setTimeout(place, 800);
      var nb = card.querySelector('.bt-tour-next'); if (nb) nb.focus({ preventScroll: true });
    }
    window.addEventListener('resize', place); window.addEventListener('scroll', place, { passive: true });
    draw();
  }
  // after their first Becoming Notebook entry: where the entries live, then back to the course
  function notebookTour(id, done) {
    var nx = nextAfter(id), journal = function () { bookState.tab = 'journal'; bookState.day = ''; bookState.q = ''; bookState.range = 'all'; };
    var all = function () { bookState.tab = 'all'; bookState.day = ''; bookState.q = ''; bookState.range = 'all'; };
    runTour([
      { route: '#Lesson-' + id, sel: '.bt-jr', title: 'Your first Becoming Notebook entry!', text: 'It saved itself as you typed. Let me show you where it lives, so you can look back on it any time.' },
      { route: '#Lesson-' + id, sel: '#bt-top a[href="#Book"]', title: 'Step 1: tap My Book', text: 'Everything you write lives in My Book, up here in the menu.', next: 'Tap My Book →' },
      { route: '#Book', sel: '.bt-bkh', before: all, title: 'This is your Becoming Book', text: 'The story of who you’re becoming. Your notebook entries, finished lessons, activities, wins and reps all land here by themselves, dated.' },
      { route: '#Book', sel: '.bk-cal', title: 'Step 2: your calendar', text: 'Every day you show up gets a mark. Tap a day to see only that day. Use the arrows to flick between months.' },
      { route: '#Book', sel: '.bk-tabs', title: 'Step 3: scroll down to the tabs', text: 'These sort your book: everything, proof, wins, your reps, activities, milestones. Swipe them sideways to see them all.' },
      { route: '#Book', pick: function () { var t = document.querySelector('.bk-tabs .bk-tab.on'); if (t && t.parentNode) { var row = t.parentNode; row.scrollLeft = Math.max(0, t.offsetLeft - 16); } return t; }, before: journal, title: 'Step 4: find your entries here', text: 'Tap Becoming Notebook and every entry from every lesson shows up, newest first.' },
      { route: '#Book', sel: '.bk-range', title: 'Step 5: narrow it down', text: 'Pick a time frame, like the last 7 days or this month, or choose your own dates.' },
      { route: '#Book', sel: '#bk-q', title: 'Step 6: search your book', text: 'Looking for something you wrote? Type a word and it finds it.' },
      { route: '#Book', pick: function () { return document.querySelector('.bk-pages .bk-e:not(.bk-w)') || document.querySelector('.bk-pages'); }, title: 'Step 7: read or edit', text: 'Here’s your entry. Tap Edit on any of them to change it, and it changes under the lesson too.' },
      { route: '#Book', title: 'Now, back to the course', text: nx ? 'Next up: ' + nx.title + '.' : 'Let’s see what’s next.', last: true, cta: nx && isActivityCard(nx) ? 'Take me to my activity →' : 'Watch the next video →' }
    ], { kicker: 'Your Becoming Notebook', label: 'Your Becoming Notebook', noSkip: true, last: function () { all(); done(); } });
  }

  // a short "why we're doing this" at the top of each resource, linking it back to the lesson it came from.
  // Open the first time; after that it folds away to one line they can tap open.
  function resIntro(resId) {
    var r = (window.BT_RESOURCES || []).filter(function (x) { return x.id === resId; })[0]; if (!r || !r.intro) return null;
    var key = 'bt-intro-' + resId, seen = null; try { seen = localStorage.getItem(key); } catch (e) {}
    var d = document.createElement('details'); d.className = 'bt-why'; if (!seen) d.open = true;
    d.innerHTML = '<summary><span class="bt-why-ic" aria-hidden="true">✦</span><span class="bt-why-s">Why we’re doing this</span><span class="bt-why-tg" aria-hidden="true"></span></summary><div class="bt-why-b"><span class="bt-why-k"></span><p></p></div>';
    d.querySelector('.bt-why-k').textContent = 'From ' + r.intro.from; d.querySelector('p').textContent = r.intro.text;
    if (!seen) try { localStorage.setItem(key, String(Date.now())); } catch (e) {}
    return d;
  }
  var INTRO_ROUTES = { Breathe: 'breathe', Dose: 'dose', Pause: 'pause', Move: 'move', 'BreakingOut.dc.html': 'box', 'StarHome.dc.html': 'star' };
  function addIntro(route) {
    var rid = INTRO_ROUTES[route], app = document.getElementById('app'); if (!rid || !app || app.querySelector('.bt-why')) return;
    var el = resIntro(rid); if (!el) return;
    var hero = app.querySelector('.vg-hero');
    if (hero && hero.parentNode) hero.parentNode.insertBefore(el, hero.nextSibling);
    else { var w0 = app.querySelector('.bt-wrap') || app.firstElementChild; if (w0 && w0.parentNode === app && !w0.classList.contains('bt-wrap')) app.insertBefore(el, w0.nextSibling); else if (w0) w0.insertBefore(el, w0.firstChild); else app.appendChild(el); }
  }
  function startHereDone() {
    if (APP.state.tier === 'private') return (oneSetupDone() || !!profileData().startDone) && introDone();
    if (!needsStart() && introDone()) return true;
    var d = comp(), dn = d.done || {}; return !!(prog().done.i3 || [1, 2, 3, 4, 5].every(function (n) { return dn[n]; }));
  }
  function maybeTour(route) {
    if (document.getElementById('bt-tour')) return;
    if (window.BT_DEMO && window.BT_DEMO.tour && !window.__btTourForced && !needsWelcome() && !needsContract()) { window.__btTourForced = true; try { sessionStorage.setItem('bt-ns-ok', '1'); } catch (e) {} if (!/^Dashboard/.test(String(route || ''))) { goHref('#Dashboard'); return; } setTimeout(appTour, 900); return; }
    var old = document.getElementById('bt-tourask'); if (old) old.remove();
    var pd = profileData();
    if (!APP || APP.state.viewAs || needsWelcome() || needsContract() || pd.tourDone || pd.tourNo || !startHereDone()) return;
    if (!/^(Dashboard|Course|Book|Resources|Profile)$/.test(String(route || ''))) return;
    // no auto tour: just a little offer floating at the bottom (it also lives in the profile)
    document.body.appendChild(h('div', { id: 'bt-tourask', class: 'bt-tourask' }, [
      h('button', { class: 'bt-tourask-go', type: 'button', onclick: function () { var a = document.getElementById('bt-tourask'); if (a) a.remove(); if (!/^#Dashboard/.test(location.hash)) goHref('#Dashboard'); setTimeout(appTour, 700); } }, [h('span', { 'aria-hidden': 'true', text: '🧭' }), h('span', { text: 'Want a tour?' })]),
      h('button', { class: 'bt-tourask-x', type: 'button', 'aria-label': 'No thanks, hide this', text: '✕', onclick: function () { var d = profileData(); d.tourNo = Date.now(); wr(K.prof, d); var a = document.getElementById('bt-tourask'); if (a) a.remove(); APP.toast('No worries. The tour lives in your profile if you want it later.'); } })
    ]));
  }
  // Every time the app opens: her North Star + why, a tick, then "Let's do this"
  function nsSplash() {
    try { if (sessionStorage.getItem('bt-ns-ok')) return; } catch (e) {}
    if (document.getElementById('bt-ns')) return;
    var d = comp(), tow = tx(d.nsToward), why = tx(d.intention), away = tx(d.nsAway), an = tx(d.anchor);
    if (!tow && !why) return;
    var first = tx((APP.state.profile || {}).full_name).split(' ')[0];
    var go = h('button', { class: 'bt-btn lime bt-ns-go', type: 'button', disabled: true, text: 'Let’s do this →', onclick: function (e) {
      try { sessionStorage.setItem('bt-ns-ok', '1'); } catch (x) {}
      sparkleBurst(e.currentTarget); ov.classList.add('out'); document.body.classList.remove('bt-ns-on');
      setTimeout(function () { ov.remove(); }, 650);
    } });
    var tick = h('button', { class: 'bt-ns-tick', type: 'button', role: 'checkbox', 'aria-checked': 'false', onclick: function () { var on = tick.getAttribute('aria-checked') !== 'true'; tick.setAttribute('aria-checked', on ? 'true' : 'false'); tick.classList.toggle('on', on); go.disabled = !on; if (on) { sparkleBurst(tick); go.focus(); } } }, [h('span', { class: 'bt-ns-box', 'aria-hidden': 'true', text: '✓' }), h('span', { text: 'I’m choosing this today' })]);
    var star = h('div', { class: 'bt-ns-star', 'aria-hidden': 'true' }); handDefs(); star.innerHTML = '<svg viewBox="0 0 120 120" filter="url(#bt-hand)"><circle class="bt-ns-glow" cx="60" cy="60" r="50" fill="#F4C2F7" opacity=".25"/><g class="bt-ns-rays" stroke="#F1F9A6" stroke-width="3" stroke-linecap="round"><path d="M60 6v12M60 102v12M6 60h12M102 60h12M22 22l8 8M98 22l-8 8M22 98l8-8M98 98l-8-8"/></g><path class="bt-ns-st" d="M60 20C62 46 74 58 100 60C74 62 62 74 60 100C58 74 46 62 20 60C46 58 58 46 60 20Z" fill="#FFFDF5" stroke="#F4C2F7" stroke-width="3" stroke-linejoin="round"/></svg>';
    var ov = h('div', { id: 'bt-ns', class: 'bt-ns', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'bt-ns-h' }, [
      h('div', { class: 'bt-ns-in' }, [
        star,
        h('p', { class: 'bt-ns-k', text: first ? 'Hey ' + first + ', before you dive in' : 'Before you dive in' }),
        an ? h('p', { class: 'bt-ns-an' }, [h('span', { text: 'My anchor word' }), h('b', { text: an })]) : null,
        tow ? h('div', { class: 'bt-ns-b' }, [h('span', { class: 'bt-ns-l', text: 'My North Star · who I’m becoming' }), h('h1', { id: 'bt-ns-h', class: 'bt-ns-t', text: tow })]) : null,
        away ? h('p', { class: 'bt-ns-away' }, [h('span', { text: 'Who I’m not anymore: ' }), h('s', { text: away })]) : null,
        why ? h('div', { class: 'bt-ns-b why' }, [h('span', { class: 'bt-ns-l', text: 'My why' }), tow ? h('p', { class: 'bt-ns-w', text: why }) : h('h1', { id: 'bt-ns-h', class: 'bt-ns-w', text: why })]) : null,
        tick, go
      ])
    ]);
    document.body.appendChild(ov); document.body.classList.add('bt-ns-on');
    setTimeout(function () { tick.focus(); }, 400);
  }
  // Becoming Book hero: a flat, front-on book. Dark and closed, it opens, pages flick past fast,
  // then it lights up: a big bright glow and a burst of stars pouring out.
  function bookHero() {
    var INK = '#1F1412';
    function lines(x, y) { var o = ''; for (var k = 0; k < 6; k++) o += 'M' + x + ' ' + (y + k * 11) + 'h' + (54 - (k % 3) * 9); return '<path d="' + o + '" stroke="#E6C3BC" stroke-width="2.4" stroke-linecap="round"/>'; }
    // right-hand page shape (gently curved top/bottom like an open book lying flat)
    var RP = 'M160 44 Q196 36 242 42 V134 Q196 128 160 136 Z', LP = 'M160 44 Q124 36 78 42 V134 Q124 128 160 136 Z';
    function flick(n) { return '<g class="bk2-f" style="animation-delay:' + (2.3 + n * 0.16).toFixed(2) + 's"><path d="' + RP + '" fill="' + (n % 2 ? '#FFFDF5' : '#FFF4EE') + '" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/></g>'; }
    function star(x, y, r, c) { var p = ''; for (var k = 0; k < 10; k++) { var a = Math.PI / 5 * k - Math.PI / 2, rr = k % 2 ? r * .45 : r; p += (k ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1); } return '<path d="' + p + 'Z" fill="' + c + '" stroke="' + INK + '" stroke-width="1.1" stroke-linejoin="round"/>'; }
    var burst = '', N = 16, cols = ['#F1F9A6', '#F4C2F7', '#FFFDF5', '#E4F27A', '#F28C3B'];
    for (var b = 0; b < N; b++) { var ang = -Math.PI + (Math.PI * 2) * b / N + (b % 2 ? .12 : -.08), dist = 70 + (b % 3) * 26, dx = Math.cos(ang) * dist * 1.5, dy = Math.sin(ang) * dist - 24;
      burst += '<g class="bk2-st" style="--dx:' + dx.toFixed(0) + 'px;--dy:' + dy.toFixed(0) + 'px;animation-delay:' + (4.6 + (b % 8) * 0.22).toFixed(2) + 's">' + star(160, 96, 5 + (b % 3) * 2, cols[b % cols.length]) + '</g>'; }
    // front-on, low angle: the open book lies on a surface, page stacks curving up to the spine, loose pages flicking over
    var CV = '#4E0C08';
    var stackL = '<path d="M46 122 C78 100 128 102 158 128 L158 142 C128 120 80 116 42 136 Z" fill="#FFFDF5" stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M44 130 C80 112 126 114 158 136M43 133.5 C80 116 127 117.5 158 139" fill="none" stroke="#D9CCC8" stroke-width="1.2"/>';
    var stackR = '<path d="M274 122 C242 100 192 102 162 128 L162 142 C192 120 240 116 278 136 Z" fill="#FFFDF5" stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M276 130 C240 112 194 114 162 136M277 133.5 C240 116 193 117.5 162 139" fill="none" stroke="#D9CCC8" stroke-width="1.2"/>';
    var sheet = function (n) { return '<g class="bk3-sheet" style="animation-delay:' + (1.6 + n * 0.22).toFixed(2) + 's"><path d="M160 130 C152 106 142 80 120 58 C138 50 160 46 184 44 C184 72 174 102 160 130 Z" fill="' + (n % 2 ? '#FFFDF5' : '#FFF4EE') + '" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/><path d="M152 100 C150 88 147 76 141 64" stroke="#E6C3BC" stroke-width="1.6" stroke-linecap="round" fill="none"/></g>'; };
    var sheets = ''; for (var n = 0; n < 12; n++) sheets += sheet(n);
    var svg = '<svg class="bkh2 bkh3" viewBox="24 18 272 154" aria-hidden="true">' +
      '<defs><radialGradient id="bk2G" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".25" stop-color="#FFFDF5"/><stop offset=".5" stop-color="#F1F9A6" stop-opacity=".85"/><stop offset="1" stop-color="#F4C2F7" stop-opacity="0"/></radialGradient></defs>' +
      '<rect class="bk2-bg" width="320" height="180"/>' +
      '<g class="bk2-night" fill="#F4C2F7"><circle cx="26" cy="26" r="1.4"/><circle cx="58" cy="160" r="1.1"/><circle cx="292" cy="34" r="1.3"/><circle cx="276" cy="166" r="1"/><circle cx="104" cy="16" r="1"/><circle cx="222" cy="12" r="1.2"/></g>' +
      '<circle class="bk2-glow" cx="160" cy="100" r="150" fill="url(#bk2G)"/><circle class="bk2-glow2" cx="160" cy="100" r="105" fill="url(#bk2G)"/>' +
      '<g class="bk2-rays" stroke="#F1F9A6" stroke-width="3.2" stroke-linecap="round"><path d="M160 30V10M112 36l-9-14M208 36l9-14M74 58l-15-8M246 58l15-8M56 96H36M264 96h20"/></g>' +
      '<g class="bk2-book" filter="url(#bt-hand-b)">' +
      '<ellipse cx="160" cy="152" rx="128" ry="7" fill="' + INK + '" opacity=".22"/>' +
      '<path class="bk3-cover" d="M34 138 L160 146 L286 138 L286 145 L160 153 L34 145 Z" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>' +
      stackL + stackR +
      '<path d="M158 128 L160 146 L162 128" fill="#E6C3BC" stroke="' + INK + '" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<g class="bk3-sheets">' + sheets + '</g>' +
      '</g>' + burst.replace(/160, 86/g, '160, 96') + '</svg>';
    handDefs();
    var el = h('div', { class: 'bt-bkh', 'aria-hidden': 'true' }); el.innerHTML = svg; return el;
  }
  // a gentle next step under each note in the Becoming Book: a resource, a lesson or a follow-up prompt that fits what they wrote
  var NOTE_HELP = [
    [/overwhelm|stress|anxious|anxiety|panic|melt ?down|shut ?down|too much|spiral/i, ['comehome', 'breathe'], 'w4l3', 'What’s the earliest sign your body gives you, before it gets this big?'],
    [/tired|exhaust|drain|burn ?out|burnt|no energy|flat|wiped/i, ['energy', 'dose'], null, 'What drained you most today, and what’s one tiny recharge you could add tomorrow?'],
    [/procrastinat|avoid|stuck|lazy|can'?t start|cant start|motivat|putting (it )?off/i, ['dose', 'whatif'], null, 'What’s the smallest first step, one you could do in two minutes?'],
    [/not good enough|failure|failed|worthless|imposter|judg|reject|stupid|useless|hate myself|not enough/i, ['box', 'proof'], null, 'What’s one piece of proof that this story isn’t the whole truth?'],
    [/argu|fight|partner|husband|wife|boyfriend|girlfriend|misunderstood|they don'?t get|communicat|conflict/i, ['ub'], null, 'What might they have been feeling or needing underneath what they said?'],
    [/regret|replay|keep thinking|ruminat|what if|should have|shouldn'?t have/i, ['rewind', 'whatif'], null, 'If you could replay that moment, what would you do differently, and what does that say about who you’re becoming?'],
    [/angry|anger|sad|upset|hurt|cry|crying|frustrat|jealous|guilt|shame|grief|lonely|scared|afraid|fear/i, ['blueprint'], 'w4l2', 'If this feeling could talk, what would it want you to know?'],
    [/goal|future|dream|want to be|purpose|vision|direction|who i want/i, ['star', 'intent'], null, 'What would the future you do about this today?'],
    [/proud|happy|grateful|excited|did it|win|finally|so good|amazing/i, ['proof'], null, 'What does this prove about who you’re becoming?']
  ];
  function noteHelp(text) {
    var t = String(text || ''), hit = NOTE_HELP.filter(function (x) { return x[0].test(t); })[0] || [null, ['blueprint'], null, 'What’s the feeling underneath this, and where do you notice it in your body?'];
    var links = [];
    hit[1].forEach(function (id) { var r = resource(id); if (r && resOpen(r) && links.length < 2) links.push(h('a', { class: 'bk-help-l', href: resHref(r) }, [emblem(r.id) || h('span', { text: '◆' }), h('span', { text: r.title })])); });
    if (hit[2]) { var f = findLesson(hit[2]); if (f && lessonOpen(f.l.id)) links.push(h('a', { class: 'bk-help-l', href: lessonHref(f.l) }, [h('span', { class: 'bk-help-play', 'aria-hidden': 'true', text: '▶' }), h('span', { text: f.l.title.replace(/^[^:]*:\s*/, '') })])); }
    return h('div', { class: 'bk-help' }, [h('span', { class: 'bk-help-k', text: '✨ This might help' }), h('p', { class: 'bk-help-q', text: hit[3] }), links.length ? h('div', { class: 'bk-help-ls' }, links) : null]);
  }
  function BookView(root) {
    var all = bookEntries();
    var count = function (k) { return all.filter(function (e) { return k === 'all' || e.kind === k || (k === 'proof' && e.kind === 'win'); }).length; };
    root.appendChild(pageHead(COACH ? 'Their story so far' : 'Your story so far', 'The Becoming Book', 'Started ' + startDate().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + all.length + ' pages'));
    var wrap = h('div', { class: 'bt-wrap bk' }, [COACH ? null : back('Home', '#Dashboard'), h('p', { class: 'bt-bk-about', text: COACH ? 'Exactly what ' + (COACH.name || 'they') + ' see' + (COACH.name ? 's' : '') + ' in their Becoming Book (read only).' : 'This is the story of who you’re becoming. Your reflections, finished lessons and activities, wins and proof, workouts and milestones all land here by themselves, dated, so you can look back and see how far you’ve come.' }), bookHero()]);
    // three views: the story (every page), the master calendar, and analytics
    var BKV = [['story', 'My story'], ['calendar', 'Calendar'], ['analytics', 'Analytics']], bv = bookState.view || 'story';
    wrap.appendChild(h('div', { class: 'bk-views', role: 'tablist', 'aria-label': 'Becoming Book' }, BKV.map(function (v) { var on = bv === v[0]; return h('button', { class: 'bk-v' + (on ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': on ? 'true' : 'false', text: v[1], onclick: function () { bookState.view = v[0]; var y = window.scrollY; APP.reload(); window.scrollTo(0, y); } }); })));
    if (bv !== 'story') {
      var vbox = h('div', { class: 'bk-vbox' }), redrawV = function () { vbox.innerHTML = ''; if (bv === 'calendar') bookCalendar(vbox, redrawV); else bookAnalytics(vbox, redrawV); };
      redrawV(); wrap.appendChild(vbox); root.appendChild(wrap); waves(root); return;
    }
    // calendar: symbols on the days she moved forward + win streaks
    var GLY = { milestone: '★', activity: '◆', journal: '✎', win: '✦', proof: '✓', vagal: '≈', energy: '⚡' };
    var byDay = {}; all.forEach(function (e) { if (!e.at) return; var k = dayKey(e.at); (byDay[k] = byDay[k] || {})[e.kind] = (byDay[k][e.kind] || 0) + 1; });
    var cal = h('section', { class: 'bk-cal', 'aria-label': 'Your progress calendar' });
    function drawCal() {
      cal.innerHTML = '';
      var st = winStreak(), now = new Date(T.now()), m0 = bookState.month || new Date(now.getFullYear(), now.getMonth(), 1).getTime(), md = new Date(m0);
      var go = function (n) { bookState.month = new Date(md.getFullYear(), md.getMonth() + n, 1).getTime(); drawCal(); };
      cal.appendChild(h('div', { class: 'bk-cal-top' }, [
        h('button', { class: 'bk-cal-nav', type: 'button', 'aria-label': 'Previous month', text: '‹', onclick: function () { go(-1); } }),
        h('b', { class: 'bk-cal-m', text: md.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' }) }),
        h('button', { class: 'bk-cal-nav', type: 'button', 'aria-label': 'Next month', text: '›', onclick: function () { go(1); } })
      ]));
      var vw = window.BT_VAGAL ? window.BT_VAGAL.streak() : { current: 0, best: 0 };
      cal.appendChild(h('div', { class: 'bk-streaks' }, [
        h('div', { class: 'bk-stk' + (st.current ? ' hot' : '') }, [h('b', { text: String(st.current) }), h('span', { text: 'day win streak' + (st.best > st.current ? ' · best ' + st.best : '') })]),
        h('div', { class: 'bk-stk' + (vw.current ? ' hot2' : '') }, [h('b', { text: String(vw.current) }), h('span', { text: 'day workout streak' + (vw.best > vw.current ? ' · best ' + vw.best : '') })]),
        h('div', { class: 'bk-stk' }, [h('b', { text: String(Object.keys(byDay).filter(function (k) { var p = k.split('-'); return +p[0] === md.getFullYear() && +p[1] === md.getMonth() + 1; }).length) }), h('span', { text: 'days you showed up this month' })])
      ]));
      var grid = h('div', { class: 'bk-grid', role: 'grid' });
      ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach(function (d) { grid.appendChild(h('span', { class: 'bk-dow', 'aria-hidden': 'true', text: d })); });
      var lead = (md.getDay() + 6) % 7, dim = new Date(md.getFullYear(), md.getMonth() + 1, 0).getDate();
      for (var i = 0; i < lead; i++) grid.appendChild(h('span', { class: 'bk-day blank' }));
      for (var d = 1; d <= dim; d++) {
        (function (d) {
          var t = new Date(md.getFullYear(), md.getMonth(), d).getTime(), k = wallKey(new Date(t)), has = byDay[k] || {}, kinds = Object.keys(has);
          var isToday = k === dayKey(Date.now()), sel = bookState.day === k;
          var label = new Date(t).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }) + (kinds.length ? ': ' + kinds.map(function (x) { return has[x] + ' ' + KINDS[x][0].toLowerCase(); }).join(', ') : '');
          var cell = h('button', { class: 'bk-day' + (kinds.length ? ' on' : '') + (has.win ? ' win' : '') + (isToday ? ' today' : '') + (sel ? ' sel' : ''), type: 'button', 'aria-label': label, 'aria-pressed': sel ? 'true' : 'false', disabled: t > Date.now() ? 'disabled' : null,
            onclick: function () { bookState.day = sel ? '' : k; drawCal(); draw(); if (!sel) setTimeout(function () { var dp = document.querySelector('.bk-daypanel'); if (dp) dp.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); } }, [h('span', { class: 'bk-dn', text: String(d) }),
            h('span', { class: 'bk-sy', 'aria-hidden': 'true' }, Object.keys(GLY).filter(function (x) { return has[x]; }).map(function (x) { return h('i', { class: 'k-' + x, style: '--kc:' + KINDS[x][1], text: GLY[x] }); }))]);
          grid.appendChild(cell);
        })(d);
      }
      cal.appendChild(grid);
      cal.appendChild(h('div', { class: 'bk-key', 'aria-label': 'Key' }, Object.keys(GLY).map(function (x) { return h('span', null, [h('i', { class: 'k-' + x, style: '--kc:' + KINDS[x][1], 'aria-hidden': 'true', text: GLY[x] }), KINDS[x][0]]); })));
      if (bookState.day) {
        var p = bookState.day.split('-'), dt = new Date(+p[0], p[1] - 1, +p[2]), mine = all.filter(function (e) { return e.at && dayKey(e.at) === bookState.day; });
        var panel = h('div', { class: 'bk-daypanel' }, [h('div', { class: 'bk-dp-top' }, [h('b', { text: dt.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }) }), h('button', { class: 'bk-cal-clear', type: 'button', text: '× Close', onclick: function () { bookState.day = ''; drawCal(); draw(); } })])]);
        if (mine.length) { panel.appendChild(h('span', { class: 'bk-dp-k', text: 'What you did' })); var dl = h('div', { class: 'bk-dp-list' }); mine.forEach(function (e) { dl.appendChild(card(e)); }); panel.appendChild(dl); }
        else panel.appendChild(h('p', { class: 'bk-dp-none', text: 'Nothing in your book for this day yet.' }));
        if (!COACH && window.BT_VAGAL && window.BT_VAGAL.workoutCard) panel.appendChild(window.BT_VAGAL.workoutCard(bookState.day, function () { setTimeout(function () { APP.reload(); }, 400); }));
        cal.appendChild(panel);
      }
    }
    drawCal();
    wrap.appendChild(cal);
    // add proof: the same card as on Home
    if (!COACH) wrap.appendChild(proofHome());
    // tabs + search
    var tabs = [['all', 'Everything'], ['proof', 'Proof portfolio'], ['win', 'Wins & joy'], ['journal', 'Reflections'], ['note', 'My notes'], ['vagal', 'Vagal tone'], ['energy', 'Energy'], ['activity', 'Activities'], ['milestone', 'Milestones']];
    var list = h('div', { class: 'bk-pages' });
    var search = h('input', { class: 'bt-in bk-search', type: 'search', id: 'bk-q', placeholder: 'Search your book', value: bookState.q, 'aria-label': 'Search your book' });
    var tabRow = h('div', { class: 'bk-tabs', role: 'tablist' }, tabs.map(function (t) {
      return h('button', { class: 'bk-tab' + (bookState.tab === t[0] ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': bookState.tab === t[0] ? 'true' : 'false', onclick: function () { bookState.tab = t[0]; tabRow.querySelectorAll('.bk-tab').forEach(function (b, i) { b.classList.toggle('on', tabs[i][0] === t[0]); }); draw(); } },
        [t[1], h('span', { class: 'bk-n', text: String(count(t[0])) })]);
    }));
    search.addEventListener('input', function () { bookState.q = search.value; draw(); });
    var RANGES = [['all', 'All time'], ['week', 'Last 7 days'], ['month', 'This month'], ['30', 'Last 30 days'], ['custom', 'Pick dates']];
    var rangeBox = h('div', { class: 'bk-range' });
    function drawRange() {
      rangeBox.innerHTML = '';
      rangeBox.appendChild(h('div', { class: 'bk-range-l', role: 'radiogroup', 'aria-label': 'Dates' }, RANGES.map(function (r) { var on = bookState.range === r[0]; return h('button', { class: 'bk-rg' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', text: r[1], onclick: function () { bookState.range = r[0]; drawRange(); draw(); } }); })));
      if (bookState.range === 'custom') {
        var f = h('input', { class: 'bt-in bk-date-in', type: 'date', value: bookState.from, 'aria-label': 'From' }), t = h('input', { class: 'bt-in bk-date-in', type: 'date', value: bookState.to, 'aria-label': 'To' });
        f.addEventListener('change', function () { bookState.from = f.value; draw(); }); t.addEventListener('change', function () { bookState.to = t.value; draw(); });
        rangeBox.appendChild(h('div', { class: 'bk-range-c' }, [h('label', null, ['From ', f]), h('label', null, ['To ', t])]));
      }
    }
    drawRange();
    if (!COACH) wrap.appendChild(notesBox({ book: true, onChange: function () { APP.reload(); } }));
    wrap.appendChild(tabRow); wrap.appendChild(rangeBox); wrap.appendChild(search); wrap.appendChild(list);
    function card(e) {
      if (e.kind === 'note' && e.note) { var nw = h('div', { class: 'bk-e note' }); var d0 = new Date(e.at); nw.appendChild(h('div', { class: 'bk-date' }, [h('b', { text: String(d0.getDate()) }), h('span', { text: d0.toLocaleDateString('en-AU', { weekday: 'short' }) })])); nw.appendChild(stickyNote(e.note, function () { APP.reload(); }, true)); if (!COACH && tx(e.note.text)) { try { var hp = noteHelp((e.note.title || '') + ' ' + e.note.text); hp.classList.add('in-note'); nw.appendChild(hp); } catch (x) {} } return nw; }
      var k = KINDS[e.kind];
      var c = h('article', { class: 'bk-e ' + e.kind, style: '--kc:' + k[1] });
      var d = e.at ? new Date(e.at) : null;
      c.appendChild(h('div', { class: 'bk-date' }, d ? [h('b', { text: String(d.getDate()) }), h('span', { text: d.toLocaleDateString('en-AU', { weekday: 'short' }) })] : [h('span', { text: 'Earlier' })]));
      var body = h('div', { class: 'bk-body' }, [h('span', { class: 'bk-tag' }, [icon(k[2]), e.kind === 'win' ? (SPARK[e.spark] || SPARK.win)[0] : (e.tag || k[0])]), h('b', { class: 'bk-t', text: e.title }), e.sub ? h('span', { class: 'bk-sub', text: e.sub }) : null]);
      if (e.kind === 'change') {
        body.appendChild(h('div', { class: 'bk-bn' }, [
          h('div', { class: 'bk-before' }, [h('span', { text: 'Before · ' + new Date(e.beforeAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) }), h('p', { text: e.before })]),
          h('div', { class: 'bk-now' }, [h('span', { text: 'Now' }), h('p', { text: e.text })])
        ]));
      } else if (e.badges) {
        body.appendChild(h('div', { class: 'bk-badges', role: 'list', 'aria-label': 'What you did' }, e.badges.map(function (b) {
          var ic = b.id === 'water' ? h('span', { class: 'bk-bdg-em txt', text: '💧' }) : b.id === 'win' ? h('span', { class: 'bk-bdg-em txt', text: '✦' }) : h('span', { class: 'bk-bdg-em' }, [emblem(b.id)]);
          return h('span', { class: 'bk-bdg ' + b.id, role: 'listitem', title: b.name + (b.detail ? ': ' + b.detail : '') }, [ic, h('b', { text: b.name }), b.detail ? h('span', { text: b.detail }) : null]);
        })));
      } else if (e.text && e.kind !== 'activity') body.appendChild(h('p', { class: 'bk-text', text: e.text }));
      else if (e.text) body.appendChild(h('span', { class: 'bk-sub', text: e.text }));
      if (e.img && e.item) body.appendChild(h('button', { class: 'bk-shotbtn', type: 'button', 'aria-label': 'Open ' + e.title, onclick: function () { window.BT_SAVES.open(e.item, function () { APP.reload(); }); } }, [h('img', { class: 'bk-shot', src: e.img, alt: e.title + ', as saved' })]));
      else if (e.img) body.appendChild(h('img', { class: 'bk-img', src: e.img, alt: '' }));
      if (e.boxMap) { try { var bmc = boxMapCard('book'); if (bmc) body.appendChild(bmc); } catch (x) {} }
      if (e.item) body.appendChild(h('button', { class: 'bk-open', type: 'button', text: 'Open it →', onclick: function () { window.BT_SAVES.open(e.item, function () { APP.reload(); }); } }));
      if (e.href) body.appendChild(h('a', { class: 'bk-open', href: e.href, text: 'Open it →' }));
      if (!COACH && e.kind === 'journal' && e.key) { var eb = h('button', { class: 'bk-open', type: 'button', text: 'Edit ✎', onclick: function () { eb.replaceWith(journalEditor(e.key, e.text, function (cancel) { if (cancel) draw(); else APP.reload(); })); } }); body.appendChild(eb); }
      if (!COACH && (e.kind === 'win' || e.kind === 'proof')) { var del = h('button', { class: 'bk-del', type: 'button', text: 'Remove', onclick: function () { if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Tap again to remove'; return; } removeEvidence(e.id); APP.reload(); } }); body.appendChild(del); }
      if (e.res) { var lg = h('span', { class: 'bk-logo', title: (resource(e.res) || {}).title || '' }, [emblem(e.res)]); c.classList.add('has-logo'); body.appendChild(lg); }
      if (e.href && e.kind === 'vagal') c.classList.add('vagal');
      c.appendChild(body);
      return c;
    }
    function draw() {
      list.innerHTML = '';
      var q = tx(bookState.q).toLowerCase();
      var rf = 0, rt = Infinity, n0 = T.today();
      if (bookState.range === 'week') rf = n0.getTime() - 6 * DAY; else if (bookState.range === 'month') rf = new Date(n0.getFullYear(), n0.getMonth(), 1).getTime(); else if (bookState.range === '30') rf = n0.getTime() - 29 * DAY;
      else if (bookState.range === 'custom') { if (bookState.from) rf = new Date(bookState.from + 'T00:00:00').getTime(); if (bookState.to) rt = new Date(bookState.to + 'T23:59:59').getTime(); }
      var items = all.filter(function (e) { return (bookState.range === 'all' || (e.at && e.at >= rf && e.at <= rt)) && (bookState.tab === 'all' || e.kind === bookState.tab || (bookState.tab === 'proof' && e.kind === 'win') || (bookState.day && false)) && true && (!q || [e.title, e.text, e.sub, e.before].join(' ').toLowerCase().indexOf(q) >= 0); });
      if (bookState.tab === 'journal' && !q && !bookState.day) { var wp = waitingPrompts(); if (wp.length) { var wbox = h('section', { class: 'bk-wait' }, [h('h2', { class: 'bk-month', text: 'Waiting for you' }), h('p', { class: 'bk-sub', text: 'Prompts from lessons you’ve opened. Answer here or under the video, they stay in sync.' })]); wp.slice(0, 3).forEach(function (w) { wbox.appendChild(h('article', { class: 'bk-e journal bk-w', style: '--kc:#FFF4EE' }, [h('div', { class: 'bk-body' }, [h('span', { class: 'bk-sub', text: w.lesson.title }), h('b', { class: 'bk-t', text: w.q }), journalEditor(w.key, '', function () { APP.reload(); })])])); }); if (wp.length > 3) wbox.appendChild(h('p', { class: 'bk-sub', text: '+ ' + (wp.length - 3) + ' more waiting' })); list.appendChild(wbox); } }
      if (!items.length) { if (bookState.tab === 'journal' && list.querySelector('.bk-wait')) return; list.appendChild(h('p', { class: 'bk-empty', text: q ? 'Nothing matches that yet.' : bookState.tab === 'change' ? 'When you go back and rewrite a notebook entry, the old and new versions show up here side by side.' : 'This part of your book is still blank. It fills up as you go.' })); return; }
      var month = '';
      items.forEach(function (e, i) {
        var m = e.at ? new Date(e.at).toLocaleDateString('en-AU', { month: 'long', year: 'numeric' }) : 'Earlier';
        if (m !== month) { month = m; list.appendChild(h('h2', { class: 'bk-month', text: m })); }
        var c = card(e); c.style.animationDelay = Math.min(i, 12) * 40 + 'ms'; list.appendChild(c);
      });
    }
    draw();
    root.appendChild(wrap); waves(root);
  }

  /* ---------------- first sign-in: the welcome series (name, email, phone, country, timezone, photo) ---------------- */
  var CC = 'AF AX AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BA BW BR BN BG BF BI KH CM CA CV KY CF TD CL CN CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NC NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RE RO RU RW WS SM SA SN RS SC SL SG SK SI SB SO ZA ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VE VN VI YE ZM ZW'.split(' ');
  var CZ = {
    AU: 'Australia/Sydney Australia/Melbourne Australia/Brisbane Australia/Adelaide Australia/Darwin Australia/Perth Australia/Hobart Australia/Broken_Hill Australia/Lord_Howe Australia/Eucla',
    NZ: 'Pacific/Auckland Pacific/Chatham', GB: 'Europe/London', IE: 'Europe/Dublin',
    US: 'America/New_York America/Chicago America/Denver America/Phoenix America/Los_Angeles America/Anchorage Pacific/Honolulu America/Detroit America/Boise',
    CA: 'America/Toronto America/Vancouver America/Edmonton America/Winnipeg America/Regina America/Halifax America/St_Johns',
    ZA: 'Africa/Johannesburg', SG: 'Asia/Singapore', IN: 'Asia/Kolkata', PH: 'Asia/Manila', ID: 'Asia/Jakarta Asia/Makassar Asia/Jayapura', MY: 'Asia/Kuala_Lumpur', HK: 'Asia/Hong_Kong',
    JP: 'Asia/Tokyo', KR: 'Asia/Seoul', CN: 'Asia/Shanghai', TH: 'Asia/Bangkok', VN: 'Asia/Ho_Chi_Minh', AE: 'Asia/Dubai', IL: 'Asia/Jerusalem', FJ: 'Pacific/Fiji',
    DE: 'Europe/Berlin', FR: 'Europe/Paris', NL: 'Europe/Amsterdam', BE: 'Europe/Brussels', ES: 'Europe/Madrid Atlantic/Canary', PT: 'Europe/Lisbon Atlantic/Azores', IT: 'Europe/Rome', CH: 'Europe/Zurich', AT: 'Europe/Vienna',
    SE: 'Europe/Stockholm', NO: 'Europe/Oslo', DK: 'Europe/Copenhagen', FI: 'Europe/Helsinki', PL: 'Europe/Warsaw', GR: 'Europe/Athens',
    MX: 'America/Mexico_City America/Cancun America/Tijuana America/Monterrey', BR: 'America/Sao_Paulo America/Manaus America/Fortaleza America/Recife', AR: 'America/Argentina/Buenos_Aires',
    NG: 'Africa/Lagos', KE: 'Africa/Nairobi'
  };
  function allZones() { try { return Intl.supportedValuesOf('timeZone'); } catch (e) { return [].concat.apply([], Object.keys(CZ).map(function (k) { return CZ[k].split(' '); })); } }
  function countryName(c) { try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(c) || c; } catch (e) { return c; } }
  function countryForZone(z) { var hit = ''; Object.keys(CZ).forEach(function (c) { if (!hit && CZ[c].split(' ').indexOf(z) >= 0) hit = c; }); return hit; }
  function zoneLabel(z) {
    var city = z.split('/').pop().replace(/_/g, ' '), off = '';
    try { off = new Intl.DateTimeFormat('en-AU', { timeZone: z, timeZoneName: 'shortOffset' }).formatToParts(new Date()).filter(function (p) { return p.type === 'timeZoneName'; })[0].value.replace('GMT', 'UTC'); } catch (e) {}
    return city + (off ? ' (' + (off === 'UTC' ? 'UTC+0' : off) + ')' : '');
  }
  function zoneNow(z) { try { return new Date().toLocaleString('en-AU', { timeZone: z, weekday: 'long', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } }
  function needsWelcome() {
    if (!APP || !APP.state || !APP.state.user || APP.state.viewAs || (window.BT_DEMO && window.BT_DEMO.tour)) return false;
    if (APP.state.profile && APP.state.profile.is_admin && !playground()) return false;
    return !profileData().onboarded;
  }
  /* ---------------- coaching agreement: signed in the app before anything else opens ---------------- */
  function needsContract() {
    var c = APP && APP.state && APP.state.contract; if (APP && APP.state && APP.state.tier === 'private' && !(rd(K.one) || {}).homeSaved) return false;
    if (!APP || !APP.state || APP.state.viewAs || (window.BT_DEMO && window.BT_DEMO.tour) || (APP.state.isAdmin && !playground())) return false;
    if (c && c.status === 'sent') return true;
    // 1:1 clients can't go any further until their agreement is signed: if Sav hasn't sent it yet, they wait on the "on its way" page
    return APP.state.tier === 'private' && !(c && c.status === 'signed');
  }
  // check for a newly sent agreement (Sav may send it after they've opened the app)
  var ctChecked = 0;
  function refreshContract(force) {
    var S = APP && APP.state, sb = APP && APP.sb && APP.sb();
    if (!sb || !S || !S.user || S.viewAs || S.trial || S.tier !== 'private' || (S.contract && S.contract.status === 'signed')) return;
    if (!force && Date.now() - ctChecked < 45000) return; ctChecked = Date.now();
    sb.from('contracts').select('*').eq('user_id', S.user.id).maybeSingle().then(function (r) {
      var c = r && !r.error ? r.data : null, was = S.contract ? S.contract.status : 'none';
      if ((c ? c.status : 'none') === was) return;
      S.contract = c; if (needsContract() && !/^#Contract/.test(location.hash)) location.hash = '#Contract'; else if (/^#Contract/.test(location.hash)) location.reload();
    }, function () {});
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') refreshContract(true); });
  // save the signed agreement as a real PDF file. (Printing doesn't work inside the home-screen app on iPhone,
  // so we draw it to a PDF here and hand it to the phone's Share sheet: Save to Files, email, etc.)
  function loadScript(src) { return new Promise(function (res, rej) { if (document.querySelector('script[src="' + src + '"]')) { res(); return; } var sc = document.createElement('script'); sc.src = src; sc.onload = function () { res(); }; sc.onerror = rej; document.head.appendChild(sc); }); }
  function contractPdf(ct) {
    var C = window.BT_CONTRACT; if (!C || !ct || !ct.signed) return;
    var nm = (ct.signed.client && (ct.signed.client.signedName || ct.signed.client.name)) || '';
    var file = 'Breakthrough coaching agreement' + (nm ? ' - ' + nm.replace(/[^\w .-]/g, '') : '') + '.pdf';
    var signedLine = 'Signed ' + new Date(ct.signed_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) + (nm ? ' by ' + nm : '');
    var cover = h('div', { class: 'bt-pdf-wait', role: 'status' }, [h('div', { class: 'bt-party-card bt-vdone-card' }, [h('span', { class: 'bt-vdone-ic', 'aria-hidden': 'true', text: '📄' }), h('h2', { text: 'Making your PDF…' }), h('p', { text: 'This takes a few seconds.' })])]);
    var box = h('div', { class: 'bt-pdf-ct' });
    box.appendChild(C.render(ct.signed.terms, ct.signed.client, { signed: { client: ct.signed.client, signed_at: ct.signed_at } }).node);
    document.body.appendChild(box); document.body.appendChild(cover);
    var done = function () { if (box.parentNode) box.remove(); if (cover.parentNode) cover.remove(); };
    // read the agreement as simple blocks: headings, "label: value" rows, ticked commitments, paragraphs
    var blocks = [];
    var tx2 = function (el) { return String(el.textContent || '').replace(/\s+/g, ' ').trim(); };
    (function walk(el) {
      Array.prototype.forEach.call(el.children, function (c) {
        var tag = c.tagName, cls = c.className && c.className.baseVal == null ? String(c.className) : '';
        if (/^(BUTTON|INPUT|SVG|IMG|SCRIPT|STYLE|SELECT|TEXTAREA)$/i.test(tag) || c.hidden || getComputedStyle(c).display === 'none') return;
        if (/^H1$/.test(tag)) { blocks.push({ t: 'h1', s: tx2(c) }); return; }
        if (/^H2$/.test(tag)) { blocks.push({ t: 'h2', s: tx2(c) }); return; }
        if (/^H[3-6]$/.test(tag)) { blocks.push({ t: 'h3', s: tx2(c) }); return; }
        if (/\b(ct-row|ct-f)\b/.test(cls) && c.children.length >= 2) { blocks.push({ t: 'kv', k: tx2(c.children[0]), v: tx2(c.children[c.children.length - 1]) }); return; }
        if (/\bct-opt\b/.test(cls)) { var ob = c.querySelector('b'), od = ob && ob.nextElementSibling, on0 = /\bon\b/.test(cls); blocks.push({ t: 'li', s: (on0 ? '[x] ' : '[  ] ') + (ob ? tx2(ob) : '') + (on0 && od ? ': ' + tx2(od) : '') }); return; }
        if (/\bct-note\b/.test(cls)) { blocks.push({ t: 'li', s: (/\bon\b/.test(cls) || (c.querySelector('input') || {}).checked ? '[x] ' : '[  ] ') + tx2(c).replace(/^✓\s*/, '') }); return; }
        if (/^(P|LI|DT|DD|LABEL|BLOCKQUOTE)$/.test(tag)) { var s0 = tx2(c); if (s0) blocks.push({ t: tag === 'LI' ? 'li' : 'p', s: s0, sub: /\bct-(sub|k)\b/.test(cls) }); return; }
        if (c.children.length) walk(c); else { var s1 = tx2(c); if (s1) blocks.push({ t: 'p', s: s1 }); }
      });
    })(box);
    var base = window.BT_DEMO ? 'js/vendor/' : '/js/vendor/';
    loadScript(base + 'pdf-lib.min.js').then(function () {
      var L = window.PDFLib, docP = L.PDFDocument.create();
      return docP.then(function (doc) {
        return Promise.all([doc.embedFont(L.StandardFonts.Helvetica), doc.embedFont(L.StandardFonts.HelveticaBold), doc.embedFont(L.StandardFonts.TimesRomanBold), doc.embedFont(L.StandardFonts.HelveticaOblique)]).then(function (F) {
          var reg = F[0], bold = F[1], serif = F[2], ital = F[3], W = 595.28, H = 841.89, M = 50, CW = W - M * 2;
          var MAROON = L.rgb(0.306, 0.047, 0.031), RED = L.rgb(0.659, 0.137, 0.122), INK = L.rgb(0.12, 0.08, 0.07), MUTED = L.rgb(0.42, 0.35, 0.34);
          var safe = function (t) { return String(t || '').replace(/[✓✔]\s*/g, '').replace(/[^\x20-\x7E\xA0-\xFF‘’“”–—•…€™]/g, ''); };
          var page, y, n = 0;
          function newPage() { page = doc.addPage([W, H]); n++; y = H - M;
            page.drawText('Colour Me Neurospicy', { x: M, y: H - 30, size: 9, font: bold, color: RED });
            page.drawText(safe(signedLine), { x: W - M - reg.widthOfTextAtSize(safe(signedLine), 8), y: H - 30, size: 8, font: reg, color: MUTED });
            y = H - M - 10; }
          function wrap(text, font, size, width) { var words = safe(text).split(' '), lines = [], cur = ''; words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (font.widthOfTextAtSize(t, size) > width && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines; }
          function write(text, o) { var size = o.size || 10, lh = size * (o.lh || 1.45), lines = wrap(text, o.font || reg, size, CW - (o.indent || 0));
            if (o.before) y -= o.before; if (y - lh < M) newPage();
            lines.forEach(function (ln) { if (y - lh < M) newPage(); page.drawText(ln, { x: M + (o.indent || 0), y: y - size, size: size, font: o.font || reg, color: o.color || INK }); y -= lh; });
            if (o.after) y -= o.after; }
          newPage();
          blocks.forEach(function (b) {
            if (b.t === 'h1') write(b.s, { font: serif, size: 20, color: MAROON, after: 6 });
            else if (b.t === 'h2') write(b.s, { font: serif, size: 14, color: MAROON, before: 10, after: 2 });
            else if (b.t === 'h3') write(b.s, { font: bold, size: 10.5, before: 6 });
            else if (b.t === 'kv') { write(b.k + ':', { font: bold, size: 9.5, color: MUTED, before: 2 }); write(b.v, { size: 10, indent: 10 }); }
            else if (b.t === 'li') write(b.s, { size: 10, indent: 6, before: 2 });
            else write(b.s, { size: b.sub ? 9 : 10, font: b.sub ? ital : reg, color: b.sub ? MUTED : INK, before: 3 });
          });
          write(signedLine + '. Signed electronically in the Breakthrough app.', { font: bold, size: 10, color: RED, before: 14 });
          doc.getPages().forEach(function (pg, i) { var t = 'Page ' + (i + 1) + ' of ' + n; pg.drawText(t, { x: W / 2 - reg.widthOfTextAtSize(t, 8) / 2, y: 24, size: 8, font: reg, color: MUTED }); });
          doc.setTitle('Breakthrough coaching agreement' + (nm ? ' - ' + nm : '')); doc.setAuthor('Colour Me Neurospicy');
          return doc.save();
        });
      });
    }).then(function (bytes) {
      done();
      var blob = new Blob([bytes], { type: 'application/pdf' });
      var f = null; try { f = new File([blob], file, { type: 'application/pdf' }); } catch (e) {}
      var canShare = !!(f && navigator.canShare && navigator.canShare({ files: [f] }));
      var url = URL.createObjectURL(blob);
      var close = function () { var x = document.getElementById('bt-pdf-ready'); if (x) x.remove(); };
      document.body.appendChild(h('div', { id: 'bt-pdf-ready', class: 'bt-party', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Your PDF is ready' }, [h('div', { class: 'bt-party-card bt-vdone-card' }, [
        h('button', { class: 'bt-vdone-x', type: 'button', 'aria-label': 'Close', text: '✕', onclick: close }),
        h('span', { class: 'bt-vdone-ic', 'aria-hidden': 'true', text: '📄' }), h('h2', { text: 'Your PDF is ready' }),
        h('p', { text: 'Save it to your Files, email it to yourself, or keep it wherever you like. A copy also stays in your profile.' }),
        h('div', { class: 'bt-row bt-nbn-btns' }, [
          canShare ? h('button', { class: 'bt-btn lime', type: 'button', text: 'Save or share the PDF', onclick: function () { navigator.share({ files: [f], title: 'My coaching agreement' }).then(close, function () {}); } }) : null,
          h('a', { class: 'bt-btn ' + (canShare ? 'ghost' : 'lime'), href: url, download: file, target: '_blank', rel: 'noopener', text: canShare ? 'Open the PDF' : 'Download the PDF', onclick: function () { setTimeout(close, 400); } })
        ])
      ])]));
    }).catch(function () { done(); contractPrint(ct); });
  }
  // old way, kept as a fallback (computers): the device's print sheet, "Save as PDF"
  function contractPrint(ct) {
    var C = window.BT_CONTRACT; if (!C || !ct || !ct.signed) return;
    var old = document.querySelector('.bt-print-ct'); if (old) old.remove();
    var nm = (ct.signed.client && (ct.signed.client.signedName || ct.signed.client.name)) || '';
    var box = h('div', { class: 'bt-print-ct' }, [
      h('p', { class: 'bt-print-k', text: 'Signed ' + new Date(ct.signed_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) + (nm ? ' by ' + nm : '') })
    ]);
    box.appendChild(C.render(ct.signed.terms, ct.signed.client, { signed: { client: ct.signed.client, signed_at: ct.signed_at } }).node);
    document.body.appendChild(box);
    var title = document.title; document.title = 'Breakthrough coaching agreement' + (nm ? ' - ' + nm : '');
    document.body.classList.add('bt-printing');
    var fin = function () { document.body.classList.remove('bt-printing'); document.title = title; box.remove(); window.removeEventListener('afterprint', fin); };
    window.addEventListener('afterprint', fin);
    setTimeout(function () { try { window.print(); } catch (e) { fin(); } }, 60);
  }
  function pdfBtn(ct, cls) { return h('button', { class: 'bt-btn ' + (cls || '') + ' bt-ct-pdf', type: 'button', text: '⬇ Download as PDF', onclick: function () { contractPdf(ct); } }); }
  function ContractView(root) {
    var C = window.BT_CONTRACT, ct = APP.state.contract, S = APP.state, sb = APP.sb();
    document.body.classList.toggle('bt-welcoming', needsContract());
    if (!C || !ct || ct.status === 'draft') {
      if (S.tier === 'private' && !S.viewAs) {
        refreshContract(true);
        // let Sav know (once) that this client is waiting for their agreement
        try { var pw = profileData(); if (!pw.ctPinged && window.BT_NOTIFY && !S.trial) { pw.ctPinged = Date.now(); wr(K.prof, pw); window.BT_NOTIFY('waiting'); } } catch (e) {}
        var poll = setInterval(function () { if (!document.body.contains(root)) { clearInterval(poll); return; } refreshContract(true); }, 20000);
        root.appendChild(h('div', { class: 'bt-wrap bt-ct' }, [h('section', { class: 'bt-card2 bt-wel-card' }, [
          h('p', { class: 'bt-wel-k', text: 'Step 2 · your agreement' }),
          h('h1', { class: 'bt-wel-h', text: 'Your agreement is on its way' }),
          h('p', { class: 'bt-sub', text: 'Sav is putting the finishing touches on your coaching agreement. It pops up right here as soon as she sends it, usually within a day. Once you’ve signed it, everything opens up.' }),
          h('p', { class: 'bt-sub', text: 'I’ve let Sav know you’re ready. You can close the app: it’ll be waiting for you next time you open it.' }),
          h('div', { class: 'bt-row' }, [
            h('button', { class: 'bt-btn lime', type: 'button', text: 'Check again', onclick: function (e) { e.currentTarget.textContent = 'Checking…'; refreshContract(true); var b = e.currentTarget; setTimeout(function () { b.textContent = 'Check again'; APP.toast('Not here yet. It’ll pop up as soon as Sav sends it.'); }, 2500); } }),
            h('a', { class: 'bt-btn ghost', href: 'https://wa.me/' + String((APP.viewProps('OneOnOne.dc.html') || {}).whatsappNumber || '+61 438 400 622').replace(/[^0-9]/g, ''), target: '_blank', rel: 'noopener', text: 'Message Sav' })
          ])
        ])]));
        return;
      }
      root.appendChild(h('div', { class: 'bt-wrap' }, [h('p', { class: 'bt-sub', text: 'There’s no agreement on your account yet.' }), back('Home', '#Dashboard')])); return;
    }
    var wrap = h('div', { class: 'bt-wrap bt-ct' }); root.appendChild(wrap);
    if (ct.status === 'signed' && ct.signed) {
      wrap.appendChild(back('My profile', '#Profile'));
      wrap.appendChild(h('div', { class: 'bt-ct-badge' }, [h('span', { 'aria-hidden': 'true', text: '✓' }), h('div', null, [h('b', { text: 'Signed' }), h('span', { text: 'You signed this on ' + new Date(ct.signed_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) + '. This copy is saved to your account.' })])]));
      wrap.appendChild(h('div', { class: 'bt-ct-pdfrow' }, [pdfBtn(ct)]));
      wrap.appendChild(C.render(ct.signed.terms, ct.signed.client, { signed: ct.signed ? { client: ct.signed.client, signed_at: ct.signed_at } : null }).node);
      wrap.appendChild(h('div', { class: 'bt-ct-pdfrow' }, [pdfBtn(ct)]));
      return;
    }
    var prof = S.profile || {}, pd = profileData();
    wrap.appendChild(h('div', { class: 'bt-ct-intro' }, [
      h('p', { class: 'bt-wel-k', text: 'One last step before you dive in' }),
      h('h1', { class: 'bt-wel-h', text: 'Your coaching agreement' }),
      h('p', { class: 'bt-sub', text: 'Sav has filled in your package, so check it looks right and add your address. Then tick the coaching commitments, read the terms, choose your marketing preference and sign. Questions? Message Sav before you sign.' })
    ]));
    var doc = C.render(ct.terms, { name: prof.full_name || '', email: prof.email || '', phone: pd.phone || '', address: '' }, { form: true });
    wrap.appendChild(doc.node);
    var sigName = h('input', { class: 'bt-in', id: 'ct-signame', autocomplete: 'name', placeholder: 'Type your full name' });
    var agree = h('input', { type: 'checkbox', id: 'ct-agree' });
    var msg = h('p', { class: 'bt-msg', role: 'status' });
    var btn = h('button', { class: 'bt-btn lime bt-ct-go', type: 'button', text: 'I agree & sign', onclick: function (e) {
      var v = doc.read(), need = [['name', 'your name'], ['email', 'your email'], ['phone', 'your phone'], ['address', 'your address']].filter(function (x) { return !v[x[0]]; });
      if (need.length) { msg.textContent = 'Pop in ' + need.map(function (x) { return x[1]; }).join(', ') + ' at the top first.'; doc.focus(need[0][0]); return; }
      if (!v.notesAgreed) { msg.textContent = 'Tick ' + (v.notesLeft === 1 ? 'the last box' : 'all ' + v.notesLeft + ' boxes') + ' under “To get the most out of coaching” first.'; doc.focusNotes(); return; }
      if (!v.termsAgreed) { msg.textContent = 'Tick that you’ve read and agree to the terms and conditions.'; doc.focusTerms(); return; }
      if (!tx(sigName.value)) { msg.textContent = 'Type your full name to sign.'; sigName.focus(); return; }
      if (!agree.checked) { msg.textContent = 'Tick the box to say you agree.'; agree.focus(); return; }
      delete v.notesLeft; var sig = Object.assign({}, v, { signedName: tx(sigName.value), agreed: doc.agreeText, tz: (window.BT_TIME && BT_TIME.tz()) || '', ua: navigator.userAgent.slice(0, 160) });
      btn.disabled = true; btn.textContent = 'Signing…';
      // never leave them stuck on "Signing…": give the save 20 seconds, then let them try again
      var call = sb && !APP.state.trial ? sb.rpc('sign_my_contract', { sig: sig }) : Promise.resolve({ data: new Date().toISOString() });
      var slow = new Promise(function (res) { setTimeout(function () { res({ error: { message: 'it’s taking too long. Check your internet and tap again.', slow: true } }); }, 20000); });
      Promise.race([call, slow]).then(function (r) {
        if (r && r.error) {
          // already signed (e.g. the first tap went through but the screen didn't update)? treat it as done
          if (/No agreement waiting/i.test(r.error.message || '')) { refreshContract(true); setTimeout(function () { location.reload(); }, 1500); msg.textContent = 'Checking your agreement…'; return; }
          btn.disabled = false; btn.textContent = 'I agree & sign'; msg.textContent = 'That didn’t go through: ' + (r.error.message || 'try again in a minute.'); return;
        }
        var at = (r && r.data) || new Date().toISOString();
        S.contract = Object.assign({}, ct, { status: 'signed', signed_at: at, signed: { client: sig, terms: ct.terms } });
        if (window.BT_NOTIFY && !APP.state.trial) BT_NOTIFY('signed');
        if (pd.phone !== v.phone) { var d = profileData(); d.phone = v.phone; wr(K.prof, d); }
        try { sparkleBurst(btn); } catch (x) {} document.body.classList.remove('bt-welcoming');
        wrap.innerHTML = '';
        wrap.appendChild(h('section', { class: 'bt-card2 bt-wel-card bt-ct-done' }, [
          h('span', { class: 'bt-wel-art done', 'aria-hidden': 'true' }, [h('span', { class: 'bt-wel-spark', text: '✓' })]),
          h('p', { class: 'bt-wel-k', text: 'Signed and saved' }),
          h('h1', { class: 'bt-wel-h', text: 'Welcome to Breakthrough.' }),
          h('p', { class: 'bt-sub', text: 'Your signed agreement is saved to your account.' }),
          h('button', { class: 'bt-btn lime', type: 'button', text: APP.state.tier === 'private' ? 'Next step →' : 'Let’s do this →', onclick: function () { goHref('#Dashboard'); } }),
          h('div', { class: 'bt-ct-keep' }, [
            h('p', { class: 'bt-ct-keep-h', text: 'Want your own copy?' }),
            pdfBtn(S.contract),
            h('p', { class: 'bt-sub small', text: 'It saves as a PDF you can keep in your Files or email to yourself. A copy has also been added to your profile automatically, so you can view it in the app any time you like.' })
          ])
        ]));
        window.scrollTo(0, 0);
      }).catch(function () { btn.disabled = false; btn.textContent = 'I agree & sign'; msg.textContent = 'That didn’t go through. Check your internet and tap again.'; });
    } });
    wrap.appendChild(h('section', { class: 'bt-card2 bt-ct-sign' }, [
      h('h2', { text: 'Sign' }),
      h('label', { class: 'bt-f' }, [h('span', { text: 'Type your full name as your signature' }), sigName]),
      h('label', { class: 'bt-ct-check', for: 'ct-agree' }, [agree, h('span', { text: doc.agreeText })]),
      msg, btn,
      h('p', { class: 'bt-sub small', text: 'Tapping “I agree & sign” signs this agreement electronically. Your name, the date and time are saved with a copy of these exact terms.' })
    ]));
  }
  function paceNote() {
    if (!isSelf() || peek()) return 'Go at your own pace. Each lesson unlocks as soon as you finish the one before it.';
    return 'Each lesson unlocks as soon as you finish the one before it. New weeks open as they’re released, and you’ll get a notification and an email when your next one does.';
  }
  // the save-the-app step is shared with 1:1: make its words fit self-paced
  function selfWords(el) {
    if (!isSelf() || !el) return;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) n.nodeValue = n.nodeValue.replace(/our 1:1 time together/g, 'your Breakthrough course').replace(/My 1:1 Breakthrough/g, 'Breakthrough').replace(/\b1:1 Breakthrough\b/g, 'Breakthrough');
  }
  function isSelf() { return !!(APP && APP.state && APP.state.tier !== 'private'); }
  function startedBefore() { var p = prog(); return Object.keys(p.done).some(function (id) { return INTRO.indexOf(id) < 0; }); } // self-paced clients from before this flow
  function needsStart() {
    if (!APP || !APP.state || APP.state.viewAs || (window.BT_DEMO && window.BT_DEMO.tour)) return false;
    if (APP.state.isAdmin && !playground()) return false;
    var o = rd(K.one) || {};
    if (isSelf()) return !o.homeSaved && !profileData().startDone && !startedBefore();
    return !(o.homeSaved && o.wa && (testsDone() || profileData().startDone));
  }
  // open or download a saved file (a data: URL). Browsers block opening data: links directly, so it goes through a Blob first.
  function fileBlobUrl(u) { var m = /^data:([^;,]+)(;base64)?,(.*)$/.exec(u || ''); if (!m) return ''; var raw = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), n = raw.length, a = new Uint8Array(n); for (var i = 0; i < n; i++) a[i] = raw.charCodeAt(i); return URL.createObjectURL(new Blob([a], { type: m[1] })); }
  function fileOpen(u) { var b = fileBlobUrl(u); if (!b) return; var w = window.open(b, '_blank'); if (!w) location.href = b; }
  function fileSave(u, name) { var b = fileBlobUrl(u); if (!b) return; var ext = /^data:application\/pdf/.test(u) ? '.pdf' : /^data:image\/png/.test(u) ? '.png' : '.jpg'; name = String(name || 'file').replace(/\.(pdf|png|jpe?g)$/i, '') + ext; var a = document.createElement('a'); a.href = b; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(b); }, 4000); }
  function fileBtns(u, name, hh) { return hh('div', { class: 'bt-filebtns' }, [hh('button', { class: 'bt-btn ghost sm', type: 'button', text: /^data:application\/pdf/.test(u) ? '📄 View PDF' : '🔍 View full size', onclick: function () { fileOpen(u); } }), hh('button', { class: 'bt-btn ghost sm', type: 'button', text: '⬇ Download', onclick: function () { fileSave(u, name); } })]); }
  function testsDone() { var o = rd(K.one) || {}, rep = rd(K.rep); return !!(((rep && rep.ranks) || o.repDone || o.repImg) && o.hd && o.disc); }
  function contractStepDone() { var c = APP.state.contract; return !!(c && c.status === 'signed'); }
  var INTRO = ['i1', 'i3', 'i2'];
  function introDone() { var p = prog(); return INTRO.every(function (id) { return p.done[id] || !findLesson(id); }); }
  // 1:1: after the start steps, only the Course (intro lessons) is open until the intro is done
  function introStage() {
    if (!APP || !APP.state || APP.state.viewAs || (window.BT_DEMO && window.BT_DEMO.tour)) return false;
    if (APP.state.isAdmin && !playground()) return false;
    if (isSelf() && startedBefore()) return false;
    return !needsStart() && !introDone();
  }
  function introAllowed(route) { route = String(route || ''); return /^(Course|Setup|Intentions|ActDone|Back|Profile|NextTest|RepTest)/.test(route) || INTRO.some(function (id) { return route === 'Lesson-' + id; }); }
  function StartView(root) {
    var first = tx((APP.state.profile || {}).full_name).split(' ')[0];
    // the same welcome banner as Home inside the app
    root.appendChild(h('div', { class: 'bt-hero1' }, [
      h('div', { class: 'bt-hero1-img' }, [h('img', { src: (window.BT_DEMO ? '' : '/') + 'img/sav/jump.jpg', alt: '' }), h('span', { class: 'bt-hero1-chip' }, [h('span', { 'aria-hidden': 'true', text: '✦ ' }), 'Breakthrough']), h('span', { class: 'bt-hero1-tag', text: APP.tierLabel ? APP.tierLabel() : '1:1 client' }),
        h('div', { class: 'bt-hero1-t' }, [h('span', { class: 'bt-hero1-k', text: 'Your Breakthrough Companion' }), h('h1', { text: first ? 'Welcome, ' + first.charAt(0).toUpperCase() + first.slice(1) + '.' : 'Welcome, you’re in.' })])]),
      h('p', { class: 'bt-hero1-p', text: 'Life’s an experiment, so let’s f*ck around and find out who you can become when you change your thoughts, actually feel your feelings, and take action in line with your goals.' })
    ]));
    var wrap = h('div', { class: 'bt-wrap bt-start' }); root.appendChild(wrap);
    var o = rd(K.one) || {}, page = !o.homeSaved || isSelf() ? 'home' : !o.wa ? 'wa' : 'tests';
    wrap.appendChild(firstCallSteps());
    var slot = h('div', { class: 'bt-start-' + page + (isSelf() ? ' self' : '') }); wrap.appendChild(slot); oneStart(slot, true); selfWords(slot); setTimeout(function () { selfWords(slot); }, 300);
    // "Start here" sits under the tracker, just below the dotted line
    var head = { home: 'Step 1: save the app', wa: 'Step 3: join WhatsApp', tests: 'Step 4: your three tests' }[page];
    var ob = slot.querySelector('.bt-onebox'), introEl = h('div', { class: 'bt-ct-intro' }, [h('p', { class: 'bt-wel-k', text: 'Start here · ' + head }), h('h1', { class: 'bt-wel-h', text: isSelf() ? (first ? first + ', let’s' : 'Let’s') + ' get you set up' : (first ? first + ', let’s' : 'Let’s') + ' get you ready for our first call' }), h('p', { class: 'bt-sub', text: 'One quick step at a time. Everything else in the app opens up as you go.' })]);
    if (ob) ob.insertBefore(introEl, ob.firstChild); else slot.insertBefore(introEl, slot.firstChild);
    var msg = h('p', { class: 'bt-msg', role: 'status' });
    var next = function () { window.scrollTo(0, 0); APP.reload(); };
    var btn = h('button', { class: 'bt-btn lime bt-start-done', type: 'button', text: page === 'tests' ? 'Done, open my course →' : 'Done, next step →', onclick: function () {
      var o2 = rd(K.one) || {};
      if (page === 'home') { o2.homeSaved = true; wr(K.one, o2); if (isSelf()) { var d4 = profileData(); d4.startDone = Date.now(); wr(K.prof, d4); goHref('#Course'); return; } next(); return; }
      if (page === 'wa') { o2.wa = true; wr(K.one, o2); next(); return; }
      if (!testsDone()) { msg.textContent = 'Finish your three tests above first (or skip for now below).'; return; }
      var d2 = profileData(); d2.startDone = Date.now(); wr(K.prof, d2); goHref('#Course');
    } });
    // the step's own "Done" button moves straight on to the next page
    slot.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.s-home button.gc, .s-wa button.gc'); if (b) setTimeout(next, 250); });
    if (page !== 'tests') btn.hidden = true;
    wrap.appendChild(h('div', { class: 'bt-start-foot' }, [btn, msg,
      page === 'tests' ? h('button', { class: 'bt-start-skip', type: 'button', text: 'I’ll finish my tests later (before our call)', onclick: function () { var d3 = profileData(); d3.startDone = Date.now(); wr(K.prof, d3); goHref('#Course'); } }) : null]));
  }
  // "Before our first call": 6 steps (3 here, then the 3 Introduction pieces in the course)
  function firstCallSteps() {
    var o = rd(K.one) || {}, p = prog(), rep0 = rd(K.rep);
    if (isSelf()) {
      var ss = [['Save the app', !!(o.homeSaved || profileData().startDone)], ['Welcome module', introDone()]], nd = ss.filter(function (x) { return x[1]; }).length, cu = -1; ss.forEach(function (x, k) { if (cu < 0 && !x[1]) cu = k; });
      return h('div', { class: 'bt-fc self' }, [h('div', { class: 'bt-fc-top' }, [h('b', { text: 'Before you start' }), h('span', { text: nd + ' of ' + ss.length + ' done' })]),
        h('ol', { class: 'bt-fc-list' }, ss.map(function (x, k) { return h('li', { class: x[1] ? 'done' : k === cu ? 'cur' : '' }, [h('span', { class: 'bt-fc-n', text: x[1] ? '✓' : String(k + 1) }), h('span', { class: 'bt-fc-t', text: x[0] })]); }))]);
    }
    var steps = [['Save the app', !!o.homeSaved], ['Sign your agreement', contractStepDone() && !!o.homeSaved], ['Join WhatsApp', !!o.wa], ['Your 3 tests', testsDone() || !!profileData().startDone], ['Welcome module', introDone()]];
    var n = steps.filter(function (x) { return x[1]; }).length, cur = -1; steps.forEach(function (x, k) { if (cur < 0 && !x[1]) cur = k; });
    return h('div', { class: 'bt-fc' }, [h('div', { class: 'bt-fc-top' }, [h('b', { text: 'Before our first call' }), h('span', { text: n + ' of ' + steps.length + ' done' })]),
      h('ol', { class: 'bt-fc-list' }, steps.map(function (x, k) { return h('li', { class: x[1] ? 'done' : k === cur ? 'cur' : '' }, [h('span', { class: 'bt-fc-n', text: x[1] ? '✓' : String(k + 1) }), h('span', { class: 'bt-fc-t', text: x[0] })]); }))]);
  }
  // a small floating note pointing at something on the page (the tour, a bit at a time, as they go)
  function pointAt(el, title, text, opts) {
    opts = opts || {};
    var old = document.getElementById('bt-point'); if (old) old.remove();
    var tip = h('div', { id: 'bt-point', class: 'bt-point' + (el ? '' : ' free'), role: 'status' }, [h('b', { text: title }), h('span', { text: text }),
      h('button', { class: 'bt-point-x', type: 'button', 'aria-label': 'Close', text: '✕', onclick: function () { tip.remove(); if (opts.onClose) opts.onClose(); } })]);
    document.body.appendChild(tip);
    if (!el) return tip;
    if (opts.scroll !== false) el.scrollIntoView({ block: 'center' });
    function place() { if (!document.body.contains(el) || !document.body.contains(tip)) { tip.remove(); window.removeEventListener('scroll', place); return; } var r = el.getBoundingClientRect(); var above = r.top - tip.offsetHeight - 14 > 64; tip.classList.toggle('below', !above); tip.style.top = (above ? r.top - tip.offsetHeight - 14 : r.bottom + 14) + 'px'; tip.style.setProperty('--ax', Math.min(Math.max(40, r.left + Math.min(r.width / 2, 60)), window.innerWidth - 40) + 'px'); }
    el.classList.add('bt-here'); place(); setTimeout(place, 60); window.addEventListener('scroll', place, { passive: true });
    return tip;
  }
  function tipSeen(k) { return !!((profileData().tips || {})[k]); }
  function tipDone(k) { var d = profileData(); d.tips = d.tips || {}; d.tips[k] = Date.now(); wr(K.prof, d); }
  function asYouGo(route) {
    var old = document.getElementById('bt-point'); if (old && !/^Course/.test(route)) old.remove();
    if (!APP || APP.state.viewAs || document.getElementById('bt-tour')) return;
    var m = /^Lesson-(.+)$/.exec(route || '');
    if (m && !prog().done[m[1]] && (!tipSeen('markdone') || introStage())) {
      setTimeout(function () { var b = document.getElementById('bt-done'); if (!b) return;
        pointAt(b, 'Watched it? Tap “Mark as done”', 'You have to mark each lesson as done to move on to the next one.', { scroll: false });
        b.addEventListener('click', function () { tipDone('markdone'); var t = document.getElementById('bt-point'); if (t) t.remove(); }, { once: true }); }, 900);
    }
    if (/^(Setup|Intentions)/.test(route || '') && !tipSeen('act-' + route)) {
      setTimeout(function () { pointAt(null, 'This is an activity', 'Work through it, then tap “Done” at the end. It’ll take you back to your course, ready for what’s next.', { onClose: function () { tipDone('act-' + route); } }); }, 900);
    }
  }
  // during the Introduction: a floating note that points at what to do next on the Course page
  function pointNext() {
    var nx = upNext(); if (!nx) return;
    var el = document.querySelector('#app .bt-ls a[href="' + lessonHref(nx.l) + '"]') || document.querySelector('#app a[href="' + lessonHref(nx.l) + '"]'); if (!el) return;
    var firstOne = nx.l.id === 'i1';
    pointAt(el, firstOne ? 'Start here: watch this first 👇' : 'Next up 👇', firstOne ? 'Your welcome video. Then “Set yourself up for success” and “Setting Intentions”.' : nx.l.title.replace(/^Activity:\s*/, ''));
  }
  var wState = { step: 0 };
  // Terms of Use + Privacy (public/js/terms.js), shown in a pop-up
  function termsNode() { var T0 = window.BT_TERMS || { sections: [] }; return h('div', { class: 'bt-terms' }, T0.sections.map(function (x) { return h('div', null, [h('b', { text: x[0] }), h('p', { text: x[1] })]); })); }
  function showTerms() {
    var bg, close = function () { bg.remove(); };
    bg = h('div', { class: 'bt-party', role: 'dialog', 'aria-label': 'Terms of use and privacy' }, [h('div', { class: 'bt-party-card bt-terms-card' }, [
      h('button', { class: 'bt-vdone-x', type: 'button', 'aria-label': 'Close', text: '✕', onclick: close }),
      h('b', { text: 'Terms of use + privacy' }), termsNode(),
      h('button', { class: 'bt-btn lime', type: 'button', text: 'Close', onclick: close })])]);
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    document.body.appendChild(bg);
  }
  /* ---------------- notifications on by default ----------------
     Phones only allow notifications after a tap on "Allow", so: the welcome step has them switched on, and its last
     button asks. If this phone can't do them yet (iPhone in Safari, not the home-screen app), a card on Home asks
     again once she opens the app from her home screen. Already allowed? It switches on quietly. */
  function pushAutoOn(fromTap) {
    var P = window.BT_PUSH; if (!P || !APP.live || APP.state.viewAs || APP.state.trial) return Promise.resolve(false);
    if (!P.supported()) return Promise.resolve(false);
    var hr = profileData().remindHour; hr = hr === undefined ? 19 : hr;
    return P.status().then(function (st) {
      if (st && st.on) return true;
      var perm = window.Notification ? Notification.permission : 'default';
      if (perm === 'denied') return false;
      if (perm !== 'granted' && !fromTap) return false;
      return P.on(APP.state.isAdmin ? null : (hr === null ? null : String(hr))).then(function () { return true; }, function () { return false; });
    }).catch(function () { return false; });
  }
  function pushCard() {
    var pd = profileData(), P = window.BT_PUSH;
    if (pd.pushWanted === false || pd.pushAsked || !P || !P.supported() || !APP.live || APP.state.viewAs) return null;
    var card = h('div', { class: 'bt-pushask' }, [h('span', { class: 'bt-pushask-i', 'aria-hidden': 'true', text: '🔔' }), h('div', { class: 'bt-pushask-t' }, [h('b', { text: 'Switch on your notifications' }), h('span', { text: APP.state.tier === 'private' ? 'So you get your call reminders and Zoom link. Tap, then Allow.' : 'Your kind daily nudge. Tap, then Allow.' })]),
      h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Turn on', onclick: function () { pushAutoOn(true).then(function (ok) { var d = profileData(); d.pushAsked = Date.now(); wr(K.prof, d); card.remove(); APP.toast(ok ? 'Notifications are on ✓' : 'No worries. You can switch them on any time in your profile.'); }); } }),
      h('button', { class: 'bt-pushask-x', type: 'button', 'aria-label': 'Not now', text: '✕', onclick: function () { var d = profileData(); d.pushAsked = Date.now(); wr(K.prof, d); card.remove(); } })]);
    window.BT_PUSH.status().then(function (st) { if (st && st.on) card.remove(); else pushAutoOn(false).then(function (ok) { if (ok) card.remove(); }); });
    return card;
  }
  function WelcomeView(root) {
    document.body.classList.add('bt-welcoming');
    var S = APP.state, prof = S.profile || {}, pd = profileData(), sb = APP.sb();
    var dz = T.tz && T.tz() || '', draft = wState.d || (wState.d = { name: prof.full_name || '', email: prof.email || '', phone: pd.phone || '', country: pd.country || countryForZone(dz) || '', tz: pd.tz || dz });
    var STEPS = ['You', 'Contact', 'Your time', 'Your photo', 'Ready'];
    var wrap = h('div', { class: 'bt-wrap bt-wel' });
    root.appendChild(wrap);
    function save(extra) { var d = profileData(); Object.assign(d, extra); wr(K.prof, d); }
    function draw() {
      wrap.innerHTML = '';
      var st = wState.step;
      wrap.appendChild(h('div', { class: 'bt-wel-dots', 'aria-label': 'Step ' + (st + 1) + ' of ' + STEPS.length }, STEPS.map(function (n, i) { return h('span', { class: 'bt-wel-dot' + (i < st ? ' done' : i === st ? ' on' : ''), title: n }); })));
      var msg = h('p', { class: 'bt-msg', role: 'status' });
      var body = h('section', { class: 'bt-card2 bt-wel-card' });
      wrap.appendChild(body);
      function nav(nextFn, label) {
        return h('div', { class: 'bt-wel-nav' }, [
          st > 0 && st < 4 ? h('button', { class: 'bt-btn ghost', type: 'button', text: '← Back', onclick: function () { wState.step--; draw(); } }) : h('span'),
          h('button', { class: 'bt-btn lime', type: 'button', text: label || 'Next →', onclick: nextFn })
        ]);
      }
      if (st === 0) {
        var nm = h('input', { class: 'bt-in', id: 'wl-name', value: draft.name, autocomplete: 'name', placeholder: 'First name is perfect' });
        body.appendChild(h('span', { class: 'bt-wel-art', 'aria-hidden': 'true' }, [h('span', { class: 'bt-wel-spark', text: '✦' })]));
        body.appendChild(h('p', { class: 'bt-wel-k', text: 'Welcome to your Breakthrough space' }));
        body.appendChild(h('h1', { class: 'bt-wel-h', text: 'Let’s set you up. It takes about a minute.' }));
        body.appendChild(h('p', { class: 'bt-sub', text: 'A few quick questions so your days, streaks and reminders all run on your time.' }));
        body.appendChild(field('What should we call you?', nm));
        var agree = h('input', { type: 'checkbox', id: 'wl-terms' }); agree.checked = !!profileData().termsAt;
        body.appendChild(h('label', { class: 'bt-ct-check bt-wel-terms', for: 'wl-terms' }, [agree, h('span', null, ['I agree to the ', h('a', { href: '#', text: 'terms of use and privacy policy', onclick: function (e) { e.preventDefault(); showTerms(); } }), '.'])]));
        body.appendChild(msg);
        body.appendChild(nav(function () {
          var v = tx(nm.value); if (!v) { msg.textContent = 'Pop your name in first.'; nm.focus(); return; }
          if (!agree.checked) { msg.textContent = 'Tick that you agree to the terms of use and privacy policy first.'; agree.focus(); return; }
          save({ termsAt: profileData().termsAt || Date.now(), termsV: (window.BT_TERMS || {}).version || '' });
          draft.name = v;
          (sb && !APP.state.trial ? sb.rpc('update_my_profile', { new_name: v }) : Promise.resolve({})).then(function () { S.profile = Object.assign({}, S.profile, { full_name: v }); });
          wState.step = 1; draw();
        }));
        setTimeout(function () { nm.focus(); }, 50);
      } else if (st === 1) {
        var em = h('input', { class: 'bt-in', id: 'wl-email', type: 'email', value: draft.email, autocomplete: 'email' });
        var ph = h('input', { class: 'bt-in', id: 'wl-phone', type: 'tel', value: draft.phone, autocomplete: 'tel', placeholder: 'e.g. 0412 345 678' });
        body.appendChild(h('p', { class: 'bt-wel-k', text: 'Step 2 · How to reach you' }));
        body.appendChild(h('h1', { class: 'bt-wel-h', text: 'Hey ' + draft.name.split(' ')[0] + '! Where can Sav reach you?' }));
        body.appendChild(field('Email', em));
        body.appendChild(field('Mobile number', ph));
        body.appendChild(h('p', { class: 'bt-sub', text: 'Only used for your coaching. Never shared.' }));
        body.appendChild(msg);
        body.appendChild(nav(function () {
          var e = tx(em.value).toLowerCase(), p = tx(ph.value);
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { msg.textContent = 'That email doesn’t look quite right.'; em.focus(); return; }
          if (p && p.replace(/[^\d]/g, '').length < 8) { msg.textContent = 'That number looks a little short.'; ph.focus(); return; }
          if (e !== (prof.email || '').toLowerCase() && sb) sb.auth.updateUser({ email: e });
          draft.email = e; draft.phone = p; save({ phone: p });
          wState.step = 2; draw();
        }));
      } else if (st === 2) {
        var csel = h('select', { class: 'bt-in', id: 'wl-country', autocomplete: 'country' });
        csel.appendChild(h('option', { value: '', text: 'Pick your country' }));
        CC.map(function (c) { return [c, countryName(c)]; }).sort(function (a, b) { return a[1].localeCompare(b[1]); }).forEach(function (c) { var o = h('option', { value: c[0], text: c[1] }); if (c[0] === draft.country) o.selected = true; csel.appendChild(o); });
        var zsel = h('select', { class: 'bt-in', id: 'wl-tz' });
        var clock = h('p', { class: 'bt-wel-clock', role: 'status' });
        function fillZones() {
          zsel.innerHTML = '';
          var list = CZ[csel.value] ? CZ[csel.value].split(' ') : allZones();
          if (list.indexOf(draft.tz) < 0 && CZ[csel.value]) draft.tz = list[0];
          list.forEach(function (z) { var o = h('option', { value: z, text: CZ[csel.value] ? zoneLabel(z) : z.replace(/_/g, ' ') + ' · ' + zoneLabel(z).replace(/^.*\(/, '(') }); if (z === draft.tz) o.selected = true; zsel.appendChild(o); });
          if (!zsel.value && list.length) zsel.value = list[0];
          tick();
        }
        function tick() { draft.tz = zsel.value; clock.innerHTML = ''; clock.appendChild(h('span', { text: '🕘 For you it’s ' })); clock.appendChild(h('b', { text: zoneNow(zsel.value) })); clock.appendChild(h('span', { text: '. Look right?' })); }
        csel.addEventListener('change', function () { draft.country = csel.value; fillZones(); });
        zsel.addEventListener('change', tick);
        body.appendChild(h('p', { class: 'bt-wel-k', text: 'Step 3 · Your time' }));
        body.appendChild(h('h1', { class: 'bt-wel-h', text: 'Where in the world are you?' }));
        body.appendChild(h('p', { class: 'bt-sub', text: 'Your day resets at midnight your time, so your streaks, daily reps and reminders line up with your actual day.' }));
        body.appendChild(field('Country', csel));
        body.appendChild(field('Timezone', zsel));
        body.appendChild(clock);
        body.appendChild(msg);
        fillZones();
        body.appendChild(nav(function () {
          if (!csel.value) { msg.textContent = 'Pick your country first.'; csel.focus(); return; }
          save({ country: csel.value, tz: zsel.value });
          wState.step = 3; draw();
        }));
      } else if (st === 3) {
        var big = avatarNode('big');
        var file = h('input', { type: 'file', accept: 'image/*', class: 'bt-file', id: 'wl-photo', onchange: function (e) {
          var f = e.target.files && e.target.files[0]; if (!f) return;
          e.target.value = ''; cropPhoto(f).then(function (url) { var d = profileData(); d.photo = url; delete d.char; wr(K.prof, d); draw(); }, function (er) { if (!er || er.message !== 'cancel') msg.textContent = 'Couldn’t read that photo. Try another one.'; });
        } });
        var chars = h('div', { class: 'bt-chars', role: 'list' }, CHARS.map(function (c) {
          var b = h('button', { type: 'button', class: 'bt-charbtn' + (pd.char === c.id && !pd.photo ? ' on' : ''), 'aria-label': c.name, title: c.name, onclick: function () { var d = profileData(); d.char = c.id; delete d.photo; wr(K.prof, d); pd = d; draw(); } });
          b.innerHTML = charSvg(c.id) + '<span>' + esc(c.name) + '</span>';
          return b;
        }));
        pd = profileData();
        body.appendChild(h('p', { class: 'bt-wel-k', text: 'Step 4 · Your face' }));
        body.appendChild(h('h1', { class: 'bt-wel-h', text: 'Add a profile picture' }));
        body.appendChild(h('div', { class: 'bt-wel-av' }, [big]));
        body.appendChild(h('div', { class: 'bt-row' }, [h('label', { class: 'bt-btn lime', for: 'wl-photo' }, ['Upload a photo', file])]));
        body.appendChild(h('p', { class: 'bt-sub', text: 'Or pick a character for where your spark’s at right now:' }));
        body.appendChild(chars);
        body.appendChild(msg);
        body.appendChild(nav(function () { wState.step = 4; draw(); }, pd.photo || pd.char ? 'Next →' : 'Skip for now →'));
      } else {
        body.appendChild(h('span', { class: 'bt-wel-art done', 'aria-hidden': 'true' }, [h('span', { class: 'bt-wel-spark', text: '✓' })]));
        body.appendChild(h('p', { class: 'bt-wel-k', text: 'You’re all set' }));
        body.appendChild(h('h1', { class: 'bt-wel-h', text: 'Welcome in, ' + draft.name.split(' ')[0] + '.' }));
        body.appendChild(h('ul', { class: 'bt-wel-list' }, [
          h('li', { text: 'Your day resets at midnight in ' + zoneLabel(draft.tz || T.tz()) + '.' }),
          h('li', { text: 'Your calendar, streaks and reminders all run on your time.' }),
          h('li', { text: 'Change any of this later in your profile.' })
        ]));
        // notifications: on by default (she can switch them off here or any time in her profile)
        if (wState.push == null) wState.push = true;
        var pushT = h('button', { class: 'bt-wel-push' + (wState.push ? ' on' : ''), type: 'button', role: 'switch', 'aria-checked': wState.push ? 'true' : 'false', onclick: function () { wState.push = !wState.push; draw(); } }, [
          h('span', { class: 'bt-wel-push-t' }, [h('b', { text: '🔔 Notifications' }), h('span', { text: APP.state.tier === 'private' ? 'Call reminders, a kind daily nudge and the odd cheer. Your phone will ask, tap Allow.' : 'A kind daily nudge and the odd cheer. Your phone will ask, tap Allow.' })]),
          h('span', { class: 'bt-wel-sw', 'aria-hidden': 'true' }, [h('i')])]);
        body.appendChild(pushT);
        body.appendChild(nav(function () {
          var want = !!wState.push;
          save({ onboarded: Date.now(), pushWanted: want, remindHour: profileData().remindHour === undefined ? 19 : profileData().remindHour });
          if (want) pushAutoOn(true);
          wState = { step: 0 }; document.body.classList.remove('bt-welcoming'); goHref('#Dashboard');
        }, 'Take me in →'));
      }
      try { window.scrollTo(0, 0); } catch (e) {}
    }
    draw();
    waves(root);
  }

  /* ---------------- profile ---------------- */
  var SYS = { V: ['Visual', '#F4C2F7'], A: ['Auditory', '#F1F9A6'], K: ['Kinesthetic', '#F28C3B'], Ad: ['Auditory digital', '#4E0C08'] };
  var REP_QS = [['K', 'A', 'V', 'Ad'], ['A', 'V', 'Ad', 'K'], ['V', 'K', 'Ad', 'A'], ['A', 'Ad', 'K', 'V'], ['A', 'Ad', 'K', 'V']];
  function resizeImage(file, max) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onerror = rej;
      r.onload = function () {
        var img = new Image();
        img.onerror = rej;
        img.onload = function () {
          var s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.85));
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  // pick a photo, then drag + zoom it into the circle before it's saved (square, 360px)
  function cropPhoto(file) {
    return new Promise(function (res, rej) {
      var r = new FileReader(); r.onerror = rej;
      r.onload = function () {
        var img = new Image(); img.onerror = rej;
        img.onload = function () {
          var V = 280, base = Math.max(V / img.width, V / img.height), z = 1, x = 0, y = 0;
          var cv = h('canvas', { class: 'bt-crop-cv', width: String(V * 2), height: String(V * 2), 'aria-label': 'Drag to move your photo' });
          var ctx = cv.getContext('2d');
          var clamp = function () { var w = img.width * base * z, hh = img.height * base * z; x = Math.min(0, Math.max(V - w, x)); y = Math.min(0, Math.max(V - hh, y)); };
          var draw = function () { clamp(); ctx.clearRect(0, 0, V * 2, V * 2); ctx.drawImage(img, x * 2, y * 2, img.width * base * z * 2, img.height * base * z * 2); };
          x = (V - img.width * base) / 2; y = (V - img.height * base) / 2; draw();
          var drag = null;
          cv.addEventListener('pointerdown', function (e) { drag = { px: e.clientX, py: e.clientY, x: x, y: y }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); });
          cv.addEventListener('pointermove', function (e) { if (!drag) return; var k = V / cv.getBoundingClientRect().width; x = drag.x + (e.clientX - drag.px) * k; y = drag.y + (e.clientY - drag.py) * k; draw(); });
          var up = function () { drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
          var zoom = h('input', { type: 'range', min: '1', max: '4', step: '0.01', value: '1', class: 'bt-crop-z', 'aria-label': 'Zoom' });
          zoom.addEventListener('input', function () { var nz = Number(zoom.value), cx = V / 2, cy = V / 2; x = cx - (cx - x) * nz / z; y = cy - (cy - y) * nz / z; z = nz; draw(); });
          var bg, finish = function (ok) {
            bg.remove();
            if (!ok) { rej(new Error('cancel')); return; }
            var out = document.createElement('canvas'); out.width = 360; out.height = 360;
            out.getContext('2d').drawImage(cv, 0, 0, V * 2, V * 2, 0, 0, 360, 360);
            res(out.toDataURL('image/jpeg', 0.85));
          };
          bg = h('div', { class: 'bt-party bt-crop', role: 'dialog', 'aria-label': 'Crop your photo' }, [h('div', { class: 'bt-party-card bt-crop-card' }, [
            h('b', { text: 'Fit your photo' }), h('p', { text: 'Drag to move it, slide to zoom.' }),
            h('div', { class: 'bt-crop-frame' }, [cv]), h('div', { class: 'bt-crop-zrow' }, [h('span', { 'aria-hidden': 'true', text: '−' }), zoom, h('span', { 'aria-hidden': 'true', text: '+' })]),
            h('div', { class: 'bt-ready-btns' }, [h('button', { class: 'bt-btn lime', type: 'button', text: 'Use this photo', onclick: function () { finish(true); } }), h('button', { class: 'bt-btn ghost', type: 'button', text: 'Cancel', onclick: function () { finish(false); } })])
          ])]);
          document.body.appendChild(bg);
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  function card(title, kids, cls) { return h('section', { class: 'bt-card2 ' + (cls || '') }, [title ? h('h2', { text: title }) : null].concat(kids)); }
  function field(label, input) { return h('label', { class: 'bt-f' }, [h('span', { text: label }), input]); }

  function callNotes() {
    var n = (((APP.state.contract || {}).terms || {}).call || {}).notes || {};
    return Object.keys(n).map(function (k) { return Object.assign({ key: k }, n[k]); }).filter(function (x) { return x.start; }).sort(function (a, b) { return String(b.start).localeCompare(String(a.start)); });
  }
  function noteBody(note) {
    return h('div', { class: 'bt-cn-b' }, [
      (note.points || []).length ? h('div', null, [h('b', { class: 'bt-cn-k', text: 'Your big takeaways' }), h('ul', { class: 'bt-cn-pts' }, note.points.map(function (t) { return h('li', { text: t }); }))]) : null,
      (note.todo || []).length ? h('div', null, [h('b', { class: 'bt-cn-k', text: 'Your tasking before our next call' }), taskList(note)]) : null,
      (note.coach || []).length ? h('div', null, [h('b', { class: 'bt-cn-k', text: 'What Sav is doing for you' }), h('ul', { class: 'bt-cn-pts' }, note.coach.map(function (t) { return h('li', { text: t }); }))]) : null
    ]);
  }
  function taskList(note, small) {
    var o = rd(K.one) || {}, done = o.tasksDone || {};
    return h('ul', { class: 'bt-tasks' + (small ? ' sm' : '') }, (note.todo || []).map(function (t, i) {
      var id = note.key + '-' + i, cb = h('input', { type: 'checkbox', 'aria-label': t }); cb.checked = !!done[id];
      cb.addEventListener('change', function () { var o2 = rd(K.one) || {}; o2.tasksDone = Object.assign({}, o2.tasksDone || {}); if (cb.checked) o2.tasksDone[id] = Date.now(); else delete o2.tasksDone[id]; wr(K.one, o2); li.classList.toggle('done', cb.checked); });
      var li = h('li', { class: done[id] ? 'done' : '' }, [h('label', null, [cb, h('span', { text: t })])]); return li;
    }));
  }
  function lastCallCard(inProfile) {
    if (APP.state.tier !== 'private') return null;
    var n = callNotes()[0]; if (!n) return null;
    var o = rd(K.one) || {}, done = o.tasksDone || {}, left = (n.todo || []).filter(function (t, i) { return !done[n.key + '-' + i]; }).length, w = callWhen(n.start);
    return h('section', { class: 'bt-lastcall' }, [
      h('div', { class: 'bt-lc-top' }, [h('span', { class: 'bt-cont-k', text: 'Your tasking from our last call' }), h('span', { class: 'bt-lc-d', text: w.day })]),
      (n.todo || []).length ? taskList(n, true) : h('p', { class: 'bt-sub small', text: 'No tasking this time. Just keep doing your reps.' }),
      h('details', { class: 'bt-lc-more' }, [h('summary', { text: 'Read the call notes' + (left ? '' : ' · all tasks done 🎉') }), noteBody(n)]),
      inProfile ? null : h('a', { class: 'bt-lc-all', href: '#Profile', onclick: function () { try { sessionStorage.setItem('bt-focus-el', 'calls'); } catch (e) {} }, text: 'All my calls + notes →' })
    ]);
  }
  var CAL_1TO1 = 'https://calendly.com/savannah-colourmeneurospicy/colour-me-neurospicy-1-1-coaching-call';
  function calendlyUrl() {
    var p = APP.state.profile || {}, q = [];
    if (p.full_name) q.push('name=' + encodeURIComponent(p.full_name)); if (p.email) q.push('email=' + encodeURIComponent(p.email));
    return CAL_1TO1 + (q.length ? '?' + q.join('&') : '');
  }
  function oneHours() {
    var t = (APP.state.contract || {}).terms || {}, call = t.call || {}, one = t.one || {};
    var total = Number(call.hours) || (one.per === '4 months' ? Number(one.n) : 0) || (Number(one.n) ? Math.round(Number(one.n) * (Number(t.weeks) || 8) / (one.per === 'Fortnight' ? 2 : one.per === 'Month' ? 4.33 : 1)) : 0);
    var hrs = function (x) { var ms = x.end ? new Date(x.end) - new Date(x.start) : 36e5; return Math.max(1, Math.min(3, Math.round(ms / 36e5))); };
    var now = Date.now(), slots = [];
    (call.done || []).concat(call.sessions || []).filter(function (x) { return x && x.start; }).sort(function (a, b) { return String(a.start).localeCompare(String(b.start)); })
      .forEach(function (x) { var n = hrs(x); for (var j = 0; j < n; j++) slots.push({ x: x, part: j, hrs: n, st: new Date(x.end || x.start).getTime() < now ? 'used' : 'booked' }); });
    for (var i = slots.length; i < total; i++) slots.push({ x: null, st: 'open' });
    return { total: total, slots: slots, used: slots.filter(function (s) { return s.st === 'used'; }).length, booked: slots.filter(function (s) { return s.st === 'booked'; }).length, flex: one.per === '4 months', months: t.months || 4 };
  }
  function callsProfileCard() {
    if (APP.state.tier !== 'private') return null;
    var notes = callNotes(), o = oneHours(), dayK = function (d) { return new Date(d).toDateString(); };
    var noteFor = function (x) { return notes.filter(function (n) { return dayK(n.start) === dayK(x.start); })[0] || null; };
    var rows = [], n = 0;
    o.slots.forEach(function (sl, i) {
      if (sl.part) return; n++;
      var lab = sl.hrs > 1 ? (i + 1) + '–' + (i + sl.hrs) : String(i + 1);
      if (!sl.x) { rows.push(h('li', { class: 'bt-cl open' }, [h('span', { class: 'bt-hrs-n', text: lab }), h('a', { class: 'bt-btn lime sm bt-cl-book', href: calendlyUrl(), target: '_blank', rel: 'noopener', text: 'Book your next call →' })])); return; }
      var w = callWhen(sl.x.start), nt = noteFor(sl.x), body = h('div', { class: 'bt-cl-notes', hidden: true });
      var btn = nt ? h('button', { class: 'bt-btn sm bt-cl-nb', type: 'button', text: '📝 See call notes', onclick: function () { body.hidden = !body.hidden; if (!body.firstChild) body.appendChild(noteBody(nt)); btn.textContent = body.hidden ? '📝 See call notes' : 'Hide notes'; } }) : null;
      rows.push(h('li', { class: 'bt-cl ' + sl.st }, [h('span', { class: 'bt-hrs-n', text: lab }), h('span', { class: 'bt-cl-t' }, [h('b', { text: w.day }), h('span', { text: w.time + (sl.hrs > 1 ? ' · ' + sl.hrs + ' hrs' : '') + (sl.st === 'used' ? ' · done' : ' · booked') })]),
        sl.st === 'booked' && sl.x.zoom ? zoomBtn(sl.x.zoom) : btn || (sl.st === 'used' ? h('span', { class: 'bt-sub small', text: 'Notes coming soon' }) : null), body]));
    });
    // older call notes that aren't in this package's hours
    notes.filter(function (nt) { return !o.slots.some(function (sl) { return sl.x && dayK(sl.x.start) === dayK(nt.start); }); }).forEach(function (nt) { var w = callWhen(nt.start); rows.push(h('li', { class: 'bt-cl used' }, [h('span', { class: 'bt-hrs-n', text: '✓' }), h('details', { class: 'bt-cl-old' }, [h('summary', { text: w.day + ' · see call notes' }), noteBody(nt)])])); });
    return h('section', { class: 'bt-card bt-calls', id: 'calls' }, [h('h2', { class: 'bt-h2', text: 'Your calls with Sav' }),
      rows.length ? h('ol', { class: 'bt-cl-l' }, rows) : h('p', { class: 'bt-sub', text: 'Your calls and call notes show up here.' }),
      h('p', { class: 'bt-hrs-note', text: 'Book at least 24 hours ahead (a week ahead is best). A call can be up to 2 hours, which uses 2 of your hours.' })]);
  }
  function ProfileView(root) {
    var S = APP.state, prof = S.profile || {}, pd = profileData(), sb = APP.sb();
    root.appendChild(pageHead(S.tier === 'private' ? '1:1 client' : 'Self-paced', 'Your profile'));
    var wrap = h('div', { class: 'bt-wrap' }, [back('Home', '#Dashboard')]);
    // 1:1: your tasking from the last call, then every call (booked, done with notes, or a button to book the next one)
    try { if (S.tier === 'private') { var lc0 = lastCallCard(true); if (lc0) wrap.appendChild(lc0); var cpc = callsProfileCard(); if (cpc) wrap.appendChild(cpc); } } catch (e) {}
    // avatar
    var big = avatarNode('big');
    var msgAv = h('p', { class: 'bt-msg', role: 'status' });
    var file = h('input', { type: 'file', accept: 'image/*', class: 'bt-file', id: 'bt-photo', onchange: function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      e.target.value = ''; cropPhoto(f).then(function (url) { var d = profileData(); d.photo = url; delete d.char; wr(K.prof, d); APP.reload(); }, function (er) { if (!er || er.message !== 'cancel') msgAv.textContent = 'Couldn’t read that photo. Try another one.'; });
    } });
    var chars = h('div', { class: 'bt-chars', role: 'list' }, CHARS.map(function (c) {
      var b = h('button', { type: 'button', class: 'bt-charbtn' + (pd.char === c.id && !pd.photo ? ' on' : ''), 'aria-label': c.name, title: c.name, onclick: function () { var d = profileData(); d.char = c.id; delete d.photo; wr(K.prof, d); APP.reload(); } });
      b.innerHTML = charSvg(c.id) + '<span>' + esc(c.name) + '</span>';
      return b;
    }));
    wrap.appendChild(card(null, [
      h('div', { class: 'bt-pro-top' }, [big, h('div', null, [h('b', { class: 'bt-pro-n', text: prof.full_name || 'Add your name below' }), h('span', { class: 'bt-pro-e', text: prof.email || '' })])]),
      h('div', { class: 'bt-row' }, [h('label', { class: 'bt-btn lime', for: 'bt-photo' }, [pd.photo ? 'Change my photo' : '📸 Add a photo of you', file])]),
      pd.photo ? null : h('p', { class: 'bt-sub', text: 'Add a photo of you so Sav can put a face to your name.' }),
      msgAv
    ], 'bt-pro-av'));

    // details
    var name = h('input', { class: 'bt-in', id: 'pf-name', value: prof.full_name || '', autocomplete: 'name' });
    var email = h('input', { class: 'bt-in', id: 'pf-email', type: 'email', value: prof.email || '', autocomplete: 'email' });
    var pw1 = h('input', { class: 'bt-in', id: 'pf-pw', type: 'password', autocomplete: 'new-password', placeholder: 'At least 8 characters' });
    var pw2 = h('input', { class: 'bt-in', id: 'pf-pw2', type: 'password', autocomplete: 'new-password', placeholder: 'Type it again' });
    var m1 = h('p', { class: 'bt-msg', role: 'status' }), m2 = h('p', { class: 'bt-msg', role: 'status' }), m3 = h('p', { class: 'bt-msg', role: 'status' });
    wrap.appendChild(card('Your details', [
      field('Name', name),
      h('button', { class: 'bt-btn', type: 'button', text: 'Save name', onclick: function () {
        var v = tx(name.value); if (!v) { m1.textContent = 'Pop your name in first.'; return; }
        (sb && !APP.state.trial ? sb.rpc('update_my_profile', { new_name: v }) : Promise.resolve({})).then(function (r) {
          if (r && r.error) { m1.textContent = 'Couldn’t save that. Try again in a minute.'; return; }
          S.profile = Object.assign({}, S.profile, { full_name: v }); m1.textContent = 'Saved ✓';
        });
      } }), m1,
      field('Email', email),
      h('button', { class: 'bt-btn', type: 'button', text: 'Change email', onclick: function () {
        var v = tx(email.value).toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { m2.textContent = 'That email doesn’t look quite right.'; return; }
        if (v === (prof.email || '').toLowerCase()) { m2.textContent = 'That’s already your email.'; return; }
        (sb ? sb.auth.updateUser({ email: v }) : Promise.resolve({})).then(function (r) {
          m2.textContent = r && r.error ? 'Couldn’t change it: ' + (r.error.message || 'try again') : 'Check both inboxes. Tap the confirm link in each email and your new email is set.';
        });
      } }), m2,
      h('p', { class: 'bt-sub', text: 'Set a password if you’d rather not wait for an email code each time.' }),
      field('New password', pw1), field('Confirm password', pw2),
      h('button', { class: 'bt-btn', type: 'button', text: 'Save password', onclick: function () {
        if (pw1.value.length < 8) { m3.textContent = 'Make it at least 8 characters.'; return; }
        if (pw1.value !== pw2.value) { m3.textContent = 'Those two don’t match.'; return; }
        (sb ? sb.auth.updateUser({ password: pw1.value }) : Promise.resolve({})).then(function (r) {
          m3.textContent = r && r.error ? 'Couldn’t save it: ' + (r.error.message || 'try again') : 'Password saved ✓ Next time, tap “I’ve set a password” on the login screen.';
          pw1.value = ''; pw2.value = '';
        });
      } }), m3
    ]));

    // phone notifications: a gentle daily reminder at the time they pick (and for Sav, pings about wins + agreements)
    if (window.BT_PUSH && !S.viewAs && !S.trial) (function () {
      var coachMode = S.isAdmin && !window.BT_DEMO;
      var body = h('div', { class: 'bt-push' }), msg = h('p', { class: 'bt-sub small', role: 'status' });
      var hourSel = h('select', { class: 'bt-in sm', 'aria-label': 'Reminder time' }, [h('option', { value: '', text: 'No daily reminder' })].concat([7, 8, 9, 10, 12, 15, 17, 19, 20, 21].map(function (hr) { return h('option', { value: String(hr), text: 'Remind me at ' + (hr % 12 || 12) + (hr < 12 ? 'am' : 'pm') }); })));
      hourSel.value = profileData().remindHour === undefined ? '19' : String(profileData().remindHour || '');
      var draw = function (st) {
        body.innerHTML = '';
        if (!BT_PUSH.supported()) { body.appendChild(h('p', { class: 'bt-sub', text: 'This browser can’t do notifications. On an iPhone, add the app to your home screen first (Share → Add to Home Screen), then open it from there.' })); return; }
        if (!BT_PUSH.standalone() && /iPhone|iPad/.test(navigator.userAgent)) body.appendChild(h('p', { class: 'bt-sub small', text: 'On iPhone this only works from the app on your home screen, not in Safari.' }));
        body.appendChild(h('p', { class: 'bt-sub', text: coachMode ? 'A ping when a client adds a win, signs their agreement, or is waiting for you to send it.' : 'One kind reminder a day at most, at the time you pick: your Today’s reps, or a gentle nudge back to your course if it’s been a while. Nothing spammy, and nothing on days you’ve already done your reps.' }));
        if (!coachMode && S.tier === 'private') body.appendChild(h('p', { class: 'bt-sub small', text: '📅 Plus reminders for your calls with Savannah: the day before, 2 hours before and 15 minutes before. Tap one to jump straight into Zoom. You’ll get an email with your Zoom link at the same times.' }));
        if (!coachMode) body.appendChild(h('label', { class: 'bt-f' }, [h('span', { text: 'When' }), hourSel]));
        var on = st && st.on;
        body.appendChild(h('div', { class: 'bt-row' }, [
          h('button', { class: 'bt-btn ' + (on ? '' : 'lime'), type: 'button', text: on ? 'Save' : '🔔 Turn on notifications', onclick: function (e) {
            if (window.BT_DEMO) { msg.textContent = 'In the real app, your phone asks “Allow notifications?” here. Tap Allow and you’re set.'; return; }
            var b = e.currentTarget; b.disabled = true; msg.textContent = 'One sec…';
            var d = profileData(); d.remindHour = hourSel.value === '' ? null : Number(hourSel.value); wr(K.prof, d);
            BT_PUSH.on(coachMode ? null : hourSel.value).then(function () { msg.textContent = 'You’re all set ✓'; BT_PUSH.status().then(draw); }, function (err) { b.disabled = false; msg.textContent = (err && err.message) || 'That didn’t work. Try again in a minute.'; });
          } }),
          on ? h('button', { class: 'bt-btn ghost', type: 'button', text: 'Turn off', onclick: function () { BT_PUSH.off().then(function () { msg.textContent = 'Notifications are off on this phone.'; BT_PUSH.status().then(draw); }); } }) : null
        ]));
        body.appendChild(msg);
      };
      BT_PUSH.status().then(draw);
      wrap.appendChild(card('Notifications', [body]));
    })();
    wrap.appendChild(card('Terms + privacy', [h('p', { class: 'bt-sub', text: profileData().termsAt ? 'You agreed on ' + new Date(profileData().termsAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) + '.' : 'How the app works and how your information is looked after.' }), h('button', { class: 'bt-btn ghost', type: 'button', text: 'Read the terms + privacy', onclick: showTerms })]));
    wrap.appendChild(card('The app tour', [h('p', { class: 'bt-sub', text: 'A walk through every page and how it all connects, any time you want it.' }), h('button', { class: 'bt-btn', type: 'button', text: 'Take the tour →', onclick: function () { goHref('#Dashboard'); setTimeout(appTour, 900); } })]));
    // 1:1 calls: times, Zoom link and booked dates (set by Sav in the coach dashboard)
    if (S.tier === 'private') {
      var ci = callInfo(), ups = ci.list.slice(0, 6);
      wrap.appendChild(card('Your calls with Sav', [
        ci.times ? h('p', { class: 'bt-calls-times', text: ci.times }) : null,
        ups.length ? h('ul', { class: 'bt-calls-list' }, ups.map(function (x) { var w = callWhen(x.start); return h('li', null, [h('div', null, [h('b', { text: w.day }), h('span', { text: w.time + ' your time' })]), zoomBtn(x.zoom)]); })) : h('p', { class: 'bt-sub', text: 'Your booked calls will show up here.' }),
        !ups.some(function (x) { return x.zoom; }) ? (ci.zoom ? zoomBtn(ci.zoom, true) : h('p', { class: 'bt-sub', text: 'Your Zoom link will show up here.' })) : null,
        h('p', { class: 'bt-calls-tip', text: '💻 Best on a laptop: log in to the app on your computer and open the Zoom link from there.' })
      ], 'bt-calls'));
    }
    // signed agreement
    if (S.contract && S.contract.status === 'signed') wrap.appendChild(card('Your coaching agreement', [h('p', { class: 'bt-sub', text: 'Signed ' + new Date(S.contract.signed_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) + '. Your copy is saved here.' }), h('a', { class: 'bt-btn', href: '#Contract', text: 'View my agreement →' })]));
    // progress
    var st = stats(), uw = unlockedWeek();
    var maxWeek = course().weeks.reduce(function (m, w) { return Math.max(m, w.week); }, 1);
    var j = comp().j || {}, answered = Object.keys(j).filter(function (k) { return tx(j[k]); }).length;
    // (progress, proof and saved activities live in My Book, so the profile stays simple)

    // intentions
    var d = comp();
    var rows = [['Anchor word', d.anchor], ['Who I’m becoming', d.nsToward], ['Who I’m not anymore', d.nsAway], ['My why', d.intention]].filter(function (r) { return tx(r[1]); });
    wrap.appendChild(card('Your intentions', rows.length ? rows.map(function (r) { return h('div', { class: 'bt-int' }, [h('span', { text: r[0] }), h('p', { text: tx(r[1]) })]); }).concat([h('a', { class: 'bt-link2', href: '#Dashboard', text: 'Edit them under Resources › Intentions →' })])
      : [h('p', { class: 'bt-sub', text: 'You haven’t set these yet. Find Intentions under Resources on your home page.' }), h('a', { class: 'bt-btn lime', href: '#Dashboard', text: 'Go to Home' })]));

    // tests (1:1)
    if (S.tier === 'private') {
      var one = rd(K.one) || {}, rep = rd(K.rep), kids = [];
      if (rep && rep.ranks) {
        var t = { V: 0, A: 0, K: 0, Ad: 0 };
        REP_QS.forEach(function (q, qi) { q.forEach(function (sy, oi) { t[sy] += (rep.ranks[qi] && rep.ranks[qi][oi]) || 0; }); });
        var order = Object.keys(t).sort(function (a, b) { return t[b] - t[a]; });
        kids.push(h('div', { class: 'bt-test' }, [h('b', { text: 'Representational system' }), h('span', { class: 'bt-sub', text: 'You lead with ' + SYS[order[0]][0] }),
          h('div', { class: 'bt-repbars' }, order.map(function (k) { return h('div', { class: 'bt-rb' }, [h('span', { text: SYS[k][0] }), h('span', { class: 'bt-rb-tr' }, [h('span', { style: 'width:' + (5 * t[k]) + '%;background:' + SYS[k][1] })]), h('b', { text: t[k] + '/20' })]); })),
          h('a', { class: 'bt-link2', href: '#RepTest', text: 'See full results or retake it →' })]));
      } else kids.push(h('div', { class: 'bt-test off' }, [h('b', { text: 'Representational system' }), h('span', { class: 'bt-sub', text: 'Not done yet' }), h('a', { class: 'bt-btn lime', href: '#RepTest', text: 'Take the test' })]));
      var TLINK = { hd: ['https://www.myhumandesign.com/', 'Get my chart', 'Open My Human Design'], disc: ['https://www.123test.com/disc-personality-test/', 'Take the DISC test', 'Open the DISC test'] };
      [['hd', 'Human Design chart'], ['disc', 'DISC profile']].forEach(function (tdef) {
        var rec = one[tdef[0]], mm = h('p', { class: 'bt-msg', role: 'status' });
        var inp = h('input', { type: 'file', accept: 'image/*,application/pdf', class: 'bt-file', id: 'up-' + tdef[0], onchange: function (e) {
          var f = e.target.files && e.target.files[0]; if (!f) return;
          var date = new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
          var save = function (r) { var o = rd(K.one) || {}; o[tdef[0]] = r; wr(K.one, o); APP.reload(); };
          if (f.type === 'application/pdf') { if (f.size > 2500000) { mm.textContent = 'That PDF is too big. Try a screenshot instead.'; return; } var fr = new FileReader(); fr.onload = function () { save({ type: 'pdf', name: f.name, date: date, data: fr.result }); }; fr.readAsDataURL(f); return; }
          resizeImage(f, 1400).then(function (url) { save({ type: 'image', name: f.name, date: date, data: url }); }, function () { mm.textContent = 'Couldn’t read that file. Try a screenshot.'; });
        } });
        var has = rec && rec.data;
        kids.push(h('div', { class: 'bt-test' + (rec ? '' : ' off') }, [h('b', { text: tdef[1] }),
          h('span', { class: 'bt-sub', text: has ? 'Saved ' + (rec.date || '') : rec && rec.type === 'skip' ? 'No birth time yet' : rec ? 'Marked done, no copy saved' : 'Not uploaded yet' }),
          has && rec.type !== 'pdf' ? h('button', { class: 'bt-test-imgb', type: 'button', 'aria-label': 'View ' + tdef[1] + ' full size', onclick: function () { fileOpen(rec.data); } }, [h('img', { class: 'bt-test-img', src: rec.data, alt: tdef[1] })]) : null,
          has && rec.type === 'pdf' ? h('span', { class: 'bt-sub', text: '📄 ' + (rec.name || 'your file') }) : null,
          has ? fileBtns(rec.data, 'My ' + tdef[1], h) : null,
          h('div', { class: 'bt-row' }, [h('a', { class: 'bt-btn ' + (has ? 'ghost' : 'lime'), href: TLINK[tdef[0]][0], target: '_blank', rel: 'noopener', text: (has ? TLINK[tdef[0]][2] : TLINK[tdef[0]][1]) + ' ↗' }),
            h('label', { class: 'bt-btn ghost', for: 'up-' + tdef[0] }, [has ? 'Replace' : 'Upload it here', inp])]), mm]));
      });
      var todo = !((rep && rep.ranks) || one.repDone || one.repImg) || !one.hd || one.hd.type === 'skip' || !one.disc;
      var tCard = card(todo ? 'To be completed' : 'Your tests', [h('p', { class: 'bt-sub', text: todo ? 'Your tests, ready whenever you are. The links stay here, so you can come back any time. Results save to your profile, so Savannah can see them too.' : 'Saved to your profile, so Savannah can see them too. The links stay here if you ever want to look again.' }), h('div', { class: 'bt-tests' }, kids)], todo ? 'bt-todo' : '');
      if (todo) wrap.insertBefore(tCard, wrap.children[1] || null); else wrap.appendChild(tCard);
    }

    wrap.appendChild(h('div', { class: 'bt-row' }, [
      h('button', { class: 'bt-btn ghost', type: 'button', text: 'Back up my answers', onclick: function () { APP.exportData(); } }),
      APP.live ? h('button', { class: 'bt-btn ghost', type: 'button', text: 'Log out', onclick: function () { APP.logout(); } }) : null
    ]));
    root.appendChild(wrap); waves(root);
  }

  // "Next test" from the Rep System Test: back to the start steps (or the profile) at the next test to do
  function NextTestView(root) {
    var o = rd(K.one) || {}, id = !o.hd ? 'test-hd' : !o.disc ? 'test-disc' : '';
    try { sessionStorage.setItem('bt-focus-el', id || 'tests'); } catch (e) {}
    setTimeout(function () { goHref(needsStart() ? '#Start' : '#Profile'); }, 0);
  }
  /* ---------------- Breaking Out of Your Box · your results (#BoxResults) ----------------
     Opens from "See my results" at the end of Step 1. Four stages, each revealed with a button:
     1. the weight: every belief they picked drops onto a two-arm scale (core = bigger, heavier marbles)
     2. the Fierce 5: five jars, then their pile sorts itself into the jars (colour = which root). Saveable as a picture.
     3. the backpack: carrying all of that through life
     4. what's next: proof shrinks the marbles; watch Lesson 5, then come back to Step 2 */
  var BOX_F5 = [
    { k: 'worthy', name: 'I’m not worthy', c: '#E8338A', d: 'The belief that you have to earn your place: your rest, your needs, even love. It shows up as proving yourself, overworking and feeling guilty for needing anything.' },
    { k: 'good', name: 'I’m not good enough', c: '#F2B705', d: 'The belief that whatever you do is never quite enough. It shows up as perfectionism, comparison and a fear of getting it wrong.' },
    { k: 'loved', name: 'I’m not loved', c: '#F2675A', d: 'The belief that people will leave if they see the real you. It shows up as people pleasing, masking and worrying you’re too much.' },
    { k: 'safe', name: 'I’m not safe', c: '#5B8DD9', d: 'The belief that the world, other people or your own feelings are dangerous. It shows up as needing control, staying on high alert and expecting the worst.' },
    { k: 'capable', name: 'I’m not capable', c: '#5FA052', d: 'The belief that you can’t cope or can’t trust yourself. It shows up as doing it all alone, avoiding challenges and second-guessing every decision.' }
  ];
  function boxPicked() {
    var d = pdData(), fq = d.freq || {}, tk = d.ticked || {}, seen = {}, out = [];
    Object.keys(PD_TEXT).forEach(function (cid) { PD_TEXT[cid].forEach(function (b, i) {
      var k = cid + '-' + i, v = fq[k] || (tk[k] ? 'some' : '');
      if (v !== 'all' && v !== 'some') return;
      if (seen[b]) { if (v === 'all') seen[b].core = true; return; }
      var root = f5For(b); if (!BOX_F5.some(function (x) { return x.k === root; })) root = 'worthy';
      seen[b] = { b: b, core: v === 'all', f5: root }; out.push(seen[b]);
    }); });
    return out;
  }
  function boxF5(k) { return BOX_F5.filter(function (x) { return x.k === k; })[0] || BOX_F5[0]; }
  function svgEl(markup) { var s = h('span', { class: 'bx-svg' }); s.innerHTML = markup; return s; }
  // the scale: core marbles in the left pan, part-time ones in the right; it tips towards the heavier side
  function boxScale(list) {
    var core = list.filter(function (x) { return x.core; }), part = list.filter(function (x) { return !x.core; });
    var pile = function (arr, r, cx, maxN) {
      var out = '', per = Math.max(3, Math.floor(100 / (r * 2 + 1))), shown = arr.slice(0, maxN);
      shown.forEach(function (x, i) {
        var row = Math.floor(i / per), col = i % per, inRow = Math.min(per, shown.length - row * per);
        var x0 = cx - (inRow - 1) * (r + 0.6) + col * (2 * r + 1.2) + (row % 2 ? r * 0.5 : 0), y0 = 150 - r - row * (2 * r - 1);
        out += '<circle class="bx-m" cx="' + x0.toFixed(1) + '" cy="' + y0.toFixed(1) + '" r="' + r + '" fill="' + boxF5(x.f5).c + '" style="animation-delay:' + (0.25 + i * 0.045).toFixed(2) + 's"/>';
      });
      return out;
    };
    var wCore = core.length * 3, wPart = part.length, ang = wCore + wPart ? Math.max(-14, Math.min(14, (wPart - wCore) / Math.max(wCore + wPart, 1) * 18)) : 0;
    var dyL = (-120 * Math.sin(ang * Math.PI / 180)).toFixed(1), dyR = (120 * Math.sin(ang * Math.PI / 180)).toFixed(1);
    var panL = '<g class="bx-pan" style="--dy:' + dyL + 'px"><path d="M60 62v52M60 62L30 114M60 62l30 52" stroke-width="1.6"/><path d="M8 114h104c-4 26-24 40-52 40S12 140 8 114z" fill="#FFF4EE"/>' + pile(core, 6.5, 60, 60) + '<text x="60" y="174" text-anchor="middle" class="bx-lab" stroke="none" fill="#4E0C08">All the time</text></g>';
    var panR = '<g class="bx-pan" style="--dy:' + dyR + 'px"><path d="M300 62v52M300 62l-30 52M300 62l30 52" stroke-width="1.6"/><path d="M248 114h104c-4 26-24 40-52 40s-48-14-52-40z" fill="#FFF4EE"/>' + pile(part, 4, 300, 90) + '<text x="300" y="174" text-anchor="middle" class="bx-lab" stroke="none" fill="#4E0C08">Sometimes</text></g>';
    var svg = '<svg viewBox="0 -40 360 290" role="img" aria-label="A scale. ' + core.length + ' core beliefs on one side, ' + part.length + ' part-time beliefs on the other."><g fill="none" stroke="#4E0C08" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'
      + '<path d="M180 62l-26 170h52z" fill="#F4C2F7"/><path d="M128 236h104" stroke-width="3"/>'
      + '<g class="bx-beam" style="--a:' + ang.toFixed(1) + 'deg"><path d="M60 62h240" stroke-width="5"/></g>'
      + panL + panR + '<circle cx="180" cy="62" r="7" fill="#F1F9A6"/>'
      + '</g></svg>';
    var el = svgEl(svg); el.classList.add('bx-scale');
    return { el: el, core: core.length, part: part.length };
  }
  // a jar for one of the Fierce 5 (balls land in .bx-jfill)
  function boxJar(f) {
    var j = h('div', { class: 'bx-jar', 'data-k': f.k, style: '--c:' + f.c });
    // a tall cylinder, so there's room for lots of marbles
    j.appendChild(svgEl('<svg viewBox="0 0 100 240" preserveAspectRatio="none" aria-hidden="true"><path d="M24 4h52v16H24z" fill="' + f.c + '" stroke="#4E0C08" stroke-width="2.6"/><path d="M14 30c0-6 4-10 10-10h52c6 0 10 4 10 10v196c0 6-4 10-10 10H24c-6 0-10-4-10-10z" fill="rgba(255,255,255,.55)" stroke="#4E0C08" stroke-width="2.6" stroke-linejoin="round"/><path d="M24 44v150" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></svg>'));
    j.appendChild(h('div', { class: 'bx-jfill' }));
    return j;
  }
  // save the jars + lists as one picture
  function boxSavePic(list) {
    var W = 1080, pad = 60, rows = BOX_F5.map(function (f) { return { f: f, items: list.filter(function (x) { return x.f5 === f.k; }) }; }).filter(function (r) { return r.items.length; });
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d'), lineH = 34;
    var hRow = function (r) { return Math.max(260, 120 + r.items.length * lineH); };
    var H = 260 + rows.reduce(function (a, r) { return a + hRow(r) + 30; }, 0) + 80;
    cv.width = W; cv.height = H;
    ctx.fillStyle = '#4E0C08'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#F4C2F7'; ctx.font = '32px "Patrick Hand SC", cursive'; ctx.fillText('Breaking Out of Your Box', pad, 90);
    ctx.fillStyle = '#FFF4EE'; ctx.font = 'bold 64px "Playfair Display", Georgia, serif'; ctx.fillText('My limiting beliefs', pad, 170);
    ctx.fillStyle = '#F1F9A6'; ctx.font = '26px Poppins, sans-serif';
    var nc = list.filter(function (x) { return x.core; }).length; ctx.fillText(nc + ' core (all the time) · ' + (list.length - nc) + ' part-time (sometimes)', pad, 215);
    var y = 260;
    rows.forEach(function (r) {
      var hh = hRow(r);
      ctx.fillStyle = '#FFF4EE'; roundRect(ctx, pad, y, W - pad * 2, hh, 28); ctx.fill();
      // jar
      var jx = pad + 30, jy = y + 40, jw = 170, jh = 200;
      ctx.fillStyle = r.f.c; ctx.fillRect(jx + 45, jy, 80, 24); ctx.strokeStyle = '#4E0C08'; ctx.lineWidth = 4; ctx.strokeRect(jx + 45, jy, 80, 24);
      ctx.fillStyle = '#FFFFFF'; roundRect(ctx, jx, jy + 24, jw, jh - 24, 30); ctx.fill(); ctx.stroke();
      var per = 6, bi = 0;
      r.items.slice().sort(function (a, b) { return (b.core ? 1 : 0) - (a.core ? 1 : 0); }).slice(0, 36).forEach(function (x) {
        var rr = x.core ? 12 : 7, row = Math.floor(bi / per), col = bi % per; bi++;
        ctx.beginPath(); ctx.arc(jx + 22 + col * 25 + (row % 2 ? 6 : 0), jy + jh - 20 - row * 22, rr, 0, Math.PI * 2); ctx.fillStyle = r.f.c; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
      });
      // list
      var tx0 = jx + jw + 40;
      ctx.fillStyle = '#4E0C08'; ctx.font = 'bold 36px "Playfair Display", Georgia, serif'; ctx.fillText(r.f.name, tx0, y + 70);
      var yy = y + 120;
      r.items.sort(function (a, b) { return (b.core ? 1 : 0) - (a.core ? 1 : 0); }).forEach(function (x) {
        ctx.beginPath(); ctx.arc(tx0 + 10, yy - 9, x.core ? 9 : 5, 0, Math.PI * 2); ctx.fillStyle = r.f.c; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#4E0C08'; ctx.stroke();
        ctx.fillStyle = '#1F1412'; ctx.font = (x.core ? 'bold ' : '') + '24px Poppins, sans-serif'; ctx.fillText(fitText(ctx, x.b, W - pad - 40 - tx0 - 30), tx0 + 30, yy); yy += lineH;
      });
      y += hh + 30;
    });
    ctx.fillStyle = '#F6D6CF'; ctx.font = '22px Poppins, sans-serif'; ctx.fillText('Big marbles: all the time. Small marbles: sometimes.', pad, H - 40);
    var done = function (url) { var a = document.createElement('a'); a.href = url; a.download = 'my-limiting-beliefs.png'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 100); };
    try { cv.toBlob(function (b) { if (b) done(URL.createObjectURL(b)); else done(cv.toDataURL('image/png')); }, 'image/png'); } catch (e) { done(cv.toDataURL('image/png')); }
    function roundRect(c, x, y0, w, hh2, rad) { c.beginPath(); c.moveTo(x + rad, y0); c.arcTo(x + w, y0, x + w, y0 + hh2, rad); c.arcTo(x + w, y0 + hh2, x, y0 + hh2, rad); c.arcTo(x, y0 + hh2, x, y0, rad); c.arcTo(x, y0, x + w, y0, rad); c.closePath(); }
    function fitText(c, t, max) { if (c.measureText(t).width <= max) return t; while (t.length > 4 && c.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; }
  }
  // the backpack scenes
  var BOX_PACK = [
    ['coaster', 'Going on a rollercoaster? Much harder with a backpack on.'],
    ['sleep', 'Trying to sleep? Lying on it all night isn’t comfy.'],
    ['work', 'Working? It sits on your shoulders at your desk, every single day.'],
    ['friends', 'Catching up with friends? It comes along too.']
  ];
  function packPerson(x, y, big) {
    var s = big || 1;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-22 -30c-10 0-16 8-16 18v26c0 6 4 10 10 10h12z" fill="#A8231F"/><circle cx="-26" cy="-4" r="3" fill="#E8338A"/><circle cx="-31" cy="4" r="3" fill="#F2B705"/><circle cx="-24" cy="8" r="2.5" fill="#5B8DD9"/>'
      + '<path d="M-16 24c0-30 6-44 16-44s16 14 16 44z" fill="#F4C2F7"/><circle cx="0" cy="-32" r="12" fill="#FFF4EE"/><circle cx="-4" cy="-33" r="1.4" fill="#4E0C08"/><circle cx="4" cy="-33" r="1.4" fill="#4E0C08"/><path d="M-4 -26q4-3 8 0"/></g>';
  }
  var BOX_SCENES = {
    coaster: '<path d="M10 120c30-80 60-80 90-40s60 40 100-50" stroke-width="2"/><path d="M10 128c30-80 60-80 90-40s60 40 100-50" stroke-width="1.4" stroke-dasharray="3 6"/><g class="bx-ride"><rect x="70" y="58" width="56" height="22" rx="8" fill="#F1F9A6"/>' + packPerson(98, 48, .8) + '</g>',
    sleep: '<rect x="20" y="86" width="170" height="24" rx="8" fill="#BFD7F2"/><path d="M20 110v14M190 110v14"/><rect x="26" y="74" width="34" height="14" rx="6" fill="#fff"/><g class="bx-toss"><path d="M60 82c10-14 60-14 90-10l10 14H60z" fill="#F4C2F7"/><circle cx="56" cy="70" r="11" fill="#FFF4EE"/><path d="M52 69h3M59 69h3"/><path d="M98 62c-6-12 22-16 22-2z" fill="#A8231F"/></g><text x="150" y="40" class="bx-z" stroke="none" fill="#4E0C08">z z</text>',
    work: '<rect x="96" y="80" width="100" height="8" rx="3" fill="#F1F9A6"/><path d="M110 88v36M182 88v36"/><rect x="128" y="56" width="44" height="26" rx="4" fill="#BFD7F2"/><path d="M122 82h56"/>' + '<g class="bx-hunch">' + packPerson(80, 98, .9) + '</g><path class="bx-sweat" d="M64 50c0 4-3 6-3 6s-3-2-3-6 3-6 3-6 3 2 3 6z" fill="#BFD7F2"/>',
    friends: packPerson(70, 100, .85) + '<g class="bx-bob2"><path d="M128 120c0-26 5-38 14-38s14 12 14 38z" fill="#BFD7F2"/><circle cx="142" cy="72" r="10" fill="#FFF4EE"/><circle cx="139" cy="71" r="1.2" fill="#4E0C08"/><circle cx="145" cy="71" r="1.2" fill="#4E0C08"/><path d="M138 77q4 3 8 0"/></g><path d="M92 46c6-10 22-10 28 0" stroke-dasharray="3 4"/><text x="104" y="40" stroke="none" fill="#E8338A" font-size="16">♥</text>'
  };
  // opts.embed: drawn inside the Breaking Out of Your Box resource (its "Your results" page), opts.go(tab) moves between its pages
  function BoxResultsView(root, opts) {
    opts = opts || {}; var EMB = !!opts.embed;
    var goTab = function (tab) { if (EMB && opts.go) { opts.go(tab); return; } try { localStorage.setItem('cmn-open-tab', tab); } catch (e) {} APP.go('BreakingOut.dc.html'); };
    if (!EMB) root.appendChild(pageHead('Breaking Out of Your Box · Step 1', 'Your results', 'Here’s what you found, and why it matters.'));
    var wrap = h('div', { class: 'bt-wrap bx' + (EMB ? ' bx-emb' : '') }, EMB ? [] : [back('Back to Breaking Out of Your Box', '#BreakingOut')]);
    root.appendChild(wrap);
    var list = boxPicked();
    if (!list.length) {
      wrap.appendChild(h('section', { class: 'bt-card2' }, [h('h2', { text: 'Nothing picked yet' }), h('p', { class: 'bt-sub', text: 'Go through the six levels in Step 1 first. Your results show up here.' }),
        h('a', { class: 'bt-btn lime', href: '#BreakingOut', onclick: function (e) { e.preventDefault(); goTab('audit'); }, text: 'Go to Step 1 →' })]));
      return;
    }
    var scrollTo = function (el) { setTimeout(function () { try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 60); };
    var nextBtn = function (label, fn) { var b = h('button', { class: 'bt-btn lime bx-next', type: 'button', text: label, onclick: function () { b.remove(); fn(); } }); return b; };

    // 1. the weight
    var sc = boxScale(list), s1 = h('section', { class: 'bt-card2 bx-sec' });
    s1.appendChild(h('span', { class: 'bt-wins-k', text: 'All of it, in one place' }));
    s1.appendChild(h('h2', { class: 'bx-h', text: 'Every belief you picked is a marble' }));
    s1.appendChild(sc.el);
    s1.appendChild(h('p', { class: 'bx-big' }, ['You picked ', h('b', { class: 'core', text: String(sc.core) }), sc.core === 1 ? ' core belief and ' : ' core beliefs and ', h('b', { class: 'part', text: String(sc.part) }), sc.part === 1 ? ' part-time one.' : ' part-time ones.']));
    s1.appendChild(h('div', { class: 'bx-two' }, [
      h('div', { class: 'bx-k core' }, [h('span', { class: 'bx-dot big', 'aria-hidden': 'true' }), h('div', null, [h('b', { text: 'Core beliefs · all the time' }), h('p', { text: 'These feel true almost all the time. They’re running the show in the background, so they’re the heavy ones.' })])]),
      h('div', { class: 'bx-k part' }, [h('span', { class: 'bx-dot', 'aria-hidden': 'true' }), h('div', null, [h('b', { text: 'Part-time beliefs · sometimes' }), h('p', { text: 'These pop up in certain moments, with certain people. Lighter, but you still carry them.' })])])]));
    s1.appendChild(h('p', { class: 'bx-woah', text: 'Woah. That’s a heavy load to carry around your whole life.' }));
    wrap.appendChild(s1);
    s1.appendChild(nextBtn('Where do they all come from? →', stage2));

    // 2. the Fierce 5
    function stage2() {
      var s2 = h('section', { class: 'bt-card2 bx-sec bx-f5' });
      s2.appendChild(h('span', { class: 'bt-wins-k', text: 'The Fierce 5' }));
      s2.appendChild(h('h2', { class: 'bx-h', text: 'It all comes back to five roots' }));
      s2.appendChild(h('p', { class: 'bt-sub', text: 'Every limiting belief grows from one of five deep roots. We call them the Fierce 5. They’re the core fears your brain decided to protect you from, usually when you were little, and every belief you picked fits into one of them. Each colour is one root.' }));
      var heap = h('div', { class: 'bx-heap', 'aria-hidden': 'true' });
      list.slice().sort(function () { return Math.random() - 0.5; }).forEach(function (x) { heap.appendChild(h('span', { class: 'bx-ball' + (x.core ? ' core' : ''), style: '--c:' + boxF5(x.f5).c, 'data-k': x.f5 })); });
      s2.appendChild(heap);
      var grid = h('div', { class: 'bx-jars' });
      BOX_F5.forEach(function (f) {
        var mine = list.filter(function (x) { return x.f5 === f.k; }).sort(function (a, b) { return (b.core ? 1 : 0) - (a.core ? 1 : 0); });
        var nc = mine.filter(function (x) { return x.core; }).length;
        var card = h('div', { class: 'bx-jc', style: '--c:' + f.c });
        card.appendChild(boxJar(f));
        card.appendChild(h('b', { class: 'bx-jn', text: f.name }));
        card.appendChild(h('span', { class: 'bx-jcount', text: mine.length ? nc + ' core · ' + (mine.length - nc) + ' part-time' : 'None picked' }));
        card.appendChild(h('p', { class: 'bx-jd', text: f.d }));
        if (mine.length) card.appendChild(h('ul', { class: 'bx-jl' }, mine.map(function (x) { return h('li', { class: x.core ? 'core' : '' }, [h('span', { class: 'bx-dot' + (x.core ? ' big' : ''), 'aria-hidden': 'true' }), x.b]); })));
        grid.appendChild(card);
      });
      s2.appendChild(grid);
      var sortBtn = h('button', { class: 'bt-btn lime', type: 'button', text: 'Sort my beliefs into their jars ✨', onclick: function () { sortBtn.disabled = true; sortThem(); } });
      s2.appendChild(h('div', { class: 'bt-row bx-sortrow' }, [sortBtn]));
      wrap.appendChild(s2); scrollTo(s2);
      function sortThem() {
        var balls = Array.prototype.slice.call(heap.querySelectorAll('.bx-ball')), stage = s2, sr = stage.getBoundingClientRect();
        balls.forEach(function (b, i) {
          var jar = grid.querySelector('.bx-jar[data-k="' + b.getAttribute('data-k') + '"] .bx-jfill'); if (!jar) return;
          setTimeout(function () {
            var a = b.getBoundingClientRect(), sr2 = stage.getBoundingClientRect();
            var ghost = h('span', { class: b.className + ' fly', style: '--c:' + b.style.getPropertyValue('--c') + ';left:' + (a.left - sr2.left) + 'px;top:' + (a.top - sr2.top) + 'px' });
            stage.appendChild(ghost); b.style.visibility = 'hidden';
            var put = h('span', { class: b.className + ' in', style: '--c:' + b.style.getPropertyValue('--c') });
            jar.appendChild(put); put.style.visibility = 'hidden';
            var t = put.getBoundingClientRect();
            requestAnimationFrame(function () { ghost.style.transform = 'translate(' + (t.left - a.left) + 'px,' + (t.top - a.top) + 'px)'; });
            setTimeout(function () { ghost.remove(); put.style.visibility = ''; }, 720);
          }, i * 55);
        });
        setTimeout(function () {
          heap.classList.add('gone'); grid.classList.add('sorted');
          sortBtn.parentNode.replaceChild(h('div', { class: 'bt-row' }, [h('button', { class: 'bt-btn ghost', type: 'button', text: '⬇ Save my jars as a picture', onclick: function () { boxSavePic(list); APP.toast('Saved. Check your downloads.'); } })]), sortBtn);
          s2.appendChild(nextBtn('So what does this mean for me? →', stage3));
        }, balls.length * 55 + 900);
      }
    }

    // 3. the backpack
    function stage3() {
      var s3 = h('section', { class: 'bt-card2 bx-sec bx-pack' });
      s3.appendChild(h('span', { class: 'bt-wins-k', text: 'Now imagine this' }));
      s3.appendChild(h('h2', { class: 'bx-h', text: 'You pick them all up and put them in a backpack' }));
      s3.appendChild(h('p', { class: 'bt-sub', text: 'Every marble, every jar. Then you carry that backpack everywhere you go, every day of your life.' }));
      var stage = h('div', { class: 'bx-scene' }), cap = h('p', { class: 'bx-cap', 'aria-live': 'polite' }), dots = h('div', { class: 'bx-dots' });
      s3.appendChild(stage); s3.appendChild(cap); s3.appendChild(dots);
      var fillIn = '<svg viewBox="0 0 220 140" aria-hidden="true"><g fill="none" stroke="#4E0C08" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + packPerson(110, 108, 1.2)
        + list.slice(0, 18).map(function (x, i) { return '<circle class="bx-into" cx="' + (60 + (i % 6) * 8) + '" cy="20" r="' + (x.core ? 4 : 2.6) + '" fill="' + boxF5(x.f5).c + '" style="animation-delay:' + (i * 0.12).toFixed(2) + 's"/>'; }).join('') + '</g></svg>';
      var i = -1, timer = null;
      function show(n) {
        stage.innerHTML = n < 0 ? fillIn : '<svg viewBox="0 0 220 140" aria-hidden="true"><g fill="none" stroke="#4E0C08" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + BOX_SCENES[BOX_PACK[n][0]] + '</g></svg>';
        cap.textContent = n < 0 ? 'Into the backpack they go…' : BOX_PACK[n][1];
        dots.innerHTML = ''; BOX_PACK.forEach(function (p, j) { dots.appendChild(h('button', { class: 'bx-d' + (j === n ? ' on' : ''), type: 'button', 'aria-label': 'Scene ' + (j + 1), onclick: function () { clearInterval(timer); i = j; show(j); } })); });
      }
      show(-1);
      setTimeout(function () { i = 0; show(0); timer = setInterval(function () { if (!document.body.contains(stage)) { clearInterval(timer); return; } i = (i + 1) % BOX_PACK.length; show(i); }, 3400); }, 2600);
      s3.appendChild(h('p', { class: 'bx-big', text: 'Putting the backpack down would be a lot easier, right?' }));
      s3.appendChild(h('p', { class: 'bt-sub', text: 'We’re going to start learning how to do that.' }));
      wrap.appendChild(s3); scrollTo(s3);
      s3.appendChild(nextBtn('How do I put it down? →', stage4));
    }

    // 4. what's next
    function stage4() {
      var s4 = h('section', { class: 'bt-card2 bx-sec bx-nextup' });
      s4.appendChild(h('span', { class: 'bt-wins-k', text: 'Lightening the load' }));
      s4.appendChild(h('h2', { class: 'bx-h', text: 'Proof makes the marbles smaller' }));
      s4.appendChild(svgEl('<svg viewBox="0 0 240 90" aria-hidden="true" class="bx-shrink"><g stroke="#4E0C08" stroke-width="2.2"><circle class="m1" cx="50" cy="50" r="26" fill="#E8338A"/><circle class="m2" cx="120" cy="50" r="26" fill="#F2B705"/><circle class="m3" cx="190" cy="50" r="26" fill="#5B8DD9"/></g><g fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.6"><path class="s1" d="M50 6l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/><path class="s2" d="M120 6l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/><path class="s3" d="M190 6l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></g></svg>'));
      s4.appendChild(h('p', { class: 'bt-sub', text: 'The first step is adding proof from your proof portfolio that contradicts these core beliefs. The more proof you add, the smaller the marbles get and the lighter your backpack becomes, until one day you can take it off completely.' }));
      s4.appendChild(h('p', { class: 'bt-sub', text: 'We’ll do that a bit later. First, head back to the course and watch the next video, all about programs. Then come back for Step 2, where we uncover the programs these beliefs created to keep you safe.' }));
      s4.appendChild(h('p', { class: 'bx-note', text: 'You’ll learn more about your backpack in Week 5.' }));
      var nx = null; try { nx = findLesson('w2l5'); } catch (e) {}
      s4.appendChild(h('div', { class: 'bt-row bx-end' }, [
        nx ? h('a', { class: 'bt-btn lime', href: isActivityCard(nx.l) ? lessonHref(nx.l) : '#Lesson-' + nx.l.id, text: 'Watch ' + nx.l.title + ' →' }) : h('a', { class: 'bt-btn lime', href: '#Course', text: 'Back to the course →' }),
        h('button', { class: 'bt-btn ghost', type: 'button', text: 'Go to Step 2: Programs', onclick: function () { goTab('decoder'); } })]));
      wrap.appendChild(s4); scrollTo(s4);
      try { sparkleBurst(s4); } catch (e) {}
    }
  }
  /* ---------------- Breaking Out of Your Box · Your results (Nov 2026) ----------------
     The "Your results" page inside the resource, straight after Step 1:
     1. the belief wheel: like a wheel of life, one slice per area of life, filled by how much they believe in that area
     2. the Fierce 5: their beliefs sort into five jars, with what each root is, where it comes from and what it protects them from
     3. save the map + jars to their Becoming Book (and it lives on Home)
     4. watch the Programs video, then come back for Step 2 */
  var BOX_AREAS = [
    { id: 'self', name: 'Self-worth', full: 'Self-worth & identity', c: '#E8338A' },
    { id: 'rel', name: 'Relationships', full: 'Relationships', c: '#F2675A' },
    { id: 'ach', name: 'Achievement', full: 'Achievement & productivity', c: '#F2B705' },
    { id: 'perf', name: 'Perfectionism', full: 'Perfectionism & failure', c: '#7B5BA6' },
    { id: 'vis', name: 'Being seen', full: 'Visibility & being seen', c: '#2E8B84' },
    { id: 'safe', name: 'Safety', full: 'Safety & control', c: '#5B8DD9' }
  ];
  var BOX_F5_MORE = {
    worthy: { from: 'It often starts when love, attention or approval seemed to depend on what you did, how good you were, or how little you needed.', protect: 'Being a burden, being left out, or being seen as “too much”.', sounds: 'I have to earn it. I don’t deserve a break. Who am I to ask for that?' },
    good: { from: 'It often starts with high expectations, criticism or being compared, so your brain decided the safest thing was to be perfect.', protect: 'Criticism, embarrassment and being “found out”.', sounds: 'It’s not good enough yet. Anyone could have done that. I should be better by now.' },
    loved: { from: 'It often starts when your feelings or the real you got pushed away, so you learned to become who other people needed.', protect: 'Rejection, and people leaving.', sounds: 'They’ll leave if they really knew me. I need to keep everyone happy. I’m too much.' },
    safe: { from: 'It often starts when life felt unpredictable, chaotic or scary, so your brain learned to stay on guard.', protect: 'Being caught off guard, or getting hurt again.', sounds: 'What if something goes wrong? I need to stay in control. Don’t get your hopes up.' },
    capable: { from: 'It often starts when you had to cope alone too young, or when others did things for you instead of trusting you to.', protect: 'Failing, being exposed, or relying on someone who lets you down.', sounds: 'I can’t do this. I’ll just do it myself. I’d be shit at that.' }
  };
  function boxAreaScores() {
    var d = pdData(), fq = d.freq || {}, tk = d.ticked || {};
    return BOX_AREAS.map(function (a) {
      var items = PD_TEXT[a.id] || [], core = 0, part = 0;
      items.forEach(function (b, i) { var k = a.id + '-' + i, v = fq[k] || (tk[k] ? 'some' : ''); if (v === 'all') core++; else if (v === 'some') part++; });
      var pct = items.length ? Math.round((core * 2 + part) / (items.length * 2) * 100) : 0;
      return { a: a, core: core, part: part, n: items.length, pct: pct };
    });
  }
  // the wheel, as svg markup. anim: slices grow in
  // opts.vb: viewBox, opts.label: aria label start. s.fill (0-1) sets how far a slice reaches, else s.pct / 100
  function boxWheel(scores, anim, opts) {
    opts = opts || {}; var cx = 200, cy = 190, R = 130, r0 = 16, out = '', lab = '', st = 360 / scores.length;
    var pt = function (r, deg) { var t = (deg - 90) * Math.PI / 180; return [(cx + r * Math.cos(t)).toFixed(1), (cy + r * Math.sin(t)).toFixed(1)]; };
    var wedge = function (r, d0, d1) { var a = pt(r, d0), b = pt(r, d1), c0 = pt(r0, d0), c1 = pt(r0, d1); return 'M' + c0 + 'L' + a + 'A' + r + ' ' + r + ' 0 0 1 ' + b + 'L' + c1 + 'A' + r0 + ' ' + r0 + ' 0 0 0 ' + c0 + 'Z'; };
    scores.forEach(function (s, i) {
      var d0 = i * st + 1.5, d1 = (i + 1) * st - 1.5, fl = s.fill != null ? s.fill : s.pct / 100, rr = s.pct ? r0 + (R - r0) * Math.max(0.08, fl) : 0;
      out += '<path d="' + wedge(R, d0, d1) + '" fill="#FFFFFF" stroke="#EAD9D4" stroke-width="1.2"/>';
      [0.25, 0.5, 0.75].forEach(function (f) { var rq = r0 + (R - r0) * f, a = pt(rq, d0), b = pt(rq, d1); out += '<path d="M' + a + 'A' + rq + ' ' + rq + ' 0 0 1 ' + b + '" fill="none" stroke="#EAD9D4" stroke-width="1" stroke-dasharray="3 4"/>'; });
      if (rr) out += '<path class="bx-wslice" d="' + wedge(rr, d0, d1) + '" fill="' + s.a.c + '" stroke="#4E0C08" stroke-width="2.2" stroke-linejoin="round" style="transform-origin:' + cx + 'px ' + cy + 'px;' + (anim ? 'animation-delay:' + (0.2 + i * 0.18).toFixed(2) + 's' : 'animation:none') + '"/>';
      var mid = (d0 + d1) / 2, lp = pt(R + 30, mid), anchor = mid > 20 && mid < 160 ? 'start' : mid > 200 && mid < 340 ? 'end' : 'middle';
      var dy = mid > 100 && mid < 260 ? 12 : 0;
      var nm = s.a.name, two = opts.split && /^I’m not /.test(nm); lab += '<text x="' + lp[0] + '" y="' + (+lp[1] + dy - (two ? 24 : 8)).toFixed(1) + '" text-anchor="' + anchor + '" class="bx-wl">' + (two ? '<tspan>I’m not</tspan><tspan x="' + lp[0] + '" dy="16">' + nm.replace(/^I’m not /, '') + '</tspan>' : nm) + '</text><text x="' + lp[0] + '" y="' + (+lp[1] + dy + 10).toFixed(1) + '" text-anchor="' + anchor + '" class="bx-wp" fill="' + (s.a.id === 'ach' || s.a.id === 'good' ? '#B07D00' : s.a.c) + '">' + s.pct + '%</text>';
    });
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r0 + '" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2.2"/>';
    return '<svg viewBox="' + (opts.vb || '-50 0 500 390') + '" role="img" aria-label="' + (opts.label || 'Your belief wheel.') + ' ' + scores.map(function (s) { return s.a.full + ' ' + s.pct + ' percent'; }).join(', ') + '">' + out + lab + '</svg>';
  }
  function boxWheelBlock(anim, compact) {
    var sc = boxAreaScores(), ranked = sc.slice().sort(function (a, b) { return b.pct - a.pct; }), top = ranked[0];
    var el = h('div', { class: 'bx-wheelwrap' });
    var w = svgEl(boxWheel(sc, anim)); w.classList.add('bx-wheel'); el.appendChild(w);
    if (top && top.pct) {
      var tied = ranked.filter(function (x) { return x.pct === top.pct; });
      el.appendChild(h('p', { class: 'bx-big bx-wtop' }, ['Your beliefs hit hardest in ', h('b', { style: 'color:' + top.a.c, text: tied.map(function (x) { return x.a.full.toLowerCase(); }).join(' and ') }), '.']));
    }
    if (!compact) el.appendChild(h('ul', { class: 'bx-wlist' }, ranked.map(function (s) {
      return h('li', null, [h('span', { class: 'bx-wn', text: s.a.full }), h('span', { class: 'bx-wbar' }, [h('i', { style: 'width:' + s.pct + '%;background:' + s.a.c })]), h('span', { class: 'bx-wc', text: s.core + ' core · ' + s.part + ' part-time' })]);
    })));
    return el;
  }
  // the jars, with their beliefs listed underneath (titled All the time / Sometimes). fill: put the balls in now
  function boxJarGrid(list, fill, small) {
    var grid = h('div', { class: 'bx-jars' + (fill ? ' sorted' : '') + (small ? ' mini' : '') });
    BOX_F5.forEach(function (f) {
      var mine = list.filter(function (x) { return x.f5 === f.k; }), core = mine.filter(function (x) { return x.core; }), part = mine.filter(function (x) { return !x.core; });
      var card = h('div', { class: 'bx-jc', style: '--c:' + f.c, 'data-k': f.k }), jar = boxJar(f);
      if (fill) mine.slice().sort(function (a, b) { return (b.core ? 1 : 0) - (a.core ? 1 : 0); }).forEach(function (x) { jar.querySelector('.bx-jfill').appendChild(h('span', { class: 'bx-ball in' + (x.core ? ' core' : ' half'), style: '--c:' + f.c })); });
      card.appendChild(jar); card.appendChild(h('b', { class: 'bx-jn', text: f.name }));
      if (small) { card.appendChild(h('span', { class: 'bx-jcount', text: String(mine.length) })); grid.appendChild(card); return; }
      // six rows per card, so "All the time" and "Sometimes" line up across the cards
      [['All the time', core, true], ['Sometimes', part, false]].forEach(function (g) {
        card.appendChild(h('span', { class: 'bx-jlt' + (g[1].length ? '' : ' none'), text: g[0] }));
        card.appendChild(g[1].length ? h('ul', { class: 'bx-jl' }, g[1].map(function (x) { return h('li', { class: g[2] ? 'core' : '' }, [h('span', { class: 'bx-dot' + (g[2] ? ' big' : ''), 'aria-hidden': 'true' }), x.b]); })) : h('span', { class: 'bx-jnone', text: 'None' }));
      });
      grid.appendChild(card);
    });
    return grid;
  }
  function boxJarsStatic(list, small) { return boxJarGrid(list, true, small); }
  // the root that weighs the most (core counts double)
  function boxTopRoot(list) {
    return BOX_F5.map(function (f) { var m = list.filter(function (x) { return x.f5 === f.k; }); return { f: f, w: m.filter(function (x) { return x.core; }).length * 2 + m.filter(function (x) { return !x.core; }).length, mine: m }; }).sort(function (a, b) { return b.w - a.w; });
  }
  // a hand-drawn circle round the jar that impacts them most
  function boxCircleJar(grid, k) {
    var card = grid.querySelector('.bx-jc[data-k="' + k + '"]'); if (!card) return;
    card.classList.add('top');
    var ring = svgEl('<svg class="bx-ring" viewBox="0 0 200 160" preserveAspectRatio="none" aria-hidden="true"><path d="M100 8C46 6 8 34 8 78s40 74 94 74 92-30 90-76S150 10 92 12c-30 1-50 8-62 18" fill="none" stroke="#E8338A" stroke-width="4" stroke-linecap="round" pathLength="1"/></svg>');
    card.appendChild(ring);
  }
  // the scale: their beliefs on one side, their proof that the opposite is true on the other
  function boxProofScale(list, nProof) {
    var wB = list.filter(function (x) { return x.core; }).length * 2 + list.filter(function (x) { return !x.core; }).length, wP = nProof;
    var ang = wB + wP ? Math.max(-14, Math.min(14, (wP - wB) / Math.max(wB + wP, 1) * 18)) : 0;
    var dyL = (-120 * Math.sin(ang * Math.PI / 180)).toFixed(1), dyR = (120 * Math.sin(ang * Math.PI / 180)).toFixed(1);
    var marbles = '', stars = '';
    list.slice(0, 40).forEach(function (x, i) { var r = x.core ? 5.5 : 3.8, per = 9, row = Math.floor(i / per), col = i % per; marbles += '<circle class="bx-m" cx="' + (24 + col * 9 + (row % 2 ? 4 : 0)).toFixed(1) + '" cy="' + (108 - row * 8).toFixed(1) + '" r="' + r + '" fill="' + boxF5(x.f5).c + '" style="animation-delay:' + (0.2 + i * 0.03).toFixed(2) + 's"/>'; });
    for (var i = 0; i < Math.min(nProof, 30); i++) { var per = 6, row = Math.floor(i / per), col = i % per, cx = 262 + col * 15 + (row % 2 ? 7 : 0), cy = 104 - row * 13; stars += '<path class="bx-m" d="M' + cx + ' ' + (cy - 7) + 'l2.3 4.7 5.2.8-3.8 3.6.9 5.2-4.6-2.4-4.6 2.4.9-5.2-3.8-3.6 5.2-.8z" fill="#F2B705" stroke-width="1.2" style="animation-delay:' + (0.4 + i * 0.04).toFixed(2) + 's"/>'; }
    var svg = '<svg viewBox="0 -30 360 270" role="img" aria-label="A scale. Your limiting beliefs on one side, ' + nProof + ' pieces of proof on the other."><g fill="none" stroke="#4E0C08" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'
      + '<path d="M180 50l-24 160h48z" fill="#F4C2F7"/><path d="M130 214h100" stroke-width="3"/>'
      + '<g class="bx-beam" style="--a:' + ang.toFixed(1) + 'deg"><path d="M60 50h240" stroke-width="5"/></g>'
      + '<g class="bx-pan" style="--dy:' + dyL + 'px"><path d="M60 50v40M60 50L28 90M60 50l32 40" stroke-width="1.6"/><path d="M10 90h100c-4 26-24 38-50 38S14 116 10 90z" fill="#FFF4EE"/>' + marbles + '<text x="60" y="150" text-anchor="middle" class="bx-lab" stroke="none" fill="#4E0C08">Your beliefs</text></g>'
      + '<g class="bx-pan" style="--dy:' + dyR + 'px"><path d="M300 50v40M300 50l-32 40M300 50l32 40" stroke-width="1.6"/><path d="M250 90h100c-4 26-24 38-50 38s-46-12-50-38z" fill="#FFF4EE"/>' + stars + '<text x="300" y="150" text-anchor="middle" class="bx-lab" stroke="none" fill="#4E0C08">Your proof</text></g>'
      + '<circle cx="180" cy="50" r="7" fill="#F1F9A6"/></g></svg>';
    var el = svgEl(svg); el.classList.add('bx-scale'); return el;
  }
  // little hand-drawn pictures, in the same style as the step cards
  // a stick person, same as the front page drawings of Breaking Out of Your Box
  function boxBoxPerson(x, y, face) {
    var f = face === 'wow' ? '<circle cx="' + (x - 2.5) + '" cy="' + (y - 1) + '" r="1.1" fill="#4E0C08" stroke="none"/><circle cx="' + (x + 2.5) + '" cy="' + (y - 1) + '" r="1.1" fill="#4E0C08" stroke="none"/><circle cx="' + x + '" cy="' + (y + 3) + '" r="1.6" stroke-width="1.3"/>'
      : face === 'sleep' ? '<path d="M' + (x - 4) + ' ' + (y - 1) + 'h2.6M' + (x + 1.4) + ' ' + (y - 1) + 'h2.6M' + (x - 2) + ' ' + (y + 3) + 'h4" stroke-width="1.4"/>'
      : '<circle cx="' + (x - 2.5) + '" cy="' + (y - 1) + '" r="1.1" fill="#4E0C08" stroke="none"/><circle cx="' + (x + 2.5) + '" cy="' + (y - 1) + '" r="1.1" fill="#4E0C08" stroke="none"/><path d="M' + (x - 2.6) + ' ' + (y + 2.6) + 'q2.6 2.2 5.2 0" stroke-width="1.4"/>';
    return '<g stroke="#4E0C08" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="' + x + '" cy="' + y + '" r="7" fill="#FFFFFF" stroke-width="2"/>' + f
      + '<path d="M' + x + ' ' + (y + 7) + 'L' + x + ' ' + (y + 21) + '" stroke-width="2.6"/><path d="M' + (x - 8) + ' ' + (y + 17) + 'L' + x + ' ' + (y + 12) + 'L' + (x + 8) + ' ' + (y + 17) + '" stroke-width="2.4"/><path d="M' + (x - 6) + ' ' + (y + 31) + 'L' + x + ' ' + (y + 21) + 'L' + (x + 6) + ' ' + (y + 31) + '" stroke-width="2.4"/></g>';
  }
  var BOX_PROGS_ART = '<svg viewBox="0 0 200 150" aria-hidden="true">' + PP_HAND + '<g filter="url(#ppw)" fill="none" stroke="#4E0C08" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M78 112h44V72H78z" fill="#FBE6FC"/><path d="M78 72l-8-10M122 72l8-10"/>' + boxBoxPerson(100, 86).replace(/ r="9"/, ' r="7"')
    + '<path d="M100 92m-70 0a70 50 0 1 0 140 0a70 50 0 1 0 -140 0" stroke-dasharray="4 6" stroke-width="1.6" stroke="#A8231F"/>'
    + '<g class="pp-orbit"><g font-family="Poppins,sans-serif" font-size="8" font-weight="600" stroke="none" fill="#4E0C08">'
    + '<rect x="14" y="20" width="70" height="18" rx="9" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.6"/><text x="49" y="32" text-anchor="middle">people pleasing</text>'
    + '<rect x="114" y="18" width="66" height="18" rx="9" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.6"/><text x="147" y="30" text-anchor="middle">perfectionism</text>'
    + '<rect x="4" y="80" width="60" height="18" rx="9" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.6"/><text x="34" y="92" text-anchor="middle">overthinking</text>'
    + '<rect x="138" y="82" width="58" height="18" rx="9" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.6"/><text x="167" y="94" text-anchor="middle">overworking</text>'
    + '<rect x="70" y="128" width="60" height="18" rx="9" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.6"/><text x="100" y="140" text-anchor="middle">avoiding</text></g></g>'
    + '</g></svg>';
  var BOX_AWARE = [
    ['Unaware', 'You didn’t know the box was there.', '<svg viewBox="0 0 150 110">' + PP_HAND + '<g filter="url(#ppw)" fill="none" stroke="#4E0C08" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M35 98h80V40H35z" stroke="#C9A39B" stroke-dasharray="2 7" stroke-width="1.6"/>' + boxBoxPerson(75, 66, 'sleep') + '<path class="pp-zz" d="M95 30h8l-8 8h8M108 18h6l-6 6h6" stroke-width="1.6"/><path d="M20 98h110" stroke-width="1.6"/></g></svg>'],
    ['Aware', 'Then you realise you’re in a box, and its walls are made of your limiting beliefs.', '<svg viewBox="0 0 150 110">' + PP_HAND + '<g filter="url(#ppw)" fill="none" stroke="#4E0C08" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M28 100h94V30H28z" fill="#FBE6FC"/><path d="M28 30l-12-14M122 30l12-14"/><path d="M28 30v70M44 30v70M106 30v70M122 30v70" stroke-width="1.4" stroke="#C9A39B"/><g stroke="none" fill="#4E0C08" font-size="8.5" font-weight="700" font-family="Poppins,sans-serif" text-anchor="middle"><text transform="translate(39 65) rotate(-90)">not enough</text><text transform="translate(111 65) rotate(90)">too much</text></g>' + boxBoxPerson(75, 64, 'wow') + '<path class="pp-bang" d="M75 38v8M75 50v1" stroke="#E8338A" stroke-width="3"/><path d="M8 100h134" stroke-width="1.6"/></g></svg>'],
    ['The programs', 'Around it sit the programs that keep you from stepping out. We’ll get to those soon.', BOX_PROGS_ART]
  ];
  // stepping out of the box, with the proof lighting the way, into the bigger box it was inside all along
  var BOX_BIGGER = '<svg viewBox="0 0 320 190">' + PP_HAND + '<g filter="url(#ppw)" fill="none" stroke="#4E0C08" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'
    + '<rect x="8" y="8" width="304" height="174" rx="10" fill="#FFFBEA" stroke-dasharray="7 6" stroke="#A8231F"/>'
    + '<text x="160" y="28" text-anchor="middle" stroke="none" fill="#A8231F" font-family="Poppins,sans-serif" font-size="11" font-weight="700" letter-spacing="1">THE BIGGER BOX</text>'
    + '<path d="M30 168h76v-56H30z" fill="#FBE6FC"/><path d="M30 112l-10-12M106 112l8-14"/><text x="68" y="146" text-anchor="middle" stroke="none" fill="#4E0C08" font-family="Poppins,sans-serif" font-size="9" font-weight="700">old box</text>'
    + '<g class="bx-stepout">' + boxBoxPerson(130, 132) + '</g>'
    + '<g class="bx-trail" fill="#F2B705" stroke-width="1.4">'
    + [[162, 150], [188, 132], [214, 116], [240, 102], [264, 86], [288, 70]].map(function (p, i) { var x = p[0], y = p[1], r = 5 + i * 0.8; return '<path style="animation-delay:' + (i * 0.25).toFixed(2) + 's" d="M' + x + ' ' + (y - r) + 'l' + (r * .3).toFixed(1) + ' ' + (r * .65).toFixed(1) + ' ' + (r * .7).toFixed(1) + ' ' + (r * .1).toFixed(1) + '-' + (r * .52).toFixed(1) + ' ' + (r * .5).toFixed(1) + ' ' + (r * .12).toFixed(1) + ' ' + (r * .72).toFixed(1) + '-' + (r * .62).toFixed(1) + '-' + (r * .33).toFixed(1) + '-' + (r * .62).toFixed(1) + ' ' + (r * .33).toFixed(1) + ' ' + (r * .12).toFixed(1) + '-' + (r * .72).toFixed(1) + '-' + (r * .52).toFixed(1) + '-' + (r * .5).toFixed(1) + ' ' + (r * .7).toFixed(1) + '-' + (r * .1).toFixed(1) + 'z"/>'; }).join('')
    + '</g><text x="232" y="174" text-anchor="middle" stroke="none" fill="#4E0C08" font-family="Poppins,sans-serif" font-size="10" font-weight="600">your proof lights the way</text>'
    + '</g></svg>';
  // the box, drawn out in detail with their own beliefs on the walls
  function boxDiagram(list) {
    var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '’'); };
    var cut = function (t, n) { t = String(t).replace(/'/g, '’'); return t.length > n ? t.slice(0, n - 1).replace(/[ ,]+$/, '') + '…' : t; };
    var pick = list.filter(function (x) { return x.core; }).concat(list.filter(function (x) { return !x.core; })).map(function (x) { return x.b; });
    pick = pick.slice(0, 8).sort(function (a, b) { return a.length - b.length; });
    var def = ['I’m not good enough', 'I’m too much', 'I’m not safe', 'I can’t cope'];
    for (var i = 0; pick.length < 4; i++) pick.push(def[i]);
    var w = pick.slice(0, 4).map(function (t) { return esc(cut(t, 24)); });
    var g = '<g stroke="#4E0C08" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none">';
    var svg = '<svg viewBox="0 0 360 300" role="img" aria-label="Your box. The walls are your limiting beliefs: ' + w.join(', ') + '. Around it are your programs.">' + PP_HAND + '<g filter="url(#ppw)">'
      // programs ring + bubbles
      + '<ellipse cx="180" cy="168" rx="166" ry="122" fill="none" stroke="#A8231F" stroke-width="1.6" stroke-dasharray="5 7"/>'
      + g + '<path d="M96 86h168v170H96z" fill="#FBE6FC"/><path d="M96 86l-20-26M264 86l20-26"/><path d="M118 108h124v126H118z" fill="#FFF9F6" stroke-width="1.6"/><path d="M96 86l22 22M264 86l-22 22M96 256l22-22M264 256l-22-22" stroke-width="1.6"/></g>'
      + '<g font-family="Poppins,sans-serif" font-weight="700" fill="#4E0C08" text-anchor="middle" font-size="9.5">'
      + '<text transform="translate(109 171) rotate(-90)">' + w[0] + '</text><text transform="translate(251 171) rotate(90)">' + w[1] + '</text>'
      + '<text x="180" y="101">' + w[2] + '</text><text x="180" y="249">' + w[3] + '</text></g>'
      + boxBoxPerson(180, 158, 'wow')
      + '<g font-family="Poppins,sans-serif" font-size="9" font-weight="600" fill="#4E0C08" stroke="#4E0C08" stroke-width="1.5">'
      + '<rect x="18" y="26" width="86" height="20" rx="10" fill="#F1F9A6"/><text x="61" y="40" text-anchor="middle" stroke="none">people pleasing</text>'
      + '<rect x="262" y="26" width="80" height="20" rx="10" fill="#F1F9A6"/><text x="302" y="40" text-anchor="middle" stroke="none">perfectionism</text>'
      + '<rect x="8" y="232" width="76" height="20" rx="10" fill="#F1F9A6"/><text x="46" y="246" text-anchor="middle" stroke="none">overthinking</text>'
      + '<rect x="278" y="232" width="74" height="20" rx="10" fill="#F1F9A6"/><text x="315" y="246" text-anchor="middle" stroke="none">overworking</text></g>'
      // numbered markers
      + [[136, 126, 1], [204, 150, 2], [32, 82, 3], [180, 278, 4]].map(function (m) { return '<g><circle cx="' + m[0] + '" cy="' + m[1] + '" r="10" fill="#E8338A" stroke="#4E0C08" stroke-width="2"/><text x="' + m[0] + '" y="' + (m[1] + 4) + '" text-anchor="middle" font-family="Poppins,sans-serif" font-size="11" font-weight="700" fill="#fff">' + m[2] + '</text></g>'; }).join('')
      + '<g fill="#F2B705" stroke="#4E0C08" stroke-width="1.2" class="bx-trail"><path d="M206 268l2 4 4.4.6-3.2 3 .8 4.4-4-2.1-4 2.1.8-4.4-3.2-3 4.4-.6z"/><path d="M224 272l2 4 4.4.6-3.2 3 .8 4.4-4-2.1-4 2.1.8-4.4-3.2-3 4.4-.6z" style="animation-delay:.4s"/><path d="M242 268l2 4 4.4.6-3.2 3 .8 4.4-4-2.1-4 2.1.8-4.4-3.2-3 4.4-.6z" style="animation-delay:.8s"/></g>'
      + '</g></svg>';
    var el = h('div', { class: 'bx-diagram' });
    var art = svgEl(svg); art.classList.add('bx-diagart'); el.appendChild(art);
    var key = [
      ['The walls', 'Each wall is one of your limiting beliefs. These ones are yours, straight from your answers. Your brain built them when you were little, out of what you went through and what you were told, and it built them to keep you safe.'],
      ['You, inside', 'From the inside, you can’t see the walls. They don’t feel like beliefs, they feel like facts: “just how life is” or “just who I am”. That’s why you can feel stuck without being able to put your finger on why.'],
      ['The programs', 'Around the outside are your programs, like people pleasing, perfectionism and overthinking. They’re the habits your brain installed to guard the walls. Every time you go to step out, they pull you back in. More on these in Step 2.'],
      ['The way out', 'Your proof is how you get out. Each piece is evidence that a wall isn’t true. The more you collect, the thinner the walls get, until one day you can step right through them.']
    ];
    el.appendChild(h('ol', { class: 'bx-key' }, key.map(function (k) { return h('li', null, [h('b', { text: k[0] }), h('span', { text: k[1] })]); })));
    return el;
  }
  function boxCards(items) {
    var el = h('div', { class: 'bt-rsteps bx-rsteps' });
    items.forEach(function (st, i) { var art = h('span', { class: 'bt-rs-art', 'aria-hidden': 'true' }); art.innerHTML = st[2]; el.appendChild(h('div', { class: 'bt-rs' }, [h('span', { class: 'bt-rs-h' }, [h('b', { text: String(i + 1) }), h('span', { text: st[0] })]), art, h('span', { class: 'bt-rs-t', text: st[1] })])); });
    return el;
  }
  // the video for the learning hierarchy bit (paste the embed link in here when it's ready)
  var BOX_LEARN_VIDEO = 'https://player.vimeo.com/video/1245020790?title=0&byline=0&portrait=0&dnt=1&playsinline=0';
  // true once the portrait (9:16) version is uploaded: the player then fills a phone screen
  var BOX_LEARN_PORTRAIT = false;
  var BOX_STAGES = [
    ['Unconsciously incompetent', 'You don’t know what you don’t know.'],
    ['Consciously incompetent', 'You can see it now, but you don’t know how to change it yet.'],
    ['Consciously competent', 'You can do it, but it takes effort and thought.'],
    ['Unconsciously competent', 'It’s just who you are now. No thinking needed.']
  ];
  var BOX_LADDER = '<svg class="bx-ladder" viewBox="0 0 340 150" aria-hidden="true"><g fill="none" stroke="#4E0C08" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M10 140h320" stroke-width="2"/>'
    + '<path d="M14 140v-24h76v24z" fill="#F3E7E3"/><path d="M90 140v-50h78v50z" fill="#F4C2F7"/><path d="M168 140v-76h78v76z" fill="#FFFFFF"/><path d="M246 140v-102h80v102z" fill="#FFFFFF"/>'
    + '<text x="52" y="134" text-anchor="middle" font-size="16" font-weight="700" fill="#4E0C08" stroke="none">1</text><text x="129" y="122" text-anchor="middle" font-size="16" font-weight="700" fill="#4E0C08" stroke="none">2</text><text x="207" y="108" text-anchor="middle" font-size="16" font-weight="700" fill="#4E0C08" stroke="none">3</text><text x="286" y="96" text-anchor="middle" font-size="16" font-weight="700" fill="#4E0C08" stroke="none">4</text>'
    + '<g class="bx-climber">' + '<circle cx="129" cy="52" r="8" fill="#FFFFFF" stroke-width="2"/><circle cx="126" cy="51" r="1.2" fill="#4E0C08" stroke="none"/><circle cx="132" cy="51" r="1.2" fill="#4E0C08" stroke="none"/><path d="M126 55q3 2.4 6 0" stroke-width="1.4"/><path d="M129 60v16" stroke-width="2.6"/><path d="M120 70l9-5 9-3" stroke-width="2.4"/><path d="M122 89l7-13 7 13" stroke-width="2.4"/>' + '</g>'
    + '<path class="bx-twinkle" d="M286 14l2.5 5 5.5.8-4 4 1 5.5-5-2.6-5 2.6 1-5.5-4-4 5.5-.8z" fill="#F2B705" stroke-width="1.4"/>'
    + '<path d="M152 52c10-8 20-10 30-8" stroke-dasharray="3 5" stroke-width="1.6"/><path d="M178 40l5 4-6 3" stroke-width="1.6"/>'
    + '</g></svg>';
  function boxSaved() { var d = pdData(); return d.mapSaved || 0; }
  function boxSaveToBook() { var d = pdData(); d.mapSaved = Date.now(); wr(PD, d); }
  // Home + Becoming Book: the map and jars, small
  function boxMapCard(where) {
    var list = boxPicked(); if (!list.length) return null;
    var c = h('section', { class: 'bt-card2 bx-mapcard' + (where === 'book' ? ' inbook' : '') });
    if (where !== 'book') { c.appendChild(h('span', { class: 'bt-wins-k', text: 'Breaking Out of Your Box' })); c.appendChild(h('h2', { text: 'Your belief map' })); }
    c.appendChild(boxWheelBlock(false, where !== 'book'));
    c.appendChild(h('h3', { class: 'bx-h3', text: 'Your Fierce 5 jars' }));
    c.appendChild(boxJarsStatic(list, true));
    if (where !== 'book' && !COACH) c.appendChild(h('div', { class: 'bt-row' }, [h('button', { class: 'bt-btn ghost', type: 'button', text: 'See my full results', onclick: function () { try { localStorage.setItem('cmn-open-tab', 'results'); } catch (e) {} APP.go('BreakingOut.dc.html'); } })]));
    return c;
  }
  function BoxMapView(root, opts) {
    opts = opts || {}; var EMB = !!opts.embed;
    var goTab = function (tab) { if (EMB && opts.go) { opts.go(tab); return; } try { localStorage.setItem('cmn-open-tab', tab); } catch (e) {} APP.go('BreakingOut.dc.html'); };
    root.classList.add('bt-light');
    var wrap = h('div', { class: 'bt-wrap bx bx-res' + (EMB ? ' bx-emb' : '') }, EMB ? [] : [back('Back to Breaking Out of Your Box', '#BreakingOut')]);
    root.appendChild(wrap);
    var list = boxPicked();
    if (!list.length) {
      wrap.appendChild(h('section', { class: 'bx-lsec' }, [h('h2', { class: 'bx-h', text: 'Nothing picked yet' }), h('p', { class: 'bt-sub', text: 'Go through the six levels in Step 1 first. Your results show up here.' }),
        h('button', { class: 'bt-btn lime', type: 'button', onclick: function () { goTab('audit'); }, text: 'Go to Step 1 →' })]));
      return;
    }
    var back2 = !!pdData().jarsSorted2, P = function (t, c) { return h('p', { class: c || 'bt-sub', text: t }); };

    // 0. the learning: laid out like the front page of the resource
    var ic = emblem('box'); if (ic) ic.classList.add('bt-rh-ic');
    wrap.appendChild(h('header', { class: 'bt-rh' }, [h('div', { class: 'bt-rh-k' }, [ic, h('span', { text: 'Breaking Out of Your Box · your results' })]),
      h('h1', { text: 'You just levelled up' }), h('p', { class: 'bt-rh-tag', text: 'Even if it doesn’t feel like it.' }),
      h('p', { class: 'bt-rh-lead', text: 'Before we look at your results, let’s talk about what just happened in your brain. There’s something called the learning hierarchy: the four stages we all move through whenever we learn something new.' })]));
    var s0 = h('section', { class: 'bx-lsec' });
    s0.appendChild(svgEl(BOX_LADDER));
    s0.appendChild(h('ol', { class: 'bx-stages' }, BOX_STAGES.map(function (st, i) { return h('li', { class: i === 1 ? 'here' : i === 0 ? 'past' : '' }, [h('b', { text: st[0] }), h('span', { text: st[1] }), i === 1 ? h('em', { class: 'bx-here', text: 'You are here' }) : null]); })));
    s0.appendChild(P('Before this test, you were unconsciously incompetent. Your limiting beliefs were there, running in the background, but you couldn’t see them.'));
    s0.appendChild(P('Now you’re consciously incompetent. You can see the limits that have made up your box, and all the reasons you’ve been feeling stuck. You just don’t know how to change them yet. That’s exactly where you’re meant to be.'));
    s0.appendChild(P('This stage can feel destabilising. Suddenly you can see why your reality isn’t how you want it to be. It’s like taking the red pill in The Matrix: the world you knew dissolves, and you realise you’ve been living in a box of your own making, one you never even knew was there. Or like Truman realising his whole life has been a TV show. (Both great movies. I highly recommend watching them!)'));
    s0.appendChild(P('So don’t be surprised if you’re feeling a little tender right now. Your box hasn’t changed. You’re just aware you’ve been living inside one.', 'bx-big'));
    s0.appendChild(h('h2', { class: 'bx-h', text: 'Why we needed to see the box' }));
    s0.appendChild(P('The whole point of this program is to step out of the box and finally live life the way you want to, not the way you always have.'));
    s0.appendChild(P('To do that, you first needed to know exactly what your box is made of. And if you haven’t picked up what I’m putting down: it’s made of your limiting beliefs.'));
    s0.appendChild(P('Now we can start tearing it down, wall by wall, and taking our first steps out.', 'bx-big'));
    s0.appendChild(h('h2', { class: 'bx-h', text: 'Your box, drawn out' }));
    s0.appendChild(P('Let’s look at your box properly, because once you can see how it works, you can start taking it apart.'));
    s0.appendChild(boxDiagram(list));
    s0.appendChild(h('h2', { class: 'bx-h', text: 'Where you are right now' }));
    s0.appendChild(P('Here’s the journey in three steps. You’ve just moved from step 1 to step 2.'));
    s0.appendChild(boxCards(BOX_AWARE));
    if (BOX_LEARN_VIDEO) {
      var vfr = h('iframe', { src: BOX_LEARN_VIDEO, title: 'The learning hierarchy', allow: 'autoplay; fullscreen; picture-in-picture', allowfullscreen: 'true', loading: 'lazy' });
      var vcov = h('button', { class: 'bx-vidplay', type: 'button', 'aria-label': 'Play the video full screen', onclick: function () {
        var fs = vfr.requestFullscreen || vfr.webkitRequestFullscreen || vfr.webkitEnterFullscreen;
        try { if (fs) { var pr = fs.call(vfr); if (pr && pr.catch) pr.catch(function () {}); } } catch (e) {}
        try { vfr.contentWindow.postMessage(JSON.stringify({ method: 'play' }), '*'); } catch (e) {}
        vcov.remove();
      } }, [h('span', { class: 'bx-vidplay-b', 'aria-hidden': 'true', text: '▶' }), h('span', { text: 'Tap to watch full screen' })]);
      s0.appendChild(h('div', { class: 'bx-vid' + (BOX_LEARN_PORTRAIT ? ' tall' : '') }, [vfr, vcov]));
    }
    else if (window.BT_DEMO || (window.BT_COURSE && BT_COURSE.isCoach && BT_COURSE.isCoach())) s0.appendChild(h('div', { class: 'bx-vidph' }, [h('b', { text: '🎬 Video goes here' }), h('span', { text: 'Only you can see this box. Send Claude the link when it’s ready.' })]));
    wrap.appendChild(s0);

    // 1. the wheel
    var s1 = h('section', { class: 'bx-lsec' });
    s1.appendChild(h('span', { class: 'bt-wins-k', text: 'Your belief map' }));
    s1.appendChild(h('h2', { class: 'bx-h', text: 'Where do your beliefs show up most?' }));
    s1.appendChild(P('Think of this as a wheel of life, but for your limiting beliefs. Each slice is an area of life. The fuller the slice, the more your beliefs are running the show there. (Beliefs you feel all the time count double.)'));
    s1.appendChild(boxWheelBlock(true));
    s1.appendChild(P('Your fullest slices are probably where life feels hardest right now. That isn’t a flaw in you. It’s where your brain has been working hardest to keep you safe.', 'bx-note'));
    wrap.appendChild(s1);

    // 2. the Fierce 5
    var nc = list.filter(function (x) { return x.core; }).length, ranked = boxTopRoot(list), big = ranked[0];
    var s2 = h('section', { class: 'bx-lsec bx-f5' });
    s2.appendChild(h('span', { class: 'bt-wins-k', text: 'The Fierce 5' }));
    s2.appendChild(h('h2', { class: 'bx-h', text: 'It all comes back to five roots' }));
    s2.appendChild(P('Every limiting belief grows from one of five deep roots. We call them the Fierce 5.'));
    s2.appendChild(P('They’re the core beliefs your brain created to protect you, and they’re built between the ages of 0 and 7, long before you had the words for them.'));
    s2.appendChild(P('Can you see the problem? We’re still living by them now, and we’re not 7 anymore.', 'bx-big'));
    s2.appendChild(P('No one taught us how to let go of them, or how to build new beliefs that actually help us get what we want in life.'));
    s2.appendChild(P('So step one is to disprove the old ones: show your brain that you’re not 7 anymore and these beliefs aren’t actually true. That’s where your proof portfolio comes in. And guess what? The proof you’ve already added is disproving some of these right now.'));
    s2.appendChild(h('p', { class: 'bt-sub' }, ['You picked ', h('b', { text: String(nc) }), nc === 1 ? ' belief you feel all the time and ' : ' beliefs you feel all the time and ', h('b', { text: String(list.length - nc) }), ' you feel sometimes. Each marble is one of your beliefs: the full ones are all the time, the half moons are sometimes.' + (back2 ? '' : ' Hit the button to sort them into their roots.')]));
    // the box: every belief as a coloured bubble, with its marble at the start (big = all the time, small = sometimes)
    var heap = h('div', { class: 'bx-heapbox' });
    heap.appendChild(h('span', { class: 'bx-heapk', text: 'Your box' }));
    var wl = list.slice().sort(function (a, b) { return (b.core ? 1 : 0) - (a.core ? 1 : 0) || BOX_F5.indexOf(boxF5(a.f5)) - BOX_F5.indexOf(boxF5(b.f5)); });
    heap.appendChild(h('div', { class: 'bx-pills bx-dotsbox' }, wl.map(function (x) {
      var f = boxF5(x.f5);
      return h('span', { class: 'bx-ball' + (x.core ? ' core' : ' half'), style: '--c:' + f.c, 'data-k': f.k, title: x.b.replace(/'/g, '’'), 'aria-hidden': 'true' });
    })));
    s2.appendChild(heap);
    // once sorted, the box turns into coloured sections, one per root, sized by how much of the box it makes up
    function boxSegs() {
      var tot = ranked.reduce(function (a, x) { return a + x.w; }, 0) || 1, mx = Math.max.apply(null, ranked.map(function (x) { return x.w; })) || 1;
      var sc = BOX_F5.map(function (f) { var x = ranked.filter(function (z) { return z.f.k === f.k; })[0]; var pc = Math.round(x.w / tot * 100); return { a: { name: f.name.replace(/’/g, '’'), full: f.name, c: f.c, id: f.k }, pct: pc, fill: x.w / mx }; });
      var el = h('div', { class: 'bx-f5wheel' });
      var w = svgEl(boxWheel(sc, true, { vb: '-60 -6 520 400', label: 'Your box, by root.', split: true })); w.classList.add('bx-wheel'); el.appendChild(w);
      el.appendChild(P('Each slice is one of the Fierce 5. The bigger the slice, the more of your box it makes up.', 'bx-wcap'));
      return el;
    }
    function regroup(anim) {
      var pills = heap.querySelector('.bx-pills'), seg = boxSegs();
      if (!anim) { heap.replaceWith(seg); heap = seg; return; }
      heap.classList.add('regroup');
      setTimeout(function () { heap.replaceWith(seg); heap = seg; seg.classList.add('segin'); }, 650);
    }
    if (back2) regroup(false);
    // the five jars, side by side in a line
    var row = h('div', { class: 'bx-jarrow' + (back2 ? ' sorted' : '') });
    BOX_F5.forEach(function (f) {
      var jc = h('div', { class: 'bx-jc', style: '--c:' + f.c, 'data-k': f.k }), jar = boxJar(f);
      if (back2) list.filter(function (x) { return x.f5 === f.k; }).sort(function (a, b) { return (b.core ? 1 : 0) - (a.core ? 1 : 0); }).forEach(function (x) { jar.querySelector('.bx-jfill').appendChild(h('span', { class: 'bx-ball in' + (x.core ? ' core' : ' half'), style: '--c:' + f.c })); });
      jc.appendChild(jar); jc.appendChild(h('b', { class: 'bx-jn', text: f.name }));
      row.appendChild(jc);
    });
    if (!back2) {
      var sortBtn = h('button', { class: 'bt-btn lime', type: 'button', text: 'Sort my beliefs into their jars ✨', onclick: function () { sortBtn.disabled = true; sortThem(); } });
      s2.appendChild(h('div', { class: 'bt-row bx-sortrow' }, [h('span', { class: 'bx-arrow', 'aria-hidden': 'true', text: '↓' }), sortBtn, h('span', { class: 'bx-arrow', 'aria-hidden': 'true', text: '↓' })]));
    }
    s2.appendChild(row);
    var grid = row;
    var after = h('div', { class: 'bx-after' });
    s2.appendChild(after);
    wrap.appendChild(s2);
    var restEl = h('div', { class: 'bx-rest' });
    wrap.appendChild(restEl);
    if (back2) showAfter();
    if (back2 && (window.BT_DEMO || (window.BT_COURSE && BT_COURSE.isCoach && BT_COURSE.isCoach()))) s2.insertBefore(h('button', { class: 'bt-btn ghost bx-replay', type: 'button', text: '↺ Replay the jar sort (only you see this)', onclick: function () { var dd = pdData(); delete dd.jarsSorted2; wr(PD, dd); root.innerHTML = ''; BoxMapView(root, opts); setTimeout(function () { try { root.querySelector('.bx-heapbox').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 100); } }), heap);
    // copies of each marble funnel down into the jars; the box keeps its own, so they can still see what it's made of
    function sortThem() {
      var bs = Array.prototype.slice.call(heap.querySelectorAll('.bx-ball'));
      try { row.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      setTimeout(function () {
        bs.forEach(function (b, i) {
          var jar = row.querySelector('.bx-jc[data-k="' + b.getAttribute('data-k') + '"] .bx-jfill'); if (!jar) return;
          setTimeout(function () {
            var a = b.getBoundingClientRect(), sr2 = s2.getBoundingClientRect();
            var ghost = h('span', { class: 'bx-ball fly' + (b.classList.contains('core') ? ' core' : ' half'), style: '--c:' + b.style.getPropertyValue('--c') + ';left:' + (a.left - sr2.left) + 'px;top:' + (a.top - sr2.top) + 'px' });
            s2.appendChild(ghost); b.classList.add('sent');
            var put = h('span', { class: 'bx-ball in' + (b.classList.contains('core') ? ' core' : ' half'), style: '--c:' + b.style.getPropertyValue('--c') });
            jar.appendChild(put); put.style.visibility = 'hidden';
            var t = put.getBoundingClientRect();
            requestAnimationFrame(function () { ghost.style.transform = 'translate(' + (t.left - a.left) + 'px,' + (t.top - a.top) + 'px)'; });
            setTimeout(function () { ghost.remove(); put.style.visibility = ''; }, 820);
          }, i * 70);
        });
        setTimeout(function () { try { var dd = pdData(); dd.jarsSorted2 = Date.now(); wr(PD, dd); } catch (e) {} row.classList.add('sorted'); var sr = s2.querySelector('.bx-sortrow'); if (sr) sr.remove(); try { heap.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} setTimeout(function () { regroup(true); }, 700); setTimeout(function () { showAfter(true); }, 1500); }, bs.length * 70 + 1100);
      }, 500);
    }
    function showAfter(fresh) {
      if (big && big.w) {
        boxCircleJar(row, big.f.k);
        after.appendChild(h('div', { class: 'bx-bigroot', style: '--c:' + big.f.c }, [h('span', { class: 'bt-wins-k', text: 'The Fierce 5 that impacts you most' }), h('b', { text: '“' + big.f.name + '”' }), h('p', { text: big.f.d })]));
      }
      // the breakdown: one card per root, worst first. Jar | All the time | Sometimes, and a bar to compare them
      var total = ranked.reduce(function (a, x) { return a + x.w; }, 0) || 1;
      after.appendChild(h('h3', { class: 'bx-h3', text: 'Your Fierce 5, broken down' }));
      after.appendChild(P('Here’s how much of your box each root makes up, with the beliefs that grew from it.'));
      after.appendChild(h('div', { class: 'bx-bds' }, ranked.map(function (x, i) {
        var f = x.f, m = BOX_F5_MORE[f.k] || {}, pc = Math.round(x.w / total * 100);
        var core = x.mine.filter(function (y) { return y.core; }), part = x.mine.filter(function (y) { return !y.core; });
        var card = h('div', { class: 'bx-bd' + (i === 0 && x.w ? ' top' : ''), style: '--c:' + f.c });
        card.appendChild(h('div', { class: 'bx-bdh' }, [h('b', { text: f.name }), h('span', { class: 'bx-bdp', text: pc + '% of your box' })]));
        card.appendChild(h('span', { class: 'bx-bdbar stack', role: 'img', 'aria-label': f.name + ' is ' + pc + ' percent of your box' }, ranked.filter(function (z) { return z.w; }).map(function (z) { return h('i', { class: z.f.k === f.k ? 'on' : '', style: 'flex:' + z.w + ' 1 0;background:' + z.f.c, title: z.f.name }); })));
        var jar = boxJar(f); x.mine.slice().sort(function (a, b) { return (b.core ? 1 : 0) - (a.core ? 1 : 0); }).forEach(function (y) { jar.querySelector('.bx-jfill').appendChild(h('span', { class: 'bx-ball in' + (y.core ? ' core' : ' half'), style: '--c:' + f.c })); });
        var col = function (title, arr, big2) { return h('div', { class: 'bx-bdc' }, [h('span', { class: 'bx-jlt', text: title }), arr.length ? h('ul', { class: 'bx-jl' }, arr.map(function (y) { return h('li', { class: big2 ? 'core' : '' }, [h('span', { class: 'bx-dot' + (big2 ? ' big' : ''), 'aria-hidden': 'true' }), y.b.replace(/'/g, '’')]); })) : h('span', { class: 'bx-jnone', text: 'None' })]); };
        card.appendChild(h('div', { class: 'bx-bdrow' }, [h('div', { class: 'bx-bdj' }, [jar]), col('All the time', core, true), col('Sometimes', part, false)]));
        var more = h('details', { class: 'bx-bdmore' }, [h('summary', { text: 'More about this root' }), h('p', { text: f.d })]);
        if (m.from) more.appendChild(h('p', null, [h('b', { text: 'Where it comes from: ' }), m.from]));
        if (m.protect) more.appendChild(h('p', null, [h('b', { text: 'What it’s trying to protect you from: ' }), m.protect]));
        if (m.sounds) more.appendChild(h('p', { class: 'bx-fmq' }, [h('b', { text: 'It can sound like: ' }), m.sounds]));
        card.appendChild(more);
        return card;
      })));
      // 3. the scale of proof
      var nProof = 0; try { nProof = evidence().length; } catch (e) {}
      var s3 = h('section', { class: 'bx-lsec' });
      s3.appendChild(h('span', { class: 'bt-wins-k', text: 'Tipping the scales' }));
      s3.appendChild(h('h2', { class: 'bx-h', text: nProof ? 'You’ve already got ' + nProof + (nProof === 1 ? ' piece' : ' pieces') + ' of proof' : 'Start adding proof' }));
      s3.appendChild(boxProofScale(list, nProof));
      s3.appendChild(P('Every piece of proof in your proof portfolio supports the opposite of these beliefs. Each one shows your brain that an old belief isn’t actually true, and that’s what lets you start letting go of it. The more proof you add, the more the scale tips.'));
      s3.appendChild(P('Now that you understand this consciously, it’s going to take your brain a hot minute to catch up unconsciously.', 'bx-big'));
      s3.appendChild(P('Remember the well-worn groove? Your brain has run these beliefs for most of your life, so we need to keep reminding it, over and over.'));
      s3.appendChild(P('Even after 18 months of focused work on my own beliefs, they still pop up from time to time. We’re rewiring a groove our brain has run all day, every day, since we were 7. It’s not going to happen overnight, and that’s okay.'));
      s3.appendChild(P('Here’s how it works. Your brain created the box to protect you. Then it installed programs to keep you inside it, where it thinks you’re safe. So before it lets you step out, it needs proof that the opposite is true. Once you’ve collected enough, your brain can relax and let you move forward, because you’ll have the proof that you’re going to be fine out there.'));
      var bb = h('span', { class: 'bx-biggerbox', 'aria-hidden': 'true' }); bb.innerHTML = BOX_BIGGER; s3.appendChild(bb);
      s3.appendChild(P('All that proof lights the way. And when you step out, you’ll find you were never in danger. You’re just in the next, bigger box: the one your old box was sitting inside all along.', 'bx-note'));
      restEl.appendChild(s3);
      // 4. save it
      var s4 = h('section', { class: 'bx-lsec bx-savebox' });
      var saveBtn = h('button', { class: 'bt-btn lime', type: 'button', text: boxSaved() ? '✓ Saved to your Becoming Book' : '♥ Save my map & jars to my Becoming Book', onclick: function () { boxSaveToBook(); saveBtn.textContent = '✓ Saved to your Becoming Book'; APP.toast('Saved to your Becoming Book. It’s on your Home page too.'); try { sparkleBurst(s4); } catch (e) {} } });
      s4.appendChild(h('span', { class: 'bt-wins-k', text: 'Keep it' }));
      s4.appendChild(h('h2', { class: 'bx-h', text: 'Save your results' }));
      s4.appendChild(P('Your belief map and jars will be saved in your Becoming Book and on your Home page, so you can watch them change as you go.'));
      s4.appendChild(h('div', { class: 'bt-row' }, [saveBtn, h('button', { class: 'bt-btn ghost', type: 'button', text: '⬇ Save my jars as a picture', onclick: function () { boxSavePic(list); APP.toast('Saved. Check your downloads.'); } })]));
      restEl.appendChild(s4);
      // 5. what's next: the programs, the second line of defence
      var nx = null; try { nx = findLesson('w2l5'); } catch (e) {}
      var s5 = h('section', { class: 'bx-lsec bx-nextup' });
      s5.appendChild(h('span', { class: 'bt-wins-k', text: 'What’s next' }));
      s5.appendChild(h('h2', { class: 'bx-h', text: 'The second line of defence' }));
      var pa = h('span', { class: 'bx-progart', 'aria-hidden': 'true' }); pa.innerHTML = BOX_PROGS_ART; s5.appendChild(pa);
      s5.appendChild(P('Now that you know what your box is made of, it’s time to meet what guards it. Watch the next video, all about programs: the habits and patterns that surround your box to keep you inside it, like a second line of defence.'));
      s5.appendChild(P('Then come back here for Step 2, where we’ll uncover yours.'));
      s5.appendChild(h('div', { class: 'bt-row bx-end' }, [
        nx ? h('a', { class: 'bt-btn lime', href: isActivityCard(nx.l) ? lessonHref(nx.l) : '#Lesson-' + nx.l.id, text: 'Watch ' + nx.l.title + ' →' }) : h('a', { class: 'bt-btn lime', href: '#Course', text: 'Back to the course →' }),
        h('button', { class: 'bt-btn ghost', type: 'button', text: 'I’ve watched it: go to Step 2', onclick: function () { goTab('decoder'); } })]));
      restEl.appendChild(s5);
      if (fresh) { try { sparkleBurst(heap); } catch (e) {} }
    }
  }
  /* What's showing up right now? Programs -> the beliefs behind them -> the proof that they're not true.
     Lives on the front of Breaking Out of Your Box, and in the find bubble. Data comes from course-data.js (BT_BOX_DATA). */
  function boxData() { return window.BT_BOX_DATA || { cats: [], progs: [] }; }
  function boxProgIndex() {
    var D = boxData(), byText = {}, progById = {};
    D.cats.forEach(function (c) { c.items.forEach(function (it) { byText[it[0]] = it[1]; }); });
    D.progs.forEach(function (p) { progById[p.id] = p; });
    return { byText: byText, progById: progById };
  }
  // their programs: the ones they picked first, then the rest that grow from their beliefs
  function boxMyProgs() {
    var X = boxProgIndex(), d = pdData(), noted = d.noted || {}, list = boxPicked(), seen = {}, all = [];
    list.forEach(function (y) { var pid = X.byText[y.b], pr = pid && X.progById[pid]; if (!pr) return; pr.c.forEach(function (c, i) { var k = c.toLowerCase(); if (!seen[k]) { seen[k] = { t: c, on: false }; all.push(seen[k]); } if (noted[pid + '-' + i]) seen[k].on = true; }); });
    return { mine: all.filter(function (m) { return m.on; }), rest: all.filter(function (m) { return !m.on; }) };
  }

  // which of their beliefs grew these programs (or matched these words)
  function boxBeliefsFor(progNames, q) {
    var X = boxProgIndex(), list = boxPicked(), out = [], low = (q || '').toLowerCase().replace(/[’‘]/g, "'");
    var words = low.split(/[^a-z']+/).filter(function (w) { return w.length > 3 && ['feel', 'feeling', 'really', 'myself', 'always', 'never', 'like', 'just', 'what', 'when', 'with', 'that', 'this', 'keep', 'about', 'being', 'have', 'people', 'things', 'everyone', 'other', 'others', 'your', 'from'].indexOf(w) < 0; });
    list.forEach(function (y) {
      var pid = X.byText[y.b], pr = pid && X.progById[pid]; if (!pr) return;
      var sc = 0, hits = pr.c.filter(function (c) {
        var cl = c.toLowerCase(), x = 0;
        if (progNames.some(function (n) { return n.toLowerCase() === cl; })) x += 4;
        if (low && low.indexOf(cl) >= 0) x += 4;
        else words.forEach(function (w) { var st = w.replace(/(ing|ed|s)$/, ''); if (st.length > 3 && cl.indexOf(st) >= 0) x += 1; });
        sc += x; return x > 0;
      });
      if (!hits.length && low && (y.b.toLowerCase().replace(/[’‘]/g, "'").indexOf(low) >= 0)) { hits = ['what you typed']; sc = 3; }
      if (hits.length) out.push({ b: y.b, f: boxF5(y.f5), core: y.core, hits: hits, sc: sc });
    });
    return out.sort(function (a, b) { return b.sc - a.sc || (b.core ? 1 : 0) - (a.core ? 1 : 0); });
  }
  function boxNowResults(found, el) {
    el.innerHTML = '';
    if (!found.length) { el.appendChild(h('p', { class: 'bt-sub', text: 'Nothing linked to your beliefs yet. Try different words, or tap one of your programs.' })); return; }
    el.appendChild(h('p', { class: 'bx-now-lead', text: found.length === 1 ? 'This might be the limiting belief you’re bumping up against:' : 'These might be the limiting beliefs you’re bumping up against:' }));
    found.slice(0, 4).forEach(function (x) {
      var pr = proofFor(x.b);
      var card = h('div', { class: 'bx-now-b', style: '--c:' + x.f.c }, [
        h('span', { class: 'bx-now-root', text: x.f.name }),
        h('b', { text: '“' + x.b.replace(/'/g, '’') + '”' }),
        h('span', { class: 'bx-now-why', text: 'Programs: ' + x.hits.slice(0, 3).join(', ') })]);
      // the proof, as a folder (same as the proof portfolio): tap it and the papers fly out
      var pile = h('div', { class: 'bt-pf pf-pile bx-now-pile', hidden: true });
      var name = '“' + x.b.replace(/'/g, '’') + '”';
      var fold = pr.length ? h('button', { class: 'pf-folder bx-now-fold', type: 'button', style: '--c:' + x.f.c, 'aria-expanded': 'false', 'aria-label': 'Open your proof for ' + x.b + ', ' + pr.length + (pr.length === 1 ? ' piece' : ' pieces'), onclick: function () {
          var on = pile.hidden; pile.hidden = !on; fold.setAttribute('aria-expanded', on ? 'true' : 'false'); fold.classList.toggle('opened', on);
          if (on) { pile.innerHTML = ''; pile.classList.remove('fly'); void pile.offsetWidth; pile.classList.add('fly');
            pr.sort(function (a2, b2) { return (evAt(b2) || 0) - (evAt(a2) || 0); }).forEach(function (e, i) { var at = evAt(e); pile.appendChild(h('article', { class: 'bt-pf-i pf-paper', style: '--i:' + Math.min(i, 14) + ';--rot:' + (((i * 37) % 7) - 3) * 0.6 + 'deg' }, [h('div', { class: 'bt-pf-b' }, [h('span', { class: 'bt-pf-k', text: '✓ Proof' + (at ? ' · ' + new Date(at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '') }), h('p', { class: 'bt-pf-t', text: e.text })])])); }); }
        } }, [h('span', { class: 'pf-f-tab', 'aria-hidden': 'true' }), h('span', { class: 'pf-f-peek', 'aria-hidden': 'true' }, [h('i'), h('i'), h('i')]),
          h('span', { class: 'pf-f-front' }, [h('b', { text: 'Your proof it’s not true' }), h('span', { class: 'pf-f-sub', text: truthFor(x.b) }), h('span', { class: 'pf-f-n', text: pr.length + (pr.length === 1 ? ' piece · tap to open' : ' pieces · tap to open') })])])
        : h('button', { class: 'pf-folder empty bx-now-fold', type: 'button', style: '--c:' + x.f.c, 'aria-label': 'Add proof for ' + x.b, onclick: function () { PP_FROM_BOX = true; openBoxProof(x.b); } }, [h('span', { class: 'pf-f-tab', 'aria-hidden': 'true' }),
          h('span', { class: 'pf-f-front' }, [h('b', { text: 'No proof in here yet' }), h('span', { class: 'pf-f-sub', text: truthFor(x.b) }), h('span', { class: 'pf-f-plus' }, [h('i', { 'aria-hidden': 'true', text: '+' }), 'Add proof'])])]);
      card.appendChild(fold); card.appendChild(pile);
      el.appendChild(card);
    });
    el.appendChild(h('p', { class: 'bx-now-tip', text: 'Remind yourself: the opposite is true. You’ve got the proof.' }));
  }
  function BoxNowView(root, nopts) {
    nopts = nopts || {}; root.innerHTML = '';
    root.classList.add('bt-light');
    var list = boxPicked();
    if (!list.length) {
      root.appendChild(h('section', { class: 'bx-now' }, [h('span', { class: 'bt-wins-k', text: 'Home' }), h('h2', { class: 'bx-h', text: 'This is where you’ll come back to' }),
        h('p', { class: 'bt-sub', text: 'Once you’ve been through the steps, this page is your go-to: tap what’s showing up for you and see the limiting belief behind it, plus the proof that it isn’t true. Start with Step 1: Beliefs.' }),
        h('button', { class: 'bt-btn lime', type: 'button', text: 'Start Step 1: Beliefs →', onclick: function () { if (window.__PD_GO) window.__PD_GO('audit'); } })]));
      return;
    }
    var sel = {}, P2 = boxMyProgs(), showAll = false;
    var card = h('section', { class: 'bx-now' });
    card.appendChild(h('span', { class: 'bt-wins-k', text: 'Right now' }));
    card.appendChild(h('h2', { class: 'bx-h', text: 'What’s showing up for you?' }));
    card.appendChild(h('p', { class: 'bt-sub', text: 'Tap what you’re noticing, or write a bit about what’s happening. I’ll find the limiting belief that program grew from, and the proof that it isn’t true.' }));
    var q = h('input', { class: 'bt-in bx-now-q', type: 'search', placeholder: 'e.g. I keep saying yes when I mean no', 'aria-label': 'What’s happening?' });
    var chipsEl = h('div', { class: 'bx-now-chips' }), res = h('div', { class: 'bx-now-res', 'aria-live': 'polite' });
    function chips() {
      chipsEl.innerHTML = '';
      var base = P2.mine.length ? P2.mine : P2.rest.slice(0, 8), all = P2.mine.concat(P2.rest), show = showAll ? all : base;
      if (P2.mine.length) chipsEl.appendChild(h('span', { class: 'bx-now-ck', text: showAll ? 'All your programs' : 'Your programs' }));
      show.forEach(function (m) { var on = !!sel[m.t]; chipsEl.appendChild(h('button', { class: 'bx-now-c' + (on ? ' on' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', text: m.t, onclick: function () { if (on) delete sel[m.t]; else sel[m.t] = 1; chips(); run(); } })); });
      if (all.length > show.length || showAll) chipsEl.appendChild(h('button', { class: 'bx-now-more', type: 'button', text: showAll ? 'Show fewer' : 'Show more', onclick: function () { showAll = !showAll; chips(); } }));
    }
    function run() {
      var names = Object.keys(sel), t = tx(q.value);
      if (!names.length && t.length < 4) { res.innerHTML = ''; return; }
      boxNowResults(boxBeliefsFor(names, t), res);
    }
    var tm; q.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(run, 250); });
    card.appendChild(q); card.appendChild(chipsEl); card.appendChild(res);
    chips();
    root.appendChild(card);
    if (!nopts.searchOnly) { try { var ph = proofHome(false, true); if (ph) { ph.removeAttribute('id'); root.appendChild(ph); } } catch (e) {} }
  }
  // the map page: how to use the search, in three steps, with an example and the real thing to try
  function MapHowView(root) {
    root.innerHTML = '';
    root.appendChild(h('span', { class: 'hand pd-mh-k', text: 'Feeling a bit much?' }));
    root.appendChild(h('p', { text: 'This might feel overwhelming to look at, and that’s okay. You don’t need to keep looking at it if you don’t want to. The real purpose of all this is the search. Here’s how it works.' }));
    var c = '#F2675A';
    var steps = [
      ['You notice it', 'You catch yourself abandoning your needs again, and you start people pleasing.', h('div', { class: 'pd-mh-ex' }, [h('span', { class: 'pd-mh-think', text: '“Sure, I can do that too…” 😮‍💨' })])],
      ['Search it', 'Come in and type what’s happening. It finds the limiting beliefs those programs are connected to.', h('div', { class: 'pd-mh-ex' }, [h('span', { class: 'pd-mh-search', text: 'abandoning my needs, people pleasing' }), h('span', { class: 'pd-mh-chips' }, [h('span', { class: 'on', text: 'People pleasing' }), h('span', { class: 'on', text: 'Suppressing your needs' })])])],
      ['Remind yourself', 'It shows you those beliefs, and all the proof attached to them, so you can remind yourself the opposite is true.', h('div', { class: 'pd-mh-ex' }, [h('div', { class: 'bx-now-b', style: '--c:' + c }, [h('span', { class: 'bx-now-root', text: 'I’m not loved' }), h('b', { text: '“If I disappoint people, they’ll leave me”' }), h('span', { class: 'bx-now-pk', text: 'Your proof it’s not true' }), h('ul', { class: 'bx-now-pf' }, [h('li', { text: 'I said no to a catch-up and my friend just rescheduled' }), h('li', { text: 'My partner thanked me for being honest' })])])])]
    ];
    root.appendChild(h('div', { class: 'pd-mh-steps' }, steps.map(function (st, i) { return h('div', { class: 'pd-mh-step' }, [h('span', { class: 'pd-mh-n', text: String(i + 1) }), h('div', { class: 'pd-mh-t' }, [h('b', { text: st[0] }), h('span', { text: st[1] })]), st[2]]); })));
    root.appendChild(h('span', { class: 'hand pd-mh-k', text: 'Try it now' }));
    var live = h('div', { class: 'pd-mh-live' }); root.appendChild(live);
    BoxNowView(live, { searchOnly: true });
    root.appendChild(h('p', { text: 'You can do this any time from the search bubble in the bottom right (it’s always there), or from the Home tab of Breaking Out of Your Box. In later weeks, you’ll learn how to rewire this in more depth.' }));
    root.appendChild(h('p', { class: 'pd-mh-map' }, [h('b', { text: 'And the map below? ' }), 'That’s the full view of it all. Scroll through it whenever you like to spot your patterns.']));
  }
  // the map as a picture: a tall flow chart. Fierce 5, then their beliefs, then the programs they picked
  function FlowPic(opts) {
    opts = opts || {};
    var list = boxPicked(); if (!list.length) { APP.toast('Pick your beliefs in Step 1 first.'); return; }
    var byText = {}, progById = {}, noted = opts.noted || pdData().noted || {};
    (opts.cats || boxData().cats).forEach(function (c) { c.items.forEach(function (it) { byText[it[0]] = it[1]; }); });
    (opts.progs || boxData().progs).forEach(function (p) { progById[p.id] = p; });
    var ranked = boxTopRoot(list).filter(function (x) { return x.w; });
    var W = 1080, pad = 60, cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    var wrapT = function (t, font, max) { ctx.font = font; var words = String(t).split(' '), lines = [], cur = ''; words.forEach(function (w) { var tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width > max && cur) { lines.push(cur); cur = w; } else cur = tt; }); if (cur) lines.push(cur); return lines; };
    var BF = '600 30px Poppins, sans-serif', PF = '26px Poppins, sans-serif', bw = W - pad * 2 - 70;
    // lay it out first, so the canvas is the right height
    var blocks = [], y = 270, shown = {};
    ranked.forEach(function (x) {
      var sec = { f: x.f, y: y, items: [] }; y += 110;
      x.mine.slice().sort(function (a, b) { return (b.core ? 1 : 0) - (a.core ? 1 : 0); }).forEach(function (b) {
        var bl = wrapT(b.b.replace(/'/g, '’'), BF, bw - 70), pid = byText[b.b], pr = pid && progById[pid], progs = [];
        if (pr && !shown[pid]) { shown[pid] = 1; pr.c.forEach(function (c, i) { if (noted[pid + '-' + i]) progs.push(c); }); }
        var pl = []; progs.forEach(function (c) { wrapT('– ' + c, PF, bw - 60).forEach(function (l2) { pl.push(l2); }); });
        var hgt = 30 + bl.length * 40 + (pl.length ? 14 + pl.length * 34 : 0) + 20;
        sec.items.push({ b: b, bl: bl, pl: pl, y: y, hgt: hgt }); y += hgt + 16;
      });
      sec.end = y; y += 40; blocks.push(sec);
    });
    var H = y + 60; cv.width = W; cv.height = H;
    ctx.fillStyle = '#FAF7F5'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#4E0C08'; ctx.fillRect(0, 0, W, 220);
    ctx.fillStyle = '#F4C2F7'; ctx.font = '32px "Patrick Hand SC", cursive'; ctx.fillText('Breaking Out of Your Box', pad, 80);
    ctx.fillStyle = '#FFF4EE'; ctx.font = 'bold 64px "Playfair Display", Georgia, serif'; ctx.fillText('My program map', pad, 155);
    var pn = Object.keys(noted).filter(function (k) { return noted[k]; }).length;
    ctx.fillStyle = '#F1F9A6'; ctx.font = '26px Poppins, sans-serif'; ctx.fillText(list.length + ' limiting beliefs · ' + pn + ' programs I picked', pad, 198);
    var rr = function (x0, y0, w, hh, r) { ctx.beginPath(); ctx.moveTo(x0 + r, y0); ctx.arcTo(x0 + w, y0, x0 + w, y0 + hh, r); ctx.arcTo(x0 + w, y0 + hh, x0, y0 + hh, r); ctx.arcTo(x0, y0 + hh, x0, y0, r); ctx.arcTo(x0, y0, x0 + w, y0, r); ctx.closePath(); };
    blocks.forEach(function (sec) {
      // the root
      ctx.fillStyle = sec.f.c; rr(pad, sec.y, W - pad * 2, 84, 24); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#4E0C08'; ctx.stroke();
      ctx.fillStyle = sec.f.k === 'good' ? '#3A1A06' : '#FFFFFF'; ctx.font = 'bold 40px "Playfair Display", Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText(sec.f.name, W / 2, sec.y + 56); ctx.textAlign = 'left';
      // the trunk line
      var tx0 = pad + 34; ctx.strokeStyle = sec.f.c; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(tx0, sec.y + 84); ctx.lineTo(tx0, sec.items.length ? sec.items[sec.items.length - 1].y + 40 : sec.y + 100); ctx.stroke();
      sec.items.forEach(function (it) {
        var bx = pad + 70; ctx.beginPath(); ctx.moveTo(tx0, it.y + 40); ctx.lineTo(bx, it.y + 40); ctx.stroke();
        ctx.fillStyle = '#FFFFFF'; rr(bx, it.y, bw, it.hgt, 20); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = sec.f.c; ctx.stroke();
        ctx.beginPath(); ctx.arc(bx + 34, it.y + 40, it.b.core ? 13 : 9, 0, Math.PI * 2); ctx.fillStyle = sec.f.c; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#4E0C08'; ctx.stroke();
        ctx.fillStyle = '#1F1412'; ctx.font = (it.b.core ? '700 ' : '500 ') + '30px Poppins, sans-serif';
        it.bl.forEach(function (l2, i) { ctx.fillText(l2, bx + 62, it.y + 50 + i * 40); });
        ctx.fillStyle = '#463A38'; ctx.font = PF;
        it.pl.forEach(function (l2, i) { ctx.fillText(l2, bx + 62, it.y + 50 + it.bl.length * 40 + 14 + i * 34); });
        ctx.strokeStyle = sec.f.c; ctx.lineWidth = 6;
      });
    });
    ctx.fillStyle = '#6A5A57'; ctx.font = '22px Poppins, sans-serif'; ctx.fillText('These programs aren’t flaws. They’re protection. · Breakthrough with Sav', pad, H - 30);
    var done = function (url) { var a = document.createElement('a'); a.href = url; a.download = 'my-program-map.jpg'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 100); };
    try { cv.toBlob(function (b) { if (b) done(URL.createObjectURL(b)); else done(cv.toDataURL('image/jpeg', .92)); }, 'image/jpeg', .92); } catch (e) { done(cv.toDataURL('image/jpeg', .92)); }
    try { APP.toast('Saved. Check your downloads.'); } catch (e) {}
  }
  /* Breaking Out Step 2 map as a flow chart: Fierce 5 across the top, the beliefs they picked under each,
     and the programs under each belief. Drawn into the resource's "My map" page (opts from the canvas). */
  var PF_MORE = {};
  function ProgFlowView(root, opts) {
    opts = opts || {};
    var list = boxPicked(), byText = {}, progById = {}, noted = opts.noted || {};
    (opts.cats || []).forEach(function (c) { c.items.forEach(function (it) { byText[it[0]] = it[1]; }); });
    (opts.progs || []).forEach(function (p) { progById[p.id] = p; });
    var old = root.querySelector('.pf-scroll'), x0 = old ? old.scrollLeft : (window.__pfX || 0);
    root.innerHTML = ''; root.classList.add('bt-light');
    if (!list.length) { root.appendChild(h('p', { class: 'bt-sub', text: 'Pick your beliefs in Step 1 and your map will grow here.' })); return; }
    var ranked = boxTopRoot(list).filter(function (x) { return x.w; });
    var sc = h('div', { class: 'pf-scroll' }), row = h('div', { class: 'pf-row' });
    sc.addEventListener('scroll', function () { window.__pfX = sc.scrollLeft; });
    var shownProg = {};
    ranked.forEach(function (x) {
      var f = x.f, col = h('div', { class: 'pf-col', style: '--c:' + f.c });
      col.appendChild(h('div', { class: 'pf-root' + (f.k === 'good' ? ' bx-dk' : '') }, [h('b', { text: f.name }), h('span', { text: x.mine.length + (x.mine.length === 1 ? ' belief' : ' beliefs') })]));
      var tree = h('div', { class: 'pf-tree' });
      x.mine.slice().sort(function (a, b) { return (b.core ? 1 : 0) - (a.core ? 1 : 0); }).forEach(function (y) {
        var pid = byText[y.b], pr = pid && progById[pid];
        var node = h('div', { class: 'pf-node' });
        node.appendChild(h('div', { class: 'pf-bel' + (y.core ? ' core' : '') }, [h('span', { class: 'bx-ball' + (y.core ? ' core' : ''), style: '--c:' + f.c, 'aria-hidden': 'true' }), y.b.replace(/'/g, '’')]));
        if (pr && shownProg[pid]) node.appendChild(h('span', { class: 'pf-same', text: 'Same programs as “' + shownProg[pid].replace(/'/g, '’') + '”' }));
        else if (pr) {
          shownProg[pid] = y.b;
          var picked = pr.c.filter(function (c, i) { return !!noted[pid + '-' + i]; });
          if (picked.length) node.appendChild(h('ul', { class: 'pf-plist' }, picked.map(function (c) { return h('li', { text: c }); })));
        }
        tree.appendChild(node);
      });
      col.appendChild(tree);
      row.appendChild(col);
    });
    sc.appendChild(row); root.appendChild(sc);
    setTimeout(function () { sc.scrollLeft = x0; }, 0);
  }
  /* ---------------- The Energy Audit (#Energy) ----------------
     The app version of Sav's Energy Audit PDF. Log blocks of the day (time, what, which colour, how full the battery is after),
     see the day as a chart, and after 3 days it starts pointing out patterns and giving advice. Saved in bt-energy-v1. */
  var EA_K = 'bt-energy-v1';
  var EA_KINDS = [
    { k: 'green', name: 'Recharges me', c: '#5FA052', light: '#DDF0D6', ex: 'Movement, fun, breathing, connection' },
    { k: 'red', name: 'Drains me fast', c: '#C0392B', light: '#F6D3CF', ex: 'Highly stimulating, lots of peopling, intense focus, fast pace' },
    { k: 'yellow', name: 'Drains me slowly', c: '#F2B705', light: '#FBEFC2', ex: 'Medium pace, focus, deep thinking' },
    { k: 'pink', name: 'Neutral / disassociating', c: '#E8338A', light: '#FBDDEB', ex: 'Doesn’t drain you much, doesn’t recharge you either. Keeps you where you are: low stim, repetitive, autopilot, scrolling' }
  ];
  var EA_BATT = ['Empty', 'Low', 'Okay', 'Good', 'Full'];
  var EA_BATTC = ['#E5534B', '#F2994A', '#F2C94C', '#A5D88F', '#3DAA4A'];
  var EA_QUICK = ['Work', 'Meeting', 'Deep focus work', 'School run', 'Lunch', 'Lunch at my desk', 'Scrolling my phone', 'Walk', 'Exercise', 'Cooking', 'Kids bedtime', 'TV', 'Reading', 'Socialising', 'Housework', 'Ruminating', 'Breathing', 'Music + dancing'];
  function eaKind(k) { return EA_KINDS.filter(function (x) { return x.k === k; })[0] || EA_KINDS[0]; }
  function eaData() { var d = rd(EA_K) || {}; d.days = d.days || {}; return d; }
  function eaSave(d) { wr(EA_K, d); }
  function eaKey(t) { var d = t ? new Date(t) : new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function eaMins(s) { var m = /^(\d+):(\d+)/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : 0; }
  function eaTime(mn) { var hh = Math.floor(mn / 60), mm = mn % 60, ap = hh >= 12 ? 'pm' : 'am', h12 = hh % 12 || 12; return h12 + (mm ? ':' + String(mm).padStart(2, '0') : '') + ap; }
  function eaBlocks(day) { return ((day && day.blocks) || []).slice().sort(function (a, b) { return eaMins(a.start) - eaMins(b.start); }); }
  // days with at least 3 blocks logged count as a logged day
  function eaLoggedDays(d) { return Object.keys(d.days).filter(function (k) { return eaBlocks(d.days[k]).length >= 3; }).sort(); }
  function eaStreak(d) {
    var set = {}; eaLoggedDays(d).forEach(function (k) { set[k] = 1; });
    var n = 0, t = new Date(); if (!set[eaKey(t)]) t.setDate(t.getDate() - 1);
    while (set[eaKey(t)]) { n++; t.setDate(t.getDate() - 1); }
    return n;
  }
  function eaNorm(t) { return String(t || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  // the day as a chart: coloured blocks along the bottom, battery level as a line
  function eaChart(blocks, plan) {
    var W = 360, H = 200, x0 = 34, x1 = W - 18, top = 14, bot = 140, T0 = 5 * 60, T1 = 23 * 60;
    if (blocks.length) { T0 = Math.min(T0, Math.floor(eaMins(blocks[0].start) / 60) * 60); T1 = Math.max(T1, Math.ceil(eaMins(blocks[blocks.length - 1].end) / 60) * 60); }
    var X = function (m) { return x0 + (m - T0) / (T1 - T0) * (x1 - x0); }, Y = function (r) { return bot - (r - 1) / 4 * (bot - top); };
    var out = '';
    for (var r = 1; r <= 5; r++) out += '<line x1="' + x0 + '" x2="' + x1 + '" y1="' + Y(r) + '" y2="' + Y(r) + '" stroke="#EDE3DF" stroke-dasharray="3 4"/><text x="' + (x0 - 8) + '" y="' + (Y(r) + 3) + '" text-anchor="end" font-size="8.5" fill="#7A6A67">' + EA_BATT[r - 1] + '</text><circle cx="' + (x0 - 2) + '" cy="' + Y(r) + '" r="2.4" fill="' + EA_BATTC[r - 1] + '"/>';
    for (var hr = Math.ceil(T0 / 60); hr * 60 <= T1; hr += 3) out += '<text x="' + X(hr * 60) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="9" fill="#7A6A67">' + eaTime(hr * 60) + '</text>';
    (plan || []).forEach(function (b) { var k = eaKind(b.kind), a = X(eaMins(b.start)), e = X(eaMins(b.end)); out += '<rect x="' + a.toFixed(1) + '" y="' + (bot + 6) + '" width="' + Math.max(2, e - a - 1).toFixed(1) + '" height="28" rx="6" fill="' + k.light + '" fill-opacity=".45" stroke="' + k.c + '" stroke-opacity=".6" stroke-width="1.2" stroke-dasharray="3 3"><title>Planned: ' + eaTime(eaMins(b.start)) + ' ' + String(b.what).replace(/</g, '') + '</title></rect>'; });
    blocks.forEach(function (b) { var k = eaKind(b.kind), a = X(eaMins(b.start)), e = X(eaMins(b.end)); out += '<rect x="' + a.toFixed(1) + '" y="' + (bot + 10) + '" width="' + Math.max(2, e - a - 1).toFixed(1) + '" height="20" rx="5" fill="' + k.light + '" stroke="' + k.c + '" stroke-width="1.2" stroke-opacity=".55"><title>' + eaTime(eaMins(b.start)) + ' ' + String(b.what).replace(/</g, '') + '</title></rect>'; });
    var pts = blocks.filter(function (b) { return b.rate; }).map(function (b) { return [X(eaMins(b.end)), Y(b.rate)]; });
    if (pts.length > 1) { var cv = eaCurve(pts); out += '<path d="' + cv + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + bot + ' L' + pts[0][0].toFixed(1) + ' ' + bot + ' Z" fill="#F4C2F7" fill-opacity=".22"/><path class="ea-line" d="' + cv + '" fill="none" stroke="#4E0C08" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>'; }
    var rates = blocks.filter(function (b) { return b.rate; }).map(function (b) { return b.rate; });
    pts.forEach(function (p, i) { out += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.6" fill="' + EA_BATTC[rates[i] - 1] + '" stroke="#4E0C08" stroke-width="1.6"/>'; });
    if (!blocks.length) out += '<text x="' + ((x0 + x1) / 2) + '" y="' + (bot / 2 + 10) + '" text-anchor="middle" font-size="12" fill="#7A6A67">Your day will draw itself here</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Your energy across the day">' + out + '</svg>';
  }
  function eaBalance(blocks) {
    var tot = {}, all = 0; blocks.forEach(function (b) { var m = Math.max(15, eaMins(b.end) - eaMins(b.start)); tot[b.kind] = (tot[b.kind] || 0) + m; all += m; });
    return EA_KINDS.map(function (k) { return { k: k, m: tot[k.k] || 0, pc: all ? Math.round((tot[k.k] || 0) / all * 100) : 0 }; });
  }
  // what the last few days say: patterns + advice
  function eaPatterns(d) {
    var days = eaLoggedDays(d), out = [], all = [];
    days.forEach(function (k) { var bl = eaBlocks(d.days[k]); bl.forEach(function (b, i) { all.push({ day: k, b: b, prev: i ? bl[i - 1].rate : null }); }); });
    // balance
    var bal = eaBalance(all.map(function (x) { return x.b; })), by = {}; bal.forEach(function (x) { by[x.k.k] = x.pc; });
    var avg = all.filter(function (x) { return x.b.rate; }); var avgR = avg.length ? avg.reduce(function (a, x) { return a + x.b.rate; }, 0) / avg.length : 3;
    if ((by.red || 0) + (by.yellow || 0) >= 60 && (by.green || 0) < 20) out.push({ ic: '🟥', t: 'More red and yellow than green', s: 'Most of your time is draining your battery. You need more relaxing recharging: slower breathing, calm music, a gentle walk, a slow coffee with someone you love.' });
    else if ((by.pink || 0) >= 35 && avgR < 3 && (by.green || 0) < 20) out.push({ ic: '🩷', t: 'Lots of pink and a flat battery', s: 'You’re under-stimulated more than drained. Try energising recharging: upbeat music and a dance, a brisk walk, singing loud in the car, something fun with people.' });
    else if ((by.green || 0) >= 25) out.push({ ic: '🟩', t: 'You’re building in recharges', s: 'Around ' + by.green + '% of your logged time is recharging you. That’s your nervous system getting a chance to come back to baseline. Keep it up.' });
    // what keeps draining or recharging them (same activity on 2+ occasions)
    var acts = {};
    all.forEach(function (x) { if (x.prev == null || !x.b.rate) return; var n = eaNorm(x.b.what); if (!n) return; (acts[n] = acts[n] || { t: x.b.what, d: [], days: {} }).d.push(x.b.rate - x.prev); acts[n].days[x.day] = 1; });
    var list = Object.keys(acts).map(function (n) { var a = acts[n]; return { t: a.t, n: a.d.length, days: Object.keys(a.days).length, avg: a.d.reduce(function (s, v) { return s + v; }, 0) / a.d.length }; }).filter(function (a) { return a.n >= 2; });
    var drains = list.filter(function (a) { return a.avg <= -0.5; }).sort(function (a, b) { return a.avg - b.avg; }).slice(0, 2);
    var fills = list.filter(function (a) { return a.avg >= 0.5; }).sort(function (a, b) { return b.avg - a.avg; }).slice(0, 2);
    drains.forEach(function (a) { out.push({ ic: '🪫', t: '“' + a.t + '” keeps draining you', s: 'It came up ' + a.n + ' times and your battery dropped every time (about ' + Math.abs(a.avg).toFixed(1) + ' levels). Can you plan a 5-minute recharge straight after it: a walk, a song, a few slow breaths?' }); });
    fills.forEach(function (a) { out.push({ ic: '🔋', t: '“' + a.t + '” fills you back up', s: 'Your battery went up by about ' + a.avg.toFixed(1) + ' levels after it, ' + a.n + ' times. That’s one of your energy givers. Put it in your week on purpose.' }); });
    // the time of day they dip
    var hrs = {}; avg.forEach(function (x) { var hh = Math.floor(eaMins(x.b.end) / 60); (hrs[hh] = hrs[hh] || []).push(x.b.rate); });
    var hl = Object.keys(hrs).filter(function (hh) { return hrs[hh].length >= 2; }).map(function (hh) { return { h: +hh, a: hrs[hh].reduce(function (s, v) { return s + v; }, 0) / hrs[hh].length }; }).sort(function (a, b) { return a.a - b.a; });
    if (hl.length && hl[0].a <= 2.5) out.push({ ic: '⏰', t: 'Your battery dips around ' + eaTime(hl[0].h * 60), s: 'That’s your lowest time of day so far. Try planning a recharge just before it, around ' + eaTime(hl[0].h * 60 - 30) + ', rather than waiting until you’re empty.' });
    // rumination, scrolling, lunch at the desk
    var count = function (re) { return all.filter(function (x) { return re.test(eaNorm(x.b.what)); }).length; };
    var rum = count(/rumina|overthink|worr|spiral/);
    if (rum >= 2) out.push({ ic: '🌀', t: 'Ruminating showed up ' + rum + ' times', s: 'Where attention goes, energy follows. When you catch yourself in the loop, change your state: change your environment, move your body differently, or put your focus on something else.' });
    var desk = count(/lunch (at|on) (my |the )?desk|desk lunch/);
    if (desk >= 2 && !drains.some(function (a) { return /desk/i.test(a.t); })) out.push({ ic: '🥪', t: 'Lunch at your desk, ' + desk + ' times', s: 'Your brain never gets a break that way. Even 10 minutes away from the screen, outside if you can, gives it new information and a chance to reset.' });
    var scr = count(/scroll|phone|tiktok|instagram|socials/);
    if (scr >= 3) out.push({ ic: '📱', t: 'Scrolling came up ' + scr + ' times', s: 'Scrolling feels like rest, but your brain is still taking in information. Swap one scroll for a proper recharger from your list.' });
    // growing capacity: something that used to drain them a lot, drains them less in their most recent days
    if (days.length >= 4) {
      var half = days.slice(Math.floor(days.length / 2)), recentSet = {}; half.forEach(function (k) { recentSet[k] = 1; });
      var cmp = {};
      all.forEach(function (x) { if (x.prev == null || !x.b.rate || (x.b.kind !== 'red' && x.b.kind !== 'yellow')) return; var n = eaNorm(x.b.what); if (!n) return; var c = cmp[n] = cmp[n] || { t: x.b.what, old: [], now: [] }; (recentSet[x.day] ? c.now : c.old).push(x.b.rate - x.prev); });
      Object.keys(cmp).forEach(function (n) { var c = cmp[n]; if (c.old.length < 2 || !c.now.length) return; var ao = c.old.reduce(function (a, v) { return a + v; }, 0) / c.old.length, an = c.now.reduce(function (a, v) { return a + v; }, 0) / c.now.length;
        if (ao <= -1 && an - ao >= 1) out.unshift({ ic: '🌱', t: '“' + c.t + '” isn’t draining you like it used to', s: 'It used to drop your battery by about ' + Math.abs(ao).toFixed(1) + ' levels. Lately it’s ' + (an >= 0 ? 'barely moving it' : 'about ' + Math.abs(an).toFixed(1)) + '. That’s your capacity growing. All those rests, breaks, DOSE hits and vagus nerve reps are paying off.' }); });
    }
    // evenings and the next morning
    var eve = days.map(function (k, i) { var bl = eaBlocks(d.days[k]), nx = days[i + 1] && eaBlocks(d.days[days[i + 1]])[0]; if (!nx || !nx.rate) return null; var g = bl.some(function (b) { return eaMins(b.start) >= 18 * 60 && b.kind === 'green'; }); return { g: g, r: nx.rate }; }).filter(Boolean);
    var withG = eve.filter(function (x) { return x.g; }), noG = eve.filter(function (x) { return !x.g; });
    if (withG.length && noG.length) { var aG = withG.reduce(function (s, x) { return s + x.r; }, 0) / withG.length, aN = noG.reduce(function (s, x) { return s + x.r; }, 0) / noG.length; if (aG - aN >= 1) out.push({ ic: '🌙', t: 'Recharging evenings mean better mornings', s: 'On the days you did something recharging in the evening, you started the next day with more in the tank. What you do at night sets up your morning.' }); }
    return out;
  }
  // ---- lists: what drains me / what energises me ----
  var EA_VIDEO = 'https://assets.stanwith.me/live/msc/28154850/qhgio/energyaudit.mp4';
  var EA_TONY = 'https://www.youtube.com/watch?v=oViDv_Afxb8';
  var EA_DRAIN_OPTS = ['Meetings', 'Lots of peopling', 'Emails + admin', 'Noise + crowds', 'Deep focus work', 'Scrolling my phone', 'Commuting', 'Housework', 'Ruminating', 'Deadlines', 'Small talk', 'Shopping centres', 'Bright lights', 'Saying yes when I mean no', 'Rushing', 'Kids’ chaos'];
  // [label, relax|energise]
  var EA_FILL_OPTS = [['A walk outside', 'r'], ['Music + dancing', 'e'], ['Reading in the sun', 'r'], ['Breathwork', 'r'], ['Time with my pets', 'r'], ['Coffee with a friend', 'r'], ['A creative project', 'e'], ['A nap', 'r'], ['A bath or shower', 'r'], ['Exercise', 'e'], ['Stretching or yoga', 'r'], ['Being in nature', 'r'], ['Singing loud', 'e'], ['Cooking something yum', 'e'], ['Laughing with someone', 'e'], ['Journalling', 'r']];
  // what else an energiser ticks off: DOSE chemicals + the tools they stack with
  function eaTags(t) {
    var n = eaNorm(t), out = [];
    var add = function (x) { if (out.indexOf(x) < 0) out.push(x); };
    if (/walk|outside|nature|sun|garden|beach|park/.test(n)) { add('Serotonin'); add('Endorphins'); add('Move'); }
    if (/music|danc|sing/.test(n)) { add('Dopamine'); add('Endorphins'); add('Move'); }
    if (/exercis|gym|run|yoga|stretch|pilates|swim/.test(n)) { add('Endorphins'); add('Move'); }
    if (/breath/.test(n)) { add('Breathwork'); add('Pause'); }
    if (/friend|coffee|pet|dog|cat|hug|cuddle|partner|connect|laugh/.test(n)) { add('Oxytocin'); }
    if (/laugh/.test(n)) add('Endorphins');
    if (/read|nap|bath|shower|rest|journal|tea/.test(n)) add('Pause');
    if (/creat|craft|paint|draw|project|cook|bake|learn/.test(n)) add('Dopamine');
    if (/sun/.test(n)) add('Serotonin');
    return out;
  }
  var EA_TAGHREF = { Dopamine: '#Dose', Oxytocin: '#Dose', Serotonin: '#Dose', Endorphins: '#Dose', Move: '#Move', Pause: '#Pause', Breathwork: '#Breathe' };
  function eaFillType(t) { var o = EA_FILL_OPTS.filter(function (x) { return eaNorm(x[0]) === eaNorm(t); })[0]; if (o) return o[1]; return /danc|sing|exercis|run|gym|music|laugh|creat|cook/.test(eaNorm(t)) ? 'e' : 'r'; }
  // the lists = what they picked + what their calendar shows (minus anything they hid)
  function eaLists(d) {
    var L = d.lists || { drains: [], fills: [], hide: [] }, hide = {}; (L.hide || []).forEach(function (x) { hide[eaNorm(x)] = 1; });
    var mk = function (picked, kinds) {
      var seen = {}, out = [];
      (picked || []).forEach(function (x) { var n = eaNorm(x); if (!n || seen[n]) return; seen[n] = 1; out.push({ t: x, cal: 0, picked: true }); });
      Object.keys(d.days).sort().forEach(function (k) { eaBlocks(d.days[k]).forEach(function (b) {
        if (kinds.indexOf(b.kind) < 0) return; var n = eaNorm(b.what); if (!n || hide[n]) return;
        if (seen[n]) { out.forEach(function (o) { if (eaNorm(o.t) === n) o.cal++; }); return; }
        seen[n] = 1; out.push({ t: b.what, cal: 1, picked: false });
      }); });
      return out.filter(function (o) { return !hide[eaNorm(o.t)]; });
    };
    return { drains: mk(L.drains, ['red', 'yellow']), fills: mk(L.fills, ['green']) };
  }
  // the balancing game. From the research on focus and recovery (52/17, 90/20 and the micro-break studies):
  // about 20 minutes of recharge for every hour that drains you slowly, about 30 for every hour that drains you fast
  // (more stimulation needs more recovery). Neutral doesn't count either way.
  var EA_RATE = { yellow: 20, red: 30 };
  function eaBalanceGame(bl) {
    var drain = 0, green = 0, real = 0, needRaw = 0;
    bl.forEach(function (b) { var m = Math.max(15, eaMins(b.end) - eaMins(b.start)); if (EA_RATE[b.kind]) { needRaw += m / 60 * EA_RATE[b.kind]; drain += m; real += m; } else if (b.kind === 'green') green += m; });
    var need = Math.round(needRaw / 5) * 5, short = Math.max(0, need - green);
    // even = balanced (level); drain = red side heavier (not enough recharge); extra = green side heavier (plenty of recharge)
    var state = !bl.length || (!need && !green) ? 'empty' : short > 0 ? 'drain' : (green >= need * 1.5 + 15 || (!need && green)) ? 'extra' : 'even';
    var tilt = state === 'drain' ? Math.min(14, 5 + short / Math.max(need, 20) * 10) : state === 'extra' ? -Math.min(11, 4 + (green - need) / Math.max(green, 20) * 8) : 0;
    return { drain: drain, real: real, green: green, need: need, short: short, state: state, ok: bl.length > 0 && short <= 0, tilt: tilt };
  }
  function eaSeesaw(g) {
    var a = g.tilt.toFixed(1), fm = function (m) { m = Math.round(m); return m >= 120 ? (Math.round(m / 6) / 10).toString().replace(/\.0$/, '') + 'h' : m + 'm'; };
    var st = g.state || (g.ok ? 'even' : 'drain');
    var lab = st === 'drain' ? 'Tipping towards drain: not enough recharge yet' : st === 'extra' ? 'Recharge is heavier: plenty of recharge' : st === 'even' ? 'Balanced: your recharge matches your drain' : 'Nothing logged yet';
    var INK = 'stroke="#4E0C08" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"';
    // the little stick person under the drain side: squished when it's too heavy, happy when it's level, jumping when recharge wins
    var guy = st === 'drain'
      ? '<g class="ea-guy squish" transform="translate(160 98)"><g transform="scale(1.35 0.5)"><circle cx="0" cy="-17" r="4.5" fill="#FFFFFF" stroke="#4E0C08" stroke-width="1.8"/><path d="M-2.5 -18 l1.5 1 l-1.5 1 M2.5 -18 l-1.5 1 l1.5 1" ' + INK + ' stroke-width="1.2"/><path d="M0 -12 V-5 M0 -5 L-4 0 M0 -5 L4 0 M0 -10 L-6 -20 M0 -10 L6 -20" ' + INK + '/></g><path d="M-14 -16 q-3 -3 0 -6 M14 -16 q3 -3 0 -6" stroke="#C0392B" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>'
      : st === 'extra'
      ? '<g transform="translate(187 98)"><g class="ea-guy jump"><circle cx="0" cy="-19" r="4.5" fill="#FFFFFF" stroke="#4E0C08" stroke-width="1.8"/><path d="M-2 -20 h0.1 M2 -20 h0.1" stroke="#4E0C08" stroke-width="2" stroke-linecap="round"/><path d="M-2.5 -17.5 q2.5 3 5 0" ' + INK + ' stroke-width="1.4"/><path d="M0 -14 V-6 M0 -6 L-4 -1 M0 -6 L4 -1 M0 -12 L-6 -20 M0 -12 L6 -20" ' + INK + '/></g><path class="ea-guy-sp" d="M-14 -24 l1.5 3 3 1 -3 1 -1.5 3 -1.5 -3 -3 -1 3 -1 z M14 -28 l1.2 2.4 2.4 0.8 -2.4 0.8 -1.2 2.4 -1.2 -2.4 -2.4 -0.8 2.4 -0.8 z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1"/></g>'
      : '<g class="ea-guy" transform="translate(187 98)"><circle cx="0" cy="-17" r="4.5" fill="#FFFFFF" stroke="#4E0C08" stroke-width="1.8"/><path d="M-2 -18 h0.1 M2 -18 h0.1" stroke="#4E0C08" stroke-width="2" stroke-linecap="round"/><path d="M-2.5 -15.5 q2.5 2.5 5 0" ' + INK + ' stroke-width="1.4"/><path d="M0 -12 V-5 M0 -5 L-4 0 M0 -5 L4 0 M0 -10 L-6 -7 M0 -10 L6 -7" ' + INK + '/></g>';
    return '<svg viewBox="0 0 240 118" role="img" aria-label="' + lab + '">' +
      '<path d="M8 98 H232" stroke="#E3D3CE" stroke-width="1.5"/>' + (st === 'drain' ? '' : guy) +
      '<path d="M108 98 L120 74 L132 98 Z" fill="#E9C9E8" stroke="#4E0C08" stroke-width="2" stroke-linejoin="round"/>' +
      '<g class="ea-beam" style="transform:rotate(' + a + 'deg)">' +
      '<rect x="22" y="68" width="196" height="7" rx="3.5" fill="#4E0C08"/>' +
      '<g><rect x="30" y="38" width="46" height="30" rx="10" fill="#DDF0D6" stroke="#5FA052" stroke-width="2"/><text x="53" y="58" text-anchor="middle" font-size="13" font-weight="700" fill="#2F6B27">' + fm(g.green) + '</text></g>' +
      '<g><rect x="164" y="38" width="46" height="30" rx="10" fill="#F6D3CF" stroke="#C0392B" stroke-width="2"/><text x="187" y="58" text-anchor="middle" font-size="13" font-weight="700" fill="#8E2A1F">' + fm(g.real) + '</text></g>' +
      '</g>' + (st === 'drain' ? guy : '') + '<text x="53" y="113" text-anchor="middle" font-size="10" fill="#4A3A38">recharge</text><text x="187" y="113" text-anchor="middle" font-size="10" fill="#4A3A38">drain</text></svg>';
  }
  // under every see-saw: where you're at, and how it's worked out
  function eaSawNote(g) {
    var fm = function (m) { m = Math.round(m); return m >= 90 ? (Math.round(m / 30) / 2) + ' hours' : m + ' minutes'; };
    var st = g.state || (g.ok ? 'even' : 'drain');
    var line = st === 'drain' ? ['😣 ', 'Tipping to drain. ', 'Your drain needs about ' + fm(g.need) + ' of recharge and you’ve had ' + fm(g.green) + '. About ' + fm(g.short) + ' more would level it out.']
      : st === 'extra' ? ['🎉 ', 'Recharge is winning. ', 'Your drain needs about ' + fm(g.need) + ' of recharge and you’ve had ' + fm(g.green) + '. Plenty of room to breathe.']
      : st === 'even' ? ['😊 ', 'Balanced. ', 'Your drain needs about ' + fm(g.need) + ' of recharge and you’ve had ' + fm(g.green) + '. Nice and level.']
      : ['', '', 'Log what drains you and what recharges you, and the see-saw will balance itself.'];
    return h('div', { class: 'ea-sawnote ' + st }, [h('p', { class: 'ea-sawnote-l' }, [line[0], h('b', { text: line[1] }), line[2]]),
      h('details', { class: 'ea-sawhow' }, [h('summary', { text: 'How is this worked out?' }),
        h('p', { text: 'It isn’t 50/50. Research on focus and recovery (people working in 52-minute or 90-minute stretches, and the studies on short breaks) points to about 1 part recharge for every 3 parts drain. Things that drain you fast need more, because more stimulation takes more recovery.' }),
        h('ul', null, [h('li', { text: 'Every hour that drains you slowly needs about 20 minutes of recharge.' }), h('li', { text: 'Every hour that drains you fast needs about 30 minutes.' }), h('li', { text: 'Neutral time doesn’t count either way.' })]),
        h('p', { text: 'So 2 hours of slow drain needs about 40 minutes of recharge. When the see-saw is level, you’ve balanced it. When the red side goes down, the little person underneath gets squished: you need more recharge. When the green side is heavier, they get to jump around. It’s a starting point: your battery ratings will show you what you actually need.' })])]);
  }
  // smooth line through points (Catmull-Rom → bezier), so the battery rises and falls gradually
  function eaCurve(pts) {
    if (pts.length < 2) return '';
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6, c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d;
  }
  // the week as a vertical calendar
  function eaWeek(d, offset, onEdit) {
    var mon = new Date(); mon.setHours(12, 0, 0, 0); mon.setDate(mon.getDate() - 6 + offset * 7); // a rolling week that ends today
    var T0 = 6 * 60, T1 = 23 * 60, PX = 0.62; // px per minute (stretches to fit anything earlier or later)
    (function () { for (var z = 0; z < 7; z++) { var tz = new Date(mon); tz.setDate(mon.getDate() + z); eaBlocks(d.days[eaKey(tz)]).forEach(function (b) { T0 = Math.min(T0, Math.floor(eaMins(b.start) / 120) * 120); T1 = Math.max(T1, Math.min(24 * 60, Math.ceil(eaMins(b.end) / 60) * 60)); }); } })();
    var allBl = [];
    var grid = h('div', { class: 'ea-wk' });
    var gut = h('div', { class: 'ea-wk-gut' }, [h('div', { class: 'ea-wk-hd' })]);
    var gbody = h('div', { class: 'ea-wk-col', style: 'height:' + Math.round((T1 - T0) * PX) + 'px' });
    for (var hr = T0 / 60; hr <= T1 / 60 - 1; hr += 2) gbody.appendChild(h('span', { class: 'ea-wk-hr', style: 'top:' + Math.round((hr * 60 - T0) * PX) + 'px', text: eaTime(hr * 60) }));
    gut.appendChild(gbody); grid.appendChild(gut);
    for (var i = 0; i < 7; i++) {
      var t = new Date(mon); t.setDate(mon.getDate() + i); var k = eaKey(t), bl = eaBlocks(d.days[k]), g = eaBalanceGame(bl), today = k === eaKey();
      var col = h('div', { class: 'ea-wk-day' + (today ? ' today' : '') });
      col.appendChild(h('div', { class: 'ea-wk-hd' }, [h('b', { text: t.toLocaleDateString('en-AU', { weekday: 'short' }) }), h('span', { text: t.getDate() + '' }), bl.length ? h('i', { class: g.ok ? 'ok' : 'no', title: g.ok ? 'Balanced' : 'Needed more green', text: g.ok ? '⚖️' : '' }) : null]));
      var body = h('div', { class: 'ea-wk-col', style: 'height:' + Math.round((T1 - T0) * PX) + 'px' });
      for (var hr2 = T0 / 60; hr2 <= T1 / 60 - 1; hr2 += 2) body.appendChild(h('span', { class: 'ea-wk-ln', style: 'top:' + Math.round((hr2 * 60 - T0) * PX) + 'px' }));
      bl.forEach(function (b) {
        var k2 = eaKind(b.kind), a = Math.max(T0, eaMins(b.start)), e = Math.min(T1, eaMins(b.end)); if (e <= a) return;
        var ht = Math.max(10, (e - a) * PX - 2);
        body.appendChild(h(onEdit ? 'button' : 'div', { class: 'ea-wk-b' + (ht < 22 ? ' tiny' : '') + (onEdit ? ' ed' : ''), type: onEdit ? 'button' : null, style: 'top:' + Math.round((a - T0) * PX) + 'px;height:' + Math.round(ht) + 'px;--c:' + k2.c + ';--l:' + k2.light, title: eaTime(eaMins(b.start)) + ' ' + b.what + ' · ' + k2.name + (onEdit ? ' · tap to edit' : ''), 'aria-label': onEdit ? 'Edit ' + b.what + ', ' + eaTime(eaMins(b.start)) : null, onclick: onEdit ? (function (kk, id) { return function () { onEdit(kk, id); }; })(k, b.id) : null }, [h('span', { text: b.what })]));
      });
      col.appendChild(body);
      // this day's balance, along the bottom of its column
      var db = eaBalance(bl), dgr = (db.filter(function (x) { return x.k.k === 'green'; })[0] || {}).pc || 0;
      col.appendChild(h('div', { class: 'ea-wk-ft' }, bl.length ? [h('div', { class: 'ea-bal mini', role: 'img', 'aria-label': db.map(function (x) { return x.k.name + ' ' + x.pc + '%'; }).join(', ') }, db.filter(function (x) { return x.pc; }).map(function (x) { return h('i', { style: 'flex:' + x.pc + ' 1 0;background:' + x.k.light + ';border-color:' + x.k.c, title: x.k.name + ' ' + x.pc + '%' }); })), h('span', { text: dgr + '% recharge' })] : [h('span', { class: 'none', text: '–' })]));
      allBl = allBl.concat(bl); grid.appendChild(col);
    }
    var wb = eaBalance(allBl);
    gut.appendChild(h('div', { class: 'ea-wk-ft' }));
    var sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    return { el: grid, bal: wb, g: eaBalanceGame(allBl), n: allBl.length, label: (offset === 0 ? 'Your last 7 days' : offset === -1 ? 'The 7 days before that' : '') + ' · ' + mon.getDate() + ' ' + mon.toLocaleDateString('en-AU', { month: 'short' }) + ' – ' + sun.getDate() + ' ' + sun.toLocaleDateString('en-AU', { month: 'short' }) };
  }
  // an example 3 days, so they (and Sav) can see how it all works. Kept separate from their real log.
  var EA_KD = 'bt-energy-demo';
  function eaDemoOn() { try { return localStorage.getItem('bt-energy-demo-on') === '1'; } catch (e) { return false; } }
  function eaDemoSet(on) {
    try {
      if (!on) { localStorage.removeItem('bt-energy-demo-on'); return; }
      localStorage.setItem(EA_KD, JSON.stringify(eaExample(false)));
      localStorage.setItem('bt-energy-demo-on', '1');
    } catch (e) {}
  }
  // the example week. lockedOnly: the plan only has the work blocks locked in, so "Fill the gaps" has something to do
  function eaExample(lockedOnly) {
    {
      var B = function (s, e, w, k, r) { var ns = k === 'green' ? (/danc|music|walk/i.test(w) ? 2 : 4) : k === 'red' ? (r <= 1 ? 0 : 1) : k === 'yellow' ? (r <= 2 ? 1 : 3) : (r <= 1 ? 6 : 5); return { id: s + w, start: s, end: e, what: w, kind: k, rate: r, ns: ns }; };
      // a full example week, one template per weekday (Mon = 0 … Sun = 6), laid over the last 7 days
      var W = [
        [B('06:30', '07:30', 'Getting ready', 'yellow', 3), B('07:30', '09:00', 'Emails + admin', 'yellow', 3), B('09:00', '11:00', 'Meetings', 'red', 1), B('11:00', '11:30', 'A walk outside', 'green', 3), B('11:30', '13:00', 'Deep focus work', 'yellow', 2), B('13:00', '13:30', 'Lunch at my desk', 'yellow', 2), B('13:30', '15:30', 'Meetings', 'red', 1), B('15:30', '16:00', 'Scrolling my phone', 'pink', 1), B('17:30', '18:30', 'Cooking dinner', 'yellow', 2), B('19:00', '21:30', 'TV', 'pink', 2)],
        [B('06:30', '07:00', 'Coffee in the sun', 'green', 4), B('07:00', '08:30', 'Emails + admin', 'yellow', 3), B('08:30', '11:00', 'Deep focus work', 'yellow', 3), B('11:00', '11:30', 'A walk outside', 'green', 4), B('12:00', '13:00', 'Coffee with a friend', 'green', 5), B('13:00', '14:30', 'Meetings', 'red', 3), B('14:30', '14:50', 'Breathwork', 'green', 4), B('15:00', '17:00', 'Emails + admin', 'yellow', 3), B('18:30', '19:00', 'Music + dancing', 'green', 4), B('20:30', '21:30', 'Reading in the sun', 'green', 4)],
        [B('06:30', '07:30', 'Getting ready', 'yellow', 3), B('08:00', '10:00', 'Meetings', 'red', 2), B('10:00', '12:00', 'Meetings', 'red', 1), B('12:00', '12:30', 'Lunch at my desk', 'yellow', 1), B('12:30', '15:00', 'Deep focus work', 'yellow', 1), B('15:00', '16:00', 'Ruminating', 'red', 1), B('17:00', '18:30', 'Kids’ dinner + bath', 'red', 1), B('18:30', '21:30', 'Scrolling my phone', 'pink', 1)],
        [B('06:30', '07:30', 'Getting ready', 'yellow', 2), B('07:30', '09:00', 'Emails + admin', 'yellow', 2), B('09:00', '09:30', 'A walk outside', 'green', 3), B('09:30', '12:00', 'Deep focus work', 'yellow', 3), B('12:00', '12:20', 'Breathwork', 'green', 4), B('13:00', '14:30', 'Meetings', 'red', 2), B('15:00', '16:00', 'Coffee with a friend', 'green', 4), B('17:30', '18:30', 'Cooking dinner', 'yellow', 3), B('20:00', '20:45', 'A bath or shower', 'green', 4)],
        [B('06:30', '07:30', 'Getting ready', 'yellow', 4), B('08:00', '10:30', 'Deep focus work', 'yellow', 3), B('10:30', '12:00', 'Meetings', 'red', 2), B('12:00', '13:00', 'Lunch in the sun', 'green', 4), B('13:00', '15:30', 'Emails + admin', 'yellow', 3), B('16:00', '16:45', 'Music + dancing', 'green', 5), B('18:30', '21:30', 'Dinner with friends', 'green', 4)],
        [B('08:00', '09:00', 'Coffee in the sun', 'green', 5), B('09:00', '11:00', 'Housework', 'yellow', 3), B('11:00', '13:00', 'Being in nature', 'green', 5), B('14:00', '16:00', 'Kids’ sport', 'yellow', 3), B('16:30', '18:00', 'Reading in the sun', 'green', 4), B('19:00', '21:30', 'TV', 'pink', 3)],
        [B('07:30', '09:30', 'Meal prep', 'yellow', 2), B('10:00', '11:00', 'Housework', 'yellow', 2), B('12:00', '15:00', 'Family lunch', 'red', 1), B('15:00', '16:00', 'Ruminating about the week', 'red', 1), B('16:00', '18:00', 'Scrolling my phone', 'pink', 1), B('18:00', '19:30', 'Planning the week', 'yellow', 1), B('19:30', '21:30', 'TV', 'pink', 1)]
      ];
      var days = {}; for (var di = 6; di >= 0; di--) { var t0 = new Date(); t0.setDate(t0.getDate() - di); days[eaKey(t0)] = { blocks: JSON.parse(JSON.stringify(W[eaWd(t0)])) }; }
      var P = function (s0, e0, w, k) { return { id: s0 + w + Math.random(), start: s0, end: e0, what: w, kind: k }; }, pd = {};
      [0, 1, 2, 3, 4].forEach(function (i) { pd[i] = [Object.assign(P('09:00', '10:30', 'Meetings', 'red'), { lock: true }), P('10:30', '10:50', 'A walk outside', 'green'), Object.assign(P('11:00', '13:00', 'Deep focus work', 'yellow'), { lock: true }), P('13:00', '13:30', 'Lunch in the sun', 'green'), Object.assign(P('14:00', '15:30', 'Meetings', 'red'), { lock: true }), Object.assign(P('15:30', '16:30', 'Emails + admin', 'yellow'), { lock: true }), P('15:30', '15:50', 'Breathwork', 'green'), P('18:30', '19:00', 'Music + dancing', 'green')]; });
      pd[5] = [P('09:00', '10:00', 'Coffee with a friend', 'green'), P('10:00', '12:00', 'Housework', 'yellow'), P('16:00', '17:00', 'Reading in the sun', 'green')]; pd[6] = [P('08:00', '09:00', 'Being in nature', 'green'), P('14:00', '16:00', 'Meal prep', 'yellow')];
      if (lockedOnly) Object.keys(pd).forEach(function (k) { pd[k] = pd[k].filter(function (b) { return b.lock; }); });
      return { days: days, plan: { days: pd }, setup: true, lists: { drains: ['Meetings', 'Lots of peopling', 'Emails + admin', 'Noise + crowds'], fills: ['A walk outside', 'Music + dancing', 'Reading in the sun', 'Breathwork', 'Coffee with a friend'], hide: [] } };
    }
  }
  // the playground: load the example week as if it were Sav's own log, so the whole app acts on it (Home, reps, audit, plan)
  var EA_SEEDV = 'bt-ea-example-v3';
  function eaSeedPlayground(force) {
    if (!playground()) return;
    if (window.BT_DEMO && window.BT_DEMO.skip === 'box') return; // the Box walkthrough starts before the Energy Audit
    try {
      // once per version (or when asked), the example week replaces whatever's in the log, exactly as if Sav had typed it in herself
      var cur = null; try { cur = JSON.parse(localStorage.getItem(EA_K) || 'null'); } catch (e) {}
      if (!force && cur && cur.example === EA_SEEDV) return;
      var ex = eaExample(true); ex.patSeen = 0; ex.example = EA_SEEDV;
      localStorage.setItem(EA_K, JSON.stringify(ex));
      localStorage.removeItem('bt-energy-demo-on');
      // and she's done the Energy Audit lesson a few days ago, so the Energy Audit week shows in her reps and reminders
      var pr = JSON.parse(localStorage.getItem(K.prog) || '{}') || {}; pr.done = pr.done || {}; pr.doneAt = pr.doneAt || {}; pr.pct = pr.pct || {};
      if (!pr.done.w2a2) { pr.done.w2a2 = true; pr.pct.w2a2 = 100; pr.doneAt.w2a2 = Date.now() - 3 * 864e5; localStorage.setItem(K.prog, JSON.stringify(pr)); }
    } catch (e) {}
  }
  // Energy Audit week: the 7 days after they finish the Energy Audit lesson, it's part of Today's reps
  function eaWeekInfo() {
    var t = (prog().doneAt || {}).w2a2; if (!t) return null; var rs = eaData().restartAt; if (rs && rs > t) t = rs;
    var a = new Date(t); a.setHours(12, 0, 0, 0); var b = new Date(); b.setHours(12, 0, 0, 0);
    var dayN = Math.round((b - a) / 864e5) + 1; if (dayN < 1 || dayN > 7) return null;
    var d = eaData(), n = eaBlocks(d.days[eaKey()]).length;
    return { day: dayN, n: n, logged: eaLoggedDays(d).length };
  }
  // Today's reps → Energy Audit: a little tracker right on Home. Log what you're doing in two taps,
  // the see-saw balances itself and tells you where you're at, with a recharge to tip it back.
  var EA_REP = { kind: '', dur: 30, what: '' };
  function eaRepsOn() { var pr = prog(); return !!((pr.done || {}).w2a2 || (pr.pct || {}).w2a2 || Object.keys(eaData().days).length); }
  function eaRepsSection() {
    var d = eaData(), bl = eaBlocks(d.days[eaKey()]), g = eaBalanceGame(bl), w = eaWeekInfo(), lists = eaLists(d);
    var sec = h('section', { class: 'rp-sec rp-ea2', 'data-rp': 'energy' });
    var redraw = function () { var nb = eaRepsSection(); sec.replaceWith(nb); };
    sec.appendChild(h('div', { class: 'rp-sec-h' }, [h('span', { class: 'rp-ic', 'aria-hidden': 'true' }, [emblem('energy') || document.createTextNode('🔋')]), h('div', null, [h('h3', { text: 'Energy Audit' }), h('span', { text: w ? 'Day ' + w.day + ' of 7 · ' + (bl.length >= 3 ? 'Nice, keep going' : 'aim for at least 3 blocks') : 'Track your battery as you go' })]), h('span', { class: 'rp-tick' + (bl.length >= 3 ? ' on' : ''), 'aria-hidden': 'true', text: bl.length >= 3 ? '✓' : '' })]));
    // where you're at
    var fm = function (m) { return m >= 90 ? (Math.round(m / 30) / 2) + ' hours' : m + ' minutes'; };
    if (bl.length) {
      var sw = h('div', { class: 'rp-ea-saw' }); sw.innerHTML = eaSeesaw(g); sec.appendChild(sw); sec.appendChild(eaSawNote(g));
      var fills = lists.fills.map(function (x) { return x.t; }); if (!fills.length) fills = ['A walk outside', 'Music you love', 'Slow breathing'];
      sec.appendChild(h('p', { class: 'rp-ea-v' + (g.ok ? ' ok' : '') }, g.ok ? [h('b', { text: '⚖️ Your battery’s balanced. ' }), 'Your recharge is keeping up with your drain today.'] : [h('b', { text: 'You’re tipping towards drain. ' }), 'About ' + fm(g.short) + ' of recharge would balance it. Try one now:']));
      if (!g.ok) sec.appendChild(h('div', { class: 'rp-ea-sug' }, fills.slice(0, 3).map(function (f) { return h('button', { class: 'rp-ea-chip g', type: 'button', onclick: function (e) { var d2 = eaData(), day2 = d2.days[eaKey()] = d2.days[eaKey()] || { blocks: [] }, now = new Date(), m = now.getHours() * 60 + Math.floor(now.getMinutes() / 5) * 5; day2.blocks = (day2.blocks || []).concat([{ id: String(Date.now()), start: eaT24(m), end: eaT24(Math.min(24 * 60 - 5, m + 20)), what: f, kind: 'green' }]); eaSave(d2); try { sparkleBurst(e.currentTarget); } catch (x) {} APP.toast('Planned: 20 minutes of ' + f.toLowerCase() + ', starting now.'); setTimeout(redraw, 300); } }, ['＋ ' + f, h('span', { text: ' 20m' })]); })));
    } else sec.appendChild(h('p', { class: 'rp-ea-v', text: 'Log what you’ve been doing and I’ll show you how your battery is balancing.' }));
    // log what you're doing, two taps
    var what = h('input', { class: 'bt-in sm', placeholder: 'What have you been doing?', 'aria-label': 'What have you been doing?', value: EA_REP.what });
    what.addEventListener('input', function () { EA_REP.what = what.value; });
    var qs = lists.drains.slice(0, 3).map(function (x) { return [x.t, 'yellow']; }).concat(lists.fills.slice(0, 2).map(function (x) { return [x.t, 'green']; }));
    var kindRow = h('div', { class: 'rp-ea-kinds', role: 'radiogroup', 'aria-label': 'Did it drain you or recharge you?' });
    var drawK = function () { kindRow.innerHTML = ''; EA_KINDS.forEach(function (k) { var on = EA_REP.kind === k.k; kindRow.appendChild(h('button', { class: 'rp-ea-k' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', style: '--c:' + k.c + ';--l:' + k.light, text: k.name.replace(' / disassociating', ''), onclick: function () { EA_REP.kind = k.k; drawK(); } })); }); };
    drawK();
    var durRow = h('div', { class: 'rp-ea-dur', role: 'radiogroup', 'aria-label': 'For how long?' });
    var drawD = function () { durRow.innerHTML = ''; durRow.appendChild(h('span', { text: 'For the last' })); [[5, '5m'], [10, '10m'], [15, '15m'], [30, '30m'], [60, '1h'], [120, '2h'], [180, '3h']].forEach(function (x) { var on = EA_REP.dur === x[0]; durRow.appendChild(h('button', { class: 'rp-ea-d' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', text: x[1], onclick: function () { EA_REP.dur = x[0]; drawD(); } })); }); };
    drawD();
    var err = h('p', { class: 'ea-err', 'aria-live': 'polite' });
    var log = h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Log it', onclick: function (e) {
      var t = tx(what.value); if (!t) { err.textContent = 'What have you been doing?'; what.focus(); return; }
      if (!EA_REP.kind) { err.textContent = 'Did it drain you or recharge you?'; return; }
      var d2 = eaData(), day2 = d2.days[eaKey()] = d2.days[eaKey()] || { blocks: [] }, now = new Date(), end = Math.max(EA_REP.dur, now.getHours() * 60 + Math.floor(now.getMinutes() / 5) * 5);
      day2.blocks = (day2.blocks || []).concat([{ id: String(Date.now()), start: eaT24(end - EA_REP.dur), end: eaT24(end), what: t, kind: EA_REP.kind }]); d2.setup = d2.setup || Date.now();
      eaSave(d2); EA_REP = { kind: '', dur: EA_REP.dur, what: '' }; try { if (window.BT_EA_CHANGED) setTimeout(window.BT_EA_CHANGED, 320); } catch (x) {}
      try { sparkleBurst(e.currentTarget); } catch (x) {} setTimeout(redraw, 300);
    } });
    sec.appendChild(h('div', { class: 'rp-ea-log' }, [what,
      qs.length ? h('div', { class: 'rp-ea-q' }, qs.map(function (q) { return h('button', { class: 'rp-ea-chip', type: 'button', text: q[0], onclick: function () { what.value = EA_REP.what = q[0]; if (!EA_REP.kind) { EA_REP.kind = q[1]; drawK(); } } }); })) : null,
      kindRow, durRow, err, log]));
    if (bl.length) sec.appendChild(h('div', { class: 'rp-ea-today' }, bl.slice(-4).map(function (b) { var k = eaKind(b.kind); return h('span', { class: 'rp-ea-b', style: '--c:' + k.c + ';--l:' + k.light, title: eaTime(eaMins(b.start)) + ' ' + b.what, text: b.what }); })));
    sec.appendChild(h('a', { class: 'rp-link', href: '#Energy', onclick: function () { try { sessionStorage.setItem('bt-ea-tab', 'tracker'); } catch (x) {} }, text: 'Open my full tracker →' }));
    return sec;
  }
  window.BT_REPS_EXTRA = function (box) {
    if (box.classList.contains('rp-locked') || box.classList.contains('rp-compact') || !eaRepsOn()) return;
    var end = box.querySelector('.rp-end') || box.querySelector('.rp-mini-acts');
    if (box.classList.contains('rp-mini')) {
      var w = eaWeekInfo(), n = eaBlocks(eaData().days[eaKey()]).length, ok = n >= 3;
      var row = h('a', { class: 'rp-ea' + (ok ? ' on' : ''), href: '#Energy', 'data-rp': 'energy' }, [h('span', { class: 'rp-ic', 'aria-hidden': 'true' }, [emblem('energy') || document.createTextNode('🔋')]),
        h('span', { class: 'rp-ea-t' }, [h('b', { text: ok ? 'Energy logged today' : 'Add your day to your Energy Audit' }), h('span', { text: (w ? 'Day ' + w.day + ' of 7 · ' : '') + (n ? n + (n === 1 ? ' block' : ' blocks') + ' so far' : 'What drained you and what filled you back up?') })]),
        h('span', { class: 'rp-tick', 'aria-hidden': 'true', text: ok ? '✓' : '→' })]);
      if (end) end.parentNode.insertBefore(row, end); else box.appendChild(row); return;
    }
    if (box.classList.contains('rp-compact')) return;
    var sec = eaRepsSection();
    if (box.classList.contains('rp-compact')) {
      var w2 = eaWeekInfo(), n2 = eaBlocks(eaData().days[eaKey()]).length;
      var fold = h('details', { class: 'rp-eafold' + (n2 >= 3 ? ' on' : ''), open: EA_FOLD_OPEN ? true : null, ontoggle: function () { EA_FOLD_OPEN = fold.open; } }, [h('summary', null, [h('span', { class: 'rp-ic', 'aria-hidden': 'true' }, [emblem('energy') || document.createTextNode('🔋')]),
        h('span', { class: 'rp-ea-t' }, [h('b', { text: 'Energy Audit' }), h('span', { text: (w2 ? 'Day ' + w2.day + ' of 7 · ' : '') + (n2 ? n2 + (n2 === 1 ? ' block' : ' blocks') + ' today' : 'Log what drained or filled you') })]),
        h('span', { class: 'rp-tick', 'aria-hidden': 'true', text: n2 >= 3 ? '✓' : '+' })]), sec]);
      sec = fold;
    }
    if (end) end.parentNode.insertBefore(sec, end); else box.appendChild(sec);
  };
  var EA_FOLD_OPEN = false;
  // the three-step picture at the top of the Energy Audit, drawn in the same hand-drawn style as the What If? Workout
  var EA_ART = [
    ['Notice', 'Notice what drains you,', 'A stick person with a draining battery above their head, red and yellow blocks of the day falling out of it',
     '<g filter="url(#eaf1)"><rect x="58" y="22" width="78" height="40" rx="9" fill="#FFFFFF" stroke="#4E0C08" stroke-width="3"/><rect x="136" y="34" width="8" height="16" rx="2.5" fill="#4E0C08"/><rect x="64" y="28" width="22" height="28" rx="4" fill="#F2994A"/><path d="M98 30 l-6 12 h8 l-6 12" fill="none" stroke="#E5534B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
     + '<rect x="30" y="88" width="34" height="16" rx="5" fill="#F6D3CF" stroke="#C0392B" stroke-width="2" transform="rotate(-12 47 96)"/><rect x="138" y="84" width="38" height="16" rx="5" fill="#FBEFC2" stroke="#D9A400" stroke-width="2" transform="rotate(10 157 92)"/><rect x="22" y="128" width="30" height="16" rx="5" fill="#FBEFC2" stroke="#D9A400" stroke-width="2" transform="rotate(8 37 136)"/><rect x="148" y="124" width="32" height="16" rx="5" fill="#F6D3CF" stroke="#C0392B" stroke-width="2" transform="rotate(-8 164 132)"/>'
     + '<circle cx="100" cy="100" r="14" fill="#FFFFFF" stroke="#4E0C08" stroke-width="2.4"/><path d="M94 98 h3 M103 98 h3" stroke="#4E0C08" stroke-width="2" stroke-linecap="round"/><path d="M95 108 q5 -4 10 0" fill="none" stroke="#4E0C08" stroke-width="2" stroke-linecap="round"/><path d="M100 114 L100 150 M100 150 L88 178 M100 150 L112 178 M100 124 L84 140 M100 124 L116 140" fill="none" stroke="#4E0C08" stroke-width="3" stroke-linecap="round"/>'
     + '<path d="M80 70 q-4 6 0 10 M120 70 q4 6 0 10" fill="none" stroke="#B9ADAA" stroke-width="2.4" stroke-linecap="round"/></g><text x="47" y="100" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="10" fill="#8E2A1F" transform="rotate(-12 47 96)">meetings</text><text x="157" y="96" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="10" fill="#7A5A00" transform="rotate(10 157 92)">emails</text><text x="37" y="140" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="10" fill="#7A5A00" transform="rotate(8 37 136)">admin</text><text x="164" y="136" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="10" fill="#8E2A1F" transform="rotate(-8 164 132)">noise</text>'],
    ['Track', 'log your day in blocks,', 'A page of your day with soft coloured blocks and a battery line gently rising and falling, and a pencil',
     '<g filter="url(#eaf2)"><path d="M34 20 L162 16 L168 170 L40 174 Z" fill="#FFFFFF" stroke="#4E0C08" stroke-width="3" stroke-linejoin="round"/>'
     + '<rect x="50" y="132" width="22" height="18" rx="5" fill="#FBEFC2" stroke="#D9A400" stroke-width="1.6"/><rect x="74" y="132" width="26" height="18" rx="5" fill="#F6D3CF" stroke="#C0392B" stroke-width="1.6"/><rect x="102" y="132" width="14" height="18" rx="5" fill="#DDF0D6" stroke="#5FA052" stroke-width="1.6"/><rect x="118" y="132" width="20" height="18" rx="5" fill="#FBDDEB" stroke="#E8338A" stroke-width="1.6"/><rect x="140" y="132" width="14" height="18" rx="5" fill="#DDF0D6" stroke="#5FA052" stroke-width="1.6"/>'
     + '<path d="M52 66 C66 60 72 92 86 104 C98 114 104 70 112 62 C122 52 130 96 140 98 C148 99 150 80 154 74 L154 122 L52 122 Z" fill="#F4C2F7" fill-opacity=".3"/><path d="M52 66 C66 60 72 92 86 104 C98 114 104 70 112 62 C122 52 130 96 140 98 C148 99 150 80 154 74" fill="none" stroke="#4E0C08" stroke-width="2.8" stroke-linecap="round"/>'
     + '<circle cx="52" cy="66" r="4.5" fill="#A5D88F" stroke="#4E0C08" stroke-width="1.6"/><circle cx="86" cy="104" r="4.5" fill="#E5534B" stroke="#4E0C08" stroke-width="1.6"/><circle cx="112" cy="62" r="4.5" fill="#3DAA4A" stroke="#4E0C08" stroke-width="1.6"/><circle cx="140" cy="98" r="4.5" fill="#F2994A" stroke="#4E0C08" stroke-width="1.6"/>'
     + '<path d="M168 150 L190 92 L198 96 L176 154 Z" fill="#F4C2F7" stroke="#4E0C08" stroke-width="2.2" stroke-linejoin="round"/><path d="M190 92 L193 84 L201 88 L198 96" fill="#F28C3B" stroke="#4E0C08" stroke-width="2.2" stroke-linejoin="round"/></g><text x="100" y="44" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="15" fill="#4E0C08" transform="rotate(-2 100 44)">my day</text>'],
    ['Balance', 'and balance it with recharge.', 'A happy stick person on a level see-saw, a big green battery on one side and the drain on the other',
     '<g filter="url(#eaf3)"><path d="M88 176 L100 150 L112 176 Z" fill="#E9C9E8" stroke="#4E0C08" stroke-width="2.6" stroke-linejoin="round"/><rect x="18" y="142" width="164" height="8" rx="4" fill="#4E0C08"/>'
     + '<rect x="24" y="104" width="54" height="38" rx="10" fill="#DDF0D6" stroke="#5FA052" stroke-width="2.6"/><rect x="78" y="116" width="6" height="14" rx="2" fill="#5FA052"/><path d="M52 110 l-8 13 h9 l-6 13" fill="none" stroke="#3DAA4A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'
     + '<rect x="124" y="104" width="54" height="38" rx="10" fill="#F6D3CF" stroke="#C0392B" stroke-width="2.6"/>'
     + '<circle cx="100" cy="66" r="13" fill="#FFFFFF" stroke="#4E0C08" stroke-width="2.4"/><path d="M94 63 q2 -2 4 0 M102 63 q2 -2 4 0" fill="none" stroke="#4E0C08" stroke-width="1.8" stroke-linecap="round"/><path d="M94 70 q6 6 12 0" fill="none" stroke="#4E0C08" stroke-width="2" stroke-linecap="round"/><path d="M100 79 L100 112 M100 112 L90 140 M100 112 L110 140 M100 88 L78 70 M100 88 L122 70" fill="none" stroke="#4E0C08" stroke-width="3" stroke-linecap="round"/>'
     + '<path d="M44 34 l4 -10 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.6" stroke-linejoin="round"/><path d="M152 28 l3 -7 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 z" fill="#F4C2F7" stroke="#4E0C08" stroke-width="1.6" stroke-linejoin="round"/></g><text x="151" y="127" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="12" fill="#8E2A1F">drain</text>']
  ];
  function eaArt() {
    return h('div', { class: 'ea-art' }, EA_ART.map(function (a, i) {
      var f = h('figure', { class: 'ea-art-f' }); var n = i + 1;
      f.innerHTML = '<div class="ea-art-h"><span class="ea-art-n">' + n + '</span><span class="ea-art-k">' + a[0] + '</span></div><svg viewBox="0 0 200 190" role="img" aria-label="' + a[2] + '"><defs><filter id="eaf' + n + '" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="' + (17 + n * 6) + '"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter></defs>' + a[3] + '</svg><figcaption>' + a[1] + '</figcaption>';
      return f;
    }));
  }
  // ---- design your ideal week (unlocks with the patterns). Planned blocks are dotted placeholders. ----
  var EA_WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function eaWd(t) { return (new Date(t || Date.now()).getDay() + 6) % 7; } // 0 = Monday
  function eaPlan(d) { d.plan = d.plan || { days: {} }; d.plan.days = d.plan.days || {}; return d.plan; }
  function eaPlanBlocks(d, wd) { return ((eaPlan(d).days[wd]) || []).slice().sort(function (a, b) { return eaMins(a.start) - eaMins(b.start); }); }
  // the planned week. With io it works like a calendar app: drag a block to move it (up, down or to another day),
  // drag its bottom edge to make it longer, tap a block to edit it, tap an empty spot to add one there.
  // On a phone, press and hold a block for a moment before dragging, so swiping still scrolls.
  // bring in what's already booked from their own calendar (Google, Apple or Outlook), as locked blocks on the plan
  function eaCalAdd(d, events) {
    var p = eaPlan(d), old = {}, n = 0;
    Object.keys(p.days).forEach(function (k) { p.days[k] = (p.days[k] || []).filter(function (b) { if (b.cal) { old[b.calKey] = b; return false; } return true; }); });
    events.forEach(function (ev) {
      var s0 = new Date(ev.start), e0 = new Date(ev.end || +s0 + 3600e3); if (isNaN(s0)) return;
      var sm = s0.getHours() * 60 + s0.getMinutes(), em = eaKey(e0) === eaKey(s0) ? e0.getHours() * 60 + e0.getMinutes() : 24 * 60 - 15;
      if (em <= sm || em - sm > 12 * 60) return;
      var wd = eaWd(s0), key = String(ev.title || 'Busy') + '|' + wd + '|' + sm, was = old[key] || {};
      (p.days[wd] = p.days[wd] || []).push({ id: 'cal' + wd + sm + String(ev.id || '').slice(-6).replace(/\W/g, ''), start: eaT24(sm), end: eaT24(em), what: was.what || String(ev.title || 'Busy').slice(0, 60), kind: was.kind || 'yellow', lock: was.lock === false ? undefined : true, cal: true, calKey: key });
      n++;
    });
    d.cal = Object.assign({}, d.cal || {}, { at: Date.now(), n: n });
    return n;
  }
  function eaT24(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  function eaCalImport(d, onDone, data2, save2) {
    var c = d.cal || {}, box = h('details', { class: 'ea-cal' + (c.at ? ' has' : '') });
    box.appendChild(h('summary', null, [h('span', { class: 'ea-cal-ic', 'aria-hidden': 'true', text: '📅' }), h('span', null, [h('b', { text: c.at ? 'Your calendar is in' : 'Bring in your calendar' }), h('span', { text: c.at ? (c.n || 0) + ' events this week, loaded ' + agoText(c.at) + '. Tap to refresh.' : 'Load what’s already booked from Google, Apple or Outlook' })])]));
    var inner = h('div', { class: 'ea-cal-in' }); box.appendChild(inner);
    var msg = h('p', { class: 'ea-err', 'aria-live': 'polite' });
    var load = function (url, btn) {
      msg.textContent = '';
      if (!APP.live || playground()) {
        var base = new Date(); base.setHours(0, 0, 0, 0);
        var at = function (dd, hh, mm) { var t = new Date(base); t.setDate(t.getDate() + dd); t.setHours(hh, mm || 0, 0, 0); return t.toISOString(); };
        var ex = [[1, 9, 0, 10, 0, 'Team meeting'], [2, 15, 0, 15, 30, 'School pickup'], [3, 11, 0, 12, 30, 'Dentist'], [4, 18, 30, 20, 0, 'Dinner with friends']].map(function (x, i) { return { id: 'ex' + i, start: at(x[0], x[1], x[2]), end: at(x[0], x[3], x[4]), title: x[5] }; });
        var d2 = data2(); var n0 = eaCalAdd(d2, ex); d2.cal.url = ''; save2(d2); APP.toast('Playground: loaded ' + n0 + ' example events. In the app it loads your real calendar.'); if (onDone) onDone(); return;
      }
      if (!/^(https?|webcals?):\/\//i.test(url)) { msg.textContent = 'Paste the private calendar link first (it starts with https:// or webcal://).'; return; }
      btn.disabled = true; btn.textContent = 'Loading your calendar…';
      APP.sb().auth.getSession().then(function (r) {
        var tok = r && r.data && r.data.session && r.data.session.access_token;
        return fetch('/.netlify/functions/my-calendar', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ url: url }) });
      }).then(function (r) { return r.ok ? r.json() : r.text().then(function (t) { throw new Error(t || 'Couldn’t load it'); }); }).then(function (j) {
        var d2 = data2(), n0 = eaCalAdd(d2, j.events || []); d2.cal.url = url; save2(d2); try { var mc = mcal(); if (!mc.url) { mc.url = url; mc.src = /google/.test(url) ? 'google' : /icloud/.test(url) ? 'apple' : /outlook|office|live\./.test(url) ? 'outlook' : ''; mc.at = 0; mcalSave(mc); mcalRefresh(true); } } catch (x) {}
        APP.toast(n0 ? 'Loaded ' + n0 + ' events from your calendar. They’re locked in on your plan.' : 'Your calendar’s clear for the next 7 days.'); if (onDone) onDone();
      }).catch(function (e) { btn.disabled = false; btn.textContent = 'Load my week'; msg.textContent = String(e.message || e).slice(0, 160); });
    };
    var inp = h('input', { class: 'bt-in', type: 'url', placeholder: APP.live && !playground() ? 'Paste your private calendar link' : 'In the playground this loads example events', 'aria-label': 'Your private calendar link', value: c.url || '' });
    var go = h('button', { class: 'bt-btn lime sm', type: 'button', text: c.at ? '↻ Refresh my week' : 'Load my week', onclick: function () { load(tx(inp.value), go); } });
    inner.appendChild(h('p', { class: 'bt-sub', text: 'Your events for the next 7 days land on your plan as locked blocks (marked 📅), so your recharges get planned around them. Tap any of them to say whether it drains or recharges you. It only reads your calendar, it never changes it.' }));
    inner.appendChild(h('div', { class: 'ea-cal-row' }, [inp, go])); inner.appendChild(msg);
    inner.appendChild(h('div', { class: 'ea-cal-how' }, [
      h('details', null, [h('summary', { text: 'Google Calendar: where’s my link?' }), h('ol', null, ['On a computer, open Google Calendar and click the ⚙️ cog → Settings.', 'On the left, click your calendar’s name under “Settings for my calendars”.', 'Scroll to “Integrate calendar” and copy the “Secret address in iCal format”.', 'Paste it here. Keep it private, it’s like a key to your calendar.'].map(function (t) { return h('li', { text: t }); }))]),
      h('details', null, [h('summary', { text: 'Apple Calendar (iPhone or Mac): where’s my link?' }), h('ol', null, ['In the Calendar app, tap Calendars, then the ⓘ next to your calendar.', 'Turn on “Public Calendar” and tap Share Link → Copy.', 'Paste it here. (Anyone with the link can see the events, so only share it here.)'].map(function (t) { return h('li', { text: t }); }))]),
      h('details', null, [h('summary', { text: 'Outlook: where’s my link?' }), h('ol', null, ['In Outlook on the web, go to ⚙️ Settings → Calendar → Shared calendars.', 'Under “Publish a calendar”, pick your calendar and “Can view all details”, then Publish.', 'Copy the ICS link and paste it here.'].map(function (t) { return h('li', { text: t }); }))])]));
    if (c.at) inner.appendChild(h('button', { class: 'bt-wins-link', type: 'button', text: 'Take my calendar events off the plan', onclick: function () { var d2 = data2(), p2 = eaPlan(d2); Object.keys(p2.days).forEach(function (k) { p2.days[k] = (p2.days[k] || []).filter(function (b) { return !b.cal; }); }); d2.cal = {}; save2(d2); if (onDone) onDone(); } }));
    return box;
  }
  var EA_PSX = 0, EA_PE = null; // EA_PE: the plan block being edited (or '__new' for a spot they tapped)
  function eaPlanGrid(d, onRemove, onLock, io) {
    var T0 = 6 * 60, T1 = 23 * 60, PX = io ? 0.8 : 0.62, today = eaWd();
    for (var zw = 0; zw < 7; zw++) eaPlanBlocks(d, zw).forEach(function (b) { T0 = Math.min(T0, Math.floor(eaMins(b.start) / 60) * 60); T1 = Math.max(T1, Math.min(24 * 60, Math.ceil(eaMins(b.end) / 60) * 60)); });
    var grid = h('div', { class: 'ea-wk plan' + (io ? ' live' : '') }), bodies = [];
    var gut = h('div', { class: 'ea-wk-gut' }, [h('div', { class: 'ea-wk-hd' })]), gb = h('div', { class: 'ea-wk-col', style: 'height:' + Math.round((T1 - T0) * PX) + 'px' });
    for (var hr = T0 / 60; hr <= T1 / 60 - 1; hr += (io ? 1 : 2)) gb.appendChild(h('span', { class: 'ea-wk-hr', style: 'top:' + Math.round((hr * 60 - T0) * PX) + 'px', text: eaTime(hr * 60) }));
    gut.appendChild(gb); gut.appendChild(h('div', { class: 'ea-wk-ft' })); grid.appendChild(gut);
    var drag = function (el, wd, b, lab) {
      el.addEventListener('pointerdown', function (ev) {
        if (ev.button > 0 || ev.target.closest('button:not(.ea-wk-b)')) return;
        var rs = !!ev.target.closest('.ea-wk-rs'), touch = ev.pointerType === 'touch' && !rs;
        var a0 = eaMins(b.start), e0 = eaMins(b.end), y0 = ev.clientY, x0 = ev.clientX, moved = false, armed = !touch, gone = false, cur = { wd: wd, s: a0, e: e0 };
        var cols = bodies.map(function (c) { return c.getBoundingClientRect(); }), timer = null;
        var stopScroll = function (te) { if (armed && te.cancelable) te.preventDefault(); };
        if (touch) timer = setTimeout(function () { armed = true; el.classList.add('lift'); try { navigator.vibrate && navigator.vibrate(12); } catch (x) {} }, 320);
        else { ev.preventDefault(); try { el.setPointerCapture(ev.pointerId); } catch (x) {} }
        document.addEventListener('touchmove', stopScroll, { passive: false });
        var mv = function (e2) {
          var dy = e2.clientY - y0, dx = e2.clientX - x0;
          if (!armed) { if (Math.abs(dy) > 8 || Math.abs(dx) > 8) { gone = true; end(); } return; }
          if (!moved && Math.abs(dy) < 5 && Math.abs(dx) < 5) return;
          moved = true; el.classList.add('drag');
          var dm = Math.round(dy / PX / 15) * 15;
          if (rs) cur.e = Math.min(T1, Math.max(a0 + 15, e0 + dm));
          else {
            var len = e0 - a0; cur.s = Math.min(T1 - len, Math.max(T0, a0 + dm)); cur.e = cur.s + len;
            cols.forEach(function (r, k) { if (e2.clientX >= r.left - 2 && e2.clientX <= r.right + 2) cur.wd = k; });
            el.style.transform = 'translateX(' + Math.round(cols[cur.wd].left - cols[wd].left) + 'px)';
          }
          el.style.top = Math.round((cur.s - T0) * PX) + 'px'; el.style.height = Math.round(Math.max(10, (cur.e - cur.s) * PX - 2)) + 'px';
          lab.textContent = EA_WD[cur.wd] + ' ' + eaTime(cur.s) + '–' + eaTime(cur.e);
        };
        var end = function () {
          clearTimeout(timer); document.removeEventListener('touchmove', stopScroll);
          document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', cancel);
          el.classList.remove('lift');
        };
        var up = function () { end(); if (gone) return; if (moved) io.onMove(wd, b.id, cur.wd, cur.s, cur.e); else io.onTap(wd, b); };
        var cancel = function () { end(); if (moved) io.onMove(wd, b.id, cur.wd, cur.s, cur.e); };
        document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', cancel);
      });
      el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    };
    for (var i = 0; i < 7; i++) (function (i) {
      var bl = eaPlanBlocks(d, i), col = h('div', { class: 'ea-wk-day' + (i === today ? ' today' : '') });
      col.appendChild(h('div', { class: 'ea-wk-hd' }, [h('b', { text: EA_WD[i] })]));
      var body = h('div', { class: 'ea-wk-col', style: 'height:' + Math.round((T1 - T0) * PX) + 'px' }); bodies.push(body);
      for (var hr2 = T0 / 60; hr2 <= T1 / 60 - 1; hr2 += (io ? 1 : 2)) body.appendChild(h('span', { class: 'ea-wk-ln', style: 'top:' + Math.round((hr2 * 60 - T0) * PX) + 'px' }));
      if (io && io.pending && io.pending.wd === i) bl = bl.concat([{ id: '__new', start: io.pending.start, end: io.pending.end, what: io.pending.what || 'New block', kind: io.pending.kind || '', pend: true }]);
      // overlapping blocks sit side by side, like a calendar app
      var lanes = [], lane = {}, cl = [], clEnd = -1, groups = [];
      bl.slice().sort(function (x, y) { return eaMins(x.start) - eaMins(y.start); }).forEach(function (b) {
        var bs = eaMins(b.start), be = eaMins(b.end);
        if (bs >= clEnd && cl.length) { groups.push(cl); cl = []; lanes = []; }
        var li = 0; while (lanes[li] != null && lanes[li] > bs) li++; lanes[li] = be; lane[b.id] = li; cl.push(b); clEnd = Math.max(clEnd, be);
        b._n = function () { return lanes.length; };
      });
      if (cl.length) groups.push(cl);
      var wide = {}; groups.forEach(function (g) { var n = 0; g.forEach(function (b) { n = Math.max(n, lane[b.id] + 1); }); g.forEach(function (b) { wide[b.id] = n; delete b._n; }); });
      bl.forEach(function (b) {
        var k = eaKind(b.kind), a = Math.max(T0, eaMins(b.start)), e = Math.min(T1, eaMins(b.end)); if (e <= a) return; var ht = Math.max(10, (e - a) * PX - 2);
        var sel = io && io.editId === b.id && io.editWd === i, nL = wide[b.id] || 1, lp = (lane[b.id] || 0) / nL * 100;
        var lab = h('em', { class: 'ea-wk-t', text: eaTime(a) + '–' + eaTime(e) });
        var el = h(io ? 'div' : 'div', { class: 'ea-wk-b ' + (b.pend ? 'pend' : b.lock ? 'lock' : 'dot') + (ht < 22 ? ' tiny' : '') + (sel ? ' sel' : '') + (b.cal ? ' cal' : ''), style: 'top:' + Math.round((a - T0) * PX) + 'px;height:' + Math.round(ht) + 'px;' + (nL > 1 ? 'left:calc(' + lp.toFixed(1) + '% + 2px);right:auto;width:calc(' + (100 / nL).toFixed(1) + '% - 3px);' : '') + '--c:' + (b.pend && !b.kind ? '#8A7A77' : k.c) + ';--l:' + (b.pend && !b.kind ? '#F4EFEE' : k.light), title: EA_WD[i] + ' ' + eaTime(eaMins(b.start)) + ' ' + b.what + (b.lock ? ' · locked in' : ''), role: io ? 'button' : null, tabindex: io ? '0' : null, 'aria-label': io ? b.what + ', ' + EA_WD[i] + ' ' + eaTime(a) + ' to ' + eaTime(e) + '. Tap to edit, drag to move.' : null },
          [h('span', { text: (b.cal ? '📅 ' : '') + (b.lock ? '🔒 ' : '') + b.what }), io && ht >= 30 ? lab : null,
          !b.pend ? h('button', { class: 'ea-wk-x', type: 'button', 'aria-label': 'Remove ' + b.what + ' from ' + EA_WD[i], text: '✕', onclick: function (ev) { ev.stopPropagation(); onRemove(i, b.id); } }) : null,
          onLock && !b.pend ? h('button', { class: 'ea-wk-lk' + (b.lock ? ' on' : ''), type: 'button', 'aria-pressed': b.lock ? 'true' : 'false', 'aria-label': (b.lock ? 'Unlock ' : 'Lock in ') + b.what + ' on ' + EA_WD[i], text: b.lock ? '🔒' : '🔓', onclick: function (ev) { ev.stopPropagation(); onLock(i, b.id); } }) : null,
          io ? h('span', { class: 'ea-wk-rs', 'aria-hidden': 'true' }) : null]);
        if (io) { drag(el, i, b, lab); el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); io.onTap(i, b); } }); }
        body.appendChild(el);
      });
      if (io) body.addEventListener('click', function (ev) {
        if (ev.target.closest('.ea-wk-b')) return;
        var r = body.getBoundingClientRect(), m = Math.floor(((ev.clientY - r.top) / PX + T0) / 30) * 30;
        io.onEmpty(i, Math.max(T0, Math.min(T1 - 60, m)));
      });
      col.appendChild(body);
      var g = eaBalanceGame(bl.filter(function (x) { return !x.pend; }));
      col.appendChild(h('div', { class: 'ea-wk-ft' }, bl.length ? [h('span', { class: g.ok ? 'pl-ok' : 'pl-no', text: g.ok ? '⚖️ balanced' : '+' + g.short + 'm recharge' })] : [h('span', { class: 'none', text: '–' })]));
      grid.appendChild(col);
    })(i);
    return grid;
  }
  // ---- How to recharge: everything from the Energy Audit resource, with drawings ----
  var EA_SVG_F = '<defs><filter id="ehf" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="31"/><feDisplacementMap in="SourceGraphic" scale="2.4"/></filter></defs>';
  function eaBattSvg(kind) {
    var body = kind === 'body';
    return '<svg viewBox="0 0 160 110" role="img" aria-label="' + (body ? 'Your body battery' : 'Your mind battery') + '">' + EA_SVG_F + '<g filter="url(#ehf)">'
      + '<rect x="14" y="26" width="118" height="64" rx="14" fill="#FFFFFF" stroke="#4E0C08" stroke-width="3"/><rect x="132" y="46" width="12" height="24" rx="4" fill="#4E0C08"/>'
      + '<rect class="eh-fill" x="22" y="34" width="72" height="48" rx="8" fill="' + (body ? '#A5D88F' : '#F4C2F7') + '"/>'
      + (body ? '<path d="M58 72 C42 60 38 50 46 44 C52 40 57 44 58 48 C59 44 64 40 70 44 C78 50 74 60 58 72 Z" fill="#E5534B" stroke="#4E0C08" stroke-width="2.2" stroke-linejoin="round"/>'
              : '<path d="M44 66 C36 66 34 58 38 54 C34 48 40 42 46 44 C48 38 58 37 61 42 C66 37 76 40 76 47 C82 49 82 58 76 60 C77 66 70 70 64 67 C61 72 50 72 48 66 Z" fill="#FBE6FC" stroke="#4E0C08" stroke-width="2.2" stroke-linejoin="round"/><path d="M52 48 q4 4 0 10 M64 46 q-4 6 2 12" fill="none" stroke="#4E0C08" stroke-width="1.6" stroke-linecap="round"/>')
      + '<path d="M110 40 l-9 16 h10 l-8 16" fill="none" stroke="#3DAA4A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>'
      + '<text x="80" y="106" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="15" fill="#4E0C08">' + (body ? 'body battery' : 'mind battery') + '</text></svg>';
  }
  // the nervous system ladder from the resource: where you are decides which kind of recharge you need
  function eaLadderSvg() {
    var rows = [['Fight + flight', '#F6D3CF', '#C0392B'], ['Overstimulated', '#FBE3D2', '#E07A3B'], ['Excite + activate', '#FBEFC2', '#D9A400'], ['Regulated', '#DDF0D6', '#3DAA4A'], ['Rest + digest', '#E3F1E8', '#5FA052'], ['Understimulated', '#E6E6F6', '#7B7FC4'], ['Shutdown + freeze', '#E9E1EC', '#7A6A87']];
    var out = '<svg viewBox="0 0 360 300" role="img" aria-label="Nervous system load: from fight and flight at the top, through regulated in the middle, to shutdown and freeze at the bottom. Relaxing recharging brings you down to regulated, energising recharging lifts you up to it.">' + EA_SVG_F;
    rows.forEach(function (r, i) { var y = 12 + i * 40; out += '<g filter="url(#ehf)"><rect x="110" y="' + y + '" width="140" height="32" rx="10" fill="' + r[1] + '" stroke="' + r[2] + '" stroke-width="' + (i === 3 ? 3 : 2) + '"/></g><text x="180" y="' + (y + 21) + '" text-anchor="middle" font-family="Poppins, sans-serif" font-size="12.5" font-weight="' + (i === 3 ? 700 : 500) + '" fill="#1F1412">' + r[0] + '</text>'; });
    out += '<g filter="url(#ehf)"><path d="M100 26 C74 56 74 104 96 132" fill="none" stroke="#5FA052" stroke-width="3" stroke-linecap="round"/><path d="M88 128 l9 7 l2 -12" fill="none" stroke="#5FA052" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<path d="M262 276 C288 244 288 190 266 154" fill="none" stroke="#E8338A" stroke-width="3" stroke-linecap="round"/><path d="M259 164 l6 -11 l8 10" fill="none" stroke="#E8338A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>'
      + '<text font-family="\'Patrick Hand SC\', cursive" font-size="14" fill="#2F6B27" text-anchor="end"><tspan x="70" y="60">relaxing</tspan><tspan x="70" dy="16">recharge</tspan><tspan x="70" dy="16">brings you</tspan><tspan x="70" dy="16">down</tspan></text>'
      + '<text font-family="\'Patrick Hand SC\', cursive" font-size="14" fill="#B0236B"><tspan x="292" y="196">energising</tspan><tspan x="292" dy="16">recharge</tspan><tspan x="292" dy="16">lifts you</tspan><tspan x="292" dy="16">up</tspan></text>';
    return out + '</svg>';
  }
  var EA_BODY = { drain: ['Poor sleep', 'Poor nutrition', 'Dehydration', 'Lack of movement', 'Chronic stress', 'Inefficient breathing patterns'], fill: ['Drinking enough water', 'Eating nourishing food', 'Getting quality sleep', 'Sunlight and your daily dose of nature', 'Moving your body', 'Regulating your nervous system with breathing or somatics', 'Taking care of your physical health'] };
  var EA_MIND = { drain: ['Overthinking', 'Rumination', 'Deep focus for a long stretch', 'Lots of decisions', 'Overstimulation', 'Deep problem solving'], fill: ['Regulating your nervous system', 'Breathwork', 'Music', 'Movement', 'Social connection', 'Your DOSE'] };
  var EA_STIM = [['red', 'Highly stimulating', 'Depletes a lot of energy', ['Extended peopling time', 'High energy required', 'Intense focus', 'Fast pace']], ['yellow', 'Medium stimulating', 'Depletes medium energy', ['Medium pace', 'Focus', 'Deep thinking']], ['pink', 'Low stimulating', 'Depletes minimal energy', ['Repetitive tasks', 'Slow moving', 'Autopilot', 'Scrolling your phone']]];
  var EA_DOSE = [['D', 'Dopamine', 'the reward chemical', '#F1F9A6', ['Completing a task', 'Learning a new skill', 'Working toward a goal', 'Creative projects', 'Crossing things off your to-do list', 'Listening to music you love', 'Celebrating small wins']],
    ['O', 'Oxytocin', 'the love hormone', '#F4C2F7', ['Cuddling pets', 'Hugging someone you trust', 'Physical affection', 'Meaningful conversations', 'Laughing with friends', 'Feeling emotionally safe', 'Eye contact and connection', 'Helping people', 'Spending time with loved ones']],
    ['S', 'Serotonin', 'the mood stabiliser', '#BFE3D0', ['Sunlight exposure', 'Regular movement', 'Feeling a sense of purpose', 'Achieving meaningful goals', 'Gratitude practices', 'Consistent sleep routines', 'Time in nature', 'Feeling respected and valued', 'Looking after your physical health']],
    ['E', 'Endorphins', 'the pain killer', '#FBD9B8', ['Exercise', 'Laughing', 'Dancing', 'Singing', 'Accomplishing something', 'Spicy food', 'Massage', 'Intimacy', 'Creative flow states']]];
  var EA_TWO = [['Energising recharging', 'For when you’re flat, under-stimulated or shut down. Lift yourself up into excite and activate.', 'e', [['🎵', 'Music', 'High energy. Turn it up.'], ['💃', 'Movement', 'Bigger and more erratic. Shake it out.'], ['🎤', 'Singing', 'Louder. Belt out some Adele.'], ['🎉', 'Socialising', 'Fun and energetic: mini golf, a dance class, a games night.'], ['☀️', 'Sunlight', 'Get outside and let the light in.'], ['🌶️', 'Something new', 'A new place gives your brain new information.']]],
    ['Relaxing recharging', 'For when you’re frazzled, wired or overstimulated. Bring yourself back down to rest and digest.', 'r', [['🎶', 'Music', 'Soft and calming.'], ['🧘', 'Movement', 'Slow and gentle: stretching, yoga, a slow walk.'], ['🎵', 'Singing', 'Humming along to a slow song.'], ['☕', 'Socialising', 'A slow walk and a coffee in the park.'], ['🌬️', 'Breathwork', 'Long, slow exhales.'], ['🛁', 'Water', 'A warm shower or bath.']]]];
  // examples: [title, what's going on, points [rung (0 = fight + flight … 6 = shutdown), time, label], steps]
  var EA_RUNGS = ['Fight + flight', 'Overstimulated', 'Excite + activate', 'Regulated', 'Rest + digest', 'Understimulated', 'Shutdown + freeze'];
  var EA_RUNGC = ['#F6D3CF', '#FBE3D2', '#FBEFC2', '#DDF0D6', '#E3F1E8', '#E6E6F6', '#E9E1EC'];
  var EA_EXAMPLES = [
    ['A day of heavy thinking on boring tasks', 'Your brain has worked hard all day, but nothing lit you up, so now you feel flat and blah.', [[5, '5pm', 'flat'], [2, '5:30', 'dance'], [4, '9pm', 'calm']],
      [['Lift yourself up', 'Put on fun, upbeat music and dance it out, so you rise into excite and activate.', 'energising'], ['Then bring yourself down', 'Slower breathwork and a good book before bed, to quieten your mind for a restful sleep.', 'relaxing']]],
    ['A big, busy, overstimulating day', 'You’re wired and buzzing on the drive home, and you’re about to walk into a busy house.', [[1, '5pm', 'wired'], [1, '5:20', 'in the car'], [4, '5:30', 'walk in'], [4, '6pm', 'dinner']],
      [['Pause before you walk in', 'Still in the car or at the door: close your eyes, put on some soft music and take a few slow, deep breaths.', 'relaxing'], ['Walk in steady', 'Now you walk in regulated, in rest and digest, and meet your family with steady energy instead of your leftover stress.', 'relaxing']]]];
  var EA_PH = 222, EA_RY = function (i) { return 10 + i * 26; };
  // left: the ladder with the moves drawn on it
  function eaPathSvg(pts) {
    var out = '<svg viewBox="0 0 230 ' + EA_PH + '" role="img" aria-label="The nervous system ladder, with the path from ' + EA_RUNGS[pts[0][0]] + ' to ' + EA_RUNGS[pts[pts.length - 1][0]] + '">' + EA_SVG_F, hit = {};
    pts.forEach(function (p) { hit[p[0]] = 1; });
    EA_RUNGS.forEach(function (r, i) { out += '<rect x="4" y="' + EA_RY(i) + '" width="130" height="22" rx="7" fill="' + EA_RUNGC[i] + '" stroke="#4E0C08" stroke-opacity=".35" stroke-width="1.2"/><text x="69" y="' + (EA_RY(i) + 15) + '" text-anchor="middle" font-family="Poppins, sans-serif" font-size="10.5" font-weight="' + (hit[i] ? 700 : 400) + '" fill="#1F1412">' + r + '</text>'; });
    var n = 0, x0 = 142;
    out += '<circle cx="' + x0 + '" cy="' + (EA_RY(pts[0][0]) + 11) + '" r="5.5" fill="#4E0C08"/><text x="' + (x0 + 9) + '" y="' + (EA_RY(pts[0][0]) + 15) + '" font-family="\'Patrick Hand SC\', cursive" font-size="12" fill="#4E0C08">start</text>';
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1][0], b = pts[i][0]; if (a === b) continue; n++;
      var up = b < a, c = up ? '#E8338A' : '#5FA052', ya = EA_RY(a) + 11, yb = EA_RY(b) + 11, bend = 170 + n * 22;
      out += '<g filter="url(#ehf)"><path d="M' + (x0 + 2) + ' ' + ya + ' C' + bend + ' ' + ya + ' ' + bend + ' ' + yb + ' ' + (x0 + 4) + ' ' + yb + '" fill="none" stroke="' + c + '" stroke-width="3" stroke-linecap="round"/><path d="M' + (x0 + 10) + ' ' + (yb - 5) + ' l-7 5 l7 6" fill="none" stroke="' + c + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>'
        + '<circle cx="' + (bend - 6) + '" cy="' + ((ya + yb) / 2) + '" r="10" fill="' + c + '"/><text x="' + (bend - 6) + '" y="' + ((ya + yb) / 2 + 4) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" font-family="Poppins, sans-serif">' + n + '</text>';
    }
    return out + '</svg>';
  }
  // right: the same evening as a chart, like the day chart above, so they can see the rise and fall
  function eaPathChart(pts) {
    var W = 200, x0 = 22, x1 = W - 22, X = function (i) { return x0 + i * (x1 - x0) / Math.max(1, pts.length - 1); }, Y = function (r) { return EA_RY(r) + 11; };
    var out = '<svg viewBox="0 0 ' + W + ' ' + EA_PH + '" role="img" aria-label="How your state moves through the evening">';
    EA_RUNGS.forEach(function (r, i) { out += '<rect x="0" y="' + EA_RY(i) + '" width="' + W + '" height="22" rx="6" fill="' + EA_RUNGC[i] + '" opacity=".45"/>'; });
    var P = pts.map(function (p, i) { return [X(i), Y(p[0])]; }), cv = eaCurve(P);
    out += '<path d="' + cv + ' L' + P[P.length - 1][0].toFixed(1) + ' ' + (EA_RY(6) + 22) + ' L' + P[0][0].toFixed(1) + ' ' + (EA_RY(6) + 22) + ' Z" fill="#F4C2F7" fill-opacity=".25"/><path class="ea-line" d="' + cv + '" fill="none" stroke="#4E0C08" stroke-width="2.6" stroke-linecap="round"/>';
    pts.forEach(function (p, i) { var dc = p[0] <= 1 ? '#E5534B' : p[0] === 2 ? '#F2C94C' : p[0] <= 4 ? '#3DAA4A' : '#9B8FC9';
      out += '<circle cx="' + P[i][0].toFixed(1) + '" cy="' + P[i][1] + '" r="5" fill="' + dc + '" stroke="#4E0C08" stroke-width="1.6"/><text x="' + P[i][0].toFixed(1) + '" y="' + (EA_PH - 14) + '" text-anchor="middle" font-family="Poppins, sans-serif" font-size="12" font-weight="600" fill="#4A3A38">' + p[1] + '</text><text x="' + P[i][0].toFixed(1) + '" y="' + (EA_PH - 3) + '" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="13" fill="#7A6A67">' + p[2] + '</text>'; });
    return out + '</svg>';
  }
  function eaHow() {
    var card = h('section', { class: 'ea-card ea-how2' });
    card.appendChild(h('span', { class: 'bt-wins-k', text: 'How to recharge' }));
    card.appendChild(h('h2', { text: 'You have two batteries' }));
    card.appendChild(h('p', { class: 'bt-sub', text: 'Your body battery and your mind battery drain and recharge in different ways. Here’s everything that fills them back up, so you can pick what you need.' }));
    var bb = h('div', { class: 'eh-batts' });
    [['body', EA_BODY], ['mind', EA_MIND]].forEach(function (x) {
      var f = h('div', { class: 'eh-batt ' + x[0] }); var art = h('div', { class: 'eh-art' }); art.innerHTML = eaBattSvg(x[0]); f.appendChild(art);
      f.appendChild(h('div', { class: 'eh-cols' }, [h('div', { class: 'eh-col dr' }, [h('b', { text: '🪫 Drained by' }), h('ul', null, x[1].drain.map(function (t) { return h('li', { text: t }); }))]),
        h('div', { class: 'eh-col fl' }, [h('b', { text: '🔋 Recharged by' }), h('ul', null, x[1].fill.map(function (t) { return h('li', { text: t }); }))])]));
      bb.appendChild(f);
    });
    card.appendChild(bb);
    var sec = function (title, sub, kids, open) { var d = h('details', { class: 'eh-sec' }, [h('summary', null, [h('span', null, [h('b', { text: title }), sub ? h('span', { text: sub }) : null]), h('i', { 'aria-hidden': 'true', text: '▾' })])].concat(kids)); if (open) d.open = true; return d; };
    // how stimulating things are = which colour they are
    card.appendChild(sec('How draining is it?', 'The three levels of stimulation, and the colour each one is in your log', [h('div', { class: 'eh-stim' }, EA_STIM.map(function (x) { var k = eaKind(x[0]); return h('div', { class: 'eh-st', style: '--c:' + k.c + ';--l:' + k.light }, [h('b', { text: x[1] }), h('span', { class: 'eh-st-s', text: x[2] }), h('ul', null, x[3].map(function (t) { return h('li', { text: t }); }))]); }))]));
    // DOSE
    card.appendChild(sec('Battery recharge: your DOSE', 'Your four happy chemicals, and heaps of ways to get each one', [
      h('div', { class: 'eh-dose' }, EA_DOSE.map(function (x) { return h('div', { class: 'eh-d', style: '--dc:' + x[3] }, [h('div', { class: 'eh-dh' }, [h('span', { class: 'eh-dl', text: x[0] }), h('span', null, [h('b', { text: x[1] }), h('span', { text: '“' + x[2] + '”' })])]), h('ul', null, x[4].map(function (t) { return h('li', { text: t }); }))]); })),
      h('div', { class: 'eh-doubt' }, [h('b', { text: '✨ When in doubt: ' }), 'music, movement, singing, breathing and socialising. They hit more than one chemical at once.']),
      h('a', { class: 'bt-btn ghost sm', href: '#Dose', text: 'Open my DOSE menu →' })]));
    // two types
    var ladder = h('div', { class: 'eh-ladder' }); ladder.innerHTML = eaLadderSvg();
    card.appendChild(sec('Two ways to recharge', 'Energising or relaxing: it depends where your nervous system is', [ladder,
      h('div', { class: 'eh-two' }, EA_TWO.map(function (x) { return h('div', { class: 'eh-t ' + x[2] }, [h('b', { class: 'eh-tt', text: x[0] }), h('p', { text: x[1] }), h('ul', null, x[3].map(function (it) { return h('li', null, [h('span', { class: 'eh-ti', 'aria-hidden': 'true', text: it[0] }), h('span', null, [h('b', { text: it[1] + ' ' }), it[2]])]); }))]); })),
      h('p', { class: 'bt-sub eh-note', text: 'Lots of pink and a flat battery? Go energising. Lots of red and yellow and you’re frazzled? Go relaxing. Often it’s both, in that order.' })], true));
    // examples
    card.appendChild(sec('Two real-life examples', 'Where you start decides which recharge you need', [h('p', { class: 'bt-sub', text: 'Flat? Lift yourself up first, then bring yourself down. Wired? Bring yourself down before you walk into the next thing. On the left is where you move on the ladder, on the right is how it looks across the evening.' }),
      h('div', { class: 'eh-ex' }, EA_EXAMPLES.map(function (x) { var art = h('div', { class: 'eh-path' }); art.innerHTML = eaPathSvg(x[2]); var chart = h('div', { class: 'eh-pchart' }); chart.innerHTML = eaPathChart(x[2]);
        return h('div', { class: 'eh-e' }, [h('div', { class: 'eh-e-t' }, [h('b', { text: x[0] }), h('p', { text: x[1] })]), h('div', { class: 'eh-e-art' }, [art, chart]),
          h('ol', { class: 'eh-e-steps' }, x[3].map(function (st, i) { return h('li', { class: st[2] === 'energising' ? 'e' : 'r' }, [h('span', { class: 'eh-sn', text: String(i + 1) }), h('span', null, [h('b', { text: st[0] + ' ' }), h('em', { text: '(' + st[2] + ')' }), h('br'), st[1]])]); }))]); }))], true));
    card.appendChild(h('p', { class: 'bt-sub eh-note', text: 'Everyone’s calendar looks different, everyone’s life is different, and everyone’s capacity is different. Take what works for you.' }));
    return card;
  }
  // the Energy Audit guide (Sav's PDF) as a swipeable slide deck, plus a download
  var EA_SLIDES = 31, EA_PDF = 'files/the-energy-audit.pdf';
  function eaSlides() {
    var n = 0, card = h('section', { class: 'ea-card ea-deck' });
    card.appendChild(h('div', { class: 'ea-deck-h' }, [h('div', null, [h('span', { class: 'bt-wins-k', text: 'The Energy Audit guide' }), h('h2', { text: 'Flick through the slides' })]),
      h('a', { class: 'bt-btn ghost sm', href: EA_PDF, download: 'The Energy Audit.pdf', text: '⬇ PDF' })]));
    var track = h('div', { class: 'ea-deck-track', tabindex: '0', 'aria-label': 'The Energy Audit slides. Swipe or use the arrows.' });
    for (var i = 1; i <= EA_SLIDES; i++) track.appendChild(h('figure', { class: 'ea-slide' }, [h('img', { src: 'img/energy-audit/s-' + String(i).padStart(2, '0') + '.jpg', alt: 'Energy Audit slide ' + i + ' of ' + EA_SLIDES, loading: i <= 2 ? 'eager' : 'lazy' })]));
    var count = h('span', { class: 'ea-deck-n', 'aria-live': 'polite', text: '1 / ' + EA_SLIDES });
    var go = function (d) { n = Math.max(0, Math.min(EA_SLIDES - 1, n + d)); track.scrollTo({ left: n * track.clientWidth, behavior: 'smooth' }); };
    track.addEventListener('scroll', function () { var k = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); if (k !== n) { n = k; count.textContent = (n + 1) + ' / ' + EA_SLIDES; } });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
    card.appendChild(h('div', { class: 'ea-deck-v' }, [track, h('button', { class: 'ea-deck-b prev', type: 'button', 'aria-label': 'Previous slide', text: '‹', onclick: function () { go(-1); } }), h('button', { class: 'ea-deck-b next', type: 'button', 'aria-label': 'Next slide', text: '›', onclick: function () { go(1); } })]));
    card.appendChild(h('div', { class: 'ea-deck-f' }, [count]));
    // just the two pages they'd print, as JPEGs
    var PR = [['files/energy-audit-weekly-calendar.jpg', 'Energy Audit - weekly calendar.jpg', 'Weekly calendar'], ['files/energy-audit-nervous-system-load.jpg', 'Energy Audit - nervous system load.jpg', 'Nervous system load']];
    var dlOne = function (x) { var a = document.createElement('a'); a.href = x[0]; a.download = x[1]; document.body.appendChild(a); a.click(); a.remove(); };
    card.appendChild(h('div', { class: 'ea-print' }, [h('span', { class: 'ea-print-ic', 'aria-hidden': 'true', text: '🖨️' }), h('div', { class: 'ea-print-t' }, [h('b', { text: 'Prefer paper?' }), h('span', { text: 'Download just the two pages to print: the weekly calendar and the nervous system load.' }),
      h('div', { class: 'ea-print-r' }, [h('button', { class: 'bt-btn lime sm', type: 'button', text: '⬇ Download the printables', onclick: function () { dlOne(PR[0]); setTimeout(function () { dlOne(PR[1]); }, 700); } })].concat(PR.map(function (x) { return h('a', { class: 'ea-print-one', href: x[0], download: x[1], text: x[2] }); })))])]));
    return card;
  }
  // ---- nervous system state per block (0 = fight + flight … 6 = shutdown + freeze; 2–4 is the regulated zone) ----
  var EA_NSC = ['#E5534B', '#F2994A', '#F2C94C', '#3DAA4A', '#7CC46A', '#8F9BD6', '#9B8AAE'];
  var EA_NSG = [['over', 'Overstimulated', [0, 1], '#F6D3CF'], ['reg', 'Regulated', [2, 3, 4], '#DDF0D6'], ['under', 'Understimulated', [5, 6], '#E6E6F6']];
  function eaNsShare(blocks) {
    var t = [0, 0, 0, 0, 0, 0, 0], all = 0; blocks.forEach(function (b) { if (b.ns == null) return; var m = Math.max(15, eaMins(b.end) - eaMins(b.start)); t[b.ns] += m; all += m; });
    var rung = t.map(function (m) { return all ? Math.round(m / all * 100) : 0; });
    var grp = EA_NSG.map(function (g) { var m = g[2].reduce(function (a, i) { return a + t[i]; }, 0); return { k: g[0], name: g[1], c: g[3], pc: all ? Math.round(m / all * 100) : 0 }; });
    return { all: all, rung: rung, grp: grp };
  }
  // the day as nervous system states: the ladder as bands, the regulated zone marked, a soft line through the day
  function eaNsChart(blocks) {
    var W = 360, H = 214, x0 = 92, x1 = W - 14, T0 = 5 * 60, T1 = 23 * 60, RY = function (i) { return 8 + i * 24; };
    var bl = blocks.filter(function (b) { return b.ns != null; });
    if (blocks.length) { T0 = Math.min(T0, Math.floor(eaMins(blocks[0].start) / 60) * 60); T1 = Math.max(T1, Math.ceil(eaMins(blocks[blocks.length - 1].end) / 60) * 60); }
    var X = function (m) { return x0 + (m - T0) / (T1 - T0) * (x1 - x0); };
    var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Your nervous system state across the day">';
    out += '<rect x="' + (x0 - 4) + '" y="' + (RY(2) - 2) + '" width="' + (x1 - x0 + 8) + '" height="' + (RY(5) - RY(2) + 2) + '" rx="8" fill="none" stroke="#3DAA4A" stroke-width="1.6" stroke-dasharray="4 4"/>';
    EA_RUNGS.forEach(function (r, i) { out += '<rect x="' + x0 + '" y="' + RY(i) + '" width="' + (x1 - x0) + '" height="20" rx="5" fill="' + EA_RUNGC[i] + '" opacity=".55"/><text x="' + (x0 - 8) + '" y="' + (RY(i) + 14) + '" text-anchor="end" font-size="9" fill="#4A3A38" font-family="Poppins, sans-serif">' + r + '</text>'; });
    out += '<text x="' + (x1 - 4) + '" y="' + (RY(3) + 14) + '" text-anchor="end" font-size="10" font-family="\'Patrick Hand SC\', cursive" fill="#2F6B27">regulated zone</text>';
    for (var hr = Math.ceil(T0 / 60); hr * 60 <= T1; hr += 3) out += '<text x="' + X(hr * 60) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="9" fill="#7A6A67">' + eaTime(hr * 60) + '</text>';
    // each block is a coloured bar in its state's row, across its time; dotted lines join one block to the next
    var pts = bl.map(function (b) { return b; }), prev = null;
    bl.forEach(function (b) {
      var xa = X(eaMins(b.start)), xb = Math.max(xa + 3, X(eaMins(b.end)) - 1), y = RY(b.ns) + 3;
      if (prev) { var px = X(eaMins(prev.end)), py = RY(prev.ns) + 10, ny = RY(b.ns) + 10; out += '<path d="M' + px.toFixed(1) + ' ' + py + ' L' + px.toFixed(1) + ' ' + ny + (xa - px > 1 ? ' L' + xa.toFixed(1) + ' ' + ny : '') + '" fill="none" stroke="#4E0C08" stroke-width="1.4" stroke-dasharray="2 3" opacity=".65"/>'; }
      out += '<rect x="' + xa.toFixed(1) + '" y="' + y + '" width="' + (xb - xa).toFixed(1) + '" height="14" rx="4" fill="' + EA_NSC[b.ns] + '" stroke="#4E0C08" stroke-width="1.2"><title>' + eaTime(eaMins(b.start)) + ' ' + String(b.what).replace(/</g, '') + ' · ' + EA_RUNGS[b.ns] + '</title></rect>';
      prev = b;
    });
    if (!pts.length) out += '<text x="' + ((x0 + x1) / 2) + '" y="' + (RY(3) + 14) + '" text-anchor="middle" font-size="11.5" fill="#4A3A38">Pick a nervous system state when you log, and your day draws here</text>';
    return out + '</svg>';
  }
  // what the last 7 days say about their nervous system, their weekdays, and what to ask themselves
  function eaWeekInsights(d) {
    var days = eaLoggedDays(d).slice(-14), out = { ns: null, tips: [], wd: [], qs: [] };
    var recent = []; for (var i = 6; i >= 0; i--) { var t = new Date(); t.setDate(t.getDate() - i); recent = recent.concat(eaBlocks(d.days[eaKey(t)])); }
    var sh = eaNsShare(recent); out.ns = sh;
    var g = {}; sh.grp.forEach(function (x) { g[x.k] = x.pc; });
    if (sh.all) {
      if (g.over >= 30) { out.tips.push({ ic: '🔥', t: g.over + '% of your logged time you were overstimulated', s: 'That’s a lot of time in fight or flight. Your body needs more relaxing recharging: slow exhales, soft music, a gentle walk, and a pause before you walk into the next thing.' }); out.qs.push('What’s happening right before you tip into overstimulated? Could you put a 5-minute buffer there?'); }
      if (g.under >= 30) { out.tips.push({ ic: '🫠', t: g.under + '% of your logged time you were understimulated', s: 'You’re spending a lot of time flat or shut down. Try energising recharging first: upbeat music, a dance, a brisk walk, something fun with people. Then calm.' }); out.qs.push('What used to light you up that you haven’t done in a while?'); }
      if (g.reg >= 50) out.tips.push({ ic: '🌿', t: g.reg + '% of your logged time you were regulated', s: 'More than half your week in your window of tolerance. That’s your vagus nerve work paying off. Notice what those times had in common.' });
      else out.qs.push('When did you feel most regulated this week? What was different about that time?');
    }
    // weekdays: which ones were heaviest
    var wd = {}; days.forEach(function (k) { var bl = eaBlocks(d.days[k]), w = eaWd(new Date(k + 'T12:00:00')), x = wd[w] = wd[w] || { n: 0, r: [], drain: 0, all: 0, over: 0, nsAll: 0 };
      x.n++; bl.forEach(function (b) { var m = Math.max(15, eaMins(b.end) - eaMins(b.start)); x.all += m; if (b.kind === 'red' || b.kind === 'yellow') x.drain += m; if (b.rate) x.r.push(b.rate); if (b.ns != null) { x.nsAll += m; if (b.ns <= 1) x.over += m; } }); });
    var keys = Object.keys(wd); if (keys.length >= 3) {
      var score = function (x) { var r = x.r.length ? x.r.reduce(function (a, v) { return a + v; }, 0) / x.r.length : 3; return (x.all ? x.drain / x.all : 0) * 2 + (x.nsAll ? x.over / x.nsAll : 0) * 2 + (3 - r) * .6; };
      var sc = keys.map(function (k) { return { w: +k, s: score(wd[k]), n: wd[k].n }; }).sort(function (a, b) { return b.s - a.s; });
      var avg = sc.reduce(function (a, x) { return a + x.s; }, 0) / sc.length, worst = sc[0], best = sc[sc.length - 1];
      var NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      if (worst.s - avg >= .35) { out.wd.push({ ic: '📅', t: NAMES[worst.w] + (worst.n > 1 ? 's seem' : ' seemed') + ' to be your most stressful day' + (worst.n > 1 ? 's' : ''), s: 'More drain, more time overstimulated and a lower battery than your other days. Why do you think that is?' }); out.qs.unshift('What is it about ' + NAMES[worst.w] + 's that wears you down? Is it a person, a task, the lead-up to the week, or not enough rest the day before?', 'What’s one thing you could move, drop or add to make next ' + NAMES[worst.w] + ' lighter?'); out.worst = worst.w; }
      if (avg - best.s >= .35) { out.wd.push({ ic: '☀️', t: NAMES[best.w] + (best.n > 1 ? 's are' : ' was') + ' your best day', s: 'Less drain and a fuller battery. What did you do differently? That’s a clue for the rest of your week.' }); out.qs.push('What made ' + NAMES[best.w] + ' feel good, and how could you sprinkle a bit of that into your other days?'); }
    }
    if (!out.qs.length) out.qs.push('What surprised you most about your week?', 'Which one small change would make the biggest difference next week?');
    return out;
  }
  // build them an ideal week from what they logged: their usual days, a recharge after every big drain,
  // relaxing or energising depending on where they tend to sit, a calm wind-down, and extra buffer on their hardest day
  function eaBuildPlan(d) {
    var lists = eaLists(d), ins = eaWeekInsights(d), g = {}; (ins.ns ? ins.ns.grp : []).forEach(function (x) { g[x.k] = x.pc; });
    var flat = (g.under || 0) > (g.over || 0), fills = lists.fills.map(function (x) { return x.t; });
    var pick = function (type, n) { var c = fills.filter(function (t) { return eaFillType(t) === type; }); if (!c.length) c = EA_FILL_OPTS.filter(function (x) { return x[1] === type; }).map(function (x) { return x[0]; }); return c[n % c.length]; };
    var byWd = {}; eaLoggedDays(d).forEach(function (k) { byWd[eaWd(new Date(k + 'T12:00:00'))] = k; });
    var anyWeekday = [0, 1, 2, 3, 4].map(function (i) { return byWd[i]; }).filter(Boolean).pop(), anyWeekend = [5, 6].map(function (i) { return byWd[i]; }).filter(Boolean).pop();
    var plan = { days: {} }, P = function (s0, e0, w, k) { return { id: s0 + w + Math.random().toString(36).slice(2, 6), start: s0, end: e0, what: w, kind: k }; }, t24 = function (m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
    for (var i = 0; i < 7; i++) {
      var locked = ((d.plan && d.plan.days && d.plan.days[i]) || []).filter(function (b) { return b.lock; });
      var src = byWd[i] || (i < 5 ? anyWeekday : anyWeekend), base = locked.length ? locked : src ? eaBlocks(d.days[src]) : [], out = [], n = 0;
      base.forEach(function (b) { if (b.kind === 'pink' && eaMins(b.end) - eaMins(b.start) >= 90) return; if (!b.lock && /rumina|overthink|scroll|worry/i.test(b.what)) return; /* you don't plan these in */ var q = P(b.start, b.end, b.what, b.kind); if (b.lock) q.lock = true; out.push(q); });
      out.sort(function (a, b) { return eaMins(a.start) - eaMins(b.start); });
      var add = [], all2 = function () { return out.concat(add); };
      var free = function (a, e) { return !all2().some(function (b) { return eaMins(b.start) < e && eaMins(b.end) > a; }); };
      // a recharge where it fits: straight after, or squeezed by trimming the next block's start
      var place = function (a, len, w) { for (var t = a; t <= a + 60; t += 10) { if (free(t, t + len)) { add.push(P(t24(t), t24(t + len), w, 'green')); return true; } } return false; };
      out.slice().forEach(function (b, j) { var big = b.kind === 'red' || (b.kind === 'yellow' && eaMins(b.end) - eaMins(b.start) >= 120); if (!big) return; var e = eaMins(b.end), nx = out[j + 1]; if (nx && nx.kind === 'green' && eaMins(nx.start) - e <= 30) return;
        var len = i === ins.worst ? 30 : 20, w = pick(flat && n % 2 === 0 ? 'e' : 'r', n++);
        if (!place(e, len, w) && nx && !nx.lock && eaMins(nx.end) - eaMins(nx.start) > len + 30) { nx.start = t24(eaMins(nx.start) + len); place(e, len, w); } });
      if (!all2().some(function (b) { return eaMins(b.start) < 9 * 60 && b.kind === 'green'; })) { for (var m0 = 6 * 60; m0 <= 8 * 60 + 30; m0 += 10) if (free(m0, m0 + 20)) { add.push(P(t24(m0), t24(m0 + 20), pick('r', i), 'green')); break; } }
      for (var m1 = 20 * 60 + 30; m1 <= 21 * 60 + 30; m1 += 15) if (free(m1, m1 + 30)) { add.push(P(t24(m1), t24(m1 + 30), 'Wind down: ' + (pick('r', i + 2) || 'Breathwork').replace(/^A /, 'a '), 'green')); break; }
      plan.days[i] = out.concat(add).sort(function (a, b) { return eaMins(a.start) - eaMins(b.start); });
    }
    return plan;
  }
  // followed the plan? = at least half the planned recharges happened (a green block within 45 min of the planned time)
  function eaFollow(d) {
    var out = [];
    eaLoggedDays(d).forEach(function (k) {
      var pl = eaPlanBlocks(d, eaWd(new Date(k + 'T12:00:00'))).filter(function (b) { return b.kind === 'green'; }); if (!pl.length) return;
      var bl = eaBlocks(d.days[k]), hit = pl.filter(function (p) { return bl.some(function (b) { return b.kind === 'green' && Math.abs(eaMins(b.start) - eaMins(p.start)) <= 45; }); }).length;
      var r = bl.filter(function (b) { return b.rate; }).map(function (b) { return b.rate; }), avg = r.length ? r.reduce(function (a, v) { return a + v; }, 0) / r.length : null;
      out.push({ k: k, pc: hit / pl.length, ok: hit / pl.length >= .5, avg: avg });
    });
    var f = out.filter(function (x) { return x.ok && x.avg; }), n = out.filter(function (x) { return !x.ok && x.avg; });
    var av = function (a) { return a.length ? a.reduce(function (s0, x) { return s0 + x.avg; }, 0) / a.length : null; };
    return { days: out, fAvg: av(f), nAvg: av(n), fN: f.length, nN: n.length };
  }
  // the gaps: back-to-back drains with no room to breathe, so they can create a small gap
  function eaGapTips(d) {
    var tips = {};
    for (var i = 0; i < 7; i++) { var bl = eaPlanBlocks(d, i);
      bl.forEach(function (b, j) { var nx = bl[j + 1]; if (!nx) return; var drain = function (x) { return x.kind === 'red' || x.kind === 'yellow'; };
        if (drain(b) && drain(nx) && eaMins(nx.start) - eaMins(b.end) < 10) { var key = '“' + b.what + '” at ' + eaTime(eaMins(b.start)) + ' runs straight into “' + nx.what + '”. Could you finish 10 minutes early' + (b.lock ? '' : ' or move it') + ', and use that gap for a few slow breaths or a glass of water?'; (tips[key] = tips[key] || []).push(i); } });
    }
    // the same squeeze on several days says it once: "Mon–Fri: …"
    var days = function (a) { var nm = a.map(function (i) { return EA_WD[i]; }); return a.length >= 3 && a[a.length - 1] - a[0] === a.length - 1 ? nm[0] + '–' + nm[nm.length - 1] : nm.join(', '); };
    return Object.keys(tips).slice(0, 5).map(function (k) { return days(tips[k]) + ': ' + k; });
  }
  // the home screen: today's plan, lightly, with what to do next
  function eaHomePlan() {
    var d = eaDemoOn() ? (function () { try { return JSON.parse(localStorage.getItem(EA_KD) || 'null') || { days: {} }; } catch (e) { return { days: {} }; } })() : eaData();
    d.days = d.days || {}; var pl = eaPlanBlocks(d, eaWd()); if (!pl.length) return null;
    var now = new Date(), nm = now.getHours() * 60 + now.getMinutes(), bl = eaBlocks(d.days[eaKey()]), T0 = 6 * 60, T1 = 22 * 60;
    var pos = function (m) { return Math.max(0, Math.min(100, (m - T0) / (T1 - T0) * 100)); };
    var bar = h('div', { class: 'ea-hp-bar', role: 'img', 'aria-label': 'Today’s plan, with what you’ve logged on top' });
    pl.forEach(function (b) { var k = eaKind(b.kind); bar.appendChild(h('i', { class: 'pl', style: 'left:' + pos(eaMins(b.start)) + '%;width:' + Math.max(.8, pos(eaMins(b.end)) - pos(eaMins(b.start))) + '%;--c:' + k.c + ';--l:' + k.light, title: 'Planned: ' + b.what })); });
    bl.forEach(function (b) { var k = eaKind(b.kind); bar.appendChild(h('i', { class: 'lg', style: 'left:' + pos(eaMins(b.start)) + '%;width:' + Math.max(.8, pos(eaMins(b.end)) - pos(eaMins(b.start))) + '%;--c:' + k.c + ';--l:' + k.light, title: b.what })); });
    if (nm >= T0 && nm <= T1) bar.appendChild(h('b', { class: 'now', style: 'left:' + pos(nm) + '%' }));
    var nx = pl.filter(function (b) { return eaMins(b.end) > nm; })[0], tip;
    if (!nx) tip = 'That’s your plan done for today. Log how it went, and notice how you feel.';
    else if (nx.kind === 'green') tip = (eaMins(nx.start) <= nm ? 'Now: ' : eaTime(eaMins(nx.start)) + ': ') + nx.what + '. This is your recharge. Protect it like a meeting.';
    else { var after = pl.filter(function (b) { return eaMins(b.start) >= eaMins(nx.end) - 5 && b.kind === 'green'; })[0]; tip = (eaMins(nx.start) <= nm ? 'Now: ' : eaTime(eaMins(nx.start)) + ': ') + nx.what + '. ' + (after ? 'Your recharge after it: ' + after.what.toLowerCase() + ' at ' + eaTime(eaMins(after.start)) + '.' : 'Plan a small recharge straight after it.'); }
    var fo = eaFollow(d);
    return h('a', { class: 'ea-hp', href: '#Energy', onclick: function () { try { sessionStorage.setItem('bt-ea-tab', 'plan'); } catch (x) {} } }, [
      h('span', { class: 'ea-hp-k' }, [emblem('energy') || h('span', { text: '🔋' }), h('span', null, [h('b', { text: 'Your plan for today' }), h('span', { text: tip })])]), bar,
      h('span', { class: 'ea-hp-f', text: fo.fAvg && fo.nAvg && fo.fAvg - fo.nAvg >= .5 ? '✨ On days you follow your plan, your battery is fuller. Keep going.' : 'Dotted is your plan, solid is what you’ve logged. Tap to see your week →' })]);
  }
  function EnergyView(root) {
    eaSeedPlayground(false);
    root.classList.add('bt-light');
    var wrap = h('div', { class: 'bt-wrap ea' }); root.appendChild(wrap);
    var ic = emblem('energy'); if (ic) ic.classList.add('bt-rh-ic');
    wrap.appendChild(h('header', { class: 'bt-rh' }, [h('div', { class: 'bt-rh-k' }, [ic, h('span', { text: 'Breakthrough Program · embodiment' })]), h('h1', { text: 'The Energy Audit' }), h('p', { class: 'bt-rh-tag', text: 'Balancing your batteries.' }),
      h('p', { class: 'bt-rh-lead', text: 'First, make your lists: what drains you and what fills you back up. Then log your day in blocks. I’ll help you keep it balanced as you go, and after 3 days I’ll start showing you your patterns.' })]));
    // locked until Week 3 Lesson 6 is done (resources.json "after"), even if someone lands here from a link
    var eaR = resource('energy');
    if (eaR && !resOpen(eaR)) { var fL = findLesson(eaR.after); wrap.appendChild(h('section', { class: 'bt-card2 ea-locked' }, [h('h2', { text: '🔒 ' + resWhy(eaR) }), h('p', { class: 'bt-sub', text: 'The Energy Audit is the embodiment for the end of this week. It’ll make so much more sense once you’ve finished the lessons before it.' }), fL ? h('a', { class: 'bt-btn lime', href: lessonHref(fL.l), text: 'Go to ' + fL.l.title.replace(/:.*/, '') + ' →' }) : null])); return; }
    // three tabs: Home (how it works, the video, the guide, your lists, how to recharge), Tracker (log your day), Audit (your patterns + your ideal week)
    var tabsEl = h('div', { class: 'ea-tabs', role: 'tablist', 'aria-label': 'Energy Audit' }); wrap.appendChild(tabsEl);
    var homePane = h('div', { class: 'ea-pane' }), homeDyn = h('div', { class: 'ea-body' });
    homePane.appendChild(eaArt());
    // the Energy Audit video and the guide live right here at the top (the lesson opens straight onto this page)
    var fL = lessonForRes('energy'), top = h('section', { class: 'ea-card ea-top' });
    if (fL && (tx(fL.l.video) || tx(fL.l.vimeo))) top.appendChild(videoBlock(fL.l, fL.l.id));
    else top.appendChild(h('video', { src: EA_VIDEO, controls: '', playsinline: '', preload: 'metadata', class: 'ea-vid-el' }));
    var doneBar = h('div', { class: 'ea-donebar' });
    var drawDone = function () {
      doneBar.innerHTML = ''; if (!fL) return;
      var dn = !!prog().done[fL.l.id], nx = nextAfter(fL.l.id);
      doneBar.appendChild(dn ? h('span', { class: 'ea-done-ok', text: '✓ Video done' }) : h('button', { class: 'bt-btn lime', type: 'button', text: 'Watched it? Mark as done', onclick: function () { markDone(fL.l.id, true); setTimeout(celebrate, 300); setTimeout(drawDone, 50); } }));
      if (nx && dn) doneBar.appendChild(h('a', { class: 'ea-done-next', href: lessonHref(nx), text: 'Next: ' + nx.title + ' →' }));
    };
    drawDone(); top.appendChild(doneBar);
    homePane.appendChild(top);
    homePane.appendChild(eaSlides());
    homePane.appendChild(homeDyn);
    var demoBar = h('div');
    var trackPane = h('div', { class: 'ea-pane ea-body' }), auditPane = h('div', { class: 'ea-pane ea-body' }), planPane = h('div', { class: 'ea-pane ea-body' });
    var freshBox = h('div', { class: 'ea-fresh-wrap' });
    wrap.appendChild(demoBar); wrap.appendChild(homePane); wrap.appendChild(trackPane); wrap.appendChild(auditPane); wrap.appendChild(planPane); wrap.appendChild(freshBox);
    // start the audit again: the old log is kept as a past audit, the tracker starts empty, lists + plan stay
    function drawFresh(d) {
      freshBox.innerHTML = ''; var n = Object.keys(d.days || {}).filter(function (k) { return eaBlocks(d.days[k]).length; }).length;
      freshBox.hidden = eaTab !== 'tracker' || eaDemoOn() || !n;
      if (freshBox.hidden) return;
      var sure = h('div', { class: 'ea-fresh-sure', hidden: true }, [h('p', { text: 'Your ' + n + (n === 1 ? ' logged day goes' : ' logged days go') + ' into your past audits (nothing is deleted), and the tracker starts empty from today. Your lists and your plan stay as they are.' }),
        h('div', { class: 'bt-row' }, [h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Yes, start fresh', onclick: function () { var d2 = data(); d2.past = (d2.past || []).concat([{ at: Date.now(), days: d2.days }]); d2.days = {}; d2.patSeen = 0; d2.restartAt = Date.now(); save(d2); day = eaKey(); APP.toast('Fresh start. Day 1 of your new audit begins today.'); draw(); } }),
          h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Not now', onclick: function () { sure.hidden = true; } })])]);
      freshBox.appendChild(h('section', { class: 'ea-card ea-fresh' }, [h('h2', { text: 'Want to run your audit again?' }), h('p', { class: 'bt-sub', text: 'Things change. Start a fresh audit any time to see where your energy is now.' + ((d.past || []).length ? ' You’ve done ' + (d.past.length + 1) + ' rounds so far.' : '') }),
        h('button', { class: 'bt-btn ghost', type: 'button', text: '↺ Start a fresh audit', onclick: function () { sure.hidden = false; } }), sure]));
    }
    var day = eaKey(), weekOff = 0, editLists = false, chartView = 'batt', body = trackPane, editId = null;
    // which tab it opens on: a pattern notification → Audit; from the course → Home; from Resources or Home → Tracker
    var eaTab = null;
    try { if (/[?&]go=ea-audit/.test(location.search)) { eaTab = 'audit'; history.replaceState(null, '', location.pathname + location.hash); } var one = sessionStorage.getItem('bt-ea-tab'); if (one) { eaTab = eaTab || one; sessionStorage.removeItem('bt-ea-tab'); } } catch (e) {}
    if (!eaTab) { var d0 = eaDemoOn() ? {} : eaData(); eaTab = /^(Lesson|Course)/.test(curRoute || '') || (!d0.setup && !Object.keys(d0.days || {}).length && !eaDemoOn()) ? 'home' : 'tracker'; }
    var setTab = function (t) { eaTab = t; draw(); var go = function () { try { var pn = { home: homePane, tracker: trackPane, audit: auditPane, plan: planPane }[t] || tabsEl; window.scrollTo({ top: Math.max(0, pn.getBoundingClientRect().top + window.pageYOffset - 90 - tabsEl.offsetHeight - 12), behavior: 'auto' }); } catch (e) {} }; go(); setTimeout(go, 60); setTimeout(go, 300); };
    function data() { if (eaDemoOn()) { var x = null; try { x = JSON.parse(localStorage.getItem(EA_KD) || 'null'); } catch (e) {} x = x || {}; x.days = x.days || {}; return x; } return eaData(); }
    function save(d) { if (eaDemoOn()) { try { localStorage.setItem(EA_KD, JSON.stringify(d)); } catch (e) {} } else eaSave(d); }
    function drawDemo() {
      demoBar.innerHTML = '';
      if (eaDemoOn()) demoBar.appendChild(h('div', { class: 'ea-demo' }, [h('span', null, [h('b', { text: 'You’re looking at an example. ' }), 'A made-up week of logging and a planned week, so you can see how your lists, the balance game, your week and your patterns work. Your own log is safe.']), h('button', { class: 'bt-btn ghost', type: 'button', text: 'Back to my own log', onclick: function () { eaDemoSet(false); day = eaKey(); drawDemo(); draw(); } })]));
      else if (playground()) demoBar.appendChild(h('div', { class: 'ea-demo' }, [h('span', null, [h('b', { text: 'Playground: ' }), 'an example week is loaded as if it were your own log, so Home, your reps, the audit and the plan all act on it. Add, edit and plan away.']), h('button', { class: 'bt-btn ghost', type: 'button', text: '↺ Reset the example week', onclick: function () { if (!confirm('Reload the example week? Anything you changed here goes.')) return; eaSeedPlayground(true); day = eaKey(); draw(); APP.toast('Example week reloaded.'); } })]));
      else demoBar.appendChild(h('button', { class: 'ea-demo-go', type: 'button', onclick: function () { eaDemoSet(true); day = eaKey(); drawDemo(); draw(); } }, [h('span', { 'aria-hidden': 'true', text: '👀' }), h('span', null, [h('b', { text: 'See an example first' }), h('span', { text: 'A filled-in week, with the audit, patterns and an ideal week' })])]));
    }
    function chip(label, on, onclick, extra) { return h('button', { class: 'ea-chip' + (on ? ' on' : '') + (extra || ''), type: 'button', 'aria-pressed': on ? 'true' : 'false', onclick: onclick, text: label }); }
    // step 1: make the lists
    function listsCard(d, first) {
      var L = d.lists = d.lists || { drains: [], fills: [], hide: [] }, lists = eaLists(d);
      var card = h('section', { class: 'ea-card ea-lists' + (first ? ' first' : '') });
      card.appendChild(h('span', { class: 'bt-wins-k', text: first ? 'Step 1 · before you start' : 'My energy lists' }));
      card.appendChild(h('h2', { text: first ? 'What drains you, and what fills you back up?' : 'What drains me + what energises me' }));
      card.appendChild(h('p', { class: 'bt-sub', text: first ? 'Tap the ones that are true for you, then add your own. You can change these any time, and they’ll keep updating from what you log.' : 'These update from your calendar. Anything you log as green lands in your energisers, and red or yellow lands in your drains.' }));
      var col = function (key, title, opts, cls, own) {
        var box = h('div', { class: 'ea-lcol ' + cls }, [h('h3', { text: title })]);
        if (first || editLists) {
          var arr = L[key];
          box.appendChild(h('div', { class: 'ea-chips' }, opts.map(function (o) { var t = typeof o === 'string' ? o : o[0], on = arr.some(function (x) { return eaNorm(x) === eaNorm(t); }); return chip(t, on, function () { if (on) L[key] = arr.filter(function (x) { return eaNorm(x) !== eaNorm(t); }); else arr.push(t); save(d); draw(); }); }).concat(arr.filter(function (x) { return !opts.some(function (o) { return eaNorm(typeof o === 'string' ? o : o[0]) === eaNorm(x); }); }).map(function (x) { return chip(x, true, function () { L[key] = arr.filter(function (y) { return y !== x; }); save(d); draw(); }); }))));
          var inp = h('input', { class: 'bt-in', placeholder: own, 'aria-label': own });
          var addOwn = function () { var v = tx(inp.value); if (!v) return; if (!arr.some(function (x) { return eaNorm(x) === eaNorm(v); })) arr.push(v); L.hide = (L.hide || []).filter(function (x) { return eaNorm(x) !== eaNorm(v); }); save(d); draw(); };
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addOwn(); } });
          box.appendChild(h('div', { class: 'ea-own' }, [inp, h('button', { class: 'bt-btn ghost', type: 'button', text: '+ Add', onclick: addOwn })]));
        } else {
          var items = lists[key];
          if (!items.length) box.appendChild(h('p', { class: 'bt-sub', text: 'Nothing yet.' }));
          box.appendChild(h('ul', { class: 'ea-litems' }, items.map(function (it) {
            return h('li', null, [h('span', { text: it.t }), it.cal ? h('em', { text: (it.picked ? 'logged ' : 'from your calendar · ') + it.cal + '×' }) : null,
              h('button', { class: 'ea-x', type: 'button', 'aria-label': 'Remove ' + it.t, text: '✕', onclick: function () { L[key] = (L[key] || []).filter(function (x) { return eaNorm(x) !== eaNorm(it.t); }); (L.hide = L.hide || []).push(it.t); save(d); draw(); } })]);
          })));
        }
        return box;
      };
      card.appendChild(h('div', { class: 'ea-lcols' }, [col('drains', '🪫 Drains me', EA_DRAIN_OPTS, 'dr', 'Add your own drain'), col('fills', '🔋 Energises me', EA_FILL_OPTS, 'fl', 'Add your own energiser')]));
      if (first) {
        var ready = L.drains.length && L.fills.length;
        card.appendChild(h('div', { class: 'bt-row' }, [h('button', { class: 'bt-btn lime', type: 'button', text: 'Start my energy calendar →', disabled: ready ? null : 'disabled', onclick: function () { d.setup = true; save(d); setTab('tracker'); } }), h('span', { class: 'bt-sub', text: ready ? 'Nice. You can add more as you notice them.' : 'Pick at least one of each to start.' })]));
      } else card.appendChild(h('button', { class: 'bt-btn ghost', type: 'button', text: editLists ? 'Done editing' : 'Edit my lists', onclick: function () { editLists = !editLists; draw(); } }));
      return card;
    }
    // the balancing game + suggestions
    function gameCard(d, bl) {
      var g = eaBalanceGame(bl), lists = eaLists(d), by = {}; eaBalance(bl).forEach(function (x) { by[x.k.k] = x.pc; });
      var flat = (by.pink || 0) > (by.red || 0) + (by.yellow || 0), want = flat ? 'e' : 'r';
      var done = {}; bl.forEach(function (b) { done[eaNorm(b.what)] = 1; });
      var pool = lists.fills.map(function (x) { return x.t; }).concat(EA_FILL_OPTS.map(function (x) { return x[0]; }));
      var seen = {}, pick = pool.filter(function (t) { var n = eaNorm(t); if (seen[n]) return false; seen[n] = 1; return true; });
      pick.sort(function (a, b) { var sa = (done[eaNorm(a)] ? 2 : 0) + (eaFillType(a) === want ? 0 : 1) + (lists.fills.some(function (x) { return eaNorm(x.t) === eaNorm(a); }) ? 0 : 1.5); var sb = (done[eaNorm(b)] ? 2 : 0) + (eaFillType(b) === want ? 0 : 1) + (lists.fills.some(function (x) { return eaNorm(x.t) === eaNorm(b); }) ? 0 : 1.5); return sa - sb; });
      pick = pick.slice(0, 3);
      var card = h('section', { class: 'ea-card ea-game' + (g.ok ? ' ok' : '') });
      card.appendChild(h('span', { class: 'bt-wins-k', text: 'Can you balance your day?' }));
      var sw = h('div', { class: 'ea-saw' }); sw.innerHTML = eaSeesaw(g); card.appendChild(sw); if (bl.length) card.appendChild(eaSawNote(g));
      if (!bl.length) { card.appendChild(h('h2', { text: 'Start logging and I’ll keep score' })); card.appendChild(h('p', { class: 'bt-sub', text: 'For every hour that drains you slowly, aim for about 20 minutes of recharge. Every hour that drains you fast needs about 30.' })); return card; }
      if (g.ok) {
        card.appendChild(h('h2', { text: g.green ? 'Balanced! Look at you 🎉' : 'Nothing draining yet' }));
        card.appendChild(h('p', { class: 'bt-sub', text: g.green ? 'You’ve matched your drain with ' + g.green + ' minutes of green today. Your battery thanks you.' : 'Keep going. I’ll tell you when it’s time for some green.' }));
      } else {
        card.appendChild(h('h2', { text: 'Add some green soon so you don’t run out of steam' }));
        card.appendChild(h('p', { class: 'bt-sub', text: 'You’re about ' + g.short + ' minutes of green away from balanced. ' + (flat ? 'You’re more flat than frazzled, so go for something energising.' : 'You’re more frazzled than flat, so go for something calming.') + ' Here are 20-minute ideas to balance you out:' }));
      }
      if (!g.ok || !g.green) {
        var lastEnd = bl.length ? eaMins(bl[bl.length - 1].end) : 9 * 60;
        card.appendChild(h('div', { class: 'ea-sugs' }, pick.map(function (t) {
          var tags = eaTags(t);
          return h('div', { class: 'ea-sug' }, [h('div', { class: 'ea-sug-t' }, [h('b', { text: t }), h('span', { text: '20 min · ' + (eaFillType(t) === 'e' ? 'energising' : 'calming') })]),
            tags.length ? h('div', { class: 'ea-tags' }, [h('span', { text: 'Also ticks off:' })].concat(tags.map(function (x) { return h('a', { href: EA_TAGHREF[x] || '#Dose', text: x }); }))) : null,
            h('button', { class: 'bt-btn lime sm', type: 'button', text: '+ Add 20 min of this', onclick: function () {
              var d2 = data(), x = d2.days[day] = d2.days[day] || { blocks: [] }, s = Math.min(lastEnd, 23 * 60);
              x.blocks.push({ id: String(Date.now()), start: eaTime24(s), end: eaTime24(Math.min(s + 20, 23 * 60 + 59)), what: t, kind: 'green', rate: null }); save(d2); draw();
              var g2 = eaBalanceGame(eaBlocks(x)); if (g2.ok) { try { sparkleBurst(body); } catch (e) {} APP.toast('Balanced! That’s a win for your battery.'); } else APP.toast('Added. ' + g2.short + ' more minutes of green to balance.');
            } })]);
        })));
        card.appendChild(h('p', { class: 'ea-stack', text: '💡 Stack it: walk outside while doing your breathwork, or dance to a song you love. One block can tick off Move, your DOSE and a Pause all at once.' }));
      }
      var bal = Object.keys(d.days).filter(function (k) { var b2 = eaBlocks(d.days[k]); return b2.length >= 3 && eaBalanceGame(b2).ok; }).length;
      if (bal) card.appendChild(h('p', { class: 'ea-score', text: '⚖️ Balanced days so far: ' + bal }));
      return card;
    }
    function draw() {
      trackPane.innerHTML = ''; auditPane.innerHTML = ''; planPane.innerHTML = ''; homeDyn.innerHTML = ''; body = trackPane;
      var d = data(), logged = eaLoggedDays(d), streak = eaStreak(d), dd = d.days[day] || { blocks: [] }, bl = eaBlocks(dd), fresh = !d.setup && !Object.keys(d.days).length;
      var unseen = logged.length >= 3 && (d.patSeen || 0) < logged.length;
      if (eaTab === 'audit' && logged.length >= 3 && unseen) { d.patSeen = logged.length; save(d); unseen = false; }
      tabsEl.innerHTML = '';
      [['home', 'Home', '🏠'], ['tracker', 'Tracker', '✏️'], ['audit', 'Audit', '📊'], ['plan', 'Plan', '🗓️']].forEach(function (t) { var on = eaTab === t[0]; tabsEl.appendChild(h('button', { class: 'ea-tab' + (on ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': on ? 'true' : 'false', onclick: function () { setTab(t[0]); } }, [h('span', { 'aria-hidden': 'true', text: t[2] }), t[1], t[0] === 'audit' && unseen ? h('i', { class: 'ea-tab-new', text: 'new' }) : null])); });
      homePane.hidden = eaTab !== 'home'; trackPane.hidden = eaTab !== 'tracker'; auditPane.hidden = eaTab !== 'audit'; planPane.hidden = eaTab !== 'plan'; try { drawFresh(d); } catch (e) {}
      // HOME: lists, change your state, how to recharge
      homeDyn.appendChild(listsCard(d, fresh)); homeDyn.appendChild(stateCard()); homeDyn.appendChild(eaHow());
      if (fresh) { trackPane.appendChild(h('section', { class: 'ea-card ea-gofirst' }, [h('h2', { text: 'First, make your lists' }), h('p', { class: 'bt-sub', text: 'Before you start logging, pick what drains you and what fills you back up. It takes two minutes, and it’s what powers your suggestions.' }), h('button', { class: 'bt-btn lime', type: 'button', text: 'Make my lists →', onclick: function () { setTab('home'); } })]));
        auditPane.appendChild(h('section', { class: 'ea-card ea-gofirst' }, [h('h2', { text: '🔒 Your audit unlocks after 3 days of logging' }), h('button', { class: 'bt-btn lime', type: 'button', text: 'Start on the tracker →', onclick: function () { setTab('tracker'); } })]));
        planPane.appendChild(h('section', { class: 'ea-card ea-gofirst' }, [h('h2', { text: '🔒 Your plan unlocks after 3 days of logging' }), h('p', { class: 'bt-sub', text: 'Once I can see your patterns, I’ll help you build a week that works with your energy.' }), h('button', { class: 'bt-btn lime', type: 'button', text: 'Start on the tracker →', onclick: function () { setTab('tracker'); } })])); return; }
      // progress to patterns
      var need = Math.max(0, 3 - logged.length);
      body.appendChild(h('div', { class: 'ea-prog' }, [h('div', { class: 'ea-dots' }, [0, 1, 2].map(function (i) { return h('span', { class: i < logged.length ? 'on' : '' }); })),
        h('span', { text: need ? (logged.length ? logged.length + (logged.length === 1 ? ' day logged. ' : ' days logged. ') : '') + need + (need === 1 ? ' more day' : ' more days') + ' to unlock your patterns.' + (streak >= 1 ? ' Streak: ' + streak + (streak === 1 ? ' day' : ' days') + ' in a row.' : '') : 'Patterns unlocked. Keep logging and they get sharper.' + (streak > 1 ? ' ' + streak + ' days in a row!' : '') })]));
      // which day
      var days = []; for (var i = 6; i >= 0; i--) { var t = new Date(); t.setDate(t.getDate() - i); days.push(t); }
      body.appendChild(h('div', { class: 'ea-days', role: 'tablist', 'aria-label': 'Which day' }, days.map(function (t) {
        var k = eaKey(t), n = eaBlocks(d.days[k]).length, on = k === day;
        return h('button', { class: 'ea-day' + (on ? ' on' : '') + (n >= 3 ? ' done' : n ? ' some' : ''), type: 'button', role: 'tab', 'aria-selected': on ? 'true' : 'false', onclick: function () { day = k; draw(); } },
          [h('b', { text: k === eaKey() ? 'Today' : t.toLocaleDateString('en-AU', { weekday: 'short' }) }), h('span', { text: t.getDate() + '' }), h('i', { text: n ? n + '' : '' })]);
      })));
      // the chart
      var card = h('section', { class: 'ea-card' });
      var dl = new Date(day + 'T12:00:00');
      card.appendChild(h('h2', { text: day === eaKey() ? 'Your day so far' : dl.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'short' }) }));
      card.appendChild(h('div', { class: 'ea-view', role: 'tablist', 'aria-label': 'Chart view' }, [['batt', '🔋 Battery level'], ['ns', '🌡️ Nervous system load']].map(function (v) { var on = chartView === v[0]; return h('button', { class: 'ea-viewb' + (on ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': on ? 'true' : 'false', onclick: function () { chartView = v[0]; draw(); } }, [v[1]]); })));
      var ch = h('div', { class: 'ea-chart' + (chartView === 'ns' ? ' ns' : '') }); ch.innerHTML = chartView === 'ns' ? eaNsChart(bl) : eaChart(bl, eaPlanBlocks(d, eaWd(new Date(day + 'T12:00:00')))); card.appendChild(ch);
      if (bl.length) {
        var bal = eaBalance(bl);
        card.appendChild(h('div', { class: 'ea-bal', role: 'img', 'aria-label': bal.map(function (x) { return x.k.name + ' ' + x.pc + '%'; }).join(', ') }, bal.filter(function (x) { return x.pc; }).map(function (x) { return h('i', { style: 'flex:' + x.pc + ' 1 0;background:' + x.k.light + ';border-color:' + x.k.c, title: x.k.name + ' ' + x.pc + '%' }); })));
        card.appendChild(h('div', { class: 'ea-key' }, bal.map(function (x) { return h('span', null, [h('i', { style: 'background:' + x.k.light + ';border-color:' + x.k.c }), x.k.name + ' ' + x.pc + '%']); })));
      }
      var list = h('div', { class: 'ea-list' });
      bl.forEach(function (b) {
        var k = eaKind(b.kind);
        list.appendChild(h('div', { class: 'ea-blk ed' + (editId === b.id ? ' editing' : ''), style: '--c:' + k.c + ';--l:' + k.light, role: 'button', tabindex: '0', title: 'Tap to edit', onclick: function (e) { if (e.target.closest('.ea-x')) return; editId = b.id; var f = card.querySelector('.ea-form'); if (f && f.edit) f.edit(b.id); }, onkeydown: function (e) { if (e.key === 'Enter') { editId = b.id; var f = card.querySelector('.ea-form'); if (f && f.edit) f.edit(b.id); } } }, [
          h('span', { class: 'ea-bt', text: eaTime(eaMins(b.start)) + '–' + eaTime(eaMins(b.end)) }),
          h('span', { class: 'ea-bw' }, [h('b', { text: b.what }), h('span', { text: k.name + (b.rate ? ' · battery: ' + EA_BATT[b.rate - 1].toLowerCase() : '') + (b.ns != null ? ' · ' + EA_RUNGS[b.ns].toLowerCase() : '') })]),
          h('button', { class: 'ea-x', type: 'button', 'aria-label': 'Remove ' + b.what, text: '✕', onclick: function () { var d2 = data(), x = d2.days[day]; if (x) { x.blocks = (x.blocks || []).filter(function (y) { return y.id !== b.id; }); save(d2); draw(); } } })]));
      });
      card.appendChild(list);
      var fm0 = eaForm(bl, d), pt = planToday(d, fm0); if (pt) card.appendChild(pt); card.appendChild(fm0);
      body.appendChild(card);
      body.appendChild(gameCard(d, bl));
      if (logged.length >= 3) body.appendChild(h('button', { class: 'ea-to-audit', type: 'button', onclick: function () { setTab('audit'); } }, [h('span', { 'aria-hidden': 'true', text: '📊' }), h('span', null, [h('b', { text: unseen ? 'I’ve found new patterns in your energy' : 'See your patterns' }), h('span', { text: 'Your week, your nervous system and your ideal week →' })])]));
      body = auditPane;
      // the week
      var wk = eaWeek(d, weekOff, function (k, id) { day = k; editId = id; eaTab = 'tracker'; draw(); setTimeout(function () { var f = trackPane.querySelector('.ea-form'); if (f && f.edit) f.edit(id); }, 30); }), wc = h('section', { class: 'ea-card ea-week' });
      wc.appendChild(h('div', { class: 'ea-week-h' }, [h('div', null, [h('span', { class: 'bt-wins-k', text: 'Your week' }), h('h2', { text: wk.label.replace(/^ · /, '') })]),
        h('div', { class: 'ea-week-nav' }, [h('button', { class: 'bt-btn ghost sm', type: 'button', 'aria-label': 'Previous week', text: '←', onclick: function () { weekOff--; draw(); } }), h('button', { class: 'bt-btn ghost sm', type: 'button', 'aria-label': 'Next week', text: '→', disabled: weekOff >= 0 ? 'disabled' : null, onclick: function () { if (weekOff < 0) { weekOff++; draw(); } } })])]));
      wc.appendChild(h('p', { class: 'bt-sub', text: 'Look down each day and across the week. Where do the reds bunch up? When do you get your green? Tap a block to change it.' }));
      var wks = h('div', { class: 'ea-wk-scroll', tabindex: '0', 'aria-label': 'Your week as a calendar, scroll sideways' }, [wk.el]); wc.appendChild(wks); setTimeout(function () { wks.scrollLeft = wks.scrollWidth; }, 0);
      if (wk.n) {
        var wg = {}; wk.bal.forEach(function (x) { wg[x.k.k] = x.pc; });
        var wsaw = h('div', { class: 'ea-saw' }); wsaw.innerHTML = eaSeesaw(wk.g); wsaw.appendChild(eaSawNote(wk.g));
        wc.appendChild(h('div', { class: 'ea-wkbal' }, [h('div', { class: 'ea-wkbal-h' }, [h('b', { text: 'Your week’s balance' }), h('span', { text: (wg.green || 0) + '% recharge · ' + ((wg.red || 0) + (wg.yellow || 0)) + '% drain' })]), wsaw,
          h('p', { class: 'ea-wk-verdict', text: wk.g.ok ? '⚖️ Balanced week. Your green is keeping up with your drain.' : 'Tipping towards drain: about ' + (wk.g.short >= 120 ? Math.round(wk.g.short / 60) + ' hours' : wk.g.short + ' minutes') + ' more green across the week would balance it.' }),
          h('div', { class: 'ea-bal big', role: 'img', 'aria-label': wk.bal.map(function (x) { return x.k.name + ' ' + x.pc + '%'; }).join(', ') }, wk.bal.filter(function (x) { return x.pc; }).map(function (x) { return h('i', { style: 'flex:' + x.pc + ' 1 0;background:' + x.k.light + ';border-color:' + x.k.c, title: x.k.name + ' ' + x.pc + '%' }, [x.pc >= 9 ? h('span', { text: x.pc + '%' }) : null]); })),
          h('div', { class: 'ea-key' }, wk.bal.map(function (x) { return h('span', null, [h('i', { style: 'background:' + x.k.light + ';border-color:' + x.k.c }), x.k.name + ' ' + x.pc + '%']); })),
          h('p', { class: 'bt-sub', text: (wg.green || 0) >= 25 ? 'Nice balance. About a quarter or more of your week is recharging you.' : 'Less than a quarter of your week is green. Which day could you add one or two recharges to?' })]));
      } else wc.appendChild(h('div', { class: 'ea-key' }, EA_KINDS.map(function (k) { return h('span', null, [h('i', { style: 'background:' + k.light + ';border-color:' + k.c }), k.name]); })));
      body.appendChild(wc);
      // patterns
      var pc = h('section', { class: 'ea-card ea-pat' });
      pc.appendChild(h('span', { class: 'bt-wins-k', text: 'Your patterns' }));
      if (logged.length < 3) {
        pc.appendChild(h('h2', { text: 'Unlocks after 3 days' }));
        pc.appendChild(h('p', { class: 'bt-sub', text: 'Log at least 3 blocks a day for 3 days (in a row is best) and I’ll start noticing what drains you, what fills you back up, and when you dip.' }));
      } else {
        var pats = eaPatterns(d);
        pc.appendChild(h('h2', { text: 'Here’s what I’m noticing' }));
        if (!pats.length) pc.appendChild(h('p', { class: 'bt-sub', text: 'Nothing jumps out yet. Keep logging, and rate your battery after each block so I can see what moves it.' }));
        pats.forEach(function (x) { pc.appendChild(h('div', { class: 'ea-p' }, [h('span', { class: 'ea-pi', 'aria-hidden': 'true', text: x.ic }), h('div', null, [h('b', { text: x.t }), h('span', { text: x.s })])])); });
        pc.appendChild(h('p', { class: 'ea-note', text: 'There’s no perfect percentage. It’s about awareness and balance: noticing the heavy red days so you can add more green.' }));
      }
      body.appendChild(pc);
      body.appendChild(nsCard(d, logged.length >= 3));
      if (logged.length >= 3) body.appendChild(h('button', { class: 'ea-to-audit', type: 'button', onclick: function () { setTab('plan'); } }, [h('span', { 'aria-hidden': 'true', text: '🗓️' }), h('span', null, [h('b', { text: 'Turn this into a plan' }), h('span', { text: 'Lock in what can’t move, and I’ll fill the gaps →' })])]));
      planPane.appendChild(planCard(d, logged.length >= 3));
      if (logged.length >= 3) planPane.appendChild(followCard(d));
    }
    // PLAN: did following it help?
    function followCard(d) {
      var fo = eaFollow(d), card = h('section', { class: 'ea-card ea-follow' });
      card.appendChild(h('span', { class: 'bt-wins-k', text: 'Did following it help?' }));
      if (!fo.days.length) { card.appendChild(h('h2', { text: 'Follow it, then see' })); card.appendChild(h('p', { class: 'bt-sub', text: 'Keep logging while you follow your plan. I’ll compare the days you stuck to it with the days you didn’t, so you can see the difference for yourself.' })); return card; }
      card.appendChild(h('div', { class: 'ea-fo-days' }, fo.days.slice(-7).map(function (x) { var t = new Date(x.k + 'T12:00:00'); return h('div', { class: 'ea-fo-d' + (x.ok ? ' ok' : '') }, [h('b', { text: t.toLocaleDateString('en-AU', { weekday: 'short' }) }), h('span', { class: 'ea-fo-i', text: x.ok ? '✓' : '–' }), h('span', { text: x.avg ? EA_BATT[Math.round(x.avg) - 1] : '' })]); })));
      if (fo.fAvg && fo.nAvg) { var diff = fo.fAvg - fo.nAvg;
        card.appendChild(h('div', { class: 'ea-p' }, [h('span', { class: 'ea-pi', 'aria-hidden': 'true', text: diff >= .3 ? '✨' : '🤔' }), h('div', null, [h('b', { text: diff >= .3 ? 'On days you followed your plan, your battery was fuller' : 'Not much difference yet' }), h('span', { text: 'Following it: battery about ' + EA_BATT[Math.round(fo.fAvg) - 1].toLowerCase() + '. Not following it: about ' + EA_BATT[Math.round(fo.nAvg) - 1].toLowerCase() + '. ' + (diff >= .3 ? 'That’s your proof that the recharges work. Notice how you feel on the days you skip them.' : 'Keep experimenting. Swap in different recharges and see what moves the needle.') })])])); }
      else card.appendChild(h('p', { class: 'bt-sub', text: fo.fN ? 'So far you’ve followed it every day you logged. Notice how that feels.' : 'You haven’t followed it yet on the days you logged. Pick one recharge tomorrow and protect it like a meeting.' }));
      return card;
    }
    // AUDIT: your nervous system this week, your weekdays, and questions to sit with
    function nsCard(d, open) {
      var ins = eaWeekInsights(d), card = h('section', { class: 'ea-card ea-nscard' });
      card.appendChild(h('span', { class: 'bt-wins-k', text: 'Your nervous system this week' }));
      if (!ins.ns.all) { card.appendChild(h('h2', { text: 'Where did you spend your week?' })); card.appendChild(h('p', { class: 'bt-sub', text: 'When you log a block, tap the nervous system state you felt you were in. After a few days I’ll show you how much of your week you spent overstimulated, regulated and understimulated.' })); return card; }
      card.appendChild(h('h2', { text: 'Where you spent your week' }));
      // the wheel (same as the belief wheel): one slice per state, the bigger the slice, the more of your week you spent there
      var mxp = Math.max.apply(null, ins.ns.rung.concat([1]));
      var wsc = EA_RUNGS.map(function (r, i) { return { a: { id: i === 2 ? 'good' : 'ns' + i, c: EA_NSC[i], name: r, full: r }, pct: ins.ns.rung[i], fill: ins.ns.rung[i] / mxp }; });
      var wh = svgEl(boxWheel(wsc, true, { vb: '-80 -10 560 400', label: 'Where you spent your week.' })); wh.classList.add('bx-wheel', 'ea-nswheel');
      var topR = wsc.slice().sort(function (a, b) { return b.pct - a.pct; })[0];
      card.appendChild(h('div', { class: 'bx-wheelwrap ea-nswrap' }, [wh, topR && topR.pct ? h('p', { class: 'bx-big bx-wtop' }, ['You spent the most time in ', h('b', { style: 'color:' + (topR.a.id === 'good' ? '#B07D00' : topR.a.c), text: topR.a.name.toLowerCase() }), ' (' + topR.pct + '%).']) : null]));
      ins.tips.concat(ins.wd).forEach(function (x) { card.appendChild(h('div', { class: 'ea-p' }, [h('span', { class: 'ea-pi', 'aria-hidden': 'true', text: x.ic }), h('div', null, [h('b', { text: x.t }), h('span', { text: x.s })])])); });
      if (open && ins.qs.length) card.appendChild(eaSitNotes(ins.qs.slice(0, 4)));
      return card;
    }
    // Sit with these: each question is a sticky note. Write on it, post it, and it goes in their Becoming Book.
    function eaSitNotes(qs) {
      var fL2 = lessonForRes('energy'), lid = fL2 ? fL2.l.id : 'energy', wrapS = h('div', { class: 'ea-qs ea-sit' });
      var drawS = function () {
        wrapS.innerHTML = '';
        wrapS.appendChild(h('b', { text: '✍️ Sit with these' }));
        wrapS.appendChild(h('p', { class: 'bt-sub', text: 'Pick one and write on the note. Post it and it goes straight into your Becoming Book.' }));
        var wall = h('div', { class: 'bt-sticky-wall' });
        qs.forEach(function (q, qi) {
          var have = notesAll().filter(function (n) { return n.lesson === lid && n.title === q; }).sort(function (a, b) { return b.at - a.at; })[0];
          if (have) { wall.appendChild(stickyNote(have, drawS, false)); return; }
          var ta = h('textarea', { class: 'bt-in bt-note-ta', rows: '3', placeholder: 'Write whatever comes up…', 'aria-label': q });
          wall.appendChild(h('article', { class: 'bt-sticky ea-sit-n', style: '--nc:' + NOTE_COLS[qi % NOTE_COLS.length] + ';--rot:' + ((qi % 3) - 1) + 'deg' }, [h('span', { class: 'bt-sticky-pin', 'aria-hidden': 'true' }), h('b', { class: 'bt-sticky-t', text: q }), ta,
            h('div', { class: 'bt-sticky-acts' }, [h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Post to my book', onclick: function (e) { var v = tx(ta.value); if (!v) { ta.focus(); APP.toast('Write on it first ✎'); return; } noteUpsert({ id: String(Date.now()), at: Date.now(), lesson: lid, title: q, text: v }); try { sparkleBurst(e.currentTarget); } catch (x) {} APP.toast('Posted! It’s in your Becoming Book.'); drawS(); } })])]));
        });
        wrapS.appendChild(wall);
      };
      drawS(); return wrapS;
    }
    function planCard(d, open) {
      var card = h('section', { class: 'ea-card ea-plan' + (open ? '' : ' locked') });
      card.appendChild(h('span', { class: 'bt-wins-k', text: 'Design your ideal week' }));
      if (!open) { card.appendChild(h('h2', { text: '🔒 Unlocks with your patterns' })); card.appendChild(h('p', { class: 'bt-sub', text: 'Once you’ve logged 3 days, you can plan a week that works with your energy instead of against it.' })); return card; }
      card.appendChild(h('h2', { text: 'Plan a week that works with your energy' }));
      card.appendChild(h('div', { class: 'ea-exp' }, [h('b', { text: '🧪 Life is an experiment' }), h('p', { text: 'So fuck around and find out. Build a week that works with your energy in 5 steps, follow it as closely as you can for one week, keep logging, and see what changes. Worst case, you learn something.' }),
        h('div', { class: 'bt-row' }, [h('button', { class: 'bt-btn lime', type: 'button', text: Object.keys(eaPlan(d).days).some(function (k) { return (eaPlan(d).days[k] || []).length; }) ? '✨ Fill the gaps for me' : '✨ Build my ideal week', onclick: function () { var d2 = data(), locked = 0; Object.keys(eaPlan(d2).days).forEach(function (k) { locked += (d2.plan.days[k] || []).filter(function (b) { return b.lock; }).length; }); var has = Object.keys(eaPlan(d2).days).some(function (k) { return (d2.plan.days[k] || []).length; }); if (has && !locked && !confirm('Nothing’s locked in yet, so I’ll rebuild the whole week from your log. Go ahead?')) return; d2.plan = eaBuildPlan(d2); save(d2); draw(); APP.toast(locked ? 'Done. Your locked-in blocks stayed put, and I filled the gaps around them.' : 'Your ideal week is ready. Lock in what can’t move, then tap Fill the gaps again.'); } })])]));
      card.appendChild(h('div', { class: 'ea-lockhow' }, [h('b', { text: '🔒 Lock in what can’t move. ' }), 'Work hours, school runs, appointments. Tap the lock on a block below, or tick “Lock it in” when you add one. When you tap Fill the gaps, locked blocks stay exactly where they are, and I plan your recharges around them.']));
      var gt = eaGapTips(d); if (gt.length) card.appendChild(h('div', { class: 'ea-gaps' }, [h('b', { text: '🫧 Make some small gaps' }), h('ul', null, gt.map(function (t) { return h('li', { text: t }); }))]));
      card.appendChild(h('p', { class: 'bt-sub', text: 'Use what your patterns showed you. Put your drains where you have the most in the tank, and plan a recharge straight after the big ones. Planned blocks are dotted: they’re a placeholder, not a promise.' }));
      card.appendChild(h('div', { class: 'ea-grow' }, [h('span', { class: 'ea-grow-ic', 'aria-hidden': 'true', text: '🌱' }), h('div', null, [h('b', { text: 'Your energy can grow' }),
        h('p', { text: 'When you’re recharging regularly, with rests, breaks, your DOSE, breathwork and all the vagus nerve work you’re doing, your capacity grows. So the things that used to flatten you might not anymore.' }),
        h('p', { text: 'When a planned drain comes round, notice how you actually feel. Did that meeting take as much out of you as it used to? Rate your battery honestly. If it’s lighter now, that’s your nervous system getting stronger, and your plan can grow with you.' })])]));
      var plan = eaPlan(d), all = []; for (var i = 0; i < 7; i++) all = all.concat(eaPlanBlocks(d, i));
      var pg = eaBalanceGame(all);
      if (all.length) {
        var sw = h('div', { class: 'ea-saw' }); sw.innerHTML = eaSeesaw(pg); card.appendChild(sw); card.appendChild(eaSawNote(pg));
        card.appendChild(h('p', { class: 'ea-wk-verdict', text: pg.ok ? '⚖️ Your planned week is balanced.' : 'Your plan is tipping towards drain: add about ' + (pg.short >= 120 ? Math.round(pg.short / 60) + ' hours' : pg.short + ' minutes') + ' of recharge across the week.' }));
      }
      var remove = function (wd, id) { var d2 = data(), p2 = eaPlan(d2); p2.days[wd] = (p2.days[wd] || []).filter(function (x) { return x.id !== id; }); if (EA_PE && EA_PE.id === id) EA_PE = null; save(d2); draw(); };
      var lockT = function (wd, id) { var d2 = data(), p2 = eaPlan(d2); (p2.days[wd] || []).forEach(function (x) { if (x.id === id) x.lock = !x.lock; }); save(d2); draw(); };
      var formEl = null, focusForm = function () { setTimeout(function () { var f = document.querySelector('.ea-plan .ea-form'); if (f) { try { f.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) {} var w = f.querySelector('.ea-what'); if (w && !w.value) w.focus({ preventScroll: true }); } }, 60); };
      var io = {
        pending: EA_PE && EA_PE.id === '__new' ? EA_PE : null, editId: EA_PE ? EA_PE.id : null, editWd: EA_PE ? EA_PE.wd : null,
        onMove: function (wd, id, toWd, sMin, eMin) {
          if (id === '__new') { EA_PE = Object.assign({}, EA_PE, { wd: toWd, start: eaTime24(sMin), end: eaTime24(eMin) }); draw(); return; }
          var d2 = data(), p2 = eaPlan(d2), blk = null;
          p2.days[wd] = (p2.days[wd] || []).filter(function (x) { if (x.id === id) { blk = x; return false; } return true; });
          if (!blk) return; blk.start = eaTime24(sMin); blk.end = eaTime24(eMin); (p2.days[toWd] = p2.days[toWd] || []).push(blk);
          if (EA_PE && EA_PE.id === id) EA_PE = Object.assign({}, blk, { wd: toWd });
          save(d2); draw(); APP.toast('Moved to ' + EA_WD[toWd] + ' ' + eaTime(sMin) + '–' + eaTime(eMin) + '.');
        },
        onTap: function (wd, b) { EA_PE = b.pend ? EA_PE : Object.assign({}, b, { wd: wd }); draw(); focusForm(); },
        onEmpty: function (wd, m) { EA_PE = { id: '__new', wd: wd, start: eaTime24(m), end: eaTime24(m + 60), what: '', kind: '' }; draw(); focusForm(); }
      };
      var gs = h('div', { class: 'ea-wk-scroll', tabindex: '0', 'aria-label': 'Your planned week, scroll sideways' }, [eaPlanGrid(d, remove, lockT, io)]); card.appendChild(gs);
      gs.addEventListener('scroll', function () { EA_PSX = gs.scrollLeft; });
      setTimeout(function () { gs.scrollLeft = EA_PSX; }, 0);
      card.appendChild(h('p', { class: 'ea-cal-tip', text: 'Tap an empty spot to add something there. Tap a block to change it. Drag a block to move it (on your phone, press and hold it first), and drag its bottom edge to make it longer.' }));
      card.appendChild(h('div', { class: 'ea-key' }, EA_KINDS.map(function (k) { return h('span', null, [h('i', { class: 'dot', style: 'background:' + k.light + ';border-color:' + k.c }), k.name]); })));
      // add to the plan (or change the block they tapped)
      var pe = EA_PE, editing = pe && pe.id !== '__new' ? pe : null;
      var picked = {}, kind = pe ? pe.kind || '' : '', dayRow = h('div', { class: 'ea-chips' }), kindRow = h('div', { class: 'ea-kinds' });
      if (pe) picked[pe.wd] = true;
      var drawDays = function () { dayRow.innerHTML = ''; EA_WD.forEach(function (n, i) { dayRow.appendChild(chip(n, !!picked[i], function () { picked[i] = !picked[i]; drawDays(); })); }); dayRow.appendChild(chip('Weekdays', [0, 1, 2, 3, 4].every(function (i) { return picked[i]; }), function () { var on = [0, 1, 2, 3, 4].every(function (i) { return picked[i]; }); [0, 1, 2, 3, 4].forEach(function (i) { picked[i] = !on; }); drawDays(); }, ' wide')); };
      var drawK = function () { kindRow.innerHTML = ''; EA_KINDS.forEach(function (k) { kindRow.appendChild(h('button', { class: 'ea-kind' + (kind === k.k ? ' on' : ''), type: 'button', style: '--c:' + k.c + ';--l:' + k.light, 'aria-pressed': kind === k.k ? 'true' : 'false', onclick: function () { kind = k.k; drawK(); if (typeof syncPend === 'function') syncPend(); } }, [h('b', { text: k.name })])); }); };
      drawDays(); drawK();
      var sel = function (val, lab) { return eaTimePick(val, lab); };
      var st = sel(pe ? eaMins(pe.start) : 9 * 60, 'Start time'), en = sel(pe ? eaMins(pe.end) : 10 * 60, 'End time'), what = h('input', { class: 'bt-in ea-what', placeholder: 'What’s planned?', 'aria-label': 'What’s planned?' }), lockIn = h('input', { type: 'checkbox' });
      if (pe) { what.value = pe.what || ''; lockIn.checked = !!pe.lock; }
      var syncPend = function () { if (EA_PE && EA_PE.id === '__new') { EA_PE.what = what.value; EA_PE.kind = kind; } };
      what.addEventListener('input', syncPend);
      var lists = eaLists(d), qs = lists.drains.map(function (x) { return [x.t, 'yellow']; }).concat(lists.fills.map(function (x) { return [x.t, 'green']; })).slice(0, 16);
      var quick = h('div', { class: 'ea-quick' }, qs.map(function (q) { return h('button', { type: 'button', class: 'q-' + q[1], text: q[0], onclick: function () { what.value = q[0]; if (!kind || q[1] === 'green') { kind = q[1]; drawK(); } syncPend(); } }); }));
      var err = h('p', { class: 'ea-err', 'aria-live': 'polite' });
      var add = h('button', { class: 'bt-btn lime', type: 'button', text: editing ? 'Save changes' : 'Add to my plan', onclick: function () {
        var days = Object.keys(picked).filter(function (k) { return picked[k]; }), a = +st.value, b = +en.value;
        if (!days.length) { err.textContent = 'Pick at least one day.'; return; }
        if (!tx(what.value)) { err.textContent = 'What’s planned?'; what.focus(); return; }
        if (b <= a) { err.textContent = 'The end time needs to be after the start time.'; return; }
        if (!kind) { err.textContent = 'Pick a colour: will it recharge you or drain you?'; return; }
        var d2 = data(), p2 = eaPlan(d2), base = editing ? Object.assign({}, (p2.days[editing.wd] || []).filter(function (x) { return x.id === editing.id; })[0] || {}) : {};
        if (editing) p2.days[editing.wd] = (p2.days[editing.wd] || []).filter(function (x) { return x.id !== editing.id; });
        days.forEach(function (wd, n) { var nb = Object.assign({}, base, { id: editing && n === 0 ? editing.id : String(Date.now()) + wd, start: eaTime24(a), end: eaTime24(b), what: tx(what.value), kind: kind, lock: lockIn.checked || undefined }); if (n > 0) delete nb.calId; (p2.days[wd] = p2.days[wd] || []).push(nb); });
        EA_PE = null; save(d2); draw(); APP.toast(editing ? 'Saved.' : 'Added to your plan.');
      } });
      var cancelB = pe ? h('button', { class: 'bt-btn ghost', type: 'button', text: 'Cancel', onclick: function () { EA_PE = null; draw(); } }) : null;
      var delB = editing ? h('button', { class: 'bt-btn ghost ea-del', type: 'button', text: 'Delete', onclick: function () { remove(editing.wd, editing.id); APP.toast('Removed from your plan.'); } }) : null;
      formEl = h('div', { class: 'ea-form' + (pe ? ' editing' : '') }, [h('h3', { text: editing ? 'Change this block' : pe ? 'Add something on ' + ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][pe.wd] : 'Add to your plan' }),
        editing && editing.cal ? h('p', { class: 'bt-sub', text: '📅 This came from your calendar. Pick whether it drains or recharges you, and it stays put when you tap Fill the gaps.' }) : null,
        h('span', { class: 'ea-q', text: editing ? 'Which day? (tick more to copy it)' : 'Which days?' }), dayRow,
        h('div', { class: 'ea-times' }, [h('label', null, ['From', st]), h('label', null, ['To', en])]), what, quick, h('span', { class: 'ea-q', text: 'Will it drain you or recharge you?' }), kindRow, h('label', { class: 'ea-lockin' }, [lockIn, h('span', null, [h('b', { text: '🔒 Lock it in' }), ' (it can’t move, like work or the school run)'])]), err, h('div', { class: 'bt-row ea-form-acts' }, [add, cancelB, delB])]);
      card.appendChild(formEl);
      // helpers
      var topFill = (lists.fills[0] || { t: 'A walk outside' }).t;
      card.appendChild(h('div', { class: 'bt-row ea-plan-acts' }, [
        h('button', { class: 'bt-btn ghost sm', type: 'button', text: '＋ A 20-min recharge after every big drain', onclick: function () {
          var d2 = data(), p2 = eaPlan(d2), n = 0;
          for (var i = 0; i < 7; i++) { var bl = eaPlanBlocks(d2, i); bl.forEach(function (b, j) { if (b.kind !== 'red' && !(b.kind === 'yellow' && eaMins(b.end) - eaMins(b.start) >= 120)) return; var nx = bl[j + 1], e = eaMins(b.end); if (nx && nx.kind === 'green' && eaMins(nx.start) - e <= 30) return; if (nx && eaMins(nx.start) < e + 20) return; (p2.days[i] = p2.days[i] || []).push({ id: String(Date.now()) + i + j, start: eaTime24(e), end: eaTime24(e + 20), what: topFill, kind: 'green' }); n++; }); }
          save(d2); draw(); APP.toast(n ? 'Added ' + n + ' recharge' + (n === 1 ? '' : 's') + ' after your big drains.' : 'Your big drains already have a recharge after them. Nice.');
        } }),
        all.length ? h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Clear my plan', onclick: function () { if (!confirm('Clear your whole planned week?')) return; var d2 = data(); d2.plan = { days: {} }; save(d2); draw(); } }) : null]));
      // the 5 steps, in order: lock in → fill the gaps → re-arrange → check it's balanced → follow it
      var q = function (sel) { return card.querySelector(':scope > ' + sel); };
      var exp = q('.ea-exp'), fillRow = exp && exp.querySelector('.bt-row'); if (fillRow) fillRow.remove();
      var parts = { lock: q('.ea-lockhow'), gaps: q('.ea-gaps'), use: q('p.bt-sub'), grow: q('.ea-grow'), saw: q('.ea-saw'), verdict: q('.ea-wk-verdict'), grid: q('.ea-wk-scroll'), tip: q('.ea-cal-tip'), key: q('.ea-key'), form: q('.ea-form'), acts: q('.ea-plan-acts') };
      Object.keys(parts).forEach(function (k) { if (parts[k]) parts[k].remove(); });
      if (parts.lock) parts.lock = null; if (parts.use) parts.use = null; if (parts.tip) parts.tip = null;
      if (parts.form && !EA_PE) parts.form = null;
      var step = function (n, title, text, kids) { return h('div', { class: 'ea-step' }, [h('div', { class: 'ea-step-h' }, [h('span', { class: 'ea-step-n', text: String(n) }), h('div', null, [h('span', { class: 'ea-step-k', text: 'Step ' + n }), h('h3', { text: title })])]), text ? h('p', { class: 'ea-step-t', text: text }) : null].concat(kids || [])); };
      var addFixed = h('button', { class: 'bt-btn ghost sm', type: 'button', text: '🔒 ＋ Add something that can’t move', onclick: function () { EA_PE = { id: '__new', wd: eaWd(), start: '09:00', end: '10:00', what: '', kind: '', lock: true }; draw(); focusForm(); } });
      card.appendChild(step(1, 'Lock in what’s already in your diary', 'Work hours, school runs, appointments: the stuff that can’t move. Add each one and tick “Lock it in”, or tap an empty spot on the calendar in step 3. Something already on there that can’t move? Tap its 🔓 to lock it.', [h('div', { class: 'bt-row' }, [addFixed])]));
      card.appendChild(step(2, 'Fill the gaps for me', 'I’ll plan around everything you’ve locked in, using what your log showed you: your drains where you have the most in the tank, a recharge straight after the big ones, a calm start and a proper wind-down.', [fillRow, parts.acts]));
      card.appendChild(step(3, 'Re-arrange it to suit you', 'Drag a block to move it, even to another day (on your phone, press and hold it first). Drag its bottom edge to make it longer. Tap a block to change it, or tap an empty spot to add something there.', [parts.grid, parts.key, parts.form]));
      card.appendChild(step(4, 'Check each day is balanced', 'Look at the bottom of each day on the calendar: ⚖️ means it’s balanced, or it tells you how much more recharge that day needs. Here’s your whole week:', [parts.saw, parts.verdict]));
      card.appendChild(step(5, 'Follow it, and adjust as you go', 'Follow it as closely as you can for a week and keep logging. Planned blocks are dotted because they’re a placeholder, not a promise. When something isn’t working, move it. That’s the experiment.', [parts.gaps, parts.grow]));
      return card;
    }
    // today's plan, so they can log it as it happens
    function planToday(d, form) {
      var bl = eaPlanBlocks(d, eaWd(new Date(day + 'T12:00:00'))); if (!bl.length || eaLoggedDays(d).length < 3) return null;
      var done = {}; eaBlocks(d.days[day]).forEach(function (b) { done[eaNorm(b.what) + b.start] = 1; });
      return h('div', { class: 'ea-ptoday' }, [h('span', { class: 'ea-q', text: 'Planned for ' + (day === eaKey() ? 'today' : 'this day') + '. Tap one to log how it actually went:' }),
        h('div', { class: 'ea-ptoday-r' }, bl.map(function (b) { var k = eaKind(b.kind), was = done[eaNorm(b.what) + b.start];
          return h('button', { type: 'button', class: 'ea-pblk' + (was ? ' was' : ''), style: '--c:' + k.c + ';--l:' + k.light, onclick: function () { form.fill(b); } }, [h('b', { text: eaTime(eaMins(b.start)) }), h('span', { text: b.what }), was ? h('i', { text: '✓' }) : null]); }))]);
    }
    // change your state, stepped out
    function stateCard() {
      var steps = [['1', 'Physiology', 'Your body', 'Change how you breathe, stand and move, and your brain follows. Shoulders back, chin up, a big physiological sigh (two breaths in through the nose, one long breath out).'],
        ['2', 'Focus', 'Your attention', 'Where attention goes, energy follows. Pull your focus out of the loop in your head and into your senses: one thing you can see, hear and feel. A new environment helps too.'],
        ['3', 'Language', 'Your words', 'The words you say to yourself, and the meaning you give things. Swap “I can’t cope” for “I’m changing my state”. Say your mantra out loud.']];
      return h('section', { class: 'ea-card ea-state' }, [h('span', { class: 'bt-wins-k', text: 'Change your state, change your life' }),
        h('h2', { text: 'Your fastest way to shift your energy' }),
        h('p', { class: 'bt-sub', text: 'To feel joy, put yourself in the state of joy. To break an overthinking loop, change your state. Tony Robbins says three things drive your state. Pull one lever and it shifts. Pull all three and it flips.' }),
        h('ol', { class: 'ea-steps' }, steps.map(function (s) { return h('li', null, [h('span', { class: 'ea-sn', text: s[0] }), h('div', null, [h('b', { text: s[1] + ' · ' + s[2] }), h('span', { text: s[3] })])]); })),
        h('div', { class: 'ea-try' }, [h('b', { text: 'Try all three in 30 seconds: ' }), 'stand up and sigh it out (physiology), find one thing to really look at (focus), and say “I’m here. I’ve got this.” (language). Notice what changed.']),
        h('a', { class: 'ea-tony', href: EA_TONY, target: '_blank', rel: 'noopener' }, [h('span', { class: 'ea-tony-p', 'aria-hidden': 'true', text: '▶' }), h('span', null, [h('b', { text: 'Watch Tony Robbins explain it' }), h('span', { text: 'YouTube · opens in a new tab' })])])]);
    }
    function eaForm(bl, d) {
      var lastEnd = bl.length ? eaMins(bl[bl.length - 1].end) : 7 * 60;
      var sel = function (val, lab) { return eaTimePick(val, lab); };
      var snap = function (m) { return Math.round(m / 15) * 15; };
      var st = sel(Math.min(snap(lastEnd), 23 * 60 + 45), 'Start time'), en = sel(Math.min(snap(lastEnd) + 60, 23 * 60 + 59), 'End time');
      var what = h('input', { class: 'bt-in ea-what', placeholder: 'What were you doing?', 'aria-label': 'What were you doing?' });
      var kind = '', rate = 0, ns = null, kindRow = h('div', { class: 'ea-kinds' }), rateRow = h('div', { class: 'ea-rates' }), nsRow = h('div', { class: 'ea-nss' });
      function drawNs() { nsRow.innerHTML = ''; EA_RUNGS.forEach(function (r, i) { nsRow.appendChild(h('button', { class: 'ea-ns' + (ns === i ? ' on' : '') + (i >= 2 && i <= 4 ? ' reg' : ''), type: 'button', style: '--nc:' + EA_RUNGC[i] + ';--nd:' + EA_NSC[i], 'aria-pressed': ns === i ? 'true' : 'false', onclick: function () { ns = ns === i ? null : i; drawNs(); } }, [h('i', { 'aria-hidden': 'true' }), r])); }); }
      drawNs();
      function drawKinds() { kindRow.innerHTML = ''; EA_KINDS.forEach(function (k) { kindRow.appendChild(h('button', { class: 'ea-kind' + (kind === k.k ? ' on' : ''), type: 'button', style: '--c:' + k.c + ';--l:' + k.light, 'aria-pressed': kind === k.k ? 'true' : 'false', onclick: function () { kind = k.k; drawKinds(); } }, [h('b', { text: k.name }), h('span', { text: k.ex })])); }); }
      function drawRates() { rateRow.innerHTML = ''; EA_BATT.forEach(function (lab, i) { rateRow.appendChild(h('button', { class: 'ea-rate' + (rate === i + 1 ? ' on' : ''), type: 'button', 'aria-pressed': rate === i + 1 ? 'true' : 'false', onclick: function () { rate = i + 1; drawRates(); } }, [h('span', { class: 'ea-batt', 'aria-hidden': 'true' }, [h('i', { style: 'width:' + ((i + 1) * 20) + '%;background:' + EA_BATTC[i] })]), h('span', { text: lab })])); }); }
      drawKinds(); drawRates();
      // quick picks come from their own lists first; picking one also guesses the colour
      var lists = eaLists(d), qs = [], seen = {};
      lists.drains.map(function (x) { return [x.t, 'yellow']; }).concat(lists.fills.map(function (x) { return [x.t, 'green']; })).concat(EA_QUICK.map(function (q) { return [q, '']; })).forEach(function (q) { var n = eaNorm(q[0]); if (seen[n]) return; seen[n] = 1; qs.push(q); });
      var quick = h('div', { class: 'ea-quick' }, qs.slice(0, 22).map(function (q) { return h('button', { type: 'button', class: q[1] ? 'q-' + q[1] : '', text: q[0], onclick: function () { what.value = q[0]; if (q[1] === 'green' || (q[1] && !kind)) { kind = q[1]; drawKinds(); } what.focus(); } }); }));
      var err = h('p', { class: 'ea-err', 'aria-live': 'polite' });
      var editing = null, head = h('h3', { text: 'Add a block' }), cancel = h('button', { class: 'bt-btn ghost', type: 'button', text: 'Cancel', hidden: true, onclick: function () { editing = null; editId = null; draw(); } });
      var save1 = h('button', { class: 'bt-btn lime', type: 'button', text: 'Add to my day', onclick: function () {
        var a = +st.value, b = +en.value;
        if (!tx(what.value)) { err.textContent = 'What were you doing?'; what.focus(); return; }
        if (b <= a) { err.textContent = 'The end time needs to be after the start time.'; return; }
        if (!kind) { err.textContent = 'Pick a colour: did it recharge you or drain you?'; return; }
        var d2 = data(), x = d2.days[day] = d2.days[day] || { blocks: [] }, before = eaLoggedDays(d2).length, wasNew = !eaLists(d2)[kind === 'green' ? 'fills' : 'drains'].some(function (y) { return eaNorm(y.t) === eaNorm(what.value); });
        if (editing) {
          x.blocks = (x.blocks || []).map(function (y) { return y.id === editing ? Object.assign({}, y, { start: eaTime24(a), end: eaTime24(b), what: tx(what.value), kind: kind, rate: rate || null, ns: ns }) : y; });
          editing = null; editId = null; save(d2); draw(); APP.toast('Block updated.'); return;
        }
        x.blocks.push({ id: String(Date.now()), start: eaTime24(a), end: eaTime24(b), what: tx(what.value), kind: kind, rate: rate || null, ns: ns });
        d2.setup = true; save(d2); draw();
        var after = eaLoggedDays(data()).length;
        if (after > before) { try { sparkleBurst(body); } catch (e) {} APP.toast(after >= 3 ? (after === 3 ? 'Day 3 logged! Your patterns are unlocked.' : 'Day logged. Your patterns just got sharper.') : 'Day ' + after + ' logged! See you tomorrow.'); }
        else if (wasNew && kind !== 'pink') APP.toast('Added “' + tx(what.value) + '” to your ' + (kind === 'green' ? 'energisers' : 'drains') + ' list.');
      } });
      var formEl = h('div', { class: 'ea-form' }, [head,
        h('div', { class: 'ea-times' }, [h('label', null, ['From', st]), h('label', null, ['To', en])]),
        what, quick,
        h('span', { class: 'ea-q', text: 'How did it affect your energy?' }), kindRow,
        h('span', { class: 'ea-q', text: 'How full is your battery now? (optional, but it’s what shows your patterns)' }), rateRow,
        h('span', { class: 'ea-q', text: 'What nervous system state do you feel you were in? (optional)' }), nsRow,
        err, h('div', { class: 'bt-row' }, [save1, cancel])]);
      formEl.edit = function (id) {
        var b = (bl || []).filter(function (y) { return y.id === id; })[0] || eaBlocks((data().days || {})[day]).filter(function (y) { return y.id === id; })[0]; if (!b) return;
        editing = id; editId = id;
        var snap2 = function (m) { return String(Math.max(0, Math.min(24 * 60 - 1, m))); };
        st.value = snap2(eaMins(b.start)); en.value = snap2(eaMins(b.end)); what.value = b.what; kind = b.kind; drawKinds(); rate = b.rate || 0; drawRates(); ns = b.ns == null ? null : b.ns; drawNs();
        head.textContent = 'Edit: ' + b.what; save1.textContent = 'Save changes'; cancel.hidden = false; formEl.classList.add('editing'); err.textContent = '';
        document.querySelectorAll('.ea-blk.editing').forEach(function (z) { z.classList.remove('editing'); });
        try { formEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
      };
      formEl.fill = function (b) {
        var snap2 = function (m) { return String(Math.max(0, Math.min(24 * 60 - 1, m))); };
        st.value = snap2(eaMins(b.start)); en.value = snap2(eaMins(b.end)); what.value = b.what; kind = b.kind; drawKinds(); rate = 0; drawRates(); ns = null; drawNs();
        err.textContent = 'Now rate your battery honestly. If it was planned as a drain, did it drain you as much as it used to?'; err.classList.add('hint');
        try { formEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      };
      return formEl;
    }
    function eaTime24(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
    drawDemo(); draw();
  }
  window.BT_NATIVE = { Energy: EnergyView, FlowPic: FlowPic, MapHow: MapHowView, BoxNow: BoxNowView, ProgFlow: ProgFlowView, BoxResults: BoxMapView, BoxResultsOld: BoxResultsView, NextTest: NextTestView, Course: CourseView, Lesson: LessonView, Profile: ProfileView, Proof: ProofView, ActDone: ActDoneView, Back: function (root, resId) { setTimeout(function () { if (!activityBack(resId)) goHref('#Resources'); }, 30); }, Setup: SetupView, Intentions: homeOn('home', 'intent'), Journal: function (root) { bookState.tab = 'journal'; bookState.day = ''; BookView(root); }, Resources: homeOn('res'), Book: BookView, Welcome: WelcomeView, Contract: ContractView, Start: StartView };
  window.BT_COURSE = {
    init: function (app) { APP = app; h = app.h; try { migrateWins(); backfillProof(); } catch (e) {} try { eaSeedPlayground(false); } catch (e) {} try { richSeed(); } catch (e) { if (window.console) console.warn(e); } setTimeout(function () { try { mcalRefresh(false); } catch (e) {} }, 1500); watchSlots(); watchJournal(); watchReturns(); },
    ensureFooter: ensureFooter,
    coachBook: coachBook,
    isCoach: function () { return !!(APP && APP.state && APP.state.isAdmin && !asClient() && !coachAsClient()); },
    afterShow: function (route) {
      ensureFooter();
      try { refreshContract(false); } catch (e) {}
      if (route !== 'Welcome' && route !== 'Start' && !(route === 'Contract' && needsContract())) document.body.classList.remove('bt-welcoming');
      document.body.classList.toggle('bt-intro', introStage());

      document.body.classList.toggle('bt-on-res', /^Resources/.test(route));
      if (/^Resources/.test(route)) { var appEl = document.getElementById('app'), first0 = appEl && appEl.querySelector('div'); if (first0 && !appEl.querySelector('.bt-ph.res')) { var rs0 = (window.BT_RESOURCES || []).filter(function (r) { return r.id !== 'dose' && r.id !== 'pause' && r.id !== 'move'; }), op0 = rs0.filter(function (r) { return resOpen(r); }).length; var ph0 = pageHead('Every tool in one place', 'Resources', op0 + ' of ' + rs0.length + ' open · more unlock as you go'); ph0.classList.add('res'); appEl.insertBefore(ph0, appEl.firstChild); waves(appEl); } }
      var oldPt = document.getElementById('bt-point'); if (oldPt) oldPt.remove();
      try { asYouGo(route); } catch (e) {}
      if (introStage() && /^Course/.test(route)) { var host0 = document.querySelector('#app .bt-wrap'); if (host0 && !host0.querySelector('.bt-fc')) { host0.insertBefore(firstCallSteps(), host0.firstChild); } setTimeout(pointNext, 500); }
      if (route === 'Contract' && needsContract()) document.body.classList.add('bt-welcoming');
      if (route !== 'Welcome' && route !== 'Contract' && route !== 'Start' && !needsWelcome() && !needsContract() && !needsStart()) { try { nsSplash(); } catch (e) {} try { maybeTour(route); } catch (e) {} }
      renderTopNav(route); curRoute = route; if (!/^Proof/.test(route)) PP_FROM_BOX = false;
      var lockNav = function () {
        var starting = needsStart(), intro = introStage();
        if (document.getElementById('bt-tour') || (!starting && !intro)) return;
        document.querySelectorAll('#bt-top .bt-top-i, #bt-top .bt-top-av').forEach(function (a) {
          var href = a.getAttribute('href') || '', open = intro && (href === '#Course' || href === '#Profile');
          if (open) return;
          a.classList.add('locked'); a.removeAttribute('href'); a.setAttribute('role', 'link'); a.setAttribute('aria-disabled', 'true'); a.setAttribute('title', 'Locked for now');
          if (a.classList.contains('bt-top-i')) a.appendChild(h('span', { class: 'bt-lock-ic', 'aria-hidden': 'true', text: '🔒' }));
          a.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); APP.toast(starting ? 'This opens once your start steps are done.' : 'This opens after the welcome module.'); }, true);
        });
        var mb = document.querySelector('.bt-menubtn'); if (mb) mb.classList.add('bt-hide-lock');
      };
      lockNav();
      try { var st0 = sessionStorage.getItem('bt-scrollto'); if (st0 && /^Course/.test(route)) { sessionStorage.removeItem('bt-scrollto'); [120, 500].forEach(function (ms) { setTimeout(function () { var el = document.querySelector('#app details.bt-wk a[href="' + st0 + '"]') || document.querySelector('#app a[href="' + st0 + '"]'); if (el) { var dw = el.closest('details'); if (dw && !dw.open) dw.open = true; el.scrollIntoView({ block: 'center' }); el.classList.add('bt-here'); setTimeout(function () { el.classList.remove('bt-here'); }, 2600); if (ms === 500) { try { if (sessionStorage.getItem('bt-scrollto-act')) { sessionStorage.removeItem('bt-scrollto-act'); APP.toast('Your activity is next. Tap it to do it now.'); } } catch (x) {} } } }, ms); }); } } catch (e) {}
      try { var sb0 = JSON.parse(sessionStorage.getItem('bt-scrollback') || 'null'); if (sb0) { sessionStorage.removeItem('bt-scrollback'); if (sb0.route === route) [80, 400].forEach(function (ms) { setTimeout(function () { window.scrollTo(0, sb0.y); }, ms); }); } } catch (e) {}
      var oldR = document.getElementById('bt-ret'); if (oldR) oldR.remove();
      if (RET_ROUTES[route]) { var rs = retStrip(RET_ROUTES[route]); if (rs) { rs.id = 'bt-ret'; var host = document.getElementById('app'); if (host && host.parentNode) host.parentNode.insertBefore(rs, host); } }
      try { addIntro(route); } catch (e) {}
      // opened from the "Today's reps" notification: land on the reps card
      try { if (/[?&]go=reps/.test(location.search)) { sessionStorage.setItem('bt-go', 'reps'); history.replaceState(null, '', location.pathname + location.hash); } if (sessionStorage.getItem('bt-go') === 'reps' && /^Dashboard/.test(route)) { sessionStorage.removeItem('bt-go'); [300, 900].forEach(function (ms) { setTimeout(function () { var rp = document.querySelector('#app .rp'); if (rp) { rp.scrollIntoView({ block: 'start' }); window.scrollBy(0, -110); if (ms === 900) { rp.classList.add('bt-here'); setTimeout(function () { rp.classList.remove('bt-here'); }, 2600); } } }, ms); }); } } catch (e) {}
      try { var fe = sessionStorage.getItem('bt-focus-el'); if (fe && /^(Start|Profile)/.test(route)) { sessionStorage.removeItem('bt-focus-el'); [200, 700].forEach(function (ms) { setTimeout(function () { var el = (fe !== 'tests' && document.getElementById(fe)) || Array.prototype.filter.call(document.querySelectorAll('#app section'), function (x) { return /Your tests|three tests/i.test((x.querySelector('h2,h3') || {}).textContent || ''); })[0]; if (el) { el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -110); if (ms === 700) { el.classList.add('bt-here'); setTimeout(function () { el.classList.remove('bt-here'); }, 2600); } } }, ms); }); } } catch (e) {}
      if (window.BT_SAVES) { if (route === 'BreakingOut.dc.html') window.BT_SAVES.mount('breaking-out', function () { APP.reload(); }); else window.BT_SAVES.unmount(); }
    },
    needsWelcome: function () { return APP ? needsWelcome() : false; },
    needsContract: function () { return APP ? needsContract() : false; },
    needsStart: function () { return APP ? needsStart() : false; },
    introBlocked: function (route) { return APP ? introStage() && !introAllowed(String(route).replace('.dc.html', '')) : false; },
    tour: function () { if (APP) appTour(); },
    runTour: function (steps, o) { if (APP) runTour(steps, o); },
    winsToday: function () { return evidence().filter(function (e) { var a = evAt(e); return e.win && a && dayKey(a) === dayKey(Date.now()); }).length; },
    dayCard: dayCard, chReconcile: chReconcile,
    goAddProof: function () { if (window.BT_DAY_PROOF && document.querySelector('.bt-day')) { window.BT_DAY_PROOF(); return; } var el = document.getElementById('bt-home-proof'); if (!el) { proofTabNext = proofTabState = 'mine'; goHref('#Proof'); return; } el.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(function () { var i = document.getElementById('bt-win-in'); if (i) { try { i.focus({ preventScroll: true }); } catch (e) { i.focus(); } } el.classList.add('bt-flash'); setTimeout(function () { el.classList.remove('bt-flash'); }, 1600); }, 450); },
    resIntro: resIntro,
    contractPdf: function (ct, hh) { if (!h && hh) h = hh; contractPdf(ct); },
    find: function () { findSheet(); },
    toCourseNext: function (resId) { if (!APP) return; var f = lessonForRes(resId); if (f && lessonOpen(f.l.id) && !prog().done[f.l.id]) markDone(f.l.id, true); wr(RETK, null); var nx = f ? nextAfter(f.l.id) : null; try { sessionStorage.setItem('bt-scrollto', nx ? lessonHref(nx) : (f ? lessonHref(f.l) : '')); if (nx && isActivityCard(nx)) sessionStorage.setItem('bt-scrollto-act', '1'); } catch (e) {} goHref('#Course'); setTimeout(celebrate, 700); },
    hasLibrary: function () { var c = APP && APP.state.contract; return !!(c && c.status === 'signed' && ((c.signed && c.signed.terms) || c.terms || {}).inclusions && ((c.signed && c.signed.terms) || c.terms).inclusions.library); },
    unlockedWeek: function () { return APP ? unlockedWeek() : 1; },
    weekComplete: function (n) { if (!APP) return true; var w = course().weeks.filter(function (x) { return x.week === n; })[0], p = prog(); return !!w && (w.lessons || []).filter(function (l) { return !l.optional; }).every(function (l) { return p.done[l.id]; }); },
    shareProof: function (t, s) { if (APP) shareProof(t, s || 'win'); },
    kit: function () { return { addWin: function (t) { var ab = autoBeliefs(t, 'win', []); setTimeout(function () { shareProof(t, 'win', 'Added to your proof portfolio'); }, 700); addEvidence(t, { spark: 'win', beliefs: ab.beliefs, belief: ab.beliefs[0] || null, proves: ab.proves }); return ab; }, winsOn: function (k) { return evidence().filter(function (e) { var a = evAt(e); return e.win && a && dayKey(a) === k; }); }, winStreak: winStreak, pageHead: pageHead, back: back, waves: waves, icon: icon, emblem: emblem, party: party, sparkleBurst: sparkleBurst, dayKey: dayKey, videoBlock: videoBlock, findLesson: findLesson, lessonForRes: lessonForRes, lessonOpen: lessonOpen, isOpen: isOpen, markDone: function (id) { if (lessonOpen(id) && !prog().done[id]) { markDone(id, true); return true; } return false; }, isDone: function (id) { return !!prog().done[id]; }, resource: resource, rd: rd, wr: wr, tx: tx, playground: playground }; },
    activityDone: function (r) { return APP ? activityDone(r) : false; }, setupReady: function () { if (APP) setupReady(); }, activityBack: function (r) { return APP ? activityBack(r) : false; },
    doneLabel: function (r, d) { return APP ? doneLabel(r, d) : d; }, backLabel: function (r, d) { return APP ? backLabel(r, d) : d; }, returnKind: function (r) { return retKind(retGet(r)); },
    suReady: suReady, suStats: suStats,
    allOpen: function () { return peek(); },
    resOpen: function (r) { return APP ? resOpen(r) : true; }, resWhy: function (r) { return APP ? resWhy(r) : ''; },
    weekOpen: function (n) { if (peek()) return true; return APP ? isOpen(n) : true; },
    unlockText: function (n) { return APP ? unlockText(n) : ''; },
    journal: function (J) { return APP ? journalFor(J) : J; },
    search: function (q) { return APP ? search(q) : []; },
    openSeeProof: function (b) { PP_FROM_BOX = true; openBoxProof(b); },
    openProofPortfolio: function (focus) { try { if (focus) sessionStorage.setItem('bt-pp-focus', focus); } catch (e) {} goHref('#Proof'); },
    emblem: emblem, proofScale: proofScaleSvg, charSvg: charSvg, chars: CHARS, avatarHtml: function () { var p = profileData(); return p.photo ? '<img src="' + p.photo + '" alt="">' : p.char ? charSvg(p.char) : ''; }
  };
})();
