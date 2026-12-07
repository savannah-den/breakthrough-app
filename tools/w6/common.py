"""Shared pieces for the Week 6 tools (For What Purpose?, Exit the Overthinking, The Thought Ladder,
The Reframe Generator). They're written as canvas tools (same engine and look as the What If? Workout),
then tools/import_canvas.py turns each into public/tools/<slug>.html.

Run: python3 tools/w6/make.py   (writes src/canvases/<name>.dc.html)
"""
import os, re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def base_css():
    """The What If? Workout's look, so every tool feels like one family."""
    s = open(os.path.join(ROOT, 'src/canvases/whatif.dc.html'), encoding='utf-8').read()
    i, j = s.find('<style>') + 7, s.find('</style>')
    return s[i:j]


EXTRA_CSS = r"""
.w6-fig{margin:0;display:flex;flex-direction:column;gap:10px;padding:14px 14px 16px;background:#FFFFFF;border:1.5px solid #EDE3DF;border-radius:22px}
.w6-fig figcaption{font-size:15px;line-height:1.5;color:#1F1412;text-align:center}
.w6-fn{flex:none;width:36px;height:36px;border-radius:999px;background:#4E0C08;color:#F1F9A6;display:flex;align-items:center;justify-content:center;font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:19px}
.w6-figs{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;max-width:760px}
.w6-sub{margin:0;font-size:15px;line-height:1.6;color:#6A5A57}
.w6-row{display:flex;flex-wrap:wrap;gap:8px}
.w6-k{font-family:'Patrick Hand SC',cursive;letter-spacing:.06em;font-size:16px;color:#A8231F}
.w6-ex{border-radius:20px;background:#FBE6FC;padding:4px 0}
.w6-ex summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;padding:12px 16px;font-weight:600}
.w6-ex summary::-webkit-details-marker{display:none}
.w6-ex summary::before{content:'+';flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:999px;background:#F1F9A6;border:1.5px solid #1F1412;font-weight:700}
.w6-ex[open] summary::before{content:'−'}
.w6-ex .w6-exb{display:flex;flex-direction:column;gap:8px;padding:0 18px 16px;font-size:14.5px;line-height:1.55;color:#1F1412}
.w6-ex .w6-exb b{color:#A8231F;font-family:'Patrick Hand SC',cursive;letter-spacing:.05em;font-weight:400;font-size:15px}
.eb-card{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:20px;background:#F4C2F7;border:1.5px solid #1F1412;color:#1F1412!important;text-decoration:none!important;box-shadow:0 4px 0 #1F1412}
.eb-card:hover{transform:translateY(-1px)}
.eb-t{display:flex;flex-direction:column;gap:2px}
.eb-t b{font-family:'Playfair Display',Georgia,serif;font-size:20px;line-height:1.15}
.eb-t span:last-child{font-size:13.5px;line-height:1.45;color:#463A38}
.w6-plan{display:flex;flex-direction:column;gap:12px;padding:22px 22px 24px;border-radius:24px;background:#4E0C08;color:#FFF4EE}
.w6-plan .w6-pl{font-family:'Patrick Hand SC',cursive;letter-spacing:.06em;color:#F1F9A6;font-size:17px}
.w6-plan .w6-pt{font-family:'Playfair Display',Georgia,serif;font-size:clamp(20px,3.6vw,25px);line-height:1.4}
.w6-plan .w6-pt .hl{background:rgba(241,249,166,.2);color:#F1F9A6;border-radius:6px;padding:0 4px;-webkit-box-decoration-break:clone;box-decoration-break:clone;font-style:italic}
.w6-plan .w6-auto{font-size:13px;color:#F6D6CF}
.w6-plan .w6-pt em{font-style:normal;background:rgba(241,249,166,.16);color:#F1F9A6;border-radius:8px;padding:0 6px}
.w6-fill{align-self:flex-start}
.w6-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.w6-card{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:16px;border-radius:20px;border:1.5px solid #EDE3DF;background:#FFFFFF;color:#1F1412;text-align:left;cursor:pointer;font:inherit}
.w6-card:hover{border-color:#1F1412}
.w6-card.on{background:#F1F9A6;border-color:#1F1412;box-shadow:0 0 0 3px #FFFFFF,0 0 0 5px #1F1412}
.w6-card .w6-ct{font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:19px;line-height:1.15}
.w6-card .w6-cs{font-size:13.5px;line-height:1.45;color:#6A5A57}
.w6-card .w6-ce{font-size:26px;line-height:1}
.w6-way{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:20px;border:1.5px solid #EDE3DF;background:#FFFFFF;text-align:left;font:inherit;color:#1F1412;cursor:pointer}
.w6-way img{width:100%;height:90px;object-fit:contain;border-radius:14px;background:#FAF7F5}
.w6-way b{font-size:15px;line-height:1.3}
.w6-way span{font-size:12.5px;color:#6A5A57;text-transform:capitalize}
.w6-way.on{background:#F1F9A6;border-color:#1F1412}
.w6-ways{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}
.w6-lang{display:flex;flex-direction:column;gap:8px}
.w6-lang .w6-li{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-radius:16px;background:#F8FCD6;font-size:14.5px;line-height:1.5}
.w6-lang .w6-li b{flex:none;padding:2px 10px;border-radius:999px;background:#4E0C08;color:#F1F9A6;font-size:13px;font-weight:600}
.w6-meter{display:flex;flex-wrap:wrap;gap:4px}
.w6-m{min-width:34px;min-height:34px;padding:0 6px;border-radius:999px;border:1.5px solid #EDE3DF;background:#FFFFFF;font:inherit;font-size:13px;cursor:pointer;color:#1F1412}
.w6-m.on{background:#1F1412;border-color:#1F1412;color:#FFFFFF}
.w6-links{display:flex;flex-wrap:wrap;gap:10px}
.w6-link{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:8px 16px;border-radius:999px;border:1.5px solid #1F1412;background:#FFFFFF;color:#1F1412;font-size:14px;font-weight:600;text-decoration:none}
.w6-link:hover{background:#F1F9A6;color:#1F1412}
.w6-quote{margin:0;padding:16px 18px;border-left:4px solid #D3302B;border-radius:0 18px 18px 0;background:#FFF4EE;font-family:'Playfair Display',Georgia,serif;font-style:italic;font-size:19px;line-height:1.4;color:#4E0C08}
@keyframes w6-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes w6-twinkle{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.55;transform:scale(.85)}}
.w6-bob{animation:w6-bob 3.2s ease-in-out infinite;transform-box:fill-box}
.w6-tw{animation:w6-twinkle 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@media (prefers-reduced-motion: reduce){.w6-bob,.w6-tw{animation:none}}
"""

