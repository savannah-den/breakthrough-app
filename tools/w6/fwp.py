"""For What Purpose? Uncover the secondary gain (the hidden need) behind a pattern or an excuse.
Built from Sav's Notion worksheet + Week 6 Lessons 1 (Secondary Gain) and 2 (Excuses)."""
from common import *

SLUG, KEY = 'for-what-purpose', 'for-what-purpose-v1'

ICON = icon('fw0', '<circle cx="56" cy="54" r="30" fill="#F4C2F7" stroke="#4E0C08" stroke-width="2.4"></circle>'
                   '<text x="56" y="66" text-anchor="middle" font-family="\'Playfair Display\', Georgia, serif" font-weight="700" font-size="34" fill="#4E0C08">?</text>'
                   '<path d="M38 92 q18 10 36 0" fill="none" stroke="#4E0C08" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="4 5"></path>', 'For What Purpose icon')

STICK = lambda x, y: (f'<circle cx="{x}" cy="{y}" r="12" fill="#FFFFFF" stroke="#4E0C08" stroke-width="2"></circle>'
                      f'<path d="M{x} {y+12} L{x} {y+46} M{x} {y+46} L{x-11} {y+72} M{x} {y+46} L{x+11} {y+72} M{x} {y+24} L{x-16} {y+38} M{x} {y+24} L{x+16} {y+38}" fill="none" stroke="#4E0C08" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>')

FIGS = [
    figure(1, 'Spot it', STICK(100, 92) +
           '<path class="w6-bob" d="M60 60 a40 26 0 1 1 80 0 a40 26 0 1 1 -80 0" fill="none" stroke="#D3302B" stroke-width="2.6" stroke-dasharray="6 6"></path>'
           '<path d="M136 48 l8 10 l-12 2" fill="none" stroke="#D3302B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></path>',
           'The pattern that keeps looping,', 'A stick person inside a looping arrow', 'fw1', 11),
    figure(2, 'Ask', '<rect x="30" y="26" width="140" height="64" rx="30" fill="#FBE6FC" stroke="#4E0C08" stroke-width="2.4"></rect>'
           '<path d="M60 90 l-8 20 l24 -20" fill="#FBE6FC" stroke="#4E0C08" stroke-width="2.4" stroke-linejoin="round"></path>'
           '<text x="100" y="64" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="15" fill="#4E0C08">for what purpose?</text>' + STICK(70, 112).replace('r="12"', 'r="11"'),
           'ask it “for what purpose?”,', 'A speech bubble asking for what purpose', 'fw2', 23),
    figure(3, 'Find the need', '<path d="M100 150 c-34 -22 -46 -40 -36 -58 c8 -13 26 -12 36 4 c10 -16 28 -17 36 -4 c10 18 -2 36 -36 58z" fill="#F4C2F7" stroke="#4E0C08" stroke-width="2.6"></path>'
           '<path class="w6-tw" d="M150 40 l4 9 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.8"></path>'
           '<text x="100" y="40" text-anchor="middle" font-family="\'Patrick Hand SC\', cursive" font-size="18" fill="#A8231F">the real need</text>',
           'find the need underneath,', 'A heart labelled the real need', 'fw3', 37),
    figure(4, 'New route', '<path d="M30 160 C60 120 40 90 70 70 S120 60 110 30" fill="none" stroke="#B9ADAA" stroke-width="3" stroke-dasharray="5 7"></path>'
           '<path d="M30 160 C80 150 120 130 140 100 S170 50 172 30" fill="none" stroke="#D3302B" stroke-width="4" stroke-linecap="round"></path>'
           '<path class="w6-tw" d="M172 18 l4 9 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.8"></path>'
           '<text x="58" y="58" font-family="\'Patrick Hand SC\', cursive" font-size="14" fill="#8C7C79">old groove</text>'
           '<text x="118" y="150" font-family="\'Patrick Hand SC\', cursive" font-size="14" fill="#A8231F">new route</text>',
           'then meet it a better way.', 'An old dotted path and a new red path to a star', 'fw4', 51),
]


