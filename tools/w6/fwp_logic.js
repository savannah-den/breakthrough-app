
var FW_KEY = 'for-what-purpose-v1';
var FW_TEXT = ['what', 'w1', 'w2', 'w3', 'w4', 'w5', 'c1', 'c2', 'c3', 'c4', 'feel', 'pain', 'l1', 'l2', 'l3', 'instead', 'gives', 'notyet', 'problem', 'strategy', 'ask', 'reframe'];
var FW_SAVED = FW_TEXT.concat(['stepDone', 'charge', 'savedAt', 'drafts', 'kind', 'change', 'anchor', 'goal', 'planText', 'choice', 'committed', 'gains', 'run']);
var FW_KINDS = [
  ['doing', '🍫', 'Something I keep doing', 'Scrolling, people pleasing, the chocolate in the fridge…', 'I keep…', 'scrolling on my phone', ['scrolling on my phone', 'saying yes when I mean no', 'eating when I’m not hungry', 'picking fights', 'staying up too late', 'overworking']],
  ['avoiding', '🙈', 'Something I keep avoiding', 'My finances, the gym, that message, cooking…', 'I keep avoiding…', 'exercising', ['exercising', 'doing my finances', 'replying to messages', 'cooking', 'hard conversations', 'starting the project']],
  ['feeling', '🌧', 'Something I keep feeling', 'Anxious, overwhelmed, guilty, stuck…', 'I keep feeling…', 'guilty', ['guilty', 'anxious', 'overwhelmed', 'not good enough', 'exhausted', 'on edge']]
];
// Sav's worked examples, one per path, shown beside every question
var FW_EX = {
  doing: { x: 'scrolling on my phone',
    why: ['A break from my chores, a hit of dopamine, not having to feel overwhelmed.', 'It’s too much, I’ll just have five minutes.'],
    flip: ['The chores would get done.', 'I wouldn’t dissociate and waste my time.', 'I’d keep dissociating.', 'My chores wouldn’t get done.'],
    pain: 'Like s**t. Stuck, behind, and annoyed at myself.', feel: 'Accomplished and satisfied.',
    instead: 'Put my phone on the charger and sit outside with a cuppa for ten minutes. Still a break, no scroll hole.',
    road: 'My to-do list feels so big I don’t know where to start, so I grab my phone.', step: 'Put my phone on the charger in the kitchen and unload the dishwasher.' },
  avoiding: { x: 'exercising',
    why: ['I scroll on my phone.', 'It’s too cold, I’m too tired after work, I’ll start Monday.', 'Like I’m not good enough to be in the gym.'],
    flip: ['I’d start feeling good, and proud of myself.', 'I’d stop feeling stuck and sluggish.', 'I’d keep feeling stuck and down on myself.', 'I wouldn’t get fit.'],
    pain: 'Stuck, sluggish and down on myself.', feel: 'Excited, strong and confident.',
    instead: 'A 20-minute walk with a podcast straight after work, before I sit down.',
    road: 'I’m exhausted after work and getting changed feels like a whole thing.', step: 'Put my walking shoes by the front door right now.' },
  feeling: { x: 'guilty',
    why: ['Not calling my mum enough, not doing what I say I will, putting too much pressure on my husband.', 'It feels like it proves I care. It keeps me in line.'],
    flip: ['I could feel happy.', 'The spirals with my husband, the inner pain, the tiredness it causes me.', 'I’d keep feeling like s**t.', 'I wouldn’t ever feel happy.'], feel: 'Lighter, and happy.',
    ask: 'Call Mum on Sunday, and only say yes to what I can actually do.' }
};
// the questions for each path. {X} is their own words: "scrolling on my phone", "exercising", "guilty"
var FW_WHY = {
  doing: [['What does {X} give you, or help you avoid feeling?', 'A break, a hit of dopamine, not having to face the to-do list… This is the payoff.', 'It gives me… / I don’t have to feel…'], ['What do you tell yourself right before you start {X}?', 'The excuse. This is the thought that starts the loop.', 'I tell myself…']],
  avoiding: [['How do you usually avoid it? What do you do instead?', '', 'Instead I…'], ['What do you tell yourself right before you avoid it?', 'The excuse. This is the thought that starts the loop.', 'I tell myself…'], ['What do you get to avoid feeling by not {X}?', 'Fear, shame, failure, being judged… This is the payoff.', 'If I did it, I’d have to feel…']],
  feeling: [['What specifically do you feel {X} about?', '', 'I feel {X} about…'], ['What do you gain by holding onto it?', 'The hardest one. It’s okay if you don’t know: tap any that feel true below.', 'Holding onto it…']]
};
var FW_GAINS = ['It feels like it proves I care', 'It keeps me in line', 'It stops me making the same mistake', 'It gets me out of things', 'It means I don’t have to change', 'It feels familiar and safe'];
var FW_QUAD = { // the four Cartesian questions, in order
  doing: ['What would happen if you stopped {X}?', 'What wouldn’t happen if you stopped {X}?', 'What would happen if you kept {X}?', 'What wouldn’t happen if you kept {X}?'],
  avoiding: ['What would happen if you started {X}?', 'What wouldn’t happen if you started {X}?', 'What would happen if you didn’t start {X}?', 'What wouldn’t happen if you didn’t start {X}?'],
  feeling: ['What would happen if you let go of feeling {X}?', 'What wouldn’t happen if you let go of feeling {X}?', 'What would happen if you kept feeling {X}?', 'What wouldn’t happen if you kept feeling {X}?']
};
var FW_QLOOK = [['Theorem', 'if you did → would', '#FFE2CC', '#F7B58A'], ['Converse', 'if you did → wouldn’t', '#E6E0FB', '#BFB2F2'], ['Inverse', 'if you didn’t → would', '#FBF7CF', '#EDE57C'], ['Non-mirror reverse', 'if you didn’t → wouldn’t', '#FBDDF9', '#EFA8EC']];
var FW_PAINQ = { doing: 'How would it make you feel if you didn’t stop {X}?', avoiding: 'How would it make you feel if you never started {X}?' };
var FW_FEELQ = { doing: 'How would it make you feel if you did stop {X}?', avoiding: 'How would it make you feel once you’d started {X}, and kept it up?', feeling: 'And how would you feel once you’d let it go?' };
var FW_BLANK = { charge: null, savedAt: null, autoSaved: false, drafts: {}, kind: 'doing', what: '', w1: '', w2: '', w3: '', w4: '', w5: '', c1: '', c2: '', c3: '', c4: '', feel: '', pain: '', stepDone: false, l1: '', l2: '', l3: '', change: '', instead: '', gives: '', notyet: '', run: null, problem: '', strategy: '', ask: '', anchor: '', goal: '', reframe: '', planText: '', choice: '', committed: false, gains: {}, rfList: [], stList: [], rfShown: false, stShown: false };
var FW_OWN = Object.keys(FW_BLANK).filter(function (f) { return ['kind', 'run', 'drafts', 'savedAt', 'autoSaved'].indexOf(f) < 0; });
var FW_NOUN = { guilty: 'guilt', anxious: 'anxiety', overwhelmed: 'overwhelm', ashamed: 'shame', angry: 'anger', sad: 'sadness', lonely: 'loneliness', jealous: 'jealousy', frustrated: 'frustration', exhausted: 'exhaustion', stressed: 'stress', scared: 'fear', afraid: 'fear', resentful: 'resentment', embarrassed: 'embarrassment', stuck: 'being stuck', 'not good enough': 'not being good enough', 'on edge': 'being on edge', hopeless: 'hopelessness', worried: 'worry', nervous: 'nerves', insecure: 'insecurity', unworthy: 'unworthiness', bitter: 'bitterness', disappointed: 'disappointment', hurt: 'hurt', rejected: 'rejection', tired: 'tiredness' };
var FW_CARE = /suicid|kill myself|end it all|self.?harm|hurt myself|cut myself|starv|purg|throw(?:ing)? up after|laxative|binge|don.?t want to be here/i;

