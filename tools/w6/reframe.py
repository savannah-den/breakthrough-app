"""The Reframe Generator: 14 ways to look at a stuck belief differently.
Sav's NLP Master Practitioner Sleight of Mouth patterns (16 patterns; 4+5 and 11+12 are paired, so 14 cards),
in plain language, plus Week 6 Lessons 6-8 (Language, Reframes / failure is feedback, Duality)."""
from common import *

SLUG, KEY = 'reframe-generator', 'reframe-generator-v1'

ICON = icon('rf0', '<rect x="20" y="34" width="44" height="54" rx="8" fill="#EDE3DF" stroke="#4E0C08" stroke-width="2.4" transform="rotate(-10 42 61)"></rect>'
                   '<rect x="52" y="28" width="44" height="54" rx="8" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2.4" transform="rotate(8 74 55)"></rect>'
                   '<path d="M40 100 q22 14 44 0" fill="none" stroke="#D3302B" stroke-width="3" stroke-linecap="round"></path><path d="M78 96 l7 4 -7 5" fill="none" stroke="#D3302B" stroke-width="3" stroke-linecap="round"></path>', 'Reframe Generator icon')

FIGS = [
    figure(1, 'The belief', '<rect x="34" y="50" width="132" height="60" rx="14" fill="#EDE3DF" stroke="#4E0C08" stroke-width="2.4"></rect>'
           '<text x="100" y="86" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="18" fill="#4E0C08">change is scary</text>'
           '<path d="M60 130 h80" stroke="#4E0C08" stroke-width="2" stroke-dasharray="4 6"></path>',
           'Write the belief you can’t shift,', 'A grey card with a stuck belief on it', 'rf1', 11),
    figure(2, 'The frame', '<rect x="40" y="40" width="120" height="100" rx="6" fill="none" stroke="#D3302B" stroke-width="5"></rect>'
           '<rect x="62" y="62" width="76" height="56" rx="6" fill="#FBE6FC" stroke="#4E0C08" stroke-width="2"></rect>'
           '<path class="w6-bob" d="M30 30 l14 14 M170 30 l-14 14 M30 150 l14 -14 M170 150 l-14 -14" stroke="#4E0C08" stroke-width="2.6" stroke-linecap="round"></path>',
           'change the frame around it,', 'A picture frame being resized', 'rf2', 23),
    figure(3, 'Spin it', '<circle cx="100" cy="92" r="58" fill="#FFF4EE" stroke="#4E0C08" stroke-width="2.4"></circle>'
           '<path d="M100 34 v116 M42 92 h116 M59 51 l82 82 M141 51 l-82 82" stroke="#E6C3E8" stroke-width="2"></path>'
           '<path class="w6-bob" d="M100 92 L132 60" stroke="#D3302B" stroke-width="5" stroke-linecap="round"></path><circle cx="100" cy="92" r="7" fill="#4E0C08"></circle>',
           'try new angles until one lands,', 'A spinner with many angles', 'rf3', 37),
    figure(4, 'New meaning', '<rect x="34" y="50" width="132" height="60" rx="14" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2.4"></rect>'
           '<text x="100" y="86" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="17" fill="#4E0C08">change is growth</text>'
           '<path class="w6-tw" d="M160 30 l4 9 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#F4C2F7" stroke="#4E0C08" stroke-width="1.8"></path>',
           'and choose a meaning that serves you.', 'A bright card with a new meaning on it', 'rf4', 51),
]

CSS = r"""
.rf-ans{width:100%;box-sizing:border-box;min-height:64px;padding:10px 12px;border-radius:14px;border:1.5px solid #EDE3DF;background:#FFFFFF;font:inherit;font-size:15px;line-height:1.5;color:#1F1412;resize:vertical}
.rf-ans:focus{outline:2px solid #F4C2F7;border-color:#E890EC}
.rf-my{display:block;margin-top:6px;font-size:14px;color:#4E0C08}
.rf-lb{display:flex;flex-direction:column;gap:8px;padding:16px 18px;border-radius:18px;background:#FBE6FC}
.rf-lb b{font-size:16px}
.rf-prove{font-family:'Playfair Display',Georgia,serif;font-style:italic;font-size:18px;color:#4E0C08;margin-top:4px}
.rf-hunt-t{margin:0;font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:clamp(22px,4vw,30px);line-height:1.15;color:#4E0C08;text-align:center}
.rf-lb .bt-hunt-q{margin-top:4px}
.rf-have{display:flex;flex-direction:column;gap:4px;padding:10px 14px;border-radius:14px;background:#FFFFFF}
.rf-hv{font-size:14px;line-height:1.45;color:#463A38}
.rf-pin{width:100%;box-sizing:border-box}
.rf-lb > span:not(.hand){font-size:14.5px;line-height:1.55;color:#463A38}
.rf-more{display:flex;flex-direction:column;gap:8px}
.rf-mgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.rf-res{display:flex;flex-direction:column;gap:4px;padding:14px 16px;border-radius:18px;background:#FFFFFF;border:1.5px solid #EDE3DF;color:#1F1412!important;text-decoration:none!important}
.rf-res:hover{border-color:#1F1412}
.rf-res b{font-family:'Playfair Display',Georgia,serif;font-size:18px}
.rf-res span{font-size:13.5px;line-height:1.45;color:#6A5A57}
.rf-kind{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px 14px;border-radius:18px;background:#FFF4EE}
.rf-kind b{font-size:14px}
.rf-list{display:flex;flex-direction:column;gap:14px}
.rf-card{display:flex;flex-direction:column;gap:12px;padding:20px 18px;border-radius:24px;background:#FFFFFF;border:2px solid #4E0C08;box-shadow:5px 5px 0 #F4C2F7;animation:wiIn .35s ease}
.rf-card.on{background:#F8FCD6;box-shadow:5px 5px 0 #F1F9A6}
@keyframes wiIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.rf-style{align-self:flex-start;padding:4px 12px;border-radius:999px;background:#FBE6FC;font-family:'Patrick Hand SC',cursive;letter-spacing:.05em;font-size:15px;color:#4E0C08}
.rf-text{font-family:'Playfair Display',Georgia,serif;font-size:clamp(19px,3.4vw,22px);line-height:1.4;color:#1F1412}
.rf-heart{align-self:flex-start}
.rf-nav{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.rf-mine{display:flex;flex-direction:column;gap:10px}
.rf-pick{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-radius:18px;border:1.5px solid #EDE3DF;background:#FFFFFF;text-align:left;font:inherit;color:#1F1412;cursor:pointer}
.rf-pick.on{background:#F1F9A6;border-color:#1F1412;box-shadow:0 0 0 3px #FFFFFF,0 0 0 5px #1F1412}
.rf-pick.on .radio{border-color:#1F1412}.rf-pick.on .radio span{background:#1F1412}
.rf-pick small{display:block;font-family:'Patrick Hand SC',cursive;letter-spacing:.05em;font-size:14px;color:#A8231F}
@media (prefers-reduced-motion: reduce){.rf-card{animation:none}}
"""

