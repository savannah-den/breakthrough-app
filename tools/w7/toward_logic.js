var TA_KEY = 'toward-or-away-v1';
var TA_TEXT = ['choice', 'oldH', 'newH', 'anchor', 's1', 's2', 's3', 'n1', 'n2', 'n3', 'good', 'better', 'best', 'decision', 'swap', 'notice'];
var TA_SAVED = TA_TEXT.concat(['flipNotes', 'anchorTypes', 'tl', 'level', 'log', 'swapOpen', 'slvl', 'run']);
var TA_BLANK = { choice: '', oldH: '', newH: '', anchor: '', s1: '', s2: '', s3: '', n1: '', n2: '', n3: '', good: '', better: '', best: '', decision: '', swap: '', notice: '', flipNotes: {}, anchorTypes: {}, tl: null, level: null, log: [], swapOpen: false, slvl: null };
var TA_ANCH = __ANCHORS__;
var TA_LV = { good: 'Good', better: 'Better', best: 'Best' };

function taClean(v) { v = w6t(v).replace(/[.!\s]+$/, ''); return v && /^[A-Z](?![A-Z])/.test(v) && !/^I\b/.test(v) ? v[0].toLowerCase() + v.slice(1) : v; }
function taSegs(n) {
  var P = function (v, ph, k) { v = taClean(v); return v ? { t: v, cls: k === 1 ? 'hl old' : k === 2 ? 'trg' : 'hl' } : { t: ph, cls: 'ph' }; }, T = function (x) { return { t: x, cls: '' }; };
  return [T('Next time '), P(n.trig, 'the trigger happens', 2), T(', instead of choosing to '), P(n.old, 'the old habit', 1), T(', knowing I’ll end up '), P(n.o2, 'where that loop lands in 10 years', 1), T(', I will choose to '), P(n.neu, 'the new habit'), T(', knowing I’ll end up '), P(n.n2, 'on the new timeline'), T('.')];
}
function taPlanText(n) { return w6t(n.plan) || taSegs(n).map(function (g) { return g.t; }).join(''); }

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = Object.assign({}, JSON.parse(JSON.stringify(TA_BLANK)), { open: null, introOpen: false, celebrate: null, copied: '', confirmClear: false });
  }
  componentDidMount() {
    w6load(this, TA_KEY); this.readFlip();
    var self = this; window.addEventListener('focus', function () { self.readFlip(); });
  }
  readFlip() {
    var rows = [];
    try { var f = JSON.parse(window.localStorage.getItem('flip-side-v1') || 'null'); rows = (f && f.rows) || []; } catch (e) {}
    var arr = function (v) { return (Array.isArray(v) ? v : [v]).map(w6t).filter(Boolean); };
    rows = rows.map(function (r) { return { d: w6t(r.d), w: arr(r.w), y: arr(r.y) }; }).filter(function (r) { return r.d; });
    this.setState({ flip: rows });
  }
  componentDidUpdate() { w6store(this, TA_KEY, TA_SAVED); w6autotick(this, 'toward-or-away', this._has, false); }
  addLog(dir, extra) {
    var t = w6t(this.state.decision) || 'A choice point';
    var log = (this.state.log || []).slice(); log.unshift(Object.assign({ d: t, dir: dir, at: Date.now() }, extra || {}));
    this.setState({ log: log.slice(0, 80), decision: '', swap: '', swapOpen: false, slvl: null });
  }
  renderVals() {
    var self = this, s = this.state, t = w6t;
    var log = s.log || [];
    var flip = s.flip || [], notes = s.flipNotes || {};
    var setNote = function (d, patch) { var n = Object.assign({}, self.state.flipNotes || {}); n[d] = Object.assign({}, n[d] || {}, patch); self.setState({ flipNotes: n }); };
    var nTow = log.filter(function (x) { return x.dir === 'tow'; }).length, nSwap = log.filter(function (x) { return x.dir === 'swap'; }).length, nAwy = log.filter(function (x) { return x.dir === 'awy'; }).length, all = log.length || 1;
    var nums = w6numbers(['flip', 'choice', 'gbb', 'catch', 'anchor'], { flip: flip.some(function (r) { return notes[r.d] && notes[r.d].saved; }), choice: s.tl === 'new', gbb: !!(t(s.good) && s.level), catch: !!t(s.notice) || log.length > 0, anchor: !!t(s.anchor) });
    var common;
    var fmt = function (at) { try { return new Date(at).toLocaleString('en-AU', { weekday: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
    var summary = [], add = function (l, v) { if (t(v)) summary.push({ label: l, text: t(v) }); };
    flip.forEach(function (r) { var n = notes[r.d] || {}; if (n.saved) summary.push({ label: 'My plan · ' + r.d, text: taPlanText(n) }); if (t(n.old) || t(n.neu)) summary.push({ label: 'I don’t want: ' + r.d, text: [t(n.old) ? 'What’s creating it: ' + t(n.old) : '', [n.o1, n.o2].map(t).filter(Boolean).length ? 'If I keep repeating it: ' + [n.o1, n.o2].map(t).filter(Boolean).join(' → ') : '', t(n.neu) ? 'What needs to change: ' + t(n.neu) : '', [n.n1, n.n2].map(t).filter(Boolean).length ? 'If I repeat this instead: ' + [n.n1, n.n2].map(t).filter(Boolean).join(' → ') : ''].filter(Boolean).join('\n') }); });
    add('The choice', s.choice); add('The old habit', s.oldH); add('The new habit', s.newH);
    var same = [s.s1, s.s2, s.s3].map(t).filter(Boolean), nw = [s.n1, s.n2, s.n3].map(t).filter(Boolean);
    if (same.length) summary.push({ label: 'If I keep the old habit', text: same.join(' → ') });
    if (nw.length) summary.push({ label: 'If I take the new route', text: nw.join(' → ') });
    var lv = [['Good', s.good], ['Better', s.better], ['Best', s.best]].filter(function (x) { return t(x[1]); });
    if (lv.length) summary.push({ label: 'Good, better, best' + (s.level ? ' · I’m at ' + TA_LV[s.level].toLowerCase() : ''), text: lv.map(function (x) { return x[0] + ': ' + t(x[1]); }).join('\n') });
    if (log.length) summary.push({ label: 'My choice points', text: (nTow + nSwap) + ' new route (' + nSwap + ' caught and switched), ' + nAwy + ' same route' });
    add('How I catch it', s.notice); add('My anchor', s.anchor);
    self._has = !!(t(s.choice) || t(s.newH) || log.length || Object.keys(notes).some(function (k) { return t(notes[k].neu) || t(notes[k].old); })); self._title = 'Toward or Away?' + (t(s.choice) ? ' · ' + t(s.choice).slice(0, 60) : ''); var sp = flip.filter(function (r) { return notes[r.d] && notes[r.d].saved; }); self._plan = sp.length ? taPlanText(notes[sp[0].d]) : t(s.newH) ? 'New route: ' + t(s.newH) : ''; self._full = summary.slice();
    common = w6common(self, { title: 'Toward or Away?', summary: summary, blank: TA_BLANK, freshLabel: 'Start fresh', slug: 'toward-or-away' });
    var LV_ORDER = ['good', 'better', 'best'], li = LV_ORDER.indexOf(s.level), HERE = { good: [115, 183], better: [305, 160], best: [492, 76] };
    return Object.assign(w6vals(self, TA_TEXT), common, {
      on: w6on(self, TA_TEXT), n: nums.n, done: nums.done,
      hasFlip: flip.length > 0, noFlip: flip.length === 0,
      flipRows: flip.map(function (r) { var n = notes[r.d] || {}; return {
        d: r.d, whys: r.w.map(function (x) { return { t: x }; }), wants: r.y.map(function (x) { return { t: x }; }),
        saved: !!n.saved, plan: n.saved ? taPlanText(n) : '', cls: 'ta-card' + (n.saved ? ' done' : ''),
        btn: n.saved ? 'Open my plan' : (t(n.old) || t(n.neu)) ? 'Keep going →' : 'Solve this one →', btnCls: n.saved ? 'ghost' : 'primary',
        open: function () { self.setState({ open: r.d }); }
      }; }),
      slideHint: flip.length > 1 ? 'Swipe for more →' : '',
      mOpen: !!(s.open && flip.some(function (r) { return r.d === s.open; })),
      m: (function () {
        var r = flip.filter(function (x) { return x.d === s.open; })[0]; if (!r) return {};
        var n = notes[r.d] || {}, set = function (k) { return function (e) { var o = {}; o[k] = e.target.value; setNote(r.d, o); }; };
        var pk = function (v) { return function () { setNote(r.d, { pick: n.pick === v ? null : v }); }; };
        return {
          d: r.d, whys: r.w.map(function (x) { return { t: x }; }), wants: r.y.map(function (x) { return { t: x }; }),
          trig: n.trig || '', old: n.old || '', neu: n.neu || '', o1: n.o1 || '', o2: n.o2 || '', n1: n.n1 || '', n2: n.n2 || '',
          onTrig: set('trig'), onOld: set('old'), onNew: set('neu'), onO1: set('o1'), onO2: set('o2'), onN1: set('n1'), onN2: set('n2'),
          pOld: n.pick === 'old', pNew: n.pick === 'new', pOldCls: 'chip' + (n.pick === 'old' ? ' on' : ''), pNewCls: 'chip' + (n.pick === 'new' ? ' on' : ''), pickOld: pk('old'), pickNew: pk('new'),
          segs: t(n.plan) ? [{ t: t(n.plan), cls: '' }] : taSegs(n), planVal: taPlanText(n), onPlan: set('plan'), resetPlan: function () { setNote(r.d, { plan: '' }); },
          saveTxt: n.saved ? 'Update my plan ✓' : 'Save my plan ✓',
          save: function () { setNote(r.d, { saved: true, at: Date.now(), pick: n.pick || 'new' }); self.setState({ open: null }); common.celebrateFn('Plan saved!', 'Next time it happens, you already know which timeline you’re choosing.'); },
          close: function () { self.setState({ open: null }); }
        };
      })(),
      anchorTypes: w6multi(self, 'anchorTypes', TA_ANCH),
      tlPick: w6pick(self, 'tl', [['same', '✕ The old loop'], ['new', '★ The new route']]), pickedNew: s.tl === 'new', pickedOld: s.tl === 'same',
      seg: { good: 'seg g' + (li === 0 ? ' on' : li > 0 ? ' done' : ''), better: 'seg b' + (li === 1 ? ' on' : li > 1 ? ' done' : ''), best: 'seg bst' + (li === 2 ? ' on' : '') },
      hereR: li >= 0 ? 9 : 0, hasHere: li >= 0, hereX: li >= 0 ? HERE[s.level][0] : 0, hereY: li >= 0 ? HERE[s.level][1] : 0,
      levelPick: w6pick(self, 'level', [['good', 'Good'], ['better', 'Better'], ['best', 'Best']]),
      levelNote: s.level === 'good' ? 'Good is still toward. Do it every time you catch it, and you’ll know when you’re ready for better.' : s.level === 'better' ? 'Look at you. When better feels normal, best is waiting.' : s.level === 'best' ? 'All in. This is where time collapses.' : '',
      swapLvl: w6pick(self, 'slvl', [['good', 'Good'], ['better', 'Better'], ['best', 'Best']]),
      goToward: function () { self.addLog('tow'); common.celebrateFn('New route!', 'That’s a vote for the ending you want. Same choice, every time, and it becomes who you are.'); },
      goAway: function () { self.setState({ swapOpen: true }); },
      swapOpen: !!s.swapOpen,
      choseSwap: function () { self.addLog('swap', { s: t(s.swap), l: s.slvl }); common.celebrateFn('Caught it!', 'You saw the same route coming and chose again. That’s the whole practice, right there.'); },
      keepAway: function () { self.addLog('awy'); },
      hasLog: log.length > 0,
      towW: 'width:' + Math.round(100 * (nTow + nSwap) / all) + '%', awyW: 'width:' + Math.round(100 * nAwy / all) + '%',
      nTow: nTow, nSwap: nSwap, nAwy: nAwy,
      scoreNote: log.length < 3 ? 'Every choice point you catch counts, even the old-habit ones.' : (nTow + nSwap) >= nAwy ? 'The new route is winning. Your timeline is already changing.' : 'You’re catching it, and catching comes first. The switches will follow.',
      log: log.slice(0, 20).map(function (x, i) { return { cls: 'ta-tag ' + (x.dir === 'swap' ? 'swp' : x.dir), tag: x.dir === 'tow' ? '★ Toward' : x.dir === 'swap' ? '★ Switched' : '✕ Away', text: x.d, sub: (x.s ? 'Instead: ' + x.s + (x.l ? ' (' + TA_LV[x.l].toLowerCase() + ')' : '') + ' · ' : '') + fmt(x.at), remove: function () { var a = (self.state.log || []).slice(); a.splice(i, 1); self.setState({ log: a }); } }; })
    });
  }
}
