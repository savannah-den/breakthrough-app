/* Coach dashboard ("back of house"): every client at a glance, a visual journey for each one,
   readable answers for every tool, your private notes, and app settings. */
(function () {
  'use strict';
  var CFG = window.BT_CONFIG || {};
  function toastA(m) { var t = document.createElement('div'); t.className = 'bt-toast'; t.setAttribute('role', 'status'); t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.classList.add('out'); }, 5200); setTimeout(function () { t.remove(); }, 5800); }
  var root = document.getElementById('admin'), gate = document.getElementById('bt-gate');
  if (!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase)) {
    root.innerHTML = '<div class="ad-wrap"><h1 class="ad-h1">Coach dashboard</h1><p class="ad-card">Connect Supabase first: add your project URL and anon key to <b>public/js/config.js</b>.</p></div>';
    return;
  }
  var sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: '__bt_auth' } });

  /* Every tool in the app, in journey order. key = what the tool saves under. */
  var TOOLS = [
    { key: 'cmn-1to1-dashboard', name: '1:1 home', note: 'Start-here steps, tests and weeks', color: '#F1F9A6', private: true },
    { key: 'bt-saves', name: 'Becoming Book: saved activities', note: 'Activities they saved to their book', color: '#FBE6FC' },
    { key: 'bt-wins', name: 'Becoming Book: wins', note: 'Wins they’ve added', color: '#FFD9A8' },
    { key: 'bt-course', name: 'Course progress', note: 'Lessons watched and finished', color: '#F4C2F7' },
    { key: 'bt-money-magic', name: 'Money Magic (bonus)', note: 'Money story, $1,000 list, money picture and 30 days', color: '#F1F9A6' },
    { key: 'cmn-companion', name: 'Home, intentions & journal', note: 'Set-up steps, intentions and journal answers', color: '#F1F9A6' },
    { key: 'cmn-rep-results', name: 'Rep System Test', note: 'How their brain takes things in', color: '#F4C2F7', private: true },
    { key: 'north-star-home-v1', name: 'North Star', note: 'Who they’re becoming', color: '#FBE6FC' },
    { key: 'star-goal-activity-v1', name: 'STAR Goals', note: 'Goal, see / hear / feel, vision', color: '#F28C3B' },
    { key: 'star-plan-v1', name: 'Do what they would do', note: 'Daily actions and check-ins', color: '#FFD9A8' },
    { key: 'program-decoder-v1', name: 'Breaking Out of Your Box', note: 'Limiting beliefs and new proof', color: '#F4C2F7' },
    { key: 'emotional-blueprint-v1', name: 'Emotional Blueprint', note: 'Emotional patterns and sessions', color: '#F1F9A6' },
    { key: 'what-am-i-feeling-v1', name: 'What am I feeling?', note: 'Emotion check-ins', color: '#FBE6FC' },
    { key: 'what-if-workout-v1', name: 'What If? Workout', note: 'Worst-case to best-case stretches', color: '#F28C3B' },
    { key: 'rewind-v1', name: 'REWIND', note: 'Respond instead of react', color: '#F4C2F7' },
    { key: 'coming-home-v3', name: 'Coming Home', note: 'Back into the body', color: '#FFD9A8' },
    { key: 'understanding-bridge-v1', name: 'Understanding Bridge', note: 'Meeting people where they are', color: '#F1F9A6' }
  ];
  var HIDDEN_KEYS = { 'bt-profile': 1, 'bt-dismissed': 1, 'bt-jlog': 1 };
  var TOOL_BY_KEY = {}; TOOLS.forEach(function (t) { TOOL_BY_KEY[t.key] = t; });

  var SETTINGS = [
    { view: 'Dashboard.dc.html', label: 'Companion home', fields: [['videoUrl', 'Start-here video link'], ['holVideoUrl', 'Second video link'], ['courseLink', 'Course link'], ['discountCode', 'Discount code'], ['contactEmail', 'Contact email']] },
    { view: 'OneOnOne.dc.html', label: '1:1 home', fields: [['courseLink', 'Course link'], ['whatsappNumber', 'WhatsApp number']] },
    { view: 'ECT.dc.html', label: 'ECT page', fields: [['ectVideoUrl', 'ECT video link'], ['enquiryEmail', 'Enquiry email']] },
    { view: 'tool:emotional-blueprint', label: 'Emotional Blueprint', fields: [['courseIntroVideo', 'Course intro video link'], ['courseVideos', 'Course videos link'], ['ectVideoUrl', 'ECT video link'], ['anxietyVideoUrl', 'Anxiety video link'], ['enquiryEmail', 'Enquiry email'], ['big7Name', 'Name for the "Big 7"']] }
  ];

  /* Representational System Test (same scoring as the client's results page) */
  var REP_QS = [
    { q: 'Important decisions', o: ['K', 'A', 'V', 'Ad'] },
    { q: 'During an argument', o: ['A', 'V', 'Ad', 'K'] },
    { q: 'Expressing myself', o: ['V', 'K', 'Ad', 'A'] },
    { q: 'What comes easiest', o: ['A', 'Ad', 'K', 'V'] },
    { q: 'Things around me', o: ['A', 'Ad', 'K', 'V'] }
  ];
  var SYS = {
    V: { name: 'Visual', tag: 'Sees it', color: '#F4C2F7', ink: '#2A0F0C', tip: 'Show, don’t tell: diagrams, colour, demos, vision boards. Expect fast talking and looking up while thinking.' },
    A: { name: 'Auditory', tag: 'Hears it', color: '#F1F9A6', ink: '#2A0F0C', tip: 'Talk it through and mind your tone. Voice notes land well. Give them time to discuss before deciding.' },
    K: { name: 'Kinesthetic', tag: 'Feels it', color: '#F28C3B', ink: '#2A0F0C', tip: 'Slow down and leave pauses. Learning by doing, movement and feeling into the body works best.' },
    Ad: { name: 'Auditory digital', tag: 'Makes sense of it', color: '#4E0C08', ink: '#F1F9A6', tip: 'Give the why, clear steps and time to process. Check their second system too, that’s often where information comes in.' }
  };
  var ORDER = ['V', 'A', 'K', 'Ad'];

  /* ---------- helpers ---------- */
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') el.className = attrs[k];
      else if (k === 'text') el.textContent = attrs[k];
      else if (k === 'style') el.setAttribute('style', attrs[k]);
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null && attrs[k] !== false) el.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c != null && c !== false) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function when(ts) {
    if (!ts) return 'never';
    var d = new Date(ts), mins = Math.round((Date.now() - d) / 60000);
    if (mins < 2) return 'just now'; if (mins < 60) return mins + ' min ago';
    if (mins < 1440) return Math.round(mins / 60) + ' h ago'; if (mins < 2880) return 'yesterday';
    if (mins < 10080) return Math.round(mins / 1440) + ' days ago';
    return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function daysSince(ts) { return ts ? (Date.now() - new Date(ts)) / 86400000 : Infinity; }
  function human(k) { return String(k).replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/\s+/g, ' ').trim().replace(/^./, function (c) { return c.toUpperCase(); }); }
  function avatar(c, big) {
    var a = (S.avatars || {})[c.id] || {}, el = h('span', { class: 'ad-av ' + (big ? 'big ' : '') + (c.is_admin ? 'me' : c.tier) });
    if (a.photo) { el.classList.add('pic'); el.appendChild(h('img', { src: a.photo, alt: '' })); }
    else if (a.char && window.BT_COURSE) { el.classList.add('pic'); el.innerHTML = window.BT_COURSE.charSvg(a.char); }
    else el.textContent = initials(c);
    return el;
  }
  function initials(c) { var n = (c.full_name || c.email || '?').trim(); var p = n.split(/[\s@.]+/).filter(Boolean); return ((p[0] || '?')[0] + (p[1] && c.full_name ? p[1][0] : '')).toUpperCase(); }
  function parse(v) { try { return JSON.parse(v); } catch (e) { return v; } }
  function toolsFor(c) { return TOOLS.filter(function (t) { return !t.private || c.tier === 'private' || c.is_admin; }); }

  /* Keys that only remember where they were on screen, not answers */
  var UI_KEY = /^(_.*|tab|tabs|step|t?Step|pStep|qi|cur|current|open|opened|closed|filter|focus|view|mode|screen|page|idx|index|scroll|expanded|collapsed|show.*|flash|err|.*Err|ex|viewer|editing|edit|draft.*|sel|selected|active|modal|menu|sheet|panel|ui|seen.*|intro.*Seen|exportUrl|hover|playing|timer|anim.*)$/i;

  function isEmpty(v) {
    if (v == null || v === '' || v === false) return true;
    if (Array.isArray(v)) return v.every(isEmpty);
    if (typeof v === 'object') return Object.keys(v).every(function (k) { return UI_KEY.test(k) || isEmpty(v[k]); });
    return false;
  }
  function countAnswers(v) {
    if (v == null || v === '' || v === false) return 0;
    if (typeof v === 'string') return v.trim() ? 1 : 0;
    if (typeof v === 'number' || v === true) return 1;
    if (Array.isArray(v)) return v.reduce(function (n, x) { return n + countAnswers(x); }, 0);
    return Object.keys(v).reduce(function (n, k) { return UI_KEY.test(k) ? n : n + countAnswers(v[k]); }, 0);
  }

  /* ---------- readable answers (works for any tool) ---------- */
  // open or download a saved file (a data: URL). Browsers block opening data: links directly, so it goes through a Blob first.
  function fileBlobUrl(u) { var m = /^data:([^;,]+)(;base64)?,(.*)$/.exec(u || ''); if (!m) return ''; var raw = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), n = raw.length, a = new Uint8Array(n); for (var i = 0; i < n; i++) a[i] = raw.charCodeAt(i); return URL.createObjectURL(new Blob([a], { type: m[1] })); }
  function fileOpen(u) { var b = fileBlobUrl(u); if (!b) return; var w = window.open(b, '_blank'); if (!w) location.href = b; }
  function fileSave(u, name) { var b = fileBlobUrl(u); if (!b) return; var ext = /^data:application\/pdf/.test(u) ? '.pdf' : /^data:image\/png/.test(u) ? '.png' : '.jpg'; name = String(name || 'file').replace(/\.(pdf|png|jpe?g)$/i, '') + ext; var a = document.createElement('a'); a.href = b; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(b); }, 4000); }
  function fileBtns(u, name, hh) { return hh('div', { class: 'bt-filebtns' }, [hh('button', { class: 'bt-btn ghost sm', type: 'button', text: /^data:application\/pdf/.test(u) ? '📄 View PDF' : '🔍 View full size', onclick: function () { fileOpen(u); } }), hh('button', { class: 'bt-btn ghost sm', type: 'button', text: '⬇ Download', onclick: function () { fileSave(u, name); } })]); }
  function fileLink(v, label) {
    if (/^data:image\//.test(v)) return h('div', { class: 'ad-filebox' }, [h('button', { type: 'button', class: 'ad-thumb', onclick: function () { fileOpen(v); } }, [h('img', { src: v, alt: label || 'Image they saved' })]), fileBtns(v, label, h)]);
    if (/^data:application\/pdf/.test(v)) return fileBtns(v, label, h);
    return null;
  }
  function value(v, label, depth) {
    depth = depth || 0;
    if (isEmpty(v)) return null;
    if (v === true) return h('span', { class: 'ad-tick', text: '✓ Done' });
    if (typeof v === 'number') return v > 1e12 && v < 3e12 ? h('span', { class: 'ad-pill', text: '✓ ' + new Date(v).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) }) : h('span', { class: 'ad-num', text: String(v) });
    if (typeof v === 'string') {
      var f = fileLink(v, label); if (f) return f;
      if (/^\s*<svg[\s>]/i.test(v)) return h('a', { class: 'ad-thumb', href: '#', onclick: function (e) { e.preventDefault(); } }, [h('img', { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(v), alt: label || 'Image they made' })]);
      if (/^\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?$/.test(v)) return h('span', { class: 'ad-pill', text: new Date(v).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) });
      if (/^https?:\/\//.test(v)) return h('a', { href: v, target: '_blank', rel: 'noopener', class: 'ad-link', text: v });
      return v.length > 48 || /\n/.test(v) ? h('blockquote', { class: 'ad-quote', text: v }) : h('span', { class: 'ad-pill', text: v });
    }
    if (Array.isArray(v)) {
      var items = v.filter(function (x) { return !isEmpty(x); });
      if (items.every(function (x) { return typeof x !== 'object'; }) && items.every(function (x) { return String(x).length <= 60; }))
        return h('div', { class: 'ad-chips' }, items.map(function (x) { return h('span', { class: 'ad-chip', text: String(x) }); }));
      return h('div', { class: 'ad-stack' }, items.slice(0, 40).map(function (x, i) {
        var r = value(x, label, depth + 1);
        return h('div', { class: 'ad-entry' }, [h('span', { class: 'ad-entry-n', text: String(i + 1) }), h('div', { class: 'ad-entry-b' }, [r])]);
      }).concat(items.length > 40 ? [h('p', { class: 'ad-muted', text: '+ ' + (items.length - 40) + ' more' })] : []));
    }
    var keys = Object.keys(v).filter(function (k) { return !UI_KEY.test(k) && !isEmpty(v[k]); });
    if (!keys.length) return null;
    // a checklist: { thing: true, other: false }
    if (keys.every(function (k) { return v[k] === true || v[k] === 1; }) && Object.keys(v).every(function (k) { return typeof v[k] === 'boolean' || v[k] === 0 || v[k] === 1; }))
      return h('div', { class: 'ad-chips' }, keys.map(function (k) { return h('span', { class: 'ad-chip on', text: '✓ ' + human(k) }); }));
    var simple = [], rich = [];
    keys.forEach(function (k) {
      var x = v[k], isRich = typeof x === 'object' || (typeof x === 'string' && (x.length > 48 || /^data:|^\s*<svg/i.test(x)));
      (isRich ? rich : simple).push(k);
    });
    var out = [];
    if (simple.length) out.push(h('div', { class: 'ad-facts' }, simple.map(function (k) {
      return h('div', { class: 'ad-fact' }, [h('span', { class: 'ad-fk', text: human(k) }), value(v[k], human(k), depth + 1)]);
    })));
    rich.forEach(function (k) {
      out.push(h('div', { class: 'ad-block' + (depth ? ' nested' : '') }, [h('p', { class: 'ad-bk', text: human(k) }), value(v[k], human(k), depth + 1)]));
    });
    return h('div', { class: 'ad-obj' }, out);
  }

  /* ---------- special views ---------- */
  function repScores(ranks) {
    var t = { V: 0, A: 0, K: 0, Ad: 0 };
    REP_QS.forEach(function (q, qi) { q.o.forEach(function (sys, oi) { t[sys] += (ranks[qi] && ranks[qi][oi]) || 0; }); });
    var max = Math.max(t.V, t.A, t.K, t.Ad), min = Math.min(t.V, t.A, t.K, t.Ad), spread = max - min;
    var sorted = ORDER.slice().sort(function (a, b) { return t[b] - t[a]; });
    var lvl = spread <= 4 ? 'Highly flexible' : spread <= 8 ? 'Clear lean, room to stretch' : 'Strongly anchored';
    var txt = spread <= 4 ? 'Their scores sit close together. They move between seeing, hearing, feeling and thinking it through with ease.'
      : spread <= 8 ? 'A clear go-to channel, with the others there but taking more effort. Building up the quieter system is the next step.'
      : 'They lean heavily on one channel. Great when the world speaks their language, a squeeze when it doesn’t. This is where you build flexibility.';
    return { t: t, sorted: sorted, leads: ORDER.filter(function (k) { return t[k] === max; }), lows: ORDER.filter(function (k) { return t[k] === min; }), spread: spread, lvl: lvl, txt: txt, flex: Math.max(0, Math.round(100 * (1 - spread / 15))) };
  }
  function repView(v) {
    if (!v || !v.ranks) return value(v);
    var s = repScores(v.ranks), lead = SYS[s.sorted[0]];
    var bars = h('div', { class: 'rp-bars' }, s.sorted.map(function (k, i) {
      var sy = SYS[k], pct = Math.round(100 * s.t[k] / 20);
      return h('div', { class: 'rp-bar' }, [
        h('div', { class: 'rp-lab' }, [h('b', { text: sy.name }), h('span', { text: sy.tag })]),
        h('div', { class: 'rp-track' }, [h('div', { class: 'rp-fill', style: 'width:' + pct + '%;background:' + sy.color + ';animation-delay:' + (i * 120) + 'ms' })]),
        h('span', { class: 'rp-score', text: s.t[k] + '/20' })
      ]);
    }));
    var qs = h('div', { class: 'rp-qs' }, REP_QS.map(function (q, qi) {
      var r = v.ranks[qi] || {};
      var opts = q.o.map(function (sys, oi) { return { sys: sys, rank: r[oi] || 0 }; }).sort(function (a, b) { return b.rank - a.rank; });
      return h('div', { class: 'rp-q' }, [h('span', { class: 'rp-qn', text: 'Q' + (qi + 1) + ' · ' + q.q })].concat([h('div', { class: 'rp-qrow' }, opts.map(function (o) {
        var sy = SYS[o.sys];
        return h('span', { class: 'rp-cell', style: 'background:' + sy.color + ';color:' + sy.ink + ';flex-grow:' + Math.max(o.rank, 0.6), title: sy.name + ': ' + o.rank }, [o.sys + ' ' + o.rank]);
      }))]));
    }));
    return h('div', { class: 'rp' }, [
      h('div', { class: 'rp-hero', style: 'background:' + lead.color + ';color:' + lead.ink }, [
        h('span', { class: 'rp-kick', text: s.leads.length > 1 ? 'Leads with (tie)' : 'Leads with' }),
        h('span', { class: 'rp-big', text: s.leads.map(function (k) { return SYS[k].name; }).join(' + ') }),
        h('p', { class: 'rp-tip', text: 'How to work with them: ' + lead.tip })
      ]),
      bars,
      h('div', { class: 'rp-flex' }, [
        h('div', { class: 'rp-ring', style: '--p:' + s.flex }, [h('span', { text: s.flex + '%' })]),
        h('div', null, [h('b', { class: 'rp-lvl', text: s.lvl }), h('p', { class: 'ad-text', text: s.txt }),
          h('p', { class: 'ad-muted', text: 'Quietest system: ' + s.lows.map(function (k) { return SYS[k].name; }).join(', ') + '. Spread between top and bottom: ' + s.spread + ' points.' })])
      ]),
      h('details', { class: 'rp-more' }, [h('summary', { text: 'See how they ranked each question' }), h('p', { class: 'ad-muted', text: 'Each bar shows the four answers, biggest = “most like me” (4).' }), qs]),
      v.date || v.name ? h('p', { class: 'ad-muted', text: [v.name ? 'Name on results: ' + v.name : '', v.date ? 'Taken ' + v.date : ''].filter(Boolean).join(' · ') }) : null
    ]);
  }
  function testFile(rec, label) {
    if (!rec) return h('div', { class: 'oo-test off' }, [h('b', { text: label }), h('span', { class: 'ad-muted', text: 'Not done yet' })]);
    var media = rec.data ? fileLink(rec.data, label) : null;
    return h('div', { class: 'oo-test' }, [h('b', { text: label }),
      h('span', { class: 'ad-muted', text: (rec.type === 'sent' ? 'Sent to you on WhatsApp' : rec.noCopy ? 'Uploaded (too big to keep a copy here)' : 'Uploaded') + (rec.date ? ' · ' + rec.date : '') }),
      media]);
  }
  function oneOnOneView(v, all) {
    v = v || {};
    var rep = all['cmn-rep-results'];
    var steps = [
      ['Read the welcome guide', !!v.guideOk],
      ['Joined WhatsApp', !!v.wa],
      ['Rep System Test', !!(v.repDone || rep)],
      ['Human Design chart', !!v.hd],
      ['DISC profile', !!v.disc],
      ['Saved the app to home screen', !!v.homeSaved]
    ];
    var done = steps.filter(function (s) { return s[1]; }).length;
    var rest = {}; Object.keys(v).forEach(function (k) { if (['guideOk', 'wa', 'repDone', 'repSent', 'hd', 'disc', 'homeSaved'].indexOf(k) < 0) rest[k] = v[k]; });
    return h('div', { class: 'oo' }, [
      h('div', { class: 'oo-prog' }, [h('div', { class: 'ad-bar' }, [h('div', { class: 'ad-barfill', style: 'width:' + Math.round(100 * done / steps.length) + '%' })]), h('span', { class: 'ad-muted', text: done + ' of ' + steps.length + ' start-here steps done' })]),
      h('div', { class: 'oo-steps' }, steps.map(function (s) { return h('div', { class: 'oo-step' + (s[1] ? ' on' : '') }, [h('span', { class: 'oo-dot', text: s[1] ? '✓' : '' }), s[0]]); })),
      h('div', { class: 'oo-tests' }, [testFile(v.hd, 'Human Design'), testFile(v.disc, 'DISC')]),
      value(rest)
    ]);
  }

  /* ====================== coach tools: time zones, photos, journey, sessions, calendar, wins ====================== */
  function myTz() { var a = (S.avatars || {})[S.me] || {}; try { return a.tz || Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return 'Australia/Brisbane'; } }
  function tzOf(c) { return ((S.avatars || {})[c.id] || {}).tz || ''; }
  function placeOf(c) { var a = (S.avatars || {})[c.id] || {}, city = a.tz ? a.tz.split('/').pop().replace(/_/g, ' ') : ''; var cn = ''; try { cn = a.country ? new Intl.DisplayNames(['en'], { type: 'region' }).of(a.country) : ''; } catch (e) { cn = a.country || ''; } return [city, cn].filter(Boolean).join(', '); }
  function tFmt(tz, d, opts) { try { return (d || new Date()).toLocaleString('en-AU', Object.assign({ timeZone: tz, hour: 'numeric', minute: '2-digit' }, opts || {})); } catch (e) { return ''; } }
  function offMin(tz, d) { d = d || new Date(); try { var f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }), o = {}; f.formatToParts(d).forEach(function (p) { o[p.type] = p.value; }); return Math.round((Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour % 24, +o.minute) - Math.floor(d.getTime() / 60000) * 60000) / 60000); } catch (e) { return 0; } }
  function offLabel(tz) { var m = offMin(tz), s = m < 0 ? '−' : '+'; m = Math.abs(m); return 'UTC' + s + Math.floor(m / 60) + (m % 60 ? ':' + String(m % 60).padStart(2, '0') : ''); }
  function diffLabel(tz) { var d = offMin(tz) - offMin(myTz()); if (!d) return 'same time as you'; var hrs = Math.abs(d) / 60; return (hrs % 1 ? hrs.toFixed(1) : hrs) + 'h ' + (d > 0 ? 'ahead of you' : 'behind you'); }
  function hourIn(tz) { return +tFmt(tz, new Date(), { hour: 'numeric', minute: undefined, hourCycle: 'h23' }).replace(/\D/g, '') % 24; }
  function liveClock(tz, cls) { var e = h('span', { class: 'ad-clock ' + (cls || ''), 'data-tz': tz }); paintClock(e); return e; }
  function paintClock(e) { var tz = e.getAttribute('data-tz'), hr = hourIn(tz); e.textContent = (hr >= 7 && hr < 19 ? '☀️ ' : '🌙 ') + tFmt(tz, null, { weekday: 'short' }); }
  setInterval(function () { document.querySelectorAll('.ad-clock[data-tz]').forEach(paintClock); }, 30000);

  // coach-only record per client (photo, HD/DISC notes, session notes, celebrated wins)
  function coach(c) { return (S.coach || {})[c.id] || {}; }
  function saveCoach(c, patch, redraw) {
    var d = Object.assign({}, coach(c), patch); S.coach = S.coach || {}; S.coach[c.id] = d;
    return sb.from('coach_clients').upsert({ client_id: c.id, data: d, updated_at: new Date().toISOString() }).then(function (r) { if (r.error) console.warn(r.error); if (redraw !== false) page(); });
  }
  function squarePhoto(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader(); fr.onerror = rej; fr.onload = function () { var img = new Image(); img.onerror = rej; img.onload = function () {
        var s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 320;
        c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 320, 320); res(c.toDataURL('image/jpeg', 0.85)); }; img.src = fr.result; }; fr.readAsDataURL(file);
    });
  }
  function shrinkImage(file, max) {
    return new Promise(function (res, rej) {
      var fr = new FileReader(); fr.onerror = rej; fr.onload = function () { var img = new Image(); img.onerror = rej; img.onload = function () {
        var k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.85)); }; img.src = fr.result; }; fr.readAsDataURL(file);
    });
  }
  function photoBox(c, cls) {
    var ph = coach(c).photo, a = (S.avatars || {})[c.id] || {}, el = h('span', { class: 'ad-photo ' + (cls || '') + ' ' + (c.is_admin ? 'me' : c.tier) });
    if (ph || a.photo) el.appendChild(h('img', { src: ph || a.photo, alt: '' }));
    else if (a.char && window.BT_COURSE) el.innerHTML = window.BT_COURSE.charSvg(a.char);
    else el.appendChild(h('span', { class: 'ad-photo-i', text: initials(c) }));
    return el;
  }

  // calendar: events matched to a client by invite email or their name in the title
  function loadCalendar() {
    if (S.cal && S.cal.loading) return;
    S.cal = { loading: true, events: [] };
    sb.auth.getSession().then(function (r) {
      var tok = r.data && r.data.session && r.data.session.access_token;
      return fetch('/.netlify/functions/calendar', { headers: { Authorization: 'Bearer ' + tok } });
    }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { S.cal = { events: d.events || [], setup: !!d.setup, at: Date.now() }; page(); })
      .catch(function () { S.cal = { events: [], error: true, at: Date.now() }; page(); });
  }
  function nameBits(c) { var n = (c.full_name || '').replace(/^Example:\s*/i, '').trim().toLowerCase(); return n ? [n].concat(n.split(/\s+/).length > 1 ? [] : []) : []; }
  function eventsFor(c) {
    var em = (c.email || '').toLowerCase(), names = nameBits(c), first = names[0] ? names[0].split(/\s+/)[0] : '';
    var ow = ((coach(c).cal || {}).match || '').toLowerCase().trim();
    return ((S.cal || {}).events || []).filter(function (e) {
      if (e.allDay) return false;
      var t = (e.title || '').toLowerCase();
      if (ow) return t.indexOf(ow) >= 0 || (e.attendees || []).indexOf(ow) >= 0;
      if (em && (e.attendees || []).indexOf(em) >= 0) return true;
      if (names[0] && t.indexOf(names[0]) >= 0) return true;
      return !!(first && first.length >= 3 && new RegExp('(^|[^a-z])' + first + '([^a-z]|$)').test(t) && /1:1|session|coaching|call|breakthrough/.test(t));
    });
  }
  function contractTerms(c) { var k = (S.contracts || {})[c.id]; return k ? ((k.signed && k.signed.terms) || k.terms || null) : null; }
  function sessionsTotal(c) {
    var ov = coach(c).sessionsTotal; if (ov) return ov;
    var t = contractTerms(c);
    if (t && t.one && Number(t.one.n)) { var w = Number(t.weeks) || 8, per = t.one.per === 'Fortnight' ? 2 : t.one.per === 'Month' ? 4.33 : 1; return Math.max(1, Math.round(Number(t.one.n) * w / per)); }
    return c.tier === 'private' && !c.is_admin ? 8 : 0;
  }
  function sessionPlan(c) {
    var total = sessionsTotal(c), t = contractTerms(c), startMs = t && t.start ? new Date(t.start + 'T00:00:00').getTime() - 7 * 86400000 : 0;
    var ev = eventsFor(c).filter(function (e) { return new Date(e.start).getTime() >= startMs; }), now = Date.now();
    var past = ev.filter(function (e) { return new Date(e.start).getTime() < now; }), fut = ev.filter(function (e) { return new Date(e.start).getTime() >= now; });
    var slots = []; for (var i = 0; i < Math.max(total, ev.length); i++) { var e = ev[i]; slots.push({ n: i + 1, ev: e || null, state: !e ? 'empty' : new Date(e.start).getTime() < now ? 'done' : 'booked', extra: i >= total }); }
    return { total: total, slots: slots, past: past, fut: fut, left: Math.max(0, total - ev.length) };
  }
  function bookingAlert(c) {
    if (c.is_admin || c.tier !== 'private' || !S.cal || S.cal.loading || S.cal.error || S.cal.setup) return '';
    var p = sessionPlan(c); if (!p.total || p.left <= 0 || p.fut.length) return '';
    var first = (c.full_name || c.email).replace(/^Example:\s*/i, '').split(' ')[0];
    if (!p.past.length) return first + ' hasn’t got their first 1:1 booked yet.';
    var last = p.past[p.past.length - 1], days = Math.floor((Date.now() - new Date(last.start)) / 86400000);
    return days >= 3 ? 'No next 1:1 booked for ' + first + '. Their last session was ' + days + ' days ago (' + p.left + ' left).' : '';
  }

  // wins across clients
  function winsAll() {
    var out = []; Object.keys(S.decoder || {}).forEach(function (uid) {
      var c = S.clients.filter(function (x) { return x.id === uid; })[0]; if (!c) return;
      ((S.decoder[uid] || {}).evidence || []).forEach(function (e) { if (!e.win && !e.spark) return; var at = Number(e.id) || 0; out.push({ c: c, id: String(e.id), text: e.text || '', spark: e.spark || 'win', at: at }); });
    });
    return out.sort(function (a, b) { return b.at - a.at; });
  }
  function celebrated(c, id) { return ((coach(c).cheered || {})[id]); }
  function shout(w) { var first = (w.c.full_name || '').replace(/^Example:\s*/i, '').split(' ')[0] || 'this legend'; return '🎉 Shout out to ' + first + '! “' + w.text + '” Proof you’re rewiring that brain. So proud of you 💛'; }
  function copyText(t, btn) { var done = function () { if (btn) { var o = btn.textContent; btn.textContent = 'Copied ✓'; setTimeout(function () { btn.textContent = o; }, 1600); } }; try { navigator.clipboard.writeText(t).then(done, function () { window.prompt('Copy this:', t); }); } catch (e) { window.prompt('Copy this:', t); } }

  // home: heads up + clients' time right now + new wins
  function coachHome() {
    var real = S.clients.filter(function (c) { return !c.is_admin; });
    var alerts = real.map(function (c) { var m = bookingAlert(c); return m ? { c: c, m: m } : null; }).filter(Boolean);
    var wins = winsAll().filter(function (w) { return !w.c.is_admin && !celebrated(w.c, w.id) && Date.now() - w.at < 21 * 86400000; });
    var box = h('div', { class: 'ad-home' });
    if (alerts.length || (S.cal && (S.cal.setup || S.cal.error))) box.appendChild(h('div', { class: 'ad-card ad-alerts' }, [h('h3', { class: 'ad-h3', text: 'Heads up' })].concat(alerts.map(function (a) {
      return h('button', { class: 'ad-alert', type: 'button', onclick: function () { openClient(a.c); } }, [photoBox(a.c, 'xs'), h('span', { text: a.m }), h('b', { text: 'Open →' })]);
    })).concat(S.cal && S.cal.setup ? [h('p', { class: 'ad-muted', text: 'Connect your Google Calendar to see bookings here: ask Claude for the 2-minute setup (it’s one setting in Netlify).' })] : S.cal && S.cal.error ? [h('p', { class: 'ad-muted', text: 'Couldn’t reach your calendar just now.' })] : [])));
    if (wins.length) box.appendChild(h('div', { class: 'ad-card ad-wins' }, [h('div', { class: 'ad-ct-top' }, [h('h3', { class: 'ad-h3', text: '🎉 New wins to celebrate' }), h('span', { class: 'ad-ct-st sent', text: wins.length + ' new' })])].concat(wins.slice(0, 8).map(function (w) {
      var cp = h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Copy shout-out', onclick: function () { copyText(shout(w), cp); } });
      return h('div', { class: 'ad-win' }, [photoBox(w.c, 'xs'), h('div', { class: 'ad-win-t' }, [h('b', { text: (w.c.full_name || w.c.email).replace(/^Example:\s*/i, '') }), h('p', { text: '“' + w.text + '”' }), h('span', { class: 'ad-muted', text: when(new Date(w.at).toISOString()) })]),
        h('div', { class: 'ad-win-a' }, [cp, h('button', { class: 'bt-btn ghost sm', type: 'button', text: '✓ Celebrated', onclick: function () { var ch = Object.assign({}, coach(w.c).cheered || {}); ch[w.id] = Date.now(); saveCoach(w.c, { cheered: ch }); } })])]);
    }))));
    var withTz = real.filter(function (c) { return tzOf(c); });
    if (withTz.length) box.appendChild(h('div', { class: 'ad-card ad-now' }, [h('div', { class: 'ad-ct-top' }, [h('h3', { class: 'ad-h3', text: 'Right now for your clients' }), h('span', { class: 'ad-muted' }, ['You: ', liveClock(myTz())])]),
      h('div', { class: 'ad-now-row' }, withTz.sort(function (a, b) { return offMin(tzOf(b)) - offMin(tzOf(a)); }).map(function (c) {
        return h('button', { class: 'ad-now-c', type: 'button', onclick: function () { openClient(c); } }, [photoBox(c, 'xs'), h('div', null, [h('b', { text: (c.full_name || c.email).replace(/^Example:\s*/i, '').split(' ')[0] }), liveClock(tzOf(c), 'big'), h('span', { class: 'ad-muted', text: placeOf(c) + ' · ' + diffLabel(tzOf(c)) })])]);
      }))]));
    return box;
  }

  // the client's local time + converter (like timeanddate.com)
  function timeCard(c) {
    var tz = tzOf(c), me = myTz(), first = (c.full_name || c.email).replace(/^Example:\s*/i, '').split(' ')[0];
    var card = h('div', { class: 'ad-card ad-tz' }, [h('h3', { class: 'ad-h3', text: 'Time zones' })]);
    if (!tz) { card.appendChild(h('p', { class: 'ad-muted', text: first + ' hasn’t set their country and timezone yet. It’s part of the welcome steps in their app.' })); return card; }
    card.appendChild(h('div', { class: 'ad-tz-now' }, [h('div', null, [h('span', { class: 'ad-fk', text: first + ' · ' + placeOf(c) }), liveClock(tz, 'big'), h('span', { class: 'ad-muted', text: offLabel(tz) + ' · ' + diffLabel(tz) })]), h('div', null, [h('span', { class: 'ad-fk', text: 'You · ' + me.split('/').pop().replace(/_/g, ' ') }), liveClock(me, 'big'), h('span', { class: 'ad-muted', text: offLabel(me) })])]));
    // converter
    var dirMe = true, dt = h('input', { class: 'bt-in', type: 'datetime-local', 'aria-label': 'Pick a time' }), out = h('div', { class: 'ad-tz-out', 'aria-live': 'polite' });
    var lbl = h('span', { class: 'ad-fk', text: 'If it’s this time for you…' });
    function wallToUtc(str, zone) { var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(str); if (!m) return null; var g = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]); return new Date(g - offMin(zone, new Date(g)) * 60000); }
    function calc() { var from = dirMe ? me : tz, to = dirMe ? tz : me, d = wallToUtc(dt.value, from); out.innerHTML = ''; if (!d) return; out.appendChild(h('b', { text: tFmt(to, d, { weekday: 'long', day: 'numeric', month: 'short' }) })); out.appendChild(h('span', { class: 'ad-muted', text: dirMe ? 'for ' + first : 'for you' })); var hr = +tFmt(to, d, { hour: 'numeric', minute: undefined, hourCycle: 'h23' }).replace(/\D/g, '') % 24; if (hr < 7 || hr >= 21) out.appendChild(h('span', { class: 'ad-tz-warn', text: '🌙 That’s outside normal waking hours for ' + (dirMe ? first : 'you') + '.' })); }
    var now = new Date(Date.now() + offMin(me) * 60000); now.setUTCMinutes(0); dt.value = now.toISOString().slice(0, 16);
    dt.addEventListener('input', calc);
    var sw = h('button', { class: 'bt-btn ghost sm', type: 'button', text: '⇄ Swap', onclick: function () { dirMe = !dirMe; lbl.textContent = dirMe ? 'If it’s this time for you…' : 'If it’s this time for ' + first + '…'; calc(); } });
    card.appendChild(h('div', { class: 'ad-tz-conv' }, [lbl, h('div', { class: 'ad-ct-inline' }, [dt, sw]), out]));
    // 24-hour strip: your hours vs theirs, good overlap highlighted
    var d0 = new Date(); d0.setMinutes(0, 0, 0);
    var strip = h('div', { class: 'ad-tz-strip', role: 'table', 'aria-label': 'Hours side by side' });
    [[me, 'You'], [tz, first]].forEach(function (z) {
      strip.appendChild(h('div', { class: 'ad-tz-row', role: 'row' }, [h('span', { class: 'ad-tz-n', text: z[1] })].concat(Array.from({ length: 24 }, function (_, i) {
        var t = new Date(d0.getTime() + (i - 2) * 3600000), hr = +tFmt(z[0], t, { hour: 'numeric', minute: undefined, hourCycle: 'h23' }).replace(/\D/g, '') % 24;
        var ok = hr >= 8 && hr < 20, hmT = new Date(d0.getTime() + (i - 2) * 3600000), hm = +tFmt(me, hmT, { hour: 'numeric', minute: undefined, hourCycle: 'h23' }).replace(/\D/g, '') % 24, ht = +tFmt(tz, hmT, { hour: 'numeric', minute: undefined, hourCycle: 'h23' }).replace(/\D/g, '') % 24;
        var both = hm >= 8 && hm < 20 && ht >= 8 && ht < 20;
        return h('span', { class: 'ad-tz-h' + (ok ? ' day' : '') + (both ? ' both' : '') + (i === 2 ? ' nowh' : ''), role: 'cell', title: tFmt(z[0], t, { weekday: 'short' }), text: hr === 0 ? tFmt(z[0], t, { weekday: 'short', hour: undefined, minute: undefined }) : String(hr % 12 || 12) + (hr < 12 ? 'a' : 'p') });
      }))));
    });
    card.appendChild(h('div', { class: 'ad-tz-wrap' }, [strip]));
    card.appendChild(h('p', { class: 'ad-muted small', text: 'Green = 8am to 8pm for both of you. The outlined column is now.' }));
    return card;
  }

  // journey as an ordered to-do list with logos
  function journeyList(c, all) {
    var prog = all['bt-course'] || {}, done = prog.done || {}, open = weeksOpenFor(c), first = (c.full_name || c.email).replace(/^Example:\s*/i, '').split(' ')[0];
    var flat = []; courseData().weeks.forEach(function (w) { (w.lessons || []).forEach(function (l) { flat.push({ w: w, l: l }); }); });
    var lastDone = -1; flat.forEach(function (x, i) { if (done[x.l.id]) lastDone = i; });
    var nextSet = false, missed = 0;
    var rows = flat.map(function (x, i) {
      var st = done[x.l.id] ? 'done' : x.w.week > open ? 'locked' : i < lastDone ? 'missed' : !nextSet ? (nextSet = true, 'next') : 'todo';
      if (st === 'missed') missed++;
      x.st = st; return x;
    });
    var allBtn = h('button', { class: 'bt-btn ghost sm ad-jl-all', type: 'button', text: 'Expand all', onclick: function () { var opening = allBtn.textContent === 'Expand all'; box.querySelectorAll('details.ad-jl-wk').forEach(function (d) { d.open = opening; }); allBtn.textContent = opening ? 'Collapse all' : 'Expand all'; } });
    var box = h('div', { class: 'ad-jl' }, [h('div', { class: 'ad-jl-sum' }, [h('span', { class: 'ad-ct-st signed', text: rows.filter(function (x) { return x.st === 'done'; }).length + ' done' }), missed ? h('span', { class: 'ad-ct-st miss', text: missed + ' missed' }) : null, h('span', { class: 'ad-muted', text: 'In the order to do them' }), allBtn])]);
    var nowList = h('ol', { class: 'ad-jl-list ad-jl-now' });
    box.appendChild(h('p', { class: 'ad-jl-w', text: 'Up to now' })); box.appendChild(nowList);
    var curW = null, list, wkDone = {}, wkMiss = {};
    rows.forEach(function (x) { var k = x.w.week; wkDone[k] = (wkDone[k] || 0) + (x.st === 'done' ? 1 : 0); wkMiss[k] = (wkMiss[k] || 0) + (x.st === 'missed' ? 1 : 0); });
    rows.forEach(function (x) {
      if (x.w !== curW) { curW = x.w; var n = (x.w.lessons || []).length; list = h('ol', { class: 'ad-jl-list' }); box.appendChild(h('details', { class: 'ad-jl-wk' + (x.w.week > open ? ' lock' : '') }, [h('summary', null, [h('span', { class: 'ad-jl-wt', text: weekLabel(x.w) + (x.w.week > open ? ' · not open yet' : '') }), h('span', { class: 'ad-jl-wc', text: wkDone[x.w.week] + '/' + n + (wkMiss[x.w.week] ? ' · ' + wkMiss[x.w.week] + ' missed' : '') })]), list])); }
      var r = (x.l.res || [])[0], ic = r && window.BT_COURSE && window.BT_COURSE.emblem ? window.BT_COURSE.emblem(r) : h('span', { class: 'ad-jl-play', 'aria-hidden': 'true', text: /^embodiment/i.test(x.l.title) ? '⚡' : '▶' });
      var lab = { done: '✓ Done ' + (typeof done[x.l.id] === 'number' ? new Date(done[x.l.id]).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : ''), missed: 'Missed', next: 'Up next', todo: 'Not yet', locked: '🔒' }[x.st];
      var li = h('li', { class: 'ad-jl-i ' + x.st }, [h('span', { class: 'ad-jl-ic' }, [ic]), h('span', { class: 'ad-jl-t', text: x.l.title }), h('span', { class: 'ad-jl-s', text: lab })]);
      if (x.st === 'missed' || x.st === 'next') { var b = h('button', { class: 'ad-jl-nudge', type: 'button', title: 'Copy a reminder message', text: '💬', onclick: function () { copyText('Hey ' + first + '! Little nudge from me: have you had a chance to do “' + x.l.title.replace(/^(Lesson \d+|Activity|Embodiment|Side Quest|Bonus):\s*/i, '') + '” yet? It’s a good one. The doing creates the change 💛', b); } }); li.appendChild(b); }
      list.appendChild(li);
      if (x.st === 'next') nowList.appendChild(li.cloneNode(true)).querySelectorAll('.ad-jl-nudge').forEach(function (b) { b.remove(); });
    });
    if (!nowList.children.length) nowList.appendChild(h('li', { class: 'ad-jl-i done' }, [h('span', { class: 'ad-jl-t', text: 'Everything open so far is done 🎉' })]));
    return box;
  }

  // Zoom: after a session, bring in the AI summary, transcript and recording link (only fills empty boxes)
  function pullZoom(c, slots, force) {
    S.zoom = S.zoom || {}; if (!force && S.zoom[c.id]) return; S.zoom[c.id] = { loading: true };
    var notes = coach(c).sessions || {}, want = [];
    slots.forEach(function (s) { if (!s.ev || new Date(s.ev.start) > new Date()) return; var rec = notes[s.ev.id] || {}; if (rec.summary && rec.transcript && rec.video) return; want.push({ key: s.ev.id, start: s.ev.start, needSummary: !rec.summary, needTranscript: !rec.transcript }); });
    if (!want.length) { S.zoom[c.id] = { done: true, n: 0 }; return; }
    sb.auth.getSession().then(function (r) { var tok = r.data && r.data.session && r.data.session.access_token; return fetch('/.netlify/functions/zoom', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ sessions: want }) }); })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        if (d.setup) { S.zoom[c.id] = { setup: true }; page(); return; }
        if (d.error) { S.zoom[c.id] = { error: d.error }; page(); return; }
        var all = Object.assign({}, coach(c).sessions || {}), n = 0;
        Object.keys(d.found || {}).forEach(function (k) { var f = d.found[k], cur = Object.assign({}, all[k] || {}), ch = false;
          ['summary', 'transcript', 'video'].forEach(function (x) { if (f[x] && !cur[x]) { cur[x] = f[x]; ch = true; } });
          if (ch) { cur.zoom = Date.now(); all[k] = cur; n++; } });
        S.zoom[c.id] = { done: true, n: n };
        if (n) saveCoach(c, { sessions: all }); else page();
      }).catch(function () { S.zoom[c.id] = { error: 'Couldn’t reach Zoom just now' }; page(); });
  }
  function zoomLine(c, slots) {
    var z = (S.zoom || {})[c.id] || {};
    var btn = h('button', { class: 'bt-btn ghost sm', type: 'button', text: '↻ Check Zoom', onclick: function () { pullZoom(c, slots, true); page(); } });
    var t = z.loading ? 'Checking Zoom for summaries and recordings…' : z.setup ? 'Connect Zoom and each session’s AI summary, transcript and recording drop in here by themselves (ask Claude for the steps).' : z.error ? 'Zoom: ' + z.error : z.done ? (z.n ? '✓ Brought in Zoom notes for ' + z.n + ' session' + (z.n === 1 ? '' : 's') + '.' : 'Zoom: nothing new to bring in.') : '';
    return t ? h('div', { class: 'ad-conns' }, [h('span', { class: 'ad-conn ' + (z.error ? 'err' : z.setup ? 'off' : 'on'), text: t }), z.loading ? null : btn]) : null;
  }

  /* ---------- Zoom AI summaries: easy to read, key points pulled out, and Sav's action items ---------- */
  // Zoom's summary: an overview paragraph, then "Heading: text" sections, then "Next steps:" bullets ("• Name: do this")
  function readSummary(txt) {
    var t = String(txt || '').replace(/\r/g, ''), steps = [], secs = [], overview = '';
    var ns = t.search(/\n\s*(next steps|action items)\s*:?\s*\n/i), body = ns >= 0 ? t.slice(0, ns) : t, tail = ns >= 0 ? t.slice(ns) : '';
    tail.split('\n').forEach(function (l) { var m = /^\s*[•\-*·]\s*(?:([^:]{2,40}):\s*)?(.+)$/.exec(l); if (m) steps.push({ who: (m[1] || '').trim(), text: m[2].trim() }); });
    body.split(/\n\s*\n/).forEach(function (para, i) {
      para = para.trim(); if (!para) return;
      var m = /^([A-Z][^:\n]{3,70}):\s+([\s\S]+)$/.exec(para);
      if (m && i > 0) secs.push({ h: m[1].trim(), t: m[2].trim() }); else if (!overview) overview = para; else secs.push({ h: '', t: para });
    });
    return { overview: overview, secs: secs, steps: steps };
  }
  function isCoachName(w) { return /^(savannah|sav|coach|the coach)\b/i.test(String(w || '').trim()); }
  function firstSentence(t) { t = String(t || ''); var m = /^(.{20,260}?[.!?])(\s|$)/.exec(t); if (m) return m[1]; return t.length > 240 ? t.slice(0, 240).replace(/\s+\S*$/, '') + '…' : t; }
  function summaryView(c, key, rec, onEdit) {
    var R = readSummary(rec.summary), first = (c.full_name || 'them').replace(/^Example:\s*/i, '').split(' ')[0];
    var mine = R.steps.filter(function (x) { return isCoachName(x.who); }), theirs = R.steps.filter(function (x) { return !isCoachName(x.who); });
    var box = h('div', { class: 'ad-sum' });
    box.appendChild(h('div', { class: 'ad-sum-top' }, [h('b', { text: rec._first ? 'Call summary' : 'Session summary' }), rec.zoom ? h('span', { class: 'ad-conn on', text: '✓ From Zoom' }) : null, rec._first ? null : h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Edit ✎', onclick: onEdit })]));
    if (R.secs.length || R.steps.length) {
      var kp = h('div', { class: 'ad-sum-kp' }, [h('p', { class: 'ad-bk', text: 'Key points' })]);
      kp.appendChild(h('ul', null, R.secs.filter(function (x) { return x.h; }).slice(0, 8).map(function (x) { return h('li', null, [h('b', { text: x.h + ': ' }), firstSentence(x.t)]); })));
      box.appendChild(kp);
    }
    if (mine.length) box.appendChild(h('div', { class: 'ad-sum-acts mine' }, [h('p', { class: 'ad-bk', text: rec._first ? 'Your actions from that call' : '🔁 Your actions (on your close-the-loop list)' }), h('ul', null, mine.map(function (x) { return h('li', { text: x.text }); }))]));
    if (theirs.length) box.appendChild(h('div', { class: 'ad-sum-acts' }, [h('p', { class: 'ad-bk', text: first + '’s next steps' }), h('ul', null, theirs.map(function (x) { return h('li', { text: x.text }); }))]));
    // email them their recap (design #11): Sav checks every line before it goes
    if (!c.is_admin && !rec._first) {
      var rb = h('div', { class: 'ad-recap' });
      var sentAt = rec.recapAt;
      var openR = function () {
        rb.innerHTML = '';
        var mk = function (label, lines, ph) { var t = h('textarea', { class: 'bt-in ad-ta', rows: String(Math.max(4, lines.length * 2 + 1)), placeholder: ph, 'aria-label': label }); t.value = lines.join('\n'); return [h('label', { class: 'ad-field' }, [label + ' (one per line)', t]), t]; };
        var P = mk('Your big takeaways', R.secs.filter(function (x) { return x.h; }).slice(0, 4).map(function (x) { return firstSentence(x.t); }), 'What you want them to hold on to');
        var T = mk('Before our next call', theirs.map(function (x) { return x.text; }), 'Their next steps');
        var K = mk('Your coach will…', mine.map(function (x) { return x.text; }), 'What you’re doing for them');
        var msg = h('p', { class: 'ad-muted', role: 'status' });
        var lines = function (t) { return t.value.split('\n').map(function (x) { return x.replace(/^\s*[•\-*]\s*/, '').trim(); }).filter(Boolean); };
        var send = function (test) {
          msg.textContent = test ? 'Sending you a test…' : 'Sending to ' + first + '…';
          if (isPlay()) { msg.textContent = 'Playground: nothing actually sends. On the live app this emails ' + (test ? 'you' : first) + ' the recap.'; if (!test) { var all0 = Object.assign({}, coach(c).sessions || {}); all0[key] = Object.assign({}, all0[key] || {}, { recapAt: Date.now() }); saveCoach(c, { sessions: all0 }, false); } return; }
          sb.auth.getSession().then(function (r) { var tok = r.data && r.data.session && r.data.session.access_token;
            return fetch('/.netlify/functions/send-recap', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ to: c.id, n: rec._n || 1, points: lines(P[1]), todo: lines(T[1]), coach: lines(K[1]), test: !!test }) }); })
            .then(function (x) { return x.json(); }).then(function (d) {
              if (!d.ok) { msg.textContent = d.error || 'Couldn’t send it.'; return; }
              msg.textContent = test ? '✓ Test sent to ' + d.to : '✓ Sent to ' + first + ' (' + d.to + ')';
              if (!test) { var all = Object.assign({}, coach(c).sessions || {}); all[key] = Object.assign({}, all[key] || {}, { recapAt: Date.now() }); saveCoach(c, { sessions: all }, false); }
            }).catch(function () { msg.textContent = 'Couldn’t reach the email service just now.'; });
        };
        // the summary talks about them ("Tyler shared…"); ask AI to turn it into "you" takeaways, if it's switched on
        if (!isPlay() && (window.BT_CONFIG || {}).aiEnabled !== false) {
          var was = [P[1].value, T[1].value, K[1].value]; [P, T, K].forEach(function (x) { x[1].disabled = true; }); P[1].value = 'Writing it in your voice…';
          sb.auth.getSession().then(function (r) { var tok = r.data && r.data.session && r.data.session.access_token;
            return fetch('/.netlify/functions/ai', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ json: true, prompt: 'This is the Zoom AI summary of a 1:1 coaching call between Savannah (the coach) and her client ' + first + '. Write 3 or 4 short takeaways for the session recap email Savannah will send ' + first + '. Write to them directly ("you"), in Savannah\'s warm, direct, Australian voice. Each under 30 words. Only coaching insights from the call: leave out anything about health, diagnoses, therapy, sex, family or trauma. Also rewrite their next steps (to do, written to them as "you") and Savannah\'s own actions (what she\'ll do, written to them, e.g. "Send you…", "Fix…"), keeping the meaning, short and plain. Reply as JSON: {"points": [], "todo": [], "coach": []}.\n\nTHEIR NEXT STEPS:\n' + was[1] + '\n\nSAVANNAH\'S ACTIONS:\n' + was[2] + '\n\nSUMMARY:\n' + String(rec.summary || '').slice(0, 12000) }) }); })
            .then(function (x) { return x.json(); }).then(function (d) { var J = (d && d.json) || {}; [[P, J.points, 0], [T, J.todo, 1], [K, J.coach, 2]].forEach(function (z) { z[0][1].disabled = false; z[0][1].value = Array.isArray(z[1]) && z[1].length ? z[1].join('\n') : was[z[2]]; }); })
            .catch(function () { [P, T, K].forEach(function (x, i) { x[1].disabled = false; x[1].value = was[i]; }); });
        }
        rb.appendChild(h('div', { class: 'ad-recap-ed' }, [h('b', { text: '✉️ Recap email for ' + first }), h('p', { class: 'ad-muted', text: 'Check every line: this goes to ' + first + ' as written. Their next steps and your actions come straight from the summary.' }), P[0], T[0], K[0],
          h('div', { class: 'bt-row' }, [h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Send to ' + first, onclick: function () { send(false); } }), h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Send me a test', onclick: function () { send(true); } }), h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Close', onclick: drawR })]), msg]));
      };
      var drawR = function () { rb.innerHTML = ''; rb.appendChild(h('div', { class: 'bt-row' }, [h('button', { class: 'bt-btn sm', type: 'button', text: '✉️ Email ' + first + ' their recap', onclick: openR }), sentAt ? h('span', { class: 'ad-conn on', text: '✓ Recap sent ' + new Date(sentAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) }) : null])); };
      drawR(); box.appendChild(rb);
    }
    var full = h('details', { class: 'ad-sum-full' }, [h('summary', { text: 'Read the whole summary' })]);
    if (R.overview) full.appendChild(h('p', { text: R.overview }));
    R.secs.forEach(function (x) { if (x.h) full.appendChild(h('h4', { text: x.h })); full.appendChild(h('p', { text: x.t })); });
    box.appendChild(full);
    return box;
  }

  /* ---------- Close the loop: Sav's to-dos for each client, from session summaries (or added by hand) ---------- */
  function loopYmd(t) { var d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function loopUrgent(text) { return /\b(fix|broken|urgent|asap|today|error|not working|wrong|bug|missing)\b/i.test(text); }
  // things the dashboard can see for itself, so they tick off on their own
  var SHIPPED = [
    { re: /(journal|note).{0,40}(section|lesson|becoming|book)|free.?range journal/i, why: 'Notes section added to every lesson, Home and the Becoming Book (5 Nov)' },
    { re: /time ?zone|time difference/i, why: 'Call times and reminder emails now show their time and yours (5 Nov)' }
  ];
  function loopDoneBy(c, l) {
    var t = l.text, unl = (S.settings.unlocks || {})[c.id], m = /unlock\s+week\s*(\d+)/i.exec(t);
    if (m) return (unl === 'all' || Number(unl) >= Number(m[1])) ? 'Week ' + (Number(m[1]) + 1) + ' is unlocked for them' : '';
    if (/(agreement|contract)/i.test(t) && /send|sign|set ?up/i.test(t)) { var k = (S.contracts || {})[c.id]; return k && (k.status === 'sent' || k.status === 'signed') ? 'Their agreement has been ' + k.status : ''; }
    if (/welcome email/i.test(t)) return welcomeSentAt(c) ? 'Welcome email sent' : '';
    if (/\bbook\b.{0,30}(session|call)|schedule.{0,20}(session|call)/i.test(t)) return sessionPlan(c).fut.length ? 'Their next call is booked' : '';
    for (var i = 0; i < SHIPPED.length; i++) if (SHIPPED[i].re.test(t)) return SHIPPED[i].why;
    return '';
  }
  function loopsOf(c) { return (coach(c).loops || []).slice(); }
  // bring Sav's action items in from every session summary (once per session, so deleting one keeps it deleted)
  function syncLoops(c) {
    var co = coach(c), seen = Object.assign({}, co.loopSrc || {}), loops = loopsOf(c), ses = co.sessions || {}, ch = false, plan = sessionPlan(c), nxt = plan.fut[0];
    Object.keys(ses).forEach(function (k) {
      var rec = ses[k]; if (!rec || !rec.summary || seen[k]) return;
      var at = rec.at ? new Date(rec.at).getTime() : Date.now();
      readSummary(rec.summary).steps.filter(function (x) { return isCoachName(x.who); }).forEach(function (x, i) {
        var due = nxt ? loopYmd(new Date(nxt.start).getTime() - 864e5) : loopYmd(Math.max(Date.now(), at) + 3 * 864e5);
        loops.push({ id: k.slice(0, 12) + '-' + i, text: x.text, src: k, at: at, due: due, urg: loopUrgent(x.text) ? 'high' : 'normal' });
      });
      seen[k] = Date.now(); ch = true;
    });
    loops.forEach(function (l) { if (!l.done) { var why = loopDoneBy(c, l); if (why) { l.done = Date.now(); l.auto = why; ch = true; } } });
    if (ch) { co.loops = loops; co.loopSrc = seen; saveCoach(c, { loops: loops, loopSrc: seen }, false); }
    return loops;
  }
  function loopRank(l) { var today = loopYmd(Date.now()); return (l.done ? 3 : l.due && l.due < today ? 0 : l.urg === 'high' ? 1 : 2) * 1e13 + (l.due ? new Date(l.due).getTime() : 9e12); }
  function loopRow(l, onSave, onDel, who) {
    var today = loopYmd(Date.now()), late = !l.done && l.due && l.due < today, soon = !l.done && l.due && !late && (new Date(l.due) - new Date(today)) / 864e5 <= 2;
    var tick = h('input', { type: 'checkbox', 'aria-label': 'Done: ' + l.text, checked: l.done ? 'checked' : null, onchange: function () { l.done = tick.checked ? Date.now() : null; if (!tick.checked) l.auto = ''; onSave(); } });
    var due = h('input', { class: 'bt-in sm ad-loop-due', type: 'date', value: l.due || '', 'aria-label': 'Due date', onchange: function () { l.due = due.value; onSave(); } });
    var urg = h('select', { class: 'bt-in sm ad-loop-urg', 'aria-label': 'Urgency', onchange: function () { l.urg = urg.value; onSave(); } }, [['high', '🔥 Urgent'], ['normal', 'Normal'], ['low', 'Whenever']].map(function (o) { return h('option', { value: o[0], text: o[1], selected: (l.urg || 'normal') === o[0] ? 'selected' : null }); }));
    var del = h('button', { class: 'ad-loop-x', type: 'button', 'aria-label': 'Remove', text: '✕', onclick: function () { if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Remove?'; return; } onDel(); } });
    return h('li', { class: 'ad-loop' + (l.done ? ' done' : '') + (late ? ' late' : soon ? ' soon' : '') + (l.urg === 'high' ? ' hot' : '') }, [
      h('label', { class: 'ad-loop-t' }, [tick, h('span', null, [who ? h('b', { class: 'ad-loop-who', text: who + ' · ' }) : null, l.text])]),
      h('div', { class: 'ad-loop-m' }, l.done ? [h('span', { class: 'ad-loop-ok', text: '✓ Done ' + new Date(l.done).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) + (l.auto ? ' · ticked for you: ' + l.auto : '') })]
        : [late ? h('span', { class: 'ad-loop-flag late', text: 'Overdue' }) : soon ? h('span', { class: 'ad-loop-flag soon', text: 'Due soon' }) : null, due, urg, l.src ? h('span', { class: 'ad-muted', text: 'from a session · ' + new Date(l.at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) }) : null]),
      del
    ]);
  }
  function loopsCard(c) {
    var loops = syncLoops(c).sort(function (a, b) { return loopRank(a) - loopRank(b); }), first = (c.full_name || 'them').replace(/^Example:\s*/i, '').split(' ')[0];
    var save = function () { saveCoach(c, { loops: loops }); };
    var open = loops.filter(function (l) { return !l.done; }).length;
    var add = h('input', { class: 'bt-in sm', placeholder: 'Add something you need to do for ' + first + '…', 'aria-label': 'New to-do' });
    var addDue = h('input', { class: 'bt-in sm ad-loop-due', type: 'date', 'aria-label': 'Due date' });
    var go = function () { var v = add.value.trim(); if (!v) return; loops.push({ id: String(Date.now()), text: v, at: Date.now(), due: addDue.value || '', urg: loopUrgent(v) ? 'high' : 'normal' }); save(); };
    add.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    return h('div', { class: 'ad-card ad-loops' }, [
      h('div', { class: 'ad-ct-top' }, [h('h3', { class: 'ad-h3', text: '🔁 Close the loop' }), h('span', { class: 'ad-ct-st ' + (open ? 'draft' : 'signed'), text: open ? open + ' to do' : 'All done ✓' })]),
      h('p', { class: 'ad-muted', text: 'Your action items from their session summaries land here, with a date before your next call. Things the dashboard can see (a week unlocked, an agreement sent, an app fix) tick off by themselves.' }),
      loops.length ? h('ul', { class: 'ad-loop-l' }, loops.map(function (l) { return loopRow(l, save, function () { loops = loops.filter(function (x) { return x !== l; }); save(); }); })) : h('p', { class: 'ad-muted', text: 'Nothing to close yet.' }),
      h('div', { class: 'ad-loop-add' }, [add, addDue, h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Add', onclick: go })])
    ]);
  }
  // every client's open loops in one list, plus Sav's own to-dos (app_settings 'coachTodos')
  // Sav's own to-dos to start with (asked for 5 Nov 2026); once she changes the list it's saved and these are just history
  var COACH_TODOS_START = [
    { id: 'ect-page', text: 'Finish the ECT landing page (before Tyler and Shannon reach Week 5)', at: 1793836800000, due: '2026-11-20', urg: 'high' },
    { id: 'lp-1to1-group', text: 'Make landing pages for 1:1 and group, and link them to the ECT page', at: 1793836800000, due: '2026-11-27', urg: 'normal' },
    { id: 'group-calls', text: 'Sort out the group calls, then approve the group call reminder emails (draft #10)', at: 1793836800000, due: '', urg: 'normal' }
  ];
  function openLoopCount() { var n = 0; (S.clients || []).forEach(function (c) { if (!c.is_admin) n += (coach(c).loops || []).filter(function (l) { return !l.done; }).length; }); return n + (coach(coachRec()).todos || COACH_TODOS_START).filter(function (l) { return !l.done; }).length; }
  function allLoopsCard() {
    var meC = coachRec(), rows = [], todos = JSON.parse(JSON.stringify(coach(meC).todos || COACH_TODOS_START));
    (S.clients || []).forEach(function (c) { if (c.is_admin) return; syncLoops(c).forEach(function (l) { rows.push({ c: c, l: l }); }); });
    // kept on your own coach row (coach-only), not in app settings, which every client can read
    var saveT = function () { saveCoach(meC, { todos: todos }); };
    todos.forEach(function (l) { rows.push({ c: null, l: l }); });
    rows.sort(function (a, b) { return loopRank(a.l) - loopRank(b.l); });
    var openN = rows.filter(function (r) { return !r.l.done; }).length;
    var add = h('input', { class: 'bt-in sm', placeholder: 'Add a to-do for yourself…', 'aria-label': 'New to-do' }), addDue = h('input', { class: 'bt-in sm ad-loop-due', type: 'date', 'aria-label': 'Due date' });
    var go = function () { var v = add.value.trim(); if (!v) return; todos.push({ id: String(Date.now()), text: v, at: Date.now(), due: addDue.value || '', urg: loopUrgent(v) ? 'high' : 'normal' }); saveT(); };
    var shown = rows.filter(function (r) { return !r.l.done || Date.now() - r.l.done < 14 * 864e5; });
    return h('div', { class: 'ad-card ad-loops all' }, [
      h('div', { class: 'ad-ct-top' }, [h('h3', { class: 'ad-h3', text: '🔁 Your close-the-loop list' }), h('span', { class: 'ad-ct-st ' + (openN ? 'draft' : 'signed'), text: openN ? openN + ' to do' : 'All done ✓' })]),
      h('p', { class: 'ad-muted', text: 'Everything you said you’d do, for every client, most urgent first. Tap a name to open their page.' }),
      shown.length ? h('ul', { class: 'ad-loop-l' }, shown.map(function (r) {
        var c = r.c, l = r.l;
        var row = loopRow(l, c ? function () { saveCoach(c, { loops: coach(c).loops }); } : saveT, c ? function () { saveCoach(c, { loops: (coach(c).loops || []).filter(function (x) { return x !== l; }) }); } : function () { todos = todos.filter(function (x) { return x !== l; }); saveT(); }, c ? (c.full_name || c.email).replace(/^Example:\s*/i, '').split(' ')[0] : 'You');
        if (c) { var w = row.querySelector('.ad-loop-who'); w.classList.add('lnk'); w.addEventListener('click', function (e) { e.preventDefault(); S.tab = 'clients'; openClient(c); }); }
        return row;
      })) : h('p', { class: 'ad-muted', text: 'Nothing open. Beautiful.' }),
      h('div', { class: 'ad-loop-add' }, [add, addDue, h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Add', onclick: go })])
    ]);
  }

  /* ---------- First calls (discovery / first Zoom before the program), shown with the 1:1 sessions ---------- */
  // Sav's own "coach home" record (to-dos, first calls for people not logged in yet, email bookkeeping):
  // always her main login, so it's the same whichever of her logins she's using
  function coachRec() { var a = (S.clients || []).filter(function (x) { return x.is_admin; }); var m = a.filter(function (x) { return /colourmeneurospicy/i.test(x.email || ''); })[0] || a.filter(function (x) { return x.id === S.me; })[0] || a[0]; return { id: m ? m.id : S.me }; }
  function firstCallsOf(c) {
    var mine = coach(c).calls || {}, pend = ((coach(coachRec()).pendingCalls || {})[String(c.email || '').toLowerCase()]) || {};
    var all = Object.assign({}, pend, mine);
    return Object.keys(all).map(function (k) { return Object.assign({ key: k }, all[k]); }).filter(function (x) { return x.summary || x.transcript; }).sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
  }
  function firstCallsBlock(c) {
    var list = firstCallsOf(c); if (!list.length) return null;
    return h('div', { class: 'ad-first' }, list.map(function (x) {
      var d = new Date(x.at), row = h('details', { class: 'ad-sess-i done' }, [h('summary', null, [h('span', { class: 'ad-sess-n', text: '★' }), h('div', { class: 'ad-sess-h' }, [h('b', { text: (x.title || 'Discovery call') + ' · ' + d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) }), h('span', { class: 'ad-muted', text: 'Before the program' })]), h('span', { class: 'ad-sess-st done', text: '✓ Notes' })])]);
      row.appendChild(h('div', { class: 'ad-sess-b' }, [summaryView(c, x.key, Object.assign({ _first: true }, x), function () {})]));
      return row;
    }));
  }

  /* ---------- The belief map: Sav's back-of-house proof portfolio for one client ----------
     coach_clients.data.map (built by AI from calls, WhatsApp and the app, see client-map-background.js):
     { summary, themes[], beliefs: [{ id, text, how, strength, items: [{ type, text, quote, src: call|message|app, told, where }] }], emotions[], manual[], hidden[] } */
  var MAP_TYPES = [['memory', '🕰️', 'Memories that built it'], ['emotion', '💗', 'Emotions'], ['self', '🪞', 'What they believe about themselves'], ['proof', '🧱', 'How they prove it “true”'], ['counter', '✨', 'New proof against it'], ['concept', '🧭', 'Tools + concepts for it']];
  var SRC = { call: ['📞', 'Call'], message: ['💬', 'Message'], app: ['📱', 'In the app'] };
  // the Fierce 5 roots (same as Breaking Out of Your Box) and the Energy in Motion wheel (same as the Emotional Blueprint)
  var F5 = [['worthy', 'I’m not worthy'], ['good', 'I’m not good enough'], ['loved', 'I’m not loved'], ['safe', 'I’m not safe'], ['capable', 'I’m not capable']];
  var WHEEL = [['anger', 'Anger', '#D3302B', 'Furious Resentful Frustrated Jealous Irritated Defensive Annoyed Critical Determined Assertive Motivated Empowered Passion'],
    ['sadness', 'Sadness', '#4C7FD1', 'Despair Lonely Hopeless Isolated Down Disconnected Apathetic Unmotivated Accepting Comforted Open-hearted Gentle Compassion'],
    ['fear', 'Fear', '#6B4FB0', 'Panicked Anxious Overwhelmed Threatened Nervous Worried Unsettled Insecure Eager Curious Capable Brave Excitement'],
    ['hurt', 'Hurt', '#E890EC', 'Betrayed Rejected Abandoned Excluded Disappointed Unseen Let-down Misunderstood Letting-go Open Healing Understanding Forgiveness'],
    ['guilt', 'Guilt', '#F28C3B', 'Remorseful Regretful Self-blaming Burdened Sorry Torn Uneasy Obligated Accountable Learning At-peace Reliable Integrity'],
    ['shame', 'Shame', '#E6B820', 'Humiliated Embarrassed Worthless Exposed Inadequate Awkward Like-a-fraud Self-conscious Confident At-ease Worthy Seen Self-acceptance'],
    ['grief', 'Grief', '#5FA35A', 'Bereft Longing Empty Numb Missing Nostalgic Homesick Wistful Remembering Thankful Cherishing Appreciative Gratitude'],
    ['joy', 'Joy', '#22B3A6', 'Excited Playful Happy Proud Hopeful Free Cheerful Content Fulfilled Serene Calm Grounded Peace'],
    ['love', 'Love', '#E0457B', 'Devoted Connected Tender Intimate Valued Accepted Warm Trusting Generous Whole Self-loving Secure Unconditional-love']]
    .map(function (w) { return { id: w[0], name: w[1], col: w[2], words: w[3].split(' ').map(function (x) { return x.replace(/-/g, ' '); }) }; });
  var EMO_EXTRA = [[/lonel/, 'sadness', 'Lonely'], [/self.?doubt|doubt/, 'shame', 'Inadequate'], [/judg/, 'fear', 'Anxious'], [/reject/, 'hurt', 'Rejected'], [/misunderst/, 'hurt', 'Misunderstood'], [/overwhelm/, 'fear', 'Overwhelmed'], [/anx|worr|scared|afraid/, 'fear', 'Anxious'], [/shame/, 'shame', 'Shame'], [/grat/, 'grief', 'Gratitude'], [/angr|mad\b/, 'anger', 'Anger'], [/sad/, 'sadness', 'Sadness'], [/guilt/, 'guilt', 'Guilt'], [/fear/, 'fear', 'Fear'], [/hurt/, 'hurt', 'Hurt']];
  function emoOf(it) {
    var core = it.core && WHEEL.filter(function (w) { return w.id === it.core; })[0];
    if (core) return { core: core.id, feel: it.feel || core.name };
    var t = String(it.text || '').toLowerCase();
    for (var i = 0; i < WHEEL.length; i++) for (var j = 0; j < WHEEL[i].words.length; j++) if (new RegExp('\\b' + WHEEL[i].words[j].toLowerCase()).test(t)) return { core: WHEEL[i].id, feel: WHEEL[i].words[j] };
    for (var k = 0; k < EMO_EXTRA.length; k++) if (EMO_EXTRA[k][0].test(t)) return { core: EMO_EXTRA[k][1], feel: EMO_EXTRA[k][2] };
    for (var n = 0; n < WHEEL.length; n++) if (t.indexOf(WHEEL[n].id) >= 0) return { core: WHEEL[n].id, feel: WHEEL[n].name };
    return { core: 'other', feel: it.text };
  }
  function rootOf(b) {
    if (b.root && F5.some(function (f) { return f[0] === b.root; })) return b.root;
    var t = String(b.text || '').toLowerCase();
    if (/worth|deserv/.test(t)) return 'worthy';
    if (/safe|judg|danger|trust|attack/.test(t)) return 'safe';
    if (/lov|belong|too much|different|reject|alone|leave|unwanted/.test(t)) return 'loved';
    if (/lazy|can.?t|capable|fail|mess|stupid|competen|useless|waste/.test(t)) return 'capable';
    return 'good';
  }
  function mapKey(b, it) { return (b.id || b.text) + '|' + String(it.text || '').slice(0, 60); }
  function mapOf(c) {
    var m = coach(c).map; if (!m || !m.beliefs) return null;
    var hidden = {}; (m.hidden || []).forEach(function (k) { hidden[k] = 1; });
    var bs = m.beliefs.map(function (b) {
      var items = (b.items || []).filter(function (it) { return !hidden[mapKey(b, it)]; });
      (m.manual || []).forEach(function (it) { if (it.belief === b.text && !hidden[mapKey(b, it)]) items.push(it); });
      return Object.assign({}, b, { items: items });
    });
    (m.manual || []).filter(function (it) { return it.newBelief; }).forEach(function (nb) { if (!bs.some(function (b) { return b.text === nb.belief; })) bs.push({ id: 'm' + nb.at, text: nb.belief, how: '', strength: 3, items: [], manual: true }); });
    return Object.assign({}, m, { beliefs: bs });
  }
  // emotions view: the wheel's core emotions as the blanket, tap one to open the feelings we found for them under it
  function emoView(m, ui, vis) {
    var found = {}, list = [];
    var add = function (it, b) {
      if (!vis(it)) return; var k = String(it.text || '').toLowerCase().trim(); if (!k) return;
      var e = found[k]; if (!e) { var eo = emoOf(it); e = found[k] = { text: it.text, quote: it.quote || '', src: it.src, where: it.where || '', core: eo.core, feel: eo.feel, beliefs: [] }; list.push(e); }
      if (b && e.beliefs.indexOf(b) < 0) e.beliefs.push(b);
    };
    m.beliefs.forEach(function (b) { (b.items || []).forEach(function (it) { if (it.type === 'emotion') add(it, b); }); });
    (m.emotions || []).forEach(function (it) { add(it, null); });
    var cores = WHEEL.concat([{ id: 'other', name: 'Not on the wheel', col: '#9A8A87', words: [] }]);
    var wrap = h('div', { class: 'ad-emo' });
    wrap.appendChild(h('div', { class: 'ad-emo-cores' }, cores.map(function (w) {
      var n = list.filter(function (e) { return e.core === w.id; }).length, on = ui.core === w.id;
      if (w.id === 'other' && !n) return null;
      return h('button', { class: 'ad-emo-c' + (on ? ' on' : '') + (n ? '' : ' none'), type: 'button', style: '--c:' + w.col, disabled: n ? null : true, 'aria-expanded': on ? 'true' : 'false', onclick: function () { ui.core = on ? null : w.id; page(); } },
        [h('span', { class: 'ad-emo-dot', 'aria-hidden': 'true' }), h('b', { text: w.name }), h('span', { text: n ? String(n) : '·' })]);
    })));
    if (!list.length) wrap.appendChild(h('p', { class: 'ad-muted', text: ui.told ? 'No emotions they’ve told you directly yet.' : 'No emotions on the map yet.' }));
    var w = cores.filter(function (x) { return x.id === ui.core; })[0];
    if (w) {
      var mine = list.filter(function (e) { return e.core === w.id; }), feels = [];
      mine.forEach(function (e) { if (feels.indexOf(e.feel) < 0) feels.push(e.feel); });
      var box = h('div', { class: 'ad-emo-open', style: '--c:' + w.col });
      box.appendChild(h('div', { class: 'ad-emo-hd' }, [h('b', { text: w.name }), w.words.length ? h('span', { class: 'ad-muted', text: ' · on the wheel: ' + w.words.slice(0, 8).join(', ') + '…' }) : null]));
      feels.forEach(function (f) {
        box.appendChild(h('section', { class: 'ad-emo-f' }, [h('h4', { text: f }), h('ul', null, mine.filter(function (e) { return e.feel === f; }).map(function (e) {
          var sc = SRC[e.src] || SRC.app;
          return h('li', { class: 'ad-mind-i ' + (e.src !== 'app' ? 'told' : 'app') }, [h('span', { class: 'ad-mind-it', text: e.text }), e.quote ? h('q', { text: e.quote }) : null,
            h('span', { class: 'ad-mind-src' }, [sc[0] + ' ' + sc[1] + (e.where ? ' · ' + e.where : '')]),
            e.beliefs.length ? h('span', { class: 'ad-emo-ln' }, ['Tied to: '].concat(e.beliefs.map(function (b) { return h('button', { class: 'ad-linkbtn', type: 'button', text: '“' + b.text + '”', onclick: function () { ui.view = 'beliefs'; ui.root = rootOf(b); ui.open = b.id; page(); } }); }))) : null]);
        }))]));
      });
      wrap.appendChild(box);
    }
    return wrap;
  }
  function mapCard(c, all) {
    var first = (c.full_name || 'them').replace(/^Example:\s*/i, '').split(' ')[0], co = coach(c), m = mapOf(c), job = co.mapJob || {};
    S.mapUi = S.mapUi || {}; var ui = S.mapUi[c.id] = S.mapUi[c.id] || { open: null, told: false };
    var card = h('div', { class: 'ad-card ad-map' });
    var working = S.mapWorking && S.mapWorking[c.id];
    var build = function () {
      S.mapWorking = S.mapWorking || {}; S.mapWorking[c.id] = true; page();
      if (isPlay()) { setTimeout(function () { S.mapWorking[c.id] = false; if (/tyler/i.test(c.full_name || '') && window.BT_TYLER_MAP) saveCoach(c, { map: Object.assign({}, window.BT_TYLER_MAP, { manual: (co.map || {}).manual || [], hidden: (co.map || {}).hidden || [] }), mapJob: { state: 'done', at: new Date().toISOString() } }); else { page(); toastA('Playground: only Tyler has an example map. On the live app this builds from ' + first + '’s real calls, messages and app answers.'); } }, 2200); return; }
      var t0 = new Date().toISOString();
      sb.auth.getSession().then(function (r) { var tok = r.data && r.data.session && r.data.session.access_token;
        return fetch('/.netlify/functions/client-map-background', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ clientId: c.id }) }); })
        .then(function () { var n = 0; (function poll() { n++; if (n > 45) { S.mapWorking[c.id] = false; toastA('Still building. Refresh in a minute to see it.'); page(); return; }
          setTimeout(function () { sb.from('coach_clients').select('data').eq('client_id', c.id).maybeSingle().then(function (r) { var d = r.data && r.data.data, j = d && d.mapJob;
            if (j && j.at && j.at >= t0) { S.coach[c.id] = d; S.mapWorking[c.id] = false; toastA(j.state === 'done' ? first + '’s map is ready ✨' : 'The map didn’t build: ' + (j.error || 'try again')); page(); return; } poll(); }); }, 6000); })(); })
        .catch(function () { S.mapWorking[c.id] = false; page(); toastA('Couldn’t start the map just now.'); });
    };
    // WhatsApp: export the chat (without media) and upload the .txt
    var waIn = h('input', { type: 'file', accept: '.txt,text/plain', class: 'bt-file', id: 'wa-' + c.id, onchange: function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var rd = new FileReader(); rd.onload = function () { var txt = String(rd.result || ''); var lines = txt.split(/\n/).length;
        var wa = (co.wa || []).concat([{ at: new Date().toISOString(), name: f.name, lines: lines, text: txt.slice(-150000) }]).slice(-6);
        saveCoach(c, { wa: wa }); toastA('Imported ' + lines + ' lines from WhatsApp. Tap “Update the map” to add what’s new.'); }; rd.readAsText(f);
    } });
    var newer = (function () { var t = m && m.made ? Date.parse(m.made) : 0, n = 0; Object.keys(co.sessions || {}).forEach(function (k) { var x = co.sessions[k]; if (x && x.summary && Date.parse(x.at || 0) > t) n++; }); (co.wa || []).forEach(function (x) { if (Date.parse(x.at) > t) n++; }); firstCallsOf(c).forEach(function (x) { if ((x.zoom || 0) > t) n++; }); return n; })();
    card.appendChild(h('div', { class: 'ad-ct-top' }, [h('h3', { class: 'ad-h3', text: '🧠 ' + first + '’s belief map' }),
      h('div', { class: 'ad-map-acts' }, [
        h('label', { class: 'bt-btn ghost sm', for: 'wa-' + c.id, title: 'In WhatsApp: open their chat → tap their name → Export chat → Without media. Upload the .txt here (unzip it first if it comes as a .zip).' }, ['💬 Import WhatsApp chat', waIn]),
        h('button', { class: 'bt-btn sm ' + (m ? 'ghost' : 'lime'), type: 'button', disabled: working ? true : null, text: working ? 'Building… (a minute or two)' : m ? (newer ? '↻ Update the map · ' + newer + ' new' : '↻ Update the map') : '✨ Build the map', onclick: build })])]));
    if (!m) { card.appendChild(h('p', { class: 'ad-muted', text: 'Builds a map of ' + first + '’s key limiting beliefs from their calls with you (discovery call + every session), any WhatsApp chats you import, and everything they’ve written in the app. Each belief links the memories, emotions and proof that built it, and the new proof against it.' })); return card; }
    card.appendChild(h('p', { class: 'ad-map-sum', text: m.summary || '' }));
    if ((m.themes || []).length) card.appendChild(h('div', { class: 'ad-chips' }, m.themes.map(function (t) { return h('span', { class: 'ad-chip', text: t }); })));
    // the switch: everything, or only what they've told you
    var sw = h('div', { class: 'ad-map-sw', role: 'radiogroup', 'aria-label': 'Show' }, [[false, 'Everything'], [true, '📞💬 Only what they told me']].map(function (o) {
      return h('button', { class: 'ad-map-swb' + (ui.told === o[0] ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': ui.told === o[0] ? 'true' : 'false', text: o[1], onclick: function () { ui.told = o[0]; page(); } });
    }));
    card.appendChild(sw);
    var vis = function (it) { return !ui.told || it.told || it.src === 'call' || it.src === 'message'; };
    // how to look at it: by belief (Fierce 5 roots, then the beliefs we found under each) or by emotion (the wheel's core emotions, then the ones we found)
    ui.view = ui.view || 'beliefs';
    card.appendChild(h('div', { class: 'ad-map-view', role: 'tablist', 'aria-label': 'Look by' }, [['beliefs', '🧱 Limiting beliefs'], ['emotions', '💗 Emotions']].map(function (o) {
      var on = ui.view === o[0];
      return h('button', { class: 'ad-map-vb' + (on ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': on ? 'true' : 'false', text: o[1], onclick: function () { ui.view = o[0]; page(); } });
    })));
    var beliefBtn = function (b) {
      var n = (b.items || []).filter(vis).length, on = ui.open === b.id;
      return h('button', { class: 'ad-map-b' + (on ? ' on' : ''), type: 'button', 'aria-expanded': on ? 'true' : 'false', onclick: function () { ui.open = on ? null : b.id; page(); } }, [h('span', { class: 'ad-map-bt', text: '“' + b.text + '”' }), h('span', { class: 'ad-map-bn', text: n + ' linked' + (b.strength ? ' · ' + '●'.repeat(Math.min(5, b.strength)) : '') })]);
    };
    if (ui.view === 'emotions') { card.appendChild(emoView(m, ui, vis)); }
    else {
      // the Fierce 5 as the blanket: tap one to open the beliefs we found under it
      card.appendChild(h('div', { class: 'ad-f5' }, F5.map(function (f) {
        var bs = m.beliefs.filter(function (x) { return rootOf(x) === f[0]; }), on = ui.root === f[0];
        return h('button', { class: 'ad-f5-b' + (on ? ' on' : '') + (bs.length ? '' : ' none'), type: 'button', 'aria-expanded': on ? 'true' : 'false', disabled: bs.length ? null : true,
          onclick: function () { ui.root = on ? null : f[0]; if (!on && bs.length === 1) ui.open = bs[0].id; page(); } }, [h('b', { text: f[1] }), h('span', { text: bs.length ? bs.length + ' found' : 'nothing yet' })]);
      })));
      if (ui.root) card.appendChild(h('div', { class: 'ad-map-bs ad-map-sub' }, m.beliefs.filter(function (x) { return rootOf(x) === ui.root; }).map(beliefBtn)));
    }
    var b = ui.view === 'beliefs' && ui.root ? m.beliefs.filter(function (x) { return x.id === ui.open && rootOf(x) === ui.root; })[0] : null;
    if (b) {
      var save = function (patch) { var mm = Object.assign({}, co.map || {}); Object.keys(patch).forEach(function (k) { mm[k] = patch[k]; }); saveCoach(c, { map: mm }); };
      var mind = h('div', { class: 'ad-mind' });
      mind.appendChild(h('div', { class: 'ad-mind-c' }, [h('span', { class: 'ad-mind-k', text: 'Limiting belief' }), h('b', { text: '“' + b.text + '”' }), b.how ? h('p', { text: b.how }) : null]));
      var br = h('div', { class: 'ad-mind-br' });
      MAP_TYPES.forEach(function (T, ti) {
        var its = (b.items || []).filter(function (it) { return it.type === T[0] && vis(it); });
        if (!its.length && T[0] === 'concept') return;
        br.appendChild(h('section', { class: 'ad-mind-g t-' + T[0], style: '--d:' + (ti * 0.07) + 's' }, [h('h4', null, [h('span', { 'aria-hidden': 'true', text: T[1] + ' ' }), T[2], h('span', { class: 'ad-muted', text: ' ' + its.length })]),
          its.length ? h('ul', null, its.map(function (it) {
            var sc = SRC[it.src] || SRC.app, x = h('button', { class: 'ad-mind-x', type: 'button', 'aria-label': 'Remove from the map', text: '✕', onclick: function () { if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = 'Remove?'; return; } save({ hidden: ((co.map || {}).hidden || []).concat([mapKey(b, it)]) }); } });
            return h('li', { class: 'ad-mind-i ' + (it.told || it.src !== 'app' ? 'told' : 'app') }, [h('span', { class: 'ad-mind-it', text: it.text }), it.quote ? h('q', { text: it.quote }) : null, h('span', { class: 'ad-mind-src' }, [sc[0] + ' ' + sc[1] + (it.where ? ' · ' + it.where : '') + (it.byYou ? ' · added by you' : '')]), x]);
          })) : h('p', { class: 'ad-muted', text: ui.told ? 'Nothing they’ve told you directly yet.' : 'Nothing yet.' })]));
      });
      mind.appendChild(br);
      // add something by hand
      var tSel = h('select', { class: 'bt-in sm', 'aria-label': 'Type' }, MAP_TYPES.map(function (T) { return h('option', { value: T[0], text: T[1] + ' ' + T[2] }); }));
      var sSel = h('select', { class: 'bt-in sm', 'aria-label': 'Where it came from' }, [['call', '📞 A call'], ['message', '💬 A message'], ['app', '📱 The app']].map(function (o) { return h('option', { value: o[0], text: o[1] }); }));
      var tx = h('input', { class: 'bt-in sm', placeholder: 'Add a memory, emotion, proof… in their words if you can', 'aria-label': 'What to add' });
      mind.appendChild(h('div', { class: 'ad-mind-add' }, [tSel, tx, sSel, h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Add', onclick: function () { var v = tx.value.trim(); if (!v) return; save({ manual: ((co.map || {}).manual || []).concat([{ belief: b.text, type: tSel.value, text: v, quote: '', src: sSel.value, told: sSel.value !== 'app', where: 'Added by you · ' + new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }), byYou: true, at: Date.now() }]) }); } })]));
      card.appendChild(mind);
    }
    var nb = h('input', { class: 'bt-in sm', placeholder: 'Add a limiting belief you’ve spotted…', 'aria-label': 'New belief' });
    card.appendChild(h('div', { class: 'ad-mind-add nb' }, [nb, h('button', { class: 'bt-btn ghost sm', type: 'button', text: '+ Belief', onclick: function () { var v = nb.value.trim(); if (!v) return; var mm = Object.assign({}, co.map || {}); mm.manual = (mm.manual || []).concat([{ newBelief: true, belief: v, at: Date.now() }]); saveCoach(c, { map: mm }); } })]));
    card.appendChild(h('p', { class: 'ad-muted ad-map-foot', text: 'Built ' + new Date(m.made || Date.now()).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) + ' from ' + ((m.sources || []).length || 'your') + ' sources' + ((co.wa || []).length ? ' · ' + co.wa.length + ' WhatsApp import' + (co.wa.length === 1 ? '' : 's') : '') + '. Anything you remove or add stays that way when you update it.' }));
    return card;
  }
  // 1:1 sessions: slots filled from the calendar, with Zoom summary / transcript / Drive link / notes
  function sessionsCard(c) {
    var p = sessionPlan(c), notes = coach(c).sessions || {}, first = (c.full_name || c.email).replace(/^Example:\s*/i, '').split(' ')[0];
    var card = h('div', { class: 'ad-card ad-sess' }, [h('div', { class: 'ad-ct-top' }, [h('h3', { class: 'ad-h3', text: '1:1 sessions' }), h('span', { class: 'ad-ct-st ' + (p.left ? 'draft' : 'signed'), text: p.slots.filter(function (s) { return s.ev; }).length + ' of ' + p.total + ' booked' })])]);
    var alert = bookingAlert(c); if (alert) card.appendChild(h('p', { class: 'ad-sess-alert', text: '⚠ ' + alert }));
    if (S.cal && !S.cal.loading && !S.cal.setup) { pullZoom(c, p.slots); var zl = zoomLine(c, p.slots); if (zl) card.appendChild(zl); }
    if (S.cal && S.cal.setup) card.appendChild(h('p', { class: 'ad-muted', text: 'Connect your Google Calendar and these fill in by themselves as sessions appear (ask Claude for the setup).' }));
    var mInp = h('input', { class: 'bt-in sm', placeholder: 'e.g. their email or “Anna”', value: (coach(c).cal || {}).match || '' });
    var tInp = h('input', { class: 'bt-in sm', type: 'number', min: '0', value: coach(c).sessionsTotal || '', placeholder: String(sessionsTotal(c)) });
    // what she sees in her profile: call times, Zoom link, booked dates (dates sync from your calendar)
    var k0 = (S.contracts || {})[c.id], terms0 = (k0 && k0.terms) || {}, call0 = terms0.call || {};
    var zIn = h('input', { class: 'bt-in sm', type: 'url', placeholder: 'https://zoom.us/j/…', value: call0.zoom || '' }), tIn2 = h('input', { class: 'bt-in sm', placeholder: 'e.g. Tuesdays at 10am (your time)', value: call0.times || '' });
    function saveCall(patch, quiet) {
      var k = (S.contracts || {})[c.id] || { user_id: c.id, status: 'draft', terms: {} }, t = Object.assign({}, k.terms || {}); t.call = Object.assign({}, t.call || {}, patch);
      var row = { user_id: c.id, terms: t, status: k.status || 'draft', updated_at: new Date().toISOString() };
      return sb.from('contracts').upsert(row).then(function (r) { if (r.error) return; S.contracts[c.id] = Object.assign({}, k, row); if (!quiet) page(); });
    }
    // booked dates + each one's own Zoom link (from the calendar invite) copy across to their app
    var upISO = p.fut.map(function (e) { return e.start; }), upS = p.fut.map(function (e) { return { start: e.start, end: e.end || null, zoom: e.zoom || '' }; });
    if (S.cal && !S.cal.loading && !S.cal.error && !S.cal.setup && (JSON.stringify(upISO) !== JSON.stringify(call0.upcoming || []) || JSON.stringify(upS) !== JSON.stringify(call0.sessions || []))) {
      var lastZ = upS.filter(function (x) { return x.zoom; })[0];
      saveCall(Object.assign({ upcoming: upISO, sessions: upS }, !call0.zoom && lastZ ? { zoom: lastZ.zoom } : {}), true);
    }
    card.appendChild(h('div', { class: 'ad-sess-call' }, [h('b', { text: 'In ' + first + '’s profile' }), h('span', { class: 'ad-muted', text: 'Booked dates copy across from your calendar by themselves.' }),
      h('label', { class: 'ad-field' }, ['Zoom link', zIn]), h('label', { class: 'ad-field' }, ['Call times', tIn2]),
      h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Save', onclick: function (e) { saveCall({ zoom: zIn.value.trim(), times: tIn2.value.trim() }); } })]));
    card.appendChild(h('details', { class: 'ad-sess-set' }, [h('summary', { text: 'Matching + number of sessions' }), h('p', { class: 'ad-muted', text: 'Sessions are found in your calendar by ' + first + '’s email in the invite or their name in the title. If yours are named differently, type what to look for.' }),
      h('div', { class: 'ad-ct-inline' }, [mInp, tInp, h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Save', onclick: function () { saveCoach(c, { cal: { match: mInp.value.trim() }, sessionsTotal: Number(tInp.value) || 0 }); } })])]));
    var list = h('ol', { class: 'ad-sess-list' });
    p.slots.forEach(function (s) {
      var key = s.ev ? s.ev.id : 'slot' + s.n, rec = notes[key] || {}, d = s.ev ? new Date(s.ev.start) : null;
      var head = h('summary', null, [h('span', { class: 'ad-sess-n', text: String(s.n) }), h('div', { class: 'ad-sess-h' }, [h('b', { text: d ? tFmt(myTz(), d, { weekday: 'short', day: 'numeric', month: 'short' }) : 'Not booked yet' }), d && tzOf(c) ? h('span', { class: 'ad-muted', text: tFmt(tzOf(c), d, { weekday: 'short' }) + ' for ' + first }) : null]),
        h('span', { class: 'ad-sess-st ' + s.state, text: s.state === 'done' ? (rec.summary || rec.notes ? '✓ Notes' : '✓ Done') : s.state === 'booked' ? 'Booked' : 'Empty' })]);
      var row = h('details', { class: 'ad-sess-i ' + s.state }, [head]);
      if (s.ev) {
        var f = function (k, label, ph, big) { var i = big ? h('textarea', { class: 'bt-in ad-ta', placeholder: ph, 'aria-label': label }) : h('input', { class: 'bt-in', placeholder: ph, 'aria-label': label }); i.value = rec[k] || ''; i.addEventListener('change', function () { var all = Object.assign({}, coach(c).sessions || {}); all[key] = Object.assign({}, all[key] || {}, (function () { var o = {}; o[k] = i.value; o.at = s.ev.start; return o; })()); saveCoach(c, { sessions: all }, false); }); return h('label', { class: 'ad-field' }, [label, i]); };
        row.appendChild(h('div', { class: 'ad-sess-b' }, [
          h('p', { class: 'ad-muted', text: s.ev.title + (s.ev.location ? ' · ' + s.ev.location : '') }),
          rec.summary ? (function () { var holder = h('div'); var show = function () { holder.innerHTML = ''; holder.appendChild(summaryView(c, key, Object.assign({ _n: s.n }, rec), function () { holder.innerHTML = ''; var ed = f('summary', 'Zoom AI summary', 'Paste the Zoom AI meeting summary', true); ed.querySelector('textarea').rows = 18; holder.appendChild(ed); holder.appendChild(h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Done editing', onclick: function () { rec = (coach(c).sessions || {})[key] || rec; page(); } })); })); }; show(); return holder; })()
            : f('summary', 'Zoom AI summary', 'Paste the Zoom AI meeting summary', true),
          rec.video ? h('a', { class: 'bt-btn ghost sm', href: rec.video, target: '_blank', rel: 'noopener', text: '▶ Open the recording' }) : null,
          f('video', 'Recording link (Zoom or Google Drive)', 'https://zoom.us/rec/… or https://drive.google.com/…'),
          h('details', { class: 'ad-sess-tr' }, [h('summary', { text: 'Transcript' + (rec.transcript ? ' ✓' : '') }), f('transcript', 'Transcript', 'Paste the transcript', true)]),
          f('notes', 'My notes', 'Your own notes for this session', true)
        ]));
      }
      list.appendChild(row);
    });
    var fc = firstCallsBlock(c); if (fc) { card.appendChild(h('p', { class: 'ad-bk', text: 'Before the program' })); card.appendChild(fc); }
    card.appendChild(list);
    return card;
  }

  // Rep system, Human Design and DISC side by side, with her uploads and yours
  function profilesCard(c, all) {
    var one = all['cmn-1to1-dashboard'] || {}, rep = all['cmn-rep-results'], co = coach(c);
    function prof(key, label, rec) {
      var mine = co[key] || {}, img = mine.img || (rec && /^data:image/.test(rec.data || '') ? rec.data : '');
      var file = h('input', { type: 'file', accept: 'image/*', class: 'bt-file', id: 'cp-' + key + '-' + c.id, onchange: function (e) { var fl = e.target.files && e.target.files[0]; if (!fl) return; shrinkImage(fl, 1400).then(function (u) { var o = {}; o[key] = Object.assign({}, mine, { img: u }); saveCoach(c, o); }); } });
      var nt = h('textarea', { class: 'bt-in ad-ta sm', placeholder: key === 'hd' ? 'Type, strategy, authority, profile…' : 'Style, e.g. High I, S…', 'aria-label': label + ' notes' }); nt.value = mine.notes || '';
      nt.addEventListener('change', function () { var o = {}; o[key] = Object.assign({}, coach(c)[key] || {}, { notes: nt.value }); saveCoach(c, o, false); });
      return h('div', { class: 'ad-prof' }, [h('b', { text: label }),
        h('span', { class: 'ad-muted', text: rec ? (rec.type === 'sent' ? 'Sent on WhatsApp' + (rec.date ? ' · ' + rec.date : '') : rec.type === 'skip' ? 'Skipped' : 'Uploaded' + (rec.date ? ' · ' + rec.date : '')) : 'Not done yet' }),
        img ? h('button', { class: 'ad-prof-img', type: 'button', onclick: function () { fileOpen(img); } }, [h('img', { src: img, alt: label + ' screenshot' })]) : null,
        img ? fileBtns(img, (c.full_name || 'client') + ' ' + label, h) : null,
        rec && /^data:application\/pdf/.test(rec.data || '') ? h('div', { class: 'ad-prof-pdf' }, [h('span', { class: 'ad-muted', text: '📄 ' + (rec.name || label + '.pdf') }), fileBtns(rec.data, (c.full_name || 'client') + ' ' + label, h)]) : null,
        rec && mine.img && /^data:image/.test(rec.data || '') && rec.data !== img ? h('div', { class: 'ad-prof-pdf' }, [h('span', { class: 'ad-muted', text: 'The one they uploaded:' }), fileBtns(rec.data, (c.full_name || 'client') + ' ' + label, h)]) : null,
        h('label', { class: 'bt-btn ghost sm', for: 'cp-' + key + '-' + c.id }, [img ? 'Replace screenshot' : 'Add a screenshot', file]), nt]);
    }
    // compact summary: lead rep system + levels, and the two screenshots
    var sumKids = [];
    if (rep && rep.ranks) { var sc = repScores(rep.ranks); sumKids.push(h('div', { class: 'ad-pf-rep' }, [h('b', { text: sc.leads.map(function (k) { return SYS[k].name; }).join(' + ') }), h('span', { class: 'ad-pf-lv' }, sc.sorted.map(function (k) { return h('span', { class: 'ad-pf-chip', style: 'background:' + SYS[k].color + ';color:' + SYS[k].ink, text: SYS[k].name + ' ' + sc.t[k] }); }))])); }
    else sumKids.push(h('span', { class: 'ad-muted', text: 'Rep system not done yet' }));
    ['hd', 'disc'].forEach(function (k) { var rec = one[k], img = (co[k] || {}).img || (rec && /^data:image/.test(rec.data || '') ? rec.data : ''); sumKids.push(img ? h('img', { class: 'ad-pf-thumb', src: img, alt: k === 'hd' ? 'Human Design' : 'DISC' }) : h('span', { class: 'ad-pf-none', text: (k === 'hd' ? 'Human Design' : 'DISC') + ': none yet' })); });
    // always open: no drop-down, the tests are right there
    var det = h('section', { class: 'ad-card ad-profs open' }, [
      h('h3', { class: 'ad-h3', text: 'Rep system, Human Design + DISC' }),
      h('div', { class: 'ad-prof rep wide' }, [rep ? repView(rep) : h('span', { class: 'ad-muted', text: 'Rep system not done yet' })]),
      h('div', { class: 'ad-profs-g two' }, [prof('hd', 'Human Design', one.hd), prof('disc', 'DISC', one.disc)])]);
    return det;
  }

  // Coaching profile: Human Design, DISC and Rep System made sense of, plus how to coach them (written by AI, Sav can add her own take)
  var INS_TABS = [['coach', 'How to coach them'], ['hd', 'Human Design'], ['disc', 'DISC'], ['rep', 'Rep system']];
  function insightInputs(c, all) {
    var one = all['cmn-1to1-dashboard'] || {}, co = coach(c), rep = all['cmn-rep-results'], v = all['cmn-companion'] || {};
    var pick = function (k) { var mine = co[k] || {}, rec = one[k] || {}; return mine.img || (/^data:(image|application\/pdf)/.test(rec.data || '') ? rec.data : null); };
    return { clientId: c.id, name: c.full_name || '', hd: pick('hd'), disc: pick('disc'), hdNotes: (co.hd || {}).notes || '', discNotes: (co.disc || {}).notes || '',
      rep: rep && rep.ranks ? repScores(rep.ranks).t : null, north: [v.nsToward && 'Becoming: ' + v.nsToward, v.nsAway && 'Done being: ' + v.nsAway, v.intention && 'Why: ' + v.intention].filter(Boolean).join('\n') };
  }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function sv(tag, a, kids) { var e = document.createElementNS(SVGNS, tag); Object.keys(a || {}).forEach(function (k) { e.setAttribute(k, a[k]); }); (kids || []).forEach(function (k) { if (k) e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); }); return e; }
  // a simple bodygraph: the nine centres, coloured when defined
  function miniBodygraph(cen) {
    cen = cen || {};
    var col = { head: '#F1F9A6', ajna: '#B9C6F2', throat: '#C9A6E8', g: '#F7D774', heart: '#F4A6B8', spleen: '#C9A27A', sacral: '#E8735A', sp: '#E8A27A', root: '#C98A5A' };
    var shapes = {
      head: 'M100,8 L122,42 L78,42 Z', ajna: 'M78,52 L122,52 L100,86 Z', throat: 'M82,96 h36 v32 h-36 Z', g: 'M100,140 L122,162 L100,184 L78,162 Z',
      heart: 'M128,168 L150,160 L146,184 Z', spleen: 'M26,186 L54,206 L26,226 Z', sacral: 'M82,196 h36 v34 h-36 Z', sp: 'M174,186 L146,206 L174,226 Z', root: 'M82,240 h36 v30 h-36 Z' };
    var lines = [[100, 42, 100, 52], [100, 86, 100, 96], [100, 128, 100, 140], [100, 184, 100, 196], [100, 230, 100, 240], [118, 120, 136, 166], [122, 162, 136, 172], [82, 120, 40, 196], [118, 120, 160, 196], [82, 212, 54, 206], [118, 212, 146, 206], [82, 252, 40, 220], [118, 252, 160, 220], [78, 162, 40, 200], [146, 180, 158, 200]];
    var g = sv('svg', { viewBox: '0 0 200 280', class: 'gl-bg', role: 'img', 'aria-label': 'Bodygraph: ' + Object.keys(shapes).filter(function (k) { return cen[k]; }).join(', ') + ' defined' });
    lines.forEach(function (l) { g.appendChild(sv('line', { x1: l[0], y1: l[1], x2: l[2], y2: l[3], stroke: '#D9C3BE', 'stroke-width': 3, 'stroke-linecap': 'round' })); });
    Object.keys(shapes).forEach(function (k) { g.appendChild(sv('path', { d: shapes[k], fill: cen[k] ? col[k] : '#FFFFFF', stroke: '#1F1412', 'stroke-width': 2.5, 'stroke-linejoin': 'round' })); });
    return g;
  }
  function discDonut(sc) {
    var cols = { D: '#D9534F', I: '#F0C541', S: '#4CAF50', C: '#3B8FD9' }, tot = ['D', 'I', 'S', 'C'].reduce(function (a, k) { return a + (Number(sc[k]) || 0); }, 0) || 1, a0 = -Math.PI / 2;
    var g = sv('svg', { viewBox: '0 0 120 120', class: 'gl-donut', role: 'img', 'aria-label': 'DISC: ' + ['D', 'I', 'S', 'C'].map(function (k) { return k + ' ' + (sc[k] || 0) + '%'; }).join(', ') });
    ['D', 'I', 'S', 'C'].forEach(function (k) {
      var f = (Number(sc[k]) || 0) / tot; if (!f) return; var a1 = a0 + f * 2 * Math.PI, large = f > 0.5 ? 1 : 0;
      var p = function (a, r) { return (60 + r * Math.cos(a)).toFixed(2) + ',' + (60 + r * Math.sin(a)).toFixed(2); };
      g.appendChild(sv('path', { d: 'M' + p(a0, 54) + ' A54,54 0 ' + large + ' 1 ' + p(a1, 54) + ' L' + p(a1, 32) + ' A32,32 0 ' + large + ' 0 ' + p(a0, 32) + ' Z', fill: cols[k], stroke: '#FFF4EE', 'stroke-width': 2 }));
      a0 = a1;
    });
    return g;
  }
  function glanceTiles(ins, inp) {
    var gl = ins.glance || {}, sc = (ins.disc || {}).scores || {}, r = inp.rep;
    var hd = h('div', { class: 'gl-tile hd' }, [h('span', { class: 'gl-k', text: 'Human Design' }), miniBodygraph(gl.centres),
      h('b', { class: 'gl-big', text: gl.type || '—' }), h('span', { class: 'gl-sub', text: [gl.profile, gl.authority && gl.authority + ' authority', gl.strategy && 'Strategy: ' + gl.strategy].filter(Boolean).join(' · ') })]);
    var ds = h('div', { class: 'gl-tile disc' }, [h('span', { class: 'gl-k', text: 'DISC' }), h('div', { class: 'gl-donut-w' }, [sc.D != null ? discDonut(sc) : null, h('b', { class: 'gl-mid', text: gl.discTop || '' })]),
      h('div', { class: 'gl-leg' }, ['D', 'I', 'S', 'C'].map(function (k) { return h('span', { class: 'gl-l ' + k, text: k + ' ' + (sc[k] != null ? sc[k] + '%' : '–') }); }))]);
    var rp = h('div', { class: 'gl-tile rep' }, [h('span', { class: 'gl-k', text: 'Rep system' }),
      r ? h('div', { class: 'gl-bars' }, ['V', 'A', 'K', 'Ad'].map(function (k) { return h('div', { class: 'gl-bar' }, [h('div', { class: 'gl-col' }, [h('div', { class: 'gl-fill', style: 'height:' + Math.round(100 * r[k] / 20) + '%;background:' + SYS[k].color })]), h('b', { text: String(r[k]) }), h('span', { text: SYS[k].name.replace('Auditory digital', 'Aud. digital') })]); })) : h('p', { class: 'ad-muted', text: 'Not done yet' }),
      r ? h('span', { class: 'gl-sub', text: 'Leads with ' + ['V', 'A', 'K', 'Ad'].slice().sort(function (a, b) { return r[b] - r[a]; }).map(function (k) { return SYS[k].name; })[0] }) : null]);
    return h('div', { class: 'gl-tiles' }, [hd, ds, rp]);
  }
  function dialsView(dials) {
    if (!dials || !dials.length) return null;
    return h('div', { class: 'gl-dials' }, [h('b', { class: 'gl-h', text: 'Where they sit' })].concat(dials.map(function (d) {
      return h('div', { class: 'gl-dial', title: d.why || '' }, [h('div', { class: 'gl-ends' }, [h('span', { text: d.l }), h('span', { text: d.r })]),
        h('div', { class: 'gl-track' }, [h('span', { class: 'gl-dot', style: 'left:' + Math.max(3, Math.min(97, Number(d.v) || 50)) + '%' })]), d.why ? h('span', { class: 'gl-why', text: d.why }) : null]);
    })));
  }
  function flowView(f) {
    if (!f) return null;
    var col = function (k, title, cls) { return h('div', { class: 'gl-step ' + cls }, [h('b', { text: title }), h('ul', null, (f[k] || []).map(function (x) { return h('li', { text: x }); }))]); };
    return h('div', { class: 'gl-flow' }, [h('b', { class: 'gl-h', text: 'A session with them' }), h('div', { class: 'gl-steps' }, [col('before', 'Before', 'b'), h('span', { class: 'gl-arrow', text: '→' }), col('during', 'During', 'd'), h('span', { class: 'gl-arrow', text: '→' }), col('after', 'After', 'a')])]);
  }
  function insightCard(c, all) {
    var co = coach(c), ins = co.insight, job = co.insightJob || {}, inp = insightInputs(c, all), first = String(c.full_name || '').split(' ')[0] || 'them';
    S.insTab = S.insTab || {}; var tab = S.insTab[c.id] || 'coach';
    var have = [inp.hd || inp.hdNotes ? 'Human Design' : null, inp.disc || inp.discNotes ? 'DISC' : null, inp.rep ? 'Rep system' : null].filter(Boolean);
    var working = S.insWorking && S.insWorking[c.id];
    var msg = h('p', { class: 'ad-muted', role: 'status', text: working ? 'Reading their charts… this takes about a minute. You can keep working, it’ll appear here.' : job.state === 'error' && (!ins || job.at > ins.made) ? 'That didn’t work last time. Try again in a minute.' : '' });
    function poll(t0, n) {
      if (n > 40) { S.insWorking[c.id] = false; msg.textContent = 'Still going. Refresh the page in a minute to see it.'; return; }
      setTimeout(function () {
        sb.from('coach_clients').select('data').eq('client_id', c.id).maybeSingle().then(function (r) {
          var d = r.data && r.data.data, j = d && d.insightJob;
          if (j && j.at && j.at >= t0) { S.coach[c.id] = d; S.insWorking[c.id] = false; if (j.state === 'done') toastA('Coaching profile for ' + first + ' is ready ✨'); page(); return; }
          poll(t0, n + 1);
        });
      }, 6000);
    }
    function make() {
      if (!have.length) { msg.textContent = 'Add their Human Design or DISC screenshot first (above), or wait for their Rep System test.'; return; }
      S.insWorking = S.insWorking || {}; S.insWorking[c.id] = true;
      if (isPlay()) { page(); setTimeout(function () { S.insWorking[c.id] = false; saveCoach(c, { insight: Object.assign({}, window.BT_TYLER_INSIGHT, { made: new Date().toISOString() }), insightJob: { state: 'done', at: new Date().toISOString() } }); toastA('Coaching profile ready ✨ (playground: shows the example)'); }, 2500); return; }
      var t0 = new Date(Date.now() - 5000).toISOString();
      sb.auth.getSession().then(function (r) { var tok = r.data && r.data.session && r.data.session.access_token;
        return fetch('/.netlify/functions/coach-profile-background', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ clientId: c.id }) }); })
        .then(function (r) { if (r.status !== 202 && !r.ok) throw new Error(r.status); page(); poll(t0, 0); })
        .catch(function () { S.insWorking[c.id] = false; page(); toastA('Couldn’t start the coaching profile just now. Try again in a minute.'); });
    }
    var btn = h('button', { class: 'bt-btn ' + (ins ? 'ghost' : 'lime') + ' sm', type: 'button', disabled: working ? 'disabled' : null, text: working ? 'Reading their charts…' : ins ? '↻ Update from their latest charts' : '✨ Make sense of their charts', onclick: make });
    var head = h('div', { class: 'ins-head' }, [h('div', null, [h('h3', { class: 'ad-h3', text: 'Coaching profile' }),
      h('p', { class: 'ad-muted', text: ins ? 'From ' + (have.join(', ') || 'their results') + ' · ' + when(ins.made) : 'Breaks down their Human Design, DISC and Rep System, then pulls them together into how to coach ' + first + '. Only you see this.' })]), btn]);
    if (!ins) return h('section', { class: 'ad-card ins' }, [head, h('div', { class: 'ins-have' }, [['Human Design', inp.hd || inp.hdNotes], ['DISC', inp.disc || inp.discNotes], ['Rep system', inp.rep]].map(function (x) { return h('span', { class: 'ins-chip' + (x[1] ? ' on' : ''), text: (x[1] ? '✓ ' : '○ ') + x[0] }); })), msg]);
    var pts = function (arr) { return h('div', { class: 'ins-pts' }, (arr || []).map(function (p) { return h('details', { class: 'ins-pt' + (p.i ? ' ic' : ''), open: 'open' }, [h('summary', null, [p.i ? h('span', { class: 'ins-i', text: p.i }) : null, p.t]), h('p', { class: 'ins-b', text: p.b }), p.c ? h('p', { class: 'ins-c' }, [h('b', { text: 'Coaching: ' }), p.c]) : null]); })); };
    var list = function (title, arr, cls) { return arr && arr.length ? h('div', { class: 'ins-list ' + (cls || '') }, [h('b', { text: title }), h('ul', null, arr.map(function (x) { return h('li', { text: x }); }))]) : null; };
    var body;
    if (tab === 'coach') { var k = ins.coach || {}; body = h('div', null, [k.headline ? h('p', { class: 'ins-hl', text: k.headline }) : null, pts(k.themes),
      h('div', { class: 'ins-grid' }, [list('Set up sessions like this', k.setup, 'set'), list('Questions to ask', k.questions, 'qs'), list('Language that lands', k.use, 'use'), list('Avoid', k.avoid, 'avoid'), list('Watch for (they’re struggling)', k.watch, 'watch')])]); }
    else if (tab === 'disc') { var dd = ins.disc || {}, sc = dd.scores || {}; var DC = { D: '#D9534F', I: '#F0C541', S: '#4CAF50', C: '#3B8FD9' };
      body = h('div', null, [dd.headline ? h('p', { class: 'ins-hl', text: dd.headline }) : null,
        sc.D != null ? h('div', { class: 'ins-disc' }, ['D', 'I', 'S', 'C'].map(function (x) { return h('div', { class: 'ins-dbar' }, [h('b', { text: x }), h('div', { class: 'ins-dtrack' }, [h('div', { class: 'ins-dfill', style: 'width:' + Math.min(100, (sc[x] || 0) * 2) + '%;background:' + DC[x] })]), h('span', { text: (sc[x] || 0) + '%' })]); })) : null, pts(dd.points)]); }
    else { var sec = ins[tab] || {}; body = h('div', null, [sec.headline ? h('p', { class: 'ins-hl', text: sec.headline }) : null, (sec.points || []).length ? pts(sec.points) : h('p', { class: 'ad-muted', text: 'Nothing for this one yet. Add their result above, then update.' })]); }
    var notes = (co.insightNotes || {})[tab] || '', ta = h('textarea', { class: 'bt-in ad-ta sm', placeholder: 'Your own take: what you notice in sessions, what’s landed, what hasn’t', 'aria-label': 'My notes on ' + tab });
    ta.value = notes; ta.addEventListener('change', function () { var nn = Object.assign({}, coach(c).insightNotes || {}); nn[tab] = ta.value; saveCoach(c, { insightNotes: nn }, false); });
    return h('section', { class: 'ad-card ins' }, [head, msg,
      h('p', { class: 'ins-snap', text: ins.snapshot || '' }),
      h('div', { class: 'ins-chips' }, (ins.chips || []).map(function (x) { return h('span', { class: 'ins-chip on', text: x }); })),
      glanceTiles(ins, inp), dialsView(ins.dials), flowView(ins.flow),
      h('div', { class: 'ins-tabs', role: 'tablist' }, INS_TABS.map(function (t) { return h('button', { type: 'button', role: 'tab', 'aria-selected': String(t[0] === tab), class: 'ins-tab' + (t[0] === tab ? ' on' : ''), text: t[1], onclick: function () { S.insTab[c.id] = t[0]; page(); } }); })),
      body,
      h('div', { class: 'ins-mine' }, [h('b', { text: '✎ Your take' }), ta]),
      h('p', { class: 'ad-muted ins-note', text: 'Human Design, DISC and rep systems are lenses to get curious with, not labels. Check it against what you see in sessions.' })]);
  }

  /* ====================== finance: payment schedule from agreements + what's come in ====================== */
  function money0(n) { return '$' + Math.round(Number(n) || 0).toLocaleString('en-AU'); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  // real payments (Stripe / Shopify), loaded once and matched to clients by email
  function loadPayments(force) {
    if (S.pay && (S.pay.loading || (!force && S.pay.at))) return;
    S.pay = { loading: true, items: [] };
    sb.auth.getSession().then(function (r) {
      var tok = r.data && r.data.session && r.data.session.access_token;
      return fetch('/.netlify/functions/payments', { headers: { Authorization: 'Bearer ' + tok } });
    }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { S.pay = { items: d.items || [], stripe: d.stripe || {}, shopify: d.shopify || {}, at: Date.now() }; page(); })
      .catch(function () { S.pay = { items: [], error: true, at: Date.now() }; page(); });
  }
  function payEmails(c) { return [c.email || ''].concat(coach(c).payEmails || []).map(function (e) { return String(e).toLowerCase().trim(); }).filter(Boolean); }
  function realFor(c) { var em = payEmails(c); return ((S.pay || {}).items || []).filter(function (x) { return x.email && em.indexOf(x.email) >= 0; }); }
  // each real payment ticks off the earliest instalment still open; a failed one near a due date flags it
  function matchPayments(c, mine, used) {
    var real = realFor(c); if (!real.length) return;
    var open = mine.filter(function (m) { return !m.manual; });
    real.filter(function (x) { return x.status === 'paid'; }).forEach(function (x) {
      var m = open.filter(function (m) { return !m.auto; })[0]; if (!m || Number(x.amount) < m.amount * 0.5) return;
      m.auto = x; m.paid = true; used[x.id] = 1;
    });
    real.filter(function (x) { return x.status === 'failed' || x.status === 'overdue' || x.status === 'open'; }).forEach(function (x) {
      var xd = new Date(x.date), m = mine.filter(function (m) { return !m.paid && Math.abs(m.date - xd) < 12 * 864e5; })[0];
      if (m) { m.flag = x; used[x.id] = 1; }
    });
  }
  function payGroup(p) { var src = (p.auto && p.auto.src) || (p.real && p.real.src) || ''; return /^Stripe/.test(src) ? 'stripe' : /^Shopify/.test(src) ? 'shopify' : ''; }
  function payStatus(p) {
    var today = ymd(new Date());
    if (p.paid) return { cls: 'paid', text: p.auto ? '✓ Paid · ' + p.auto.src : p.real ? '✓ ' + p.src : '✓ Received' };
    if (p.flag && p.flag.status === 'failed') return { cls: 'failed', text: '✕ Payment failed' + (p.flag.reason ? ': ' + p.flag.reason : '') };
    if (p.flag && p.flag.status === 'overdue') return { cls: 'late', text: 'Invoice overdue' };
    if (p.key < today) return { cls: 'late', text: 'Overdue' };
    if (p.flag && p.flag.status === 'open') return { cls: 'up', text: 'Invoice sent' };
    return { cls: 'up', text: 'Upcoming' };
  }
  function payConnLine() {
    var P = S.pay || {}, bits = [];
    if (P.loading) return h('p', { class: 'ad-muted small', text: 'Checking Stripe and Shopify…' });
    if (P.error) return h('p', { class: 'ad-muted small', text: 'Couldn’t reach Stripe or Shopify just now. Payments below are from your own ticks.' });
    [['Stripe', P.stripe || {}], ['Shopify', P.shopify || {}]].forEach(function (x) { bits.push(h('span', { class: 'ad-conn ' + (x[1].error ? 'err' : x[1].connected ? 'on' : 'off'), text: x[0] + (x[1].error ? ': couldn’t connect' : x[1].connected ? ' connected' : ' not connected') })); });
    bits.push(h('span', { class: 'ad-conn off', text: 'Bank transfers: tick them off' }));
    bits.push(h('button', { class: 'bt-btn ghost sm', type: 'button', text: '↻ Refresh', onclick: function () { loadPayments(true); page(); } }));
    return h('div', { class: 'ad-conns' }, bits);
  }
  // payments that came in but don't match a client's email: link them once and they're remembered
  function unmatchedCard() {
    var known = {}; S.clients.forEach(function (c) { payEmails(c).forEach(function (e) { known[e] = 1; }); });
    var plans = {}; S.clients.forEach(function (c) { if ((S.contracts || {})[c.id]) plans[c.id] = c; });
    var list = ((S.pay || {}).items || []).filter(function (x) { return x.email && !known[x.email] && (x.status === 'paid' || x.status === 'failed') && new Date(x.date) > addDays(new Date(), -120); }).slice(-12).reverse();
    if (!list.length || !Object.keys(plans).length) return null;
    return h('div', { class: 'ad-card' }, [h('h3', { class: 'ad-h3', text: 'Payments from someone not linked yet' }), h('p', { class: 'ad-muted', text: 'If one of these is a 1:1 client paying from a different email, link it and their plan updates itself. Course sales can stay as they are.' })].concat(list.map(function (x) {
      var sel = h('select', { class: 'bt-in sm', 'aria-label': 'Link to client' }, [h('option', { value: '', text: 'Link to…' })].concat(Object.keys(plans).map(function (id) { var c = plans[id]; return h('option', { value: id, text: (c.full_name || c.email).replace(/^Example:\s*/i, '') }); })));
      sel.addEventListener('change', function () { var c = plans[sel.value]; if (!c) return; saveCoach(c, { payEmails: (coach(c).payEmails || []).concat([x.email]) }); });
      return h('div', { class: 'ad-fin-row' }, [h('div', { class: 'ad-fin-rt' }, [h('b', { text: x.name || x.email }), h('span', { class: 'ad-muted', text: x.email + ' · ' + new Date(x.date).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) + ' · ' + x.src + (x.status === 'failed' ? ' · failed' : '') })]), h('b', { class: 'ad-fin-amt', text: money0(x.amount) }), sel]);
    })));
  }
  // the client's own plan, for their page in the dashboard
  function paymentsCard(c) {
    var mine = paySchedule().filter(function (p) { return p.c && p.c.id === c.id; });
    if (!mine.length) return null;
    var got = mine.filter(function (p) { return p.paid; }).reduce(function (s, p) { return s + p.amount; }, 0), tot = mine.reduce(function (s, p) { return s + p.amount; }, 0);
    return h('div', { class: 'ad-card ad-paycard' }, [h('div', { class: 'ad-ct-top' }, [h('h3', { class: 'ad-h3', text: 'Payments' }), h('span', { class: 'ad-ct-st ' + (got >= tot ? 'signed' : 'draft'), text: money0(got) + ' of ' + money0(tot) })]), payConnLine()].concat(mine.map(payRow)));
  }
  function paySchedule() {
    var out = [], used = {};
    S.clients.forEach(function (c) {
      var k = (S.contracts || {})[c.id]; if (!k || (k.status !== 'signed' && k.status !== 'sent')) return;
      var t = (k.signed && k.signed.terms) || k.terms || {}; if (!t.start) return;
      var start = new Date(t.start + 'T00:00:00'), n = 1, step = 0, amt = Number(t.amount) || 0;
      if (t.plan === 'full') { n = 1; amt = Number(t.amount) || 4900; }
      else if (t.plan === 'in4') { n = 4; step = 14; amt = (Number(t.amount) || 5100) / 4; }
      else if (t.plan === 'weekly') { n = 12; step = 7; amt = (Number(t.amount) || 5400) / 12; }
      else if (t.plan === 'bespoke') { var b = t.bespoke || {}; n = Math.max(1, Number(b.count) || 1); step = b.freq === 'week' ? 7 : b.freq === 'fortnight' ? 14 : b.freq === 'month' ? 30 : 0; amt = Number(b.per) || (Number(t.amount) || 0) / n; }
      var paid = (coach(c).payments || {}), mine = [];
      for (var i = 0; i < n; i++) {
        var d = t.plan === 'bespoke' && (t.bespoke || {}).freq === 'month' ? new Date(start.getFullYear(), start.getMonth() + i, start.getDate()) : addDays(start, i * step), key = ymd(d);
        mine.push({ c: c, date: d, key: key, n: i + 1, of: n, amount: Math.round(amt * 100) / 100, paid: !!paid[key], manual: !!paid[key], pending: k.status !== 'signed', plan: t.plan });
      }
      matchPayments(c, mine, used);
      out.push.apply(out, mine);
    });
    // real payments from Stripe / Shopify that aren't part of a payment plan (course sales etc.)
    ((S.pay || {}).items || []).forEach(function (x) { if (x.status !== 'paid' || used[x.id]) return; out.push({ c: null, other: (x.name || x.email || 'Payment') + (x.desc ? ' · ' + x.desc : ''), src: x.src, date: new Date(x.date), key: ymd(new Date(x.date)), amount: Number(x.amount) || 0, paid: true, real: x }); });
    var me = S.clients.filter(function (c) { return c.id === S.me; })[0];
    ((me && coach(me).income) || []).forEach(function (x, i) { out.push({ c: null, other: x.note || 'Other income', date: new Date(x.date + 'T00:00:00'), key: x.date, amount: Number(x.amount) || 0, paid: true, idx: i }); });
    return out.sort(function (a, b) { return a.date - b.date; });
  }
  function financeView() {
    var all = paySchedule(), now = new Date(), today = ymd(now), mk = function (d) { return d.getFullYear() + '-' + d.getMonth(); };
    S.finMonth = S.finMonth || new Date(now.getFullYear(), now.getMonth(), 1);
    var thisM = mk(now), inM = all.filter(function (p) { return mk(p.date) === thisM; });
    var in30 = all.filter(function (p) { return !p.paid && p.date >= now && p.date <= addDays(now, 30); });
    var overdue = all.filter(function (p) { return !p.paid && p.c && (p.key < today || (p.flag && p.flag.status === 'failed')); });
    var yr = all.filter(function (p) { return p.paid && p.date.getFullYear() === now.getFullYear(); });
    var owed = all.filter(function (p) { return !p.paid && p.c; });
    var sum = function (l) { return l.reduce(function (s, p) { return s + p.amount; }, 0); };
    var sec = h('section', { class: 'ad-sec ad-fin' });
    if (!S.pay) loadPayments();
    sec.appendChild(payConnLine());
    sec.appendChild(h('div', { class: 'ad-fin-tiles' }, [
      tile('This month', money0(sum(inM)), money0(sum(inM.filter(function (p) { return p.paid; }))) + ' in so far', '#F1F9A6'),
      tile('Next 30 days', money0(sum(in30)), in30.length + ' payment' + (in30.length === 1 ? '' : 's') + ' due', '#F4C2F7'),
      tile('Still to come', money0(sum(owed)), 'across all payment plans', '#FBE6FC'),
      tile('Earned this year', money0(sum(yr)), 'marked as received', '#BFE3D0')
    ]));
    if (overdue.length) sec.appendChild(h('div', { class: 'ad-card ad-alerts' }, [h('h3', { class: 'ad-h3', text: 'Overdue, failed or not marked yet' })].concat(overdue.map(payRow))));
    var um = unmatchedCard(); if (um) sec.appendChild(um);
    // monthly bars: last 6 months + next 6
    var months = []; for (var m = -5; m <= 6; m++) months.push(new Date(now.getFullYear(), now.getMonth() + m, 1));
    // received money split by where it came from: Stripe, Shopify, everything else (bank transfers, manual ticks, other income)
    var vals = months.map(function (d) { var l = all.filter(function (p) { return mk(p.date) === mk(d); }), got = l.filter(function (p) { return p.paid; });
      var st = sum(got.filter(function (p) { return payGroup(p) === 'stripe'; })), sh = sum(got.filter(function (p) { return payGroup(p) === 'shopify'; }));
      return { d: d, stripe: st, shopify: sh, other: sum(got) - st - sh, got: sum(got), due: sum(l.filter(function (p) { return !p.paid; })) }; });
    var max = Math.max.apply(null, vals.map(function (v) { return v.got + v.due; }).concat([1]));
    sec.appendChild(h('div', { class: 'ad-card' }, [h('div', { class: 'ad-ct-top' }, [h('h3', { class: 'ad-h3', text: 'Month by month' }), h('span', { class: 'ad-fin-key' }, [h('i', { class: 'stripe' }), 'Stripe ', h('i', { class: 'shopify' }), 'Shopify ', h('i', { class: 'other' }), 'Bank + other ', h('i', { class: 'due' }), 'Scheduled'])]),
      h('div', { class: 'ad-fin-bars', role: 'img', 'aria-label': 'Income by month, split into Stripe, Shopify, bank and other, and scheduled' }, vals.map(function (v) {
        var cur = mk(v.d) === thisM, seg = function (cls, n) { return n ? h('div', { class: cls, style: 'height:' + (n / max * 100) + '%' }) : null; };
        return h('div', { class: 'ad-fin-col' + (cur ? ' cur' : ''), title: v.d.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' }) + ': Stripe ' + money0(v.stripe) + ', Shopify ' + money0(v.shopify) + ', bank + other ' + money0(v.other) + ', scheduled ' + money0(v.due) }, [
          h('span', { class: 'ad-fin-v', text: v.got + v.due ? money0(v.got + v.due) : '' }),
          h('div', { class: 'ad-fin-stack' }, [seg('due', v.due), seg('other', v.other), seg('shopify', v.shopify), seg('stripe', v.stripe)]),
          h('span', { class: 'ad-fin-m', text: v.d.toLocaleDateString('en-AU', { month: 'short' }) })]);
      }))]));
    // calendar
    var fm = S.finMonth, first = new Date(fm.getFullYear(), fm.getMonth(), 1), lead = (first.getDay() + 6) % 7, dim = new Date(fm.getFullYear(), fm.getMonth() + 1, 0).getDate();
    var monthPays = all.filter(function (p) { return mk(p.date) === mk(fm); });
    var grid = h('div', { class: 'ad-fin-cal' }, ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (d) { return h('span', { class: 'ad-fin-dow', text: d }); }));
    for (var i = 0; i < lead; i++) grid.appendChild(h('span', { class: 'ad-fin-day empty' }));
    for (var dd = 1; dd <= dim; dd++) {
      var key = ymd(new Date(fm.getFullYear(), fm.getMonth(), dd)), ps = monthPays.filter(function (p) { return p.key === key; });
      // Stripe and plan payments one by one; Shopify sales added up into one total for the day
      var shop = ps.filter(function (p) { return payGroup(p) === 'shopify' && !p.c; }), solo = ps.filter(function (p) { return shop.indexOf(p) < 0; });
      var chips = solo.map(function (p) {
        var g = payGroup(p);
        return h('span', { class: 'ad-fin-pay' + (p.paid ? ' paid' : p.key < today ? ' late' : '') + (g ? ' ' + g : ''), title: (p.c ? (p.c.full_name || p.c.email) + ' · payment ' + p.n + ' of ' + p.of : p.other) + ' · ' + money0(p.amount) + (g ? ' · ' + (g === 'stripe' ? 'Stripe' : 'Shopify') : '') }, [p.c ? photoBox(p.c, 'xxs') : null, money0(p.amount)]);
      });
      if (shop.length) chips.push(h('span', { class: 'ad-fin-pay paid shopify sum', title: 'Shopify · ' + shop.length + ' sale' + (shop.length === 1 ? '' : 's') + ' · ' + money0(sum(shop)) }, ['Shopify ' + money0(sum(shop)) + (shop.length > 1 ? ' ×' + shop.length : '')]));
      grid.appendChild(h('div', { class: 'ad-fin-day' + (key === today ? ' today' : '') + (ps.length ? ' has' : '') }, [h('b', { text: String(dd) })].concat(chips)));
    }
    sec.appendChild(h('div', { class: 'ad-card' }, [h('div', { class: 'ad-ct-top' }, [
      h('button', { class: 'bt-btn ghost sm', type: 'button', text: '‹', 'aria-label': 'Previous month', onclick: function () { S.finMonth = new Date(fm.getFullYear(), fm.getMonth() - 1, 1); page(); } }),
      h('h3', { class: 'ad-h3', text: fm.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' }) + ' · ' + money0(sum(monthPays)) }),
      h('button', { class: 'bt-btn ghost sm', type: 'button', text: '›', 'aria-label': 'Next month', onclick: function () { S.finMonth = new Date(fm.getFullYear(), fm.getMonth() + 1, 1); page(); } })]), grid]));
    // upcoming list
    var upcoming = all.filter(function (p) { return !p.paid && p.key >= today; }).slice(0, 15);
    sec.appendChild(h('div', { class: 'ad-card' }, [h('h3', { class: 'ad-h3', text: 'Coming up' })].concat(upcoming.length ? upcoming.map(payRow) : [h('p', { class: 'ad-muted', text: 'Nothing scheduled. Payment plans show up here once a client has an agreement.' })])));
    // other income
    var amt = h('input', { class: 'bt-in sm', type: 'number', min: '0', placeholder: 'Amount (AUD)' }), dt = h('input', { class: 'bt-in sm', type: 'date', value: today }), note = h('input', { class: 'bt-in sm', placeholder: 'What for? e.g. course sale' });
    sec.appendChild(h('div', { class: 'ad-card' }, [h('h3', { class: 'ad-h3', text: 'Add other income' }), h('p', { class: 'ad-muted', text: 'Course sales, workshops, anything outside a payment plan.' }),
      h('div', { class: 'ad-ct-inline' }, [amt, dt, note, h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Add', onclick: function () { var me = S.clients.filter(function (c) { return c.id === S.me; })[0]; if (!me || !Number(amt.value)) return; saveCoach(me, { income: (coach(me).income || []).concat([{ amount: Number(amt.value), date: dt.value, note: note.value.trim() }]) }); } })])]));
    sec.appendChild(h('p', { class: 'ad-muted small', text: 'Schedules come from each client’s agreement (plan + start date). Stripe and Shopify payments tick themselves off when the email matches; bank transfers you tick off yourself. Payments that aren’t part of a plan (like course sales) count as other income.' }));
    return sec;
  }
  function tile(label, big, sub, col) { return h('div', { class: 'ad-fin-tile', style: '--tc:' + col }, [h('span', { class: 'ad-fk', text: label }), h('b', { text: big }), h('span', { class: 'ad-muted', text: sub })]); }
  function payRow(p) {
    var today = ymd(new Date());
    return h('div', { class: 'ad-fin-row' + (p.key < today && !p.paid ? ' late' : '') + (p.flag && p.flag.status === 'failed' ? ' failed' : '') }, [p.c ? photoBox(p.c, 'xs') : h('span', { class: 'ad-photo xs', text: '＋' }),
      h('div', { class: 'ad-fin-rt' }, [h('b', { text: p.c ? (p.c.full_name || p.c.email).replace(/^Example:\s*/i, '') : p.other }), h('span', { class: 'ad-muted', text: p.date.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) + (p.c ? ' · payment ' + p.n + ' of ' + p.of : '') + (p.pending ? ' · agreement not signed yet' : '') })]),
      h('b', { class: 'ad-fin-amt', text: money0(p.amount) }),
      p.c ? h('span', { class: 'ad-pay-st ' + payStatus(p).cls, text: payStatus(p).text }) : p.real ? h('span', { class: 'ad-pay-st paid', text: '✓ ' + p.src }) : null,
      p.c && !p.auto ? h('button', { class: 'bt-btn ' + (p.paid ? 'ghost' : 'lime') + ' sm', type: 'button', text: p.paid ? 'Undo' : 'Mark received', onclick: function () { var pays = Object.assign({}, coach(p.c).payments || {}); if (pays[p.key]) delete pays[p.key]; else pays[p.key] = Date.now(); saveCoach(p.c, { payments: pays }); } }) : null]);
  }

  // links to other websites open in a new tab
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || window.BT_DEMO) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (a && /^https?:/i.test(a.href) && a.origin !== location.origin && a.target !== '_blank') { e.preventDefault(); window.open(a.href, '_blank', 'noopener'); }
  });

  /* ---------- state ---------- */
  var S = { tab: 'clients', clients: [], filter: 'all', q: '', open: null, data: {}, me: null };

  function load() {
    return Promise.all([
      sb.from('profiles').select('*').order('last_seen_at', { ascending: false, nullsFirst: false }),
      sb.from('client_data').select('user_id,key,updated_at'),
      sb.from('invites').select('*').order('created_at', { ascending: false }),
      sb.from('app_settings').select('*'),
      sb.from('client_data').select('user_id,value').eq('key', 'bt-profile'),
      sb.from('coach_clients').select('*').then(function (x) { return x; }, function () { return { data: [] }; }),
      sb.from('client_data').select('user_id,value').eq('key', 'program-decoder-v1'),
      sb.from('contracts').select('user_id,status,terms,signed').then(function (x) { return x; }, function () { return { data: [] }; })
    ]).then(function (r) {
      S.coach = {}; ((r[5] && r[5].data) || []).forEach(function (row) { S.coach[row.client_id] = row.data || {}; });
      S.decoder = {}; ((r[6] && r[6].data) || []).forEach(function (row) { S.decoder[row.user_id] = parse(row.value) || {}; });
      S.contracts = {}; ((r[7] && r[7].data) || []).forEach(function (row) { S.contracts[row.user_id] = row; });
      if (!S.cal) setTimeout(loadCalendar, 50);
      if (!S.pay) setTimeout(loadPayments, 80);
      S.avatars = {}; (r[4].data || []).forEach(function (row) { S.avatars[row.user_id] = parse(row.value) || {}; });
      S.clients = (r[0].data || []).sort(function (a, b) { return (a.is_admin ? 1 : 0) - (b.is_admin ? 1 : 0); });
      S.activity = {}; (r[1].data || []).forEach(function (row) { (S.activity[row.user_id] = S.activity[row.user_id] || []).push(row); });
      S.invites = r[2].data || [];
      S.invites.forEach(function (i) {
        if (!i.contract) return; var c = S.clients.filter(function (x) { return String(x.email || '').toLowerCase() === String(i.email).toLowerCase(); })[0];
        if (!c || S.contracts[c.id]) return;
        var row = { user_id: c.id, terms: i.contract, status: i.contract_status || 'draft', updated_at: new Date().toISOString() };
        S.contracts[c.id] = row; sb.from('contracts').upsert(row).then(function () {}, function () {});
      });
      S.settings = {}; (r[3].data || []).forEach(function (row) { S.settings[row.key] = row.value; });
    });
  }

  function page() {
    root.innerHTML = '';
    var real = S.clients.filter(function (c) { return !c.is_admin; });
    var tabs = [['clients', 'Clients'], ['leads', 'Leads'], ['finance', 'Finance'], ['course', 'Course'], ['reminders', 'Open loops' + (openLoopCount() ? ' · ' + openLoopCount() : '')], ['invite', 'Add a client'], ['settings', 'App settings']];
    root.appendChild(h('div', { class: 'ad-wrap' }, [
      h('header', { class: 'ad-hero' }, [
        h('div', { class: 'ad-hero-t' }, [
          h('div', { class: 'ad-hero-t' }, [h('img', { class: 'ad-logo', src: 'icons/icon-192.png', alt: '' }), h('div', null, [h('p', { class: 'ad-kick', text: 'Back of house' }), h('h1', { class: 'ad-h1', text: 'Hey Sav' })])]),
          h('div', { class: 'ad-topbtns' }, [h('a', { class: 'bt-btn lime', href: '/?asclient=1', text: 'Open the app' }), window.BT_DEMO ? null : h('a', { class: 'bt-btn ghost on-dark', href: 'https://claude.ai/artifact/KWLeN9A1fF4xqsCfJDWjyF', target: '_blank', rel: 'noopener', text: '🛝 Playground' }), window.BT_DEMO ? null : h('a', { class: 'bt-btn ghost on-dark', href: 'https://claude.ai/artifact/LB5jA1EzQPeiLbcN7r8UeQ', target: '_blank', rel: 'noopener', text: '🧠 Sav’s Brain' }), window.BT_DEMO ? null : h('a', { class: 'bt-btn ghost on-dark', href: '/?trial=1', target: '_blank', rel: 'noopener', text: '🧪 Try the new-client journey' }), h('a', { class: 'bt-btn ghost on-dark', href: window.BT_DEMO ? 'https://claude.ai/artifact/WA6wA6JZykpKyJ6gjs6NfF' : '/breakthrough', target: '_blank', rel: 'noopener', title: 'The stand-alone Breakthrough landing page. No login, no app access. Share this link: app.colourmeneurospicy.com.au/breakthrough', text: '🌐 Breakthrough landing page' }), h('a', { class: 'bt-btn ghost on-dark', href: window.BT_DEMO ? 'coaching.html' : '/coaching', target: '_blank', rel: 'noopener', title: 'Private coaching packages page. No login needed. Share this link: app.colourmeneurospicy.com.au/coaching', text: '🔥 Coaching packages page' }), h('a', { class: 'bt-btn ghost on-dark', href: window.BT_DEMO ? 'tools/emotional-blueprint-full.html' : '/tools/emotional-blueprint-full.html', target: '_blank', rel: 'noopener', title: 'The full, in-depth Emotional Blueprint, saved as a draft (clients don’t see this)', text: '📘 Emotional Blueprint: full version (draft)' }), h('button', { class: 'bt-btn ghost on-dark', text: 'Log out', onclick: function () { sb.auth.signOut().then(function () { location.reload(); }); } })])
        ]),
        h('div', { class: 'ad-stats' }, [
          stat(real.length, 'clients', '#F1F9A6'),
          stat(real.filter(function (c) { return c.tier === 'private'; }).length, '1:1 clients', '#F4C2F7'),
          stat(real.filter(function (c) { return daysSince(c.last_seen_at) < 7; }).length, 'in the app this week', '#F28C3B'),
          stat(real.filter(function (c) { return daysSince(c.created_at) < 30; }).length, 'new this month', '#FBE6FC')
        ]),
        h('svg', { class: 'ad-squiggle', viewBox: '0 0 400 40', 'aria-hidden': 'true' })
      ]),
      h('nav', { class: 'ad-tabs' }, tabs.map(function (t) { return h('button', { class: 'ad-tab' + (S.tab === t[0] ? ' on' : ''), text: t[1], onclick: function () { if (S.dirty && t[0] !== 'course' && S.tab === 'course') { S.tab = t[0]; S.open = null; page(); return; } S.tab = t[0]; S.open = null; page(); } }); })),
      S.tab === 'clients' ? (S.open ? (S.open.invite ? inviteClientView(S.open) : clientView(S.open)) : clientList()) : S.tab === 'leads' ? leadsView() : S.tab === 'finance' ? financeView() : S.tab === 'course' ? courseView() : S.tab === 'reminders' ? remindersView() : S.tab === 'invite' ? inviteView() : settingsView()
    ]));
    var sq = root.querySelector('.ad-squiggle'); if (sq) sq.innerHTML = '<path d="M0 20 Q 25 0 50 20 T 100 20 T 150 20 T 200 20 T 250 20 T 300 20 T 350 20 T 400 20" fill="none" stroke="#F1F9A6" stroke-width="3" stroke-linecap="round"/>';
  }
  function stat(n, label, color) {
    return h('div', { class: 'ad-stat' }, [h('span', { class: 'ad-stat-n', style: 'color:' + color, text: String(n) }), h('span', { class: 'ad-stat-l', text: label })]);
  }


  /* ---------- Status (current / past) + program tags ----------
     Stored on the client's profile (or on their invite until they first log in): status 'current' | 'past',
     tags [{ t: 'Founding Member', on: true }]. A tag that's "on" is a program they're in now (full colour);
     off = they've done it (faded). "Retire" sets them to past and fades every tag. */
  var TAG_LIST = [['Founding Member', '#F2B632'], ['1:1', '#F4C2F7'], ['Group', '#BFE3A0'], ['ECT', '#BFD7F2'], ['Kylie ECT', '#D9C8F5'], ['PRAC', '#FFC9A3'], ['Money Magic', '#F1F9A6']];
  function tagColor(t) { var m = TAG_LIST.filter(function (x) { return x[0].toLowerCase() === String(t).toLowerCase(); })[0]; return m ? m[1] : '#F1F9A6'; }
  function metaOf(c) { var o = c.invite || c; return { status: o.status || 'current', tags: Array.isArray(o.tags) ? o.tags : [] }; }
  function metaReady() { return S.clients.some(function (c) { return 'tags' in c; }) || (S.invites || []).some(function (i) { return 'tags' in i; }); }
  function tagPills(c, small) {
    var m = metaOf(c); if (!m.tags.length && m.status === 'current') return null;
    return h('div', { class: 'ad-tags' + (small ? ' sm' : '') }, (m.status === 'past' ? [h('span', { class: 'ad-tag past-st', text: 'Past client' })] : []).concat(m.tags.map(function (x) {
      return h('span', { class: 'ad-tag' + (x.on ? '' : ' off'), style: '--tg:' + tagColor(x.t), title: x.on ? x.t + ': in it now' : x.t + ': done' }, [x.t]);
    })));
  }
  function saveMeta(c, patch, msg) {
    var o = c.invite || c;
    var go = c.invite ? sb.from('invites').update(patch).eq('email', c.email) : sb.from('profiles').update(patch).eq('id', c.id);
    return go.then(function (r) {
      if (r.error) { toastA(/column/i.test(r.error.message) ? 'Your database needs one quick update first. Ask Claude for the “client tags” SQL.' : 'Couldn’t save: ' + r.error.message); return; }
      Object.keys(patch).forEach(function (k) { o[k] = patch[k]; }); if (c.invite) Object.keys(patch).forEach(function (k) { c[k] = patch[k]; });
      page(); if (msg) toastA(msg);
    }, function () { toastA('Couldn’t save. Check your internet and try again.'); });
  }
  function tagsCard(c) {
    var m = metaOf(c), first = (c.full_name || c.email).split(' ')[0];
    var tags = m.tags.map(function (x) { return { t: x.t, on: !!x.on }; });
    var names = TAG_LIST.map(function (x) { return x[0]; }); tags.forEach(function (x) { if (names.indexOf(x.t) < 0) names.push(x.t); });
    var setTags = function (nt) { saveMeta(c, { tags: nt }); };
    var chips = names.map(function (n) {
      var cur = tags.filter(function (x) { return x.t === n; })[0], st = !cur ? 'none' : cur.on ? 'on' : 'off';
      return h('button', { type: 'button', class: 'ad-tag ad-tagbtn ' + st, style: '--tg:' + tagColor(n), title: st === 'none' ? 'Tap to add' : st === 'on' ? 'In it now: tap to mark as done' : 'Done: tap to remove', onclick: function () {
        var nt = tags.filter(function (x) { return x.t !== n; });
        if (st === 'none') nt.push({ t: n, on: true }); else if (st === 'on') nt.push({ t: n, on: false });
        nt.sort(function (a, b) { return names.indexOf(a.t) - names.indexOf(b.t); }); setTags(nt);
      } }, [st === 'none' ? '+ ' + n : (st === 'on' ? '● ' : '○ ') + n]);
    });
    var own = h('input', { class: 'bt-in sm', placeholder: 'Add another tag…', 'aria-label': 'New tag', maxlength: '30' });
    var addOwn = h('button', { type: 'button', class: 'ad-copy', text: 'Add', onclick: function () { var v = own.value.trim(); if (!v || tags.some(function (x) { return x.t.toLowerCase() === v.toLowerCase(); })) return; setTags(tags.concat([{ t: v, on: true }])); } });
    var past = m.status === 'past';
    var retire = h('button', { type: 'button', class: 'bt-btn ' + (past ? 'lime' : 'ghost'), text: past ? 'Make them a current client again' : 'Retire ' + first, onclick: function (e) {
      if (past) { saveMeta(c, { status: 'current' }, first + ' is a current client again ✓'); return; }
      if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again: ' + first + ' becomes a past client and every tag fades'; return; }
      saveMeta(c, { status: 'past', tags: tags.map(function (x) { return { t: x.t, on: false }; }) }, first + ' is now a past client ✓');
    } });
    return h('div', { class: 'ad-card ad-tagcard' }, [
      h('div', { class: 'ad-ct-top' }, [h('h3', { class: 'ad-h3', text: 'Status & programs' }), h('span', { class: 'ad-ct-st ' + (past ? 'none' : 'signed'), text: past ? 'Past client' : 'Current client' })]),
      metaReady() ? null : h('p', { class: 'ad-muted', text: 'Your database needs one quick update before tags save. Ask Claude for the “client tags” SQL.' }),
      h('p', { class: 'ad-muted', text: 'Tap a program to add it (● in it now, full colour). Tap again when they finish (○ done, faded). Tap once more to remove it.' }),
      h('div', { class: 'ad-tags big' }, chips),
      h('div', { class: 'ad-ct-inline' }, [own, addOwn]),
      h('div', { class: 'ad-ct-acts' }, [retire])
    ]);
  }

  /* ---------- Leads: waitlist sign-ups + Breakthrough applications ----------
     Rows come from the public waitlist page and /apply.html (via the "lead" function). Heat is worked out from
     their answers (lead-score.js), and Sav can override it. Program tags (community / group / 1:1) are added
     automatically once that email becomes a client. */
  var LEAD_TAGS = [['breakthrough waitlist', '#F1F9A6'], ['mini course waitlist', '#BFD7F2'], ['self-paced waitlist', '#D9C8F5'], ['community waitlist', '#FFE08A'], ['group waitlist', '#BFE3A0'], ['1:1 waitlist', '#F4C2F7'], ['applied', '#BFD7F2'], ['community', '#FFE08A'], ['group', '#7FCB6A'], ['1:1', '#E58BEA']];
  // which waitlist(s) someone is on, from what they picked (older leads had "waitlist / group enquiry / 1:1 enquiry" tags)
  var SEGS = [['all', 'Everyone'], ['general', 'Breakthrough waitlist · no pick yet'], ['mini', 'Mini courses'], ['self', 'Self-paced'], ['community', 'Community'], ['group', 'Intimate group'], ['1:1', '1:1 with Sav'], ['applied', 'Applied']];
  function segTags(l) {
    var i = l.interests || [], out = ['breakthrough waitlist'];
    if (i.indexOf('mini') >= 0) out.push('mini course waitlist'); if (i.indexOf('self') >= 0) out.push('self-paced waitlist'); if (i.indexOf('community') >= 0) out.push('community waitlist'); if (i.indexOf('group') >= 0) out.push('group waitlist'); if (i.indexOf('1:1') >= 0) out.push('1:1 waitlist'); if (l.applied_at) out.push('applied');
    (l.tags || []).forEach(function (t) { if (['waitlist', 'group enquiry', '1:1 enquiry'].indexOf(t) < 0 && out.indexOf(t) < 0) out.push(t); });
    return out;
  }
  function inSeg(l, k) { var i = l.interests || []; return k === 'all' || (k === 'general' ? !i.length : k === 'applied' ? !!l.applied_at : i.indexOf(k) >= 0); }
  var HEATS = [['fire', '🔥 On fire', '#E8338A'], ['hot', 'Hot', '#F28C3B'], ['warm', 'Warm', '#F2D23B'], ['cold', 'Cold', '#9CC7E8']];
  function leadTagColor(t) { var m = LEAD_TAGS.filter(function (x) { return x[0] === t; })[0]; return m ? m[1] : '#FBE6FC'; }
  function heatOf(l) { return l.heat_override || l.heat || 'cold'; }
  function heatPill(l) { var k = heatOf(l), x = HEATS.filter(function (y) { return y[0] === k; })[0] || HEATS[3]; return h('span', { class: 'ld-heat', style: '--hc:' + x[2], title: l.heat_override ? 'Your call (worked out: ' + (l.heat || 'cold') + ')' : 'Worked out from their answers' }, [x[1] + (l.heat_override ? ' ✎' : '')]); }
  function clientTagsFor(l) {
    var e = String(l.email || '').toLowerCase(), out = [];
    var c = S.clients.filter(function (x) { return String(x.email || '').toLowerCase() === e && !x.is_admin; })[0] || (S.invites || []).filter(function (x) { return String(x.email || '').toLowerCase() === e; })[0];
    if (!c) return out;
    if (c.tier === 'private') out.push('1:1'); else if (c.tier === 'self_paced') out.push('community');
    (Array.isArray(c.tags) ? c.tags : []).forEach(function (t) { var n = String(t.t || '').toLowerCase(); if (n === 'group') out.push('group'); if (n === '1:1') out.push('1:1'); });
    return out.filter(function (x, i) { return out.indexOf(x) === i; });
  }
  function loadLeads() {
    S.leads = S.leads || { loading: true, rows: [] };
    return sb.from('leads').select('*').order('created_at', { ascending: false }).then(function (r) {
      if (r.error) { S.leads = { error: /relation|does not exist|schema cache/i.test(r.error.message) ? 'setup' : r.error.message, rows: [] }; page(); return; }
      var rows = r.data || [];
      rows.forEach(function (l) { // they've joined a program: give them that tag
        var add = clientTagsFor(l).filter(function (t) { return (l.tags || []).indexOf(t) < 0; });
        if (add.length) { l.tags = (l.tags || []).concat(add); sb.from('leads').update({ tags: l.tags }).eq('id', l.id).then(function () {}, function () {}); }
      });
      S.leads = { rows: rows }; page();
    }, function () { S.leads = { error: 'Couldn’t load your leads. Check your internet.', rows: [] }; page(); });
  }
  function saveLead(l, patch, msg) {
    return sb.from('leads').update(Object.assign({ updated_at: new Date().toISOString() }, patch)).eq('id', l.id).then(function (r) {
      if (r.error) { toastA('Couldn’t save: ' + r.error.message); return; }
      Object.assign(l, patch); page(); if (msg) toastA(msg);
    });
  }
  var LQ = [['interests', 'Interested in'], ['age', 'Age'], ['location', 'Location'], ['work', 'What they do'], ['diagnosis', 'Diagnosis'], ['otherDiagnosis', 'Other diagnosis'], ['pronouns', 'Pronouns'], ['instagram', 'Instagram'],
    ['kids', 'Kids'], ['partner', 'Partner (and are they ND?)'], ['partnerWork', 'Partner’s work'], ['challenges', 'Biggest challenges right now'], ['tried', 'What they’ve tried'], ['wand', 'Magic wand: one thing to master'],
    ['future', 'How their future self feels'], ['worth', 'What becoming that person is worth'], ['commitment', 'How committed they are']];
  function leadDetail(l) {
    var a = l.application || {}, sc = window.BT_LEADSCORE ? window.BT_LEADSCORE.score(l) : { why: [] }, first = l.first_name || l.email;
    var heatSel = h('select', { class: 'bt-in sm', 'aria-label': 'Heat' }, [h('option', { value: '', text: 'Worked out: ' + (HEATS.filter(function (x) { return x[0] === (l.heat || 'cold'); })[0] || HEATS[3])[1] })].concat(HEATS.map(function (x) { return h('option', { value: x[0], text: 'My call: ' + x[1], selected: l.heat_override === x[0] ? 'selected' : null }); })));
    heatSel.addEventListener('change', function () { saveLead(l, { heat_override: heatSel.value || null }, 'Heat saved ✓'); });
    var names = LEAD_TAGS.map(function (x) { return x[0]; }); (l.tags || []).forEach(function (t) { if (names.indexOf(t) < 0) names.push(t); });
    var chips = names.map(function (n) { var on = (l.tags || []).indexOf(n) >= 0; return h('button', { type: 'button', class: 'ad-tag ad-tagbtn ' + (on ? 'on' : 'none'), style: '--tg:' + leadTagColor(n), text: (on ? '● ' : '+ ') + n, onclick: function () { var t = (l.tags || []).filter(function (x) { return x !== n; }); if (!on) t.push(n); saveLead(l, { tags: t }); } }); });
    var own = h('input', { class: 'bt-in sm', placeholder: 'Add a tag…', 'aria-label': 'New tag', maxlength: '30' });
    var notes = h('textarea', { class: 'bt-in ad-ta sm', placeholder: 'Your notes: call booked, follow up Tuesday…', 'aria-label': 'Notes on ' + first }); notes.value = l.notes || '';
    notes.addEventListener('change', function () { saveLead(l, { notes: notes.value }, 'Notes saved ✓'); });
    var ans = LQ.map(function (q) { var v = q[0] === 'interests' ? (l.interests || []).join(', ') : a[q[0]]; return v ? h('div', { class: 'ld-a' }, [h('b', { text: q[1] }), h('p', { text: String(v) })]) : null; }).filter(Boolean);
    return h('div', { class: 'ld-detail' }, [
      h('div', { class: 'ld-dh' }, [h('div', null, [h('h3', { class: 'ld-dn', text: [l.first_name, l.last_name].filter(Boolean).join(' ') || l.email }),
        h('p', { class: 'ad-muted', text: [l.email, l.phone, l.country].filter(Boolean).join(' · ') })]),
        h('div', { class: 'ld-acts' }, [h('a', { class: 'bt-btn lime sm', href: 'mailto:' + l.email + '?subject=' + encodeURIComponent('Your Breakthrough application'), text: 'Email ' + (l.first_name || 'them') }), l.phone ? h('a', { class: 'bt-btn ghost sm', href: 'sms:' + l.phone.replace(/[^\d+]/g, ''), text: 'Text' }) : null,
          h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Close', onclick: function () { S.leadOpen = null; page(); } })])]),
      h('div', { class: 'ld-grid' }, [
        h('div', null, [h('p', { class: 'ld-k', text: 'How warm' }), heatPill(l), h('span', { class: 'ld-score', text: ' ' + (l.score || 0) + '/100' }), heatSel,
          sc.why.length ? h('ul', { class: 'ld-why' }, sc.why.map(function (w) { return h('li', { text: w }); })) : h('p', { class: 'ad-muted', text: 'Waitlist only so far. They haven’t filled in the application.' }),
          h('p', { class: 'ld-k', text: 'Tags' }), h('div', { class: 'ad-tags big' }, chips),
          h('div', { class: 'ad-ct-inline' }, [own, h('button', { type: 'button', class: 'ad-copy', text: 'Add', onclick: function () { var v = own.value.trim(); if (!v || (l.tags || []).indexOf(v) >= 0) return; saveLead(l, { tags: (l.tags || []).concat([v]) }); } })]),
          h('p', { class: 'ld-k', text: 'Notes' }), notes,
          h('p', { class: 'ad-muted', text: 'Joined ' + new Date(l.created_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) + (l.applied_at ? ' · applied ' + new Date(l.applied_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '') + (l.welcomed_at ? ' · waitlist email sent' : '') + ' · from ' + (l.source || 'waitlist') })]),
        h('div', null, [h('p', { class: 'ld-k', text: 'Their application' })].concat(ans.length ? ans : [h('p', { class: 'ad-muted', text: 'No application yet. Their apply link: ' + new URL('apply.html?l=' + l.id, location.href).href })]))
      ])
    ]);
  }
  function leadsCsv(rows) {
    var cols = ['first_name', 'last_name', 'email', 'phone', 'country', 'heat', 'score', 'tags', 'interests', 'created_at', 'applied_at'].concat(LQ.slice(1).map(function (q) { return q[0]; }));
    var cell = function (v) { v = Array.isArray(v) ? v.join('; ') : v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var lines = [cols.join(',')].concat(rows.map(function (l) { var a = l.application || {}; return cols.map(function (c) { return cell(c === 'heat' ? heatOf(l) : c in l ? l[c] : a[c]); }).join(','); }));
    var url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })), link = document.createElement('a');
    link.href = url; link.download = 'breakthrough-leads.csv'; document.body.appendChild(link); link.click(); link.remove();
  }
  function leadsView() {
    if (!S.leads) { loadLeads(); return h('div', { class: 'ad-card' }, [h('p', { class: 'ad-muted', text: 'Loading your leads…' })]); }
    if (S.leads.loading) return h('div', { class: 'ad-card' }, [h('p', { class: 'ad-muted', text: 'Loading your leads…' })]);
    if (S.leads.error === 'setup') return h('div', { class: 'ad-card' }, [h('h2', { class: 'ad-h2', text: 'One quick database update first' }), h('p', { class: 'ad-muted', text: 'Your leads list needs its table in Supabase. Ask Claude to run the “leads” SQL.' })]);
    if (S.leads.error) return h('div', { class: 'ad-card' }, [h('p', { class: 'ad-muted', text: S.leads.error })]);
    var rows = S.leads.rows, q = (S.lq || '').toLowerCase(), hf = S.lheat || 'all', tf = S.ltag || '', sg = S.lseg || 'all';
    var hay = function (l) { return [l.first_name, l.last_name, l.email, l.phone, l.country, (l.tags || []).join(' '), (l.interests || []).join(' '), l.notes, JSON.stringify(l.application || {})].join(' ').toLowerCase(); };
    var list = rows.filter(function (l) { return inSeg(l, sg) && (hf === 'all' || heatOf(l) === hf) && (!tf || segTags(l).indexOf(tf) >= 0) && (!q || hay(l).indexOf(q) >= 0); });
    var segTabs = h('div', { class: 'ld-segs', role: 'tablist', 'aria-label': 'Which waitlist' }, SEGS.map(function (x) { var n = rows.filter(function (l) { return inSeg(l, x[0]); }).length; return h('button', { type: 'button', role: 'tab', 'aria-selected': sg === x[0] ? 'true' : 'false', class: 'ld-seg' + (sg === x[0] ? ' on' : ''), onclick: function () { S.lseg = x[0]; page(); } }, [x[1], h('b', { text: String(n) })]); }));
    var order = { fire: 0, hot: 1, warm: 2, cold: 3 };
    if (S.lsort === 'hot') list.sort(function (a, b) { return order[heatOf(a)] - order[heatOf(b)] || (b.score || 0) - (a.score || 0); });
    var search = h('input', { class: 'bt-in ad-search', type: 'search', placeholder: 'Search name, email, country, answers…', value: S.lq || '', 'aria-label': 'Search leads', oninput: function (e) { S.lq = e.target.value; var pos = e.target.selectionStart; page(); var n = root.querySelector('input[type=search]'); n.focus(); n.setSelectionRange(pos, pos); } });
    var heatChips = h('div', { class: 'ad-chips' }, [['all', 'Everyone']].concat(HEATS).map(function (x) {
      var n = x[0] === 'all' ? rows.length : rows.filter(function (l) { return heatOf(l) === x[0]; }).length;
      return h('button', { class: 'ad-fchip' + (hf === x[0] ? ' on' : ''), text: x[1] + ' · ' + n, onclick: function () { S.lheat = x[0]; page(); } });
    }));
    var allTags = []; LEAD_TAGS.forEach(function (x) { allTags.push(x[0]); }); rows.forEach(function (l) { segTags(l).forEach(function (t) { if (allTags.indexOf(t) < 0) allTags.push(t); }); });
    var tagChips = h('div', { class: 'ad-tags filt' }, allTags.map(function (t) {
      var n = rows.filter(function (l) { return segTags(l).indexOf(t) >= 0; }).length;
      return h('button', { type: 'button', class: 'ad-tag ad-tagbtn ' + (tf === t ? 'on' : 'none'), style: '--tg:' + leadTagColor(t), text: t + ' · ' + n, onclick: function () { S.ltag = tf === t ? '' : t; page(); } });
    }));
    var sortSel = h('select', { class: 'bt-in sm ld-sort', 'aria-label': 'Sort' }, [['new', 'Newest first'], ['hot', 'Hottest first']].map(function (x) { return h('option', { value: x[0], text: x[1], selected: (S.lsort || 'new') === x[0] ? 'selected' : null }); }));
    sortSel.addEventListener('change', function () { S.lsort = sortSel.value; page(); });
    var applied = rows.filter(function (l) { return l.applied_at; }).length;
    var head = h('tr', null, ['Name', 'Heat', 'Interested in / tags', 'Phone', 'Country', 'Applied', 'Joined'].map(function (t) { return h('th', { scope: 'col', text: t }); }));
    var trs = []; list.forEach(function (l) {
      var open = S.leadOpen === l.id;
      trs.push(h('tr', { class: 'ld-row' + (open ? ' open' : ''), tabindex: '0', role: 'button', 'aria-expanded': String(open), onclick: function () { S.leadOpen = open ? null : l.id; page(); }, onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); S.leadOpen = open ? null : l.id; page(); } } }, [
        h('td', null, [h('b', { text: [l.first_name, l.last_name].filter(Boolean).join(' ') || '(no name)' }), h('span', { class: 'ld-em', text: l.email })]),
        h('td', null, [heatPill(l)]),
        h('td', null, [h('div', { class: 'ad-tags sm' }, segTags(l).map(function (t) { return h('span', { class: 'ad-tag', style: '--tg:' + leadTagColor(t), text: t }); }))]),
        h('td', { text: l.phone || '' }), h('td', { text: l.country || '' }),
        h('td', { text: l.applied_at ? '✓ ' + new Date(l.applied_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '–' }),
        h('td', { text: new Date(l.created_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) })
      ]));
      if (open) trs.push(h('tr', { class: 'ld-open' }, [h('td', { colspan: '7' }, [leadDetail(l)])]));
    });
    return h('div', { class: 'ad-card ld-card' }, [
      h('div', { class: 'ld-top' }, [h('div', null, [h('h2', { class: 'ad-h2', text: 'Leads' }), h('p', { class: 'ad-muted', text: rows.length + ' people · ' + applied + ' applied · ' + rows.filter(function (l) { return /fire|hot/.test(heatOf(l)); }).length + ' hot or on fire' })]),
        h('div', { class: 'ld-acts' }, [h('a', { class: 'bt-btn ghost sm', href: 'apply.html', target: '_blank', rel: 'noopener', text: 'See the application' }), h('button', { class: 'bt-btn ghost sm', type: 'button', text: '⬇ Download CSV', onclick: function () { leadsCsv(list); } }), h('button', { class: 'bt-btn ghost sm', type: 'button', text: '↻ Refresh', onclick: function () { S.leads = null; page(); } })])]),
      segTabs, search, h('div', { class: 'ad-filtwrap' }, [heatChips, tagChips]), h('div', { class: 'ld-bar' }, [h('span', { class: 'ad-muted', text: 'Showing ' + list.length }), sortSel]),
      list.length ? h('div', { class: 'ld-scroll' }, [h('table', { class: 'ld-table' }, [h('thead', null, [head]), h('tbody', null, trs)])]) : h('p', { class: 'ad-muted', text: rows.length ? 'Nobody matches that search.' : 'No leads yet. They’ll appear here as soon as someone joins the waitlist.' })
    ]);
  }

  function clientList() {
    var q = S.q.toLowerCase();
    S.stf = S.stf || 'current';
    var passMeta = function (c) { var m = metaOf(c); if (S.stf !== 'all' && m.status !== S.stf) return false; if (S.tagf && !m.tags.some(function (x) { return x.t === S.tagf; })) return false; return true; };
    var list = S.clients.filter(function (c) {
      var f = S.filter === 'all' || (S.filter === 'me' ? c.is_admin : !c.is_admin && c.tier === S.filter);
      return f && (c.is_admin || passMeta(c)) && (!q || (c.email + ' ' + (c.full_name || '')).toLowerCase().indexOf(q) >= 0);
    });
    var search = h('input', { class: 'bt-in ad-search', type: 'search', placeholder: 'Search name or email', value: S.q, 'aria-label': 'Search clients', oninput: function (e) { S.q = e.target.value; var pos = e.target.selectionStart; page(); var n = root.querySelector('input[type=search]'); n.focus(); n.setSelectionRange(pos, pos); } });
    var count = function (f) { return S.clients.filter(function (c) { return f === 'all' || (f === 'me' ? c.is_admin : !c.is_admin && c.tier === f); }).length; };
    var filters = h('div', { class: 'ad-chips' }, [['all', 'Everyone'], ['private', '1:1 clients'], ['self_paced', 'Self-paced'], ['me', 'My test logins']].map(function (f) {
      return h('button', { class: 'ad-fchip' + (S.filter === f[0] ? ' on' : ''), text: f[1] + ' · ' + count(f[0]), onclick: function () { S.filter = f[0]; page(); } });
    }));
    var everyone = S.clients.filter(function (c) { return !c.is_admin; }).concat((S.invites || []).filter(function (i) { return !S.clients.some(function (c) { return String(c.email || '').toLowerCase() === String(i.email).toLowerCase(); }); }).map(inviteClient));
    var scount = function (v) { return everyone.filter(function (c) { return v === 'all' || metaOf(c).status === v; }).length; };
    var stchips = h('div', { class: 'ad-chips' }, [['current', 'Current'], ['past', 'Past'], ['all', 'Current + past']].map(function (f) {
      return h('button', { class: 'ad-fchip' + (S.stf === f[0] ? ' on' : ''), text: f[1] + ' · ' + scount(f[0]), onclick: function () { S.stf = f[0]; page(); } });
    }));
    var allTags = []; everyone.forEach(function (c) { metaOf(c).tags.forEach(function (x) { if (allTags.indexOf(x.t) < 0) allTags.push(x.t); }); });
    var tagchips = allTags.length ? h('div', { class: 'ad-tags filt' }, allTags.map(function (t) {
      return h('button', { type: 'button', class: 'ad-tag ad-tagbtn ' + (S.tagf === t ? 'on' : 'none'), style: '--tg:' + tagColor(t), text: t + ' · ' + everyone.filter(function (c) { return metaOf(c).tags.some(function (x) { return x.t === t; }); }).length, onclick: function () { S.tagf = S.tagf === t ? '' : t; page(); } });
    })) : null;
    filters = h('div', { class: 'ad-filtwrap' }, [filters, stchips, tagchips]);
    var cards = list.map(function (c) {
      var act = S.activity[c.id] || [], avail = toolsFor(c);
      var used = avail.filter(function (t) { return act.some(function (a) { return a.key === t.key; }); });
      var last = act.reduce(function (m, a) { return a.updated_at > m ? a.updated_at : m; }, '');
      var fresh = daysSince(c.last_seen_at) < 7;
      var tz = tzOf(c), al = bookingAlert(c), nw = winsAll().filter(function (w) { return w.c === c && !celebrated(c, w.id) && Date.now() - w.at < 21 * 86400000; }).length;
      return h('button', { class: 'ad-client has-photo', onclick: function () { openClient(c); } }, [photoBox(c, 'card'), h('div', { class: 'ad-client-b' }, [
        h('div', { class: 'ad-cn' }, [
          h('div', { class: 'ad-cn-t' }, [
            h('span', { class: 'ad-name', text: c.full_name || c.email }),
            h('span', { class: 'ad-muted', text: c.full_name ? c.email : '' })
          ]),
          h('span', { class: 'ad-badge ' + (c.is_admin ? 'me' : c.tier), text: c.is_admin ? 'You' : c.tier === 'private' ? '1:1' : 'Self-paced' })
        ]),
        h('div', { class: 'ad-prog' }, [h('div', { class: 'ad-bar' }, [h('div', { class: 'ad-barfill', style: 'width:' + Math.round(100 * used.length / avail.length) + '%' })]), h('span', { class: 'ad-prog-l', text: used.length + '/' + avail.length + ' tools' })]),
        h('div', { class: 'ad-dots', 'aria-hidden': 'true' }, avail.map(function (t) { return h('span', { class: 'ad-tdot' + (used.indexOf(t) >= 0 ? ' on' : ''), style: used.indexOf(t) >= 0 ? 'background:' + t.color : '', title: t.name }); })),
        tz ? h('span', { class: 'ad-loc' }, [h('span', { text: '📍 ' + placeOf(c) + ' · ' }), liveClock(tz)]) : h('span', { class: 'ad-loc muted', text: '📍 Timezone not set yet' }),
        h('span', { class: 'ad-meta' }, [h('span', { class: 'ad-live' + (fresh ? ' on' : '') }), 'Last in ' + when(c.last_seen_at) + (last ? ' · last saved ' + when(last) : '')]),
        al || nw ? h('div', { class: 'ad-flags' }, [al ? h('span', { class: 'ad-flag warn', text: '⚠ Next 1:1 not booked' }) : null, nw ? h('span', { class: 'ad-flag win', text: '🎉 ' + nw + ' new win' + (nw === 1 ? '' : 's') }) : null]) : null,
        tagPills(c, true)
      ])]);
    });
    // added in "Add a client" but not logged in yet: so she can set up their agreement before they arrive
    var joined = {}; S.clients.forEach(function (c) { joined[String(c.email || '').toLowerCase()] = 1; });
    var waiting = (S.invites || []).filter(function (i) { return !joined[String(i.email).toLowerCase()]; }).filter(function (i) {
      var f = S.filter === 'all' || (S.filter !== 'me' && i.tier === S.filter); return f && passMeta(inviteClient(i)) && (!q || (i.email + ' ' + (i.full_name || '')).toLowerCase().indexOf(q) >= 0); });
    var wcards = waiting.map(function (i) {
      var st = i.contract ? (i.contract_status === 'sent' ? 'Agreement ready to sign' : 'Agreement draft') : (i.tier === 'private' ? 'No agreement yet' : '');
      return h('button', { class: 'ad-client ad-waiting', onclick: function () { S.open = inviteClient(i); page(); window.scrollTo(0, 0); } }, [h('div', { class: 'ad-client-b' }, [
        h('div', { class: 'ad-cn' }, [h('div', { class: 'ad-cn-t' }, [h('span', { class: 'ad-name', text: i.full_name || i.email }), h('span', { class: 'ad-muted', text: i.full_name ? i.email : '' })]),
          h('span', { class: 'ad-badge ' + i.tier, text: i.tier === 'private' ? '1:1' : 'Self-paced' })]),
        h('span', { class: 'ad-meta' }, [h('span', { class: 'ad-live' }), 'Added ' + when(i.created_at) + ' · hasn’t logged in yet']),
        st ? h('div', { class: 'ad-flags' }, [h('span', { class: 'ad-flag' + (i.contract_status === 'sent' ? ' win' : ' warn'), text: (i.contract_status === 'sent' ? '✓ ' : '') + st })]) : null,
        tagPills(inviteClient(i), true)
      ])]);
    });
    return h('section', { class: 'ad-sec' }, [coachHome(), search, filters,
      wcards.length ? h('h3', { class: 'ad-h3 ad-wait-h', text: 'Added, waiting for them to log in (' + wcards.length + ')' }) : null,
      wcards.length ? h('div', { class: 'ad-grid' }, wcards) : null,
      wcards.length && cards.length ? h('h3', { class: 'ad-h3 ad-wait-h', text: 'In the app' }) : null,
      cards.length ? h('div', { class: 'ad-grid' }, cards) : wcards.length ? null : h('p', { class: 'ad-card', text: S.clients.length ? 'No one matches that.' : 'No clients yet. Once someone logs in to the app they’ll show up here.' })]);
  }

  function isPlay() { return !!window.BT_DEMO || (window.BT_CONFIG || {}).supabaseUrl === 'playground'; }
  // ---- Welcome email (1:1 or self-paced) + social media consent, shown at the top of each client ----
  function welcomeSentAt(c) { return c.invite ? c.invite.welcome_sent_at : coach(c).welcomeSent; }
  function welcomeBar(c) {
    if (c.is_admin) return null;
    var sent = welcomeSentAt(c), armed = false, first = String(c.full_name || '').split(' ')[0] || 'them';
    var msg = h('span', { class: 'ad-muted', role: 'status', text: sent ? '✓ Welcome email sent ' + when(sent) : 'Welcome email not sent yet' });
    function go(test, btn) {
      var was = btn.textContent; btn.disabled = true; btn.textContent = 'Sending…';
      var done = function (d) {
        btn.disabled = false; btn.textContent = was; armed = false; main.textContent = sent ? '✉️ Send welcome email again' : '✉️ Send welcome email';
        if (!d || !d.ok) { msg.textContent = (d && d.error) || 'Couldn’t send just now. Try again in a minute.'; return; }
        if (test) { toastA('Test sent to ' + d.to + ' ✓ Check your inbox.'); msg.textContent = 'Test sent to you ' + when(d.at); return; }
        sent = d.at; toastA('Welcome email sent to ' + first + ' ✓');
        if (c.invite) { c.invite.welcome_sent_at = d.at; if (!isPlay()) sb.from('invites').update({ welcome_sent_at: d.at }).eq('email', c.email).then(function (r) { if (r.error) console.warn('welcome_sent_at', r.error); }); page(); }
        else saveCoach(c, { welcomeSent: d.at });
      };
      if (isPlay()) { setTimeout(function () { done({ ok: true, to: test ? 'you' : c.email, at: new Date().toISOString() }); }, 500); return; }
      sb.auth.getSession().then(function (r) { var tok = r.data && r.data.session && r.data.session.access_token;
        return fetch('/.netlify/functions/send-welcome', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ email: c.email, name: c.full_name || '', tier: c.tier, test: !!test }) }); })
        .then(function (r) { return r.json(); }).then(done, function () { done(null); });
    }
    var main = h('button', { class: 'bt-btn lime sm', type: 'button', text: sent ? '✉️ Send welcome email again' : '✉️ Send welcome email', onclick: function (e) {
      if (!armed) { armed = true; e.target.textContent = 'Tap again to send to ' + c.email; setTimeout(function () { if (armed) { armed = false; e.target.textContent = sent ? '✉️ Send welcome email again' : '✉️ Send welcome email'; } }, 6000); return; }
      go(false, e.target);
    } });
    var test = h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Send me a test', onclick: function (e) { go(true, e.target); } });
    var prev = h('a', { class: 'ad-link', href: 'email-preview.html?n=' + encodeURIComponent(first) + (c.tier === 'self_paced' ? '&k=self' : ''), target: '_blank', rel: 'noopener', text: 'Preview it' });
    return h('div', { class: 'ad-welcome' + (sent ? ' sent' : '') }, [h('div', { class: 'ad-ct-acts' }, [main, test, prev]), msg]);
  }
  function consentChip(c) {
    if (c.is_admin) return null;
    var d = S.data[c.id], ct = d && d.contract, k = ct && ct.status === 'signed' && ct.signed ? ((ct.signed.client || {}).consent || 'none') : null;
    if (!d && !c.invite) return null;
    var t = { public: ['yes', 'Social media: YES, can be publicly identified'], anon: ['anon', 'Social media: yes, but keep identity confidential'], none: ['no', 'Social media: NO consent'] }[k] || ['wait', 'Social media: not answered yet (agreement not signed)'];
    return h('span', { class: 'ad-consent ' + t[0], title: 'From their signed agreement', text: '📣 ' + t[1] });
  }

  var LIVE = 'https://app.colourmeneurospicy.com.au'; // leads always get the real site, never Preview
  function appOrigin() { return /^https?:/.test(location.origin) && !window.BT_DEMO ? location.origin : 'https://app.colourmeneurospicy.com.au'; }
  function inviteClient(i) { return { id: 'invite:' + i.email, email: i.email, full_name: i.full_name || '', tier: i.tier, invite: i, created_at: i.created_at, status: i.status, tags: i.tags }; }
  function inviteClientView(c) {
    var i = c.invite, back = h('button', { class: 'bt-btn ghost', text: '← All clients', onclick: function () { S.open = null; page(); } });
    var link = appOrigin() + (i.tier === 'private' ? '/1to1' : '/course'), msg = h('p', { class: 'ad-muted', role: 'status' });
    var name = h('input', { class: 'bt-in', value: i.full_name || '', placeholder: 'First and last name', 'aria-label': 'Name' });
    var tier = h('select', { class: 'bt-in', 'aria-label': 'Access' }, [['private', '1:1 client'], ['self_paced', 'Self-paced']].map(function (x) { return h('option', { value: x[0], text: x[1], selected: i.tier === x[0] ? 'selected' : null }); }));
    var saveBtn = h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Save details', onclick: function () {
      sb.from('invites').update({ full_name: name.value.trim(), tier: tier.value }).eq('email', i.email).then(function (r) {
        if (r.error) { msg.textContent = 'Couldn’t save: ' + r.error.message; return; }
        i.full_name = name.value.trim(); i.tier = tier.value; S.open = inviteClient(i); page(); toastA('Saved ✓');
      });
    } });
    var copyBtn = h('button', { class: 'ad-copy', type: 'button', text: 'Copy their link', onclick: function (e) { var b = e.target; (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { b.textContent = 'Copied ✓'; }, function () { b.textContent = link; }); } });
    var head = h('div', { class: 'ad-card ad-wait-card' }, [
      h('h2', { class: 'ad-h2', text: i.full_name || i.email }),
      h('p', { class: 'ad-muted', text: i.email + ' · added ' + when(i.created_at) }),
      h('p', { class: 'ad-text', text: 'They haven’t logged in yet, so there’s no app activity to show. You can set up their details and agreement now: it’s all waiting for them the moment they first log in with this email.' }),
      h('div', { class: 'ad-form' }, [h('label', null, ['Name', name]), h('label', null, ['Access', tier]), saveBtn]), msg,
      h('div', { class: 'ad-linkcard ' + (i.tier === 'private' ? 'pink' : 'lime') }, [h('b', { text: 'Their link' }), h('code', { text: link }), copyBtn]),
      welcomeBar(c)
    ]);
    var off = !(S.invites || []).some(function (x) { return 'contract' in x; });
    var d = { contract: i.contract ? { terms: i.contract, status: i.contract_status || 'draft' } : null, contractOff: false };
    var ctc = off ? h('div', { class: 'ad-card ad-ct' }, [h('h3', { class: 'ad-h3', text: 'Package & agreement' }), h('p', { class: 'ad-muted', text: 'To set up an agreement before they log in, your database needs one quick update. Ask Claude for the “invite agreements” SQL to run in Supabase.' })]) : contractCard(c, d);
    var fcI = firstCallsBlock(c);
    return h('section', { class: 'ad-sec' }, [back, head, fcI ? h('div', { class: 'ad-card' }, [h('h3', { class: 'ad-h3', text: 'Calls so far' }), fcI]) : null, tagsCard(c), ctc]);
  }

  function openClient(c) {
    S.open = c; S.ctab = 'all'; page(); window.scrollTo(0, 0);
    Promise.all([
      sb.from('client_data').select('*').eq('user_id', c.id),
      sb.from('coach_notes').select('*').eq('client_id', c.id).order('created_at', { ascending: false }),
      sb.from('contracts').select('*').eq('user_id', c.id).maybeSingle().then(function (x) { return x; }, function () { return { data: null, error: true }; })
    ]).then(function (r) { S.data[c.id] = { rows: r[0].data || [], notes: r[1].data || [], contract: (r[2] && !r[2].error && r[2].data) || null, contractOff: !!(r[2] && r[2].error) }; if (S.open === c) page(); });
  }

  /* ---------- Their journey: one place for progress, every answer, coach notes and search ---------- */
  // which saved data belongs to which activity card in the course
  var RES_KEYS = { setup: ['cmn-companion#setup'], intent: ['cmn-companion#intent'], whatif: ['what-if-workout-v1'], vagal: ['bt-vwork'], breathe: ['bt-breath'], dose: ['bt-dose'], pause: ['bt-pause'], move: ['bt-move'],
    proof: ['bt-wins'], box: ['program-decoder-v1'], ub: ['understanding-bridge-v1'], rewind: ['rewind-v1'], comehome: ['coming-home-v3'], blueprint: ['emotional-blueprint-v1'], star: ['north-star-home-v1', 'star-goal-activity-v1', 'star-plan-v1'] };
  var INTENT_F = ['anchor', 'anchorStar', 'nsToward', 'nsAway', 'intention', 'want', 'feel', 'wantHave', 'wantBe', 'doneBeing', 'doneFeeling'];
  var SEARCH_CHIPS = [['Limiting beliefs', ['belief', 'not good enough', 'i can’t', 'i can\'t', 'not enough', 'i always', 'i never', 'i should', 'i’m not', 'i\'m not', 'i am not', 'story', 'program']], ['Dopamine', ['dopamine', 'dose', 'reward', 'motivation']], ['Anger', ['anger', 'angry', 'rage', 'frustrat', 'irritat', 'snap']],
    ['Fear', ['fear', 'scared', 'afraid', 'anxious', 'anxiety', 'worry']], ['Shame', ['shame', 'ashamed', 'embarrass', 'guilt']], ['Money', ['money', 'income', 'debt', 'pay', 'financ']], ['Relationships', ['partner', 'husband', 'wife', 'boyfriend', 'girlfriend', 'mum', 'mom', 'dad', 'friend']]];
  var APP_LOGO = (window.BT_DEMO ? '' : '/') + 'icons/icon-192.png';
  function resInfo(id) { return (window.BT_RESOURCES || []).filter(function (r) { return r.id === id; })[0] || { id: id, title: human(id) }; }
  function splitComp(v, part) {
    v = v || {}; var o = {};
    Object.keys(v).forEach(function (k) {
      if (k === 'j' || UI_KEY.test(k) || (part === 'setup' && k === 'done')) return;
      if (k === 'su' && part === 'setup') { o['Mini course steps finished'] = Object.keys(v.su || {}).sort(function (a, b) { return a - b; }).map(function (n) { return (n === '0' ? 'Intro' : 'Step ' + n) + ' · ' + new Date(v.su[n]).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }); }); return; }
      var isInt = INTENT_F.indexOf(k) >= 0 || /^ns|^anchor|^intent|^want|^feel/.test(k);
      if ((part === 'intent') === isInt) o[k] = v[k];
    });
    return o;
  }
  function dataFor(key, all) { var m = /^(.*)#(.*)$/.exec(key); return m ? splitComp(all[m[1]], m[2]) : all[key]; }
  // every answer as { q, a } so it can be searched and shown in the feed
  function flat(v, path, out) {
    out = out || []; if (isEmpty(v)) return out;
    if (typeof v === 'string') { if (/^data:|^\s*<svg/i.test(v) || /^\d{4}-\d{2}-\d{2}/.test(v) || v.trim().length < 2) return out; out.push({ q: path || 'Answer', a: v.trim() }); return out; }
    if (typeof v !== 'object') return out;
    if (Array.isArray(v)) { v.forEach(function (x, i) { flat(x, path, out); }); return out; }
    Object.keys(v).forEach(function (k) { if (UI_KEY.test(k) || /^(id|at|ts|t|date|created|updated|color|colour|img|image|photo|icon)$/i.test(k)) return; flat(v[k], /^\d+$/.test(k) ? path : human(k), out); });
    return out;
  }
  function notebookQA(lessonId, comp, l) {
    var j = (comp || {}).j || {}, out = [];
    Object.keys(j).forEach(function (k) {
      var m = /^(.*)_(\d+|n)$/.exec(k); if (!m || m[1] !== lessonId || !String(j[k] || '').trim()) return;
      var q = m[2] === 'n' ? 'Their notes' : l && l.prompts && l.prompts[+m[2]] ? l.prompts[+m[2]][0] : 'Question ' + (+m[2] + 1);
      out.push({ i: m[2] === 'n' ? 99 : +m[2], q: q, a: String(j[k]).trim() });
    });
    return out.sort(function (a, b) { return a.i - b.i; });
  }
  // the client's whole journey as sections: lessons + activity cards in course order, then anything else they've used
  function journeySections(c, all, rowBy) {
    var prog = all['bt-course'] || {}, done = prog.done || {}, doneAt = prog.doneAt || {}, open = weeksOpenFor(c), comp = all['cmn-companion'] || {};
    var secs = [], seenRes = {}, usedKeys = {}, actHome = {};
    courseData().weeks.forEach(function (w) { (w.lessons || []).forEach(function (l) { if (/^(activity|embodiment)/i.test(l.title)) (l.res || []).forEach(function (rid) { if (!actHome[rid]) actHome[rid] = l.id; }); }); });
    function addAct(rid, w, l, qa, at) {
      if (seenRes[rid]) return; seenRes[rid] = 1;
      var keys = RES_KEYS[rid] || [], data = keys.map(function (k) { usedKeys[k.split('#')[0]] = 1; return { key: k, v: dataFor(k, all) }; }).filter(function (x) { return !isEmpty(x.v); });
      var upd = keys.map(function (k) { var r = rowBy[k.split('#')[0]]; return r ? Date.parse(r.updated_at) : 0; }).reduce(function (x, y) { return Math.max(x, y); }, 0);
      var qa2 = (qa || []).slice(); data.forEach(function (x) { qa2 = qa2.concat(flat(x.v)); });
      secs.push({ id: 'r:' + rid, kind: 'act', w: w, l: l, res: rid, title: l && /^(activity|embodiment)/i.test(l.title) ? l.title.replace(/^(Activity|Embodiment):\s*/i, '') : resInfo(rid).title, done: (l && !!done[l.id]) || data.length > 0, at: upd || at, locked: w.week > open, data: data, qa: qa2 });
    }
    courseData().weeks.forEach(function (w) {
      (w.lessons || []).forEach(function (l) {
        var at = typeof done[l.id] === 'number' ? done[l.id] : doneAt[l.id] || null;
        var qa = notebookQA(l.id, comp, l), isAct = /^(activity|embodiment)/i.test(l.title) && (l.res || []).length;
        if (!isAct) secs.push({ id: 'l:' + l.id, kind: 'lesson', w: w, l: l, title: l.title, done: !!done[l.id], at: at, locked: w.week > open, qa: qa });
        (l.res || []).forEach(function (rid) { if (!isAct && actHome[rid] && actHome[rid] !== l.id) return; addAct(rid, w, l, isAct ? qa : [], at); });
      });
      (w.res || []).forEach(function (rid) { addAct(rid, w, null, [], null); });
    });
    usedKeys['bt-course'] = usedKeys['cmn-companion'] = usedKeys['cmn-1to1-dashboard'] = usedKeys['cmn-rep-results'] = 1;
    Object.keys(all).forEach(function (k) {
      if (usedKeys[k] || HIDDEN_KEYS[k] || isEmpty(all[k]) || /^bt-(tz|call-log|return)$/.test(k)) return;
      var t = TOOL_BY_KEY[k] || { name: human(k) };
      secs.push({ id: 'x:' + k, kind: 'act', extra: true, title: t.name, done: true, at: rowBy[k] ? Date.parse(rowBy[k].updated_at) : 0, data: [{ key: k, v: all[k] }], qa: flat(all[k]) });
    });
    return secs;
  }
  function hiTerms(q) {
    var s = String(q || '').trim().toLowerCase(); if (!s) return [];
    var chip = SEARCH_CHIPS.filter(function (x) { return x[0].toLowerCase() === s; })[0];
    return chip ? chip[1] : [s];
  }
  function markText(text, terms) {
    var el = h('span'); if (!terms.length) { el.textContent = text; return el; }
    var re = new RegExp('(^|[^a-z0-9])(' + terms.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'ig'), last = 0, m, s = String(text);
    while ((m = re.exec(s))) { var st0 = m.index + m[1].length; if (st0 > last) el.appendChild(document.createTextNode(s.slice(last, st0))); el.appendChild(h('mark', { text: m[2] })); last = st0 + m[2].length; if (!m[0].length) re.lastIndex++; }
    if (last < s.length) el.appendChild(document.createTextNode(s.slice(last)));
    return el;
  }
  function cnotes(c, id) { return ((coach(c).cnotes || {})[id]) || []; }
  function coachNoteBox(c, id, label) {
    var list = h('div', { class: 'jh-notes' }), ta = h('textarea', { class: 'bt-in jh-ta', rows: '2', placeholder: 'Your coach note on ' + (label || 'this') + ' (only you see this)', 'aria-label': 'Coach note' });
    function draw() {
      list.innerHTML = '';
      cnotes(c, id).forEach(function (n, i) {
        list.appendChild(h('div', { class: 'jh-note' }, [h('span', { class: 'jh-note-d', text: new Date(n.at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) }), h('p', { text: n.t }),
          h('button', { class: 'jh-note-x', type: 'button', 'aria-label': 'Delete this note', text: '✕', onclick: function () { var all2 = Object.assign({}, coach(c).cnotes || {}), arr = (all2[id] || []).slice(); arr.splice(i, 1); all2[id] = arr; saveCoach(c, { cnotes: all2 }, false); draw(); } })]));
      });
    }
    draw();
    return h('div', { class: 'jh-coach' }, [h('span', { class: 'jh-coach-k', text: '✎ Coach notes' }), list, h('div', { class: 'jh-coach-row' }, [ta,
      h('button', { class: 'bt-btn lime sm', type: 'button', text: 'Add note', onclick: function () { var t = ta.value.trim(); if (!t) return; var all2 = Object.assign({}, coach(c).cnotes || {}); all2[id] = (all2[id] || []).concat([{ t: t, at: Date.now() }]); saveCoach(c, { cnotes: all2 }, false); ta.value = ''; draw(); toastA('Note saved ✓'); } })])]);
  }
  function qaList(qa, terms) {
    return h('div', { class: 'jh-qa' }, qa.map(function (x) { return h('div', { class: 'jr-qa' }, [h('span', { class: 'jr-q', text: x.q }), h('blockquote', { class: 'ad-quote' }, [markText(x.a, terms)])]); }));
  }
  // the full detail of one lesson or activity
  function clientNotes(c) {
    var row = ((S.data[c.id] || {}).rows || []).filter(function (r) { return r.key === 'bt-notes'; })[0];
    var v = row ? (typeof row.value === 'string' ? parse(row.value) : row.value) : null;
    return (v && Array.isArray(v.list) ? v.list : []).slice().sort(function (a, b) { return b.at - a.at; });
  }
  function sectionBody(c, s, terms) {
    var kids = [];
    if (s.kind === 'lesson') {
      kids.push(h('p', { class: 'ad-muted', text: s.done ? '✓ Finished' + (s.at ? ' ' + new Date(s.at).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) : '') : s.locked ? '🔒 Not open for them yet' : 'Not finished yet' }));
      kids.push(s.qa.length ? h('div', null, [h('p', { class: 'ad-bk', text: 'Their reflections (Becoming Notebook)' }), qaList(s.qa, terms)]) : h('p', { class: 'ad-muted', text: 'No reflections written for this lesson yet.' }));
    } else {
      if (!s.data || !s.data.length) kids.push(h('p', { class: 'ad-muted', text: s.locked ? '🔒 Not open for them yet' : 'Nothing saved in this activity yet.' }));
      (s.data || []).forEach(function (x) {
        var k = x.key.split('#')[0], body = k === 'cmn-rep-results' ? repView(x.v) : k === 'bt-course' ? null : value(x.v);
        if ((s.data || []).length > 1) kids.push(h('p', { class: 'ad-bk', text: (TOOL_BY_KEY[k] || {}).name || human(k) }));
        if (terms.length) { var hits = flat(x.v).filter(function (q) { return matchQA(q, terms); }); if (hits.length) kids.push(h('div', { class: 'jh-hits' }, [h('p', { class: 'ad-bk', text: 'Matches' }), qaList(hits, terms)])); }
        if (body) kids.push(body);
      });
    }
    // their own sticky notes on this lesson (from the app's "My notes")
    var myNotes = clientNotes(c).filter(function (n) { return n.lesson === s.id; });
    if (myNotes.length) kids.push(h('div', { class: 'ad-cnotes' }, [h('p', { class: 'ad-bk', text: 'Their notes (' + myNotes.length + ')' })].concat(myNotes.map(function (n) {
      return h('div', { class: 'ad-cnote' }, [h('span', { class: 'ad-muted', text: new Date(n.at).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) + (n.edited ? ' · edited' : '') }), n.title ? h('b', { text: n.title }) : null, h('p', { text: n.text })]); }))));
    kids.push(coachNoteBox(c, s.id, s.title));
    return h('div', { class: 'jh-body' }, kids);
  }
  function termRe(terms) { return new RegExp('(^|[^a-z0-9])(' + terms.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'i'); }
  function matchQA(x, terms) { return termRe(terms).test(x.q + ' ' + x.a); }
  // each activity wears its own logo (the same one as in the app); lessons get a play button
  function actIcon(s) {
    if (s.kind !== 'act') return h('span', { class: 'jh-play', 'aria-hidden': 'true', text: '▶' });
    var rid = s.res || ((TOOL_BY_KEY[(s.data && s.data[0] && s.data[0].key || '').split('#')[0]] || {}).res);
    try { if (rid && window.BT_COURSE && window.BT_COURSE.emblem) { var e = window.BT_COURSE.emblem(rid); e.classList.add('jh-emb'); return e; } } catch (er) {}
    return h('img', { class: 'jh-logo', src: APP_LOGO, alt: '' });
  }
  function sectionRow(c, s, opts) {
    opts = opts || {};
    var st = s.done ? 'done' : s.locked ? 'locked' : 'todo', n = s.qa.length + cnotes(c, s.id).length;
    var ic = actIcon(s);
    var wrap = h('div', { class: 'jh-sec ' + s.kind + ' ' + st + (opts.next ? ' next' : '') + (opts.open ? ' open' : ''), id: 'jh-' + s.id.replace(/[^a-z0-9]+/gi, '-') });
    var body = null;
    var btn = h('button', { class: 'jh-row', type: 'button', 'aria-expanded': opts.open ? 'true' : 'false', onclick: function () {
      var on = wrap.classList.toggle('open'); btn.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (on && !body) { body = sectionBody(c, s, opts.terms || []); wrap.appendChild(body); } else if (body) body.hidden = !on;
    } }, [h('span', { class: 'jh-ic' }, [ic]), h('span', { class: 'jh-t' }, [h('b', { text: s.title }), h('span', { class: 'jh-s', text: (s.kind === 'act' ? 'Activity' : 'Lesson') + (s.w && opts.showWeek ? ' · ' + weekLabel(s.w) : '') + (n ? ' · ' + s.qa.length + ' answer' + (s.qa.length === 1 ? '' : 's') : '') + (cnotes(c, s.id).length ? ' · ✎ ' + cnotes(c, s.id).length : '') })]),
      h('span', { class: 'jh-st', text: opts.next ? 'Up next' : st === 'done' ? '✓' + (s.at ? ' ' + new Date(s.at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '') : st === 'locked' ? '🔒' : 'Not yet' }), h('span', { class: 'jh-chev', 'aria-hidden': 'true', text: '⌄' })]);
    wrap.appendChild(btn);
    if (opts.open) { body = sectionBody(c, s, opts.terms || []); wrap.appendChild(body); }
    return wrap;
  }
  function intentionsHome(c, all) {
    var v = all['cmn-companion'] || {}, star = v.anchorStar || v.anchor;
    var rows = [['I’m becoming', v.nsToward], ['I’m done being', v.nsAway], ['My why', v.intention], ['I want to feel', v.feel || v.want]].filter(function (r) { return r[1] && String(r[1]).trim(); });
    if (!star && !rows.length) return h('div', { class: 'jh-home empty' }, [h('b', { text: 'Their home screen' }), h('p', { class: 'ad-muted', text: 'They haven’t set their intentions yet.' })]);
    return h('div', { class: 'jh-home' }, [
      h('div', { class: 'jh-home-top' }, [h('img', { src: APP_LOGO, alt: '', class: 'jh-home-star' }), h('div', null, [h('span', { class: 'jh-home-k', text: 'Their home screen · North Star' }), h('b', { class: 'jh-home-w', text: star ? String(star) : '—' })])]),
      h('div', { class: 'jh-home-rows' }, rows.map(function (r) { return h('div', { class: 'jh-home-r' }, [h('span', { text: r[0] }), h('p', { text: String(r[1]) })]); })),
      coachNoteBox(c, 'home', 'their intentions')
    ]);
  }
  function journeyHub(c, all, rowBy) {
    S.jh = S.jh || {}; var st = S.jh[c.id] = S.jh[c.id] || { mode: 'lesson', q: '' };
    var secs = journeySections(c, all, rowBy), first = (c.full_name || c.email).replace(/^Example:\s*/i, '').split(' ')[0];
    var root = h('div', { class: 'jh' }), out = h('div', { class: 'jh-out' });
    var lessons = secs.filter(function (s) { return s.kind === 'lesson'; }), acts = secs.filter(function (s) { return s.kind === 'act' && !s.extra; });
    var lDone = lessons.filter(function (s) { return s.done; }).length, aDone = acts.filter(function (s) { return s.done; }).length;
    var nextS = secs.filter(function (s) { return !s.done && !s.locked && !s.extra; })[0];
    var lastS = secs.filter(function (s) { return s.at; }).sort(function (a, b) { return b.at - a.at; })[0];
    // up to now (course progress look)
    var bar = function (n, t, cls) { return h('div', { class: 'jh-bar ' + cls }, [h('div', { class: 'jh-bar-f', style: 'width:' + (t ? Math.round(100 * n / t) : 0) + '%' }), h('span', { text: n + ' of ' + t + (cls === 'l' ? ' lessons' : ' activities') })]); };
    root.appendChild(h('div', { class: 'jh-now' }, [
      h('p', { class: 'ad-jl-w', text: 'Up to now' }),
      bar(lDone, lessons.length, 'l'), bar(aDone, acts.length, 'a'),
      h('div', { class: 'jh-now-row' }, [
        lastS ? h('button', { class: 'jh-chip', type: 'button', onclick: function () { jump(lastS.id); } }, ['Last: ', h('b', { text: lastS.title }), ' · ' + when(new Date(lastS.at).toISOString())]) : null,
        nextS ? h('button', { class: 'jh-chip next', type: 'button', onclick: function () { jump(nextS.id); } }, ['Up next: ', h('b', { text: nextS.title })]) : h('span', { class: 'jh-chip', text: 'Everything open so far is done 🎉' }),
        nextS ? h('button', { class: 'ad-jl-nudge', type: 'button', title: 'Copy a reminder message', text: '💬', onclick: function (e) { copyText('Hey ' + first + '! Little nudge from me: have you had a chance to do “' + nextS.title.replace(/^(Lesson \d+|Activity|Bonus):\s*/i, '') + '” yet? 💛', e.target); } }) : null])
    ]));
    root.appendChild(intentionsHome(c, all));
    // view + search
    var q = h('input', { class: 'bt-in jh-q', type: 'search', placeholder: 'Search everything they’ve written… e.g. anger, dopamine, “not good enough”', value: st.q, 'aria-label': 'Search their answers' });
    var tabs = h('div', { class: 'jh-tabs', role: 'tablist' }, [['lesson', 'By lesson'], ['module', 'By module'], ['feed', 'Everything (feed)']].map(function (m) {
      return h('button', { class: 'jh-tab' + (st.mode === m[0] ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': st.mode === m[0] ? 'true' : 'false', text: m[1], onclick: function () { st.mode = m[0]; st.q = q.value; tabs.querySelectorAll('.jh-tab').forEach(function (b) { b.classList.toggle('on', b === this); b.setAttribute('aria-selected', b === this ? 'true' : 'false'); }, this); draw(); } });
    }));
    var chips = h('div', { class: 'jh-chips' }, SEARCH_CHIPS.map(function (x) { return h('button', { class: 'jh-sc', type: 'button', text: x[0], onclick: function () { q.value = x[0]; st.q = x[0]; draw(); } }); }));
    var t0; q.addEventListener('input', function () { clearTimeout(t0); t0 = setTimeout(function () { st.q = q.value; draw(); }, 250); });
    root.appendChild(h('div', { class: 'jh-tools' }, [tabs, h('div', { class: 'jh-search' }, [h('span', { 'aria-hidden': 'true', text: '🔍' }), q]), chips]));
    root.appendChild(out);
    function jump(id) { st.q = ''; q.value = ''; st.mode = 'lesson'; st.open = id; draw(); var el = document.getElementById('jh-' + id.replace(/[^a-z0-9]+/gi, '-')); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    function draw() {
      out.innerHTML = '';
      tabs.querySelectorAll('.jh-tab').forEach(function (b, i) { var on = ['lesson', 'module', 'feed'][i] === st.mode; b.classList.toggle('on', on); });
      var terms = hiTerms(st.q);
      if (terms.length) { // search results across everything, coach notes included
        var hits = [];
        secs.forEach(function (s) {
          var qa = s.qa.filter(function (x) { return matchQA(x, terms); });
          var ns = cnotes(c, s.id).filter(function (n) { return matchQA({ q: '', a: n.t }, terms); });
          if (qa.length || ns.length || matchQA({ q: '', a: s.title }, terms)) hits.push({ s: s, qa: qa, ns: ns });
        });
        cnotes(c, 'home').forEach(function () {});
        out.appendChild(h('p', { class: 'jh-count', text: hits.length ? hits.reduce(function (n, x) { return n + x.qa.length; }, 0) + ' answers in ' + hits.length + ' places for “' + st.q + '”' : 'Nothing found for “' + st.q + '”. Try a shorter word.' }));
        hits.forEach(function (x) {
          out.appendChild(h('div', { class: 'jh-hit ' + x.s.kind }, [
            h('button', { class: 'jh-hit-h', type: 'button', onclick: function () { jump(x.s.id); } }, [actIcon(x.s), h('b', { text: x.s.title }), x.s.w ? h('span', { class: 'jh-s', text: weekLabel(x.s.w) }) : null, h('span', { class: 'jh-open', text: 'Open →' })]),
            x.qa.length ? qaList(x.qa.slice(0, 12), terms) : null,
            x.ns.length ? h('div', { class: 'jh-notes' }, x.ns.map(function (n) { return h('div', { class: 'jh-note' }, [h('span', { class: 'jh-note-d', text: 'Your note' }), h('p', null, [markText(n.t, terms)])]); })) : null
          ]));
        });
        return;
      }
      if (st.mode === 'feed') {
        var withAns = secs.filter(function (s) { return s.qa.length || cnotes(c, s.id).length; }).sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
        if (!withAns.length) out.appendChild(h('p', { class: 'ad-muted', text: 'Nothing written yet. Their answers show here as soon as they start.' }));
        withAns.forEach(function (s) {
          out.appendChild(h('div', { class: 'jh-feed ' + s.kind }, [h('div', { class: 'jh-feed-h' }, [actIcon(s), h('b', { text: s.title }),
            h('span', { class: 'jh-s', text: (s.w ? weekLabel(s.w) + ' · ' : '') + (s.at ? new Date(s.at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '') })]), sectionBody(c, s, [])]));
        });
        return;
      }
      var groups = [], cur = null;
      secs.forEach(function (s) { var key = s.w ? 'w' + s.w.week : 'other'; if (!cur || cur.key !== key) { cur = { key: key, w: s.w, list: [] }; groups.push(cur); } cur.list.push(s); });
      groups.forEach(function (g) {
        var dn = g.list.filter(function (s) { return s.done; }).length, locked = g.list.every(function (s) { return s.locked; });
        var openWk = st.mode === 'module' || g.list.some(function (s) { return s.id === st.open || (!s.done && !s.locked); }) || g === groups[0];
        var det = h('details', { class: 'jh-wk' + (locked ? ' lock' : ''), open: openWk && !locked ? 'open' : null }, [h('summary', null, [h('span', { class: 'ad-jl-wt', text: g.w ? weekLabel(g.w) : 'Other tools they’ve used' }), h('span', { class: 'ad-jl-wc', text: locked ? '🔒 not open yet' : dn + '/' + g.list.length })])]);
        var inner = h('div', { class: 'jh-wk-b' });
        g.list.forEach(function (s) { inner.appendChild(sectionRow(c, s, { next: nextS && s.id === nextS.id, open: st.mode === 'module' ? (s.qa.length > 0 || (s.data || []).length > 0) : s.id === st.open, terms: [] })); });
        if (st.mode === 'module' && g.w) inner.appendChild(h('div', { class: 'jh-wk-note' }, [coachNoteBox(c, 'w:' + g.w.week, weekLabel(g.w))]));
        det.appendChild(inner); out.appendChild(det);
      });
      st.open = null;
    }
    draw();
    return root;
  }

  function clientView(c) {
    var d = S.data[c.id];
    var back = h('button', { class: 'bt-btn ghost', text: '← All clients', onclick: function () { S.open = null; page(); } });
    var phFile = h('input', { type: 'file', accept: 'image/*', class: 'bt-file', id: 'ad-ph-' + c.id, onchange: function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; squarePhoto(f).then(function (u) { saveCoach(c, { photo: u }); }); } });
    var viewHref = (window.BT_DEMO ? 'app.html?door=' + (c.tier === 'private' ? 'private' : 'course') + '&viewas=' : '/?viewas=') + encodeURIComponent(c.id);
    var head = h('div', { class: 'ad-chead' }, [
      h('div', { class: 'ad-ph-wrap' }, [photoBox(c, 'big'), h('label', { class: 'ad-ph-btn', for: 'ad-ph-' + c.id, title: 'Only you see this photo' }, [coach(c).photo ? 'Change photo' : 'Add a photo', phFile])]),
      h('div', { class: 'ad-chead-t' }, [h('h2', { class: 'ad-h2', text: c.full_name || c.email }),
        h('p', { class: 'ad-muted', text: c.email + ' · joined ' + when(c.created_at) + ' · last in ' + when(c.last_seen_at) }),
        tzOf(c) ? h('p', { class: 'ad-loc big' }, [h('span', { text: '📍 ' + placeOf(c) + ' · ' }), liveClock(tzOf(c)), h('span', { class: 'ad-muted', text: ' · ' + diffLabel(tzOf(c)) })]) : null,
        h('div', { class: 'ad-ct-acts' }, [h('span', { class: 'ad-badge ' + (c.is_admin ? 'me' : c.tier), text: c.is_admin ? 'You (test login)' : c.tier === 'private' ? '1:1 client' : 'Self-paced' }),
          h('a', { class: 'bt-btn lime sm', href: viewHref, target: window.BT_DEMO ? null : '_blank', rel: 'noopener', text: '👀 View their app (read-only)' })]),
        consentChip(c), welcomeBar(c)])
    ]);
    if (!d) return h('section', { class: 'ad-sec' }, [back, head, h('p', { class: 'ad-card ad-loading', text: 'Loading their answers…' })]);

    var all = {}, rowBy = {};
    d.rows.forEach(function (r) { all[r.key] = parse(r.value); rowBy[r.key] = r; });
    // two views of a client: everything (default) and their Becoming Book, exactly as they see it
    var ctab = S.ctab === 'book' ? 'book' : 'all';
    var ctabs = h('div', { class: 'ad-ctabs', role: 'tablist' }, [['all', 'Their details'], ['book', '📖 Their Becoming Book']].map(function (t) {
      return h('button', { class: 'ad-ctab' + (ctab === t[0] ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': ctab === t[0] ? 'true' : 'false', onclick: function () { S.ctab = t[0]; page(); window.scrollTo(0, 0); } }, [t[1]]);
    }));
    if (ctab === 'book') {
      window.__BT_COACHBOOK = { data: all, opts: { id: c.id, name: (c.full_name || '').split(' ')[0], tier: c.tier, profile: c, course: (S.settings || {}).course || null } };
      var src = window.BT_DEMO ? 'coach-book.html' : '/coach-book.html';
      return h('section', { class: 'ad-sec' }, [back, h('div', { class: 'ad-card' }, [head]), ctabs,
        h('p', { class: 'ad-muted', text: 'Read only. Their reflections, lesson notes, wins, proof, activities and milestones, just like they see it.' }),
        h('iframe', { class: 'ad-bookframe', src: src + '?c=' + encodeURIComponent(c.id) + '&t=' + Date.now(), title: 'Their Becoming Book' })]);
    }
    var avail = toolsFor(c);
    var extra = d.rows.filter(function (r) { return !TOOL_BY_KEY[r.key] && !HIDDEN_KEYS[r.key]; }).map(function (r) { return { key: r.key, name: human(r.key), note: 'Other saved answers', color: '#F6EFEC' }; });

    var journey = h('div', { class: 'ad-journey' }, avail.map(function (t, i) {
      var r = rowBy[t.key], n = r && t.key !== 'cmn-rep-results' && t.key !== 'bt-course' ? countAnswers(all[t.key]) : 0;
      return h('a', { class: 'ad-jt' + (r ? ' on' : ''), href: '#tool-' + t.key, style: (r ? 'background:' + t.color + ';' : '') + 'animation-delay:' + (i * 50) + 'ms', onclick: function (e) {
        e.preventDefault(); var el = document.getElementById('tool-' + t.key); if (el) { el.open = true; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      } }, [h('span', { class: 'ad-jn', text: t.name }), h('span', { class: 'ad-js', text: r ? (n ? n + ' answer' + (n === 1 ? '' : 's') + ' · ' : '') + when(r.updated_at) : 'Not opened yet' })]);
    }));

    var started = avail.concat(extra).filter(function (t) { return rowBy[t.key]; })
      .sort(function (a, b) { return (rowBy[b.key].updated_at || '').localeCompare(rowBy[a.key].updated_at || ''); });
    var sections = started.length ? started.map(function (t, i) {
      var v = all[t.key], body;
      if (t.key === 'cmn-rep-results') body = repView(v);
      else if (t.key === 'cmn-1to1-dashboard') body = oneOnOneView(v, all);
      else if (t.key === 'bt-course') body = courseProgressView(v, c);
      else if (t.key === 'cmn-companion') body = companionView(v);
      else body = value(v);
      var n = t.key === 'cmn-rep-results' || t.key === 'bt-course' ? 0 : countAnswers(v);
      var recent = daysSince(rowBy[t.key].updated_at) < 2 && i === 0;
      return h('details', { class: 'ad-tool', id: 'tool-' + t.key, open: recent ? 'open' : null, style: '--tc:' + t.color }, [
        h('summary', null, [h('span', { class: 'ad-tswatch' }), h('span', { class: 'ad-tt' }, [h('span', { class: 'ad-tn', text: t.name }), h('span', { class: 'ad-muted', text: t.note })]),
          h('span', { class: 'ad-tmeta', text: (n ? n + (n === 1 ? ' answer · ' : ' answers · ') : '') + when(rowBy[t.key].updated_at) })]),
        h('div', { class: 'ad-tbody' }, [body || h('p', { class: 'ad-muted', text: 'Opened, but nothing filled in yet.' })])
      ]);
    }) : [h('p', { class: 'ad-card', text: 'Nothing saved yet. Their answers appear here as soon as they start a tool.' })];

    return h('section', { class: 'ad-sec' }, [back, h('div', { class: 'ad-cols' }, [
      h('div', { class: 'ad-main' }, [
        h('div', { class: 'ad-card' }, [head]), ctabs,
        c.is_admin ? null : tagsCard(c),
        c.is_admin ? null : mapCard(c, all),
        c.is_admin ? null : loopsCard(c),
        sessionsCard(c),
        h('h3', { class: 'ad-h3', text: 'Their journey' }),
        h('div', { class: 'ad-card' }, [journeyHub(c, all, rowBy)]),
        c.tier === 'private' || c.is_admin ? profilesCard(c, all) : null,
        c.tier === 'private' || c.is_admin ? insightCard(c, all) : null,
        contractCard(c, d),
        paymentsCard(c),
        h('details', { class: 'ad-raw' }, [h('summary', { text: 'All saved data, tool by tool (the old view)' }), h('div', { class: 'ad-tools' }, sections)])
      ]),
      h('aside', { class: 'ad-side' }, [timeCard(c), notesCard(c, d), detailsCard(c)])
    ])]);
  }

  function detailsCard(c) {
    var name = h('input', { class: 'bt-in', value: c.full_name || '', 'aria-label': 'Name' });
    var tier = h('select', { class: 'bt-in', 'aria-label': 'Access' }, [
      h('option', { value: 'self_paced', text: 'Self-paced (Companion only)', selected: c.tier === 'self_paced' ? 'selected' : null }),
      h('option', { value: 'private', text: '1:1 client (+ 1:1 extras)', selected: c.tier === 'private' ? 'selected' : null })
    ]);
    var start = h('input', { class: 'bt-in', type: 'date', value: c.program_start || '', 'aria-label': 'Program start date' });
    var save = h('button', { class: 'bt-btn', text: 'Save details', onclick: function () {
      save.textContent = 'Saving…';
      sb.from('profiles').update({ full_name: name.value.trim(), tier: tier.value, program_start: start.value || null }).eq('id', c.id).then(function (r) {
        if (r.error) { save.textContent = 'Couldn’t save'; return; }
        c.full_name = name.value.trim(); c.tier = tier.value; c.program_start = start.value || null; save.textContent = 'Saved ✓';
      });
    } });
    var wk = c.program_start ? Math.floor((Date.now() - new Date(c.program_start)) / (7 * 86400000)) + 1 : null;
    var unl = (S.settings.unlocks || {})[c.id], maxW = courseData().weeks.reduce(function (m, w) { return Math.max(m, w.week); }, 1);
    var drip = h('select', { class: 'bt-in', 'aria-label': 'Course weeks open' }, [h('option', { value: '', text: 'Normal: a week at a time, up to Week ' + (spCap() + 1) + ' for now', selected: unl == null ? 'selected' : null })]
      .concat(Array.from({ length: Math.max(0, maxW - 1) }, function (_, i) { var n = i + 2; return h('option', { value: String(n), text: 'Open up to Week ' + (n + 1) + ' now', selected: unl === n ? 'selected' : null }); }))
      .concat([h('option', { value: 'all', text: 'Open every week now', selected: unl === 'all' ? 'selected' : null })]));
    var dripMsg = h('span', { class: 'ad-muted', role: 'status' });
    drip.addEventListener('change', function () {
      var u = Object.assign({}, S.settings.unlocks || {}), v = drip.value;
      if (!v) delete u[c.id]; else u[c.id] = v === 'all' ? 'all' : Number(v);
      sb.from('app_settings').upsert({ key: 'unlocks', value: u, updated_at: new Date().toISOString() }).then(function (r) { dripMsg.textContent = r.error ? 'Couldn’t save' : 'Saved ✓'; if (!r.error) S.settings.unlocks = u; });
    });
    var weekCtl = drip;
    if (c.tier === 'private') {
      // 1:1: weeks stay locked until Sav opens them, one at a time
      var cur = unl === 'all' ? maxW : typeof unl === 'number' ? unl : 1, first = (c.full_name || 'them').replace(/^Example:\s*/, '').split(' ')[0];
      var setCap = function (v) {
        var u = Object.assign({}, S.settings.unlocks || {}); u[c.id] = v;
        dripMsg.textContent = 'Saving…';
        sb.from('app_settings').upsert({ key: 'unlocks', value: u, updated_at: new Date().toISOString() }).then(function (r) {
          if (r.error) { dripMsg.textContent = 'Couldn’t save'; return; } S.settings.unlocks = u; page();
          // tell them: a phone notification + an email that their next week is open
          var wn = v === 'all' ? null : Number(v);
          if (wn && wn > cur && isPlay() && wn > spCap()) { S.settings.spCap = wn; sb.from('app_settings').upsert({ key: 'spCap', value: wn, updated_at: new Date().toISOString() }); setTimeout(function () { toastA('Week ' + (wn + 1) + ' is now open for self-paced clients too (playground: no emails sent).'); }, 600); return; }
          if (wn && wn > cur && !(c.email || '').match(/sample\.test$/)) {
            var wObj = courseData().weeks.filter(function (x) { return x.week === wn; })[0];
            sb.auth.getSession().then(function (ss) { var tok = ss.data && ss.data.session && ss.data.session.access_token; if (!tok) return;
              var tell = fetch('/.netlify/functions/notify-client', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ to: c.id, type: 'week', week: wn, title: wObj ? wObj.title : '', lessons: wObj ? (wObj.lessons || []).filter(function (l) { return !l.optional; }).map(function (l) { return String(l.title || '').replace(/^Activity:\s*/, ''); }).slice(0, 8) : [] }) }).then(function (x) { return x.json(); }).then(function (o) {
                toastA('Week ' + wn + ' is open for ' + first + '. ' + (o.push ? 'Phone notification sent. ' : 'No phone notifications on for them. ') + (o.email ? 'Email sent.' : o.emailSetup ? 'Email isn’t set up yet.' : 'Email didn’t send.'));
              });
              // self-paced clients follow the furthest week you've opened for a 1:1 client
              if (wn > spCap()) {
                S.settings.spCap = wn;
                fetch('/.netlify/functions/week-unlocks-now', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ week: wn }) }).then(function (x) { return x.json(); }).then(function (o) {
                  var n = (o.told || []).length;
                  setTimeout(function () { toastA('Week ' + (wn + 1) + ' is now open for self-paced clients too' + (n ? '. Told ' + n + ' of them (the rest get it when their week comes round).' : '. Each of them gets it when their week comes round.')); }, 2500);
                }).catch(function () {});
              }
              return tell;
            }).catch(function () {});
          }
        });
      };
      weekCtl = h('div', { class: 'ad-weeklock' }, [
        h('div', { class: 'ad-wl-row', role: 'list' }, Array.from({ length: maxW }, function (_, i) { var n = i + 1, on = n <= cur; return h('span', { class: 'ad-wl-w' + (on ? ' on' : ''), role: 'listitem', title: 'Week ' + (n + 1) + (on ? ' open' : ' locked'), text: (on ? '' : '🔒 ') + (n + 1) }); })),
        h('p', { class: 'ad-muted', text: cur >= maxW ? 'Every week is open for ' + first + '.' : 'Open for ' + first + ': up to Week ' + (cur + 1) + '. Week ' + (cur + 2) + ' stays locked until you open it.' }),
        h('div', { class: 'ad-wl-acts' }, [
          cur < maxW ? h('button', { class: 'bt-btn lime', type: 'button', text: 'Unlock Week ' + (cur + 2) + ' for ' + first + ' →', onclick: function () { setCap(cur + 1); } }) : null,
          cur > 1 ? h('button', { class: 'bt-btn ghost', type: 'button', text: 'Lock Week ' + (cur + 1) + ' again', onclick: function () { setCap(cur - 1); } }) : null
        ])
      ]);
    }
    return h('div', { class: 'ad-card' }, [
      h('h3', { class: 'ad-h3', text: 'Their details' }),
      wk && wk > 0 ? h('p', { class: 'ad-week' }, [h('b', { text: 'Week ' + wk }), ' since they started']) : null,
      h('label', { class: 'ad-field' }, ['Name', name]), h('label', { class: 'ad-field' }, ['Access', tier]), h('label', { class: 'ad-field' }, ['Program start (week 1 opens this day)', start]), save,
      c.tier === 'private' ? h('div', { class: 'ad-field' }, [h('span', { text: '1:1 weeks open (you unlock each week)' }), weekCtl]) : h('label', { class: 'ad-field' }, ['Course weeks open', drip]), c.tier === 'private' ? null : h('p', { class: 'ad-muted', text: 'Self-paced clients only go as far as your 1:1 clients: up to Week ' + (spCap() + 1) + ' for now (and never more than one new week every 7 days from their start). When you unlock the next week for a 1:1 client it opens for them too, with a notification and an email.' }), dripMsg,
      loginHelp(c)
    ]);
  }
  // Login help: passwords are stored scrambled, so nobody (not even you) can see them. You can set a new one for them.
  function loginHelp(c) {
    var first = (c.full_name || 'them').replace(/^Example:\s*/, '').split(' ')[0];
    var pw = h('input', { class: 'bt-in', type: 'text', autocomplete: 'off', placeholder: 'New password (8+ characters)', 'aria-label': 'New password for ' + first });
    var msg = h('span', { class: 'ad-muted', role: 'status' });
    var gen = function () { var w = ['spark', 'calm', 'brave', 'sunny', 'steady', 'bloom', 'glow', 'river', 'maple', 'coral'], a = w[Math.floor(Math.random() * w.length)], b = w[Math.floor(Math.random() * w.length)]; pw.value = a.charAt(0).toUpperCase() + a.slice(1) + '-' + b + '-' + (100 + Math.floor(Math.random() * 900)); };
    var go = function (btn) {
      var v = pw.value.trim(); if (v.length < 8) { msg.textContent = 'Make it at least 8 characters.'; return; }
      btn.disabled = true; msg.textContent = 'Saving…';
      sb.auth.getSession().then(function (ss) { var tok = ss.data && ss.data.session && ss.data.session.access_token;
        return fetch('/.netlify/functions/admin-user', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ id: c.id, action: 'password', password: v }) }).then(function (r) { return r.json(); });
      }).then(function (o) { btn.disabled = false; msg.textContent = o && o.ok ? 'Saved ✓ ' + first + ' can log in with “' + v + '” now. Send it to them privately; they can change it in their profile.' : 'Couldn’t save: ' + ((o && o.error) || 'try again'); })
        .catch(function () { btn.disabled = false; msg.textContent = 'Couldn’t save. Check your internet and try again.'; });
    };
    var btn = h('button', { class: 'bt-btn lime', type: 'button', text: 'Set password', onclick: function () { go(btn); } });
    return h('div', { class: 'ad-field ad-login' }, [h('span', { text: 'Login help' }),
      h('p', { class: 'ad-muted', text: 'Passwords are stored scrambled, so no one can see them, including you. If ' + first + ' is locked out, set a new one here and send it to them. They can also always log in with a 6-digit code to their email.' }),
      h('div', { class: 'ad-row' }, [pw, h('button', { class: 'bt-btn ghost', type: 'button', text: 'Make one up', onclick: gen }), btn]), msg]);
  }

  /* ---------- package + coaching agreement ---------- */
  function contractCard(c, d) {
    var C = window.BT_CONTRACT; if (!C) return null;
    var ct = d.contract, first = (c.full_name || 'them').replace(/^Example:\s*/, '').split(' ')[0];
    var card = h('div', { class: 'ad-card ad-ct' });
    var title = h('div', { class: 'ad-ct-top' }, [h('h3', { class: 'ad-h3', text: 'Package & agreement' }),
      h('span', { class: 'ad-ct-st ' + (ct ? ct.status : 'none'), text: !ct ? 'No agreement yet' : ct.status === 'signed' ? '✓ Signed ' + new Date(ct.signed_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : ct.status === 'sent' ? (c.invite ? 'Ready: opens when ' + first + ' first logs in' : 'Waiting for ' + first + ' to sign') : 'Draft' })]);
    card.appendChild(title);
    if (d.contractOff) { card.appendChild(h('p', { class: 'ad-muted', text: 'Agreements need one quick database update before they work. Ask Claude for the “contracts” SQL to run in Supabase.' })); return card; }
    function save(terms, status, extra) {
      var row = Object.assign({ user_id: c.id, terms: terms, status: status, updated_at: new Date().toISOString() }, extra || {});
      // added but not logged in yet: the agreement waits on their invite, and moves across the moment they first log in
      var go = c.invite ? sb.from('invites').update({ contract: terms, contract_status: status }).eq('email', c.email) : sb.from('contracts').upsert(row);
      return go.then(function (r) {
        if (r.error && c.invite) { toastA('Couldn’t save: your database needs one quick update first. Ask Claude for the “invite agreements” SQL.'); return; }
        if (!r.error && c.invite) { c.invite.contract = terms; c.invite.contract_status = status; }
        if (r.error) { alert0('Couldn’t save: ' + r.error.message); toastA('Couldn’t save the agreement: ' + r.error.message); return; }
        var was = (d.contract || {}).status; d.contract = Object.assign({}, d.contract || {}, row); page();
        toastA(c.invite ? (status === 'sent' ? 'Saved ✓ ' + first + '’s app opens on the agreement as soon as they first log in.' : 'Saved as a draft ✓ ' + first + ' won’t see it until you send it.') : status === 'sent' ? (was === 'sent' ? 'Agreement updated ✓ ' + first + ' sees the changes straight away.' : 'Sent ✓ ' + first + '’s app now opens on the agreement until they sign.') : 'Saved as a draft ✓ ' + first + ' can’t see it until you send it.');
      }, function (e) { toastA('Couldn’t save the agreement. Check your internet and try again.'); });
    }
    var msgEl = h('p', { class: 'ad-muted', role: 'status' }); function alert0(t) { msgEl.textContent = t; }
    if (ct && ct.status === 'signed' && ct.signed) {
      var sv = ct.signed.terms || {}, pl = C.planLines(sv);
      card.appendChild(h('div', { class: 'ad-facts' }, [
        fact('Package', (sv.package || '1:1') + ' · ' + (sv.programs || []).join(' + ')), fact('Length', (sv.ongoing ? 'Ongoing' : (sv.weeks || 8) + ' weeks') + ' from ' + C.fmtDate(sv.start)),
        fact('Investment', C.money(sv.amount)), fact('Payment plan', pl.line),
        fact('Marketing consent', ({ none: 'No consent', anon: 'Yes, identity confidential', public: 'Yes, publicly identified' })[(ct.signed.client || {}).consent] || 'No consent (left blank)'),
        fact('Signed as', (ct.signed.client || {}).signedName || '')
      ]));
      var holder = h('div');
      card.appendChild(h('div', { class: 'ad-ct-acts' }, [
        h('button', { class: 'bt-btn lime', type: 'button', text: 'View signed copy', onclick: function (e) { if (holder.firstChild) { holder.innerHTML = ''; e.target.textContent = 'View signed copy'; return; } holder.appendChild(C.render(ct.signed.terms, ct.signed.client, { signed: { client: ct.signed.client, signed_at: ct.signed_at } }).node); e.target.textContent = 'Hide signed copy'; } }),
        h('button', { class: 'bt-btn ghost', type: 'button', text: '⬇ Download PDF', onclick: function () { if (window.BT_COURSE && window.BT_COURSE.contractPdf) window.BT_COURSE.contractPdf(ct, h); } }),
        h('button', { class: 'bt-btn ghost', type: 'button', text: 'Start a new agreement', onclick: function (e) {
          if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again: the signed copy is kept in their history'; return; }
          var t = Object.assign({}, ct.signed.terms); t.archive = (ct.terms.archive || []).concat([{ signed: ct.signed, signed_at: ct.signed_at }]);
          save(t, 'draft', { signed: null, signed_at: null });
        } })
      ]), holder);
      if ((ct.terms.archive || []).length) card.appendChild(h('p', { class: 'ad-muted', text: ct.terms.archive.length + ' earlier signed agreement' + (ct.terms.archive.length === 1 ? '' : 's') + ' kept in their history.' }));
      return card;
    }
    // edit form
    var t = Object.assign(C.defaults(c.program_start || undefined), ct ? ct.terms : {});
    t.inclusions = Object.assign({}, C.defaults().inclusions, t.inclusions || {}); t.bespoke = Object.assign({ per: '', freq: '', count: '', notes: '' }, t.bespoke || {});
    var pkg = h('select', { class: 'bt-in', 'aria-label': 'Package' }, ['1:1', 'Group', 'Self-paced'].map(function (x) { return h('option', { value: x, text: x, selected: t.package === x ? 'selected' : null }); }));
    var progs = h('div', { class: 'ad-ct-chk' }, C.PROGRAMS.concat((t.programs || []).filter(function (x) { return C.PROGRAMS.indexOf(x) < 0; })).map(function (pn) { var cb = h('input', { type: 'checkbox', value: pn }); cb.checked = (t.programs || []).indexOf(pn) >= 0; return h('label', { class: 'cb-check' }, [cb, pn]); }));
    var incl = h('div', { class: 'ad-ct-chk col' }, C.INCL.map(function (x) { var cb = h('input', { type: 'checkbox', value: x[0] }); cb.checked = !!t.inclusions[x[0]]; return h('label', { class: 'cb-check' }, [cb, h('span', null, [x[1], x[0] === 'library' ? h('span', { class: 'ad-ct-note', text: ' Opens the resource library in their app. The library isn’t built yet: Claude will remind you.' }) : null])]); }));
    var PER = ['Week', 'Fortnight', 'Month'];
    function perSel(v) { return h('select', { class: 'bt-in sm' }, PER.map(function (x) { return h('option', { value: x, text: 'per ' + x.toLowerCase(), selected: v === x ? 'selected' : null }); })); }
    var gN = h('input', { class: 'bt-in sm', type: 'number', min: '0', value: t.group.n }), gP = perSel(t.group.per), oN = h('input', { class: 'bt-in sm', type: 'number', min: '0', value: t.one.n }), oP = perSel(t.one.per);
    var weeks = h('input', { class: 'bt-in', type: 'number', min: '1', value: t.weeks }), start = h('input', { class: 'bt-in', type: 'date', value: t.start || '' });
    var ongoing = h('input', { type: 'checkbox' }); ongoing.checked = !!t.ongoing;
    var amount = h('input', { class: 'bt-in', type: 'number', min: '0', step: '1', value: t.amount });
    var bPer = h('input', { class: 'bt-in sm', type: 'number', min: '0', placeholder: 'Amount', value: t.bespoke.per }), bFreq = h('select', { class: 'bt-in sm' }, ['week', 'fortnight', 'month', 'payment'].map(function (x) { return h('option', { value: x, text: 'per ' + x, selected: t.bespoke.freq === x ? 'selected' : null }); })), bCount = h('input', { class: 'bt-in sm', type: 'number', min: '1', placeholder: 'How many', value: t.bespoke.count }), bNotes = h('input', { class: 'bt-in', placeholder: 'Notes (e.g. first payment due on…)', value: t.bespoke.notes });
    var bespokeBox = h('div', { class: 'ad-ct-bes', hidden: t.plan !== 'bespoke' }, [h('div', { class: 'ad-ct-inline' }, [bPer, bFreq, bCount]), bNotes]);
    var planBox = h('div', { class: 'ad-ct-plans', role: 'radiogroup', 'aria-label': 'Payment plan' }, ['full', 'in4', 'weekly', 'bespoke'].map(function (k) {
      var P = C.PLANS[k];
      return h('button', { class: 'ad-ct-plan' + (t.plan === k ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': t.plan === k ? 'true' : 'false', onclick: function () { t.plan = k; if (P.total) amount.value = P.total; bespokeBox.hidden = k !== 'bespoke'; Array.prototype.forEach.call(planBox.children, function (b) { b.classList.toggle('on', b === this); b.setAttribute('aria-checked', b === this ? 'true' : 'false'); }, this); } }, [h('b', { text: P.label }), h('span', { text: k === 'bespoke' ? 'Set your own' : P.line.replace(/^[^:]+: /, '') }), P.total ? h('span', { class: 'ad-muted', text: 'Total ' + C.money(P.total) }) : null]);
    }));
    function bespokeTotal() { var v = Number(bPer.value) * Number(bCount.value); if (v) amount.value = v; }
    bPer.addEventListener('input', bespokeTotal); bCount.addEventListener('input', bespokeTotal);
    function read() {
      return Object.assign({}, ct ? ct.terms : {}, { package: pkg.value, programs: Array.prototype.filter.call(progs.querySelectorAll('input'), function (x) { return x.checked; }).map(function (x) { return x.value; }),
        inclusions: Array.prototype.reduce.call(incl.querySelectorAll('input'), function (o, x) { o[x.value] = x.checked; return o; }, {}),
        group: { n: Number(gN.value) || 0, per: gP.value }, one: { n: Number(oN.value) || 0, per: oP.value }, weeks: Number(weeks.value) || 8, ongoing: ongoing.checked, start: start.value,
        plan: t.plan, amount: Number(amount.value) || 0, bespoke: { per: bPer.value, freq: bFreq.value, count: bCount.value, notes: bNotes.value.trim() }, coach: 'Savannah Barber' });
    }
    var prev = h('div');
    card.appendChild(h('div', { class: 'ad-ct-form' }, [
      h('label', { class: 'ad-field' }, ['Package', pkg]),
      h('div', { class: 'ad-field' }, [h('span', { text: 'Program' }), progs]),
      h('div', { class: 'ad-field wide' }, [h('span', { text: 'Inclusions' }), incl]),
      h('div', { class: 'ad-field' }, [h('span', { text: 'Group 1 hour sessions' }), h('div', { class: 'ad-ct-inline' }, [gN, gP])]),
      h('div', { class: 'ad-field' }, [h('span', { text: 'Individual 1 hour sessions' }), h('div', { class: 'ad-ct-inline' }, [oN, oP])]),
      h('div', { class: 'ad-field' }, [h('span', { text: 'How long (weeks)' }), weeks, h('label', { class: 'cb-check' }, [ongoing, 'Ongoing (month to month, no set length)'])]),
      h('label', { class: 'ad-field' }, [h('span', null, ['Start date ', h('span', { class: 'ad-muted', text: '(no fixed end date, in case they extend)' })]), start]),
      h('div', { class: 'ad-field wide' }, [h('span', { text: 'Payment plan' }), planBox, bespokeBox]),
      h('label', { class: 'ad-field' }, ['Investment (AUD, total)', amount])
    ]));
    var status = ct ? ct.status : 'draft';
    card.appendChild(h('div', { class: 'ad-ct-acts' }, [
      status === 'sent' ? h('button', { class: 'bt-btn lime', type: 'button', text: 'Update the agreement', onclick: function () { save(read(), 'sent'); } })
        : h('button', { class: 'bt-btn lime', type: 'button', text: 'Send to ' + first + ' to sign →', onclick: function (e) { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again: their app opens on the agreement until they sign'; return; } save(read(), 'sent'); } }),
      status === 'sent' ? h('button', { class: 'bt-btn ghost', type: 'button', text: 'Take it back to draft', onclick: function () { save(read(), 'draft'); } }) : h('button', { class: 'bt-btn ghost', type: 'button', text: 'Save draft', onclick: function () { save(read(), 'draft'); } }),
      h('button', { class: 'bt-btn ghost', type: 'button', text: 'Preview what they’ll see', onclick: function (e) { if (prev.firstChild) { prev.innerHTML = ''; return; } prev.appendChild(C.render(read(), { name: c.full_name, email: c.email }, {}).node); } })
    ]), msgEl, prev);
    if (status === 'sent') card.appendChild(h('p', { class: 'ad-muted', text: c.invite ? 'Ready and waiting: the moment they first log in, their app opens on this agreement until they sign. You can still change it.' : 'Their app opens on this agreement until they sign. Changes you save here show up for them straight away.' }));
    return card;
  }
  function fact(k, v) { return h('div', { class: 'ad-fact' }, [h('span', { class: 'ad-fk', text: k }), h('span', { text: v || '—' })]); }
  function notesCard(c, d) {
    var nb = h('textarea', { class: 'bt-in ad-ta', placeholder: 'Session notes, follow-ups, wins… only you can see these', 'aria-label': 'New note' });
    return h('div', { class: 'ad-card ad-notes' }, [
      h('h3', { class: 'ad-h3', text: 'Your private notes' }), nb,
      h('button', { class: 'bt-btn lime', text: 'Add note', onclick: function () {
        var v = nb.value.trim(); if (!v) return;
        sb.from('coach_notes').insert({ client_id: c.id, body: v }).select().then(function (r) { if (!r.error) { d.notes.unshift(r.data[0]); page(); } });
      } })
    ].concat(d.notes.map(function (n) {
      var del = h('button', { class: 'ad-del', text: 'Delete', onclick: function () {
        if (del.dataset.sure) sb.from('coach_notes').delete().eq('id', n.id).then(function () { d.notes = d.notes.filter(function (x) { return x !== n; }); page(); });
        else { del.dataset.sure = '1'; del.textContent = 'Tap again to delete'; }
      } });
      return h('div', { class: 'ad-note' }, [h('span', { class: 'ad-muted', text: new Date(n.created_at).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' }) }), h('p', { class: 'ad-text', text: n.body }), del]);
    })));
  }

  /* ---------- course content (what Sav edits) ---------- */
  function defaultCourse() { var d = window.BT_COURSE_DEFAULT; return JSON.parse(JSON.stringify(d && d.weeks ? d : { weeks: [] })); }
  function courseData() { var c = S.settings && S.settings.course; if (c && c.weeks && c.weeks.length && window.BT_PATCH_COURSE) window.BT_PATCH_COURSE(c); return c && c.weeks && c.weeks.length ? c : defaultCourse(); }
  function lessonIndex() { var m = {}; courseData().weeks.forEach(function (w) { (w.lessons || []).forEach(function (l) { m[l.id] = { w: w, l: l }; }); }); return m; }
  function weekLabel(w) { return w.week === 0 ? w.title : 'Week ' + (w.week + 1) + ' · ' + w.title; }
  function weeksOpenFor(c) {
    var u = (S.settings.unlocks || {})[c.id]; if (u === 'all') return 99;
    if (c.tier === 'private') return typeof u === 'number' ? u : 1;
    var st = c.program_start ? new Date(c.program_start + 'T00:00:00') : c.created_at ? new Date(c.created_at) : new Date();
    var w = Math.min(1 + Math.floor((Date.now() - st.getTime()) / (7 * 86400000)), spCap());
    return Math.max(1, typeof u === 'number' ? Math.max(u, w) : w);
  }
  // self-paced clients can open up to this week (moves up when Sav opens a new week for a 1:1 client)
  function spCap() { var v = Number(S.settings && S.settings.spCap); return v >= 1 ? v : 1; }

  /* their course progress, week by week */
  function courseProgressView(v, c) {
    v = v || {}; var done = v.done || {}, pct = v.pct || {}, open = weeksOpenFor(c);
    var weeks = courseData().weeks.filter(function (w) { return (w.lessons || []).length; });
    var total = 0, fin = 0; weeks.forEach(function (w) { w.lessons.forEach(function (l) { total++; if (done[l.id]) fin++; }); });
    var idx = lessonIndex(), last = v.last && idx[v.last];
    return h('div', { class: 'cp' }, [
      h('div', { class: 'oo-prog' }, [h('div', { class: 'ad-bar' }, [h('div', { class: 'ad-barfill', style: 'width:' + (total ? Math.round(100 * fin / total) : 0) + '%' })]),
        h('span', { class: 'ad-muted', text: fin + ' of ' + total + ' lessons done · ' + (open >= 99 ? 'every week open' : 'weeks open: up to ' + open) + (last ? ' · last opened “' + last.l.title + '” ' + (v.lastAt ? when(new Date(v.lastAt).toISOString()) : '') : '') })]),
      h('div', { class: 'cp-weeks' }, weeks.map(function (w) {
        var locked = w.week > open;
        return h('div', { class: 'cp-w' + (locked ? ' lock' : '') }, [
          h('b', { text: weekLabel(w) + (locked ? ' (not open yet)' : '') }),
          h('div', { class: 'cp-ls' }, w.lessons.map(function (l) {
            var p = done[l.id] ? 100 : (pct[l.id] || 0);
            return h('span', { class: 'cp-l' + (done[l.id] ? ' done' : p ? ' part' : ''), title: l.title + (p ? ' · ' + p + '%' : ''), style: '--p:' + p }, [h('span', { text: l.title.replace(/^(Lesson|Activity|Bonus|Embodiment)\s*\d*:\s*/, '') })]);
          }))
        ]);
      }))
    ]);
  }

  /* intentions + journal answers with the question they answered */
  function companionView(v) {
    v = v || {};
    var out = [], ints = [['Anchor word', v.anchor], ['Who they’re becoming', v.nsToward], ['Who they’re not anymore', v.nsAway], ['Their why', v.intention]].filter(function (r) { return r[1] && String(r[1]).trim(); });
    if (ints.length) out.push(h('div', { class: 'ad-block' }, [h('p', { class: 'ad-bk', text: 'Their intentions' })].concat(ints.map(function (r) { return h('div', { class: 'ad-fact' }, [h('span', { class: 'ad-fk', text: r[0] }), h('blockquote', { class: 'ad-quote', text: r[1] })]); }))));
    var j = v.j || {}, idx = lessonIndex(), byLesson = {};
    Object.keys(j).forEach(function (k) { if (!String(j[k] || '').trim()) return; var m = /^(.*)_(\d+|n)$/.exec(k); if (!m) return; (byLesson[m[1]] = byLesson[m[1]] || []).push({ i: m[2], a: j[k] }); });
    var ids = Object.keys(byLesson);
    if (ids.length) {
      var order = []; courseData().weeks.forEach(function (w) { (w.lessons || []).forEach(function (l) { if (byLesson[l.id]) order.push(l.id); }); });
      ids.forEach(function (id) { if (order.indexOf(id) < 0) order.push(id); });
      out.push(h('div', { class: 'ad-block' }, [h('p', { class: 'ad-bk', text: 'Their Becoming Notebook' })].concat(order.map(function (id) {
        var f = idx[id];
        return h('div', { class: 'jr-l' }, [h('b', { class: 'jr-t', text: f ? f.l.title : id }), f ? h('span', { class: 'ad-muted', text: weekLabel(f.w) }) : null].concat(byLesson[id].sort(function (a, b) { return a.i === 'n' ? 1 : b.i === 'n' ? -1 : a.i - b.i; }).map(function (x) {
          var q = x.i === 'n' ? 'Their notes' : f && f.l.prompts && f.l.prompts[+x.i] ? f.l.prompts[+x.i][0] : 'Question ' + (+x.i + 1);
          return h('div', { class: 'jr-qa' }, [h('span', { class: 'jr-q', text: q }), h('blockquote', { class: 'ad-quote', text: x.a })]);
        })));
      }))));
    }
    var rest = {}; Object.keys(v).forEach(function (k) { if (['j', 'anchor', 'nsToward', 'nsAway', 'intention'].indexOf(k) < 0) rest[k] = v[k]; });
    var r = value(rest); if (r) out.push(h('details', { class: 'rp-more' }, [h('summary', { text: 'Set-up steps and other answers' }), r]));
    return out.length ? h('div', { class: 'ad-obj' }, out) : null;
  }

  /* ---------- Course builder ---------- */
  function vimeoId(u) { var m = /vimeo\.com\/(?:video\/|manage\/videos\/)?(\d+)/.exec(u || ''); return m ? m[1] : ''; }
  function normT(t) { return String(t || '').toLowerCase().replace(/^activity:\s*/, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  // which lesson a Vimeo video belongs to, from names like "WEEK 2 - 3. Proof Portfolio", "WEEK 3 - Q+A", "INTRO 1 - in full"
  function words(t) { return normT(t).split(' ').filter(function (w) { return w.length > 2 && !/^(lesson|week|activity|intro|the|and|your|with|for|bonus|side|quest|full|mp4)$/.test(w); }); }
  function matchLesson(name, open, weekOf) {
    var n = String(name || ''), wk = /\bweek\s*(\d+)/i.exec(n), week = wk ? Number(wk[1]) : /^\s*intro\b/i.test(n) ? 0 : null;
    var rest = n.replace(/^\s*(week\s*\d+|bt\.?|intro)\s*[-–:]?\s*/i, '');
    var exact = open.filter(function (l) { return l.title && normT(l.title) === normT(n); })[0]; if (exact) return exact;
    if (week === null) return null; // no week in the name: leave it for the "choose from your Vimeo" list
    var pool = open.filter(function (l) { return weekOf[l.id] === week; });
    if (!pool.length) return null;
    if (/q\s*\+\s*a|q&a/i.test(n)) return pool.filter(function (l) { return /q\s*\+\s*a|q&a/i.test(l.title); })[0] || null;
    if (/side\s*quest/i.test(n) || /^\s*\d*\.?\s*intro\b/i.test(rest) || /^\s*intro\s*$/i.test(rest)) {
      if (!/side\s*quest/i.test(n)) { var intro = pool.filter(function (l) { return /^intro\b/i.test(l.title); })[0]; if (intro) return intro; }
    }
    var num = /^\s*(\d+)\s*[.)-]/.exec(rest) || (week === 0 ? /^\s*(\d+)\b/.exec(rest) : null);
    if (num && !/side\s*quest|activity/i.test(n)) { var byNum = pool.filter(function (l) { return new RegExp('^lesson\\s*' + Number(num[1]) + '\\b', 'i').test(l.title); })[0]; if (byNum) return byNum; }
    var isAct = /\bactivity\b|embodiment|exercise/i.test(n); pool = pool.filter(function (l) { return isAct === /^(activity|embodiment)/i.test(l.title); });
    var vw = words(rest), best = null, bestScore = 0;
    pool.forEach(function (l) { var lw = words(l.title), sc = vw.filter(function (w) { return lw.some(function (x) { return x === w || (w.length > 4 && x.indexOf(w.slice(0, 5)) === 0); }); }).length; if (sc > bestScore) { bestScore = sc; best = l; } });
    return bestScore >= 1 ? best : null;
  }
  function syncVimeo(C, btn, msg, dirty, rerender) {
    var call = function (want) { return sb.auth.getSession().then(function (r) { var tok = r.data && r.data.session && r.data.session.access_token; return fetch('/.netlify/functions/vimeo', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ want: want }) }); }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
    var all = []; C.weeks.forEach(function (w) { (w.lessons || []).forEach(function (l) { all.push(l); }); });
    btn.disabled = true; btn.textContent = 'Syncing…';
    var done = function (t) { btn.disabled = false; btn.textContent = '↻ Sync with Vimeo'; S.vimeoMsg = t; msg.textContent = t; };
    call([]).then(function (d) {
      if (d.setup) return done('Vimeo isn’t connected yet: add VIMEO_TOKEN in Netlify (ask Claude for the steps).');
      if (d.error) return done('Couldn’t reach Vimeo: ' + d.error);
      var byId = {}; (d.videos || []).forEach(function (v) { byId[v.id] = v; });
      S.vimeoList = (d.videos || []).slice().sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
      var linked = 0, lens = 0, want = [], taken = {};
      all.forEach(function (l) { var id = vimeoId(l.vimeo); if (id) taken[id] = 1; });
      // match each video to a lesson: by its week + lesson number ("WEEK 1 - 3. Nervous System"), or by its words
      var weekOf = {}; C.weeks.forEach(function (w) { (w.lessons || []).forEach(function (l) { weekOf[l.id] = w.week; }); });
      var mini = (C.mini && C.mini.setup && C.mini.setup.lessons) || [];
      mini.forEach(function (l) { var id = vimeoId(l.vimeo); if (id) taken[id] = 1; });
      (d.videos || []).forEach(function (v) {
        var mm = /setting (?:yourself |your self )?up for success\s*[-–:]\s*(\d+)\b/i.exec(v.name || '') || /^\s*(\d+)\s*[.)-]?\s*setting (?:yourself |your self )?up for success/i.exec(v.name || ''); if (!mm || taken[v.id]) return;
        if (Number(mm[1]) === 9) { var il = all.filter(function (x) { return x.id === 'i2'; })[0]; if (il && vimeoId(il.vimeo) !== v.id) { il.vimeo = v.link; taken[v.id] = 1; linked++; } return; }
        var ml = mini.filter(function (x) { return x.n === Number(mm[1]) && !vimeoId(x.vimeo); })[0]; if (ml) { ml.vimeo = v.link; taken[v.id] = 1; linked++; }
      });
      all = all.concat(mini);
      (d.videos || []).forEach(function (v) {
        if (taken[v.id]) return;
        var l = matchLesson(v.name, all.filter(function (l) { return !vimeoId(l.vimeo); }), weekOf);
        if (l) { l.vimeo = v.link; taken[v.id] = 1; linked++; }
      });
      all.forEach(function (l) {
        var v = byId[vimeoId(l.vimeo)]; if (!v) return;
        var m = Math.max(1, Math.round(v.duration / 60)); if (v.duration && l.mins !== m) { l.mins = m; lens++; }
        if (!(l.transcript || '').trim() || l.trSrc === 'vimeo') want.push(v.id);
      });
      return (want.length ? call(want) : Promise.resolve({ transcripts: {} })).then(function (d2) {
        var trs = 0; all.forEach(function (l) { var id = vimeoId(l.vimeo), t = (d2.transcripts || {})[id]; if (t && t !== l.transcript) { l.transcript = t; l.trSrc = 'vimeo'; trs++; } });
        var none = (d.videos || []).length === 0;
        done(none ? 'Connected, but there are no videos on your Vimeo yet.' : (linked || lens || trs) ? 'Linked ' + linked + ' video' + (linked === 1 ? '' : 's') + ', updated ' + lens + ' length' + (lens === 1 ? '' : 's') + ', added ' + trs + ' transcript' + (trs === 1 ? '' : 's') + '. Press “Save course” to keep it.' : 'Everything’s already up to date ✓' + (want.length ? ' (no captions yet on ' + want.length + ' video' + (want.length === 1 ? '' : 's') + ')' : ''));
        if (linked || lens || trs) { dirty(); rerender(); }
      });
    }).catch(function () { done('Couldn’t reach Vimeo just now. Try again in a minute.'); });
  }
  function courseView() {
    if (!S.course) S.course = JSON.parse(JSON.stringify(courseData()));
    var C = S.course, RES = window.BT_RESOURCES || [];
    var DM = ((window.BT_COURSE_DEFAULT || {}).mini || {}).setup;
    if (DM) { C.mini = C.mini || {}; var have = C.mini.setup && (C.mini.setup.lessons || []).length ? C.mini.setup : null; if (!have) C.mini.setup = JSON.parse(JSON.stringify(DM)); else DM.lessons.forEach(function (dl) { if (!have.lessons.some(function (x) { return x.id === dl.id; })) have.lessons.push(JSON.parse(JSON.stringify(dl))); }); }
    var status = h('span', { class: 'cb-status', role: 'status', text: S.dirty ? 'Unsaved changes' : (S.settings.course ? 'All saved' : 'Not saved yet: this is the starting outline') });
    var dirty = function () { S.dirty = true; status.textContent = 'Unsaved changes'; status.className = 'cb-status warn'; };
    var saveBtn = h('button', { class: 'bt-btn lime', text: 'Save course', onclick: function () {
      saveBtn.textContent = 'Saving…';
      sb.from('app_settings').upsert({ key: 'course', value: C, updated_at: new Date().toISOString() }).then(function (r) {
        saveBtn.textContent = 'Save course';
        if (r.error) { status.textContent = 'Couldn’t save: ' + r.error.message; status.className = 'cb-status warn'; return; }
        S.settings.course = JSON.parse(JSON.stringify(C)); S.dirty = false; status.textContent = 'Saved ✓ Students see it next time they open the app.'; status.className = 'cb-status ok';
      });
    } });
    var rerender = function () { var y = window.scrollY; page(); window.scrollTo(0, y); };
    var input = function (obj, key, attrs, area) {
      var el = h(area ? 'textarea' : 'input', Object.assign({ class: 'bt-in' + (area ? ' ad-ta' : '') }, attrs || {}));
      el.value = obj[key] || '';
      el.addEventListener('input', function () { obj[key] = el.value; dirty(); });
      return el;
    };
    var resPicker = function (list, onChange) {
      return h('div', { class: 'cb-res' }, RES.map(function (r) {
        var on = list.indexOf(r.id) >= 0;
        return h('button', { type: 'button', class: 'ad-fchip' + (on ? ' on' : ''), text: (on ? '✓ ' : '') + r.title + ' (wk ' + r.week + ')', onclick: function (e) {
          var i = list.indexOf(r.id); if (i >= 0) list.splice(i, 1); else list.push(r.id);
          e.currentTarget.className = 'ad-fchip' + (i < 0 ? ' on' : ''); e.currentTarget.textContent = (i < 0 ? '✓ ' : '') + r.title + ' (wk ' + r.week + ')'; onChange();
        } });
      }));
    };
    var move = function (arr, i, d) { var j = i + d; if (j < 0 || j >= arr.length) return; var t = arr[i]; arr[i] = arr[j]; arr[j] = t; dirty(); rerender(); };
    var vimeoNote = function (u) { var m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(u || ''); return m ? '✓ Vimeo video ' + m[1] : (u ? 'That doesn’t look like a Vimeo link' : 'Paste the Vimeo link (unlisted links work)'); };

    var weeks = C.weeks.map(function (w, wi) {
      var lessons = (w.lessons = w.lessons || []).map(function (l, li) {
        l.prompts = l.prompts || []; l.res = l.res || [];
        var vNote = h('span', { class: 'ad-muted', text: vimeoNote(l.vimeo) });
        var vim = input(l, 'vimeo', { placeholder: 'https://vimeo.com/123456789/abcdef', type: 'url' }); vim.addEventListener('input', function () { vNote.textContent = vimeoNote(vim.value); });
        var titleEl = input(l, 'title', { placeholder: 'Lesson 1: …' });
        var sumT = h('span', { class: 'cb-lt', text: l.title || 'Untitled lesson' }); titleEl.addEventListener('input', function () { sumT.textContent = titleEl.value || 'Untitled lesson'; });
        var trWords = h('span', { class: 'ad-muted', text: (l.transcript ? l.transcript.split(/\s+/).filter(Boolean).length : 0) + ' words' });
        var tr = input(l, 'transcript', { placeholder: 'Paste the video transcript. It powers the “What’s going on for you?” search.', rows: '6' }, true);
        tr.addEventListener('input', function () { trWords.textContent = tr.value.split(/\s+/).filter(Boolean).length + ' words'; });
        var flags = [l.vimeo ? 'Vimeo' + (l.mins ? ' · ' + l.mins + ' min' : '') : l.video ? 'Stan video' : null, l.optional ? 'optional' : null, l.desc ? 'description' : null, l.prompts.length ? l.prompts.length + ' question' + (l.prompts.length === 1 ? '' : 's') : null, l.transcript ? 'transcript' : null].filter(Boolean);
        var del = h('button', { type: 'button', class: 'ad-del', text: 'Delete lesson', onclick: function () { if (del.dataset.sure) { w.lessons.splice(li, 1); dirty(); rerender(); } else { del.dataset.sure = 1; del.textContent = 'Tap again to delete'; } } });
        return h('details', { class: 'cb-l', open: S.openLesson === l.id ? 'open' : null, ontoggle: function (e) { if (e.target.open) S.openLesson = l.id; } }, [
          h('summary', null, [h('span', { class: 'cb-ln', text: String(li + 1) }), sumT, h('span', { class: 'cb-flags' }, flags.map(function (f) { return h('span', { class: 'cb-flag', text: f }); }).concat(flags.length ? [] : [h('span', { class: 'cb-flag empty', text: 'needs content' })]))]),
          h('div', { class: 'cb-lb' }, [
            h('label', { class: 'ad-field' }, ['Title', titleEl]),
            h('label', { class: 'ad-field' }, ['Vimeo link', vim, vNote, l.video && !l.vimeo ? h('span', { class: 'ad-muted', text: 'Until you add one, students see the video copied from Stan.' }) : null]),
            (S.vimeoList || []).length ? (function () { var sel = h('select', { class: 'bt-in sm', 'aria-label': 'Choose a video from your Vimeo' }, [h('option', { value: '', text: 'Or choose from your Vimeo…' })].concat(S.vimeoList.map(function (v) { return h('option', { value: v.link, text: v.name + ' (' + Math.max(1, Math.round(v.duration / 60)) + ' min)' }); }))); sel.addEventListener('change', function () { if (!sel.value) return; l.vimeo = sel.value; l.transcript = l.trSrc === 'vimeo' ? '' : l.transcript; dirty(); rerender(); }); return sel; })() : null,
            h('label', { class: 'ad-field' }, ['Description (shows under the video)', input(l, 'desc', { rows: '4', placeholder: 'What this lesson is about, what to do after watching…' }, true)]),
            h('div', { class: 'ad-field' }, ['Becoming Notebook questions (students type their answers under the video)',
              h('div', { class: 'cb-qs' }, l.prompts.map(function (q, qi) {
                var qa = h('textarea', { class: 'bt-in ad-ta cb-q', rows: '2', placeholder: 'The question' }); qa.value = q[0] || '';
                qa.addEventListener('input', function () { q[0] = qa.value; dirty(); });
                var qn = h('input', { class: 'bt-in', placeholder: 'Your note or example (optional)' }); qn.value = q[1] || '';
                qn.addEventListener('input', function () { q[1] = qn.value; dirty(); });
                return h('div', { class: 'cb-qrow' }, [h('span', { class: 'cb-qn', text: 'Q' + (qi + 1) }), h('div', { class: 'cb-qf' }, [qa, qn]),
                  h('button', { type: 'button', class: 'ad-copy', text: 'Remove', onclick: function () { l.prompts.splice(qi, 1); dirty(); rerender(); } })]);
              }).concat([h('button', { type: 'button', class: 'ad-copy', text: '+ Add a question', onclick: function () { l.prompts.push(['', '']); S.openLesson = l.id; dirty(); rerender(); } })]))]),
            h('label', { class: 'cb-check' }, [(function () { var cbx = h('input', { type: 'checkbox' }); cbx.checked = !!l.optional; cbx.addEventListener('change', function () { l.optional = cbx.checked; dirty(); }); return cbx; })(), 'Optional (bonus): students don’t need to finish it to unlock the next lesson']),
            h('label', { class: 'cb-check' }, [(function () { var cbx = h('input', { type: 'checkbox' }); cbx.checked = !!l.notes; cbx.addEventListener('change', function () { l.notes = cbx.checked; dirty(); }); return cbx; })(), 'Add a free “My notes” box']),
            h('div', { class: 'ad-field' }, ['Resources for this lesson', resPicker(l.res, dirty)]),
            h('label', { class: 'ad-field' }, [h('span', { class: 'cb-trh' }, ['Transcript ', trWords]), tr]),
            h('div', { class: 'cb-lact' }, [
              h('button', { type: 'button', class: 'ad-copy', text: '↑ Move up', onclick: function () { move(w.lessons, li, -1); } }),
              h('button', { type: 'button', class: 'ad-copy', text: '↓ Move down', onclick: function () { move(w.lessons, li, 1); } }),
              del
            ])
          ])
        ]);
      });
      var wt = input(w, 'title', { placeholder: 'Week title' });
      var wdel = h('button', { type: 'button', class: 'ad-del', text: 'Delete week', onclick: function () { if (wdel.dataset.sure) { C.weeks.splice(wi, 1); dirty(); rerender(); } else { wdel.dataset.sure = 1; wdel.textContent = 'Tap again to delete this week and its lessons'; } } });
      return h('section', { class: 'cb-w' }, [
        h('div', { class: 'cb-wh' }, [h('span', { class: 'cb-wn', text: w.week === 0 ? 'Intro' : 'Week ' + (w.week + 1) }), wt,
          h('span', { class: 'ad-muted cb-drip', text: 'Opens once they’ve finished every lesson before it' })]),
        h('div', { class: 'cb-ls' }, lessons.length ? lessons : [h('p', { class: 'ad-muted', text: 'No lessons yet. Students see “coming soon”.' })]),
        h('div', { class: 'cb-wact' }, [
          h('button', { type: 'button', class: 'bt-btn', text: '+ Add a lesson', onclick: function () { var id = 'w' + w.week + 'x' + Date.now().toString(36); w.lessons.push({ id: id, title: 'New lesson', desc: '', vimeo: '', prompts: [], res: [], notes: false, transcript: '' }); S.openLesson = id; dirty(); rerender(); } }),
          h('div', { class: 'ad-field cb-wres' }, ['This week’s resources (Resources tab order)', resPicker(w.res = w.res || [], dirty)]),
          wdel
        ])
      ]);
    });
    // Vimeo: link videos by title, pull lengths and caption transcripts (powers the search)
    var vMsg = h('p', { class: 'ad-muted', role: 'status', text: S.vimeoMsg || 'Upload a video to Vimeo with the same name as the lesson (e.g. “Lesson 1: Welcome”) and it links itself. Lengths and transcripts (from Vimeo’s auto-captions) come across too.' });
    var vBtn = h('button', { class: 'bt-btn ghost sm', type: 'button', text: '↻ Sync with Vimeo', onclick: function () { syncVimeo(C, vBtn, vMsg, dirty, rerender); } });
    var vCard = h('div', { class: 'ad-card cb-vimeo' }, [h('div', { class: 'ad-ct-top' }, [h('h3', { class: 'ad-h3', text: 'Vimeo' }), vBtn]), vMsg]);
    // the "Set yourself up for success" mini course: one video per lesson (0 Intro, 1–8 steps)
    var miniCard = !(C.mini && C.mini.setup) ? null : h('section', { class: 'cb-w' }, [
      h('div', { class: 'cb-wh' }, [h('span', { class: 'cb-wn', text: 'Mini' }), h('b', { text: C.mini.setup.title || 'Set yourself up for success' }),
        h('span', { class: 'ad-muted cb-drip', text: 'Opens from the “Set yourself up for success” card in the Introduction. Name the Vimeo videos “0. Setting up for success – Intro”, “1. Setting up for success – …” and Sync links them by the number.' })]),
      h('div', { class: 'cb-ls' }, C.mini.setup.lessons.map(function (l) {
        var vNote = h('span', { class: 'ad-muted', text: vimeoNote(l.vimeo) });
        var vim = input(l, 'vimeo', { placeholder: 'https://vimeo.com/123456789/abcdef', type: 'url' }); vim.addEventListener('input', function () { vNote.textContent = vimeoNote(vim.value); });
        var pick = (S.vimeoList || []).length ? (function () { var sel = h('select', { class: 'bt-in sm', 'aria-label': 'Choose a video from your Vimeo' }, [h('option', { value: '', text: 'Or choose from your Vimeo…' })].concat(S.vimeoList.map(function (v) { return h('option', { value: v.link, text: v.name + ' (' + Math.max(1, Math.round(v.duration / 60)) + ' min)' }); }))); sel.addEventListener('change', function () { if (!sel.value) return; l.vimeo = sel.value; vim.value = sel.value; vNote.textContent = vimeoNote(sel.value); dirty(); }); return sel; })() : null;
        return h('details', { class: 'cb-l' }, [
          h('summary', null, [h('span', { class: 'cb-ln', text: String(l.n) }), h('span', { class: 'cb-lt', text: l.title }), h('span', { class: 'cb-flags' }, [h('span', { class: 'cb-flag' + (l.vimeo ? '' : ' empty'), text: l.vimeo ? 'Vimeo' + (l.mins ? ' · ' + l.mins + ' min' : '') : 'needs video' })])]),
          h('div', { class: 'cb-lb' }, [h('label', { class: 'ad-field' }, ['Vimeo link', vim, vNote]), pick,
            h('label', { class: 'ad-field' }, ['Text under the video (optional)', input(l, 'desc', { rows: '3' }, true)])])
        ]);
      }))
    ]);
    return h('section', { class: 'ad-sec' }, [
      h('div', { class: 'cb-bar' }, [h('div', null, [h('h2', { class: 'ad-h2', text: 'Your course' }), status]), saveBtn]),
      vCard, miniCard,
      h('p', { class: 'ad-text', text: 'Students see every week and lesson, locked until they get there. A lesson unlocks as soon as they’ve finished the one before it, so they go at their own pace. Activities never hold them up: they can move on and the activity stays un-ticked, with reminders on their home page to go back and do it. Tap a lesson to add its Vimeo link, description, Becoming Notebook questions, resources and transcript. Nothing changes for students until you tap Save course.' })
    ].concat(weeks).concat([
      h('button', { type: 'button', class: 'bt-btn ghost cb-addw', text: '+ Add a week', onclick: function () { var n = C.weeks.reduce(function (m, w) { return Math.max(m, w.week); }, 0) + 1; C.weeks.push({ week: n, title: 'New week', res: [], lessons: [] }); dirty(); rerender(); } })
    ]));
  }

  /* ---------- Reminders (announcements on everyone's home page) ---------- */
  function remindersView() {
    var A = JSON.parse(JSON.stringify((S.settings.announcements || {}).items || []));
    var msg = h('p', { class: 'ad-muted', role: 'status' });
    var list = h('div', { class: 'rm-list' });
    var draw = function () {
      list.innerHTML = '';
      if (!A.length) list.appendChild(h('p', { class: 'ad-card', text: 'No announcements yet. Add one below and it shows at the top of everyone’s home page.' }));
      A.forEach(function (a, i) {
        var f = function (key, label, attrs, area) { var el = h(area ? 'textarea' : 'input', Object.assign({ class: 'bt-in' + (area ? ' ad-ta' : '') }, attrs || {})); el.value = a[key] || ''; el.addEventListener('input', function () { a[key] = el.value; }); return h('label', { class: 'ad-field' }, [label, el]); };
        var who = h('select', { class: 'bt-in' }, [['all', 'Everyone'], ['private', '1:1 clients'], ['self_paced', 'Self-paced']].map(function (o) { return h('option', { value: o[0], text: o[1], selected: (a.who || 'all') === o[0] ? 'selected' : null }); }));
        who.addEventListener('change', function () { a.who = who.value; });
        list.appendChild(h('div', { class: 'ad-card rm-i' }, [
          f('title', 'Heading', { placeholder: 'From Sav' }), f('text', 'Message', { rows: '3', placeholder: 'Group call this Thursday at 7pm AEST!' }, true),
          h('div', { class: 'ad-form' }, [f('link', 'Link (optional)', { placeholder: 'https://…' }), f('cta', 'Button text', { placeholder: 'Open' }), f('until', 'Show until (optional)', { type: 'date' }), h('label', { class: 'ad-field' }, ['Who sees it', who])]),
          h('button', { type: 'button', class: 'ad-del', text: 'Remove', onclick: function () { A.splice(i, 1); draw(); } })
        ]));
      });
    };
    draw();
    return h('section', { class: 'ad-sec' }, [
      allLoopsCard(),
      h('div', { class: 'ad-card' }, [h('h2', { class: 'ad-h2', text: 'Open loops on the home page' }),
        h('p', { class: 'ad-text', text: 'The app already nudges students automatically when:' }),
        h('div', { class: 'ad-chips' }, ['a new week opens', 'they haven’t been in for 3+ days', 'Becoming Notebook entries are waiting from lessons they’ve watched', 'intentions aren’t set', '1:1 set-up steps are unfinished'].map(function (t) { return h('span', { class: 'ad-chip on', text: t }); })),
        h('p', { class: 'ad-text', text: 'Add your own announcements here. Students can tick them off once they’ve seen them.' })]),
      list,
      h('div', { class: 'ad-topbtns' }, [
        h('button', { type: 'button', class: 'bt-btn ghost', text: '+ Add an announcement', onclick: function () { A.push({ id: Date.now().toString(36), title: 'From Sav', text: '', link: '', cta: '', until: '', who: 'all' }); draw(); } }),
        h('button', { type: 'button', class: 'bt-btn lime', text: 'Save reminders', onclick: function () {
          var clean = A.filter(function (a) { return String(a.text || '').trim(); });
          sb.from('app_settings').upsert({ key: 'announcements', value: { items: clean }, updated_at: new Date().toISOString() }).then(function (r) { msg.textContent = r.error ? 'Couldn’t save: ' + r.error.message : 'Saved ✓'; if (!r.error) S.settings.announcements = { items: clean }; });
        } })
      ]), msg
    ]);
  }

  function inviteView() {
    var email = h('input', { class: 'bt-in', type: 'email', placeholder: 'client@email.com', 'aria-label': 'Client email' });
    var name = h('input', { class: 'bt-in', placeholder: 'First and last name', 'aria-label': 'Client name' });
    var tier = h('select', { class: 'bt-in', 'aria-label': 'Access' }, [h('option', { value: 'private', text: '1:1 client' }), h('option', { value: 'self_paced', text: 'Self-paced' })]);
    var msg = h('p', { class: 'ad-muted', role: 'status' });
    var add = h('button', { class: 'bt-btn lime', text: 'Add client', onclick: function () {
      var e = email.value.trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { msg.textContent = 'Check the email.'; return; }
      sb.from('invites').upsert({ email: e, full_name: name.value.trim(), tier: tier.value }).then(function (r) {
        if (r.error) { msg.textContent = 'Couldn’t add: ' + r.error.message; return; }
        var ex = S.clients.filter(function (c) { return c.email.toLowerCase() === e; })[0];
        var p = ex ? sb.from('profiles').update({ tier: tier.value, full_name: name.value.trim() || ex.full_name }).eq('id', ex.id) : Promise.resolve();
        return p.then(function () { return load(); }).then(function () { S.tab = 'invite'; page(); });
      });
    } });
    var copy = function (txt) { return h('button', { class: 'ad-copy', text: 'Copy', onclick: function (ev) { var b = ev.target; (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { b.textContent = 'Copied ✓'; }, function () {}); } }); };
    return h('section', { class: 'ad-sec' }, [
      h('div', { class: 'ad-card' }, [
        h('h2', { class: 'ad-h2', text: 'Add a client' }),
        h('p', { class: 'ad-text', text: 'Add their email, then send them their link. When they log in with that email they land in the right version automatically.' }),
        h('div', { class: 'ad-form' }, [h('label', null, ['Email', email]), h('label', null, ['Name', name]), h('label', null, ['Access', tier]), add]), msg
      ]),
      h('div', { class: 'ad-linkcards' }, [
        h('div', { class: 'ad-linkcard pink' }, [h('b', { text: '1:1 clients’ link' }), h('code', { text: appOrigin() + '/1to1' }), copy(appOrigin() + '/1to1')]),
        h('div', { class: 'ad-linkcard lime' }, [h('b', { text: 'Self-paced link' }), h('code', { text: appOrigin() + '/course' }), copy(appOrigin() + '/course')])
      ]),
      h('h3', { class: 'ad-h3', text: 'Links to send to leads' }),
      h('div', { class: 'ad-linkcards' }, [
        h('div', { class: 'ad-linkcard blue' }, [h('b', { text: 'Breakthrough landing page + waitlist' }), h('code', { text: LIVE + '/breakthrough' }), copy(LIVE + '/breakthrough')]),
        h('div', { class: 'ad-linkcard cream' }, [h('b', { text: 'Breakthrough application' }), h('code', { text: LIVE + '/apply' }), copy(LIVE + '/apply')])
      ]),
      h('p', { class: 'ad-muted', text: 'Anyone who logs in without being added here gets self-paced access. You can upgrade them on their client page.' }),
      h('h3', { class: 'ad-h3', text: 'Added (' + S.invites.length + ')' }),
      h('div', { class: 'ad-grid' }, S.invites.map(function (i) {
        var joined = S.clients.some(function (c) { return c.email.toLowerCase() === i.email; });
        return h('div', { class: 'ad-client static' }, [h('div', { class: 'ad-cn' }, [h('span', { class: 'ad-av ' + i.tier, text: initials(i) }), h('div', { class: 'ad-cn-t' }, [h('span', { class: 'ad-name', text: i.full_name || i.email }), h('span', { class: 'ad-muted', text: i.full_name ? i.email : '' })]), h('span', { class: 'ad-badge ' + i.tier, text: i.tier === 'private' ? '1:1' : 'Self-paced' })]),
          h('span', { class: 'ad-meta' }, [h('span', { class: 'ad-live' + (joined ? ' on' : '') }), joined ? 'Has logged in' : 'Hasn’t logged in yet'])]);
      }))
    ]);
  }

  // phone notifications need a matching pair of keys. Made here, in your browser: copy them straight into Netlify.
  function vapidCard() {
    var out = h('div', { class: 'ad-vapid' }), b64u = function (buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
    var row = function (name, val) { var i = h('input', { class: 'bt-in sm', readonly: 'readonly', value: val, 'aria-label': name }); return h('div', { class: 'ad-field' }, [h('b', { text: name }), h('div', { class: 'ad-ct-inline' }, [i, h('button', { class: 'bt-btn ghost sm', type: 'button', text: 'Copy', onclick: function (e) { var btn = e.currentTarget, ok = false; i.focus(); i.select(); try { ok = document.execCommand('copy'); } catch (x) {} var done = function (y) { btn.textContent = y ? 'Copied ✓' : 'Select it and press ⌘C'; }; if (ok) done(true); else if (navigator.clipboard) navigator.clipboard.writeText(val).then(function () { done(true); }, function () { done(false); }); else done(false); } })])]); };
    var btn = h('button', { class: 'bt-btn sm', type: 'button', text: 'Make my notification keys', onclick: function () {
      if (!(window.crypto && crypto.subtle)) { out.textContent = 'This browser can’t make keys. Try Chrome or Safari on your laptop.'; return; }
      crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']).then(function (kp) {
        return Promise.all([crypto.subtle.exportKey('raw', kp.publicKey), crypto.subtle.exportKey('jwk', kp.privateKey)]);
      }).then(function (k) {
        out.innerHTML = '';
        out.appendChild(h('p', { class: 'ad-muted', text: 'Add both in Netlify → Site configuration → Environment variables, exactly as named. Keep the private one secret: don’t share it or paste it anywhere else. You only need to do this once (making new keys later means everyone turns notifications on again).' }));
        out.appendChild(row('VAPID_PUBLIC_KEY', b64u(k[0])));
        out.appendChild(row('VAPID_PRIVATE_KEY', k[1].d));
        btn.hidden = true;
      });
    } });
    return h('div', { class: 'ad-card' }, [h('h3', { class: 'ad-h3', text: 'Phone notifications setup' }), h('p', { class: 'ad-muted', text: 'One-time setup. Tap the button, then copy the two keys into Netlify.' }), btn, out]);
  }
  // call reminders: who gets reminded for which call, plus "send me a test" buttons
  function remindersCard() {
    var box = h('div', { class: 'ad-rem-list' }, [h('p', { class: 'ad-muted', text: 'Checking your calendar…' })]), msg = h('p', { class: 'ad-muted', role: 'status' });
    function call(method, body) {
      if (isPlay()) return Promise.resolve(method === 'GET' ? { ok: true, env: { calendar: true, server: true, push: true, email: false }, calls: [
        { start: new Date(Date.now() + 26 * 3600e3).toISOString(), title: 'Karen 1:1 Breakthrough', kind: '1:1', zoom: true, who: [{ name: 'Karen Chu', push: true }] },
        { start: new Date(Date.now() + 3 * 864e5).toISOString(), title: 'Breakthrough Group Call', kind: 'Group', zoom: true, who: [{ name: 'Anna Mikkelsen', push: false }, { name: 'Rachel Nguyen', push: true }] }] } : { ok: true, to: 'you' });
      return sb.auth.getSession().then(function (r) { var tok = r.data && r.data.session && r.data.session.access_token;
        return fetch('/.netlify/functions/call-reminder-test', { method: method, headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); })
        .then(function (r) { return r.json(); });
    }
    function load() {
      call('GET').then(function (d) {
        box.innerHTML = '';
        var env = d.env || {}, miss = [];
        if (!env.calendar) miss.push('GCAL_ICS_URL (your Google Calendar’s secret address)');
        if (!env.server) miss.push('SUPABASE_SERVICE_ROLE_KEY');
        if (!env.push) miss.push('the two VAPID keys (phone notifications)');
        if (!env.email) miss.push('RESEND_API_KEY + EMAIL_FROM (emails)');
        if (miss.length) box.appendChild(h('p', { class: 'ad-rem-warn', text: 'Still to switch on in Netlify: ' + miss.join(', ') + '.' }));
        if (d.error) { box.appendChild(h('p', { class: 'ad-muted', text: d.error })); return; }
        var calls = d.calls || [];
        if (!calls.length) { box.appendChild(h('p', { class: 'ad-muted', text: 'No client calls in the next 7 days. A call shows here when the client’s email is on the calendar invite.' })); return; }
        calls.forEach(function (c) {
          var t = new Date(c.start);
          box.appendChild(h('div', { class: 'ad-rem' }, [
            h('div', { class: 'ad-rem-when' }, [h('b', { text: t.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) }), h('span', { text: t.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }) })]),
            h('div', { class: 'ad-rem-t' }, [h('b', { text: c.title }), h('span', { class: 'ad-muted', text: c.kind + ' call · ' + (c.zoom ? 'Zoom link found ✓' : 'No Zoom link in the invite') }),
              h('div', { class: 'ad-rem-who' }, c.who.map(function (p) { return h('span', { class: 'ad-rem-p' + (p.push ? ' on' : ''), title: p.push ? 'Notifications on' : 'No phone notifications: email only', text: (p.push ? '🔔 ' : '✉️ ') + p.name }); }))])
          ]));
        });
        box.appendChild(h('p', { class: 'ad-muted', text: '🔔 = phone notification + email · ✉️ = email only (they haven’t switched notifications on).' }));
      }, function () { box.innerHTML = ''; box.appendChild(h('p', { class: 'ad-muted', text: 'Couldn’t check just now. This works on the live and preview sites.' })); });
    }
    function test(what, lead, btn) {
      var was = btn.textContent; btn.disabled = true; btn.textContent = 'Sending…';
      call('POST', { what: what, lead: lead }).then(function (d) {
        btn.disabled = false; btn.textContent = was;
        msg.textContent = d.ok ? (what === 'email' ? 'Test email sent to ' + d.to + ' ✓' : 'Sent ✓ Check your phone (it can take up to a minute).') : (d.error || 'Didn’t send.');
      }, function () { btn.disabled = false; btn.textContent = was; msg.textContent = 'Couldn’t reach the server.'; });
    }
    load();
    return h('div', { class: 'ad-card' }, [h('h3', { class: 'ad-h3', text: 'Call reminders' }),
      h('p', { class: 'ad-muted', text: 'Clients on a calendar invite get a phone notification 24 hours, 2 hours and 15 minutes before, plus an email with their Zoom link at each of those times too. Here’s who’s getting reminded this week.' }),
      box,
      h('div', { class: 'ad-ct-acts' }, [
        h('button', { class: 'bt-btn lime sm', type: 'button', text: '🔔 Send a test notification to my phone', onclick: function (e) { test('push', '15m', e.target); } }),
        h('button', { class: 'bt-btn ghost sm', type: 'button', text: '✉️ Email me a test reminder', onclick: function (e) { test('email', '24h', e.target); } }),
        h('a', { class: 'ad-link', href: 'email-preview.html?k=r24', target: '_blank', rel: 'noopener', text: 'Preview the emails' })]),
      msg]);
  }
  function settingsView() {
    var props = JSON.parse(JSON.stringify((S.settings.props) || {}));
    var groups = SETTINGS.map(function (g) {
      props[g.view] = props[g.view] || {};
      return h('div', { class: 'ad-card' }, [h('h3', { class: 'ad-h3', text: g.label })].concat(g.fields.map(function (f) {
        return h('label', { class: 'ad-field' }, [f[1], h('input', { class: 'bt-in', value: props[g.view][f[0]] || '', placeholder: 'Leave blank to use the built-in one', oninput: function (e) { props[g.view][f[0]] = e.target.value.trim(); } })]);
      })));
    });
    var msg = h('p', { class: 'ad-muted', role: 'status' });
    return h('section', { class: 'ad-sec' }, [
      remindersCard(),
      vapidCard(),
      h('p', { class: 'ad-text', text: 'Paste YouTube, Vimeo, Bunny or Loom links and they play inside the app. Changes show for everyone next time they open it.' }),
      h('div', { class: 'ad-grid' }, groups),
      h('button', { class: 'bt-btn lime big', text: 'Save settings', onclick: function () {
        sb.from('app_settings').upsert({ key: 'props', value: props, updated_at: new Date().toISOString() }).then(function (r) { msg.textContent = r.error ? 'Couldn’t save: ' + r.error.message : 'Saved ✓'; if (!r.error) S.settings.props = props; });
      } }), msg
    ]);
  }

  /* login (same 6-digit code flow as the app) */
  function login(step, email, err) {
    gate.hidden = false; gate.innerHTML = '';
    var inp = h('input', { class: 'bt-in' + (step === 'code' ? ' code' : ''), type: step === 'code' ? 'text' : 'email', inputmode: step === 'code' ? 'numeric' : 'email', autocomplete: step === 'code' ? 'one-time-code' : 'email', 'aria-label': step === 'code' ? '6-digit code' : 'Email', required: 'true' });
    var form = h('form', { class: 'bt-card', onsubmit: function (e) {
      e.preventDefault();
      if (step === 'email') sb.auth.signInWithOtp({ email: inp.value.trim(), options: { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname } }).then(function (r) { r.error ? login('email', inp.value, 'Couldn’t send a code to that email.') : login('code', inp.value.trim()); });
      else sb.auth.verifyOtp({ email: email, token: inp.value.replace(/\D/g, ''), type: 'email' }).then(function (r) { r.error ? login('code', email, 'That code didn’t work.') : boot(); });
    } }, [h('label', { class: 'bt-lab', text: step === 'code' ? 'Code sent to ' + email : 'Your admin email' }), inp, err ? h('p', { class: 'bt-err', text: err }) : null, h('button', { class: 'bt-btn lime big', type: 'submit', text: step === 'code' ? 'Log in' : 'Send my code' })]);
    gate.appendChild(h('div', { class: 'bt-gwrap' }, [h('p', { class: 'bt-kick', text: 'Coach only' }), h('h1', { class: 'bt-h1', text: 'Coach dashboard' }), form]));
    inp.focus();
  }
  function boot() {
    sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session; if (!s) return login('email');
      return sb.from('profiles').select('is_admin').eq('id', s.user.id).maybeSingle().then(function (p) {
        if (!p.data || !p.data.is_admin) { gate.hidden = false; gate.innerHTML = '<div class="bt-gwrap"><h1 class="bt-h1">Coach only</h1><p class="bt-lede">This page is just for Sav. <a href="/" style="color:#F1F9A6">Go to the app</a></p></div>'; return; }
        gate.hidden = true; S.me = s.user.id; return load().then(page);
      });
    });
  }
  boot();
})();