BODY = f"""<div class="wf-root">
<div class="orb" aria-hidden="true"></div>
{CELEBRATE}
<div style="position: relative; max-width: 860px; margin: 0 auto; padding: 24px 16px 80px; box-sizing: border-box; display: flex; flex-direction: column; gap: 32px">
{header(ICON, 'The Reframe Generator', 'Change the frame, change the meaning.', 'For when something’s got you stuck and you can’t see it any other way. Pop the belief in and get a handful of new angles made for it, until one glitches your brain in the best way.', FIGS)}
{intro('When to use this', [
    'The meaning of anything comes from the frame you see it through. Change the frame and you change the meaning. Change the meaning and you change how you feel and what you do next. Life is a giant meaning-making machine, so why not write yourself an epic adventure instead of a tragic drama?',
    'Reframing isn’t pretending everything’s fine. You get to feel the feelings first. Two things can be true at once: this is s**t, <i>and</i> there’s something here for me. Reframe once you’ve felt it, so the meaning works for you moving forward.'
], ['<b>You’re stuck on a belief</b> like “I can’t make money”, “I’m too much” or “change is scary”.',
    '<b>Something happened</b> and the meaning you’ve given it is dragging you down.',
    '<b>You’re playing it small</b> because you’re scared of failing.'])}

{step('belief', 'What’s the belief?', '''<p class="w6-sub">Write it exactly how it sounds in your head. Or tap an example to see how it works.</p>
''' + chips('examples', 7) + '''
<label class="whatwrap"><span class="whatlead">The belief…</span><textarea class="whatif" value="{{belief}}" onChange="{{on.belief}}" placeholder="…I can’t make heaps of money."></textarea></label>
<sc-if value="{{hasBelief}}" hint-placeholder-val="{{ false }}"><div class="rf-kind"><b>Sounds like:</b><sc-for list="{{kindChips}}" as="o" hint-placeholder-count="8"><button class="{{o.cls}}" aria-pressed="{{o.pressed}}" onClick="{{o.pick}}">{{o.label}}</button></sc-for></div></sc-if>
<sc-if value="{{hasLang}}" hint-placeholder-val="{{ false }}"><div class="w6-lang"><span class="hand" style="font-size: 16px; color: #A8231F">Notice your language</span><sc-for list="{{lang}}" as="l" hint-placeholder-count="2"><div class="w6-li"><b>{{l.word}}</b><span>{{l.tip}}</span></div></sc-for></div></sc-if>
<sc-if value="{{hasBelief}}" hint-placeholder-val="{{ false }}"><div class="q"><span class="qtext">Is this thought toward or away from your goal?</span><div class="w6-row"><sc-for list="{{dirChips}}" as="o" hint-placeholder-count="2"><button class="{{o.cls}}" aria-pressed="{{o.pressed}}" onClick="{{o.pick}}">{{o.label}}</button></sc-for></div></div>
<div class="q"><span class="qtext">Is it limiting thinking, or expansive thinking?</span><div class="w6-row"><sc-for list="{{kindTChips}}" as="o" hint-placeholder-count="2"><button class="{{o.cls}}" aria-pressed="{{o.pressed}}" onClick="{{o.pick}}">{{o.label}}</button></sc-for></div></div>
<sc-if value="{{wantChange}}" hint-placeholder-val="{{ false }}"><div class="pill-note"><span style="font-weight: 600">Great awareness.</span><span style="font-size: 14px; color: #463A38">It would serve you to change the way you think about this, wouldn’t it? Let’s find you a new way of seeing it.</span></div></sc-if>
<sc-if value="{{keepIt}}" hint-placeholder-val="{{ false }}"><div class="pill-note" style="background: #F7FBD3"><span style="font-weight: 600">Okay, great. So does it need fixing then?</span><span style="font-size: 14px; color: #463A38">If it’s already moving you toward what you want, keep it, and give your brain some proof it’s true. If something still feels off, carry on below.</span></div></sc-if></sc-if>''', tour='step1')}

{step('spin', 'Try these on', '''<p class="w6-sub">Picked for your belief. Read each one slowly and answer it if you can. Notice which one makes your brain go “huh”. That glitch is the point. Anything you answer, or tap ♥ on, goes into your Becoming Book.</p>
<sc-if value="{{noBelief}}" hint-placeholder-val="{{ false }}"><span class="w6-sub">Write your belief above and your reframes will show up here.</span></sc-if>
<div class="rf-list" aria-live="polite"><sc-for list="{{cards}}" as="c" hint-placeholder-count="4"><div class="{{c.cls}}"><span class="rf-style">{{c.style}}</span><span class="rf-text">{{c.text}}</span><textarea class="rf-ans" value="{{c.answer}}" onChange="{{c.onAnswer}}" placeholder="My answer…"></textarea><button class="{{c.btnCls}}" aria-pressed="{{c.pressed}}" onClick="{{c.toggle}}">{{c.btn}}</button></div></sc-for></div>
<sc-if value="{{hasMore}}" hint-placeholder-val="{{ true }}"><div class="rf-nav"><button class="primary" onClick="{{more}}">Show me different angles</button><span class="w6-sub">{{countLabel}}</span></div></sc-if>''', tour='spin')}

{step('land', 'What you choose to believe', '''<p class="w6-sub">Put it in your own words. What did you learn, and what do you choose to believe now that will actually serve you?</p>
''' + field('What I learnt, and what I choose to believe now', 'meaning', 'In my own words…', cls='line') + '''
''' + callout('<b>Both things get to be true.</b> You can still feel the old feeling and choose the new meaning. One doesn’t cancel the other out. The only question is: is it toward the person you’re becoming, or away?') + '''
''' + field('Your first step: one thing you’ll do differently because of it', 'action', 'Small counts. Tiny counts.', cls='line') + field('Is there anything still stopping you from doing it, or from letting the old belief go?', 'stopping', 'e.g. I still don’t really feel good enough.', cls='line') + '''
<sc-if value="{{hasLB}}" hint-placeholder-val="{{ false }}"><div class="rf-lb"><span class="hand" style="font-size: 16px; color: #A8231F">Something came up</span><b>{{lbTitle}}</b><span>{{lbText}}</span>
<span class="rf-prove">Let’s prove to your brain that it’s not true.</span>
<h3 class="rf-hunt-t">{{huntTitle}}</h3>
<sc-if value="{{lbHasRecent}}" hint-placeholder-val="{{ false }}"><span class="w6-sub">{{lbHaveLabel}}</span></sc-if>
<div class="bt-hunt-q"><p class="bt-hunt-s">{{huntLead}}</p><p class="bt-hunt-exk">Examples</p>
<ul class="bt-hunt-ex" aria-label="Examples, tiny to huge"><sc-for list="{{huntEx}}" as="x" hint-placeholder-count="3"><li class="{{x.cls}}"><span class="bt-hunt-star"><svg viewBox="0 0 24 24" width="{{x.size}}" height="{{x.size}}" aria-hidden="true"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.1 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"></path></svg></span><span class="sz">{{x.sz}}</span><span>{{x.t}}</span></li></sc-for></ul>
<sc-if value="{{hasAdded}}" hint-placeholder-val="{{ false }}"><ul class="bt-hunt-list"><sc-for list="{{added}}" as="x" hint-placeholder-count="1"><li><span class="bt-hunt-li" aria-hidden="true">{{huntArt}}</span><span class="bt-hunt-lt">{{x.t}}</span></li></sc-for></ul></sc-if>
<div class="bt-hunt-rows"><sc-for list="{{lbIns}}" as="x" hint-placeholder-count="2"><div class="{{x.cls}}"><input class="bt-in bt-hunt-in" value="{{x.v}}" onChange="{{x.on}}" placeholder="{{x.ph}}"><button class="bt-btn lime bt-hunt-addb" onClick="{{x.add}}">Add</button></div></sc-for></div>
</div></div></sc-if>
<sc-if value="{{hasMoreRes}}" hint-placeholder-val="{{ false }}"><div class="rf-more"><span class="hand" style="font-size: 16px; color: #A8231F">More support for this</span><div class="rf-mgrid"><sc-for list="{{moreRes}}" as="r" hint-placeholder-count="3"><a class="rf-res" href="{{r.href}}"><b>{{r.t}} →</b><span>{{r.why}}</span></a></sc-for></div></div></sc-if>
<button class="primary" style="align-self: flex-start" onClick="{{landIt}}">This is my new meaning</button>''')}

{save_section(SLUG, 'Keep it', 'Save your reframe', 'When the old belief shows up again, come back and read your new meaning.', 'The Reframe Generator', 'My new meaning', 'Reframe something new')}
</div>
</div>
"""