HEAD = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,600&amp;family=Poppins:wght@400;500;600&amp;family=Patrick+Hand+SC&amp;display=swap">
<style>
{css}
</style>
</helmet>
"""

TAIL = """</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1280,"height":4200}}}}'>
{js}
</script>
</body>
</html>
"""

STAR = 'M12 1C12.7 7.3 16.7 11.3 23 12C16.7 12.7 12.7 16.7 12 23C11.3 16.7 7.3 12.7 1 12C7.3 11.3 11.3 7.3 12 1Z'


def wobble(fid, seed):
    return (f'<defs><filter id="{fid}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" '
            f'baseFrequency="0.035" numOctaves="2" seed="{seed}"></feTurbulence><feDisplacementMap in="SourceGraphic" scale="3"></feDisplacementMap></filter></defs>')


def icon(fid, inner, label):
    return (f'<svg width="56" height="56" viewBox="0 0 120 120" role="img" aria-label="{label}" style="flex: none">{wobble(fid, 41)}'
            f'<rect x="1" y="1" width="118" height="118" rx="29" fill="#FFFFFF" stroke="#4E0C08" stroke-width="2"></rect><g filter="url(#{fid})">{inner}</g>'
            f'<path transform="translate(84 76) scale(0.9)" class="w6-tw" d="{STAR}" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2" stroke-linejoin="round"></path></svg>')


def figure(n, label, svg_inner, caption, aria, fid, seed):
    return (f'<figure class="w6-fig"><div style="display: flex; align-items: center; gap: 10px"><span class="w6-fn">{n}</span>'
            f'<span class="hand" style="font-size: 18px; color: #4E0C08">{label}</span></div>'
            f'<svg viewBox="0 0 200 190" role="img" aria-label="{aria}" style="width: 100%; height: auto; display: block">{wobble(fid, seed)}'
            f'<g filter="url(#{fid})">{svg_inner}</g></svg><figcaption>{caption}</figcaption></figure>')


def header(icon_svg, title, tagline, lead, figures):
    return f"""<header style="display: flex; flex-direction: column; gap: 14px; padding-top: 16px">
