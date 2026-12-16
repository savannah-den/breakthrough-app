"""The Flip Side: Week 7 Lesson 1 (Defining Your Direction).
Quick-fire what you don't want, then three columns: don't want -> why -> what you do want (the negative space)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'w6'))
from common import *

SLUG, KEY = 'the-flip-side', 'flip-side-v1'

ICON = icon('fs0', '<rect x="22" y="30" width="34" height="60" rx="8" fill="#EDE3DF" stroke="#4E0C08" stroke-width="3"></rect>'
                   '<rect x="64" y="30" width="34" height="60" rx="8" fill="#F1F9A6" stroke="#4E0C08" stroke-width="3"></rect>'
                   '<path d="M30 48 h18 M30 60 h14" stroke="#B9ADAA" stroke-width="3" stroke-linecap="round"></path>'
                   '<path d="M72 48 h18 M72 60 h14" stroke="#4E0C08" stroke-width="3" stroke-linecap="round"></path>', 'The Flip Side icon')

def col(x, fill, lines, color):
    return (f'<rect x="{x}" y="40" width="54" height="120" rx="10" fill="{fill}" stroke="#4E0C08" stroke-width="2"></rect>' +
            ''.join(f'<path d="M{x+10} {62+i*22} h{34 - (i % 2) * 10}" stroke="{color}" stroke-width="3" stroke-linecap="round"></path>' for i in range(lines)))

FIGS = [
    figure(1, 'Dump it', '<rect x="50" y="30" width="100" height="140" rx="12" fill="#FFFFFF" stroke="#4E0C08" stroke-width="2"></rect>'
           + ''.join(f'<path d="M64 {56+i*20} h{70 - (i*13) % 30}" stroke="#B9ADAA" stroke-width="3" stroke-linecap="round"></path>' for i in range(6))
           + '<circle cx="150" cy="36" r="18" fill="#FBE6FC" stroke="#4E0C08" stroke-width="2"></circle><path d="M150 26 v10 l7 5" stroke="#4E0C08" stroke-width="2.4" fill="none" stroke-linecap="round"></path>',
           'Get every “don’t want” out, fast,', 'A list with a timer', 'fs1', 17),
    figure(2, 'Ask why', '<text x="100" y="112" text-anchor="middle" font-family="\'Playfair Display\', Georgia, serif" font-weight="700" font-size="84" fill="#D3302B">?</text>'
           '<path class="w6-tw" d="M150 46 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.4"></path>',
           'find the why underneath each one,', 'A big question mark', 'fs2', 29),
    figure(3, 'Flip it', col(16, '#EDE3DF', 4, '#B9ADAA') + '<path d="M78 100 h40 M108 90 l10 10 -10 10" fill="none" stroke="#D3302B" stroke-width="3" stroke-linecap="round"></path>' + col(130, '#F1F9A6', 4, '#4E0C08'),
           'fill the negative space with what you do want,', 'Two columns with an arrow between', 'fs3', 41),
    figure(4, 'Direction', '<circle cx="100" cy="100" r="62" fill="#FFF4EE" stroke="#4E0C08" stroke-width="2"></circle><path d="M100 50 l14 50 -14 50 -14 -50z" fill="#F1F9A6" stroke="#4E0C08" stroke-width="2"></path><path d="M100 50 l14 50 h-28z" fill="#D3302B"></path>',
           'and now you know which way to steer.', 'A compass pointing up', 'fs4', 57),
]

THEMES = ['Freedom of time', 'Freedom in money', 'Freedom of choice', 'Belonging', 'Connection', 'Calm', 'Health and energy', 'Creativity', 'Purpose', 'Security', 'Being seen', 'Rest', 'Adventure', 'Ease']

HERE = os.path.dirname(os.path.abspath(__file__))
CSS = open(os.path.join(HERE, 'flip.css'), encoding='utf-8').read()

HEAD_ICONS = {
    'x': '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#D3302B"></circle><path d="M8 8 L16 16 M16 8 L8 16" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"></path></svg>',
    'q': '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#E890EC"></circle><text x="12" y="17" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="15" fill="#4E0C08">?</text></svg>',
    'tick': '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#F1F9A6" stroke="#4E0C08" stroke-width="1.6"></circle><path d="M7 12.5 L10.5 16 L17 8.5" fill="none" stroke="#4E0C08" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></path></svg>',
}
MAP_HEAD = ('<div class="fs-head">'
            f'<div class="fh fh1">{HEAD_ICONS["x"]}<span><b>I don’t want</b><small>Current reality</small></span></div>'
            f'<div class="fh fh2">{HEAD_ICONS["q"]}<span><b>Why?</b><small>What’s underneath</small></span></div>'
            f'<div class="fh fh3">{HEAD_ICONS["tick"]}<span><b>I want</b><small>Desired reality</small></span></div></div>')

EXAMPLE_ROWS = [
    ('Sleeping in and rushing my mornings', ['I feel disconnected from my husband', 'My whole day feels chaotic'], ['Slow mornings with my husband', 'Starting the day calm']),
    ('Clothes all over the floor', ['My space feels messy, so my brain does too', 'I feel like I’m failing at being an adult'], ['A calm, tidy home', 'Starting the day calm']),
    ('Back pain and a hunch at my desk', ['I don’t want a hunchback when I’m 80', 'I feel tired and achy'], ['Great posture at 80', 'Energy in my body']),
]
def ex_row(d, ws, ys):
    return ('<div class="fs-row ex"><div class="fs-root"><div class="fs-dt">' + d + '</div></div>'
            '<div class="fs-branch why">' + ''.join(f'<div class="fs-leaf why"><span>{w}</span></div>' for w in ws) + '</div>'
            '<div class="fs-branch want">' + ''.join(f'<div class="fs-leaf want"><span>{y}</span></div>' for y in ys) + '</div></div>')
EXAMPLE = ('<details class="w6-ex"><summary>See how I filled mine in</summary><div class="w6-exb">'
           '<span>A few rows from my own map. Notice “Starting the day calm” comes up twice. That’s an umbrella theme.</span>'
           '<span class="fs-swipe">Swipe across to see your whys and wants <i>→</i></span><div class="fs-map">' + MAP_HEAD + '<div class="fs-rows">' + ''.join(ex_row(*r) for r in EXAMPLE_ROWS) + '</div></div></div></details>')

S_MAP = ('<p class="w6-sub">Start with what you don’t want. Each one gets its own row, and a new empty row pops up as you go. Then add as many whys as you like, and flip them into what you do want. One want can cover lots of whys, or one why can need a few wants.</p>'
         '<div class="fs-timer"><span class="fs-time">{{timeLeft}}</span><button class="{{timerCls}}" onClick="{{timerBtn}}">{{timerLabel}}</button><span class="w6-sub">{{timerNote}}</span></div>' +
         callout('Same why for lots of them? Repeat it. The things that keep coming up are your umbrella themes, the big stuff sitting over everything.', 'lime') +
         EXAMPLE +
         '<span class="fs-swipe">Swipe across to see your whys and wants <i>→</i></span><div class="fs-map">' + MAP_HEAD +
         '<div class="fs-rows"><sc-for list="{{rows}}" as="r" hint-placeholder-count="3"><div class="{{r.cls}}">'
         '<div class="fs-root"><span class="fs-k">I don’t want…</span><textarea class="fs-d" value="{{r.d}}" onChange="{{r.onD}}" placeholder="{{r.ph}}" aria-label="I don’t want"></textarea><sc-if value="{{r.real}}" hint-placeholder-val="{{ true }}"><button class="fs-x" aria-label="Remove this row" onClick="{{r.remove}}">×</button></sc-if></div>'
         '<sc-if value="{{r.real}}" hint-placeholder-val="{{ true }}">'
         '<div class="fs-branch why"><span class="fs-k">Why?</span>'
         '<sc-for list="{{r.whys}}" as="w" hint-placeholder-count="2"><div class="fs-leaf why"><textarea value="{{w.v}}" onChange="{{w.on}}" placeholder="Because…" aria-label="Why"></textarea><button class="fs-lx" aria-label="Remove" onClick="{{w.remove}}">×</button></div></sc-for>'
         '<button class="fs-addb" onClick="{{r.addWhy}}">+ Add a why</button>'
         '<sc-if value="{{r.hasWq}}" hint-placeholder-val="{{ false }}"><div class="fs-quick"><span>Same as before:</span><sc-for list="{{r.wq}}" as="q" hint-placeholder-count="2"><button class="fs-q" onClick="{{q.add}}">{{q.t}}</button></sc-for></div></sc-if>'
         '</div>'
         '<div class="fs-branch want"><span class="fs-k">I want…</span>'
         '<sc-for list="{{r.wants}}" as="y" hint-placeholder-count="2"><div class="fs-leaf want"><textarea value="{{y.v}}" onChange="{{y.on}}" placeholder="So what I actually want is…" aria-label="What I want"></textarea><button class="fs-lx" aria-label="Remove" onClick="{{y.remove}}">×</button></div></sc-for>'
         '<button class="fs-addb" onClick="{{r.addWant}}">+ Add a want</button>'
         '<sc-if value="{{r.hasYq}}" hint-placeholder-val="{{ false }}"><div class="fs-quick"><span>Same as before:</span><sc-for list="{{r.yq}}" as="q" hint-placeholder-count="2"><button class="fs-q" onClick="{{q.add}}">{{q.t}}</button></sc-for></div></sc-if>'
         '</div></sc-if>'
         '</div></sc-for></div></div>'
         '<span class="fs-count">{{flipNote}}</span><span class="fs-auto">{{autoNote}}</span>')

S_THEMES = ('<p class="w6-sub">Read back over your map, especially the “I want” column. What keeps coming up? Pick your top three.</p>'
            '<span class="qtext">Choose your themes</span>' + chips('themes', 14) +
            '<div class="fs-add"><input class="line fs-in" value="{{newTheme}}" onChange="{{on.newTheme}}" placeholder="Add my own theme…"><button class="ghost" onClick="{{addTheme}}">+ Add</button></div>'
            '<sc-if value="{{themeLine}}" hint-placeholder-val="{{ false }}"><div class="w6-plan"><span class="w6-pl">My top three</span><span class="w6-pt">{{themeLine}}</span><span class="w6-auto">These come with you into Week 8, when you write your North Star and your STAR goal.</span></div></sc-if>')

BODY = f"""<div class="wf-root">
<div class="orb" aria-hidden="true"></div>
{CELEBRATE}
<div style="position: relative; max-width: 980px; margin: 0 auto; padding: 24px 16px 80px; box-sizing: border-box; display: flex; flex-direction: column; gap: 32px">
{header(ICON, 'The Flip Side', 'Every “don’t want” hides a “do want”.', 'You can’t take action toward something if you don’t know what it is. And most of us don’t, not really. But we always know what we don’t want. So start there, find the why, and fill the negative space with what you actually want.', FIGS)}
{intro('Why this works', [
    'Asking “what do you want?” makes most brains go blank. Asking “what don’t you want?” gets the floodgates open.',
    'Every “don’t want” has a why underneath it, and the why is the clue. I didn’t want to keep sleeping in and rushing my mornings. Why? I felt disconnected from my husband and my whole day felt chaotic. So what I actually wanted was slow mornings together and starting the day calm. You don’t need to know how yet. You just need to know what.',
    'Go quick the first time, so your unconscious answers before your overthinking catches up. Then sleep on it and keep adding all week. Every time you change, this page will change too.'
], ['<b>You don’t know what you want</b>, and the STAR goal made your brain go blank.',
    '<b>You know something isn’t working</b> but can’t name what you’d want instead.',
    '<b>You’re about to set goals</b> and want them to be yours, not what you think you should want.'])}
{step('cols', 'Map it out', S_MAP, tour='step1')}
{step('themes', 'Spot your themes', S_THEMES)}
{step('desired', 'My desired reality', field('Put it together in a sentence or two. Completely delulu is allowed.', 'desired', 'e.g. Slow, calm mornings with my husband, a home that feels like a deep breath, and a body that still stands tall at 80.', sub='You don’t need to know how. Just what.') + '<p class="w6-quote">Come back to this all week. Sleep on it, add to it, change it. Every time you change, this page changes too.</p>')}
{save_section(SLUG, 'Keep it', 'Your flip side', 'It saves to your Becoming Book as you go. Add to it any time something pops up. It’s never finished, because you’re not either.', 'The Flip Side', 'What I actually want', 'Start a new page')}
</div>
</div>
"""

JS = open(os.path.join(HERE, 'flip_logic.js'), encoding='utf-8').read()

def build():
    import json
    return page('The Flip Side', BODY, CSS, JS.replace('__THEMES__', json.dumps(THEMES, ensure_ascii=False)))
