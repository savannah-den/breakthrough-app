var FS_KEY = 'flip-side-v1';
var FS_TEXT = ['desired', 'newTheme'];
var FS_SAVED = FS_TEXT.concat(['rows', 'themes', 'custom', 'tEnd', 'run']);
var FS_BLANK = { desired: '', newTheme: '', rows: [], themes: {}, custom: [], tEnd: 0 };
var FS_THEMES = __THEMES__;
var FS_HINTS = [
  ['Freedom of time', /\b(time|hours|calendar|schedule|9 ?to ?5|busy|rush|clock)/i],
  ['Freedom in money', /\b(money|income|pay|paid|earn|debt|bills|broke|afford|financ)/i],
  ['Freedom of choice', /\b(boss|choose|choice|control|decide|told what|permission|my own)/i],
  ['Belonging', /\b(belong|community|fit in|outsider|left out|tribe)/i],
  ['Connection', /\b(husband|wife|partner|kids|friend|connect|close|lonely|disconnect|love|family)/i],
  ['Calm', /\b(calm|chaos|chaotic|stress|overwhelm|anxious|anxiety|peace|messy|mess)/i],
  ['Health and energy', /\b(health|energy|tired|exhaust|sleep|body|pain|ache|posture|fit|sick)/i],
  ['Creativity', /\b(creat|art|make things|design|write|paint|music)/i],
  ['Purpose', /\b(purpose|meaning|mission|impact|fulfil|matter)/i],
  ['Security', /\b(safe|secure|stable|stability|certain)/i],
  ['Being seen', /\b(seen|heard|recogni|invisible|valued|appreciat)/i],
  ['Rest', /\b(rest|slow|break|burn ?out|holiday|downtime)/i],
  ['Adventure', /\b(travel|adventure|explore|new places|bored|boring)/i],
  ['Ease', /\b(easy|ease|simple|hard work|struggle|effort)/i]
];
function fsArr(v) { if (Array.isArray(v)) return v.slice(); var t = w6t(v); return t ? [t] : []; }
function fsNorm(rows) { return (rows || []).map(function (r) { var w = fsArr(r.w), y = fsArr(r.y); return { d: r.d || '', w: w.length ? w : [''], y: y.length ? y : [''] }; }); }

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = Object.assign({}, JSON.parse(JSON.stringify(FS_BLANK)), { introOpen: w6intro(this, 'bt-intro-flip'), celebrate: null, copied: '', confirmClear: false, now: Date.now() });
  }
  componentDidMount() {
    w6load(this, FS_KEY);
    this.setState({ rows: fsNorm(this.state.rows).filter(function (r) { return w6t(r.d) || r.w.some(w6t) || r.y.some(w6t); }) });
    var self = this;
    this._tick = setInterval(function () {
      var e = self.state.tEnd; if (!e) return;
      if (Date.now() >= e) { self.setState({ tEnd: 0, now: Date.now() }); if (self._done) self._done(); return; }
      self.setState({ now: Date.now() });
    }, 1000);
  }
  componentDidUpdate() { w6store(this, FS_KEY, FS_SAVED); w6autotick(this, 'the-flip-side', this._has, false); }
  edit(i, fn) { var r = fsNorm(this.state.rows); while (r.length <= i) r.push({ d: '', w: [''], y: [''] }); fn(r[i]); this.setState({ rows: r }); }
  toggleTheme(name) {
    var th = Object.assign({}, this.state.themes || {});
    if (th[name]) delete th[name]; else { if (Object.keys(th).length >= 3) return; th[name] = true; }
    this.setState({ themes: th });
  }
  renderVals() {
    var self = this, s = this.state, t = w6t;
    var rows = fsNorm(s.rows);
    var real = rows.filter(function (r) { return t(r.d); });
    var allW = [], allY = [], countY = {};
    rows.forEach(function (r) {
      r.w.forEach(function (x) { x = t(x); if (x && allW.indexOf(x) < 0) allW.push(x); });
      r.y.forEach(function (x) { x = t(x); if (!x) return; if (allY.indexOf(x) < 0) allY.push(x); countY[x.toLowerCase()] = (countY[x.toLowerCase()] || 0) + 1; });
    });
    var nWhy = real.filter(function (r) { return r.w.some(t); }).length;
    var nFlip = real.filter(function (r) { return r.y.some(t); }).length;
    var picked = Object.keys(s.themes || {});
    var nums = w6numbers(['cols', 'themes', 'desired'], { cols: real.length > 0 && nFlip === real.length, themes: picked.length >= 1, desired: !!t(s.desired) });
    var common;
    var left = s.tEnd ? Math.max(0, Math.round((s.tEnd - (s.now || Date.now())) / 1000)) : 600;
    var mm = Math.floor(left / 60), ss = left % 60;
    this._done = function () { if (common) common.celebrateFn('Time!', real.length + ' “don’t wants” out of your head. Now find the whys.'); };
    var summary = [];
    real.forEach(function (r) {
      var w = r.w.map(t).filter(Boolean), y = r.y.map(t).filter(Boolean);
      summary.push({ label: 'I don’t want: ' + t(r.d), text: (w.length ? 'Why: ' + w.join(' · ') : '') + (y.length ? (w.length ? '\n' : '') + 'I want: ' + y.join(' · ') : '') || '…' });
    });
    if (picked.length) summary.push({ label: 'My top themes', text: picked.join(', ') });
    if (t(s.desired)) summary.push({ label: 'My desired reality', text: t(s.desired) });
    self._has = real.length > 0 && (nWhy > 0 || nFlip > 0);
    self._title = 'The Flip Side';
    self._plan = t(s.desired) || (allY.length ? 'I want: ' + allY.slice(0, 4).join(' · ') : '');
    self._full = summary.slice();
    common = w6common(self, { title: 'The Flip Side', summary: summary, blank: FS_BLANK, freshLabel: 'Start a new page', slug: 'the-flip-side' });
    var quick = function (all, mine, add) {
      var have = mine.map(t);
      return all.filter(function (x) { return have.indexOf(x) < 0; }).slice(0, 6).map(function (x) { return { t: x.length > 42 ? x.slice(0, 40) + '…' : x, add: function () { add(x); } }; });
    };
    // the map always ends with one empty row, ready for the next "don't want"
    var shown = rows.slice(); if (!shown.length || t(shown[shown.length - 1].d)) shown.push({ d: '', w: [''], y: [''] });
    // theme suggestions: wants they've repeated, plus themes their words point to
    var sugg = [], seen = {};
    Object.keys(countY).forEach(function (k) { if (countY[k] >= 2) { var orig = allY.filter(function (x) { return x.toLowerCase() === k; })[0]; sugg.push({ name: w6cap(orig), why: 'came up ' + countY[k] + ' times' }); seen[k] = 1; } });
    var text = rows.map(function (r) { return [r.d].concat(r.w, r.y).join(' '); }).join(' ');
    FS_HINTS.forEach(function (h) { var m = text.match(new RegExp(h[1].source, 'gi')); if (m && !seen[h[0].toLowerCase()]) { sugg.push({ name: h[0], why: 'from your answers' , n: m.length }); seen[h[0].toLowerCase()] = 1; } });
    sugg = sugg.slice(0, 6);
    var allThemes = FS_THEMES.concat((s.custom || []).filter(function (c) { return FS_THEMES.indexOf(c) < 0; }));
    var themeChip = function (name) { var on = !!(s.themes || {})[name]; return { label: name, cls: on ? 'chip on' : 'chip', pressed: on ? 'true' : 'false', pick: function () { self.toggleTheme(name); } }; };
    return Object.assign(w6vals(self, FS_TEXT), common, {
      on: w6on(self, FS_TEXT), n: nums.n, done: nums.done,
      timeLeft: mm + ':' + (ss < 10 ? '0' : '') + ss,
      timerLabel: s.tEnd ? 'Stop' : (real.length ? 'Go again' : 'Start 10 minutes'),
      timerCls: s.tEnd ? 'ghost' : 'primary lime edge',
      timerNote: s.tEnd ? 'Quick, quick, quick. Fill the “I don’t want” column first. Don’t edit, just add.' : 'Optional: start the clock and fill the “I don’t want” column as fast as you can.',
      timerBtn: function () { if (self.state.tEnd) self.setState({ tEnd: 0 }); else self.setState({ tEnd: Date.now() + 600000, now: Date.now() }); },
      rows: shown.map(function (r, i) {
        var isReal = i < rows.length && !!t(r.d);
        var wq = quick(allW, r.w, function (x) { self.edit(i, function (row) { var k = row.w.map(t).indexOf(''); if (k >= 0) row.w[k] = x; else row.w.push(x); }); });
        var yq = quick(allY, r.y, function (x) { self.edit(i, function (row) { var k = row.y.map(t).indexOf(''); if (k >= 0) row.y[k] = x; else row.y.push(x); }); });
        return {
          d: r.d, real: isReal, cls: isReal ? 'fs-row' : 'fs-row ghost',
          ph: i === 0 ? 'I don’t want… (e.g. sleeping in and rushing my mornings)' : 'I don’t want… (another one?)',
          onD: function (e) { var v = e.target.value; self.edit(i, function (row) { row.d = v; }); },
          remove: function () { var a = fsNorm(self.state.rows); a.splice(i, 1); self.setState({ rows: a }); },
          whys: r.w.map(function (v, k) { return { v: v, on: function (e) { var x = e.target.value; self.edit(i, function (row) { row.w[k] = x; }); }, remove: function () { self.edit(i, function (row) { row.w.splice(k, 1); if (!row.w.length) row.w.push(''); }); } }; }),
          wants: r.y.map(function (v, k) { return { v: v, on: function (e) { var x = e.target.value; self.edit(i, function (row) { row.y[k] = x; }); }, remove: function () { self.edit(i, function (row) { row.y.splice(k, 1); if (!row.y.length) row.y.push(''); }); } }; }),
          addWhy: function () { self.edit(i, function (row) { row.w.push(''); }); },
          addWant: function () { self.edit(i, function (row) { row.y.push(''); }); },
          wq: wq, hasWq: wq.length > 0, yq: yq, hasYq: yq.length > 0
        };
      }),
      flipNote: !real.length ? '' : nFlip === real.length ? 'Every one flipped. That’s your direction.' : nWhy + ' of ' + real.length + ' with a why, ' + nFlip + ' flipped. No rush, come back to these all week.',
      autoNote: self._has ? '✓ Saving to your Becoming Book as you go' : '',
      themes: allThemes.map(themeChip),
      addTheme: function () {
        var v = w6cap(t(self.state.newTheme)); if (!v) return;
        var c = (self.state.custom || []).slice(); if (c.indexOf(v) < 0 && FS_THEMES.indexOf(v) < 0) c.push(v);
        var th = Object.assign({}, self.state.themes || {}); if (Object.keys(th).length < 3) th[v] = true;
        self.setState({ custom: c, themes: th, newTheme: '' });
      },
      themeLine: picked.length ? picked.join(' · ') : ''
    });
  }
}