<div style="display: flex; align-items: center; gap: 14px">{icon_svg}<div class="hand" style="font-size: 18px; color: #A8231F">Breakthrough Program · resource</div></div>
<h1 style="margin: 0; font-weight: 700; font-size: clamp(38px, 7vw, 64px); line-height: 1.02; text-wrap: balance">{title}</h1>
<p style="margin: 0; font-family: 'Playfair Display', Georgia, serif; font-style: italic; font-weight: 600; font-size: clamp(22px, 3.4vw, 30px); line-height: 1.2; color: #4E0C08">{tagline}</p>
<p style="margin: 0; max-width: 620px; font-size: 17px; line-height: 1.6; color: #463A38">{lead}</p>
<div class="w6-figs">{''.join(figures)}</div>
</header>"""


def intro(title, paras, when):
    lis = ''.join(f'<li><span>{w}</span></li>' for w in when)
    ps = ''.join(f'<p>{p}</p>' for p in paras)
    return f"""<section class="wi-intro" data-tour="intro">
<button class="wi-intro-h" aria-expanded="{{{{introExp}}}}" onClick="{{{{toggleIntro}}}}"><span class="wi-tg" aria-hidden="true">{{{{introSign}}}}</span><b>{title}</b></button>
<sc-if value="{{{{introOpen}}}}" hint-placeholder-val="{{{{ true }}}}"><div class="wi-intro-b">{ps}<ul class="wi-when">{lis}</ul></div></sc-if>
</section>"""


def step(key, title, inner, tour=''):
    t = f' data-tour="{tour}"' if tour else ''
    return f"""<section class="step"{t}>
<div class="stephead"><span class="{{{{done.{key}}}}}">{{{{n.{key}}}}}</span><div style="display: flex; flex-direction: column"><span class="hand" style="font-size: 16px; color: #A8231F">Step {{{{n.{key}}}}}</span><h2 style="margin: 0; font-weight: 700; font-size: 30px; line-height: 1.1">{title}</h2></div></div>
{inner}
</section>"""


def field(label, bind, placeholder, cls='field', sub=''):
    s = f'<span class="w6-sub">{sub}</span>' if sub else ''
    return (f'<label style="display: flex; flex-direction: column; gap: 8px"><span class="qtext">{label}</span>{s}'
            f'<textarea class="{cls}" value="{{{{{bind}}}}}" onChange="{{{{on.{bind}}}}}" placeholder="{placeholder}"></textarea></label>')


def chips(list_bind, count=6):
    return (f'<div class="w6-row"><sc-for list="{{{{{list_bind}}}}}" as="o" hint-placeholder-count="{count}">'
            f'<button class="{{{{o.cls}}}}" aria-pressed="{{{{o.pressed}}}}" onClick="{{{{o.pick}}}}">{{{{o.label}}}}</button></sc-for></div>')


def callout(text, kind='', bind_if=None):
    c = f'callout {kind}'.strip()
    body = (f'<div class="{c}"><svg width="22" height="22" viewBox="0 0 24 24" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.4" aria-hidden="true" '
            f'style="flex: none; margin-top: 2px"><path d="{STAR}"></path></svg><span>{text}</span></div>')
    if bind_if:
        return f'<sc-if value="{{{{{bind_if}}}}}" hint-placeholder-val="{{{{ false }}}}">{body}</sc-if>'
    return body


CELEBRATE = f"""<sc-if value="{{{{celebrating}}}}" hint-placeholder-val="{{{{ false }}}}">
<div class="confetti" aria-hidden="true"><sc-for list="{{{{confetti}}}}" as="cf" hint-placeholder-count="24"><span class="cf"></span></sc-for></div>
<div class="cel" role="status">
<span style="width: 64px; height: 64px; border-radius: 999px; background: #F1F9A6; display: flex; align-items: center; justify-content: center"><svg width="34" height="34" viewBox="0 0 24 24" fill="#E890EC" stroke="#4E0C08" stroke-width="1.2" aria-hidden="true"><path d="{STAR}"></path></svg></span>
<span style="font-family: 'Playfair Display', Georgia, serif; font-weight: 700; font-size: 28px; line-height: 1.1">{{{{celTitle}}}}</span>
<span style="font-size: 15px; line-height: 1.55; color: #463A38">{{{{celSub}}}}</span>
<button class="ghost" onClick="{{{{closeCelebrate}}}}">Keep going</button>
</div>
</sc-if>"""


def save_section(slug, kicker, title, keep, card_kicker, card_title, fresh_label):
    return f"""<section data-tour="save" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; align-items: start">
