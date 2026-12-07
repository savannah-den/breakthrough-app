
var TITLE_FOR_SAVE = 'The Exit Plan';
var EX_KEY = 'exit-overthinking-v1';
var EX_TEXT = ['dump', 'action', 'planText'];
var EX_SAVED = EX_TEXT.concat(['savedAt', 'run', 'route', 'ans', 'states', 'way', 'seed', 'stateDone', 'out', 'guess',
  'thought', 'thinking', 'flipped', 'howCan', 'kind', 'dir', 'lens']); // the last row is the old version's answers, kept so nothing saved gets lost
var EX_STATES = __STATES__;
var EX_LOOK = [['Theorem', 'if you did → would', '#FFE2CC', '#F7B58A'], ['Converse', 'if you did → wouldn’t', '#E6E0FB', '#BFB2F2'], ['Inverse', 'if you didn’t → would', '#FBF7CF', '#EDE57C'], ['Non-mirror reverse', 'if you didn’t → wouldn’t', '#FBDDF9', '#EFA8EC']];
var EX_LENS = [
  ['seven', 'Little me', 'Would I talk to seven-year-old me like this?', 'They’re still in there. We don’t speak to little us like that. What would you say to them instead?'],
  ['become', 'Who I’m becoming', 'What would the person with the life I want think about this?', 'Model them. What would they think, and then what would they do?'],
  ['meaning', 'A better meaning', 'What meaning could I give this that actually serves me?', 'If we’re making meanings up anyway, make up one that helps. Clean undies = I’ve got my s**t together.'],
  ['problem', 'Better problems', 'Is this really the bar I want to set for myself?', 'Find better problems. Who cares if you suck at laundry? Look at what you’re great at.']
];
// the reset: change your location, your focus, your physiology. [key, label, how we say "from", where to go instead]
var EX_LOC = [['office', 'Home office', 'your home office', 'kitchen'], ['desk', 'Desk at work', 'your desk', 'outside'], ['bedroom', 'Bedroom', 'your bedroom', 'kitchen'],
  ['bed', 'In bed', 'bed', 'lounge'], ['lounge', 'Lounge or couch', 'the couch', 'outside'], ['kitchen', 'Kitchen', 'the kitchen', 'outside'],
  ['bathroom', 'Bathroom', 'the bathroom', 'kitchen'], ['car', 'Car', 'the car', 'walk'], ['inside', 'Inside somewhere', 'inside', 'outside'], ['outside', 'Outside', 'outside', 'cosy']];
var EX_GO = [['kitchen', 'The kitchen', 'the kitchen and grab a snack or a drink'], ['outside', 'Outside', 'outside'], ['lounge', 'The lounge', 'the lounge'], ['bedroom', 'My bedroom', 'your bedroom'],
  ['bathroom', 'The bathroom', 'the bathroom and splash cold water on your face'], ['walk', 'Out for a walk', 'out for a walk around the block'], ['cosy', 'Somewhere cosy inside', 'somewhere cosy inside']];
var EX_FOCUS = [['social', 'Social media', 'green'], ['phone', 'Messages or my phone', 'green'], ['work', 'Emails or work', 'far'], ['todo', 'My to-do list', 'sounds'], ['news', 'The news', 'grateful'],
  ['people', 'Something someone said or did', 'touch'], ['future', 'What might happen', 'touch'], ['past', 'Something that already happened', 'sounds'], ['screen', 'The TV or a screen', 'sky'], ['space', 'Nothing, staring into space', 'colours']];
var EX_FOCUS_TO = [['visualise', 'Visualise it going right', 'close your eyes and play your best-case scenario like a movie. See it, hear it, feel how proud you are, as vividly as you can, for one full minute'], ['green', 'Find 5 green things', 'breathe in and out 5 times as deep as you can, and find 5 green things around you'], ['sounds', 'Notice 5 sounds', 'close your eyes and notice 5 sounds you can hear, near and far'],
  ['far', 'Look at something far away', 'look out a window at something far away and name 5 things you can see'], ['touch', 'Feel 5 things', 'feel your feet on the floor and name 5 things you can touch'],
  ['grateful', 'Find 5 things I’m grateful for', 'find 5 things around you that make you smile or feel grateful'], ['colours', 'Find 5 colours', 'breathe in and out 5 times as deep as you can, and find 5 different colours around you'],
  ['sky', 'Look at the sky', 'go and look at the sky for a full minute']];
var EX_POS = [['sit', 'Sitting', 0], ['lie', 'Lying down', 0], ['stand', 'Standing still', 0], ['hunch', 'Hunched over my phone or laptop', 0],
  ['walk', 'Walking or pacing', 1], ['exercise', 'Exercising', 1], ['busy', 'Rushing around doing jobs', 1], ['fidget', 'Fidgeting, can’t sit still', 1]];
var EX_MOVE = [['dance', 'Dance it out', 'Play an upbeat song out loud and dance. Make the movements as big as you can for the whole song.'],
  ['sing', 'Sing at full volume', 'Put on a song you love and sing it at full volume.'], ['sway', 'Sway', 'Put on a song and sway side to side, slow and loose, for the whole song.'],
  ['squats', '10 squats', 'Do 10 slow squats.'], ['shake', 'Shake it off', 'Shake it off: hands, arms, legs, whole body, for 30 seconds.'],
  ['jumps', 'Star jumps', 'Do 20 star jumps.'], ['walk', 'Go for a walk', 'Walk around the block or the backyard for 5 minutes.']];
var EX_STILL = [['lie', 'Lie down', 'Lie down on the floor for 3 minutes and let your body go heavy.'], ['sit', 'Sit down', 'Sit down, feet flat on the floor, and let your shoulders drop.'],
  ['heart', 'Hand on heart', 'Sit with a hand on your heart and feel it slow down.'], ['box', 'Box breathing', 'Do 4 rounds of box breathing: in for 4, hold for 4, out for 4, hold for 4.'],
  ['stretch', 'Big slow stretch', 'Do one big, slow stretch, reaching as high as you can, then fold down.'], ['still', 'Stand still', 'Stand still with your eyes closed and feel your feet on the floor for a minute.']];
var EX_DM = 'https://ig.me/m/colour_me_neurospicy';
var EX_CARE = /suicid|kill myself|end it all|self.?harm|hurt myself|cut myself|don.?t want to be here|better off without me|no point (?:in )?living/i;

