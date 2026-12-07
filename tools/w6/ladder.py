"""The Thought Ladder: from a limiting thought to one you can believe, one rung at a time.
From Week 6 Lesson 5 (Thought Ladder) + Lesson 6 (Language). Don't leap the canyon, climb."""
from common import *

SLUG, KEY = 'thought-ladder', 'thought-ladder-v1'

ICON = icon('tl0', '<path d="M38 100 L50 18 M74 100 L86 18" stroke="#4E0C08" stroke-width="3" stroke-linecap="round"></path>'
                   '<path d="M41 82 h36 M44 62 h36 M47 42 h36 M49 26 h34" stroke="#D3302B" stroke-width="3" stroke-linecap="round"></path>', 'Thought Ladder icon')

FIGS = [
    figure(1, 'The thought', '<path d="M20 150 h60 v30 h-60z" fill="#EDE3DF" stroke="#4E0C08" stroke-width="2"></path>'
           '<circle cx="50" cy="104" r="11" fill="#FFFFFF" stroke="#4E0C08" stroke-width="2"></circle><path d="M50 115 L50 138 M50 138 L42 150 M50 138 L58 150 M50 122 L40 132 M50 122 L60 132" fill="none" stroke="#4E0C08" stroke-width="2.6" stroke-linecap="round"></path>'
           '<rect x="70" y="40" width="112" height="40" rx="18" fill="#FBE6FC" stroke="#4E0C08" stroke-width="2"></rect><text x="126" y="65" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="16" fill="#4E0C08">I can’t do this</text>',
           'Start with the thought that’s keeping you stuck,', 'A stick person on one side of a canyon with a stuck thought', 'tl1', 11),
    figure(2, 'The canyon', '<path d="M10 120 h60 l10 60 M190 70 h-60 l-8 110" fill="none" stroke="#4E0C08" stroke-width="2.6"></path>'
           '<path class="w6-tw" d="M160 40 l4 9 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.8"></path>'
           '<text x="100" y="40" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="15" fill="#A8231F">too far to leap</text>'
           '<path d="M60 108 q40 -60 80 -50" fill="none" stroke="#B9ADAA" stroke-width="2.4" stroke-dasharray="4 6"></path>',
           'see the gap to who you’re becoming,', 'A canyon too wide to jump', 'tl2', 23),
    figure(3, 'Climb', '<path d="M70 180 L92 20 M118 180 L140 20" stroke="#4E0C08" stroke-width="3" stroke-linecap="round"></path>'
           '<path d="M74 150 h44 M78 120 h44 M82 90 h44 M86 60 h44 M90 32 h44" stroke="#D3302B" stroke-width="3" stroke-linecap="round"></path>'
           '<circle class="w6-bob" cx="104" cy="98" r="9" fill="#FFFFFF" stroke="#4E0C08" stroke-width="2"></circle>',
           'build it one believable rung at a time,', 'A ladder with rungs', 'tl3', 37),
    figure(4, 'Act as if', '<path d="M10 150 h70 M120 150 h70" stroke="#4E0C08" stroke-width="2.6"></path>'
           '<circle cx="160" cy="110" r="11" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2"></circle><path d="M160 121 L160 140 M160 140 L152 150 M160 140 L168 150 M160 126 L146 114 M160 126 L174 114" fill="none" stroke="#4E0C08" stroke-width="2.6" stroke-linecap="round"></path>'
           '<path class="w6-tw" d="M150 70 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1z M176 82 l2 5 5 1 -4 3 1 5 -4 -3 -4 3 1 -5 -4 -3 5 -1z" fill="#F4C2F7" stroke="#4E0C08" stroke-width="1.4"></path>',
           'and give your brain proof it’s true.', 'A stick person celebrating on the other side', 'tl4', 51),
]

CSS = r"""
.tl-wrap{display:grid;grid-template-columns:minmax(0,1fr);gap:18px}
@media (min-width:720px){.tl-wrap{grid-template-columns:minmax(0,1fr) 230px}}
.tl-lad{position:relative;align-self:start;display:flex;flex-direction:column-reverse;gap:10px;padding:18px 26px;border-radius:24px;background:#FFF4EE;border:1.5px solid #EDE3DF}
.tl-lad::before,.tl-lad::after{content:'';position:absolute;top:10px;bottom:10px;width:4px;border-radius:4px;background:#4E0C08}
.tl-lad::before{left:14px}.tl-lad::after{right:14px}
.tl-r{position:relative;z-index:1;display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:14px;background:#FFFFFF;border:2px solid #D3302B;font-size:13.5px;line-height:1.35}
.tl-r .tl-rk{font-family:'Patrick Hand SC',cursive;letter-spacing:.05em;font-size:13px;color:#A8231F}
.tl-r.base{border-color:#8C7C79;background:#F6EFEC}
.tl-r.top{border-color:#1F1412;background:#F1F9A6}
.tl-r.empty{border-style:dashed;border-color:#E6C3E8;color:#8C7C79}
.tl-r.climbed{background:#F8FCD6}
.tl-rung{display:flex;flex-direction:column;gap:10px;padding:16px 18px;border-radius:20px;background:#FAF7F5;border:1.5px solid #EDE3DF}
.tl-rung.climbed{background:#F8FCD6;border-color:#B8C95A}
.tl-rh{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
"""