# one question with Sav's example on the side
def fq(list_bind, count):
    return ('<div class="fq-list"><sc-for list="{{' + list_bind + '}}" as="q" hint-placeholder-count="' + str(count) + '">'
            '<div class="fq"><label class="fq-main"><span class="qtext">{{q.label}}</span><span class="w6-sub">{{q.hint}}</span>'
            '<textarea class="fq-in" value="{{q.value}}" onChange="{{q.on}}" placeholder="{{q.ph}}"></textarea></label>'
            '<aside class="fq-ex"><span class="fq-exk">Example</span><span class="fq-exq">{{q.exQ}}</span><span class="fq-exa">“{{q.exA}}”</span></aside></div>'
            '</sc-for></div>')


FLIP_INNER = ('<p class="w6-sub">Four questions, four angles. The tricky ones (the ones with “wouldn’t” in them) catch your brain off guard, '
              'so go slow and take the first answer that comes. Check the example if it twists your head.</p>'
              '<div class="quad"><sc-for list="{{quads}}" as="q" hint-placeholder-count="4"><div class="qd" style="--qc: {{q.col}}; --qh: {{q.head}}">'
              '<div class="qd-h"><span class="qd-n">{{q.name}}</span><span class="qd-s">{{q.sym}}</span></div>'
              '<label class="qd-b"><span class="qtext">{{q.label}}</span><textarea class="fq-in" value="{{q.value}}" onChange="{{q.on}}" placeholder="{{q.ph}}"></textarea></label>'
              '<div class="qd-ex"><span class="fq-exk">Example</span><span class="fq-exa">“{{q.exA}}”</span></div></div></sc-for></div>'
              + fq('feelQs', 2))

WHY_INNER = ('<p class="w6-sub">{{whySub}}</p>' + fq('whyQs', 4) +
             '<sc-if value="{{showGains}}" hint-placeholder-val="{{ false }}"><div class="w6-row"><span class="w6-sub" style="width: 100%">Not sure what you gain? Tap any that feel true:</span>'
             '<sc-for list="{{gainChips}}" as="o" hint-placeholder-count="6"><button class="{{o.cls}}" aria-pressed="{{o.pressed}}" onClick="{{o.pick}}">{{o.label}}</button></sc-for></div></sc-if>')

