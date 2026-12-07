"""The Exit Plan (was Exit the Overthinking): six exits for the loops a brain gets stuck in.
Pick the loop (or brain dump and get helped to pick), get it out, unpick it, change your state, flip it, plan it.
From Week 6 Lesson 4 (Thoughts vs Thinking): thoughts are nouns, thinking is a verb; you can't solve a problem
in the same box you created it in; change your state, change your life; f**k it off and flip it.
Slug and storage key stay 'exit-overthinking' so saved work, links and the Becoming Book keep working."""
from common import *

SLUG, KEY = 'exit-overthinking', 'exit-overthinking-v1'
TITLE = 'The Exit Plan'

ICON = icon('ex0', '<rect x="22" y="30" width="62" height="56" rx="8" fill="#F4C2F7" stroke="#4E0C08" stroke-width="2.4"></rect>'
                   '<path d="M36 58 q8 -14 16 0 t16 0" fill="none" stroke="#4E0C08" stroke-width="2.4" stroke-linecap="round"></path>'
                   '<path d="M84 50 h14 m-6 -6 l6 6 -6 6" fill="none" stroke="#D3302B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>', 'The Exit Plan icon')

HEAD = lambda x, y: f'<circle cx="{x}" cy="{y}" r="12" fill="#FFFFFF" stroke="#4E0C08" stroke-width="2"></circle>'
FIGS = [
    figure(1, 'Notice', '<rect x="54" y="30" width="92" height="74" rx="10" fill="#FBE6FC" stroke="#4E0C08" stroke-width="2.6"></rect>'
           '<path class="w6-bob" d="M80 66 c0 -14 18 -14 18 0 s18 14 18 0 M74 84 c10 -8 20 8 30 0 s18 -8 22 0" fill="none" stroke="#D3302B" stroke-width="2.4" stroke-linecap="round"></path>'
           '<text x="100" y="24" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="15" fill="#4E0C08">brain box</text>'
           + HEAD(100, 124) + '<path d="M100 136 L100 164 M100 164 L90 184 M100 164 L110 184 M100 146 L84 156 M100 146 L116 156" fill="none" stroke="#4E0C08" stroke-width="3" stroke-linecap="round"></path>',
           'Notice which loop you’re in,', 'A box full of looping scribbles above a stick person', 'ex1', 11),
    figure(2, 'Get it out', '<path d="M46 26 L146 20 L154 168 L52 174 Z" fill="#FFFFFF" stroke="#4E0C08" stroke-width="3" stroke-linejoin="round"></path>'
           '<path d="M64 60 L136 56 M65 82 L138 78 M66 104 L140 100 M67 126 L118 124" stroke="#D3302B" stroke-width="2.4" stroke-linecap="round"></path>'
           '<path d="M150 132 L178 70 L188 75 L160 137 Z" fill="#F4C2F7" stroke="#4E0C08" stroke-width="2.4" stroke-linejoin="round"></path>',
           'get it out onto the page,', 'A page being written on with a pencil', 'ex2', 23),
    figure(3, 'Change state', HEAD(70, 60) + '<path d="M70 72 L72 108 M72 108 L58 140 M72 108 L90 136 M70 82 L50 66 M70 82 L94 70" fill="none" stroke="#4E0C08" stroke-width="3" stroke-linecap="round"></path>'
           '<path class="w6-bob" d="M120 120 c10 -30 40 -30 50 0" fill="none" stroke="#D3302B" stroke-width="3" stroke-linecap="round"></path>'
           '<path d="M112 150 h70" stroke="#4E0C08" stroke-width="2.4" stroke-linecap="round"></path><circle class="w6-tw" cx="150" cy="56" r="14" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2.2"></circle>',
           'change your state, get back in your body,', 'A stick person moving outside under the sun', 'ex3', 37),
    figure(4, 'Flip it', '<rect x="30" y="50" width="62" height="40" rx="10" fill="#EDE3DF" stroke="#8C7C79" stroke-width="2.2"></rect>'
           '<path d="M44 64 l34 14 M78 64 l-34 14" stroke="#8C7C79" stroke-width="2.4" stroke-linecap="round"></path>'
           '<path d="M96 72 q16 -22 34 0" fill="none" stroke="#D3302B" stroke-width="3" stroke-linecap="round"></path><path d="M124 66 l8 6 -9 4" fill="none" stroke="#D3302B" stroke-width="3" stroke-linecap="round"></path>'
           '<rect x="128" y="94" width="62" height="40" rx="10" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2.4"></rect>'
           '<path class="w6-tw" d="M159 102 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1z" fill="#F4C2F7" stroke="#4E0C08" stroke-width="1.6"></path>',
           'and flip the thinking that’s keeping you stuck.', 'A crossed-out card flipping into a bright card', 'ex4', 51),
]

