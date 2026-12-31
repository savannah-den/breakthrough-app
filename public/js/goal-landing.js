/* Goal Setting for AuDHD Brains: the landing page. Falling goals, then one goal going from blurry to sharp. */
(function () {
  var d = document, G = window.Goal, $ = function (s) { return d.querySelector(s); }, $$ = function (s) { return [].slice.call(d.querySelectorAll(s)); }, still = G.still, root = d.documentElement;
  if (!still) root.classList.add('go3');
  // what each goal turns into. These are examples, not anyone's results
  var GOALS = {
    'make more money': ['How much?', 'earn $10,000 extra', 'by 30 June', 'by pitching one person every Tuesday'],
    'get fit': ['What counts as fit?', 'run 5 km without stopping', 'by 1 June', 'by running Monday, Wednesday and Saturday'],
    'get organised': ['What would I see?', 'a clear desk and an empty inbox', 'by 28 February', 'by doing 10 minutes after breakfast'],
    'start my business': ['What comes first?', '3 paying clients', 'by 31 March', 'by messaging two people a day'],
    'finish what I start': ['Finish which one?', 'one online course, done', 'by 30 April', 'by doing one lesson every Sunday'],
    'drink more water': ['How much?', '2 litres a day', 'by 1 February', 'by filling my bottle while the kettle boils'],
    'read more': ['How many?', '6 books, finished', 'by 30 June', 'by reading 10 pages in bed'],
    'learn guitar': ['Learn what?', 'play one whole song', 'by 1 May', 'by playing 10 minutes after dinner'],
    'save money': ['How much?', '$3,000 in the bank', 'by 30 June', 'by moving $120 every Friday'],
    'sleep better': ['What time?', 'lights out by 10:30, five nights a week', 'by 1 March', 'by charging my phone in the kitchen'],
    'be less stressed': ['What would change?', 'two nights a week with no laptop', 'by 1 March', 'by blocking them out today'],
    'eat better': ['What\'s on the plate?', 'home-cooked dinner four nights a week', 'by 1 March', 'by doing one shop every Sunday']
  }, NAMES = Object.keys(GOALS), CUSTOM = ['What exactly?', 'something you could film', 'by a real date', 'by doing one small thing first'];
  var goal = $('#goal'), F = $('#join form'), hero = $('#hero'), card = $('#join'), now = '';
  var tidy = function () { return goal.value.replace(/\s+/g, ' ').trim(); };

  /* ---- falling goals. Each note is a stiff row of circles, so it can tip, stack and get flung ---- */
  var rain = $('#rain'), B = [], me = null, raf = 0, calm = 0, W = {}, held = null, grab = null;
  function measure() { var h = hero.getBoundingClientRect(), c = card.getBoundingClientRect(), a = $('.scene .a').getBoundingClientRect(), wide = innerWidth >= 860; W = {l: wide ? 0 : c.left, r: wide ? h.width : c.right, b: wide ? Math.min(h.height, innerHeight - 6) : h.height, c: {l: c.left, r: c.right, t: c.top - h.top, b: c.bottom - h.top + 60}, hx: (a.left + a.right) / 2 - 2, hy: a.top - h.top + a.height * .17, hr: a.width * .25, tx: (c.left + c.right) / 2, ty: c.top - h.top - 22}; }
  function make(t, x, y, k) {
    var e = d.createElement('span'); e.className = 'n c' + k % 3; e.textContent = t; rain.appendChild(e);
    var b = {e: e, t: t, a: 0}; fit(b); set(b, x, y, (Math.random() - .5) * .9); b.p.forEach(function (p) { p.ox = p.x + (Math.random() - .5) * 2; }); B.push(b);
    e.addEventListener('pointerdown', function (v) { b.down = [v.clientX, v.clientY, performance.now()]; if (v.pointerType === 'mouse') { grab = {b: b, x: v.clientX, y: v.clientY}; e.setPointerCapture(v.pointerId); wake(); } });
    e.addEventListener('pointermove', function (v) { if (grab && grab.b === b) { grab.x = v.clientX; grab.y = v.clientY; wake(); } });
    e.addEventListener('pointerup', function (v) { grab = null; if (b.down && Math.hypot(v.clientX - b.down[0], v.clientY - b.down[1]) < 8) { goal.value = b.t; pick(b); } b.down = null; }); e.addEventListener('pointercancel', function () { grab = null; b.down = null; });
    return b;
  }
  function fit(b) { b.w = b.e.offsetWidth; b.h = b.e.offsetHeight; var r = b.r = b.h / 2, L = Math.max(1, b.w - b.h), n = Math.max(2, Math.ceil(L / (r * 1.25)) + 1); b.rest = []; for (var i = 0; i < n; i++) b.rest.push(-L / 2 + L * i / (n - 1)); b.R = b.w / 2 + 2; }
  function set(b, x, y, a) { b.x = x; b.y = y; b.a = a; b.p = b.rest.map(function (q) { var X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q; return {x: X, y: Y, ox: X, oy: Y}; }); }
  function rigid(b) { var n = b.p.length, x = 0, y = 0, c = 0, s = 0, i; for (i = 0; i < n; i++) { x += b.p[i].x; y += b.p[i].y; } x /= n; y /= n; for (i = 0; i < n; i++) { c += (b.p[i].x - x) * b.rest[i]; s += (b.p[i].y - y) * b.rest[i]; } var a = Math.max(-1.25, Math.min(1.25, Math.atan2(s, c))); b.x = x; b.y = y; b.a = a; for (i = 0; i < n; i++) { b.p[i].x = x + Math.cos(a) * b.rest[i]; b.p[i].y = y + Math.sin(a) * b.rest[i]; } }
  function rub(p, nx, ny, f) { var vx = p.x - p.ox, vy = p.y - p.oy, k = vx * -ny + vy * nx; p.ox += -ny * k * f; p.oy += nx * k * f; }
  function world(b) { if (now && b !== me) return; b.p.forEach(function (p) { var r = b.r, C = W.c, dx, dy, q;
    if (p.x < W.l + r) p.x = W.l + r; if (p.x > W.r - r) p.x = W.r - r; if (p.y > W.b - r) { p.y = W.b - r; rub(p, 0, -1, .3); }
    var X = Math.max(C.l, Math.min(C.r, p.x)), Y = Math.max(C.t, Math.min(C.b, p.y)); dx = p.x - X; dy = p.y - Y; q = Math.hypot(dx, dy);
    if (!q && p.y > C.t) { if (p.y - C.t < 60) { p.y = C.t - r; } else p.x = p.x < (C.l + C.r) / 2 ? C.l - r : C.r + r; } else if (q < r) { p.x = X + dx / (q || 1) * r; p.y = Y + dy / (q || 1) * r; rub(p, dx / (q || 1), dy / (q || 1), .3); }
    if (!now) { dx = p.x - W.hx; dy = p.y - W.hy; q = Math.hypot(dx, dy); if (q < W.hr + r) { p.x = W.hx + dx / (q || 1) * (W.hr + r); p.y = W.hy + dy / (q || 1) * (W.hr + r); } } }); }
  function pair(a, b) { if (now || a.gone || b.gone || Math.hypot(a.x - b.x, a.y - b.y) > a.R + b.R) return; var m = a.r + b.r, wa = a === me && now ? 0 : b === me && now ? 1 : .5; for (var i = 0; i < a.p.length; i++) for (var j = 0; j < b.p.length; j++) { var p = a.p[i], q = b.p[j], dx = q.x - p.x, dy = q.y - p.y, s = dx * dx + dy * dy; if (s < m * m && s > .01) { s = Math.sqrt(s); var o = (m - s) * .8, nx = dx / s, ny = dy / s; p.x -= nx * o * wa; p.y -= ny * o * wa; q.x += nx * o * (1 - wa); q.y += ny * o * (1 - wa); rub(p, nx, ny, .04); rub(q, nx, ny, .04); } } }
  function step() {
    var go = 0, i, j, k; B.forEach(function (b) { if (b.gone) return; if (now && b !== me && b.y > W.b + 260) { b.gone = 1; b.e.style.visibility = 'hidden'; return; } b.p.forEach(function (p) { var vx = (p.x - p.ox) * .985, vy = (p.y - p.oy) * .985; vx = Math.max(-26, Math.min(26, vx)); vy = Math.max(-26, Math.min(26, vy)); p.ox = p.x; p.oy = p.y; p.x += vx; p.y += vy + (b === me && now ? 0 : .55); }); if (!(b === me && now)) { var tq = Math.abs(b.a) > 1.45 ? (b.a > 0 ? .62 : -.62) : Math.sin(b.a) * .62; b.p.forEach(function (p, i) { p.y -= tq * b.rest[i] / (b.w / 2); }); } });
    if (now && me) { var n = me.p.length; me.p.forEach(function (p, i) { var X = W.tx + me.rest[i], Y = W.ty + me.rest[i] * -.035; p.x += (X - p.x) * .16; p.y += (Y - p.y) * .16; p.ox += (p.x - p.ox) * .3; p.oy += (p.y - p.oy) * .3; }); }
    if (grab) { var h = hero.getBoundingClientRect(), b = grab.b, gx = grab.x - h.left - b.x, gy = grab.y - h.top - b.y; b.p.forEach(function (p) { p.x += gx * .3; p.y += gy * .3; p.ox += gx * .1; p.oy += gy * .1; }); }
    for (k = 0; k < 5; k++) { for (i = 0; i < B.length; i++) for (j = i + 1; j < B.length; j++) pair(B[i], B[j]); B.forEach(function (b) { if (b.gone) return; if (!(b === me && now)) world(b); rigid(b); }); }
    B.forEach(function (b) { if (!b.gone) b.p.forEach(function (p) { go = Math.max(go, Math.abs(p.x - p.ox) + Math.abs(p.y - p.oy)); }); }); return go;
  }
  function paint() { B.forEach(function (b) { b.e.style.transform = 'translate(' + (b.x - b.w / 2).toFixed(1) + 'px,' + (b.y - b.h / 2).toFixed(1) + 'px) rotate(' + b.a.toFixed(4) + 'rad)'; }); }
  var last = 0, acc = 0;
  function loop(t) { acc += Math.min(50, t - last); last = t; var go = 0; while (acc >= 16.6) { go = step(); acc -= 16.6; } paint(); calm = go < .5 && !grab ? calm + 1 : 0; if (calm > 70) { raf = 0; return; } raf = requestAnimationFrame(loop); }
  function wake() { calm = 0; if (!raf && !still) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function shove(b, x, y) { b.p.forEach(function (p, i) { p.ox = p.x - x; p.oy = p.y - y + (i ? 0 : 3); }); }
  function pour() { measure(); var wide = innerWidth >= 860, L = NAMES.concat(wide ? ['wake up at 5am', 'learn Spanish', 'more me time', 'post every day', 'call Mum more', 'stop scrolling'] : []); if (!wide) L = ['make more money', 'get fit', 'be less stressed', 'read more', 'finish what I start', 'learn guitar', 'sleep better'].slice(0, innerWidth < 360 ? 4 : 7);
    L.forEach(function (t, i) { setTimeout(function () { var x = wide ? (i % 9 === 5 ? W.c.l + Math.random() * (W.c.r - W.c.l) : 90 + Math.random() * (W.c.l - 180)) : (i % 2 ? W.r - 70 : W.l + 70) + (Math.random() - .5) * 40; make(t, x, -50, i); wake(); }, 500 + i * (wide ? 130 : 190)); }); }
  function back2(b, x, y) { b.gone = 0; b.e.style.visibility = ''; set(b, x, y, 0); }
  // they pick one: everything else gets thrown off, and Sav goes from overwhelmed to arms out
  function pick(b) {
    var t = tidy(); if (t === now) return; var was = now; now = t; hero.classList.toggle('picked', !!t); say(t);
    if (still) return;
    if (!t) { if (me) { me.e.classList.remove('me'); if (me.own) { me.e.remove(); B.splice(B.indexOf(me), 1); } me = null; } B.forEach(function (q, i) { if (q.gone) back2(q, W.l + 80 + Math.random() * (W.r - W.l - 160), -50 - i * 60); }); wake(); return; }
    b = b || B.filter(function (q) { return q.t === t && !q.own; })[0];
    if (!b && me && me.own) b = me; if (me && me !== b) { me.e.classList.remove('me'); if (me.own) { me.e.remove(); B.splice(B.indexOf(me), 1); } }
    if (!b) { b = make(t, W.tx, -40, 0); b.own = 1; } if (b.gone) back2(b, W.tx, -40); me = b; b.t = t; b.e.classList.add('me'); b.e.textContent = t.length > 24 ? t.slice(0, 23) + '…' : t; var x = b.x, y = b.y; fit(b); set(b, x, y, b.a);
    if (!was || !b.own) B.forEach(function (q) { if (q === b || q.gone) return; var dx = q.x - W.tx, dy = q.y - W.ty - 60, s = Math.hypot(dx, dy) || 1, f = innerWidth < 860 ? 15 : 21; if (s < 620) shove(q, dx / s * f, dy / s * f - 9); }); wake();
  }
  var wait; goal.addEventListener('input', function () { goal.style.height = '54px'; goal.style.height = Math.min(150, goal.scrollHeight + 3) + 'px'; clearTimeout(wait); wait = setTimeout(pick, now ? 60 : 350); });
  goal.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); F.first_name.focus(); } });
  NAMES.slice(0, 5).forEach(function (x) { var b = d.createElement('button'); b.type = 'button'; b.textContent = x; b.onclick = function () { goal.value = x; pick(); }; $('#egs').appendChild(b); });
  hero.addEventListener('pointermove', function (e) { if (grab || still || now) return; var h = hero.getBoundingClientRect(), x = e.clientX - h.left, y = e.clientY - h.top, hit = 0; B.forEach(function (b) { if (b === me && now) return; if (Math.hypot(b.x - x, b.y - y) < 46) { hit = 1; b.p.forEach(function (p) { p.ox -= Math.max(-3, Math.min(3, e.movementX * .12)); p.oy -= Math.max(-3, Math.min(3, e.movementY * .12)); }); } }); if (hit) wake(); }, {passive: true});
  var vw = innerWidth; function resized() { measure(); if (innerWidth !== vw) { vw = innerWidth; B.forEach(function (b) { fit(b); set(b, Math.max(W.l + 80, Math.min(W.r - 80, b.x)), Math.min(b.y, W.c.t - 60), 0); }); } wake(); }

  /* ---- blurry to sharp, scrubbed by the scroll ---- */
  var sharp = $('#sharp'), gz = $('#gz'), L = $$('.ln'), ask = $('#ask'), who = $$('.who2'), disc = $('.disc'), cap = $('#cap'), Q = [], chars = [], CAPS = ['This is the goal you\'ve got. Your brain can\'t chase something it can\'t see.', 'So we ask it better questions.', 'Now your brain has something to chase.'];
  function rnd(n) { var x = Math.sin(n * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); }
  function say(t) {
    t = t || 'make more money'; var s = GOALS[t.toLowerCase()] || CUSTOM, k = t.length > 40 ? t.slice(0, 39) + '…' : t; gz.innerHTML = ''; [0, 1, 2].forEach(function (i) { var e = d.createElement('span'); e.textContent = k; if (i) { e.className = 'g'; e.setAttribute('aria-hidden', 'true'); } gz.appendChild(e); });
    gz.style.fontSize = k.length > 20 ? 'clamp(44px,12.4vw,104px)' : ''; Q = [s[0], 'By when?', 'What will I do?']; chars = L.map(function (l, i) { var x = s[i + 1], n = 0, out = []; l.innerHTML = ''; l.setAttribute('aria-label', x); l.style.fontSize = x.length < 12 ? 'clamp(54px,15.4vw,118px)' : x.length < 17 ? 'clamp(48px,13.4vw,118px)' : x.length < 27 ? 'clamp(44px,12.2vw,92px)' : 'clamp(34px,9.4vw,66px)';
      x.split(' ').forEach(function (word, wi) { if (wi) l.appendChild(d.createTextNode(' ')); var w = d.createElement('span'); w.className = 'wd'; w.setAttribute('aria-hidden', 'true'); word.split('').forEach(function (c) { var e = d.createElement('i'), z = i * 97 + ++n; e.textContent = c; w.appendChild(e); out.push({e: e, x: (rnd(z) - .5) * 460, y: (rnd(z + 31) - .4) * 420, r: (rnd(z + 57) - .5) * 260, s: .5 + rnd(z + 83) * 1.9, d: rnd(z + 7) * .45}); }); l.appendChild(w); }); return out; });
    fitStory(); drawn = -1; tick();
  }
  function fitStory() { if (still) return; L.forEach(function (l) { l.style.zoom = ''; }); var st = $('.sharp .st').getBoundingClientRect(), base = parseFloat(getComputedStyle(L[0]).zoom) || 1, m = gz.style.marginBottom, t = gz.style.transform; gz.style.marginBottom = -.66 * gz.offsetHeight + 'px'; gz.style.transform = 'none';
    var top = L[0].getBoundingClientRect().top - st.top, tall = L[2].getBoundingClientRect().bottom - st.top - top, room = innerHeight - 112 - top; for (var z = base; z > .5 && tall > room; ) { z -= .05; L.forEach(function (l) { l.style.zoom = z; }); tall = L[2].getBoundingClientRect().bottom - st.top - top; } gz.style.marginBottom = m; gz.style.transform = t; }
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; } function part(p, a, b) { return cl((p - a) / (b - a)); } function out(x) { return 1 - Math.pow(1 - x, 3); } function back(x) { return x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2); }
  var S = 0, A = 0, drawn = -1, CUT = [[.17, .4], [.4, .6], [.6, .8]], time = 0;
  function story(p) {
    var foc = part(p, .13, .24), wob = (1 - foc) * 1; gz.style.transform = 'translateY(' + ((1 - foc) * innerHeight * (innerWidth < 860 ? .17 : .12)).toFixed(1) + 'px) scale(' + (1 - foc * .66) + ')'; gz.style.marginBottom = -foc * .66 * gz.offsetHeight + 'px'; gz.style.filter = wob > .02 ? 'blur(' + (wob * (innerWidth < 860 ? 5 : 8) * (1 + .35 * Math.sin(time * 1.7))).toFixed(1) + 'px)' : 'none'; gz.style.textDecoration = foc > .9 ? 'line-through' : 'none'; gz.style.opacity = 1 - foc * .35;
    [].forEach.call(gz.children, function (e, i) { if (i) { e.style.opacity = wob * .42; e.style.transform = 'translate(' + (Math.sin(time * (1.1 + i * .4) + i * 2) * 20 * wob).toFixed(1) + 'px,' + (Math.cos(time * (.9 + i * .3) + i) * 13 * wob).toFixed(1) + 'px)'; } });
    chars.forEach(function (c, i) { var a = CUT[i][0] + .035, q = part(p, a, a + .115); L[i].style.visibility = q > 0 ? 'visible' : 'hidden'; L[i].style.filter = q > 0 && q < .97 ? 'blur(' + ((1 - q) * 5).toFixed(1) + 'px)' : 'none'; c.forEach(function (k) { var v = out(part(q, k.d, k.d + .55)), m = 1 - v; k.e.style.opacity = cl(v * 2.4); k.e.style.transform = m < .001 ? 'none' : 'translate(' + (k.x * m).toFixed(1) + 'px,' + (k.y * m).toFixed(1) + 'px) rotate(' + (k.r * m).toFixed(1) + 'deg) scale(' + (1 + (k.s - 1) * m).toFixed(3) + ')'; }); });
    var n = -1; CUT.forEach(function (c, i) { var v = back(part(p, c[0], c[0] + .035)) * (1 - part(p, c[1] - .018, c[1])); who[i].style.opacity = v > .02 ? 1 : 0; who[i].style.transform = 'translateY(' + ((1 - v) * 105).toFixed(1) + '%) rotate(' + ((1 - v) * 14).toFixed(1) + 'deg)'; if (p >= c[0] && p < c[1]) { n = i; ask.style.opacity = v > .05 ? 1 : 0; ask.style.transform = 'scale(' + Math.max(0, v).toFixed(3) + ') rotate(' + ((1 - v) * -14 - 2).toFixed(1) + 'deg)'; } });
    if (n < 0) ask.style.opacity = 0; else if (ask.textContent !== Q[n]) ask.textContent = Q[n];
    var f = part(p, .8, .9), e = f * f * (3 - 2 * f); disc.style.transform = 'scale(' + (e * Math.hypot(innerWidth, innerHeight) / 4.2).toFixed(2) + ')'; sharp.classList.toggle('fin', f > .42); L[1].style.setProperty('--u', out(part(p, .86, .95)));
    var j = back(part(p, .83, .92)); who[3].style.opacity = j > .02 ? 1 : 0; who[3].style.transform = 'translateY(' + ((1 - j) * 110).toFixed(1) + '%)'; var ct = CAPS[p < .16 ? 0 : p < .84 ? 1 : 2]; if (cap.textContent !== ct) cap.textContent = ct;
  }
  /* ---- the phone, held in the middle while the screens go past ---- */
  var app = $('#run'), li = $$('.fs2 li'), dev = $('.one .dev'), sc = $$('.one .sc div'), pp = $$('.one .pp');
  function phone(p) { var N = li.length, q = p * N, i = Math.min(N - 1, Math.floor(q)), f = q - i, mv = i < N - 1 ? part(f, .8, 1) : 0, pos = i + mv * mv * (3 - 2 * mv);
    li.forEach(function (l, k) { var v = 1 - cl(Math.abs(pos - k) * 2.3); l.style.opacity = v; l.style.visibility = v > .01 ? 'visible' : 'hidden'; l.style.transform = 'translateY(' + ((k - pos) * 70).toFixed(1) + 'px)'; });
    sc.forEach(function (s, k) { s.style.transform = 'translateY(' + ((k - pos) * 100).toFixed(2) + '%)'; var im = s.firstChild, room = Math.max(0, im.offsetHeight - s.offsetHeight); im.style.transform = 'translateY(' + (-room * cl((q - k - .22) / .56)).toFixed(1) + 'px)'; });
    pp.forEach(function (e) { var k = +e.dataset.k, v = back(part(q - k, .1 + e.dataset.o * .12, .26 + e.dataset.o * .12)) * (1 - part(q - k, .76, .88)); if (k === 0) v = Math.max(v, 0); e.style.opacity = v > .03 ? 1 : 0; e.style.transform = 'translateZ(70px) scale(' + Math.max(0, v).toFixed(3) + ') rotate(' + (e.classList.contains('r') ? 4 : -4) + 'deg)'; });
    dev.style.transform = 'rotateY(' + (Math.sin(q * Math.PI) * (innerWidth < 860 ? 11 : 17) + (innerWidth < 860 ? 0 : -8)).toFixed(2) + 'deg) rotateX(' + (Math.cos(q * Math.PI) * 5).toFixed(2) + 'deg)'; }
  function prog(e) { var r = e.getBoundingClientRect(); return [cl(-r.top / Math.max(1, r.height - innerHeight)), r.bottom > 0 && r.top < innerHeight]; }
  var on = 0; function tick() { if (still) return; if (!on) { on = 1; requestAnimationFrame(frame); } }
  function frame(t) { on = 0; time = t / 1000; var a = prog(sharp), b = prog(app), more = 0; if (a[1]) { S += (a[0] - S) * .2; if (Math.abs(a[0] - S) < .0004) S = a[0]; if (S !== drawn || S < .25) story(S); drawn = S; more = S !== a[0] || S < .25; } else S = a[0]; if (b[1]) { A += (b[0] - A) * .2; if (Math.abs(b[0] - A) < .0004) A = b[0]; phone(A); more = more || A !== b[0]; } else A = b[0]; if (more) tick(); }
  addEventListener('scroll', tick, {passive: true}); addEventListener('resize', function () { drawn = -1; resized(); fitStory(); tick(); });

  G.scrolls(); say(''); G.ready(function () { fitStory(); G.rings(); if (!still) pour(); tick(); }); if (window.ResizeObserver) new ResizeObserver(function () { measure(); wake(); }).observe(card);

  /* ---- sign up ---- */
  function err(t, el) { $('#err').textContent = t; $('#err').hidden = !t; if (el) el.focus(); }
  F.addEventListener('submit', function (e) {
    e.preventDefault(); err(''); var n = F.first_name.value.trim(), m = F.email.value.trim(), t = tidy(), b = $('#go');
    if (!n) return err('Pop your first name in.', F.first_name); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)) return err('Check your email address. Something\'s missing.', F.email);
    b.disabled = true; b.textContent = 'Saving your spot...';
    fetch('/.netlify/functions/lead', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({kind: 'challenge', challenge: 'goals', first_name: n, email: m, website: F.website.value, goal: t})}).then(function (r) { return r.json(); }).then(function (r) {
      if (!r || !r.ok) throw new Error((r && r.error) || ''); try { sessionStorage.setItem('goalList', JSON.stringify({n: n, g: t})); } catch (x) {}
      G.flood(true, function () { location.href = '/on-the-waitlist'; });
    }).catch(function (x) { b.disabled = false; b.textContent = 'Put me on the waitlist'; err(/check|email/i.test(x.message) ? x.message : 'That didn\'t save. Check your internet and tap it again.'); });
  });
  addEventListener('pageshow', function (e) { if (e.persisted) { var f = $('#flood'); if (f) f.remove(); $('#go').disabled = false; $('#go').textContent = 'Put me on the waitlist'; } });
  var bar = $('#bar'), seen = {}; [card, $('#last')].forEach(function (e, i) { new IntersectionObserver(function (L) { seen[i] = L[0].isIntersecting; bar.classList.toggle('off', !!(seen[0] || seen[1])); }).observe(e); });
  $$('a[href="#join"]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var y = scrollY + card.getBoundingClientRect().top - Math.min(130, innerHeight * .15); scrollTo({top: Math.max(0, y), behavior: 'auto'}); (tidy() ? F.first_name : goal).focus({preventScroll: true}); }); });
})();
