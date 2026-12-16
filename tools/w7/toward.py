"""Toward or Away? Week 7 (Lesson 2: Timelines, toward and away).
Catch it, Run it, Choose it: the old habit loops you back to where you are; the new habit takes you somewhere.
Good / better / best as a compound curve. coil.txt / coil_s.txt hold the looping paths (made in Python, see git history)."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'w6'))
from common import *
XM = '<span class="ta-x" aria-hidden="true">✕</span>'
STM = '<span class="ta-star" aria-hidden="true">★</span>'

SLUG, KEY = 'toward-or-away', 'toward-or-away-v1'
COIL = open(os.path.join(HERE, 'coil.txt')).read().strip()
COIL_S = open(os.path.join(HERE, 'coil_s.txt')).read().strip()
HANDF = 'font-family="\'Patrick Hand SC\', cursive"'

STICK = lambda x, y, fill='#FFFFFF': (f'<circle cx="{x}" cy="{y}" r="10" fill="{fill}" stroke="#4E0C08" stroke-width="2"></circle>'
    f'<path d="M{x} {y+10} L{x} {y+34} M{x} {y+34} L{x-8} {y+48} M{x} {y+34} L{x+8} {y+48} M{x} {y+16} L{x-10} {y+26} M{x} {y+16} L{x+10} {y+26}" fill="none" stroke="#4E0C08" stroke-width="2.6" stroke-linecap="round"></path>')

ICON = icon('ta0', '<path d="M60 96 V60 M60 60 L34 30 M60 60 L86 30" stroke="#4E0C08" stroke-width="4" stroke-linecap="round" fill="none"></path>'
                   '<path d="M78 26 l10 2 -3 10" stroke="#D3302B" stroke-width="4" stroke-linecap="round" fill="none"></path>'
                   '<path d="M42 26 l-10 2 3 10" stroke="#B9ADAA" stroke-width="4" stroke-linecap="round" fill="none"></path>', 'Toward or Away icon')

FIGS = [
    figure(1, 'Catch it', '<path d="M100 186 V120 M100 120 L40 50 M100 120 L160 50" fill="none" stroke="#4E0C08" stroke-width="3" stroke-linecap="round"></path>'
           f'<text x="44" y="38" text-anchor="middle" {HANDF} font-size="15" fill="#8C7C79">✕ old habit</text>'
           f'<text x="158" y="38" text-anchor="middle" {HANDF} font-size="15" fill="#A8231F">new habit ★</text>' + STICK(100, 132),
           '<b>Catch it.</b> Notice the choice point: the moment you’re about to do it the way you always have.', 'A stick person at a fork between the old habit and a new habit', 'ta1', 13),
    figure(2, 'Run it', f'<path d="{COIL_S}" fill="none" stroke="#B9ADAA" stroke-width="2.6" stroke-linecap="round"></path>'
           '<path d="M24 130 C 34 112, 50 98, 80 96 C 130 92, 160 74, 180 40" fill="none" stroke="#D3302B" stroke-width="3" stroke-linecap="round"></path>'
           '<path class="w6-tw" d="M182 22 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.6"></path>'
           '<circle cx="24" cy="130" r="6" fill="#4E0C08"></circle>'
           f'<text x="104" y="168" text-anchor="middle" {HANDF} font-size="14" fill="#8C7C79">same loop, same place</text>',
           '<b>Run it.</b> Play both timelines forward. The old habit loops you back to where you are. The new one takes you somewhere.', 'A looping coil next to a line rising to a star', 'ta2', 27),
    figure(3, 'Choose it', '<g stroke="#4E0C08" stroke-width="2"><rect x="24" y="130" width="46" height="40" rx="6" fill="#FBE6FC"></rect><rect x="78" y="96" width="46" height="74" rx="6" fill="#F4C2F7"></rect><rect x="132" y="56" width="46" height="114" rx="6" fill="#F1F9A6"></rect></g>'
           f'<text x="47" y="122" text-anchor="middle" {HANDF} font-size="15" fill="#4E0C08">good</text>'
           f'<text x="101" y="88" text-anchor="middle" {HANDF} font-size="15" fill="#4E0C08">better</text>'
           f'<text x="155" y="48" text-anchor="middle" {HANDF} font-size="15" fill="#A8231F">best</text>',
           '<b>Choose it.</b> Pick one small step toward your goal: good, better or best. Any step toward counts.', 'Three steps labelled good, better, best', 'ta3', 39),
    figure(4, 'Repeat', '<path d="M18 172 H190 M18 172 V18" stroke="#EDE3DF" stroke-width="2"></path>'
           '<path d="M20 168 C 80 167, 110 162, 140 146 S 176 64, 186 22" fill="none" stroke="#D3302B" stroke-width="3.2" stroke-linecap="round"></path>'
           '<circle class="w6-bob" cx="186" cy="22" r="6" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2"></circle>'
           f'<text x="70" y="158" text-anchor="middle" {HANDF} font-size="13" fill="#8C7C79">1% a day</text>',
           '<b>Repeat.</b> 1% changes look like nothing at first. Keep going and they compound until they skyrocket.', 'A line that starts flat then curves sharply upward', 'ta4', 53),
]

ANCHORS = [['others', 'Seeing someone else do it'], ['place', 'A place'], ['time', 'A time of day'], ['feeling', 'A feeling'], ['object', 'An object'], ['person', 'A person'], ['phone', 'My phone'], ['mirror', 'The mirror']]

STORIES = [
    ('Posture at 80', 'I see someone slouching and don’t change a thing in my own body.', 'A hunchback and back pain at 80.', 'Every time I see someone slouch, I sit up straight. Then I added the exercises. Now I’m going all in.', 'Standing tall with great posture at 80.'),
    ('Being a tidy person', 'I step out of my clothes and leave them on the floor.', 'A messy home and a messy head, on repeat.', 'I pick them up straight away: wear again, hang up, or the wash basket.', 'A calm, tidy home, and a calmer brain.'),
    ('Brushing my teeth', 'I’m “too” tired, so I skip it.', 'A fake set of teeth at 60.', 'I brush anyway, even when I’m “too” tired.', 'My own teeth for life.'),
    ('6am, every day', 'Sleep in, miss our morning, rush out the door.', 'Slowly feeling distant from my husband. That timeline ends in divorce and sadness.', 'Up at 6, walk the dogs, and make him my first priority of the day.', 'A cuppa watching the sunset together in 50 years.'),
]
def story(t, oh, oo, nh, no):
    return (f'<div class="ta-st"><b>{t}</b><div class="ta-st2">'
            f'<div class="ta-sto"><span class="ta-stk">{XM} Old habit · away from</span><span>{oh}</span><span class="ta-stk">Where that loop lands</span><span class="ta-ste">{oo}</span></div>'
            f'<div class="ta-stn"><span class="ta-stk">{STM} New habit · toward</span><span>{nh}</span><span class="ta-stk">Where the new timeline goes</span><span class="ta-ste">{no}</span></div>'
            '</div></div>')
STORY_HTML = ('<section class="ta-story"><span class="hand" style="font-size: 18px; color: #A8231F">How I use this in my own life</span>'
              '<h2 style="margin: 0; font-weight: 700; font-size: clamp(26px, 4.4vw, 36px); line-height: 1.1">I use this for everything.</h2>'
              '<div class="ta-stories">' + ''.join(story(*x) for x in STORIES) + '</div>'
              '<p class="w6-quote">I made it mean that.</p>'
              '<p class="w6-sub" style="color: #463A38">Start by using this resource. After a few weeks you’ll do it naturally, in your head, in a couple of seconds. All that runs in my mind now is: is this toward or away from the goal? Then I make the better choice, not just the good one, and never the old one that was away from it.</p></section>')

CSS = open(os.path.join(HERE, 'toward.css'), encoding='utf-8').read()

def tl_col(cls, title, prefix, keys, labs, phs):
    inner = ''.join(f'<label>{labs[i]}<textarea value="{{{{{k}}}}}" onChange="{{{{on.{k}}}}}" placeholder="{phs[i]}"></textarea></label>' for i, k in enumerate(keys))
    return f'<div class="ta-col {cls}"><span class="hand" style="font-size: 15px; color: #A8231F">{prefix}</span><h3>{title}</h3>{inner}</div>'

TL_SVG = ('<svg class="ta-tlsvg" viewBox="0 0 640 200" role="img" aria-label="The old habit loops round and round in the same place while the new habit rises toward the goal">'
          f'<path d="{COIL}" fill="none" stroke="#B9ADAA" stroke-width="2.6" stroke-linecap="round"></path>'
          '<path d="M40 150 C 62 116, 92 86, 150 82 C 320 74, 470 52, 606 22" fill="none" stroke="#D3302B" stroke-width="3.4" stroke-linecap="round"></path>'
          '<circle cx="40" cy="150" r="8" fill="#4E0C08"></circle>'
          f'<text x="40" y="182" text-anchor="middle" {HANDF} font-size="15" fill="#4E0C08">me, now</text>'
          '<circle cx="515" cy="150" r="7" fill="#EDE3DF" stroke="#4E0C08" stroke-width="2"></circle>'
          f'<text x="515" y="182" text-anchor="middle" {HANDF} font-size="15" fill="#8C7C79">same place, just older</text>'
          '<path class="w6-tw" d="M614 6 l4 9 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.8"></path>'
          f'<text x="596" y="16" text-anchor="end" {HANDF} font-size="15" fill="#A8231F">the reality I want</text>'
          f'<text x="278" y="182" text-anchor="middle" {HANDF} font-size="14" fill="#8C7C79">old habit: round and round</text>'
          f'<text x="330" y="58" text-anchor="middle" {HANDF} font-size="14" fill="#A8231F">new habit: out and up</text>'
          '</svg>')

S_FLIP = ('<p class="w6-sub">Here’s your Flip Side, one card for each thing you don’t want. Pick one you’re ready to change and tap <b>Solve this one</b>. You’ll work out what’s creating it, run both timelines, and walk away with a plan for the next time it happens. Do as many as you like.</p>'
          '<sc-if value="{{noFlip}}" hint-placeholder-val="{{ false }}"><div class="callout"><span>You haven’t filled in The Flip Side yet. Start there: it’s where you map what you don’t want, why, and what you want instead. Then come back and it’ll all be waiting here.</span></div><a class="w6-link" href="the-flip-side.html">Open The Flip Side →</a></sc-if>'
          '<sc-if value="{{hasFlip}}" hint-placeholder-val="{{ false }}">'
          '<div class="ta-slide" role="list"><sc-for list="{{flipRows}}" as="f" hint-placeholder-count="2"><div class="{{f.cls}}" role="listitem">'
          '<div class="ta-c dn ta-cone"><span class="ta-ch">' + XM + ' Away from</span><b>{{f.d}}</b></div>'
          '<sc-if value="{{f.saved}}" hint-placeholder-val="{{ false }}"><p class="ta-cplan"><span>✓ My plan</span>{{f.plan}}</p></sc-if>'
          '<button class="{{f.btnCls}}" onClick="{{f.open}}">{{f.btn}}</button>'
          '</div></sc-for></div>'
          '<div class="ta-slnav"><span class="ta-slhint">{{slideHint}}</span><a class="w6-link" href="the-flip-side.html">Add more on The Flip Side →</a></div>'
          '<p class="w6-sub" style="margin: 0">Got something that isn’t on your Flip Side? Work through it in the steps below.</p></sc-if>')

OLDHEAD = ('<div class="ta-mh old"><svg viewBox="0 0 120 40" aria-hidden="true"><path d="M8 30 C 20 4, 44 4, 40 22 C 36 38, 22 30, 30 18 C 40 4, 64 4, 60 22 C 56 38, 42 30, 50 18 C 60 4, 84 4, 80 22 C 76 38, 62 30, 70 18 C 80 6, 100 8, 110 30" fill="none" stroke="#D3302B" stroke-width="2.6" stroke-linecap="round"></path></svg>'
           '<span><b>' + XM + 'The old loop</b><small>Away from. Same habit, same place, just older.</small></span></div>')
NEWHEAD = ('<div class="ta-mh new"><svg viewBox="0 0 120 40" aria-hidden="true"><path d="M6 36 C 40 35, 66 30, 84 18 C 94 11, 100 7, 104 6" fill="none" stroke="#4E0C08" stroke-width="2.8" stroke-linecap="round"></path><path d="M110 1 l2.6 5.4 6 .8 -4.4 4.1 1.1 5.9 -5.3 -2.9 -5.3 2.9 1.1 -5.9 -4.4 -4.1 6 -.8z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.4"></path></svg>'
           '<span><b>' + STM + 'The new reality</b><small>Toward. Where I want to end up.</small></span></div>')

MODAL = ('<sc-if value="{{mOpen}}" hint-placeholder-val="{{ false }}"><div class="ta-modal" role="dialog" aria-modal="true" aria-label="Solve this one"><div class="ta-mbox">'
         '<button class="ta-mx" aria-label="Close" onClick="{{m.close}}">×</button>'
         '<span class="hand" style="font-size: 18px; color: #A8231F">Solve this one</span>'
         '<div class="ta-mgrid">'
         '<div class="ta-c dn"><span class="ta-ch">✕ I don’t want</span><b>{{m.d}}</b></div>'
         '<div class="ta-c wy"><span class="ta-ch">? Why</span><sc-for list="{{m.whys}}" as="w" hint-placeholder-count="2"><span class="ta-lf">{{w.t}}</span></sc-for></div>'
         '<div class="ta-c wt"><span class="ta-ch">★ I want</span><sc-for list="{{m.wants}}" as="w" hint-placeholder-count="1"><span class="ta-lf">{{w.t}}</span></sc-for></div>'
         '<div class="ta-arr old" aria-hidden="true"><svg viewBox="0 0 40 46"><path d="M20 2 V38 M8 28 L20 42 L32 28" fill="none" stroke="#D3302B" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>'
         '<div class="ta-arr new" aria-hidden="true"><svg viewBox="0 0 40 46"><path d="M20 2 V38 M8 28 L20 42 L32 28" fill="none" stroke="#4E0C08" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></div>'
         '<div class="ta-mcol old">' + OLDHEAD +
         '<label><span class="qtext">When does it happen?</span><span class="ta-fsub">The trigger. The moment, the place, the feeling.</span><textarea value="{{m.trig}}" onChange="{{m.onTrig}}" placeholder="e.g. The 6am alarm goes off."></textarea></label>'
         '<label><span class="qtext">What’s creating this right now?</span><span class="ta-fsub">What you’re doing, or not doing, that creates this reality or experience you don’t want.</span><textarea value="{{m.old}}" onChange="{{m.onOld}}" placeholder="e.g. Snooze, then scroll in bed."></textarea></label>'
         '<span class="ta-ftl">' + XM + ' Run the timeline: if I keep repeating it</span>'
         '<label>Next year<textarea value="{{m.o1}}" onChange="{{m.onO1}}" placeholder="e.g. Still rushed. A bit more distant."></textarea></label>'
         '<label>In 10 years<textarea value="{{m.o2}}" onChange="{{m.onO2}}" placeholder="e.g. Right back here, just older. Or worse."></textarea></label></div>'
         '<div class="ta-mcol new">' + NEWHEAD +
         '<label><span class="qtext">What would need to change?</span><span class="ta-fsub">The habit or action that, if you repeated it, would start creating the reality you want.</span><textarea value="{{m.neu}}" onChange="{{m.onNew}}" placeholder="e.g. Feet on the floor, kettle on, walk the dogs together."></textarea></label>'
         '<span class="ta-ftl">' + STM + ' Run the timeline: if I repeat this instead</span>'
         '<label>Next year<textarea value="{{m.n1}}" onChange="{{m.onN1}}" placeholder="e.g. Calm mornings. Closer than ever."></textarea></label>'
         '<label>At the end of my timeline<textarea value="{{m.n2}}" onChange="{{m.onN2}}" placeholder="e.g. A cuppa watching the sunset together in 50 years."></textarea></label></div>'
         '</div>'
         '<div class="q"><span class="qtext">Which timeline would I like to see become my reality?</span><div class="w6-row">'
         '<button class="{{m.pOldCls}}" aria-pressed="{{m.pOld}}" onClick="{{m.pickOld}}">✕ The old loop</button><button class="{{m.pNewCls}}" aria-pressed="{{m.pNew}}" onClick="{{m.pickNew}}">★ The new timeline</button></div></div>'
         '<sc-if value="{{m.pOld}}" hint-placeholder-val="{{ false }}"><div class="callout"><span>That’s honest. The old loop is familiar, and familiar feels safe. Close this and come back when you’re ready.</span></div></sc-if>'
         '<div class="ta-plan"><span class="ta-pk">My plan for next time</span><p><sc-for list="{{m.segs}}" as="g" hint-placeholder-count="5"><span class="{{g.cls}}">{{g.t}}</span></sc-for></p>'
         '<details class="ta-pedit"><summary>Change the wording</summary><textarea value="{{m.planVal}}" onChange="{{m.onPlan}}"></textarea><button class="ghost" onClick="{{m.resetPlan}}">Go back to the auto wording</button></details></div>'
         '<div class="w6-links"><button class="primary" onClick="{{m.save}}">{{m.saveTxt}}</button><button class="ghost" onClick="{{m.close}}">Close</button></div>'
         '<span class="ta-fsub">Saving adds it to your Becoming Book, and I’ll bring it back to you on your home page and in your reminders so it’s front of mind when the moment comes.</span>'
         '</div></div></sc-if>')

S_CHOICE = ('<p class="w6-sub">Pick one thing: one from your Flip Side above, or anything new. A choice you keep facing, or something you know you need to do to have the reality you want, but keep not doing.</p>' +
            field('What are my two choices? Or what am I struggling to do that I know I need to?', 'choice', 'e.g. Get up at 6 and walk the dogs with my husband, or sleep in.', cls='line') +
            '<div class="ta-two">' + field('The old habit (the same loop)', 'oldH', 'e.g. Snooze, scroll, rush out the door.', cls='line') + field('The new habit (the new route)', 'newH', 'e.g. Up at 6, dogs, a cuppa together.', cls='line') + '</div>' +
            '<span class="qtext">Now run both timelines.</span>' + TL_SVG +
            '<div class="ta-tl">' +
            tl_col('same', 'If I keep the old habit', XM + ' Away from', ['s1', 's2', 's3'], ['Next month', 'Next year', 'In 10 years'], ['e.g. Rushed mornings, a bit disconnected.', 'e.g. The same, just a year older.', 'e.g. Still right here. Feeling distant. Maybe worse.']) +
            tl_col('newr', 'If I take the new route', STM + ' Toward', ['n1', 'n2', 'n3'], ['Next month', 'Next year', 'At the end of my timeline'], ['e.g. Calmer mornings, closer.', 'e.g. Our favourite part of the day.', 'e.g. A cuppa watching the sunset together in 50 years.']) +
            '</div><div class="q"><span class="qtext">Which timeline would I like to see become my reality?</span>' + chips('tlPick', 2) + '</div>' +
            callout('Then that’s your goal, and every small thing that gets you there is toward. Every time you take the old habit, you loop back to right here.', 'lime', 'pickedNew') +
            callout('That’s honest. The old loop is familiar, and familiar feels safe. If you’re not ready to change it yet, that’s okay. Come back when you are.', '', 'pickedOld'))

S_GBB = ('<p class="w6-sub">This is the compound effect. Good looks like not much at first. Better starts to bend the line. Best is where it skyrockets. You don’t have to start at best. Good is still toward.</p>'
         '<svg class="ta-curve" viewBox="0 0 600 210" role="img" aria-label="A compound curve: flat at good, bending at better, skyrocketing at best">'
         '<path d="M18 192 H590 M18 192 V6" stroke="#EDE3DF" stroke-width="2" fill="none"></path>'
         '<path class="area g" d="M20 186 C 90 185, 160 183, 210 178 L210 192 L20 192 Z"></path>'
         '<path class="area b" d="M210 178 C 280 171, 340 156, 400 130 L400 192 L210 192 Z"></path>'
         '<path class="area bst" d="M400 130 C 460 102, 520 58, 585 10 L585 192 L400 192 Z"></path>'
         '<path d="M210 192 V178 M400 192 V130" stroke="#4E0C08" stroke-width="1.2" stroke-dasharray="4 4" opacity=".45"></path>'
         '<path class="{{seg.good}}" d="M20 186 C 90 185, 160 183, 210 178"></path>'
         '<path class="{{seg.better}}" d="M210 178 C 280 171, 340 156, 400 130"></path>'
         '<path class="{{seg.best}}" d="M400 130 C 460 102, 520 58, 585 10"></path>'
         f'<text x="115" y="168" text-anchor="middle" {HANDF} font-size="18" fill="#4E0C08">good</text>'
         f'<text x="300" y="138" text-anchor="middle" {HANDF} font-size="18" fill="#4E0C08">better</text>'
         f'<text x="462" y="56" text-anchor="middle" {HANDF} font-size="20" fill="#A8231F">best</text>'
         '<circle cx="{{hereX}}" cy="{{hereY}}" r="{{hereR}}" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2.4"></circle>'
         '</svg>'
         '<div class="ta-gbb">'
         '<div class="ta-lvl g"><b>Good</b><span>The smallest change, every time you catch it.</span><textarea value="{{good}}" onChange="{{on.good}}" placeholder="e.g. Pick the clothes up off the floor when I see them."></textarea></div>'
         '<div class="ta-lvl b"><b>Better</b><span>More change. Learn, plan, add effort.</span><textarea value="{{better}}" onChange="{{on.better}}" placeholder="e.g. A spot for everything, and a 10-minute tidy each night."></textarea></div>'
         '<div class="ta-lvl bst"><b>Best</b><span>All in. Change everything you need to.</span><textarea value="{{best}}" onChange="{{on.best}}" placeholder="e.g. Declutter the lot. Clothes never touch the floor."></textarea></div>'
         '</div><div class="q"><span class="qtext">Where am I right now?</span>' + chips('levelPick', 3) + '</div>'
         '<sc-if value="{{levelNote}}" hint-placeholder-val="{{ false }}"><span class="w6-sub" style="color: #4E0C08">{{levelNote}}</span></sc-if>')

S_CATCH = (field('What usually happens that tells me I might be repeating the pattern that’s away from my goal?', 'notice', 'e.g. I hear the alarm and think “five more minutes”. I step out of my clothes and walk off.', cls='line', sub='The thought, the feeling, the moment, the excuse. That’s your choice point.') +
           '<span class="qtext">Caught one? Log it.</span>' +
           field('The choice in front of me', 'decision', 'e.g. 6am alarm. Get up, or snooze?', cls='line') +
           '<div class="ta-big"><button class="ta-go awy" onClick="{{goAway}}">✕ Old habit · away</button><button class="ta-go tow" onClick="{{goToward}}">★ New route · toward</button></div>'
           '<sc-if value="{{swapOpen}}" hint-placeholder-val="{{ false }}"><div class="ta-swap">'
           '<span class="hand" style="font-size: 16px; color: #A8231F">Caught it. That’s the hard part.</span>'
           '<span class="qtext">The old habit loops you back to where you are. What’s one small thing that would be toward your goal instead?</span>'
           '<textarea class="line" value="{{swap}}" onChange="{{on.swap}}" placeholder="e.g. Feet on the floor. Just get up and put the kettle on."></textarea>' +
           chips('swapLvl', 3) +
           '<div class="w6-links"><button class="primary" onClick="{{choseSwap}}">I took the new route</button><button class="ghost" onClick="{{keepAway}}">Old habit this time, on purpose</button></div>'
           '</div></sc-if>'
           '<sc-if value="{{hasLog}}" hint-placeholder-val="{{ false }}"><div class="ta-score">'
           '<span class="hand" style="font-size: 16px; color: #F1F9A6">Your choice points so far</span>'
           '<div class="ta-bar" aria-hidden="true"><span class="t" style="{{towW}}"></span><span class="a" style="{{awyW}}"></span></div>'
           '<div class="ta-nums"><span><b>{{nTow}}</b>new route</span><span><b>{{nSwap}}</b>caught and switched</span><span><b>{{nAwy}}</b>old habit (noticed!)</span></div>'
           '<span style="font-size: 14px; color: #F6D6CF">{{scoreNote}}</span></div>'
           '<div class="ta-log"><sc-for list="{{log}}" as="x" hint-placeholder-count="3"><div class="ta-li"><span class="{{x.cls}}">{{x.tag}}</span><span>{{x.text}}<small>{{x.sub}}</small></span><button aria-label="Remove" onClick="{{x.remove}}">×</button></div></sc-for></div></sc-if>')

S_ANCHOR = ('<p class="w6-sub">An anchor is a reminder you’ll bump into in real life that tells you you’ve hit a choice point. For me it’s seeing someone slouch, clothes on the floor, the toothbrush at night, the 6am alarm. Every time it shows up, it’s your cue: toward or away?</p>'
            '<span class="qtext">My anchor is…</span>' + chips('anchorTypes', 8) +
            field('What exactly will remind me?', 'anchor', 'e.g. The 6am alarm. The second I hear it, I picture the sunset in 50 years.', cls='line') +
            '<p class="w6-quote">Same habit, same loop. Every choice point is a chance to take the other timeline.</p>')

BODY = f"""<div class="wf-root">
<div class="orb" aria-hidden="true"></div>
{CELEBRATE}
<div style="position: relative; max-width: 900px; margin: 0 auto; padding: 24px 16px 80px; box-sizing: border-box; display: flex; flex-direction: column; gap: 32px">
{header(ICON, 'Toward or Away?', 'Same habit, same loop.', 'Every day you hit choice points: do it the way you always have, or do it differently. The old habit doesn’t just keep you stuck, it loops you back to exactly where you are, again and again, just a little older. Catch it, run it, choose it, and step onto the timeline you actually want.', FIGS)}
{STORY_HTML}
{step('flip', 'Solve your Flip Side', S_FLIP)}
{step('choice', 'The choice, and both timelines', S_CHOICE, tour='step1')}
{step('gbb', 'Good, better, best', S_GBB)}
{step('catch', 'Catch a choice point', S_CATCH, tour='step2')}
{step('anchor', 'Set your anchor', S_ANCHOR)}
{MODAL}
{save_section(SLUG, 'Keep it', 'Your timeline', 'It saves to your Becoming Book as you go. Come back every day this week and catch your choice points.', 'Toward or Away?', 'My choice points', 'Start fresh')}
</div>
</div>
"""

JS = open(os.path.join(HERE, 'toward_logic.js'), encoding='utf-8').read().replace('__ANCHORS__', json.dumps(ANCHORS, ensure_ascii=False))

def build():
    return page('Toward or Away?', BODY, CSS, JS)