STATE_CARDS = [
    ('body', '🕺', 'Your physiology', 'Stand up, shake it out, change your posture, breathe slow.'),
    ('move', '🚶', 'Your movement', 'Walk, dance, stretch, star jumps, take the dogs out.'),
    ('focus', '🔦', 'Your focus', 'From what you don’t want to what you do. From the problem to the next step.'),
    ('place', '🚪', 'Your location', 'Change rooms. Go outside. Get out of the box you made it in.'),
]


# every question list is "blocks": a question with an example beside it, a set of choices, the four-way grid, or a note
def blocks(bind):
    return ('<div class="fq-list"><sc-for list="{{' + bind + '}}" as="b" hint-placeholder-count="4">'
            '<sc-if value="{{b.isQ}}" hint-placeholder-val="{{ true }}"><div class="{{b.cls}}"><label class="fq-main"><span class="qtext">{{b.label}}</span>'
            '<sc-if value="{{b.hasHint}}" hint-placeholder-val="{{ false }}"><span class="w6-sub">{{b.hint}}</span></sc-if>'
            '<textarea class="fq-in" value="{{b.value}}" onChange="{{b.on}}" placeholder="{{b.ph}}"></textarea></label>'
            '<sc-if value="{{b.hasEx}}" hint-placeholder-val="{{ true }}"><aside class="fq-ex"><span class="fq-exk">Example</span><span class="fq-exa">“{{b.ex}}”</span></aside></sc-if></div></sc-if>'
            '<sc-if value="{{b.isH}}" hint-placeholder-val="{{ false }}"><div class="ex-h"><span class="ex-hn">{{b.num}}</span><div style="display: flex; flex-direction: column; gap: 2px"><b>{{b.title}}</b><sc-if value="{{b.hasSub}}" hint-placeholder-val="{{ true }}"><span class="w6-sub">{{b.sub}}</span></sc-if></div></div></sc-if>'
            '<sc-if value="{{b.isG}}" hint-placeholder-val="{{ false }}"><div class="fq fq-g"><div class="fq-main"><sc-if value="{{b.hasLabel}}" hint-placeholder-val="{{ true }}"><span class="qtext">{{b.label}}</span></sc-if>'
            '<sc-if value="{{b.hasHint}}" hint-placeholder-val="{{ false }}"><span class="w6-sub">{{b.hint}}</span></sc-if>'
            '<div class="w6-row"><sc-for list="{{b.opts}}" as="o" hint-placeholder-count="3"><button class="{{o.cls}}" aria-pressed="{{o.pressed}}" onClick="{{o.pick}}">{{o.label}}</button></sc-for></div></div></div></sc-if>'
            '<sc-if value="{{b.isCards}}" hint-placeholder-val="{{ false }}"><div class="fq fq-g"><div class="fq-main"><span class="qtext">{{b.label}}</span><span class="w6-sub">{{b.hint}}</span>'
            '<div class="w6-cards"><sc-for list="{{b.opts}}" as="o" hint-placeholder-count="2"><button class="{{o.cls}}" aria-pressed="{{o.pressed}}" onClick="{{o.pick}}"><span class="w6-ct">{{o.t}}</span><span class="w6-cs">{{o.s}}</span><span class="ex-q">{{o.ex}}</span></button></sc-for></div></div></div></sc-if>'
            '<sc-if value="{{b.isRewire}}" hint-placeholder-val="{{ false }}"><div class="ex-rw"><svg viewBox="0 0 240 130" class="ex-rw-art" role="img" aria-label="A faint dotted path to a storm cloud, and a bold, well-worn path to a bright star"><path d="M20 112 C 60 100, 70 60, 108 52" fill="none" stroke="#BDB0AD" stroke-width="3" stroke-dasharray="4 7" stroke-linecap="round"></path><path d="M108 30 c-8 0 -14 6 -12 13 c-8 1 -11 11 -3 15 h30 c8 -2 7 -13 -1 -14 c1 -9 -8 -15 -14 -14z" fill="#EDE3DF" stroke="#8C7C79" stroke-width="2"></path><text x="70" y="124" font-family="\'Patrick Hand SC\', cursive" font-size="13" fill="#8C7C79">worst case</text><path d="M30 116 C 90 112, 150 96, 198 40" fill="none" stroke="#D3302B" stroke-width="7" stroke-linecap="round"></path><path d="M30 116 C 90 112, 150 96, 198 40" fill="none" stroke="#F1F9A6" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 10"></path><g transform="translate(186 12) scale(1.1)"><path class="w6-tw" d="M12 1C12.7 7.3 16.7 11.3 23 12C16.7 12.7 12.7 16.7 12 23C11.3 16.7 7.3 12.7 1 12C7.3 11.3 11.3 7.3 12 1Z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.8"></path></g><text x="168" y="124" font-family="\'Patrick Hand SC\', cursive" font-size="13" fill="#A8231F">best case</text></svg><div class="ex-rw-b"><span class="hand" style="font-size: 16px; color: #A8231F">Why this works</span><b>What you repeat, you rewire.</b><ul><li><span aria-hidden="true">🔁</span><span>Replay the worst case and your brain files it as <b>more likely</b>. That’s why your body braces.</span></li><li><span aria-hidden="true">🧠</span><span>Your brain uses a lot of the same wiring to <b>imagine</b> something as it does to <b>live</b> it. It’s why athletes run the winning race in their heads first.</span></li><li><span aria-hidden="true">🌈</span><span>Picture the best case in full colour (what you’d see, hear, and how proud you’d feel) and you hand your brain <b>proof it can go right</b>.</span></li><li><span aria-hidden="true">😌</span><span>Show it that outcome more than the scary one and it becomes <b>the path your brain expects</b>. Your body settles instead of bracing.</span></li></ul><span class="ex-rw-do">✨ Try it: one vivid minute a day.</span></div></div></sc-if>'
            '<sc-if value="{{b.isEB}}" hint-placeholder-val="{{ false }}">' + eb_card('exit-overthinking', 'Release it here') + '</sc-if>'
            '<sc-if value="{{b.isQuad}}" hint-placeholder-val="{{ false }}"><div class="quad"><sc-for list="{{b.items}}" as="q" hint-placeholder-count="4"><div class="qd" style="--qc: {{q.col}}; --qh: {{q.head}}">'
            '<div class="qd-h"><span class="qd-n">{{q.name}}</span><span class="qd-s">{{q.sym}}</span></div>'
            '<label class="qd-b"><span class="qtext">{{q.label}}</span><textarea class="fq-in" value="{{q.value}}" onChange="{{q.on}}" placeholder="First answer that comes…"></textarea></label>'
            '<div class="qd-ex"><span class="fq-exk">Example</span><span class="fq-exq">{{q.exQ}}</span><span class="fq-exa">“{{q.ex}}”</span></div></div></sc-for></div></sc-if>'
            '<sc-if value="{{b.isN}}" hint-placeholder-val="{{ false }}"><div class="{{b.cls}}"><span style="font-weight: 600">{{b.title}}</span>'
            '<span style="font-size: 14px; line-height: 1.55; color: #463A38">{{b.text}}</span>'
            '<sc-if value="{{b.hasLink}}" hint-placeholder-val="{{ false }}"><a class="primary lime" style="align-self: flex-start; text-decoration: none" href="{{b.href}}" target="{{b.target}}" rel="noopener">{{b.link}}</a></sc-if></div></sc-if>'
            '</sc-for></div>')