BODY = f"""<div class="wf-root">
<div class="orb" aria-hidden="true"></div>
{CELEBRATE}
<div style="position: relative; max-width: 900px; margin: 0 auto; padding: 24px 16px 80px; box-sizing: border-box; display: flex; flex-direction: column; gap: 32px">
{header(ICON, 'The Thought Ladder', 'Don’t leap the canyon. Climb.', 'Turn a limiting thought into one you can actually believe, one rung at a time, until one day you look around and realise you’re on the other side.', FIGS)}
{intro('When to use this', [
    'When you catch a limiting thought, your first instinct might be to jump straight to “I’m amazing, I love supermarkets!” Your brain goes: absolute b******t. The gap between what you believe now and what you want to believe is too big, and your unconscious mind likes things that feel true.',
    'So instead of leaping, we build a ladder. Each rung is a thought that’s just a little more expansive than the last, and still believable. Then you act as if it’s true, give your brain proof, and climb the next one. Not delulu. Not toxic positivity. Progress.'
], ['<b>You catch an “I can’t”, “I always” or “I’m not”</b> thought.',
    '<b>A positive affirmation feels like a lie</b> and your brain rejects it.',
    '<b>You want to rewire a belief</b> about yourself, slowly and for real.'])}

{step('thought', 'The bottom rung: the thought', '''<p class="w6-sub">What’s the thought that’s keeping you on this side of the canyon?</p>
<label class="whatwrap"><span class="whatlead">Right now the story I’m telling myself is…</span><textarea class="whatif" value="{{thought}}" onChange="{{on.thought}}" placeholder="…I can’t do supermarkets, I get overwhelmed."></textarea></label>
<sc-if value="{{hasLang}}" hint-placeholder-val="{{ false }}"><div class="w6-lang"><span class="hand" style="font-size: 16px; color: #A8231F">Notice your language</span><sc-for list="{{lang}}" as="l" hint-placeholder-count="2"><div class="w6-li"><b>{{l.word}}</b><span>{{l.tip}}</span></div></sc-for></div></sc-if>
<div class="q"><span class="qtext">Is this thought toward or away from the person you want to become? The thing you want to have? The thing you want to do?</span>''' + chips('dirChips', 2) + '''</div>
''' + callout('Then keep it! No ladder needed. Give your brain proof of it today.', 'lime', 'isToward'), tour='step1')}

{step('top', 'The top: the other side of the canyon', field('What would the person you want to become believe?', 'top', 'e.g. I’m a confident person who actually enjoys the supermarket.', cls='line', sub='The person on the other side of the canyon, who already has what you want. It might feel miles away right now. That’s okay. It’s where the ladder goes, not where you have to start.') + '''
<span class="qtext" style="font-size: 14px">How believable does this feel right now?</span>
<div class="w6-meter" role="group" aria-label="Believability out of 10"><sc-for list="{{topMeter}}" as="m" hint-placeholder-count="10"><button class="{{m.cls}}" aria-pressed="{{m.pressed}}" aria-label="{{m.aria}}" onClick="{{m.pick}}">{{m.n}}</button></sc-for></div>
<sc-if value="{{topNote}}" hint-placeholder-val="{{ false }}"><span class="w6-sub" style="color: #4E0C08">{{topNote}}</span></sc-if>''')}

{step('rungs', 'Build your rungs', '''<p class="w6-sub">Two steps across the canyon. Your first step is a thought that feels <i>slightly</i> more expansive than where you are now. Your second step gets you most of the way there. Tap a starter, then finish it in your own words.</p>
''' + chips('starters', 8) + '''
<div class="tl-wrap">
<div style="display: flex; flex-direction: column; gap: 12px">
<sc-for list="{{rungs}}" as="r" hint-placeholder-count="3">
<div class="{{r.cls}}">
<div class="tl-rh"><span class="hand" style="font-size: 16px; color: #A8231F">{{r.name}}</span><sc-if value="{{r.canRemove}}" hint-placeholder-val="{{ false }}"><button class="ghost" style="min-height: 34px; padding: 4px 12px; font-size: 13px" onClick="{{r.remove}}">Remove</button></sc-if></div>
<textarea class="line" style="min-height: 70px" value="{{r.text}}" onChange="{{r.onText}}" onClick="{{r.focus}}" placeholder="{{r.ph}}"></textarea>
<span class="qtext" style="font-size: 14px">How believable does this feel right now?</span>
<div class="w6-meter" role="group" aria-label="Believability out of 10"><sc-for list="{{r.meter}}" as="m" hint-placeholder-count="10"><button class="{{m.cls}}" aria-pressed="{{m.pressed}}" aria-label="{{m.aria}}" onClick="{{m.pick}}">{{m.n}}</button></sc-for></div>
<sc-if value="{{r.note}}" hint-placeholder-val="{{ false }}"><span class="w6-sub" style="color: #4E0C08">{{r.note}}</span></sc-if>
<sc-if value="{{r.good}}" hint-placeholder-val="{{ false }}"><button class="{{r.climbCls}}" style="align-self: flex-start" onClick="{{r.climb}}">{{r.climbLabel}}</button></sc-if>
</div>
</sc-for>
<sc-if value="{{canAdd}}" hint-placeholder-val="{{ true }}"><button class="ghost" style="align-self: flex-start" onClick="{{addRung}}">+ Add your second step</button></sc-if>
</div>
<div class="tl-lad" aria-label="Your ladder">
<div class="tl-r base"><span class="tl-rk">Where I am</span><span>{{ladBase}}</span></div>
<sc-for list="{{ladRungs}}" as="x" hint-placeholder-count="3"><div class="{{x.cls}}"><span class="tl-rk">{{x.k}}</span><span>{{x.t}}</span></div></sc-for>
<div class="tl-r top"><span class="tl-rk">Who I’m becoming</span><span>{{ladTop}}</span></div>
</div>
</div>''')}

{step('act', 'Act as if', '''<p class="w6-sub">Just thinking it isn’t enough. You have to act like it too. Every action is proof, and proof is what makes the next rung believable.</p>
''' + field('What will I do today as if my next rung were true?', 'action', 'e.g. Go to the supermarket at night with my headphones and a list.', cls='line') + '''
<div class="w6-links"><button class="primary" onClick="{{didIt}}">I did it!</button><a class="w6-link" href="/#Proof">Add it to my proof portfolio →</a></div>
<p class="w6-quote">You don’t leap, you climb. One thought, one action, one repetition at a time. That’s neuroplasticity.</p>''')}

{save_section(SLUG, 'Keep it', 'Save your ladder', 'Come back to it every time you climb a rung, and add the next one.', 'The Thought Ladder', 'My ladder', 'Start a new ladder')}
</div>
</div>
"""