// the six exits, plus "help me pick"
var EX_ROUTES = [
  { k: 'loop', e: '🌀', t: 'Exit overthinking', s: 'Stop the loop of thinking and start doing.', q: 'I keep going round and round on it.',
    card: 'My way out of the loop', notice: 'I’m going round and round in my head', remindDef: 'it’s just a thought, I get to choose the thinking',
    dumpLead: 'What’s looping…', dumpPh: 'Blah, blah, blah. All of it.', dumpSub: 'Write it all out. Don’t fix it, don’t edit it, don’t make it pretty. Just get it out of your head so you can look at it.',
    unpickTitle: 'Thought or thinking?', unpickSub: 'Pull the neutral thought out of the story. Just the facts, like you’re saying “that’s a pen”.',
    flipTitle: 'F**k it off and flip it', flipSub: 'Is the thinking keeping you stuck? Bin it. Can you see a new perspective? Let’s create a new meaning.',
    actionPh: 'Put a load of washing on.' },
  { k: 'critic', e: '🗯️', t: 'Exit the inner critic', s: 'Stop internally bashing yourself and start celebrating instead.', q: 'I’m so useless, why can’t I just…',
    card: 'Critic to coach', notice: 'the critic bashing me', remindDef: 'I’d never talk to a friend like that, so I don’t talk to me like that either',
    dumpLead: 'What’s the critic saying…', dumpPh: 'You’re so useless, you can’t even…', dumpSub: 'Write it word for word, as mean as it is. It always looks smaller on the page than it sounds in your head.',
    unpickTitle: 'Meet the critic', unpickSub: 'Let’s look at who’s actually talking, and what they’re scared of.',
    flipTitle: 'Swap critic for coach, then celebrate', flipSub: 'Give the mic to someone who’s on your side. Then prove the critic wrong with the evidence.',
    actionPh: 'Send Mel a quick message.' },
  { k: 'replay', e: '⏪', t: 'Exit the rumination', s: 'Stop replaying the things you can’t change.', q: 'Why did I say that?',
    card: 'File closed', notice: 'I’m replaying it again', remindDef: 'it’s done, I can’t change it, I only get to choose what it means',
    dumpLead: 'What keeps replaying…', dumpPh: 'That moment when I…', dumpSub: 'Write out the scene your brain keeps rewinding. All of it, including the bits you’re cringing at.',
    unpickTitle: 'Close the file', unpickSub: 'Separate what happened from the story you keep adding, then decide what (if anything) to do with it.',
    flipTitle: 'Give it a better meaning', flipSub: 'You can’t change what happened. You can change what it means.',
    actionPh: 'Close the file and go for a walk.' },
  { k: 'assume', e: '🔍', t: 'Exit the assumptions', s: 'Stop assuming they hate you.', q: 'They’re annoyed with me. I just know it.',
    card: 'Facts, not guesses', notice: 'I’m guessing what someone thinks of me', remindDef: 'I don’t know that, I’m guessing, and I’m allowed to guess kindly',
    dumpLead: 'What are you assuming…', dumpPh: 'They’re annoyed with me because…', dumpSub: 'Write out what you think is going on in their head, and what set it off.',
    unpickTitle: 'Facts or guesses?', unpickSub: 'Your brain is mind-reading. Let’s check what you actually know.',
    flipTitle: 'Choose what you’ll believe', flipSub: 'You don’t know what they’re thinking. So pick the version that lets you get on with your day.',
    actionPh: 'Send the message, then put my phone in another room.' },
  { k: 'decide', e: '⚖️', t: 'Exit the indecision', s: 'Stop wasting energy weighing it all up and finally make a decision you feel great about.', q: 'Should I or shouldn’t I?',
    card: 'Decision made', notice: 'I’m weighing it all up again', remindDef: 'I’ve made my decision, and I can adjust as I go',
    dumpLead: 'What are you weighing up…', dumpPh: 'Should I… or should I…', dumpSub: 'Get every pro, con, what if and should out of your head. All of it.',
    unpickTitle: 'Turn it over four ways', unpickSub: 'Four questions, four angles. The tricky ones (with “wouldn’t” in them) catch your brain off guard, so go slow and take the first answer that comes. Check the example if it twists your head.',
    flipTitle: 'Make the call', flipSub: 'Your gut already knows. Let’s hear it.',
    actionPh: 'Tell someone my decision.' },
  { k: 'whatif', e: '🌈', t: 'Exit the what if', s: 'Turn “what if it all goes wrong” into “what if it all goes right”.', q: 'What if it all goes wrong?',
    card: 'What if it goes right?', notice: 'my brain running the what ifs', remindDef: 'a prediction is not a fact, and I get to choose the story I feed',
    dumpLead: 'What if…', dumpPh: 'What if it all goes wrong and…', dumpSub: 'Write down every what if your brain is running. Get them out of your head and onto the page.',
    unpickTitle: 'Question the story', unpickSub: 'Your brain’s job is to keep you safe, not to be accurate. Let’s check this prediction.',
    flipTitle: 'What if it all goes right?', flipSub: 'If you’re making up stories about the future anyway, make up one that excites you.',
    actionPh: 'Draft the first email.' },
  { k: 'help', e: '🧭', t: 'Not sure? Help me pick', s: 'Brain dump it and I’ll help you find your exit.', q: 'I don’t even know, it’s just a lot.' }
];
function exRoute(k) { return EX_ROUTES.filter(function (r) { return r.k === k; })[0] || null; }