PICK = """<section class="step" data-tour="step1">
<div class="stephead"><span class="{{done.pick}}">{{n.pick}}</span><div style="display: flex; flex-direction: column"><span class="hand" style="font-size: 16px; color: #A8231F">Step {{n.pick}}</span><h2 style="margin: 0; font-weight: 700; font-size: 30px; line-height: 1.1">Which exit do you need?</h2></div></div>
<p class="w6-sub">Pick the loop you’re stuck in. Each one has its own way out.</p>
<div class="w6-cards ex-routes"><sc-for list="{{routes}}" as="c" hint-placeholder-count="7"><button class="{{c.cls}}" aria-pressed="{{c.pressed}}" onClick="{{c.pick}}"><span class="w6-ce" aria-hidden="true">{{c.e}}</span><span class="w6-ct">{{c.t}}</span><span class="w6-cs">{{c.s}}</span><span class="ex-q">“{{c.q}}”</span></button></sc-for></div>
<sc-if value="{{isHelp}}" hint-placeholder-val="{{ false }}">
<div class="ex-help">
<label class="whatwrap"><span class="whatlead">What’s going on in there…</span><textarea class="whatif" style="min-height: 160px" value="{{dump}}" onChange="{{on.dump}}" placeholder="Just dump it all out. Don’t sort it, I’ll help with that."></textarea></label>
<button class="primary" style="align-self: flex-start" onClick="{{findExit}}">{{findLabel}}</button>
<sc-if value="{{hasGuess}}" hint-placeholder-val="{{ false }}"><div class="ex-guess">
<span class="hand" style="font-size: 16px; color: #A8231F">Sounds like…</span>
<span class="ex-gt">{{guessTitle}}</span>
<sc-if value="{{hasGuessQuote}}" hint-placeholder-val="{{ false }}"><span class="ex-gq">You wrote: “{{guessQuote}}”</span></sc-if>
<span style="font-size: 15px; line-height: 1.55; color: #463A38">{{guessWhy}}</span>
<button class="primary lime" style="align-self: flex-start" onClick="{{takeGuess}}">Take this exit →</button>
<span class="w6-sub" style="margin-top: 4px">Doesn’t fit? Pick another:</span>
""" + chips('otherExits', 5) + """
</div></sc-if>
</div>
</sc-if>
</section>"""

