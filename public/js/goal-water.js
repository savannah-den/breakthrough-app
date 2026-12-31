/* Real little water: a row of springs you can poke. Used by both goal setting pages. */
(function () {
  var still = matchMedia('(prefers-reduced-motion:reduce)').matches, d = document;
  d.documentElement.classList.add('js');
  function Water(cv, o) {
    o = o || {}; var c = cv.getContext('2d'), W = 0, H = 0, N = 90, h = new Float32Array(N), v = new Float32Array(N), t = 0, last = 0, on = false, drops = [], me = {level: o.level == null ? 90 : o.level, to: o.level == null ? 90 : o.level, ease: o.ease || .045, floats: []};
    var amp = o.amp == null ? 6 : o.amp, A = o.alpha == null ? .86 : o.alpha;
    function size() { var r = cv.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1); if (!r.width) return; W = r.width; H = r.height; cv.width = W * q; cv.height = H * q; c.setTransform(q, 0, 0, q, 0, 0); if (still) draw(); }
    function y(x) { var f = Math.max(0, Math.min(N - 1.001, x / W * (N - 1))), i = f | 0; return me.level + h[i] + (h[i + 1] - h[i]) * (f - i) + Math.sin(x * .017 + t * 1.5) * amp + Math.sin(x * .031 - t * 1.05) * amp * .5; }
    me.y = y; me.w = function () { return W; }; me.h = function () { return H; };
    me.poke = function (x, f) { var i = Math.round(x / W * (N - 1)); for (var k = -3; k <= 3; k++) if (i + k >= 0 && i + k < N) v[i + k] += f * (1 - Math.abs(k) / 4); };
    me.splash = function (x, f, n) { me.poke(x, f); if (still) return; for (var k = 0; k < (n || 12); k++) drops.push({x: x + (Math.random() - .5) * 30, y: y(x), a: (Math.random() - .5) * 6, b: -3 - Math.random() * f * .75, r: 2 + Math.random() * 5, c: Math.random() < .3 ? '#FF4FC0' : '#FF87E8'}); };
    function wave(off, col, stroke) { c.beginPath(); c.moveTo(-10, H + 10); for (var x = -10; x <= W + 10; x += 8) c.lineTo(x, y(x + off) + (off ? -9 : 0)); c.lineTo(W + 10, H + 10); c.closePath(); c.fillStyle = col; c.fill(); if (stroke) { c.beginPath(); for (x = -10; x <= W + 10; x += 6) c[x < 0 ? 'moveTo' : 'lineTo'](x, y(x)); c.strokeStyle = '#FF4FC0'; c.lineWidth = o.line || 4; c.stroke(); } }
    function draw() {
      c.clearRect(0, 0, W, H); wave(170, 'rgba(255,184,255,.5)');
      var g = c.createLinearGradient(0, me.level, 0, me.level + (o.fade || 190)); g.addColorStop(0, 'rgba(255,135,232,' + A + ')'); g.addColorStop(1, 'rgba(255,184,255,' + (o.end == null ? 1 : o.end) + ')'); wave(0, g, 1);
      for (var i = drops.length; i--;) { var p = drops[i]; p.x += p.a; p.y += p.b; p.b += .34; if (p.y > H + 9 || (p.b > 0 && p.y > y(p.x) + 6)) { if (p.y < H) me.poke(p.x, 1); drops.splice(i, 1); continue; } c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fillStyle = p.c; c.fill(); }
      if (o.each) o.each(me, t);
    }
    function step(n) { if (!on) return; var k = Math.min(3, (n - last) / 16.7 || 1); last = n; t += k * .0167; me.level += (me.to - me.level) * (1 - Math.pow(1 - me.ease, k));
      for (var s = 0; s < 2; s++) { for (var i = 0; i < N; i++) { var l = h[i ? i - 1 : 0], r = h[i < N - 1 ? i + 1 : i]; v[i] += .2 * (l + r - 2 * h[i]) - .012 * h[i]; v[i] *= .982; } for (i = 0; i < N; i++) h[i] = Math.max(-70, Math.min(70, h[i] + v[i])); }
      draw(); requestAnimationFrame(step); }
    me.run = function (b) { if (still) { me.level = me.to; draw(); return; } if (b && !on) { on = true; last = performance.now(); requestAnimationFrame(step); } else if (!b) on = false; };
    me.size = size; size(); addEventListener('resize', size);
    if (o.auto !== false) new IntersectionObserver(function (e) { me.run(e[0].isIntersecting); }).observe(cv); return me;
  }
  // poke the water with a finger or the mouse
  function touchy(w, cv, area) { var lx = null; area.addEventListener('pointermove', function (e) { var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (lx != null && Math.abs(y - w.level) < 70) w.poke(x, Math.max(-5, Math.min(5, (x - lx) * .16))); lx = x; }, {passive: true}); area.addEventListener('pointerdown', function (e) { var r = cv.getBoundingClientRect(), y = e.clientY - r.top; if (y > w.level - 50 && y < w.level + 70) w.splash(e.clientX - r.left, 9, 10); }, {passive: true}); }
  // goals that drift past, then sink
  function floats(box, words, speed) { var L = words.map(function (x, i) { var e = d.createElement('span'); e.className = 'fl'; e.textContent = x; e.setAttribute('aria-hidden', 'true'); box.appendChild(e); return {e: e, i: i}; }), top = 0;
    return function (w, t, cv, mine) { var W = w.w(), track = Math.max(W + 200, L.length * 195), oy = cv.offsetTop; L.forEach(function (f) { var x = (f.i * track / L.length + t * speed) % track - 150, hw = f.e.offsetWidth / 2, k = Math.max(0, Math.min(1, ((x + hw) / W - .66) / .34)), y = w.y(x + hw); f.e.style.transform = 'translate(' + x + 'px,' + (oy + y - 24 + k * k * 74) + 'px) rotate(' + ((w.y(x + hw + 24) - w.y(x + hw - 24)) * .8 + k * 16) + 'deg)'; f.e.style.opacity = (still && x + hw * 2 > W ? 0 : 1 - k) * (mine ? .3 : 1); }); }; }
  // the yellow ring, drawn at its real size so the pen line stays even
  function ring(el, go) { var s = el.querySelector('svg'), r = {w: el.offsetWidth, h: el.offsetHeight}, W = r.w * 1.03 + r.h * .34, H = r.h * 1.2; if (!s) { s = d.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('aria-hidden', 'true'); el.appendChild(s); }
    var P = [22, 26, 70, 2, 250, 0, 286, 34, 314, 66, 236, 96, 140, 95, 52, 94, -6, 74, 8, 42, 18, 20, 90, 6, 190, 9].map(function (n, i) { return (i % 2 ? n / 100 * H : n / 300 * W).toFixed(1); }), D = 'M' + P[0] + ' ' + P[1]; for (var i = 2; i < P.length; i += 6) D += 'C' + P.slice(i, i + 6).join(' ');
    s.style.cssText = 'left:' + -(r.w * .015 + r.h * .17) + 'px;top:' + -r.h * .08 + 'px'; s.setAttribute('width', W); s.setAttribute('height', H); s.innerHTML = '<path pathLength="1" stroke="#6A0D28" stroke-width="10" d="' + D + '"/><path pathLength="1" stroke="#EFF52F" stroke-width="5.5" d="' + D + '"/>'; el.classList.toggle('go', !!go); }
  function rings() { d.querySelectorAll('.ring').forEach(function (e) { ring(e, true); }); var w = innerWidth; addEventListener('resize', function () { if (innerWidth !== w) { w = innerWidth; d.querySelectorAll('.ring').forEach(function (e) { ring(e); }); } }); }
  // things arrive as you scroll; [data-p] gets 0 to 1 as it crosses the screen
  function scrolls() { var io = new IntersectionObserver(function (L) { L.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, {rootMargin: '0px 0px -12% 0px'}); d.querySelectorAll('.rv,.next li').forEach(function (e) { io.observe(e); }); var P = [].slice.call(d.querySelectorAll('[data-p]')), q = false; function go() { q = false; var H = innerHeight; P.forEach(function (e) { var r = e.getBoundingClientRect(); if (r.bottom < -200 || r.top > H + 200) return; e.style.setProperty('--p', Math.max(0, Math.min(1, (H * .9 - r.top) / (H * (+e.dataset.p || .5)))).toFixed(3)); }); d.documentElement.style.setProperty('--sc', Math.min(1, scrollY / H).toFixed(3)); } function ask() { if (!q) { q = true; requestAnimationFrame(go); } } addEventListener('scroll', ask, {passive: true}); addEventListener('resize', ask); go(); }
  // the page fills up, or drains away
  function flood(up, done) { if (still) { var o = d.getElementById('flood'); if (o) o.remove(); return done && done(); } var cv = d.getElementById('flood') || d.body.appendChild(Object.assign(d.createElement('canvas'), {id: 'flood'})); cv.style.background = 'none'; var H = innerHeight, w = Water(cv, {level: up ? H + 60 : -60, amp: 13, alpha: 1, fade: H * .8, line: 7, auto: false}), t0 = performance.now(), D = up ? 1150 : 1500, ended = false; w.run(true);
    function end() { if (ended) return; ended = true; if (!up) { w.run(false); cv.remove(); } done && done(); }
    (function f(n) { var k = Math.max(0, Math.min(1, (n - t0) / D)), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; w.level = w.to = up ? H + 60 - e * (H + 120) : -60 + e * (H + 120); if (Math.random() < .3) w.poke(Math.random() * innerWidth, up ? -3 : 3); if (k < 1) requestAnimationFrame(f); else end(); })(t0); setTimeout(end, D + 400); }
  window.Goal = {Water: Water, touchy: touchy, floats: floats, rings: rings, scrolls: scrolls, flood: flood, still: still, ready: function (f) { (d.fonts && d.fonts.ready ? Promise.race([d.fonts.ready, new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve()).then(f); }};
})();