LOOP_INNER = ('<sc-if value="{{notFeeling}}" hint-placeholder-val="{{ true }}">'
              '<p class="w6-sub">You know what it gives you and what it’s costing you. Now let’s find a better route to the same place.</p>' +
              '<div class="choice"><span class="qtext">{{changeQ}}</span>'
              '<div class="w6-row"><sc-for list="{{changeChips}}" as="o" hint-placeholder-count="2"><button class="{{o.cls}}" aria-pressed="{{o.pressed}}" onClick="{{o.pick}}">{{o.label}}</button></sc-for></div></div>'
              '<sc-if value="{{saidYes}}" hint-placeholder-val="{{ false }}">' + fq('insteadQs', 1) + fq('roadQs', 1) + fq('stepQs', 1) + '<button class="ghost" style="align-self: flex-start" onClick="{{stepNow}}">{{stepNowLabel}}</button>' +
              '</sc-if>'
              '<sc-if value="{{saidNo}}" hint-placeholder-val="{{ false }}"><div class="pill-note"><span style="font-weight: 600">That’s okay. You don’t have to change it yet.</span>'
              '<span style="font-size: 14px; color: #463A38">Sometimes the old route is still meeting a need you’re not ready to give up, and that’s useful to know. Your plan below is just to notice it, without judging yourself.</span></div>' + fq('notyetQs', 1) + '</sc-if>'
              '</sc-if>'
              '<sc-if value="{{isFeeling}}" hint-placeholder-val="{{ false }}">'
              '<div class="choice"><span class="qtext">{{chargeQ}}</span><span class="w6-sub">1 is barely there. 10 is taking over your whole body.</span>'
              '<div class="w6-row"><sc-for list="{{chargeChips}}" as="o" hint-placeholder-count="10"><button class="{{o.cls}}" aria-pressed="{{o.pressed}}" onClick="{{o.pick}}">{{o.label}}</button></sc-for></div></div>'
              '<sc-if value="{{highCharge}}" hint-placeholder-val="{{ false }}"><div class="pill-note"><span style="font-weight: 600">That’s a lot of charge. This one needs processing, not just thinking about.</span>'
              '<span style="font-size: 14px; color: #463A38">A feeling this strong lives in your body, so we move it through your body. Your Emotional Blueprint walks you through it step by step. It takes a little courage, and you’ll feel so much lighter on the other side. Your answers here are saved, so come back after.</span>'
              + eb_card('for-what-purpose', 'Process it here') + '</div></sc-if>'
              '<sc-if value="{{lowCharge}}" hint-placeholder-val="{{ false }}"><div class="pill-note"><span style="font-weight: 600">That’s a charge you can work with.</span>'
              '<span style="font-size: 14px; color: #463A38">Let’s look at what it’s asking of you.</span></div></sc-if>'
              + fq('askQs', 1) +
              '<div class="choice"><span class="qtext">{{choiceQ}}</span>'
              '<div class="w6-row"><sc-for list="{{choices}}" as="o" hint-placeholder-count="3"><button class="{{o.cls}}" aria-pressed="{{o.pressed}}" onClick="{{o.pick}}">{{o.label}}</button></sc-for></div>'
              '<sc-if value="{{choseRelease}}" hint-placeholder-val="{{ false }}"><div class="pill-note"><span style="font-weight: 600">Let’s let it move.</span>'
              '<span style="font-size: 14px; color: #463A38">Your Emotional Blueprint walks you through releasing it, step by step. Everything here is saved, so you can come back.</span>'
              + eb_card('for-what-purpose', 'Release it here') + '</div></sc-if>'
              '<sc-if value="{{choseDo}}" hint-placeholder-val="{{ false }}"><div class="pill-note"><span style="font-weight: 600">Good. Doing the thing is often the fastest way through.</span>'
              '<span style="font-size: 14px; color: #463A38">It goes into your plan below.</span></div></sc-if>'
              '<sc-if value="{{choseKeep}}" hint-placeholder-val="{{ false }}"><div class="pill-note"><span style="font-weight: 600">That’s okay. You don’t have to be ready yet.</span>'
              '<span style="font-size: 14px; color: #463A38">You’ve already done the hard bit by looking at it. Your answers are saved, and it might be one to bring to Sav.</span></div></sc-if>'
              '</div></sc-if>')

PLAN_INNER = ('<sc-if value="{{care}}" hint-placeholder-val="{{ false }}"><div class="callout care"><span>Some of what you’ve written sounds really heavy. Please don’t do this one alone: '
              'bring it to Sav, your GP or someone you trust. If you’re not safe right now, call Lifeline on 13 11 14 (in Australia) or your local crisis line.</span></div></sc-if>'
              '<div class="w6-plan"><span class="w6-pl">♥ My plan</span><span class="w6-pt"><sc-for list="{{planSegs}}" as="g" hint-placeholder-count="3"><span class="{{g.cls}}">{{g.t}}</span></sc-for></span><span class="w6-auto">{{autoNote}}</span>'
              '<button class="primary lime" style="align-self: flex-start" onClick="{{commit}}">I’m doing this</button></div>'
              '<details class="w6-ex" style="background: #FFF4EE"><summary>Change the wording of my plan</summary><div class="w6-exb">'
              '<textarea class="line" value="{{planVal}}" onChange="{{on.planText}}"></textarea></div></details>'
              '<p class="w6-quote">The destination isn’t the problem. The road is. You don’t need to judge it or fight it. Just teach it a better route.</p>')