DUMP = ('<p class="w6-sub">{{dumpSub}}</p>'
        '<label class="whatwrap"><span class="whatlead">{{dumpLead}}</span><textarea class="whatif" style="min-height: 160px" value="{{dump}}" onChange="{{on.dump}}" placeholder="{{dumpPh}}"></textarea></label>'
        '<sc-if value="{{hasDump}}" hint-placeholder-val="{{ false }}"><span class="w6-sub">{{dumpCount}}</span></sc-if>'
        '<sc-if value="{{care}}" hint-placeholder-val="{{ false }}"><div class="callout care"><span>Some of what you’ve written sounds really heavy. Please don’t do this one alone: '
        'bring it to Sav, your GP or someone you trust. If you’re not safe right now, call 000, or Lifeline on 13 11 14 (in Australia) or your local crisis line.</span></div></sc-if>'
        + callout('Rather talk it out? Voice note yourself, tell a friend, or bring it into the chat. Getting it out of your head is what matters.'))

STATE = ('<a class="ex-why" href="{{tonyUrl}}" target="_blank" rel="noopener"><span class="ex-play" aria-hidden="true">▶</span><span style="display: flex; flex-direction: column; gap: 2px"><b>Why changing your state works</b><span>A short video from Tony Robbins on how changing your body changes your mind.</span></span></a>'
         '<sc-if value="{{notReplay}}" hint-placeholder-val="{{ true }}"><p class="w6-sub">If you’re stuck in your brain thinking, you’re not in your body, and you’re disconnected from what’s actually happening around you. So let’s get you back into your body. Tell me where you are and what you were doing, and I’ll make you a reset.</p>'
         + blocks('resetB') + '</sc-if>'
         '<sc-if value="{{isReplay}}" hint-placeholder-val="{{ false }}"><p class="w6-sub">Let’s anchor your choice to leave it behind.</p><div class="ex-note lime"><span style="font-size: 16px; line-height: 1.65; color: #1F1412">{{anchorText}}</span></div></sc-if>'
         + blocks('nextB') +
         '<button class="primary" style="align-self: flex-start" onClick="{{didState}}">{{promiseLabel}}</button>')