JS = r"""
var RF_KEY = 'reframe-generator-v1';
var RF_TEXT = ['belief', 'meaning', 'action', 'stopping'];
var RF_SAVED = RF_TEXT.concat(['dir', 'tkind', 'proofAdded', 'bust', 'busted', 'kindPick', 'page', 'loved', 'answers', 'chosen', 'landed', 'run', 'savedAt']);
var RF_EXAMPLES = ['I can’t make heaps of money', 'I’m too much', 'I always mess things up', 'Business is hard', 'Supermarkets overwhelm me', 'People think I’m annoying', 'I should be further ahead'];
var RF_SWAP = { hard: 'unfamiliar, or a stretch', scary: 'new, or exciting', 'too much': 'full of life', lazy: 'tired, or recharging', stupid: 'still learning', failure: 'feedback', 'a failure': 'someone who’s learning', overwhelming: 'a lot at once', overwhelmed: 'taking in a lot at once', stubborn: 'persistent', 'too sensitive': 'perceptive', sensitive: 'perceptive', difficult: 'clear on what I need', weird: 'original', selfish: 'looking after myself', boring: 'calm', impossible: 'not yet', anxious: 'switched on', dramatic: 'expressive', 'not good enough': 'still growing', broken: 'wired differently', 'bad with money': 'still learning money', 'behind': 'on my own timeline', annoying: 'enthusiastic', 'too loud': 'full of energy', 'too emotional': 'deeply feeling', messy: 'creative', useless: 'out of practice', unlovable: 'not yet loved the way I need' };
// the kinds of belief, how to spot them, and the angles that suit each one (built from Sav's Sleight of Mouth notes, in plain English, always to "you")
var RF_KINDS = [
  ['cant', 'I can’t…', /^i\s+(?:can(?:'|’)?t|cannot|can not|am not able to|(?:'|’)m not able to|will never be able to|could never|won(?:'|’)?t ever|don(?:'|’)?t know how to)\s+(.+)$/i],
  ['freq', 'I always / never…', /^i\s+(always|never)\s+(.+)$/i],
  ['am', 'I’m…', /^i(?:\s+am|(?:'|’)?m)\s+(?:so\s+|just\s+|really\s+)?(.+)$/i],
  ['should', 'I should…', /^i\s+(should(?:n(?:'|’)?t)?|have to|must|need to|ought to)\s+(.+)$/i],
  ['others', 'Other people…', /^(people|everyone|everybody|nobody|no one|they|others|my \w+|he|she)\s+(.+)$/i],
  ['cause', 'This makes me…', /^(.+?)\s+(makes? me(?: feel)?|stress(?:es)? me(?: out)?|overwhelms? me|scares? me|drains? me|triggers? me|upsets? me|annoys? me)\s*(.*)$/i],
  ['means', 'This is…', /^(.+?)\s+(?:is|are|means|feels)\s+(?:so\s+|too\s+|really\s+|just\s+)?(.+)$/i],
  ['other', 'Something else', /^(.+)$/]
];
var RF_ANGLES = {
  cant: [
    ['Can’t, or not yet?', 'What if it’s not that you can’t, it’s that you haven’t worked out how yet? Every single thing you can do now was a “can’t” once.'],
    ['How can I?', 'Swap “I can’t” for “How can I?”. If you knew {Xing} was possible for you, what would your very first step be?'],
    ['Someone already has', 'Is there anyone, anywhere, who’s {Xing}? If one person can, it’s possible. So the question isn’t if, it’s how.'],
    ['Whose voice is it?', 'Who first taught you that you can’t {X}? Is that the truth, or someone else’s map of the world you picked up along the way?'],
    ['What’s it protecting?', 'What does believing you can’t {X} protect you from? Disappointment? Being seen trying? What would you have to face if you could?'],
    ['Fast-forward', 'If you keep believing you can’t {X}, where are you in five years? Now picture five years of believing you can. Which one do you want?'],
    ['Get specific', 'Which part of {Xing} feels impossible? The first step, the skills, or believing you deserve it? Shrink it down to just that one piece.'],
    ['Turn it on itself', 'Can you know for sure you can’t {X} before you’ve tried every single way? That’s a pretty big claim to make with no proof.'],
    ['Tell it as a story', 'A toddler falls over hundreds of times before they walk, and nobody says “they just can’t walk”. They say “not yet”.'],
    ['Failure is feedback', 'What if every time it hasn’t worked so far was just feedback, showing you what to try next?']
  ],
  freq: [
    ['Find the exception', '{Freq}? Every single time, with everything? Think of just one time it went differently. One exception cracks the whole thing open.'],
    ['Swap the word', 'Say it again with “sometimes” instead of “{freq}”. How does that land in your body?'],
    ['Get specific', 'When exactly? With what, with who, on what kind of day? It’s probably a lot more specific than “{freq}”.'],
    ['Collect the proof', 'Your brain finds what you ask it to look for. What if you went looking for proof of the opposite this week?'],
    ['Failure is feedback', 'What if every time it went wrong was feedback, not proof? What has each one taught you?'],
    ['Whose voice is it?', 'Who used to say you {freq} {X}? Is that really your voice, or one you borrowed?'],
    ['Fast-forward', 'In ten years, will these moments be what you remember, or who you became while you learned?']
  ],
  am: [
    ['Who says?', 'Who first told you that you’re {Y}? Is their opinion the truth, or just how it looked from where they were standing?'],
    ['Swap the word', '{SWAPLINE}'],
    ['Find the exception', 'Are you {Y} all the time, with everyone, everywhere? When aren’t you? Who sees you differently?'],
    ['Not who you are', 'Is “{Y}” who you are, or something you do sometimes? You are not your behaviours, and behaviours can change.'],
    ['Where is it a strength?', 'In what situation would the part of you that you call “{Y}” be exactly what’s needed? Who would love that about you?'],
    ['Compared to who?', '{Ycap} compared to who? By whose rules? Maybe you’ve been measuring yourself with the wrong ruler.'],
    ['Both get to be true', 'You might feel {Y} sometimes, and you’re also so much more than that. Both get to be true at once.'],
    ['What’s it costing you?', 'What has believing you’re {Y} cost you so far? What would you do this week if you stopped believing it?']
  ],
  should: [
    ['Says who?', 'Says who? Whose rule is “{B}”, and does it actually serve you?'],
    ['Should or could?', 'Try “could” instead of “{verb}”: “I could {Xi}”. Now it’s a choice, not a weight. Do you actually want to?'],
    ['What do you want?', 'Forget “should” for a second. What do you actually want here, and why?'],
    ['What’s underneath?', 'What are you scared would happen if you let this “{verb}” go? Is that actually true?'],
    ['Both get to be true', 'You can want more for yourself and also be doing the best you can with what you’ve got right now.'],
    ['Zoom out', 'Ahead or behind compared to who? You’re on your own timeline, and you’re exactly where you need to be to learn what’s next.']
  ],
  others: [
    ['How do you know?', 'How do you actually know {B}? Did they say it, or is it a story your brain filled in?'],
    ['Find the exception', '{WHOEX}'],
    ['It’s a mirror', 'Perception is projection. Could this be your own inner critic, reflected back at you?'],
    ['Their map, not yours', 'Even if some people do, that’s their map of the world, built from their own stuff. It says more about them than about you.'],
    ['What would you do?', 'If you knew for sure that wasn’t true, what would you do differently tomorrow?'],
    ['Find your people', 'If some people feel that way, they might just not be your people. Who are?']
  ],
  cause: [
    ['Cause or effect?', 'Does {X} make you {Y}, or is it what you’re telling yourself about {X}? Someone else could walk into the same moment and feel totally different.'],
    ['Find the exception', 'Has there ever been a time you were around {X} and didn’t feel {Y}? What was different?'],
    ['Change your state first', 'How could you change your state before you face {X}, so a calmer version of you walks in?'],
    ['How can I?', 'How could you make {X} easier? Headphones, a plan, a different time, someone with you, a reward after?'],
    ['It’s a mirror', 'What’s going on inside you that {X} is reflecting back? Sort that, and {X} loses its grip.'],
    ['Get specific', 'Which part of {X}, exactly? The noise, the people, the not knowing? Look at just that piece.']
  ],
  means: [
    ['Swap the word', '{SWAPLINE}'],
    ['Whose map is this?', 'Is {X} {Y} for everyone? Some people see {X} totally differently. What do they know that you haven’t found yet?'],
    ['Find the exception', 'Was there ever a time {X} wasn’t {Y}? Even once?'],
    ['What matters more?', 'If what you want most is on the other side of {X}, is “{Y}” really the problem, or just the cost of entry?'],
    ['Get specific', 'Which part of {X} is {Y}, exactly? Look at just that one piece.'],
    ['Tell it as a story', 'Muscles only grow when they’re worked. What if {X} feeling {Y} is just the workout?'],
    ['Turn it on itself', 'Is believing {X} is {Y} making it feel even more {Y}?'],
    ['Fast-forward', 'In ten years, will {X} being {Y} be what you remember, or who you became because you did it anyway?']
  ],
  other: [
    ['What else could it mean?', 'If you had to come up with three other meanings for this, what would they be?'],
    ['Find the exception', 'Is that true every single time? Find one time it wasn’t.'],
    ['For what purpose?', 'For what purpose are you holding onto this? What does it get you?'],
    ['Both get to be true', 'This can feel true and something else can be true too. What else is also true?']
  ]
};
var RF_EXTRA = [
  ['Future you', 'What would the person you’re becoming say about this? Say it to yourself in their voice.'],
  ['Fast-forward', 'In ten years, looking back, how much will this matter? What will you be glad you did?'],
  ['Failure is feedback', 'What if this is just feedback, showing you what to do next?'],
  ['What would you tell a friend?', 'If your best friend said this about themselves, what would you tell them?']
];
var RF_BLANK = { dir: null, tkind: null, proofAdded: [], bust: {}, busted: 0, belief: '', kindPick: null, page: 0, loved: {}, answers: {}, chosen: null, meaning: '', action: '', stopping: '', landed: false, run: null, savedAt: null, autoSaved: false };
// old limiting beliefs that often hide in an answer: [what to look for, the belief, how to say it back]
var RF_LB = [
  [/\b(?:not|don(?:'|’)?t (?:really |even )?feel|never feel|never) (?:\w+ )?(good|clever|smart|pretty|thin|strong|qualified|experienced|worthy|capable) enough\b/i, null, null],
  [/\bnot enough\b/i, 'I’m not enough', 'you’re not enough'],
  [/\b(don(?:'|’)?t|do not) deserve\b|\bunworthy\b|\bnot worthy\b/i, 'I don’t deserve it', 'you don’t deserve it'],
  [/\btoo much\b/i, 'I’m too much', 'you’re too much'],
  [/\b(a )?failure\b|\bfail(ing|ed)?\b/i, 'I always fail', 'you always fail'],
  [/\bmess(ing)? (it|things|everything) up\b/i, 'I always mess things up', 'you always mess things up'],
  [/\blazy\b/i, 'I’m lazy', 'you’re lazy'],
  [/\bstupid\b|\bdumb\b|\bthick\b/i, 'I’m not smart enough', 'you’re not smart enough'],
  [/\bunlovable\b|\bnobody (loves|likes) me\b|\bno one (loves|likes) me\b/i, 'I’m unlovable', 'you’re unlovable'],
  [/\b(a )?burden\b|\bannoying\b/i, 'I’m a burden', 'you’re a burden'],
  [/\bcan(?:'|’)?t trust myself\b/i, 'I can’t trust myself', 'you can’t trust yourself'],
  [/\bnot capable\b|\bincapable\b|\bcan(?:'|’)?t do (it|this|anything)\b/i, 'I’m not capable', 'you’re not capable'],
  [/\b(bad|not good|hopeless) (with|at) money\b|\bcan(?:'|’)?t make (heaps of |good |real )?money\b/i, 'I’m not good with money', 'you’re not good with money']
];
function rfFindLB(text) {
  var out = []; text = String(text || '');
  RF_LB.forEach(function (x) {
    var m = text.match(x[0]); if (!m) return;
    var b = x[1] || 'I’m not ' + m[1].toLowerCase() + ' enough', said = x[2] || 'you’re not ' + m[1].toLowerCase() + ' enough';
    if (!out.some(function (o) { return o.b === b; })) out.push({ b: b, said: said });
  });
  return out.slice(0, 2);
}
// other resources that help, picked from what they wrote
var RF_RES = [
  [/what if|scared|afraid|worr|anxious|nervous|terrif|panic/i, 'what-if-workout.html', 'The What If Workout', 'For when your brain is predicting the worst about what’s coming.'],
  [/overthink|can(?:'|’)?t stop thinking|going round|loop|replay|should i|can(?:'|’)?t decide|they think|annoyed (with|at) me|hate me|critic|mean to myself/i, 'exit-overthinking.html', 'The Exit Plan', 'For when you’re stuck in a loop in your head.'],
  [/keep (doing|avoiding)|avoid|procrastinat|put(ting)? (it )?off|can(?:'|’)?t stop (eating|scrolling|buying)/i, 'for-what-purpose.html', 'For What Purpose?', 'For a pattern you keep doing, or keep avoiding.'],
  [/\b(sad|angry|guilty|guilt|ashamed|shame|hurt|grief|cry|crying|furious|heartbroken)\b/i, 'emotional-blueprint.html?tab=process&from=reframe-generator', 'Emotional Blueprint', 'For a feeling that needs to move through your body first.']
];

function rfParse(belief, force) {
  var b = String(belief || '').trim().replace(/[.!?]+$/, '').replace(/^(?:i\s+(?:think|feel like|believe|guess|know)\s+(?:that\s+)?)/i, '');
  var kinds = force ? RF_KINDS.filter(function (k) { return k[0] === force; }).concat([RF_KINDS[RF_KINDS.length - 1]]) : RF_KINDS;
  for (var i = 0; i < kinds.length; i++) {
    var k = kinds[i], m = b.match(k[2]); if (!m) continue;
    var p = { kind: k[0], B: w6you(b) };
    var low = function (x) { return /^[A-Z][a-z]/.test(x || '') ? x.charAt(0).toLowerCase() + x.slice(1) : x; };
    if (k[0] === 'cant') { p.X = w6you(m[1]); }
    else if (k[0] === 'freq') { p.freq = m[1].toLowerCase(); p.X = w6you(m[2]); }
    else if (k[0] === 'am') { p.Y = w6you(m[1]); }
    else if (k[0] === 'should') { p.verb = m[1].toLowerCase(); p.Xi = m[2]; p.X = w6you(m[2]); }
    else if (k[0] === 'others') { p.who = m[1]; }
    else if (k[0] === 'cause') { p.X = low(w6you(m[1])); p.Y = w6you(m[3] || { overwhelm: 'overwhelmed', stress: 'stressed', scare: 'scared', drain: 'drained', trigger: 'triggered', upset: 'upset', annoy: 'annoyed' }[(m[2].match(/^(overwhelm|stress|scare|drain|trigger|upset|annoy)/i) || [''])[0].toLowerCase()] || 'that way'); }
    else if (k[0] === 'means') { p.X = low(w6you(m[1])); p.Y = w6you(m[2]); }
    return p;
  }
  return { kind: 'other', B: w6you(b) };
}
function rfFill(str, p) {
  var Y = p.Y || '', swap = RF_SWAP[Y.toLowerCase()] || RF_SWAP[Y.toLowerCase().replace(/^(too|so|really|very)\s+/, '')];
  var swapLine = swap ? 'What if “' + Y + '” is actually “' + swap + '”? Same you, very different story.' : 'What’s a kinder word for “' + Y + '” that still feels true? Say the sentence again with that word in it.';
  if (p.kind === 'means' && swap) swapLine = 'What if ' + p.X + ' isn’t ' + Y + ', it’s ' + swap + '? Those are very different things.';
  var nob = /^(nobody|no one)$/i.test(p.who || ''), whoEx = nob ? w6cap(p.who) + '? Not one single person, ever? Name one person who does.' : w6cap(p.who || 'Everyone') + '? Every single one of them? Name one who doesn’t.';
  var out = str.replace('{WHOEX}', whoEx).replace('{SWAPLINE}', swapLine).replace(/\{Xing\}/g, w6ing(p.X || '')).replace(/\{Xi\}/g, p.Xi || '').replace(/\{X\}/g, p.X || '')
    .replace(/\{Ycap\}/g, w6cap(Y)).replace(/\{Y\}/g, Y).replace(/\{B\}/g, p.B || '').replace(/\{Freq\}/g, w6cap(p.freq || '')).replace(/\{freq\}/g, p.freq || '')
    .replace(/\{verb\}/g, p.verb || 'should').replace(/\{Who\}/g, w6cap(p.who || 'Everyone'));
  return w6cap(out);
}

class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = Object.assign({}, JSON.parse(JSON.stringify(RF_BLANK)), { introOpen: w6intro(this, 'bt-intro-reframe'), celebrate: null, copied: '', confirmClear: false });
  }
  componentDidMount() { w6load(this, RF_KEY); }
  componentDidUpdate() { w6store(this, RF_KEY, RF_SAVED); w6autotick(this, 'reframe-generator', this._has, !!this.state.landed); }
  renderVals() {
    var self = this, s = this.state, t = w6t;
    var has = !!t(s.belief), p = rfParse(s.belief, s.kindPick);
    // the angles that suit this belief, with a "find the exception" up front when they've said always / never / everyone
    var list = (RF_ANGLES[p.kind] || RF_ANGLES.other).slice();
    if (p.kind !== 'freq' && /\b(always|never|everyone|everybody|no ?one|nobody|every time)\b/i.test(s.belief || '')) list.unshift(['Find the exception', 'Always? Never? Everyone? Words like that leave no room. Find just one time it wasn’t true, and the whole belief cracks open.']);
    RF_EXTRA.forEach(function (e) { if (!list.some(function (x) { return x[0] === e[0]; })) list.push(e); });
    var cards = list.map(function (a, i) { return { id: p.kind + ':' + a[0], style: a[0], text: rfFill(a[1], p) }; });
    var per = 4, pages = Math.max(1, Math.ceil(cards.length / per)), pg = (s.page || 0) % pages;
    var shown = has ? cards.slice(pg * per, pg * per + per) : [];
    var loved = s.loved || {};
    var answers = s.answers || {};
    // saved = anything they tapped ♥ on, or answered
    var lovedList = Object.keys(loved).map(function (k) { return Object.assign({}, loved[k], { a: (answers[k] || {}).a || '' }); });
    Object.keys(answers).forEach(function (k) { if (!loved[k] && t(answers[k].a)) lovedList.push(answers[k]); });
    lovedList = lovedList.filter(function (x) { return !x.b || x.b === t(s.belief); }); // only the ones for this belief
    var lang = w6lang(s.belief);
    var nums = w6numbers(['belief', 'spin', 'land'], { belief: has, spin: lovedList.length > 0, land: !!(t(s.meaning) || s.chosen) });
    var summary = [], add = function (l, v) { if (t(v)) summary.push({ label: l, text: t(v) }); };
    add('The old belief', s.belief);
    lovedList.forEach(function (x) { summary.push({ label: x.style + (s.chosen === x.id ? ' ✓' : ''), text: x.text + (t(x.a) ? '\nMy answer: ' + t(x.a) : '') }); });
    add('My new meaning', s.meaning); add('My first step', s.action); add('What’s still in the way', s.stopping);
    // into the Becoming Book as they go: the meaning they land on (or the reframe that hit most) is the quote
    var chosenCard = lovedList.filter(function (x) { return x.id === s.chosen; })[0];
    self._plan = t(s.meaning) || (chosenCard ? chosenCard.text : (lovedList[0] ? lovedList[0].text : ''));
    self._title = 'The Reframe Generator' + (has ? ' · ' + t(s.belief).slice(0, 60) : ''); self._has = has && lovedList.length > 0; self._full = summary.slice();
    // anything that sounds like an old limiting belief, and other resources that would help
    var allText = [s.belief, s.meaning, s.action, s.stopping].concat(lovedList.map(function (x) { return x.a || ''; })).join(' \n ');
    var api = window.BT_COURSE && window.BT_COURSE.ppApi;
    var found = rfFindLB(s.stopping)[0] || null, lbB = '', lbInfo = null;
    if (found) { lbB = (api && api.match(found.b)) || found.b; try { lbInfo = api ? api.info(lbB) : null; } catch (e) { lbInfo = null; } }
    var bust = (s.bust || {})[lbB] || ['', ''];
    var hunt = null; try { hunt = found && api && api.hunt ? api.hunt(lbB) : null; } catch (e) {}
    var added = (s.proofAdded || []).filter(function (x) { return x.b === lbB; });
    var more = RF_RES.filter(function (r) { return r[0].test(allText); }).slice(0, 2).map(function (r) { return { href: r[1], t: r[2], why: r[3] }; });
    var common = w6common(self, { slug: 'reframe-generator', title: 'The Reframe Generator', summary: summary, blank: RF_BLANK, freshLabel: 'Reframe something new' });
    return Object.assign(w6vals(self, RF_TEXT), common, {
      on: w6on(self, RF_TEXT), n: nums.n, done: nums.done, lang: lang, hasLang: lang.length > 0,
      hasBelief: has, noBelief: !has,
      examples: RF_EXAMPLES.map(function (e) { return { label: e, cls: 'chip', pressed: 'false', pick: function () { self.setState({ belief: e, kindPick: null, page: 0 }); } }; }),
      kindChips: RF_KINDS.map(function (k) { var on = p.kind === k[0]; return { label: k[1], cls: on ? 'chip on' : 'chip', pressed: on ? 'true' : 'false', pick: function () { self.setState({ kindPick: k[0], page: 0 }); } }; }),
      cards: shown.map(function (c) { var on = !!loved[c.id]; return { answer: ((s.answers || {})[c.id] || {}).a || '', onAnswer: function (e) { var m = Object.assign({}, self.state.answers || {}); var v = e.target.value; if (w6t(v)) m[c.id] = { id: c.id, b: w6t(self.state.belief), style: c.style, text: c.text, a: v }; else delete m[c.id]; self.setState({ answers: m }); }, style: c.style, text: c.text, cls: on ? 'rf-card on' : 'rf-card', pressed: on ? 'true' : 'false', btnCls: on ? 'primary lime edge rf-heart' : 'ghost rf-heart', btn: on ? '♥ This one shifts something' : '♡ This shifts something', toggle: function () { var m = Object.assign({}, self.state.loved || {}); if (m[c.id]) delete m[c.id]; else m[c.id] = { id: c.id, b: w6t(self.state.belief), style: c.style, text: c.text }; self.setState({ loved: m }); } }; }),
      hasMore: has && pages > 1, more: function () { self.setState({ page: pg + 1 }); },
      countLabel: has ? 'Angles ' + (pg * per + 1) + '–' + Math.min(cards.length, pg * per + per) + ' of ' + cards.length : '',
      noMine: !lovedList.length,
      mine: lovedList.map(function (x) { var on = s.chosen === x.id; return { a: t(x.a), hasA: !!t(x.a), style: x.style, text: x.text, cls: on ? 'rf-pick on' : 'rf-pick', pressed: on ? 'true' : 'false', pick: function () { self.setState({ chosen: on ? null : x.id }); } }; }),
      dirChips: w6pick(self, 'dir', [['toward', 'Toward'], ['away', 'Away']]), kindTChips: w6pick(self, 'tkind', [['lim', 'Limiting'], ['exp', 'Expansive']]),
      wantChange: s.dir === 'away' || s.tkind === 'lim', keepIt: s.dir === 'toward' && s.tkind === 'exp',
      hasLB: !!found,
      lbTitle: found ? 'I can see you mentioned you still feel like ' + found.said + '.' : '',
      lbText: found ? 'Would you like to put some more focus into overcoming that?' + (lbB !== found.b ? ' It’s one of the beliefs you’ve already saved: “' + lbB + '”.' : '') : '',
      lbHasRecent: !!(lbInfo && lbInfo.recent.length), lbHaveLabel: lbInfo ? 'You’ve shown your brain it isn’t true ' + lbInfo.have + (lbInfo.have === 1 ? ' time' : ' times') + ' already. Let’s add more.' : '',
      lbRecent: lbInfo ? lbInfo.recent.map(function (x) { return { t: x }; }) : [],
      huntTitle: hunt ? hunt.title : 'Let me prove it to you.', huntArt: hunt ? hunt.art : '★',
      huntLead: hunt ? hunt.lead : 'A time it wasn’t true:', hasAdded: added.length > 0, added: added.map(function (x) { return { t: x.t }; }),
      huntEx: (hunt ? hunt.ex : []).map(function (x, i) { return { t: x, cls: 'z' + i, sz: ['tiny', 'bigger', 'huge'][i], size: [10, 14, 20][i] }; }),
      lbIns: [0, 1].map(function (i) {
        var v = bust[i] || '', live = i === 0 || !!t(bust[0]) || added.length > 0;
        return { v: v, cls: 'bt-hunt-r' + (live ? '' : ' off'), ph: i ? 'Add another…' : (hunt && !added.length ? 'e.g. ' + hunt.ex[1] : 'Type it here…'),
          on: function (e) { var all = Object.assign({}, self.state.bust || {}); var a = (all[lbB] || ['', '']).slice(); a[i] = e.target.value; all[lbB] = a; self.setState({ bust: all }); },
          add: function () {
            var val = t(((self.state.bust || {})[lbB] || [])[i]); if (!val || !lbB) return;
            try { if (api) api.add(lbB, [val]); } catch (e) {}
            var all = Object.assign({}, self.state.bust || {}); var a = (all[lbB] || ['', '']).slice(); a[i] = ''; all[lbB] = a;
            var pa = (self.state.proofAdded || []).concat([{ b: lbB, t: val }]), n = pa.filter(function (x) { return x.b === lbB; }).length;
            self.setState({ bust: all, proofAdded: pa });
            if (n === 3) common.celebrateFn('Three pieces of proof!', 'Your brain has a lot less to argue with now. It’s all in your proof portfolio under “' + lbB + '”.');
          } };
      }),
      moreRes: more, hasMoreRes: more.length > 0,
      landIt: function () { self.setState({ landed: true }); w6autosave(self, 'reframe-generator', self._title, self._plan, true, self._full); common.celebrateFn('New meaning, locked in!', 'Same event, different frame, different feeling. Now act like it’s true and give your brain the proof.'); }
    });
  }
}
"""

def build():
    return page('The Reframe Generator', BODY, CSS, JS)