JS = r"""
var TL_KEY = 'thought-ladder-v1';
var TL_TEXT = ['thought', 'top', 'action'];
var TL_SAVED = TL_TEXT.concat(['dir', 'rungs', 'focus', 'did', 'topB']);
var TL_STARTERS = ['I’m learning how to…', 'It’s possible that…', 'I’m open to the idea that…', 'Some days I…', 'I’ve done hard things before, like…', 'I’m allowed to…', 'I’m becoming someone who…', 'I can find a way to…'];
var TL_BLANK = { topB: 0, thought: '', top: '', action: '', dir: null, rungs: [{ t: '', b: 0, c: false }], focus: 0, did: false };

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = Object.assign({}, JSON.parse(JSON.stringify(TL_BLANK)), { introOpen: w6intro(this, 'bt-intro-ladder'), celebrate: null, copied: '', confirmClear: false });
  }
  componentDidMount() { w6load(this, TL_KEY); }
  componentDidUpdate() { w6store(this, TL_KEY, TL_SAVED); }
  setRung(i, patch) { var r = (this.state.rungs || []).map(function (x) { return Object.assign({}, x); }); r[i] = Object.assign({}, r[i] || { t: '', b: 0 }, patch); this.setState({ rungs: r }); }
  renderVals() {
    var self = this, s = this.state, t = w6t;
    var rungs = (s.rungs && s.rungs.length) ? s.rungs : [{ t: '', b: 0 }];
    var lang = w6lang(s.thought);
    var filledR = rungs.filter(function (r) { return t(r.t); });
    var nums = w6numbers(['thought', 'top', 'rungs', 'act'], { thought: !!t(s.thought), top: !!t(s.top), rungs: filledR.length > 0, act: !!t(s.action) });
    var common;
    var view = rungs.map(function (r, i) {
      var good = t(r.t) && r.b > 0;
      return {
        num: i + 1, name: i === 0 ? 'Your first step' : 'Your second step', text: r.t || '', cls: r.c ? 'tl-rung climbed' : 'tl-rung',
        ph: i === 0 ? 'e.g. I’m learning how to do supermarkets in a way that works for me.' : 'One rung higher…',
        onText: function (e) { self.setRung(i, { t: e.target.value }); }, focus: function () { if (self.state.focus !== i) self.setState({ focus: i }); },
        canRemove: rungs.length > 1, remove: function () { var a = rungs.slice(); a.splice(i, 1); self.setState({ rungs: a, focus: 0 }); },
        meter: [1,2,3,4,5,6,7,8,9,10].map(function (n) { var on = r.b === n; return { n: n, aria: n + ' out of 10', cls: on ? 'w6-m on' : 'w6-m', pressed: on ? 'true' : 'false', pick: function () { self.setRung(i, { b: on ? 0 : n }); } }; }),
        note: !t(r.t) || !r.b ? '' : r.b < 5 ? 'That’s a great first step. Keep acting as if, and it’ll feel more believable every time.' : 'That’s a great second step. You’re nearly on the other side.', good: !!good,
        climbCls: r.c ? 'ghost' : 'primary lime edge', climbLabel: r.c ? '✓ Climbed (tap to undo)' : 'I’ve climbed this rung',
        climb: function () { self.setRung(i, { c: !r.c }); if (!r.c) common.celebrateFn('Rung climbed!', 'Your brain believes it now. Add the next rung, a little higher.'); }
      };
    });
    var summary = [], add = function (l, v) { if (t(v)) summary.push({ label: l, text: t(v) }); };
    add('Where I started', s.thought);
    filledR.forEach(function (r, i) { summary.push({ label: (i === 0 ? 'First step' : 'Second step') + (r.b ? ' · ' + r.b + '/10 believable' : '') + (r.c ? ' · climbed ✓' : ''), text: t(r.t) }); });
    add('Who I’m becoming', s.top); add('Acting as if', s.action);
    common = w6common(self, { title: 'The Thought Ladder', summary: summary, blank: TL_BLANK, freshLabel: 'Start a new ladder' });
    return Object.assign(w6vals(self, TL_TEXT), common, {
      on: w6on(self, TL_TEXT), n: nums.n, done: nums.done,
      lang: lang, hasLang: lang.length > 0,
      dirChips: w6pick(self, 'dir', [['toward', 'Toward'], ['away', 'Away']]), isToward: s.dir === 'toward',
      starters: TL_STARTERS.map(function (st) { return { label: st, cls: 'chip', pressed: 'false', pick: function () {
        var a = rungs.map(function (x) { return Object.assign({}, x); }), f = Math.min(self.state.focus || 0, a.length - 1);
        if (t(a[f].t)) { var e = a.findIndex(function (x) { return !t(x.t); }); if (e < 0 && a.length < 2) { a.push({ t: '', b: 0 }); e = a.length - 1; } if (e >= 0) f = e; }
        a[f].t = st.replace('…', ' '); self.setState({ rungs: a, focus: f });
      } }; }),
      rungs: view, canAdd: rungs.length < 2,
      topMeter: [1,2,3,4,5,6,7,8,9,10].map(function (n) { var on = s.topB === n; return { n: n, aria: n + ' out of 10', cls: on ? 'w6-m on' : 'w6-m', pressed: on ? 'true' : 'false', pick: function () { self.setState({ topB: on ? 0 : n }); } }; }),
      topNote: !s.topB ? '' : s.topB >= 5 ? 'You’re closer than you think. One step will get you there.' : 'That’s okay, it’s a long way from here right now. Two steps will get you across.', addRung: function () { var a = rungs.slice(); a.push({ t: '', b: 0 }); self.setState({ rungs: a, focus: a.length - 1 }); },
      ladBase: t(s.thought) || 'The thought', ladTop: t(s.top) || 'The other side',
      ladRungs: rungs.map(function (r, i) { return { k: (i === 0 ? 'First step' : 'Second step') + (r.c ? ' ✓' : ''), t: t(r.t) || '…', cls: !t(r.t) ? 'tl-r empty' : (r.c ? 'tl-r climbed' : 'tl-r') }; }),
      didIt: function () { self.setState({ did: true }); common.celebrateFn('That’s proof!', 'Every action makes the new thought a little more true. Pop it in your proof portfolio.'); }
    });
  }
}
"""

def build():
    return page('The Thought Ladder', BODY, CSS, JS)