ACT = ('<label style="display: flex; flex-direction: column; gap: 8px"><span class="qtext">{{actLabel}}</span><span class="w6-sub">{{actHint}}</span>'
       '<sc-if value="{{isDecide}}" hint-placeholder-val="{{ false }}">' + chips('actChips', 8) + '</sc-if>'
       '<textarea class="line" value="{{action}}" onChange="{{on.action}}" placeholder="{{actionPh}}"></textarea></label>'
       '<label style="display: flex; flex-direction: column; gap: 6px"><span class="qtext">Give your plan a name</span><span class="w6-sub">A word or two, so you can find it in your Becoming Book.</span><input class="line" style="min-height: 0" value="{{tagVal}}" onChange="{{onTag}}" placeholder="Skydiving, Sarah, the new car…"></label>'
       '<div class="w6-plan"><span class="w6-pl">{{planHead}}</span><span class="ex-ptitle">{{planTitle}}</span><span class="w6-pt"><sc-for list="{{planSegs}}" as="g" hint-placeholder-count="3"><span class="{{g.cls}}">{{g.t}}</span></sc-for></span><span class="w6-auto">{{autoNote}}</span>'
       '<div style="display: flex; flex-wrap: wrap; gap: 10px"><button class="primary lime" onClick="{{done_}}">I’m out of the loop</button><sc-if value="{{hasWall}}" hint-placeholder-val="{{ true }}"><button class="ghost dark" onClick="{{download}}">{{wallLabel}}</button></sc-if></div></div>'
       '<sc-if value="{{hasExport}}" hint-placeholder-val="{{ false }}"><div class="ex-wall"><span class="w6-sub">If it didn’t download, press and hold the picture (phone) or right-click it (computer) and save it. Then set it as your lock screen.</span><img src="{{exportUrl}}" alt="My exit plan lock screen"><button class="ghost" style="align-self: flex-start" onClick="{{closeExport}}">Done</button></div></sc-if>'
       '<details class="w6-ex" style="background: #FFF4EE"><summary>Change the wording of my plan</summary><div class="w6-exb">'
       '<textarea class="line" value="{{planVal}}" onChange="{{on.planText}}"></textarea></div></details>'
       '<p class="w6-quote">The real skill isn’t controlling your thoughts. It’s noticing when your thinking has stopped serving you, and choosing again.</p>')