function fwLow(t) { t = w6t(t).replace(/[.!]+$/, ''); if (!t) return ''; return /^I\b/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = Object.assign({}, FW_BLANK, { introOpen: w6intro(this, 'bt-intro-fwp'), celebrate: null, copied: '', confirmClear: false, busy: '' });
    this.ai = null;
  }
  componentDidMount() {
    var self = this; w6load(this, FW_KEY);
    try { if (window.claude && window.claude.use) window.claude.use('sample').then(function (fn) { if (fn) self.ai = fn; }, function () {}); } catch (e) {}
  }
  componentDidUpdate() { w6store(this, FW_KEY, FW_SAVED); w6autotick(this, 'for-what-purpose', this._has, !!this.state.committed); }
  renderVals() {
    var self = this, s = this.state, t = w6t;
    var kind = FW_KINDS.filter(function (k) { return k[0] === s.kind; })[0] || FW_KINDS[0], K = kind[0], EX = FW_EX[K];
    var raw = t(s.what).replace(/^i\s+keep\s+/i, '').replace(/^(avoiding|feeling)\s+/i, '').replace(/[.!]+$/, '');
    var you = w6you(raw);
    var X = K === 'feeling' ? (you || 'this way') : (you ? w6ing(you) : 'it');
    var fill = function (q, x) { return String(q).replace(/\{X\}/g, x); };
    var mkQ = function (list, prefix, exList) {
      return list.map(function (q, i) {
        var f = prefix + (i + 1);
        return { label: fill(q[0], X), hint: q[1] || '', ph: fill(q[2] || '', X), value: s[f] || '', exQ: fill(q[0], EX.x), exA: exList[i] || '',
          on: function (e) { var p = {}; p[f] = e.target.value; self.setState(p); } };
      });
    };
    var whyQs = mkQ(FW_WHY[K], 'w', EX.why);
    var quads = FW_QUAD[K].map(function (q, i) {
      var f = 'c' + (i + 1), L = FW_QLOOK[i];
      return { name: L[0], sym: L[1], col: L[2], head: L[3], label: fill(q, X), ph: 'First answer that comes…', value: s[f] || '', exA: EX.flip[i],
        on: function (e) { var p = {}; p[f] = e.target.value; self.setState(p); } };
    });
    var feelQs = (K === 'feeling' ? [] : [{ label: fill(FW_PAINQ[K], X), hint: 'Sit with this one for a second. This is what staying the same costs you.', ph: 'I’d feel…', value: s.pain || '', exQ: fill(FW_PAINQ[K], EX.x), exA: EX.pain, on: function (e) { self.setState({ pain: e.target.value }); } }])
      .concat([{ label: fill(FW_FEELQ[K], X), hint: K === 'feeling' ? 'This is the feeling you’ll anchor into.' : 'And this is what changing gives you. This is the feeling you’ll anchor into.', ph: 'I’d feel…', value: s.feel || '', exQ: fill(FW_FEELQ[K], EX.x), exA: EX.feel, on: function (e) { self.setState({ feel: e.target.value }); } }]);
    var fqOne = function (f, label, hint, ph, ex) { return [{ label: label, hint: hint, ph: ph, value: s[f] || '', exQ: label, exA: ex || '', on: function (e) { var p = {}; p[f] = e.target.value; self.setState(p); } }]; };
    var needW = K === 'doing' ? fwLow(s.w1).replace(/^(it\s+gives\s+me|it\s+helps\s+me\s+avoid|gives\s+me)\s+/i, '') : '';
    var needShort = needW.length > 70 ? needW.slice(0, 68).replace(/\s+\S*$/, '') + '…' : needW;
    var insteadQs = fqOne('instead', K === 'avoiding' ? 'What’s a version of ' + X + ' you’d actually look forward to?' : 'What could you do instead that still gives you ' + (needShort ? '“' + needShort + '”' : 'that') + '?',
      K === 'avoiding' ? 'Smaller, easier, more fun. Something that doesn’t trigger the “' + (fwLow(s.w3) ? 'I’d have to feel ' + fwLow(s.w3) : 'nope') + '”.' : 'If the new route doesn’t give you the same payoff, your brain will slide straight back to the old one.',
      'Instead I could…', EX.instead);
    var notyetQs = fqOne('notyet', 'What would need to be true for you to want to change it?', 'No pressure. This just shows you what the old route is still doing for you.', 'I’d want to change it if…', K === 'avoiding' ? 'If it felt less like a punishment and more like something for me.' : 'If I had another way to switch off at night that felt just as easy.');
    var roadQs = fqOne('problem', 'What’s stopping you from making this change today?', 'This is your roadblock: the real problem to solve. Time, energy, a feeling, something you need first, the bit that feels too big.', 'What’s in the way is…', EX.road);
    var stepQs = fqOne('strategy', 'What’s one small step you can take to start making this change?', 'Tiny is the point. Something you could do in the next ten minutes, or the next time this happens, that will get you closer to your goal.', 'I’ll…', EX.step);
    var askQs = [{ label: 'Is there something this feeling is asking you to do?', hint: 'Guilt in particular is often a nudge. Sometimes the fastest way to let it go is to do the thing.', ph: 'It’s asking me to…', value: s.ask || '', exQ: 'Is there something this feeling is asking you to do?', exA: EX.ask || '', on: function (e) { self.setState({ ask: e.target.value }); } }];

    var feelW = fwLow(s.feel), insteadW = fwLow(s.instead), problemVal = t(s.problem);
    var all = [s.what, s.w1, s.w2, s.w3, s.c1, s.c2, s.c3, s.c4, s.feel, s.pain, s.instead, s.problem, s.ask].map(t).join(' ');
    var care = FW_CARE.test(all);
    var G = fwLow(s.c1);
    var firstBit = insteadW ? insteadW.replace(/^I(?:’|')?(?:d|ll| will| would| could)\s+/i, '').split(/[.!]/)[0].trim() : '';

    // the plan line
    var excuse = fwLow(s.w2), instead = fwLow(K === 'avoiding' ? s.w1 : '').replace(/^I\s+/, '');
    if (instead && !/^(on|in|at|just|still|busy)\b/i.test(instead)) instead = w6you(w6ing(instead)).replace(/\byour\b/g, 'my').replace(/\byou\b/g, 'me');
    var M = w6m, Xme = X.replace(/\byour\b/g, 'my').replace(/\byou\b/g, 'me').replace(/\byourself\b/g, 'myself');
    var doThing = s.choice === 'do' && t(s.ask) ? fwLow(s.ask) : '';
    var stepW = t(s.strategy) ? fwLow(t(s.strategy).split('\n')[0]).replace(/[.!]$/, '') : '';
    var doW = stepW || firstBit;
    var because = K === 'doing' ? (needW ? ', because it still gives me ' + M(needW) : '') + (feelW ? (needW ? ' and ' : ', because ') + 'I’ll feel ' + M(feelW) : '') : (feelW ? ', because I’ll feel ' + M(feelW) : '');
    var planDef = K !== 'feeling' && s.change === 'no'
      ? 'When I notice I’m ' + M(K === 'avoiding' ? 'avoiding ' + Xme : Xme) + ', I’ll notice it without judging myself, and remember I can choose a different route whenever I’m ready.'
      : K === 'avoiding'
      ? 'When I notice I’m ' + M(instead || 'putting off ' + Xme) + (excuse ? ' and telling myself ' + M(excuse) : '') + ', I’ll ' + (doW ? M(doW) : 'start ' + M(Xme) + ', even for five minutes') + because + '.'
      : K === 'doing'
      ? 'When I notice I’m ' + M(Xme) + (excuse ? ' and telling myself ' + M(excuse) : '') + ', I’ll ' + (doW ? M(doW) + ' instead' : 'stop and choose something else') + because + '.'
      : (function () {
          // the Converse answer ("what wouldn't happen if you let it go") is what stops when they release it
          var stopW = fwLow(s.c2).replace(/[.!]$/, '').replace(/^(i\s+)?(would\s*n(?:o|’|')?t|wouldn(?:’|')t)\s+(have\s+|be\s+)?/i, '').replace(/^there\s+(would|wouldn(?:’|')t)\s+be\s+(no\s+)?/i, '');
          if (stopW && /^\w+s\b/i.test(stopW) && !/^(this|is|was|has|does|goes)\b/i.test(stopW)) stopW = 'having ' + stopW; // "arguments with my partner" -> "having arguments…"
          else if (stopW && !/^(the|my|a|an|all|any|this|that|these|those|so|being|\w+ing)\b/i.test(stopW)) stopW = w6ing(stopW);
          var why = stopW || feelW ? ', and remind myself that by ' + (FW_NOUN[X.toLowerCase()] ? 'releasing the feeling of ' + M(FW_NOUN[X.toLowerCase()]) : 'letting go of feeling ' + M(X)) + ', ' + (stopW ? 'I’d stop ' + M(stopW) : '') + (stopW && feelW ? ' and ' : '') + (feelW ? 'I would feel ' + M(feelW) : '') : (G ? ', and remind myself ' + M(G) : '');
          return 'When I notice I’m feeling ' + M(X) + ', I’ll ' + (s.charge > 5 && s.choice !== 'do' ? 'process it in my Emotional Blueprint' + (doThing ? ', then ' + M(doThing) : '') : doThing ? M(doThing) : (s.choice === 'release' ? 'take it to my Emotional Blueprint and let it move' : 'pause and name it')) + why + '.';
        })();
    var planRich = t(s.planText) || planDef, planLine = w6plain(planRich);
    self._plan = raw ? planLine : ''; self._title = 'For What Purpose? · ' + (raw || 'my plan'); self._has = !!(raw || t(s.w1) || t(s.w2));

    var filled = { what: !!raw, why: !!(t(s.w1) || t(s.w2) || t(s.w3)), flip: !!(t(s.c1) || t(s.c2) || t(s.c3) || t(s.c4) || t(s.feel)),
      loop: !!s.committed };
    var nums = w6numbers(['what', 'why', 'flip', 'loop'], filled);
    var summary = [], add = function (l, v) { if (t(v)) summary.push({ label: l, text: t(v) }); };
    add('What I want to change', raw ? kind[4] + ' ' + raw : '');
    whyQs.forEach(function (q, i) { add(q.label.replace(/\?$/, ''), s['w' + (i + 1)]); });
    var gainsOn = Object.keys(s.gains || {}).filter(function (k) { return s.gains[k]; });
    if (K === 'feeling' && gainsOn.length) add('What I gain by holding on', gainsOn.join(', '));
    quads.forEach(function (q, i) { add(q.label.replace(/\?$/, ''), s['c' + (i + 1)]); });
    feelQs.forEach(function (q) { add(q.label.replace(/\?$/, ''), q.value); });
    if (K === 'feeling' && s.charge) add('How much charge it had', s.charge + ' out of 10');
    if (K !== 'feeling') { add('Do I want to change this?', s.change === 'yes' ? 'Yes' : s.change === 'no' ? 'Not right now' : ''); add('What I’ll do instead', s.instead); add('What would need to be true for me to want to change', s.notyet); add('My roadblock', problemVal); add('My small step', s.strategy); } else add('What it’s asking me to do', s.ask);
    if (raw) summary.push({ label: 'My plan', text: planLine });
    self._full = summary.filter(function (r) { return r.label !== 'My plan'; });
    var common = w6common(self, { slug: 'for-what-purpose', title: 'For What Purpose?', summary: summary, blank: FW_BLANK, freshLabel: 'Start a fresh one' });
    var setP = function (f) { return function (e) { var p = {}; p[f] = e.target.value; self.setState(p); }; };

    return Object.assign(w6vals(self, FW_TEXT), common, {
      on: Object.assign(w6on(self, FW_TEXT), { problem: setP('problem'), planText: setP('planText') }),
      n: nums.n, done: nums.done,
      kinds: FW_KINDS.map(function (k) { var on = K === k[0]; return { e: k[1], t: k[2], s: k[3], cls: on ? 'w6-card on' : 'w6-card', pressed: on ? 'true' : 'false', pick: function () {
        if (K === k[0]) return;
        // park this type's answers, and bring back the other type's (or a blank page)
        var cur = self.state, park = {}, drafts = Object.assign({}, cur.drafts || {});
        FW_OWN.forEach(function (f) { park[f] = cur[f]; }); drafts[K] = park;
        var next = Object.assign({}, FW_BLANK, drafts[k[0]] || {}); var p = { kind: k[0], drafts: drafts }; FW_OWN.forEach(function (f) { p[f] = next[f]; });
        self.setState(p);
      } }; }),
      lead: kind[4], leadPh: kind[5],
      quick: kind[6].map(function (x) { return { label: x, cls: raw === x ? 'chip on' : 'chip', pressed: raw === x ? 'true' : 'false', pick: function () { self.setState({ what: x }); } }; }),
      whyTitle: K === 'feeling' ? 'What’s underneath it' : K === 'avoiding' ? 'How you avoid it, and what it saves you from' : 'What it gives you',
      whySub: K === 'feeling' ? 'Get specific. A feeling with a name and a reason is a lot easier to work with.' : 'Be really honest. Nobody else needs to see this.',
      whyQs: whyQs, showGains: K === 'feeling',
      gainChips: FW_GAINS.map(function (g) { var on = !!(s.gains || {})[g]; return { label: (on ? '✓ ' : '+ ') + g, cls: on ? 'chip on' : 'chip', pressed: on ? 'true' : 'false', pick: function () { var m = Object.assign({}, self.state.gains || {}); m[g] = !m[g]; self.setState({ gains: m }); } }; }),
      quads: quads, feelQs: feelQs,
      loopTitle: K === 'feeling' ? 'Keep it, or let it go?' : 'Your new route', notFeeling: K !== 'feeling', isFeeling: K === 'feeling',
      problemVal: problemVal, stepNow: function () { self.setState({ stepDone: true }); common.celebrateFn('Go do it now!', 'Tiny counts. Come back when you’re done and lock in your plan.'); }, stepNowLabel: s.stepDone ? '✓ Done it' : 'I’ll do it right now', strategy: s.strategy || '',
      changeQ: K === 'avoiding' ? 'Would you like to change this?' : 'Would you like to change this?',
      changeChips: [['yes', 'Yes'], ['no', 'Not right now']].map(function (c) { var on = s.change === c[0]; return { label: (on ? '✓ ' : '') + c[1], cls: on ? 'chip on' : 'chip', pressed: on ? 'true' : 'false', pick: function () { self.setState({ change: on ? '' : c[0] }); } }; }),
      saidYes: s.change === 'yes', saidNo: s.change === 'no', insteadQs: insteadQs, notyetQs: notyetQs, roadQs: roadQs, stepQs: stepQs,
      stratPh: K === 'avoiding' ? 'e.g. Lay my gym clothes out the night before.' : 'e.g. Pick the three smallest jobs and do one before I touch my phone.',
      chargeQ: 'On a scale of 1 to 10, how much charge is in feeling ' + X + ' right now?',
      chargeChips: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { var on = s.charge === n; return { label: String(n), cls: on ? 'chip on' : 'chip', pressed: on ? 'true' : 'false', pick: function () { self.setState({ charge: on ? null : n }); } }; }),
      highCharge: s.charge > 5, lowCharge: !!s.charge && s.charge <= 5,
      askQs: askQs,
      choiceQ: 'So, would you rather let go of feeling ' + X + (feelW ? ' and start feeling ' + feelW : '') + ', or keep feeling it for now?',
      choices: [['do', 'Do the thing it’s asking'], ['release', 'Release it'], ['keep', 'Keep it for now']].map(function (c) { var on = s.choice === c[0]; return { label: (on ? '✓ ' : '') + c[1], cls: on ? 'chip on' : 'chip', pressed: on ? 'true' : 'false', pick: function () { self.setState({ choice: on ? '' : c[0] }); } }; }),
      choseRelease: s.choice === 'release', choseDo: s.choice === 'do', choseKeep: s.choice === 'keep',
      care: care,
      planLine: planLine, planSegs: w6segs(planRich), planVal: planLine, autoNote: s.autoSaved ? '✓ Saved to your Becoming Book' : 'This saves to your Becoming Book when you tap the button',
      commit: function () { self.setState({ committed: true }); w6autosave(self, 'for-what-purpose', self._title, planLine, true, self._full); common.celebrateFn('That’s your new route!', 'Same payoff, better route. Every time you take it, the old groove gets a little shallower.'); }
    });
  }
}