<div style="display: flex; flex-direction: column; gap: 14px">
<div class="hand" style="font-size: 17px; color: #A8231F">{kicker}</div>
<h2 style="margin: 0; font-weight: 700; font-size: 32px; line-height: 1.1">{title}</h2>
<div class="wi-keep">{keep}</div>
<p style="margin: 0; font-size: 15px; line-height: 1.6; color: #6A5A57">Save it to your Becoming Book with today’s date, so next time this comes up you can look back and see what you worked out.</p>
<div style="display: flex; flex-wrap: wrap; gap: 10px">
<a class="wi-bookbtn" href="#bt-book-save" data-tool="{slug}">♥ Save to my Becoming Book</a>
<button class="ghost" onClick="{{{{copy}}}}">{{{{copyLabel}}}}</button>
</div>
<button class="{{{{clearCls}}}}" style="align-self: flex-start" onClick="{{{{clearAll}}}}">{{{{clearLabel}}}}</button>
</div>
<div style="width: 100%; max-width: 420px; justify-self: center; background: #FFFFFF; border-radius: 28px; overflow: hidden; border: 1.5px solid #EDE3DF; box-shadow: 0 16px 40px rgba(78,12,8,.10)">
<div style="background: #4E0C08; color: #FFF4EE; padding: 24px 24px 20px; display: flex; flex-direction: column; gap: 4px">
<span class="hand" style="font-size: 14px; color: #F1F9A6">{card_kicker}</span>
<span style="font-family: 'Playfair Display', Georgia, serif; font-weight: 700; font-size: 26px; line-height: 1.1">{card_title}</span>
<span style="font-size: 13px; color: #F6D6CF">{{{{today}}}}</span>
</div>
<div style="padding: 8px 24px 20px; display: flex; flex-direction: column">
<sc-for list="{{{{summary}}}}" as="r" hint-placeholder-count="5">
<div class="sum-row"><span class="hand" style="font-size: 14px; color: #A8231F">{{{{r.label}}}}</span><span style="font-size: 15px; line-height: 1.5; white-space: pre-line">{{{{r.text}}}}</span></div>
</sc-for>
<sc-if value="{{{{noSummary}}}}" hint-placeholder-val="{{{{ false }}}}"><span style="padding: 16px 0; font-size: 14px; color: #6A5A57">Your answers will show up here as you go.</span></sc-if>
</div>
</div>
</section>"""


# shared logic: saving, chips, celebrate, copy, clear. Each tool's Component calls these.
JS_COMMON = r"""
function w6t(v) { return String(v || '').trim(); }
function w6date() { return new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
function w6pick(self, field, opts) {
  var s = self.state;
  return opts.map(function (o) { var on = s[field] === o[0]; return { label: o[1], cls: on ? 'pick on' : 'pick', pressed: on ? 'true' : 'false', pick: function () { var p = {}; p[field] = on ? null : o[0]; self.setState(p); } }; });
}
function w6multi(self, field, opts) {
  var m = self.state[field] || {};
  return opts.map(function (o) { var k = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o, on = !!m[k]; return { label: l, cls: on ? 'chip on' : 'chip', pressed: on ? 'true' : 'false', pick: function () { var n = Object.assign({}, self.state[field] || {}); if (n[k]) delete n[k]; else n[k] = true; var p = {}; p[field] = n; self.setState(p); } }; });
}
function w6on(self, fields) { var o = {}; fields.forEach(function (f) { o[f] = function (e) { var p = {}; p[f] = e.target.value; self.setState(p); }; }); return o; }
function w6vals(self, fields) { var o = {}; fields.forEach(function (f) { o[f] = self.state[f] || ''; }); return o; }
function w6load(self, key) { try { var raw = window.localStorage.getItem(key); if (raw) { var s = JSON.parse(raw); if (s && s.savedAt) { window.localStorage.removeItem(key); return; } if (s && typeof s === 'object') self.setState(s); } } catch (e) {} }  // once it's in the Becoming Book, next visit starts fresh
function w6store(self, key, fields) { var s = self.state, out = {}; fields.forEach(function (k) { out[k] = s[k]; }); try { var str = JSON.stringify(out); if (str !== self._last) { self._last = str; window.localStorage.setItem(key, str); } } catch (e) {} }
function w6intro(self, key) { try { if (window.localStorage.getItem(key)) return false; window.localStorage.setItem(key, String(Date.now())); } catch (e) {} return true; }
function w6numbers(order, filled) {
  var n = {}, done = {}; order.forEach(function (k, i) { n[k] = i + 1; done[k] = filled[k] ? 'stepnum done' : 'stepnum'; }); return { n: n, done: done };
}
function w6common(self, o) {
  var s = self.state;
  var celebrate = function (t, sub) { self.setState({ celebrate: { title: t, sub: sub } }); setTimeout(function () { if (self.state.celebrate && self.state.celebrate.title === t) self.setState({ celebrate: null }); }, 4200); };
  var text = function () { return o.title + ' · ' + w6date() + '\n\n' + o.summary.map(function (r) { return r.label + '\n' + r.text; }).join('\n\n'); };
  return {
    celebrateFn: celebrate,
    celebrating: !!s.celebrate, celTitle: (s.celebrate && s.celebrate.title) || '', celSub: (s.celebrate && s.celebrate.sub) || '',
    closeCelebrate: function () { self.setState({ celebrate: null }); },
    confetti: [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23].map(function (i) { return { i: i }; }),
    today: w6date(), summary: o.summary, noSummary: !o.summary.length,
    introOpen: !!s.introOpen, introExp: s.introOpen ? 'true' : 'false', introSign: s.introOpen ? '−' : '+',
    toggleIntro: function () { self.setState({ introOpen: !self.state.introOpen }); },
    copy: function () {
      var t = text(), done = function (ok) { self.setState({ copied: ok ? 'ok' : 'fail' }); setTimeout(function () { self.setState({ copied: '' }); }, 2500); };
      try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); }); return; } } catch (e) {}
      done(false);
    },
    copyLabel: s.copied === 'ok' ? 'Copied!' : (s.copied === 'fail' ? 'Couldn’t copy, try a screenshot' : 'Copy to my notes'),
    clearCls: s.confirmClear ? 'ghost warn' : 'ghost',
    clearLabel: s.confirmClear ? 'Tap again to clear everything' : o.freshLabel,
    clearAll: function () {
      if (!self.state.confirmClear) { self.setState({ confirmClear: true }); setTimeout(function () { self.setState({ confirmClear: false }); }, 4000); return; }
      try { if (o.slug && self.state.run && window.BT_SAVES && window.BT_SAVES.voidRun) window.BT_SAVES.voidRun(o.slug, self.state.run); } catch (e) {}
      var blank = JSON.parse(JSON.stringify(o.blank)); blank.confirmClear = false; self.setState(blank);
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
    }
  };
}
// grammar helpers: turn their words around to "you", and verbs into -ing ("make heaps of money" -> "making heaps of money")
function w6you(t) {
  return String(t || '').replace(/\bI am\b/gi, 'you are').replace(/\bI(?:'|’)m\b/gi, 'you’re').replace(/\bI(?:'|’)ve\b/gi, 'you’ve').replace(/\bI(?:'|’)ll\b/gi, 'you’ll').replace(/\bI(?:'|’)d\b/gi, 'you’d')
    .replace(/\bI was\b/gi, 'you were').replace(/\bI\b/g, 'you').replace(/\bmyself\b/gi, 'yourself').replace(/\bmine\b/gi, 'yours').replace(/\bmy\b/gi, 'your').replace(/\bme\b/gi, 'you')
    .replace(/\bwe(?:'|’)re\b/gi, 'you’re').replace(/\bour\b/gi, 'your');
}
var W6_IRREG = { be: 'being', see: 'seeing', flee: 'fleeing', lie: 'lying', die: 'dying', tie: 'tying', get: 'getting', put: 'putting', run: 'running', sit: 'sitting', stop: 'stopping', shop: 'shopping', plan: 'planning', swim: 'swimming', begin: 'beginning', set: 'setting', cut: 'cutting', let: 'letting', win: 'winning', chat: 'chatting', drop: 'dropping', skip: 'skipping', hit: 'hitting', jog: 'jogging', travel: 'travelling', dig: 'digging', grab: 'grabbing', nap: 'napping', rot: 'rotting', spin: 'spinning', step: 'stepping' };
function w6ing(phrase) {
  var t = String(phrase || '').trim(), m = t.match(/^(\S+)(.*)$/); if (!m) return t;
  var w = m[1], lw = w.toLowerCase(), rest = m[2];
  if (/ing$/.test(lw) && lw.length > 4) return t;
  var g = W6_IRREG[lw] || (/[^aeiouy]e$/.test(lw) && lw !== 'be' ? lw.slice(0, -1) + 'ing' : (/ie$/.test(lw) ? lw.slice(0, -2) + 'ying' : lw + 'ing'));
  return g + rest;
}
// the plan line: their own words are wrapped in \u0001…\u0002 so they can be highlighted
function w6m(x) { x = String(x || ''); return x ? '\u0001' + x + '\u0002' : ''; }
function w6plain(x) { return String(x || '').replace(/[\u0001\u0002]/g, ''); }
function w6segs(x) {
  var out = [], re = /\u0001([^\u0002]*)\u0002/g, last = 0, m; x = String(x || '');
  while ((m = re.exec(x))) { if (m.index > last) out.push({ t: x.slice(last, m.index), cls: '' }); out.push({ t: m[1], cls: 'hl' }); last = re.lastIndex; }
  if (last < x.length) out.push({ t: x.slice(last), cls: '' });
  return out;
}
// once they've committed to their plan, it saves itself into their Becoming Book (and keeps updating that one entry)
function w6autosave(self, slug, title, plan, done, full) {
  try {
    if (!window.BT_SAVES || !window.BT_SAVES.autoSave) return;
    var run = self.state.run; if (!run) { run = Date.now().toString(36); self.setState({ run: run }); }
    clearTimeout(self._asT);
    self._asT = setTimeout(function () {
      window.BT_SAVES.autoSave(slug, { run: run, title: title, plan: plan, done: !!done, full: full || [] });
      if (done && !self.state.savedAt) self.setState({ autoSaved: true, savedAt: Date.now() });
    }, 700);
  } catch (e) {}
}
// called from componentDidUpdate: saves (quietly) whenever what's stored changes and there's something in it
function w6autotick(self, slug, has, done) {
  if (!has || !self._last || self._last === self._lastAuto) return;
  self._lastAuto = self._last; w6autosave(self, slug, self._title, self._plan, done, self._full);
}
function w6cap(t) { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }
// little language check: the words Sav teaches you to notice (Week 6 · Language)
var W6_LANG = [
  [/\bcan(?:'|’)?t\b|\bcannot\b/i, 'can’t', 'Swap “I can’t” for “How can I?” It turns a wall into a puzzle.'],
  [/\btry(?:ing)?\b/i, 'try', '“Try” leaves a back door open. What would it look like if you just committed?'],
  [/\bshould(?:n(?:'|’)?t)?\b/i, 'should', 'Says who? Whose rule is that, and does it actually serve you?'],
  [/\b(always|never|everyone|everybody|no ?one|nobody|every time|nothing)\b/i, 'always / never', 'Always? Really? Find one time it wasn’t true. One counter-example cracks it open.'],
  [/\bdon(?:'|’)?t want\b/i, 'don’t want', 'That’s what you don’t want. Your brain can’t look for a “don’t”. What do you want instead?'],
  [/\bwon(?:'|’)?t\b|\bnot able\b|\bunable\b/i, 'won’t', 'How do you know? Are you putting an obstacle in your path before you’ve even started?']
];
function w6lang(text) { var t = String(text || ''); return W6_LANG.filter(function (x) { return x[0].test(t); }).map(function (x) { return { word: x[1], tip: x[2] }; }); }
"""


def eb_card(slug, lead='Process it in your Emotional Blueprint'):
    return (f'<a class="eb-card" href="emotional-blueprint.html?tab=process&amp;from={slug}">'
            '<svg viewBox="0 0 120 70" width="92" height="54" aria-hidden="true" style="flex: none"><rect x="1" y="1" width="118" height="68" rx="16" fill="#FFFFFF" stroke="#4E0C08" stroke-width="2"></rect>'
            '<path d="M10 52 C 30 52, 38 14, 60 14 S 90 52, 110 52" fill="none" stroke="#D3302B" stroke-width="3.2" stroke-linecap="round"></path>'
            '<circle cx="60" cy="14" r="4.5" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.6"></circle></svg>'
            f'<span class="eb-t"><span class="hand" style="font-size: 15px; color: #A8231F">{lead}</span><b>Emotional Blueprint →</b>'
            '<span>Let the feeling rise, peak and pass, step by step. There’s a back button at the top to bring you straight back here.</span></span></a>')


def page(title, body, css_extra, js):
    css = base_css() + EXTRA_CSS + css_extra
    return HEAD.format(title=title, css=css) + body + TAIL.format(js=JS_COMMON + js)