BODY = f"""<div class="wf-root">
<div class="orb" aria-hidden="true"></div>
{CELEBRATE}
<div style="position: relative; max-width: 860px; margin: 0 auto; padding: 24px 16px 80px; box-sizing: border-box; display: flex; flex-direction: column; gap: 32px">
{header(ICON, TITLE, 'You can’t think your way out of overthinking.', 'Six exits for the loops your brain gets stuck in. Pick the one you’re in (or brain dump and get help picking), get it out of your head, change your state, and choose the thinking that moves you forward.', FIGS)}
{intro('When to use this', [
    'A thought is a noun. It just pops in: “I forgot to do the washing.” It’s neutral. <b>Thinking</b> is the verb, the story you tell about it: “You’re so lazy, why can’t you keep up like everyone else?” The thought took one second. The thinking can take hours, and churns through all your energy.',
    'Overthinking feels productive. It isn’t. It’s old fears on repeat, and it shows up in different costumes: the mean inner critic, the replay of something you said, guessing what people think of you, weighing up a decision forever, or spiralling into what ifs. Each one has its own exit. There’s an example next to every question, and you don’t need every answer.'
], ['<b>You’re looping</b> and can’t let a thought go.',
    '<b>You’re beating yourself up,</b> replaying the past, or sure someone’s annoyed with you.',
    '<b>You can’t make a decision,</b> or your brain is running the what ifs.'])}

{PICK}

<sc-if value="{{{{hasRoute}}}}" hint-placeholder-val="{{{{ true }}}}">
<sc-if value="{{{{notDecide}}}}" hint-placeholder-val="{{{{ true }}}}">
{step('dump', 'Get it out of your brain box', DUMP, tour='step2')}
</sc-if>

{step('unpick', '{{unpickTitle}}', '<p class="w6-sub">{{unpickSub}}</p>' + blocks('unpickB'))}

{step('flip', '{{flipTitle}}', '<p class="w6-sub">{{flipSub}}</p>' + blocks('flipB'))}

{step('act', 'Your exit plan', ACT, tour='plan')}

<div class="ex-bridge"><span class="hand" style="font-size: 17px; color: #A8231F">Now for the bit that makes it stick</span><span>{{{{bridgeText}}}}</span></div>

{step('state', '{{stateTitle}}', STATE)}

{save_section(SLUG, 'Keep it', 'Save your exit plan', 'Save it, and make it your lock screen so it’s there the next time the same loop starts.', TITLE, '{{cardTitle}}', 'Start a fresh one')}
</sc-if>
</div>
</div>
"""