// "help me pick" without AI: look for the words each loop tends to use, and quote their own sentence back
var EX_SIGNS = {
  critic: /\b(i(?:'|’)?m so|i am so|i(?:'|’)?m such|stupid|useless|idiot|hopeless|pathetic|hate myself|not good enough|failure|lazy|can(?:'|’)?t even|what(?:'|’)?s wrong with me|why can(?:'|’)?t i|everyone else|i suck|loser|disgusting|ugly|worthless|too much)\b/i,
  replay: /\b(why did i|why didn(?:'|’)?t i|shouldn(?:'|’)?t have|should have|should(?:'|’)?ve|i said|i did|replay|keep thinking about|yesterday|last night|last week|back then|that time|embarrass|cringe|regret|can(?:'|’)?t stop thinking)\b/i,
  assume: /\b(they|she|he|them|everyone|people|my boss|my partner|my friend)\b[^.?!]*\b(hate|annoyed|angry|upset|mad|think|thinks|judg|ignor|don(?:'|’)?t like|doesn(?:'|’)?t like|over me|sick of)\b|\b(left (?:me )?on read|on read|hasn(?:'|’)?t replied|didn(?:'|’)?t reply|no reply|ghost|short reply|tone)\b/i,
  decide: /\b(should i|or not|or should|can(?:'|’)?t decide|decide|deciding|decision|options?|either|pros and cons|which one|torn|can(?:'|’)?t choose|choosing|go(?:ing)? back and forth|make up my mind|don(?:'|’)?t know (?:which|whether|if i should)|not sure (?:which|whether|if i should)|which \w+ to|whether to|research(?:ing|ed)?|compar(?:e|ing)|reviews|weighing)\b/i,
  whatif: /\bwhat if\b|\b(worried|worry|scared|afraid|nervous|anxious|go wrong|goes wrong|will happen|tomorrow|next week|interview|launch|future)\b/i
};
// talking to or about themselves: if nothing else fits, that's the inner critic
var EX_SELF = /\b(myself|at me|in me|with me)\b|\bi(?:'|’)?m (?:so |really |just )?(?:annoyed|angry|frustrated|disappointed|mad|sick|over it|cross)\b|\b(why do i|i always|i never|i keep|i should|i shouldn(?:'|’)?t|i can(?:'|’)?t believe i|i hate that i|i(?:'|’)?m the worst)\b/i;
var EX_WHY = {
  loop: 'Your brain is going round in circles. Let’s get it out, split the thought from the thinking, and choose again.',
  critic: 'That’s the inner critic talking. Let’s find out whose voice it really is and swap it for a coach.',
  replay: 'Your brain is rewinding something that’s already happened. Let’s close the file.',
  assume: 'Your brain is mind-reading. Let’s separate what you know from what you’re guessing.',
  decide: 'You’re stuck weighing it up. Let’s turn it over four ways and make the call.',
  whatif: 'Your brain is predicting the future, and not kindly. Let’s question the story and write a better one.'
};
function exSentences(t) { return String(t || '').split(/(?<=[.!?\n])\s*/).map(function (x) { return x.trim(); }).filter(Boolean); }
function exGuess(text) {
  var sents = exSentences(text), score = {}, quote = {};
  Object.keys(EX_SIGNS).forEach(function (k) {
    score[k] = 0;
    sents.forEach(function (st) { if (EX_SIGNS[k].test(st)) { score[k]++; if (!quote[k]) quote[k] = st; } });
  });
  var best = Object.keys(score).sort(function (a, b) { return score[b] - score[a]; })[0];
  if (!best || !score[best]) {
    var self = sents.filter(function (st) { return EX_SELF.test(st); })[0];
    if (self) return { route: 'critic', quote: self, why: 'That’s you being hard on yourself. Let’s find out whose voice it really is and swap it for a coach.' };
    return { route: 'loop', quote: sents[0] || '', why: EX_WHY.loop };
  }
  return { route: best, quote: quote[best] || '', why: EX_WHY[best] };
}
// a short topic from what they wrote, so every plan says what it was about ("What if I go skydiving and…" -> "Skydiving")
function exTopic(text) {
  var t = String(text || '').trim().replace(/^((ugh+|okay|ok|so|um+|honestly|argh+|god|omg|right|well)\b[\s,!.]*)+/i, '').split(/[\n.!?]/).map(function (x) { return x.trim(); }).filter(Boolean)[0] || '';
  t = t.replace(/[“”"]/g, '');
  var lead = /^(ugh+|okay|ok|so|um+|honestly|argh+|god|omg)\b[,!.\s]*|^(what if|i(?:'|’)?m (?:so |really )?(?:worried|scared|anxious|nervous|stressed|freaking out|annoyed|angry|frustrated|upset)(?: at myself)? (?:about|that|for|because)|i keep (?:thinking about|replaying|going over|wondering)|i can(?:'|’)?t stop thinking about|i don(?:'|’)?t know (?:which|whether|if)(?: to| i should)?|should i|do i|why did i|i think|i feel like|i(?:'|’)?m|i am|i)\s+/i;
  for (var k = 0; k < 4; k++) t = t.replace(lead, '');
  t = t.replace(/^(go|going|do|doing|have|having|get|getting|be|being|to|the|a|an|my)\s+/i, '').replace(/^(go|going|to|the|a|an|my)\s+/i, '');
  t = t.split(/\s+(?:and|but|because|so|then|or|if|when|cause|cos)\b|[,;:]/)[0].trim();
  t = t.replace(/\s+to\s+(buy|do|choose|pick|get|go with|say|use)$/i, '');
  var w = t.split(/\s+/).filter(Boolean).slice(0, 5).join(' ').replace(/(\s+(to|my|the|a|an|of|for|with|in|on|at|and|i))+$/i, '');
  return w ? w.charAt(0).toUpperCase() + w.slice(1) : '';
}
function exLow(t) { t = w6t(t).replace(/[.!]+$/, ''); if (!t) return ''; return /^I\b/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }
function exUnq(t) { return w6t(t).replace(/^[“"']+|[”"']+$/g, '').replace(/[.!]+$/, ''); }

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { route: null, ans: {}, dump: '', action: '', planText: '', states: {}, way: null, seed: Math.floor(Math.random() * 55), stateDone: false, out: false, guess: null,
      introOpen: w6intro(this, 'bt-intro-exit'), celebrate: null, copied: '', confirmClear: false, busy: '' };
    this.ai = null;
  }
  componentDidMount() {
    var self = this; w6load(this, EX_KEY);
    try { if (window.claude && window.claude.use) window.claude.use('sample').then(function (fn) { if (fn) self.ai = fn; }, function () {}); } catch (e) {}
  }
  componentDidUpdate() { w6store(this, EX_KEY, EX_SAVED); w6autotick(this, 'exit-overthinking', this._has, !!this.state.out); }
  saveJpeg(cv, name) {
    var self = this, url = cv.toDataURL('image/jpeg', 0.92);
    var fallback = function () { try { var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {} self.setState({ exportUrl: url }); };
    var C = window.claude;
    if (!C || typeof C.use !== 'function') { fallback(); return; }
    C.use('downloads').then(function (dl) {
      if (!dl) { fallback(); return; }
      cv.toBlob(function (blob) { if (!blob) { fallback(); return; } dl.save({ filename: name, data: blob }).then(function () {}, function (err) { if (err && err.code === 'declined') return; fallback(); }); }, 'image/jpeg', 0.92);
    }, fallback);
  }
  // a phone lock screen: an exit sign at the bottom, the plan in the middle, room for the clock at the top
  wallpaper(text, title) {
    var self = this, W = 1170, Hh = 2532, PF = '"Playfair Display", Georgia, serif', PP = '"Poppins", system-ui, sans-serif';
    var draw = function () {
      var cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; var c = cv.getContext('2d');
      var g = c.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, '#2B0603'); g.addColorStop(0.55, '#4E0C08'); g.addColorStop(1, '#6B1510'); c.fillStyle = g; c.fillRect(0, 0, W, Hh);
      // soft green exit glow
      var rg = c.createRadialGradient(W / 2, Hh - 430, 20, W / 2, Hh - 430, 620); rg.addColorStop(0, 'rgba(126,217,160,.38)'); rg.addColorStop(1, 'rgba(126,217,160,0)'); c.fillStyle = rg; c.fillRect(0, Hh - 1100, W, 1100);
      // the loop scribble, top left, and the arrow out of it
      c.strokeStyle = 'rgba(244,194,247,.35)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath();
      for (var a = 0; a <= Math.PI * 6; a += 0.08) { var r = 40 + a * 9; var x = 190 + Math.cos(a) * r, y = 860 + Math.sin(a) * r * 0.55; if (a === 0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
      // words
      var maxW = W - 220, size = 64, lines;
      var wrap = function (sz) { c.font = 'italic 600 ' + sz + 'px ' + PF; var out = [], line = ''; String(text).split(/\s+/).forEach(function (w) { var tst = line ? line + ' ' + w : w; if (c.measureText(tst).width > maxW && line) { out.push(line); line = w; } else line = tst; }); if (line) out.push(line); return out; };
      while (true) { lines = wrap(size); if (lines.length * size * 1.32 < 980 || size <= 40) break; size -= 3; }
      c.fillStyle = '#F1F9A6'; c.font = '700 34px ' + PP; c.textAlign = 'center'; c.fillText('MY EXIT PLAN', W / 2, 1060);
      c.fillStyle = '#FFF4EE'; c.font = 'italic 600 ' + size + 'px ' + PF;
      var y0 = 1150 + size; lines.forEach(function (l, i) { c.fillText(l, W / 2, y0 + i * size * 1.32); });
      // exit sign
      var sw = 520, sh = 190, sx = (W - sw) / 2, sy = Hh - 520;
      c.fillStyle = '#7ED9A0'; c.strokeStyle = '#FFF4EE'; c.lineWidth = 8;
      c.beginPath(); if (c.roundRect) c.roundRect(sx, sy, sw, sh, 34); else c.rect(sx, sy, sw, sh); c.fill(); c.stroke();
      c.fillStyle = '#1F1412'; c.font = '800 96px ' + PP; c.textAlign = 'left'; c.fillText('EXIT', sx + 70, sy + 128);
      c.strokeStyle = '#1F1412'; c.lineWidth = 16; c.lineJoin = 'round'; c.beginPath(); c.moveTo(sx + 330, sy + 95); c.lineTo(sx + 450, sy + 95); c.moveTo(sx + 405, sy + 50); c.lineTo(sx + 450, sy + 95); c.lineTo(sx + 405, sy + 140); c.stroke();
      c.textAlign = 'center'; c.fillStyle = 'rgba(255,244,238,.7)'; c.font = '500 30px ' + PP; c.fillText(title, W / 2, Hh - 250);
      return cv;
    };
    var go = function () { self.setState({ busy: '' }); try { self.saveJpeg(draw(), 'my-exit-plan.jpg'); } catch (e) {} };
    self.setState({ busy: 'wall' });
    try { if (document.fonts && document.fonts.load) { Promise.all([document.fonts.load('italic 600 60px "Playfair Display"'), document.fonts.load('800 96px "Poppins"'), document.fonts.load('700 34px "Poppins"')]).then(go, go); return; } } catch (e) {}
    go();
  }
  renderVals() {
    var self = this, s = this.state, t = w6t, P = this.props || {};
    // older saves (before the six exits) were all the overthinking loop
    var rk = s.route || ((t(s.thought) || t(s.thinking) || t(s.flipped)) ? 'loop' : null);
    var R = exRoute(rk), real = R && rk !== 'help' ? R : null, K = real ? real.k : '';
    var ans = s.ans || {};
    var legacy = { thought: s.thought, thinking: s.thinking, flipped: s.flipped, howCan: s.howCan, kind: s.kind, dir: s.dir, lens: s.lens };
    var key = function (k) { return /^reset\./.test(k) ? k : K + '.' + k; };
    var get = function (k) { var v = ans[key(k)]; if (v == null && K === 'loop' && legacy[k] != null) v = legacy[k]; return v; };
    var put = function (k, v) { var a = Object.assign({}, self.state.ans || {}); a[key(k)] = v; self.setState({ ans: a }); };
    var txt = function (k) { return t(get(k)); };

    // block builders
    var Q = function (k, label, ex, o) {
      o = o || {};
      return { isQ: true, isG: false, isQuad: false, isN: false, cls: ex ? 'fq' : 'fq solo', label: label, hint: o.hint || '', hasHint: !!o.hint, ph: o.ph || '', value: get(k) != null ? get(k) : (o.def || ''), ex: ex || '', hasEx: !!ex,
        on: function (e) { put(k, e.target.value); } };
    };
    var G = function (k, label, opts, o) {
      o = o || {}; var cur = get(k), multi = !!o.multi;
      return { isQ: false, isG: true, isQuad: false, isN: false, label: label, hasLabel: !!label, hint: o.hint || '', hasHint: !!o.hint,
        opts: opts.map(function (op) {
          var on = multi ? !!(cur || {})[op[0]] : cur === op[0];
          return { label: op[1], cls: multi ? (on ? 'chip on' : 'chip') : (on ? 'pick on' : 'pick'), pressed: on ? 'true' : 'false',
            pick: function () { if (multi) { var m = Object.assign({}, get(k) || {}); if (m[op[0]]) delete m[op[0]]; else m[op[0]] = true; put(k, m); } else put(k, on ? null : op[0]); } };
        }) };
    };
    var N = function (title, text, kind, href, link) { return { isQ: false, isG: false, isQuad: false, isN: true, isH: false, cls: 'ex-note' + (kind ? ' ' + kind : ''), title: title, text: text || '', href: href || '', link: link || '', hasLink: !!href, target: /^https?:/.test(href || '') ? '_blank' : '_self' }; };
    var H = function (num, title, sub) { return { isQ: false, isG: false, isQuad: false, isN: false, isH: true, num: num, title: title, sub: sub || '', hasSub: !!sub }; };

    var unpick = [], flip = [], remind = '', summaryExtra = [];
    var dumpAll = t(s.dump);
    if (K === 'loop') {
      var kind = get('kind'), dir = get('dir');
      unpick = [Q('thought', 'The thought (just what happened)', 'I forgot to do the washing.', { ph: 'Just the facts…' }),
        Q('thinking', 'The thinking I added to it', 'I’m hopeless, I’ll never get my life together, everyone else manages.', { ph: 'The story…' }),
        G('kind', 'Is this thinking expansive or limiting?', [['exp', 'Expansive, helpful'], ['lim', 'Limiting, unhelpful']]),
        G('dir', 'Is it moving you toward your goal, or away from it?', [['toward', 'Toward'], ['away', 'Away']])];
      if (kind === 'exp' && dir === 'toward') unpick.push(N('Keep it.', 'That’s helpful thinking: short, sharp and pointed at a goal. Go and action it.', 'lime'));
      else if (kind === 'lim' || dir === 'away') unpick.push(N('That’s the loop. Time to cut it.', 'Change your state first, then flip it.'));
      var rf = get('rf'), size = get('size');
      flip = [Q('nowFeel', 'Now that it’s out of your head and on the page, look at it from out here. How do you feel about it now?', 'Honestly? A bit silly. It’s just washing.', { hint: 'Can you see a new perspective?', ph: 'Now I feel…' }),
        G('rf', 'Let’s create a new meaning. Pick a reframe:', [['friend', 'What would I tell a friend?'], ['idol', 'What would someone I look up to say?'], ['love', 'I would love it if…'], ['size', 'Ant or elephant?']])];
      if (rf === 'friend') flip.push(Q('friend', 'If a friend came to you with this exact same overthinking problem, what advice would you give them?', 'Babe, it’s just washing. Chuck a load on and stop being so hard on yourself.', { ph: 'I’d tell them…' }),
        Q('friend2', 'Now take your own advice. What does that mean for you?', 'I’m allowed to drop the ball sometimes. I’ll put a load on now.', { ph: 'For me, that means…' }));
      if (rf === 'idol') flip.push(Q('who', 'Who’s someone who has what you want, someone you look to for inspiration?', 'My aunty. Runs a business, raised three kids, never sweats the small stuff.', { ph: 'Someone I look up to…' }),
        Q('idolSay', 'What would they say to themselves, or to you, about this?', 'Done is better than perfect, darl. Put it on and move on.', { ph: 'They’d say…' }));
      if (rf === 'love') flip.push(Q('love', 'I would love it if…', 'I would love it if I had a simple routine that keeps the washing done without me even thinking about it.', { hint: 'Write the opposite of the stuck thinking, pointed at what you want. It moves your brain from stuck to solving.', ph: 'I would love it if…' }));
      if (rf === 'size') {
        flip.push(G('size', 'On a scale of ant to elephant, how big is this problem really?', [['ant', '🐜 An ant'], ['elephant', '🐘 An elephant']]));
        if (size === 'ant') flip.push(N('It’s an ant. Squish it, and find better problems.', 'Anchor into gratitude: how lucky is it that your biggest problem right now is this squishable?', 'lime'),
          Q('grateful', 'What are you grateful for right now?', 'That my biggest problem today is washing. And my bed. I love my bed.', { ph: 'I’m grateful for…' }));
        if (size === 'elephant') flip.push(N('That’s a big one, and you don’t have to carry it alone.', 'Send me a DM and I’ll help you with it.', '', EX_DM, 'DM Sav →'));
      }
      if (rf) flip.push(Q('okay', 'Say something kind to yourself. It’s okay…', 'It’s okay you got annoyed at yourself.', { ph: 'It’s okay…' }),
        Q('howCan', 'How can I…', '…remember the washing next time?', { hint: 'Swap “I can’t” for “How can I?” and your brain starts looking for solutions.', ph: '…make this easier, smaller, or more fun?' }));
      remind = txt('okay');
    } else if (K === 'critic') {
      var ckind = get('ckind'), friend = get('friend'), cname = exUnq(get('cname')).replace(/^the\s+/i, '');
      var CN = cname ? w6cap(cname) : 'your critic';
      unpick = [H('1', 'Notice', 'Start noticing when it’s happening. That’s the first step.'),
        Q('happened', 'What did the critic say? Word for word.', 'You forgot to do that ONE THING AGAIN!', { ph: 'It said…' }),
        G('ckind', 'Is that voice limiting and negative, or expansive and positive?', [['lim', 'Limiting and negative'], ['exp', 'Expansive and positive']], { hint: 'Does it spiral you out and start the nasty self-talk tornado? Does it have a negative charge?' })];
      if (ckind === 'lim') unpick.push(N('You noticed it. That’s step one done.', 'It feels limiting and makes you feel like s**t, like you fell short again. Just noticing that loosens its grip.'));
      if (ckind === 'exp') unpick.push(N('That’s not the critic, that’s your cheerleader.', 'Keep that voice. It’s the one moving you forward.', 'lime'));
      unpick.push(H('2', 'Neutral', 'Separate yourself from the voice. Give your inner critic a name.'),
        Q('cname', 'Name your inner critic', 'Barry. Barry can be a real biatch, and we don’t listen to Barry.', { ph: 'Barry, Karen, the Gremlin…' }),
        Q('talk', 'Now talk back to ' + CN, 'Geez Barry, so what if we forgot again. Did we die? You’re so dramatic.', { ph: cname ? 'Geez ' + CN + '…' : 'Geez…' }),
        G('friend', 'Would you speak to your best friend like that?', [['no', 'No way'], ['yes', 'Honestly, yes']]));
      if (friend === 'no') unpick.push(N('Then let’s stop saying it to ourselves, yeah?', 'Same rules for you as for the people you love.', 'lime'));
      if (friend === 'yes') unpick.push(N('Would it actually help them though?', 'Being harsh rarely gets anyone moving. Encouragement does.'));
      unpick.push(H('3', 'Next', 'Thank you, next. Staying in the s**t is a stuck state. Problem solving gets you moving.'),
        Q('thank', 'Thank ' + CN + ' for trying to keep you safe. What were they protecting you from?', 'Thanks Barry. You didn’t want people thinking I’m flaky.', { ph: 'Thanks ' + (cname ? CN : '') + '…' }),
        Q('howWe', 'So what’s next? Turn “I can’t” into “How can we…?”', 'How can we remember it next time?', { hint: 'Your brain starts looking for solutions instead of evidence you’re failing.', ph: 'How can we…' }));
      flip = [Q('coach', 'What would a coach or a friend who believes in you say instead?', 'You’ve had a huge week and you’re human. Set a reminder and let it go.', { ph: 'Hey, you…' }),
        Q('wins', 'Now celebrate: three things you did well today', 'I got the kids to school, I finished the proposal, and I drank actual water.', { hint: 'Tiny counts. Getting out of bed counts.', ph: '1. … 2. … 3. …' }),
        N('Be patient with yourself.', 'It takes time to change your mindset. Sav still hears her inner critic pop up from time to time, after more than a year of actively silencing it.'),
        N('This releases the hold the critic has on you.', 'Turning your critic into a cheerleader takes a deeper understanding of how your brain operates. That’s what we do in the 8-week Breakthrough program.', '', 'https://app.colourmeneurospicy.com.au/breakthrough.html', 'Turn my critic into a cheerleader →')];
      remind = txt('coach');
    } else if (K === 'replay') {
      var sure = get('sure'), todo = get('todo'), how = get('how'), permit = get('permit');
      unpick = [Q('facts', 'What actually happened? Just the facts.', 'I made a joke in the meeting and no one laughed.', { ph: 'What happened was…' }),
        Q('story', 'What’s the story you keep adding to it?', 'Everyone thinks I’m weird now and I’ve ruined it.', { ph: 'And now…' }),
        G('sure', 'Do you 100% know that’s true? Or could you be making up a story in your head?', [['know', 'I 100% know it’s true'], ['story', 'I could be making it up']])];
      if (sure === 'story') unpick.push(N('That’s an assumption, not a fact.', 'Did you ask them if they think that? Do you have any proof they believe it? If not, it’s a story your brain wrote to keep you safe, and stories can be rewritten.', 'lime'));
      if (sure === 'know') unpick.push(N('Okay. How do you know?', 'Did they actually tell you? If they did, there might be something you can do about it. If they didn’t, check again: is it a fact, or a really convincing story?'));
      unpick.push(G('todo', 'Is there anything to do about it?', [['yes', 'Yes'], ['no', 'No']]));
      if (todo === 'yes') {
        unpick.push(G('how', 'Okay, what will you do?', [['talk', 'Talk to them about it'], ['sorry', 'Apologise'], ['fix', 'Fix or repair it'], ['release', 'Release the feeling'], ['support', 'Ask someone for support'], ['learn', 'Do it differently next time'], ['own', '+ Add my own']]));
        if (how === 'release') unpick.push(N('Let’s let it move.', 'Your Emotional Blueprint walks you through releasing it, step by step. Everything here is saved, so you can come back.'), { isEB: true });
        if (how) unpick.push(Q('doWhat', 'What exactly will you do, and when?', 'Message Jess tonight and say sorry for cutting her off.', { ph: 'I’ll…' }));
      }
      if (todo === 'no') {
        unpick.push(G('permit', 'Can you give yourself permission to leave it in the past, where it belongs?', [['yes', 'Yes'], ['no', 'No']]));
        if (permit === 'yes') unpick.push(N('Great. Now make yourself a promise.', 'This file is closed, deleted and in the bin. Promise yourself that, and your unconscious mind will honour it.', 'lime'),
          G('promised', '', [['yes', '🗑️ I promise. This file is closed, deleted and in the bin.']]));
        if (permit === 'no') unpick.push(Q('holdWhy', 'For what purpose would you like to keep holding onto it? What purpose is it serving you?', 'It reminds me not to embarrass myself again.', { ph: 'Holding onto it…' }),
          N('There’s a reason you’re holding on.', 'Try the For What Purpose activity to find it, and release this for good.', '', 'for-what-purpose.html', 'Open For What Purpose →'));
      }
      flip = [Q('meaning', 'What meaning could you give it that better serves you? What lesson have you learned from it happening that you can take with you to help you in the future?', 'I’m someone who puts myself out there. Not every joke lands, and next time I’ll get to know a room first.', { ph: 'It means… and what I’ve learned is…' }),
        Q('future', 'A year from now, how will you look back on this?', 'I won’t even remember it.', { ph: 'A year from now…' })];
      remind = txt('meaning') || (permit === 'yes' ? 'that file’s closed, deleted and in the bin' : '');
    } else if (K === 'assume') {
      var want = get('want'), who = exUnq(get('who'));
      unpick = [Q('who', 'Who is it about?', 'Sarah.', { ph: 'Their name…' }),
        Q('guess', 'What are you guessing ' + (who || 'they') + ' think' + (who ? 's' : '') + ' or feel' + (who ? 's' : '') + '?', 'She’s annoyed with me and doesn’t want to be friends anymore.', { ph: 'I’m guessing…' }),
        Q('behaviour', 'What ' + (who ? 'is ' + who : 'are they') + ' doing or saying that makes you think this?', 'Replying “ok” to my messages.', { hint: 'Their behaviour, their actions or their words.', ph: 'Replying… / Saying… / Not…' }),
        N('Hello, rejection sensitivity.', 'For a lot of neurodivergent brains, a tiny bit of maybe-rejection lands like a punch. That’s your nervous system, not proof. The feeling is real. The story might not be.'),
        Q('other', 'Give three other explanations for ' + (who ? who + '’s' : 'their') + ' behaviour, actions or words that have nothing to do with you, and everything to do with them.', 'She’s flat out at work. She’s having a rough week. She texts “ok” to everyone.', { hint: 'Step into their model of the world and see it all from their side. What’s going on for them?', ph: '1. … 2. … 3. …' }),
        Q('know', 'What do you actually know for certain?', 'She replied “ok”. That’s it.', { ph: 'What I know for sure is…' }),
        G('want', 'What do you want to do about it?', [['ask', 'Ask them what they meant'], ['story', 'Realise it was a story I made up, and let it go']])];
      if (want === 'ask') unpick.push(Q('say', 'What could you say?', 'Hey, just checking we’re good? No stress if you’re flat out.', { ph: 'Hey…' }));
      if (want === 'story') unpick.push(N('That’s a big moment.', 'You caught your brain writing a story and chose not to believe it. Now let’s write a better one.', 'lime'));
      flip = [Q('believe', 'What will you choose to believe instead?', 'She’s busy and we’re fine. If something’s wrong, she’ll tell me.', { ph: 'I’ll choose to believe…' })];
      remind = txt('believe');
    } else if (K === 'decide') {
      var dtype = get('dtype'), undo = get('undo');
      var clean = function (v) { return exUnq(v).replace(/^(should i|do i|whether to|if i should)\s+/i, '').replace(/\?$/, ''); };
      var quad = function (pre, X, QS, EXQ, EXA) {
        return { isQ: false, isG: false, isQuad: true, isN: false, items: QS.map(function (q, i) {
          var f = pre + (i + 1), L = EX_LOOK[i];
          return { name: L[0], sym: L[1], col: L[2], head: L[3], label: q.replace('{X}', X), value: get(f) || '', exQ: q.replace('{X}', EXQ), ex: EXA[i], on: function (e) { put(f, e.target.value); } };
        }) };
      };
      unpick = [{ isQ: false, isG: false, isQuad: false, isN: false, isCards: true, label: 'What kind of decision is it?',
        hint: 'If your question has “or” with two real options in it, it’s two things. If the other option is just not doing it, it’s one thing.',
        opts: [['one', 'One thing', 'Whether or not to do something. Yes or no.', 'Do I buy a new car? · Should I tell my partner I don’t like the way they speak to me? · Should I go to the party?'],
          ['two', 'Two things', 'Choosing between two options. This or that.', 'Do I buy a sedan or a ute? · Do we go to Bali or Japan? · Do I stay at my job or start my own business?']].map(function (o) {
          var on = dtype === o[0]; return { t: o[1], s: o[2], ex: o[3], cls: on ? 'w6-card on' : 'w6-card', pressed: on ? 'true' : 'false', pick: function () { put('dtype', on ? null : o[0]); } };
        }) }];
      var thing = '', A = '', B = '';
      if (dtype === 'one') {
        thing = clean(get('thing'));
        var X = thing ? w6ing(w6you(thing)) : 'it';
        unpick.push(Q('thing', 'What’s the thing you’re deciding whether to do?', 'Buy a new car.', { ph: 'Whether to…' }),
          Q('hard', 'What specifically is making this a hard decision?', 'The money. And I’m scared I’ll pick the wrong one and regret it.', { ph: 'It’s hard because…' }),
          Q('feelBefore', 'How are you feeling about making this decision?', 'Stressed and a bit stuck.', { ph: 'Right now I feel…' }),
          quad('c', X, ['What would happen if you said yes to {X}?', 'What wouldn’t happen if you said yes to {X}?', 'What would happen if you said no to {X}?', 'What wouldn’t happen if you said no to {X}?'], 'buying a new car',
            ['I’d stop stressing every time the old one makes a noise.', 'I wouldn’t be paying for repairs every few months.', 'I’d keep the money in savings, and keep crossing my fingers.', 'I wouldn’t have a car repayment every month.']),
          Q('cFeel', 'How does saying yes to ' + X + ' make you feel?', 'Relieved, and a bit excited.', { ph: 'It makes me feel…' }));
      }
      if (dtype === 'two') {
        A = clean(get('optA')); B = clean(get('optB'));
        var QA = ['What would happen if you chose {X}?', 'What wouldn’t happen if you chose {X}?', 'What would happen if you didn’t choose {X}?', 'What wouldn’t happen if you didn’t choose {X}?'];
        unpick.push(Q('optA', 'Option A is…', 'The sedan.', { ph: 'Option A…' }), Q('optB', 'Option B is…', 'The ute.', { ph: 'Option B…' }),
          Q('hard', 'What specifically is making this a hard decision?', 'They both make sense, and I don’t want to waste the money on the wrong one.', { ph: 'It’s hard because…' }),
          Q('feelBefore', 'How are you feeling about making this decision?', 'Stressed and going round in circles.', { ph: 'Right now I feel…' }),
          H('A', 'Turn option A over four ways' + (A ? ': ' + A : ''), ''),
          quad('a', A || 'option A', QA, 'the sedan', ['It’d be cheaper to run and easier to park.', 'I wouldn’t be able to tow the camper.', 'I’d spend more on fuel.', 'I wouldn’t be squeezing into tiny car parks.']),
          Q('aFeel', 'How does choosing ' + (A || 'option A') + ' make you feel?', 'Sensible. But a bit flat.', { ph: 'It makes me feel…' }),
          H('B', 'Now option B' + (B ? ': ' + B : ''), ''),
          quad('b', B || 'option B', QA, 'the ute', ['I could tow the camper and fit the dogs.', 'I wouldn’t have to hire a trailer every time.', 'I’d keep borrowing Dad’s trailer.', 'I wouldn’t be paying more for fuel.']),
          Q('bFeel', 'How does choosing ' + (B || 'option B') + ' make you feel?', 'Excited! I can picture the camping trips already.', { ph: 'It makes me feel…' }));
      }
      if (dtype) {
        unpick.push(G('undo', 'Can it be undone if it doesn’t work out?', [['easy', 'Yes, easily'], ['sort', 'Sort of'], ['no', 'Not really']]));
        if (undo === 'easy') unpick.push(N('Then it’s a low-stakes decision.', 'Make it, and adjust as you go. You learn more from doing than from weighing it up.', 'lime'));
        if (undo === 'sort' || undo === 'no') unpick.push(N('Then it’s worth some thought, not endless thought.', 'Give it a decide-by date so it doesn’t eat your whole week.'));
        unpick.push(Q('by', 'I’ll decide by…', 'Friday at 5pm.', { ph: 'Day and time…' }));
      }
      var gut = get('gut');
      flip = [Q('feelNow', 'Now that you’ve worked through it, how do you feel about making this decision?', 'Calmer. I think I already knew.', { ph: 'Now I feel…' }), G('gut', dtype === 'two' ? 'Flip a coin in your head. Heads it’s ' + (A || 'option A') + ', tails it’s ' + (B || 'option B') + '. Which side did you hope it landed on?' : 'Flip a coin in your head. Heads you do it, tails you don’t. Which side did you hope it landed on?', [['heads', 'I hoped for heads'], ['tails', 'I hoped for tails'], ['either', 'I didn’t mind']])];
      if (gut === 'heads' || gut === 'tails') flip.push(N('There’s your answer.', 'That little hope is your gut talking. It already knows.', 'lime'));
      if (gut === 'either') flip.push(N('Then both are good options.', 'There’s no wrong answer here, so pick one and stop paying the weighing-it-up tax.'));
      flip.push(Q('decision', 'My decision', dtype === 'two' ? 'I’m getting the ute.' : 'I’m buying the new car.', { ph: 'I’m going to…' }), Q('why', 'Why I feel good about it', 'It fits the life I actually want to live.', { ph: 'Because…' }));
      remind = txt('decision') ? 'I decided: ' + exUnq(get('decision')).replace(/^I(?:'|’)?m /, 'I’m ') : '';
      var whyW = exLow(exUnq(get('why'))).replace(/^because\s+/i, '');
      summaryExtra.push(['The decision', dtype === 'two' ? (A && B ? A + ' or ' + B : '') : thing]);
    } else if (K === 'whatif') {
      var danger = get('danger'), survive = get('survive'), evid = get('evidence') || {};
      var likely = get('likely');
      unpick = [Q('what', 'What’s the thing you’re worried about?', 'Skydiving.', { hint: 'A word or two is plenty. It becomes the name of your plan.', ph: 'Skydiving, the launch, the interview…' }),
        G('danger', 'First, am I in actual danger right now?', [['no', 'No'], ['yes', 'Yes']])];
      if (danger === 'yes') unpick.push(N('Get yourself safe first.', 'Put this down and call 000 (Australia) or your local emergency number. Lifeline is there 24/7 on 13 11 14. This will still be here later.', 'care'));
      unpick.push(Q('worst', 'What’s the worst that could realistically happen?', 'Nobody signs up and I feel embarrassed.', { ph: 'The worst that could happen is…' }),
        G('survive', 'Would you survive it?', [['yes', 'Yes'], ['prob', 'Probably'], ['no', 'No']]));
      if (survive === 'yes' || survive === 'prob') unpick.push(N('Then your nervous system is treating discomfort as danger.', 'Those are not the same thing. You’ve survived every one of your worst days so far.', 'lime'));
      if (survive === 'no') {
        unpick.push(G('likely', 'How likely is it to actually happen?', [['very', 'Very likely'], ['could', 'It could happen'], ['unlikely', 'Pretty unlikely'], ['rare', 'Almost never']]));
        if (likely === 'unlikely' || likely === 'rare') unpick.push(N('So the thing your brain is bracing for probably won’t happen.', 'Your brain is preparing you for the worst, not the most likely. Notice that.', 'lime'));
        if (likely === 'very' || likely === 'could') unpick.push(N('That sounds really heavy.', 'Please don’t carry this one alone. Reach out to someone you trust, your GP or a mental health professional. Lifeline 13 11 14 and Beyond Blue 1300 22 4636 are there 24/7 in Australia.', 'care'));
      }
      unpick.push(G('evidence', 'What is this prediction based on? Tick all that apply.', [['facts', 'Facts'], ['past', 'A past experience'], ['assume', 'Assumptions'], ['story', 'A story my brain made up to protect me']], { multi: true }));
      if (evid.past || evid.assume || evid.story) unpick.push(N('Notice that.', 'Part of this is a story, not a fact. And a story can be rewritten.'));
      unpick.push(Q('protect', 'What’s your brain trying to protect you from?', 'Rejection, and looking silly.', { ph: 'It’s protecting me from…' }));
      var story = get('story');
      flip = [Q('best', 'What’s the best that could happen? Be a little delulu.', 'It sells out, people love it, and I finally believe I can do this.', { hint: 'Be optimistic. Be hopeful. It’s just as likely as the worst case.', ph: 'What if it all goes right and…' }),
        Q('bestFeel', 'How would that make you feel?', 'Proud, alive, and buzzing.', { ph: 'I’d feel…' }),
        Q('gain', 'What could you gain from doing it? Or how could it change your life?', 'Proof that I can do scary things. And I’d stop letting fear make my choices.', { ph: 'I could gain…' }),
        G('story', 'Which story will you feed?', [['good', 'The one where it goes right'], ['fear', 'Honestly, still the fear one']])];
      if (story === 'fear') flip.push(N('That’s okay, and honest.', 'Read your best case one more time, slowly. You don’t have to believe it yet. Just let it exist as a possibility.'));
      if (story === 'good') flip.push(N('Feed that one.', 'You can’t control what happens. You can control which story you feed.', 'lime'));
      flip.push({ isRewire: true });
      remind = txt('best') ? 'What if it all goes right and ' + exLow(exUnq(get('best'))).replace(/^what if (it all goes right and )?/i, '') + '?' : '';
    }

    // the reset: first where they are, what they were focused on and what their body was doing; then a suggestion for each (highlighted, changeable)
    var lc = function (x) { x = String(x || ''); return x.charAt(0).toLowerCase() + x.slice(1); };
    var OWN = ['own', '+ Add my own'];
    var find = function (list, k) { return list.filter(function (x) { return x[0] === k; })[0]; };
    var locK = get('reset.loc'), focK = get('reset.focus'), posK = get('reset.pos');
    var locOwn = exUnq(get('reset.locOwn')), focOwn = exUnq(get('reset.focusOwn')), posOwn = exUnq(get('reset.posOwn'));
    var loc = find(EX_LOC, locK), pos = find(EX_POS, posK);
    var still = pos ? !pos[2] : (posK === 'own' ? get('reset.posKind') !== 'moving' : true);
    var haveLoc = !!(loc || (locK === 'own' && locOwn)), haveFoc = !!(find(EX_FOCUS, focK) || (focK === 'own' && focOwn)), havePos = !!(pos || (posK === 'own' && posOwn && get('reset.posKind')));
    var ready = haveLoc && haveFoc && havePos;
    // the suggestions, and what they picked
    var goSug = loc ? loc[3] : (/outside|garden|yard|balcony|park|beach|walk/i.test(locOwn) ? 'cosy' : 'outside');
    var focSug = K === 'whatif' ? 'visualise' : (find(EX_FOCUS, focK) || [0, 0, 'green'])[2];
    var mvList = still ? EX_MOVE : EX_STILL, mvSug = still ? 'dance' : 'box';
    var goK = get('reset.go') || goSug, fToK = get('reset.focusTo') || focSug, mvK = get('reset.mv') || mvSug;
    var sugG = function (k, label, list, sug) {
      var g = G(k, label, list.map(function (x) { return [x[0], (x[0] === sug ? '★ ' : '') + x[1]]; }).concat([OWN]));
      var cur = get(k) || sug;
      g.opts.forEach(function (o, i) { var key = (list[i] || OWN)[0], on = key === cur; o.cls = on ? 'pick on' : 'pick'; o.pressed = on ? 'true' : 'false';
        o.pick = function () { put(k, key); }; });
      g.hint = 'The ★ is my suggestion. Tap another if it suits you better.'; g.hasHint = true;
      return g;
    };
    var goTo = goK === 'own' ? exUnq(get('reset.goOwn')) : (find(EX_GO, goK) || [])[2] || '';
    var focTo = fToK === 'own' ? exUnq(get('reset.focusToOwn')) : (find(EX_FOCUS_TO, fToK) || [])[2] || '';
    var mvTo = mvK === 'own' ? exUnq(get('reset.mvOwn')) : (find(mvList, mvK) || [])[2] || '';
    var from = loc ? loc[2] : locOwn;
    var resetParts = [];
    if (goTo) resetParts.push((from ? 'Go from ' + from + ' to ' : 'Go to ') + goTo.replace(/[.]$/, '') + '.');
    if (mvTo) resetParts.push(w6cap(mvTo).replace(/([^.!])$/, '$1.'));
    if (focTo) resetParts.push(('Then ' + lc(focTo)).replace(/([^.!])$/, '$1.'));
    var resetPlan = ready && resetParts.length ? resetParts.join(' ') + ' Give it 5 to 10 minutes, max. It completely resets your brain.' : '';
    var reset = [H('1', 'Where are you right now?', ''), G('reset.loc', '', EX_LOC.map(function (l) { return [l[0], l[1]]; }).concat([OWN]))];
    if (locK === 'own') reset.push(Q('reset.locOwn', 'Where are you?', '', { ph: 'I’m in…' }));
    reset.push(H('2', 'What were you focusing on when the overthinking started?', ''), G('reset.focus', '', EX_FOCUS.map(function (f) { return [f[0], f[1]]; }).concat([OWN])));
    if (focK === 'own') reset.push(Q('reset.focusOwn', 'What were you focusing on?', '', { ph: 'I was focused on…' }));
    reset.push(H('3', 'What’s your body doing?', 'Still needs to become moving, and moving needs to become still.'), G('reset.pos', '', EX_POS.map(function (x) { return [x[0], x[1]]; }).concat([OWN])));
    if (posK === 'own') reset.push(Q('reset.posOwn', 'What’s your body doing?', '', { ph: 'I’m…' }), G('reset.posKind', 'Is that still, or moving?', [['still', 'Still'], ['moving', 'Moving']]));
    if (ready) {
      reset.push(H('✦', 'Your reset', 'Here’s what I suggest. Does this feel like the right way to change your state right now? If not, tap something different or add your own.'),
        sugG('reset.go', 'Change your location: go to…', EX_GO, goSug));
      if (goK === 'own') reset.push(Q('reset.goOwn', 'Where will you go?', '', { ph: 'I’ll go to…' }));
      reset.push(sugG('reset.mv', still ? 'Change your physiology: you were still, so let’s get you moving' : 'Change your physiology: you were moving, so let’s get still', mvList, mvSug));
      if (mvK === 'own') reset.push(Q('reset.mvOwn', 'What will you do with your body?', '', { ph: 'I’ll…' }));
      reset.push(sugG('reset.focusTo', 'Change your focus: focus on…', EX_FOCUS_TO, focSug));
      if (fToK === 'own') reset.push(Q('reset.focusToOwn', 'What will you focus on?', '', { ph: 'I’ll focus on…' }));
      if (resetPlan) reset.push(N('Your reset', resetPlan, 'lime'));
    }
    // rumination ends with an anchoring version instead
    var ANCHOR = 'Stand up and close your eyes. Picture the event in your mind. Now grab it like a poster off a wall and crumple it up into a ball. Throw it behind you, into the past. Install a huge stop sign right behind you, and notice the crumpled-up bit of paper about 20 metres behind the sign. Turn around and walk forward into the future, leaving the paper where it belongs: in the past. Take 5 deep breaths. Then put on a song you love to sing or dance to, and celebrate yourself for exiting the rumination loop and moving forward lighter.';

    // the plan line
    var rem = exUnq(remind) || (real ? real.remindDef : '');
    var act = exLow(exUnq(s.action));
    var howCan = exUnq(get('howCan')).replace(/^…|^\.\.\./, '').replace(/^how can i\s*/i, '').replace(/\?$/, '');
    var cn = exUnq(get('cname')).replace(/^the\s+/i, ''), howWe = exUnq(get('howWe')).replace(/^how can we\s*/i, '').replace(/\?$/, '');
    var planDef = !real ? ''
      : K === 'loop' ? 'When I notice I’m going round and round in my head, I’ll change my state and get back into my body, visualise it all going right, and remind myself “' + w6m(rem) + '”' + (howCan ? '. All I need to do is work out how I can ' + w6m(howCan) : '') + (act ? (howCan ? ', and to do that I’ll ' : ', and then I’ll ') + w6m(act) : '') + '.'
      : K === 'assume' ? (function () {
          var who = exUnq(get('who')), beh = exLow(exUnq(get('behaviour'))).replace(/^(she|he|they|them|her|him)\s+/i, ''), w = get('want');
          var doIt = w === 'ask' ? 'ask them if that’s what they meant, to clear up the story I made in my head' : w === 'story' ? 'release the story and create one that’s more empowering' : 'either ask them what they meant, or release the story and create one that’s more empowering';
          return 'Next time ' + (who ? w6m(who) : 'someone') + (beh ? ' is ' + w6m(beh.replace(/^(is|are)\s+/i, '')) : ' does something that sets off the story') + ', I’ll ' + doIt + ', visualise it all going right, and choose to believe ' + (rem ? '“' + w6m(rem) + '”' : 'the kinder story') + '.';
        })()
      : K === 'whatif' ? (function () {
          var what = exLow(exUnq(get('what'))), bf = exLow(exUnq(get('bestFeel'))).replace(/^i(?:’|')?d feel\s+/i, ''), gn = exLow(exUnq(get('gain'))).replace(/^i could gain\s+/i, '');
          return 'When I notice my brain running the what ifs' + (what ? ' about ' + w6m(what) : '') + ', I’ll change my state and get back into my body, visualise it all going right, and remind myself “' + w6m(rem) + '”' + (bf ? ' I’d feel ' + w6m(bf) : '') + (gn ? (bf ? ', and' : ' And') + ' I could gain ' + w6m(gn) : '') + (act ? '. Then I’ll ' + w6m(act) : '') + '.';
        })()
      : K === 'critic' ? 'When I notice ' + (cn ? w6m(w6cap(cn)) : 'my inner critic') + ' being mean, I’ll say “Thanks' + (cn ? ' ' + w6cap(cn) : '') + ', next”, ' + (howWe ? 'ask “How can we ' + w6m(howWe) + '?”, ' : '') + 'visualise it all going right, and remind myself “' + w6m(rem) + '”' + (act ? ', then ' + w6m(act) : '') + '.'
      : 'When I notice ' + real.notice + ', I’ll change my state and get back into my body, ' + (K === 'replay' ? 'visualise myself walking forward, lighter' : 'visualise it all going right') + ', and remind myself “' + w6m(rem) + '”' + (K === 'decide' && whyW ? ', because ' + w6m(whyW) : '') + (act ? ', and then ' + w6m(act) : '') + '.';
    var planRich = t(s.planText) || planDef, planLine = w6plain(planRich);
    var tagDef = K === 'whatif' ? exUnq(get('what')) : K === 'decide' ? (get('dtype') === 'two' ? [exUnq(get('optA')), exUnq(get('optB'))].filter(Boolean).join(' or ') : exUnq(get('thing'))) : K === 'assume' ? exUnq(get('who')) : K === 'critic' ? exUnq(get('cname')) : '';
    if (!tagDef) tagDef = exTopic(s.dump) || exTopic((unpick.filter(function (b) { return b.isQ && w6t(b.value); })[0] || {}).value);
    var tag = get('tag') != null && w6t(get('tag')) ? exUnq(get('tag')) : w6cap(tagDef);
    self._plan = real ? planLine : ''; self._title = real ? real.t + (tag ? ' · ' + tag : '') : 'The Exit Plan'; self._has = !!real && !!(t(s.dump) || Object.keys(ans).some(function (k) { return k.indexOf(K + '.') === 0 && ans[k]; }));
    var nextK = get('reset.next'), nextWhat = exUnq(get('reset.nextWhat'));
    var nextB = [G('reset.next', K === 'replay' ? 'Once you’ve left it behind, what will you do next?' : 'When you come back from your reset, what will you do?', [['back', 'Get back to what I was doing'], ['new', 'Move on to something else']], { hint: 'By planning it now, you won’t be at risk of slipping straight back into the overthinking spiral when you come back. It’s also okay if this changes during your reset. A clearer mind might open you up to a better idea for what’s next.' })];
    if (nextK) nextB.push(Q('reset.nextWhat', nextK === 'back' ? 'What were you doing?' : 'What will you move on to?', nextK === 'back' ? 'Finishing the proposal.' : 'Cooking dinner.', { ph: 'I’ll…' }));
    var nextLine = nextK ? (nextK === 'back' ? 'get back to ' : 'move on to ') + (nextWhat ? lc(nextWhat).replace(/[.]$/, '') : (nextK === 'back' ? 'what I was doing' : 'something else')) : '';

    // help me pick
    var findExit = function () {
      var text = t(self.state.dump); if (!text) return;
      var fallback = function () { self.setState({ busy: '', guess: exGuess(text) }); };
      if (EX_CARE.test(text) || !self.ai || !self.ai.json) { fallback(); return; }
      self.setState({ busy: 'find' });
      var prompt = 'A client has brain dumped what is going on in their head. Pick which ONE overthinking loop it mostly is:\n' +
        'critic = mean inner critic, putting themselves down\nreplay = replaying or ruminating on something in the past\nassume = mind-reading, assuming what someone else thinks or feels about them\n' +
        'decide = indecision, should I or shouldn\'t I\nwhatif = worrying about the future, what ifs\nloop = general looping that is none of the above\n\nRules: choosing between options, researching or comparing for ages, or not knowing which one or whether to do something is decide. Check replay, assume, decide and whatif first. If none of those clearly fits and the language is aimed at themselves ("I\'m annoyed at myself for…", "why do I always…"), choose critic, not loop.\n\n' +
        'Their brain dump:\n"""' + text.slice(0, 3000) + '"""\n\nReply as JSON: {"route": one of critic|replay|assume|decide|whatif|loop, "quote": a short phrase copied exactly from their words that shows it (under 20 words), "why": one warm sentence to them as "you", in Sav\'s direct Australian voice, under 25 words, no diagnosis}';
      self.ai.json(prompt).then(function (j) {
        if (j && exRoute(j.route) && j.route !== 'help') self.setState({ busy: '', guess: { route: j.route, quote: String(j.quote || '').slice(0, 200), why: String(j.why || EX_WHY[j.route]) } });
        else fallback();
      }, fallback);
    };
    var g = s.guess && exRoute(s.guess.route) ? s.guess : null, gR = g ? exRoute(g.route) : null;
    var pickRoute = function (k) { self.setState({ route: k, planText: '' }); };

    // what goes in the Becoming Book
    var summary = [], add = function (l, v) { if (t(v)) summary.push({ label: l, text: t(v) }); };
    if (real) add(real.t, planLine);
    var full = [], addF = function (l, v) { if (t(v)) full.push({ label: l, text: t(v) }); };
    if (real) {
      addF('What was in my head', s.dump);
      summaryExtra.forEach(function (x) { addF(x[0], x[1]); });
      unpick.concat(flip).forEach(function (b) {
        if (b.isQ) addF(b.label, b.value);
        else if (b.isQuad) b.items.forEach(function (q) { addF(q.label, q.value); });
        else if (b.isG && b.label) { var on = b.opts.filter(function (o) { return o.pressed === 'true'; }).map(function (o) { return o.label; }); if (on.length) addF(b.label, on.join(', ')); }
      });
      addF('My tiny action', s.action); if (resetPlan && K !== 'replay') addF('My reset', resetPlan);
    }
    self._full = full;
    var blank = { run: null, savedAt: null, autoSaved: false, route: null, ans: {}, dump: '', action: '', planText: '', states: {}, way: null, seed: s.seed, stateDone: false, out: false, guess: null, thought: '', thinking: '', flipped: '', howCan: '', kind: null, dir: null, lens: null };
    var common = w6common(self, { slug: 'exit-overthinking', title: TITLE_FOR_SAVE, summary: summary, blank: blank, freshLabel: 'Start a fresh one' });
    var words = dumpAll ? dumpAll.split(/\s+/).length : 0;
    var filled = { pick: !!real, dump: words > 0, unpick: unpick.some(function (b) { return (b.isQ && t(b.value)) || (b.isG && b.opts.some(function (o) { return o.pressed === 'true'; })); }),
      state: !!(s.stateDone || ready), flip: flip.some(function (b) { return b.isQ && t(b.value); }), act: !!t(s.action) };
    var nums = w6numbers(K === 'decide' ? ['pick', 'unpick', 'flip', 'act', 'state'] : ['pick', 'dump', 'unpick', 'flip', 'act', 'state'], filled);

    return Object.assign(w6vals(self, EX_TEXT), common, {
      on: w6on(self, EX_TEXT), n: nums.n, done: nums.done,
      routes: EX_ROUTES.map(function (r) { var on = rk === r.k; return { e: r.e, t: r.t, s: r.s, q: r.q, cls: on ? 'w6-card on' : 'w6-card', pressed: on ? 'true' : 'false', pick: function () { pickRoute(r.k); } }; }),
      isHelp: rk === 'help', hasRoute: !!real,
      findExit: findExit, findLabel: s.busy === 'find' ? 'Finding your exit…' : (g ? '↻ Look again' : 'Find my exit'),
      hasGuess: !!(rk === 'help' && gR), guessTitle: gR ? gR.t : '', guessQuote: g ? exUnq(g.quote) : '', hasGuessQuote: !!(g && t(g.quote)), guessWhy: g ? g.why : '',
      takeGuess: function () { if (gR) { pickRoute(gR.k); setTimeout(function () { try { var el = document.querySelector('[data-tour="step2"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 60); } },
      otherExits: EX_ROUTES.filter(function (r) { return r.k !== 'help' && (!gR || r.k !== gR.k); }).map(function (r) { return { label: r.t, cls: 'chip', pressed: 'false', pick: function () { pickRoute(r.k); } }; }),
      dumpLead: real ? real.dumpLead : '', dumpPh: real ? real.dumpPh : '', dumpSub: real ? real.dumpSub : '',
      hasDump: words > 0, dumpCount: words > 0 ? words + (words === 1 ? ' word' : ' words') + ' out of your head and onto the page. Look at it from out here.' : '',
      care: EX_CARE.test([s.dump].concat(Object.keys(ans).map(function (k) { return typeof ans[k] === 'string' ? ans[k] : ''; })).join(' ')),
      unpickTitle: real ? real.unpickTitle : '', unpickSub: real ? real.unpickSub : '', unpickB: unpick,
      flipTitle: real ? real.flipTitle : '', flipSub: real ? real.flipSub : '', flipB: flip,
      resetB: reset, nextB: nextB, notDecide: K !== 'decide',
      bridgeText: K === 'decide' ? 'You’ve consciously made your decision. Now let’s lock it in where change really sticks: in your body and your unconscious mind. Your thinking has changed, so now we change how you feel, so the decision feels good all the way through, not just in your head.'
        : K === 'replay' ? 'You’ve consciously chosen to leave it in the past. Now let’s lock that in where change really sticks: in your body and your unconscious mind, so you don’t just think you’ve let it go, you feel it.'
        : 'You’ve consciously stepped out of the spiral. Now let’s lock it in where change really sticks: in your body and your unconscious mind. Changing your state tells your nervous system the loop is over, so you don’t just think differently, you feel differently.', isReplay: K === 'replay', notReplay: K !== 'replay', anchorText: ANCHOR, hasWall: K !== 'replay',
      stateTitle: K === 'replay' ? 'Anchor it: leave it in the past' : 'Change your state, change your life',
      promiseLabel: K === 'replay' ? 'I left it in the past' : 'I promise I’ll go and do it now',
      shuffle: function () { self.setState({ seed: (self.state.seed || 0) + 1 + Math.floor(Math.random() * 5) }); },
      vids: [[P.igUrl, 'Sav: get it out of your head'], [P.igUrl2, 'Sav: overthinking'], [P.tonyUrl || 'https://www.youtube.com/watch?v=oViDv_Afxb8', 'Tony Robbins: change your state']].filter(function (v) { return v[0]; }).map(function (v) { return { href: v[0], label: v[1] }; }),
      didState: function () { self.setState({ stateDone: true }); if (K === 'replay') common.celebrateFn('File closed!', 'Left in the past where it belongs. Off you go, lighter.'); else common.celebrateFn('Go! Off you go.', 'Do your reset, then ' + (nextLine || 'get on with your day') + ', without the overthinking.'); },
      isDecide: K === 'decide', tagVal: tag, onTag: function (e) { put('tag', e.target.value); }, planHead: '♥ My exit plan', planTitle: tag || (real ? real.t : ''),
      actLabel: K === 'decide' ? 'What’s one small thing you’ll do right now to start taking action on your decision?' : 'What’s one small thing you’ll do right now?',
      actHint: K === 'decide' ? 'Until you’ve actually actioned it, both options are still open, and you’re much more likely to slip back into indecision. Tap one to get the ball rolling, or write your own.' : 'Small counts. Tiny counts. This is how you go from thinking to doing.',
      actChips: ['Tell a friend about my decision', 'Tell my partner', 'Make the call', 'Send the email', 'Send the text', 'Book it in', 'Put a date in my calendar', 'Pay the deposit', 'Hit submit', 'Write down the first three steps', 'Set a reminder for tomorrow', 'Ask for a quote', 'Clear a space for it', 'Say no to the other option'].map(function (x) { var on = t(s.action) === x; return { label: x, cls: on ? 'chip on' : 'chip', pressed: on ? 'true' : 'false', pick: function () { self.setState({ action: on ? '' : x }); } }; }),
      tonyUrl: P.tonyUrl || 'https://www.youtube.com/watch?v=oViDv_Afxb8',
      download: K === 'replay' ? null : function () { self.wallpaper(planLine, self._title); }, wallLabel: s.busy === 'wall' ? 'Making it…' : '📱 Save as my lock screen',
      hasExport: !!s.exportUrl, exportUrl: s.exportUrl || '', closeExport: function () { self.setState({ exportUrl: null }); },
      actionPh: real ? real.actionPh : '', planLine: planLine, planSegs: w6segs(planRich), autoNote: s.autoSaved ? '✓ Saved to your Becoming Book' : 'This saves to your Becoming Book when you tap the button', planVal: planLine, cardTitle: real ? real.card : 'My way out',
      done_: function () { self.setState({ out: true }); w6autosave(self, 'exit-overthinking', self._title, planLine, true, self._full); common.celebrateFn('You’re out of the loop!', 'Same thought, different thinking, different outcome. That’s rewiring.'); }
    });
  }
}