BODY = f"""<div class="wf-root">
<div class="orb" aria-hidden="true"></div>
{CELEBRATE}
<div style="position: relative; max-width: 860px; margin: 0 auto; padding: 24px 16px 80px; box-sizing: border-box; display: flex; flex-direction: column; gap: 32px">
{header(ICON, 'For What Purpose?', 'Find the why. Change the route.', 'Something you keep doing, avoiding or feeling? Turn it over four ways until the real reason shows up. Then choose what you’ll do instead, find what’s in the way, and make a plan you’ll actually follow.', FIGS)}
{intro('When to use this', [
    'That glitchy, annoying question Sav keeps asking? This is it, step by step. Behind every pattern there’s a reason, whether you’re aware of it or not. Your unconscious mind learned a route to meet a need back when you had fewer resources. It got you this far. Now we teach it a better route.',
    'Some of the questions will feel a bit backwards (“what <i>wouldn’t</i> happen if you <i>didn’t</i>?”). That’s on purpose. They trip up the part of your brain that has a ready-made answer, so the real one can slip out. There’s an example next to every question, and you don’t need every answer: fill in what you can.'
], ['<b>Something you keep doing</b> that you’d love to stop: scrolling, people pleasing, the chocolate in the fridge.',
    '<b>Something you keep avoiding:</b> your finances, the gym, replying to that message.',
    '<b>Something you keep feeling:</b> anxious, overwhelmed, guilty, stuck.'])}

<section class="step" data-tour="step1">
<div class="stephead"><span class="{{{{done.what}}}}">{{{{n.what}}}}</span><div style="display: flex; flex-direction: column"><span class="hand" style="font-size: 16px; color: #A8231F">Step {{{{n.what}}}}</span><h2 style="margin: 0; font-weight: 700; font-size: 30px; line-height: 1.1">What do you want to change?</h2></div></div>
<p class="w6-sub">Pick the one that fits best. The questions change to suit it, and use your own words.</p>
<div class="w6-cards"><sc-for list="{{{{kinds}}}}" as="c" hint-placeholder-count="3"><button class="{{{{c.cls}}}}" aria-pressed="{{{{c.pressed}}}}" onClick="{{{{c.pick}}}}"><span class="w6-ce" aria-hidden="true">{{{{c.e}}}}</span><span class="w6-ct">{{{{c.t}}}}</span><span class="w6-cs">{{{{c.s}}}}</span></button></sc-for></div>
<label class="whatwrap"><span class="whatlead">{{{{lead}}}}</span><input class="whatif" style="min-height: 0; padding-bottom: 14px" value="{{{{what}}}}" onChange="{{{{on.what}}}}" placeholder="{{{{leadPh}}}}"></label>
{chips('quick', 6)}
</section>

{step('why', '{{whyTitle}}', WHY_INNER)}

{step('flip', 'Turn it over four ways', FLIP_INNER)}

{step('loop', '{{loopTitle}}', LOOP_INNER + PLAN_INNER, tour='plan')}



{save_section(SLUG, 'Keep it', 'Save your plan', 'Next time you notice the signs, come back and read your plan.', 'For What Purpose?', 'My new route', 'Start a fresh one')}
</div>
</div>
"""

CSS = r"""
.fq-list{display:flex;flex-direction:column;gap:14px}
.fq{display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:14px;align-items:start;padding:16px 18px;border-radius:18px;background:#FAF7F5}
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
.choice{display:flex;flex-direction:column;gap:12px;padding:16px 18px;border-radius:18px;background:#FBE6FC}
.rf-list{display:flex;flex-direction:column;gap:8px}
.rf-list .chip{border-radius:16px;text-align:left;justify-content:flex-start;line-height:1.45;padding:12px 14px;height:auto}
"""

JS = open(__file__.replace('fwp.py', 'fwp_logic.js'), encoding='utf-8').read()


def build():
    return page('For What Purpose?', BODY, CSS, JS)