CSS = r"""
.ex-routes{grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}
.ex-routes .w6-card .w6-ct{font-size:18px}
.ex-routes .w6-card:last-child{grid-column:1/-1}
.ex-q{font-size:13.5px;font-style:italic;color:#A8231F;line-height:1.4;margin-top:2px}
.ex-help{display:flex;flex-direction:column;gap:14px;padding:18px;border-radius:20px;background:#FBE6FC}
.ex-guess{display:flex;flex-direction:column;gap:8px;padding:18px;border-radius:18px;background:#FFFFFF;border:1.5px solid #EDE3DF}
.ex-gt{font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:24px;line-height:1.15;color:#1F1412}
.ex-gq{font-style:italic;font-size:15px;line-height:1.5;color:#4E0C08}
.fq-list{display:flex;flex-direction:column;gap:14px}
.fq{display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:14px;align-items:start;padding:16px 18px;border-radius:18px;background:#FAF7F5}
.fq.solo,.fq.fq-g{grid-template-columns:1fr}
.fq-main{display:flex;flex-direction:column;gap:8px}
.fq-in{width:100%;box-sizing:border-box;min-height:72px;padding:12px 14px;border-radius:14px;border:1.5px solid #EDE3DF;background:#FFFFFF;color:#1F1412;font:inherit;font-size:15px;line-height:1.5;resize:vertical}
.fq-in:focus{outline:2px solid #F4C2F7;border-color:#E890EC}
.fq-ex{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border-radius:14px;background:#FFFFFF;border:1.5px dashed #E8C8E9;font-size:13.5px;line-height:1.45;color:#463A38}
.fq-exk{font-family:'Patrick Hand SC',cursive;letter-spacing:.06em;font-size:14px;color:#A8231F}
.fq-exq{font-weight:600;color:#6A5A57}
.fq-exa{font-style:italic;color:#1F1412}
@media(max-width:640px){.fq{grid-template-columns:1fr}}
.quad{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.qd{display:flex;flex-direction:column;border-radius:20px;overflow:hidden;background:var(--qc);border:1.5px solid rgba(31,20,18,.12)}
.qd-h{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:10px 16px;background:var(--qh)}
.qd-n{font-family:'Patrick Hand SC',cursive;letter-spacing:.05em;font-size:17px;color:#1F1412}
.qd-s{font-weight:700;font-size:13px;color:#4E0C08;opacity:.75}
.qd-b{display:flex;flex-direction:column;gap:8px;padding:14px 16px 8px}
.qd-ex{display:flex;flex-direction:column;gap:2px;margin:0 16px 16px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.7);font-size:13.5px;line-height:1.45}
@media(max-width:640px){.quad{grid-template-columns:1fr}}
.ex-h{display:flex;align-items:center;gap:12px;margin-top:10px}
.ex-h b{font-family:'Playfair Display',Georgia,serif;font-size:22px;line-height:1.15}
.ex-hn{flex:none;width:36px;height:36px;border-radius:999px;background:#F4C2F7;border:1.5px solid #4E0C08;display:flex;align-items:center;justify-content:center;font-weight:700}
.ex-wall{display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:18px;background:#FAF7F5}
.ex-wall img{width:min(100%,280px);border-radius:22px;border:1.5px solid #EDE3DF}
.ghost.dark{color:#FFF4EE;border-color:rgba(255,244,238,.5);background:transparent}
.ex-bridge{display:flex;flex-direction:column;gap:6px;margin:-8px 0;padding:18px 22px;border-left:4px solid #E890EC;border-radius:4px 18px 18px 4px;background:#FFF4EE;font-family:'Playfair Display',Georgia,serif;font-size:18px;line-height:1.5;color:#1F1412}
.ex-why{display:flex;align-items:center;gap:14px;padding:12px 16px;border-radius:18px;background:#FFFFFF;border:1.5px solid #EDE3DF;color:#1F1412!important;text-decoration:none!important}
.ex-why:hover{border-color:#1F1412}
.ex-why span span{font-size:13.5px;color:#6A5A57}
.ex-play{flex:none;width:42px;height:42px;border-radius:999px;background:#D3302B;color:#FFF4EE;display:flex;align-items:center;justify-content:center;font-size:16px}
.ex-rw{display:grid;grid-template-columns:200px minmax(0,1fr);gap:18px;align-items:center;padding:18px 20px;border-radius:22px;background:#F7FBD3;border:1.5px solid #E3EBA0}
.ex-rw-art{width:100%;height:auto}
.ex-rw-b{display:flex;flex-direction:column;gap:6px}
.ex-rw-b > b{font-family:'Playfair Display',Georgia,serif;font-size:22px;line-height:1.15}
.ex-rw ul{list-style:none;margin:4px 0 0;padding:0;display:flex;flex-direction:column;gap:8px}
.ex-rw li{display:flex;gap:10px;align-items:flex-start;font-size:14.5px;line-height:1.5;color:#463A38}
.ex-rw li > span:first-child{flex:none;width:28px;height:28px;border-radius:999px;background:#FFFFFF;display:flex;align-items:center;justify-content:center;font-size:15px}
.ex-rw li b{color:#1F1412}
.ex-rw-do{align-self:flex-start;margin-top:4px;padding:6px 12px;border-radius:999px;background:#4E0C08;color:#F1F9A6;font-weight:600;font-size:13.5px}
@media(max-width:640px){.ex-rw{grid-template-columns:1fr}.ex-rw-art{max-width:240px}}
.ex-ptitle{font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:clamp(24px,4vw,30px);line-height:1.1;color:#F1F9A6;margin-top:-4px}
.ex-note{display:flex;flex-direction:column;gap:6px;padding:14px 18px;border-radius:18px;background:#FBE6FC}
.ex-note.lime{background:#F7FBD3}
.ex-note.tip{background:#FFFFFF;border:1.5px dashed #E8C8E9}
.ex-note.tip span{white-space:pre-line}
.ex-note.care{background:#FFF4EE;border:1.5px solid #F6D6CF}
"""

JS = open(__file__.replace('exit.py', 'exit_logic.js'), encoding='utf-8').read()


def build():
    import json
    js = JS.replace('__STATES__', json.dumps([list(c) for c in STATE_CARDS], ensure_ascii=False))
    return page(TITLE, BODY, CSS, js).replace(
        """data-props='{"$preview":{"width":1280,"height":4200}}'""",
        """data-props='{"$preview":{"width":1280,"height":4200},"igUrl":{"type":"string","default":""},"igUrl2":{"type":"string","default":""},"tonyUrl":{"type":"string","default":"https://www.youtube.com/watch?v=oViDv_Afxb8"}}'""")
