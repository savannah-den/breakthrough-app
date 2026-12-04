#!/usr/bin/env python3
"""Builds public/breakthrough.html: the Dec 2026 landing page.

It is the short page from the audit (src/landing/breakthrough-short.html) with Sav's favourite
parts of the long page (public/breakthrough-classic.html) put back in: the globe and numbers,
the loop you can snip, the "because it worked for them" videos, the search-bar questions,
Tahlia / Martina / Vicky / Emma spread through the page, Sav's video with her journey in a
drop-down, the staircase and messages, all the resources, the activities, the app tour,
the option cards with the side-by-side table, and proximity.
"""
import re
import copy
from bs4 import BeautifulSoup

CLASSIC = open('public/breakthrough-classic.html', encoding='utf-8').read()
SHORT = open('src/landing/breakthrough-short.html', encoding='utf-8').read()
c = BeautifulSoup(CLASSIC, 'html.parser')
v = BeautifulSoup(SHORT, 'html.parser')


def frag(html):
    return BeautifulSoup(html, 'html.parser')


def need(x, what):
    assert x is not None, what
    return x


# ---------- the short page's CSS, scoped to .v2 so it can't fight the long page's styles ----------
GLOBAL = {':root': '.v2', '*': '.v2 *', 'html': '.v2', 'body': '.v2', 'footer': '.v2 footer', 'footer a': '.v2 footer a'}


def scope_sel(sel):
    out = []
    for s in sel.split(','):
        s = s.strip()
        out.append(GLOBAL.get(s, '.v2 ' + s))
    return ','.join(out)


def scope_css(css):
    res = []
    for line in css.split('\n'):
        t = line.strip()
        if not t:
            res.append(line)
            continue
        m = re.match(r'^(@media[^{]*)\{(.*)\}$', t)
        if m:
            inner = re.sub(r'([^{}]+)\{', lambda mm: scope_sel(mm.group(1)) + '{', m.group(2))
            res.append(m.group(1) + '{' + inner + '}')
            continue
        m = re.match(r'^([^{]+)\{(.*)$', t)
        res.append(scope_sel(m.group(1)) + '{' + m.group(2) if m else line)
    return '\n'.join(res)


v2css = scope_css(re.search(r'<style>(.*?)</style>', SHORT, re.S).group(1))
v2css = v2css.replace('.v2{scroll-behavior:smooth}', '').replace('.v2{margin:0;background:var(--bg)', '.v2{background:var(--bg)')
EXTRA = r'''
/* ---------- Dec 2026 page: joins the short page and the long page ---------- */
html{scroll-behavior:smooth}
.v2 .bar{position:relative;z-index:5}
.bw-top-globe{padding-top:56px!important;padding-bottom:40px!important}
.bw-top-globe .bw-globe-col{margin-top:0}
/* Sav's journey: same words, calmer layout */
.bw-journey{margin:28px auto 0;max-width:860px;background:#FFF8F4;border:2.5px solid #1F1412;border-radius:26px;box-shadow:6px 6px 0 #F4C2F7;color:#1F1412}
.bw-journey>summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:20px 26px;font:800 clamp(22px,3.4vw,28px) 'Playfair Display',Georgia,serif;color:#4E0C08}
.bw-journey>summary::-webkit-details-marker{display:none}
.bw-journey>summary small{display:block;font:400 15px Poppins,system-ui,sans-serif;color:#6A5A57;margin-top:2px}
.bw-journey>summary::after{content:'+';flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#F1F9A6;border:2px solid #1F1412;font:700 24px Poppins,sans-serif;color:#1F1412}
.bw-journey[open]>summary::after{content:'–'}
.bw-journey .bw-sav-in{padding:4px 22px 30px!important;margin:0!important;max-width:none!important}
.bw-journey .bw-chunk{margin:0!important;padding:26px 0!important;border-top:1.5px dashed #E4D6D1}
.bw-journey .bw-chunk:first-child{border-top:0}
.bw-journey .bw-collage{display:flex!important;flex-wrap:wrap;gap:8px;height:auto!important;min-height:0!important;position:static!important}
.bw-journey .bw-collage .bw-fc{position:static!important;transform:none!important;animation:none!important;opacity:1!important;margin:0!important;font-size:14px!important}
.bw-journey .bw-succ{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(min(240px,100%),1fr));gap:12px;height:auto!important;min-height:0!important;position:static!important}
.bw-journey .bw-float{position:static!important;transform:none!important;animation:none!important;opacity:1!important;width:auto!important;max-width:none!important;margin:0!important;inset:auto!important}
/* the course you'll actually finish: only the activities, nudges and the tour */
.bw-nd .bw-brains.simple{display:flex!important;flex-direction:column;gap:18px}
.bw-nd .bw-brains.simple .bw-brain{width:auto!important;grid-column:auto!important}
.bw-nd .b-forget .bw-notifs{margin-top:10px}
/* round 2 */
.v2 .guar-sec{padding:88px 0 80px}
.v2 .guar-sec .guar{max-width:820px;margin:0 auto;padding:36px 40px;gap:26px;border-radius:30px}
.v2 .guar-sec .guar p{font-size:17px;line-height:1.7;margin-top:10px}
@media(max-width:600px){.v2 .guar-sec .guar{flex-direction:column;text-align:center;padding:28px 22px}}
.v2 .out .bw-wa{margin:14px 0 0;max-width:none}
.bw-rrr .v2 .snip{text-align:center;max-width:720px;margin:10px auto 0;font-size:18px}
.sav2{display:grid;gap:28px;align-items:center;max-width:980px}
@media(min-width:860px){.sav2{grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr)}}
.sav2 .bw-sav-clip{margin:0!important}
.sav2 h2{font-size:clamp(34px,5vw,52px)!important;margin:6px 0 14px}
.sav2-txt p{font-size:18px;line-height:1.65}
.sav2-more{color:#A8231F;font-weight:600}
.bw-journey .bw-sav-in{position:relative}
.bw-journey .bw-chunk{padding:26px 0 26px 30px!important;border-top:0!important;border-left:2px solid #E4D6D1;position:relative}
.bw-journey .bw-chunk::before{content:'';position:absolute;left:-7px;top:32px;width:12px;height:12px;border-radius:50%;background:#FFF8F4;border:2px solid #A8231F}
.bw-journey .bw-k,.bw-journey .bw-punch{font-family:'Playfair Display',Georgia,serif!important;font-size:22px!important;color:#4E0C08!important;letter-spacing:0!important;text-transform:none!important;margin:0 0 12px!important}
.bw-journey .bw-ss-row{display:block!important}
.bw-journey .bw-ss-list li{background:none!important;border:0!important;padding:2px 0!important;font-size:16px}
.bw-journey .j-aaa{font-family:'Playfair Display',Georgia,serif;font-size:26px;font-weight:800;color:#A8231F;margin:4px 0 8px}
.bw-journey .j-small,.bw-journey .j-steps{font-size:15.5px;color:#463A38;line-height:1.65;margin:8px 0}
.bw-journey .j-steps{padding-left:20px}
.bw-journey .j-feels{font-family:'Playfair Display',Georgia,serif;font-style:italic;font-size:18px;line-height:1.8;color:#6A5A57;margin:0}
.bw-journey .bw-dcards{display:grid!important;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))}
.bw-journey .bw-did-h{font-family:'Playfair Display',Georgia,serif!important;font-size:26px!important;line-height:1.25!important;color:#4E0C08!important;margin:0 0 16px!important}
.v2 .sec.loopsec{padding-bottom:20px}
.bw-journey .j-learnt{background:#fff;border:1.5px solid #1F1412;border-radius:18px;padding:18px}
.bw-journey .j-learnt b{font-family:'Playfair Display',Georgia,serif;font-size:30px;color:#4E0C08;display:block}
.bw-journey .j-learnt span{font-size:14px;color:#6A5A57}
.bw-journey .j-learnt p{font-size:14px;line-height:1.7;margin:10px 0 0}
.bw-journey .bw-learnt span{background:#fff!important;box-shadow:none!important;border:1.5px solid #E4D6D1!important;color:#1F1412!important;font-weight:500!important}
.bw-journey .bw-float{background:#fff!important;box-shadow:none!important;border:1.5px solid #E4D6D1!important;border-radius:16px!important}
.bw-journey .bw-x li::before,.bw-journey .bw-ok-list li::before{filter:grayscale(.2)}
.nd-how{background:none!important;padding:0!important;margin:28px 0}
.nd-how .bw-how-in{padding:0!important}
.act-pair{display:flex!important;flex-direction:column;gap:10px;flex:none}
.act-proof .bw-wa{margin:0;max-width:none;width:100%}
.nd-xp{margin-top:0}
.r3x{padding:56px 0;background:#FCF5F2}
.r3x-k{text-align:center;margin:0!important}
.r3x h2{text-align:center;font-family:'Playfair Display',Georgia,serif;font-size:clamp(30px,4vw,44px);color:#4E0C08;margin:4px 0 28px}
.r3x-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;max-width:1100px;margin:0 auto}
.r3x-c{position:relative;background:#fff;border:1.5px solid #EDE3DF;border-radius:24px;padding:20px 22px 22px;display:flex;flex-direction:column}
.r3x-c.c1{border-top:6px solid #F4C2F7}.r3x-c.c2{border-top:6px solid #F1F9A6}.r3x-c.c3{border-top:6px solid #FFB27A}
.r3x-pic .bw-rrr-pic{margin:0 auto 6px;max-width:220px}
.r3x-pic svg{display:block;width:100%;height:auto}
.r3x-n{position:absolute;top:14px;left:16px;margin:0!important;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#4E0C08;color:#F1F9A6;font:700 14px/1 Poppins,sans-serif}
.r3x-c h3{margin:6px 0 12px;font-size:20px;line-height:1.3;color:#1F1412;font-weight:600}
.r3x-c h3 b{display:block;font-family:'Playfair Display',Georgia,serif;font-weight:800;font-size:28px;color:#4E0C08}
.r3x-c ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px;font-size:15px;line-height:1.55;color:#463A38}
.r3x-c li{padding-left:18px;position:relative}
.r3x-c li::before{content:'';position:absolute;left:0;top:.62em;width:8px;height:8px;border-radius:50%;background:#E8338A}
.r3x-punch{margin:16px 0 0!important;padding-top:14px;border-top:1.5px dashed #EDE3DF;font-weight:700;font-size:16px;line-height:1.45;color:#1F1412}
@media(max-width:900px){.r3x-grid{grid-template-columns:1fr;max-width:560px}}

.cy-new{max-width:780px;margin:22px auto 6px;text-align:center}
.cy-big{font-family:'Playfair Display',Georgia,serif;font-weight:800;font-size:clamp(24px,3vw,32px);line-height:1.2;color:#4E0C08;margin:0}
.cy-q{font-size:clamp(18px,2vw,21px);font-weight:600;color:#A8231F;margin:14px 0 0!important}
.cy-imagine{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:22px 0 0;text-align:left}
.cy-col{border-radius:18px;padding:16px 18px}
.cy-col.no{background:#FBE6FC}.cy-col.yes{background:#fff;border:1.5px solid #EDE3DF}
.cy-k{margin:0 0 8px!important;font-family:'Patrick Hand SC',cursive;font-size:20px;letter-spacing:.04em;color:#A8231F}
.cy-col ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;font-size:16px;line-height:1.4;color:#1F1412}
.cy-col.no li::before{content:'✕';color:#D3302B;font-weight:700;margin-right:8px}
.cy-col.no li{text-decoration:line-through;text-decoration-color:rgba(211,48,43,.55);text-decoration-thickness:2px}
.cy-col.yes li::before{content:'✓';color:#3E9B4F;font-weight:700;margin-right:8px}
.cy-go{font-weight:700;font-size:18px;color:#1F1412;margin:26px 0 4px!important}
@media(max-width:640px){.cy-imagine{grid-template-columns:1fr}}

.fx{padding:56px 0 48px;background:#FCF5F2}
.fx-k{margin:0!important;text-align:center}
.fx h2{text-align:center;font-family:'Playfair Display',Georgia,serif;font-size:clamp(28px,3.6vw,40px);color:#4E0C08;margin:4px 0 26px}
.fx-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;max-width:1080px;margin:0 auto}
.fx-card{background:#fff;border:1.5px solid #EDE3DF;border-radius:22px;padding:18px 20px 20px;display:flex;flex-direction:column;gap:10px;transition:transform .2s}
.fx-card:hover{transform:translateY(-3px)}
.fx-art svg{display:block;width:100%;max-width:240px;height:auto;margin:0 auto}
.fx-w{display:flex;align-items:center;justify-content:center;gap:10px;margin:0;font-size:22px}
.fx-w s{color:#9A8A87;text-decoration-color:#D3302B;text-decoration-thickness:2px;font-weight:500}
.fx-w b{font-family:'Playfair Display',Georgia,serif;font-weight:800;color:#4E0C08;background:linear-gradient(transparent 58%,#F1F9A6 58%);padding:0 4px}
.fx-to{color:#E8338A;font-weight:700}
.fx-sub{margin:0!important;text-align:center;font-weight:700;font-size:16px;color:#1F1412}
.fx-desc{margin:0!important;text-align:center;font-size:14.5px;line-height:1.5;color:#5A4A47}
.fx-shot{display:block;width:100%;margin-top:6px;border-radius:14px;box-shadow:0 6px 16px rgba(31,20,18,.12)}
.fx-q p{margin:0;font-size:14.5px;line-height:1.55;color:#1F1412}
.fx-q mark{background:linear-gradient(transparent 60%,#F4C2F7 60%);color:inherit;font-weight:600}
.fx-who{margin:0;font-size:13px;font-weight:600;color:#6A5A57;text-align:right}
@media(max-width:900px){.fx-grid{grid-template-columns:1fr 1fr}}
@media(max-width:600px){.fx-grid{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:12px;margin:0 -16px;padding:0 16px 8px;scrollbar-width:none}.fx-grid::-webkit-scrollbar{display:none}.fx-card{flex:0 0 84%;scroll-snap-align:center}.fx-card:hover{transform:none}.fx h2::after{content:'swipe →';display:block;font:600 13px Poppins,sans-serif;color:#A8231F;margin-top:6px}}
.bw-shortwall{padding:6px 0 40px}
.sw-grid{columns:3 260px;column-gap:16px;max-width:1040px;margin:0 auto}
.sw-grid img{display:block;width:100%;margin:0 0 16px;border-radius:14px;box-shadow:0 6px 18px rgba(31,20,18,.12);break-inside:avoid}
@media(max-width:600px){.sw-grid{columns:1}}
.tour2{grid-column:1/-1;display:grid;grid-template-columns:1fr 280px;gap:28px;align-items:center;background:#FBE6FC;border-radius:24px;padding:28px;margin-top:8px}
.tour2-t h3{font-family:'Playfair Display',Georgia,serif;font-size:clamp(24px,2.6vw,30px);color:#4E0C08;margin:2px 0 8px}
.tour2-t p{margin:0;font-size:16px;line-height:1.55;color:#463A38}
.tour2-t .bw-hand{margin:0!important}
.tour2 .bw-run{width:100%;max-width:280px;max-height:none;aspect-ratio:9/16;margin:0;justify-self:center}
@media(max-width:760px){.tour2{grid-template-columns:1fr;padding:22px}.tour2 .bw-run{max-width:240px}}

.hero .hero-wl{margin:24px 0 0;max-width:560px;text-align:left;color:#1F1412}
.hero .hero-wl p{margin:0;max-width:none}
.hero .hero-wl .bw-closed{margin:0 0 8px;font-family:'Patrick Hand SC',cursive;font-size:22px;letter-spacing:2px;color:#B5281E}
.hero .hero-wl .bw-card-h{font:800 24px/1.2 'Playfair Display',Georgia,serif;margin:0 0 6px;color:#1F1412}
.hero .hero-wl .bw-card-p{margin:0 0 14px;font-size:15.5px;line-height:1.55;color:#5A4A47}
.hero .hero-wl .bw-small{margin:10px 0 0;font-size:13px;line-height:1.5;color:#6A5A57}
.hero .hero-wl input{font-size:16px}
.hero h1.prog{font-size:clamp(36px,4.8vw,58px);line-height:1.05;margin:0}
.hero .rrr3{list-style:none;margin:20px 0 0;padding:0;display:flex;flex-direction:column;gap:10px;max-width:560px}
.hero .rrr3 li{display:flex;align-items:center;gap:12px;font:600 clamp(19px,2.2vw,23px)/1.3 Poppins,sans-serif;color:#FFF4EE}
.hero .rrr3 li b{flex:none;box-sizing:border-box;min-width:128px;font-family:'Patrick Hand SC',cursive;font-weight:400;font-size:1.25em;letter-spacing:.06em;padding:2px 14px;border-radius:999px;border:2px solid #1F1412;color:#1F1412;text-align:center;line-height:1.2}
.hero .rrr3 li:nth-child(1) b{background:#F4C2F7}.hero .rrr3 li:nth-child(2) b{background:#F1F9A6}.hero .rrr3 li:nth-child(3) b{background:#FFB27A}
.hero .rrr3 .rr-ic{flex:none;width:54px;height:54px;min-width:54px;filter:url(#rrRough)}
.hero p.led{margin-top:22px}
@media(max-width:600px){.hero .rrr3 li b{min-width:104px}.hero .rrr3 .rr-ic{width:44px;height:44px;min-width:44px}}
.wkl{background:#fff;border:2px solid #1F1412;border-radius:24px;padding:24px;margin:28px 0;box-shadow:6px 6px 0 #F4C2F7}
.wkl h3{font-family:'Playfair Display',Georgia,serif;font-size:26px;color:#4E0C08;margin:2px 0 4px}
.wkl-lede{color:#6A5A57;font-size:15px;margin:0 0 14px}
.wkl .wk{border-top:1.5px solid #EDE3DF}
.wkl .wk>summary{list-style:none;cursor:pointer;display:flex;gap:16px;align-items:flex-start;padding:14px 0}
.wkl .wk>summary::-webkit-details-marker{display:none}
.wkl .wk>summary::after{content:'+';margin-left:auto;font:600 20px Poppins,sans-serif;color:#A8231F}
.wkl .wk[open]>summary::after{content:'–'}
.wkl .wk-n{flex:none;min-width:74px;font-family:'Patrick Hand SC',cursive;letter-spacing:.06em;color:#A8231F;font-size:17px;padding-top:2px}
.wkl .wk-t b{display:block;font-size:16.5px}
.wkl .wk-t span{display:block;font-size:14.5px;color:#6A5A57;line-height:1.5}
.wkl .wk ul{list-style:none;margin:0 0 16px 90px;padding:0;display:flex;flex-direction:column;gap:6px;font-size:14.5px}
.wkl .wk li{display:flex;gap:8px;align-items:baseline}
.wkl .wk li em{margin-left:auto;font-style:normal;color:#6A5A57;font-size:13px;white-space:nowrap}
.wkl .wk li i{font-style:normal;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:#F1F9A6;border:1px solid #1F1412;border-radius:999px;padding:1px 7px}
.wkl .wk.soon{display:flex;gap:16px;padding:14px 0}
@media(max-width:600px){.wkl .wk ul{margin-left:0}.wkl .wk-n{min-width:62px}}

.bw-journey .bw-st-c,.bw-journey .bw-st-a{text-align:left!important;max-width:none!important;margin:0 0 8px!important;color:#1F1412!important}
@media(min-width:900px){.bw-tiers.stack.grid3{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;align-items:start!important;gap:18px!important}.bw-tiers.stack.grid3 .bw-opt.tier{grid-column:auto!important;width:auto!important;max-width:none!important;margin:0!important}}
'''

# ---------- pieces from the long page ----------
cls = lambda name: need(c.find('section', class_=name), name)
qs = {x.get_text(' ', strip=True): x for x in c.find_all('section', class_='bw-q')}
def q(start):
    for k, x in qs.items():
        if k.startswith(start):
            return x
    raise AssertionError(start)

meets = c.find_all('section', class_='bw-meet')
meet = {m.get_text(' ', strip=True).split('·')[0].replace('Meet', '').strip(): m for m in meets}
tahlia, martina, vicky, emma = meet['Tahlia'], meet['Martina'], meet['Vicky'], meet['Emma']
for a in tahlia.find_all('a', href='#alumni'):
    a.parent.decompose()

# Sav: the clip stays up top, her story folds into a drop-down, the globe moves to the top of the page
sav = cls('bw-sav')
globe = need(sav.find('div', class_='bw-globe-col'), 'globe').extract()
story = need(sav.find('div', class_='bw-sav-in'), 'sav story')
det = frag('<div class="bw-wrap"><details class="bw-journey"><summary><span>Sav’s journey<small>From the bottom of the pit to here, in my own words</small></span></summary></details></div>')
dwrap, ddet = det.find('div'), det.find('details')
story.insert_before(dwrap)
ddet.append(story.extract())
# the two lines about "any of that" belong to her story, so they move into the drop-down
stairs_col = need(sav.find('div', class_='bw-stairs-col'), 'stairs col')
tail = frag('<div class="bw-chunk"></div>').div
for k in ('bw-st-c', 'bw-st-a'):
    tail.append(need(stairs_col.find('p', class_=k), k).extract())
story.append(tail)
top_globe = frag('<section class="bw-sav bw-top-globe" aria-label="Sav’s resources around the world"></section>').section
top_globe.append(globe)
need(top_globe.find('h3', class_='bw-globe-h'), 'globe heading').string = 'Empowering high-achieving neurodivergent people globally to step into their power.'
need(top_globe.find('p', class_='bw-globe-p'), 'globe line').string = 'Every pink dot is a country where someone has been forever changed by one of my resources.'

# The course you'll actually finish: activities with what people said about them, gentle nudges (just the app), the tour
nd = cls('bw-nd')
need(nd.find('div', class_='bw-ndproof'), 'ndproof').decompose()
need(nd.find('svg', class_='bw-house'), 'brain characters').decompose()
brains = need(nd.find('div', class_='bw-brains'), 'brains')
brains['class'] = brains.get('class', []) + ['simple']
for k in ['b-pattern', 'b-overwhelm', 'b-dopamine', 'b-why', 'b-sensitive']:
    need(brains.find('div', class_=k), k).decompose()
hands = need(brains.find('div', class_='b-hands'), 'hands')
proof = need(hands.find('div', class_='tier-proof'), 'hands proof').extract()
empty = hands.find('div', class_='br-proof')
if empty is not None and not empty.get_text(strip=True):
    empty.decompose()
need(hands.find('div', class_='bw-oc'), 'activity scroller').insert_after(proof)
forget = need(brains.find('div', class_='b-forget'), 'forget')
for x in forget.find_all('div', class_='br-proof'):
    x.decompose()
order = [hands, forget, need(brains.find('div', class_='tour'), 'tour')]
for x in order:
    x.extract()
for x in order:
    brains.append(x)
tour = order[2]
tour_vid = need(tour.find('div', class_='bw-run'), 'tour video').extract()
tour.replace_with(frag('<div class="tour2"><div class="tour2-t"><p class="bw-hand dark">Want to see it first?</p><h3>Take a quick tour</h3><p>A 75-second run-through of the whole app: your lessons, the activities, your Becoming Book and your daily reps.</p></div></div>'))
brains.find('div', class_='tour2').append(tour_vid)

# Options: graphic per option, side-by-side table, proximity. No ECT, no quiz, no community tier, no mini courses.
opts = cls('bw-opts')
for sel in [('div', 'bw-quiz'), ('a', 'bw-ect2'), ('div', 't-community'), ('div', 't-mini')]:
    need(opts.find(sel[0], class_=sel[1]), sel[1]).decompose()
pe = opts.find('p', class_='px-end')
if pe is not None:
    for a in pe.find_all('a'):
        a.decompose()
opts.find('h2').string = 'Three ways to do Breakthrough'
tiers = need(opts.find('div', class_='bw-tiers'), 'tiers')
tiers['class'] = [k for k in tiers['class'] if k != 'grid3'] + ['grid3']

def set_tier(t, badge, st, price_html, note, btn_text, want):
    for x in t.find_all(['p', 'div'], class_=['bw-badge', 'bw-badge-row']):
        if x.parent is t:
            x.decompose()
    t.find('h3', class_='tier-name').insert_after(frag('<p class="bw-badge soft">' + badge + '</p>'))
    t.find('p', class_='bw-opt-st').string = st
    pr = t.find('p', class_='bw-price')
    pr.clear(); pr.append(frag(price_html))
    pn = t.find('p', class_='bw-pnote')
    if pn is None:
        pr.insert_after(frag('<p class="bw-pnote">' + note + '</p>'))
    else:
        pn.string = note
    a = t.find('a', class_='bw-btn')
    a['href'] = '/apply.html?want=' + want
    a.string = btn_text
    if a.has_attr('data-pick'):
        del a['data-pick']
    fn = t.find('p', class_='bw-fullnote')
    if fn is not None:
        fn.decompose()

ts, tg, to = (need(opts.find('div', class_=k), k) for k in ('t-self', 't-group', 't-one'))
set_tier(ts, 'Doors open 1 Feb', 'No call needed', '<span class="bw-cur" data-aud="997">$997</span><span class="bw-cur-c">AUD</span>', 'or 4 payments of $269', 'Apply now →', 'community')
ts.find('p', class_='bw-tier-k').string = 'The app + the community board'
ts.find('ul', class_='bw-incl').append(frag('<li><span aria-hidden="true" class="bw-em">💬</span><span>The community board, for support between lessons</span></li>'))
set_tier(tg, 'Doors open 1 Feb', 'Only 15 spots · apply, then a quick call', '<span class="bw-cur" data-aud="3700">$3,700</span><span class="bw-cur-c">AUD</span>', 'or 4 payments of $975', 'Apply for the group →', 'group')
set_tier(to, 'Limited spots', 'Apply, then a call with me', '<span class="bw-from">from</span> <span class="bw-cur" data-aud="4997">$4,997</span><span class="bw-cur-c">AUD</span>', 'Payment plans on the call. I design a bespoke program around you.', 'Apply for 1:1 →', '1:1')
SELF_LIST = '<ul><li><span aria-hidden="true" class="bw-em">📱</span><span>Every lesson + activity in the app</span></li><li><span aria-hidden="true" class="bw-em">🧰</span><span>All the tools and resources, for life</span></li><li><span aria-hidden="true" class="bw-em">💬</span><span>The community board</span></li></ul>'
for t, label in ((tg, '＋ Everything in Self-paced'), (to, '＋ Everything in the group')):
    ev = need(t.find('details', class_='bw-every'), 'every')
    ev.find('summary').clear()
    ev.find('summary').append(frag(label + ' <span>tap to see</span>'))
    for k in ev.find_all('p', class_='bw-stack-k'):
        nxt = k.find_next_sibling('ul')
        if 'Community' in k.get_text():
            k.decompose(); nxt.decompose()
        elif 'Self-paced' in k.get_text():
            nxt.replace_with(frag(SELF_LIST))
        elif 'Intimate group' in k.get_text():
            k.string = 'From the group'
for t in (tg, to):
    for el in t.find_all(string=re.compile('Intimate group')):
        el.replace_with(el.replace('Intimate group', 'The group'))
tg.find('h3', class_='tier-name').string = 'The group'
# side-by-side table: drop the community column, the community board is in every option now
table = need(opts.find('table', class_='bw-cmp'), 'table')
for tr in table.find_all('tr'):
    cells = tr.find_all(['th', 'td'], recursive=False)
    if len(cells) == 5:
        cells[2].decompose()
head = table.find('thead').find_all('th')
head[1].find('span').replace_with(frag('<span><span class="bw-cur" data-aud="997">$997</span><span class="bw-cur-c">AUD</span></span>'))
head[2].clear(); head[2].append(frag('The group<span><span class="bw-cur" data-aud="3700">$3,700</span><span class="bw-cur-c">AUD</span></span>'))
for tr in table.find('tbody').find_all('tr'):
    label = tr.find('th').get_text()
    if 'Weekly community Q+A' in label:
        tr.decompose()
    elif 'Community chats' in label:
        tr.find('th').clear(); tr.find('th').append(frag('<span class="bw-em">💬</span> The community board, for support'))
        tr.find_all('td')[0]['class'] = ['y']; tr.find_all('td')[0].string = '✓'
# proximity: three ways in, not four
need(opts.find('div', class_='px-community'), 'px-community').decompose()
for row in opts.find_all('div', class_='px-row'):
    for el in row.find_all(string=re.compile('Intimate group|12 weeks')):
        el.replace_with(el.replace('Intimate group', 'The group').replace('12 weeks', '8 weeks'))
    bar = row.find('div', class_='px-bar')
    if bar is not None:
        bar['aria-label'] = bar['aria-label'].replace('out of 4', 'out of 4')

# ---------- pieces from the short page ----------
vbar = need(v.find('div', class_='bar'), 'bar')
vhero = need(v.find('header', class_='hero'), 'hero')
chips = vhero.find('div', class_='chips')
if chips is not None:
    chips.decompose()
for a in vhero.find_all('a', href='#ways'):
    a['href'] = '#options'
    a.string = 'See the ways in'
# the waitlist card sits at the top, like the long page (replaces the Apply buttons and the doors line)
wl = copy.copy(need(BeautifulSoup(CLASSIC, 'html.parser').find('div', id='waitlist'), 'waitlist card'))
need(wl.find('p', class_='bw-card-h'), 'waitlist heading').string = 'Doors open soon. Secure your spot today.'
for dl in wl.find_all('datalist'):
    old_id = dl['id']; dl['id'] = 'bwf-top-c'
    for i in wl.find_all('input', attrs={'list': old_id}):
        i['list'] = 'bwf-top-c'
cta = need(vhero.find('div', class_='cta'), 'hero cta')
nxt = cta.find_next_sibling('p')
if nxt is not None and 'Doors open' in nxt.get_text():
    nxt.decompose()
wl['class'] = wl.get('class', []) + ['hero-wl']
cta.replace_with(wl)
secs = {x.get('aria-labelledby'): x for x in v.find_all('section')}
feel, outs, fit, faq, final = secs['h-feel'], secs['h-outs'], secs['h-fit'], secs['h-faq'], secs['h-final']
guar = need(secs['h-ways'].find('div', class_='guar'), 'guarantee')
guar_sec = frag('<section class="sec guar-sec" aria-label="Guarantee"><div class="wrap"></div></section>').section
guar_sec.find('div').append(guar)
footer = need(v.find('footer'), 'footer')
vscript = re.search(r'(<script>\n\(function \(\) \{.*?</script>)', SHORT, re.S).group(1)
vscript = vscript.replace("a.href = CHECKOUT;", "a.href = CHECKOUT;").replace("'#ways'", "'#options'").replace('href="#ways"', 'href="#options"')


def v2(*parts):
    return '<div class="v2">' + ''.join(str(p) for p in parts) + '</div>'



# ================= round 2 (Sav's notes, 2 Dec) =================
import copy
ALLFIG = BeautifulSoup(CLASSIC, 'html.parser').find_all('figure', class_='bw-wa')
used = set()
def fig(*kws):
    for kw in kws:
        for f in ALLFIG:
            t = re.sub(r'\s+', ' ', f.get_text()).lower()
            if kw.lower() in t and id(f) not in used:
                used.add(id(f))
                return copy.copy(f)
    raise AssertionError(kws)

# 1. The loop: just the diagram you can snip, explained the simple way
rrr = cls('bw-rrr')
rrr_head = need(rrr.find('div', class_='bw-rrr-head'), 'rrr head').extract()
# Regulate. Rewire. Rise. broken down, with the hand-drawn pictures from the long page
RRR = [
    ('Regulate', 'your nervous system', [
        'Imagine building a nervous system that didn’t sound the alarm in your body every time you thought something was going to go wrong.',
        'Imagine a nervous system that wasn’t constantly functioning from fight, one resilient enough to weather any storm.',
        'Imagine your capacity to deal with what life throws at you being so big, everything was water off a duck’s back.'],
     'No more overreacting. No more meltdowns. No more emotional dysregulation.'),
    ('Rewire', 'your brain', [
        'Imagine a reality where you didn’t overthink everything all the time.',
        'Where you didn’t procrastinate and weren’t paralysed by tasks.',
        'Where you didn’t lash out at your loved ones, and actually listened instead.',
        'Where you could start a new habit and make it last.',
        'Imagine what you could create in life if your new default setting was joy and positivity instead of doom and negativity.'],
     'Imagine how much more in control you’d feel with the guidebook to your own brain.'),
    ('Rise', 'to meet your potential', [
        'What if you were made to do more than you ever thought possible, and the only thing standing in your way is your own mind?',
        'Imagine if you could rise above the roadblocks put in your way, like the labels that tell you you can’t.',
        'Imagine if the dreams you have could actually come true, and all you needed to do was reach out and grab them.'],
     'It really is that easy when you’ve rewired your brain and finally believe you can.'),
]
pics = rrr_head.find_all('div', class_='bw-rrr-pic')
rr_html = '<section class="r3x" aria-labelledby="r3x-h"><div class="bw-wrap"><p class="bw-hand dark r3x-k">My Breakthrough signature method</p><h2 id="r3x-h">Regulate. Rewire. Rise.</h2><div class="r3x-grid">'
for i, (w, rest, lines, punch) in enumerate(RRR):
    rr_html += '<article class="r3x-c c' + str(i + 1) + '"><div class="r3x-pic"></div><p class="r3x-n">' + str(i + 1) + '</p><h3><b>' + w + '</b> ' + rest + '</h3><ul>' + ''.join('<li>' + x + '</li>' for x in lines) + '</ul><p class="r3x-punch">' + punch + '</p></article>'
rr_html += '</div></div></section>'
r3x = frag(rr_html).section
for box, pic in zip(r3x.find_all('div', class_='r3x-pic'), pics):
    box.append(copy.copy(pic))
cyc = need(rrr.find('div', id='cycle'), 'cycle')
first = cyc.find('div', class_='bw-wrap')
for k in ('bw-cy-head', 'cy2'):
    x = first.find('div', class_=k, recursive=False)
    if x is not None and 'two' not in (x.get('class') or []):
        x.decompose()
for x in first.find_all('div', class_='bw-cy-head'):
    x.decompose()
loop_txt = need(v.find('section', attrs={'aria-labelledby': 'h-loop'}), 'v2 loop')
snip = loop_txt.find('p', class_='snip').extract()
loop_txt['class'] = loop_txt.get('class', []) + ['loopsec']
snip.decompose()
many = need(first.find('p', class_='cy-many'), 'one of many')
many.replace_with(frag('''<div class="cy-new">
<p class="cy-big">The definition of insanity is repeating the same patterns and expecting a different outcome.</p>
<p class="cy-q">What could your life look like if you broke all your ADHD loops?</p>
<div class="cy-imagine"><div class="cy-col no"><p class="cy-k">Imagine no more…</p><ul><li>overthinking</li><li>overwhelm</li><li>rumination</li><li>anxiety</li><li>“what if” doom spirals</li><li>perfectionism</li><li>task paralysis</li></ul></div>
<div class="cy-col yes"><p class="cy-k">Imagine if you just…</p><ul><li>got shit done</li><li>did the thing without doom spiralling about it or avoiding it</li><li>made decisions easily</li><li>stopped caring what people thought</li><li>lived your life exactly how you want</li></ul></div></div>
<p class="cy-go">Apply for the Breakthrough program and find out.</p>
</div>'''))

# 1b. The short messages come out of the big wall and sit right under "Because it worked for them"
SHORT_MSGS = ['tw-23', 'tw-13', 'tw-20', 'tw-05', 'tw-18', 'tw-09', 'tw-21', 'tw-19', 'tw-08', 'tw-24', 'tw-14']
wallsec = cls('bw-wallsec')
short_sec = frag('<section class="bw-shortwall" aria-label="What they said"><div class="bw-wrap"><div class="sw-grid"></div></div></section>').section
grid = short_sec.find('div', class_='sw-grid')
for name in SHORT_MSGS:
    im = need(wallsec.find('img', src='/img/landing/' + name + '.jpg'), name)
    grid.append(im.extract())

# 1c. What changes for you: the hand-drawn flips from the long page, each with the real screenshot of their message
CB = BeautifulSoup(CLASSIC, 'html.parser')
flip_src = need(CB.find('section', class_='bw-flip'), 'flips')
hand_defs = need(CB.find('filter', id='bw-hand'), 'hand filter').find_parent('svg')
# (from word, to word shown, heading, what it means, screenshot, who)
FLIPS = {
    'Anxiety': ('Anxiety', 'Calm', 'A calm nervous system', 'Bounce back from stress faster, so the big days stop wiping you out.', 'tw-15', 'Martina'),
    'Chaos': ('Chaos', 'Order', 'Less overthinking', 'Thoughts that actually serve you, and the life you want to build.', 't-zoe-control', 'Zoe'),
    'Overwhelm': ('Overwhelm', 'Action', 'Action without waiting to feel ready', 'Real steps toward your goals, in tiny doable reps.', 'tw-10', 'a Breakthrough client'),
    'Fear': ('Fear', 'Confidence', 'Rejection that doesn’t ruin your week', 'Stop one tiny moment from turning into days of spiralling.', 'tw-01', 'Lelia'),
    'Confusion': ('Confusion', 'Clarity', 'No more self-sabotage', 'Find the beliefs that kept you small, and collect proof of who you really are.', 'tw-22', 'Emma'),
    'Avoidance': ('Bottling it up', 'Feeling it', 'Feelings you can feel', 'Name it, feel it safely and let it move, instead of bottling it up or exploding.', 'tw-03', 'Anna'),
}
flips = frag('<section class="fx" aria-labelledby="fx-h"><div class="bw-wrap"><p class="bw-hand dark fx-k">What changes for you</p><h2 id="fx-h">Chaos into order. In their words.</h2><div class="fx-grid"></div></div></section>').section
flips.insert(0, copy.copy(hand_defs))
fgrid = flips.find('div', class_='fx-grid')
for row in flip_src.find_all('div', class_='bw-turnrow2'):
    fl = row.find('div', class_='bw-fl')
    words = re.sub(r'\s+', ' ', fl.find('p').get_text(' ', strip=True))
    m = re.search(r'(\w+) into (\w+)$', words)
    if not m or m.group(1) not in FLIPS:
        continue
    a, z, sub, desc, shot, who = FLIPS[m.group(1)]
    card = frag('<div class="fx-card"><div class="fx-art"></div><p class="fx-w"><s>' + a + '</s><span class="fx-to" aria-hidden="true">→</span><b>' + z + '</b></p><p class="fx-sub">' + sub + '</p><p class="fx-desc">' + desc + '</p><img class="fx-shot" loading="lazy" src="/img/landing/' + shot + '.jpg" alt="A message from ' + who + '"></div>').div
    card.find('div', class_='fx-art').append(copy.copy(fl.find('svg')))
    fgrid.append(card)
# those screenshots now live here, so they come out of the big wall below
for shot in ('tw-15', 'tw-10', 'tw-01', 'tw-22', 'tw-03'):
    x = cls('bw-wallsec').find('img', src='/img/landing/' + shot + '.jpg')
    if x is not None:
        x.decompose()

# 2. What changes for you: their real messages
OUTQ = ['PASSED my theoretical exam', 'boundaries with my mum', 'thought ladder', 'patterns of disassociating', 'playing the piano', 'procrastinating']
for o, kw in zip(outs.find_all('div', class_='out'), OUTQ):
    o.find('q').replace_with(fig(kw))

# 3. Sav: no photo, the video next to "I've been exactly where you are."
intro = need(sav.find('div', class_='bw-sav-intro'), 'sav intro')
clip = need(intro.find('div', class_='bw-sav-clip'), 'clip').extract()
intro.clear()
intro['class'] = ['bw-wrap', 'bw-sav-intro', 'sav2']
intro.append(clip)
intro.append(frag('<div class="sav2-txt"><p class="bw-hand dark">Hey, I’m Sav</p><h2>I’ve been exactly where you are.</h2><p>Now I’m an autistic and ADHD neuro-linguistic programming coach, here to help you regulate your nervous system, rewire your brain, and rise to meet your neurospicy potential.</p><p class="sav2-more">Want the whole story? Open my journey below.</p></div>'))

# 4. Sav's journey: same words, no cartoons
for svg in story.find_all('svg'):
    if svg.find_parent('div', class_='puzzle') is None:
        svg.decompose()
aaa = story.find('div', class_='bw-aaa')
if aaa is not None:
    aaa.replace_with(frag('<p class="j-aaa">Anxiety. ADHD. Autism.</p>'))
eq = story.find('div', class_='bw-eq')
if eq is not None:
    eq.replace_with(frag('<p class="j-small"><b>Relief</b>, because I finally knew why I’d struggled for so long. <b>Grief</b>, for the easy life I thought I’d have. And <b>confusion</b>, torn in two.</p>'))
hole = story.find('div', class_='bw-hole2')
if hole is not None:
    lines = [re.sub(r'^\d+\s*', '', h.find('p').get_text(' ', strip=True) if h.find('p') else h.get_text(' ', strip=True)) for h in hole.find_all('div', class_='hr')]
    lines = [re.sub(r'^(info[ ,]*)+', '', re.sub(r'^\d+\s*\d*\s*', '', l)).strip() for l in lines]
    hole.replace_with(frag('<ol class="j-steps">' + ''.join('<li>' + l + '</li>' for l in lines) + '</ol>'))
col = story.find('div', class_='bw-collage')
if col is not None:
    words = [x.get_text(' ', strip=True).lstrip('? ').strip() for x in col.find_all('span', class_='bw-fc')]
    col.replace_with(frag('<p class="j-feels">' + ' · '.join(words) + '</p>'))
rs = story.find('div', class_='rs')
if rs is not None:
    items = [i.get_text(' ', strip=True) for i in rs.find_all('i')]
    rs.replace_with(frag('<div class="bw-dc j-learnt"><b>5+ years</b><span>of learning everything I could get my hands on</span><p>' + ' · '.join(items) + '</p></div>'))
for i in story.find_all('i'):
    if i.parent is not None and i.parent.get('class') and ('bw-float' in i.parent.get('class')):
        i.decompose()
for sp in story.select('.bw-learnt span'):
    sp.string = re.sub(r'^[^\w(]+', '', sp.get_text()).strip()
for el in story.find_all(string=re.compile(r'[\U0001F300-\U0001FAFF☀-➿]')):
    if el.parent.name not in ('script', 'style'):
        el.replace_with(re.sub(r'[\U0001F300-\U0001FAFF☀-➿️‍]+\s*', '', el))

# 5. The staircase and the pit go
stairs_col.decompose()

# 6. "Everything in your pocket" moves into the course section; the long resources section goes
xpanels = need(c.find('div', class_='bw-xpanels'), 'xpanels').extract()
how_in = need(cls('bw-how').find('div', class_='bw-how-in'), 'how').extract()
nd_wrap = nd.find('div', class_='bw-wrap')
nd_intro = nd_wrap.find('p', class_='bw-intro')
pocket = frag('<div class="bw-how nd-how"></div>').div
pocket.append(how_in)
nd_intro.insert_after(pocket)

# 7. Each activity carries its own message, so they scroll together
row = need(hands.find('div', class_='bw-oc-row'), 'oc row')
ACT = {'whatif': ('What If',), 'blueprint': ('meltdown',), 'vagal': ('regulate me', 'regulat'), 'ub': ('bridge exercise today about how',), 'rewind': ('rewind',),
       'comehome': ('grounding',), 'box': ('limiting belief audit',), 'proof': ('remembered about the proof portfolio', 'proof portfolio'), 'breathe': ('3:30am', 'breathwork'), 'star': ('STAR goal',), 'setup': ('time blocking',)}
for tool in row.find_all('div', class_='bw-oc-tool', recursive=False):
    btn = tool.find('button')
    k = btn.get('data-tool') if btn else None
    if k not in ACT:
        tool.decompose(); continue
    pk = tool.find('p', class_='bw-pair-k')
    if pk is not None:
        pk.decompose()
    box = frag('<div class="act-proof"></div>').div
    box.append(fig(*ACT[k]))
    tool.append(box)
    tool['class'] = tool['class'] + ['act-pair']
proof.decompose()
hands.find('div', class_='bw-oc').insert_after(xpanels)
xpanels['class'] = xpanels.get('class', []) + ['nd-xp']

# 8. What each week is for (tap a week for every lesson, for the people who want it all)
weeks = []
for pane in BeautifulSoup(CLASSIC, 'html.parser').find_all('div', class_='bw-jw-pane'):
    sp = pane.find('span'); bb = pane.find('b'); why = pane.find('p')
    lis = pane.find_all('li')
    weeks.append((sp.get_text(strip=True), bb.get_text(strip=True), why.get_text(' ', strip=True) if why and 'bw-wk' in ' '.join(why.get('class') or ['bw-wk']) else '', lis))
wk_html = '<div class="wkl"><p class="bw-hand dark">What it looks like</p><h3>Eight weeks, one step at a time</h3><p class="wkl-lede">Here’s what each week is for. Want every lesson? Tap a week.</p>'
# Sav's words for each week (Dec 2026); weeks without lessons on the page yet show their title and why, no list
WEEK_COPY = {
    'Week 1': ('Set yourself up for success', 'A 10-part mini course so this is the course you actually finish: visual anchors, time blocking, habit stacking, roadblocks, accountability and more.'),
    'Week 2': ('The Foundations', 'Understand how your neurospicy brain and body really work, and the keys to a long-term regulated nervous system.'),
    'Week 3': ('The Reality Framework', 'The real secret behind why you’ve struggled so much in the past, and how to fix it.'),
    'Week 4': ('Looking Deeper', 'Understand other people, your triggers and your patterns, and learn how to function in a world that wasn’t built for you.'),
    'Week 5': ('Emotions', 'Get out of your head and back into your body, name what you feel and let it move through you. Delete the overthinking and the overwhelm. A calmer YOU awaits.'),
    'Week 6': ('Rewire your brain', 'Finally start believing the disability is actually a superpower.'),
    'Week 7': ('Your supercomputer brain', 'Learn how to harness your supercomputer brain and start designing a path forward into a future that is fulfilling, inspiring and electric.'),
    'Week 8': ('Your new identity', 'Step into your new and improved identity. Know who you are, what you’re meant to do, and ACTUALLY DO IT.'),
}
weeks = [(n, WEEK_COPY.get(n.replace(' · start here', ''), (t, w))[0], WEEK_COPY.get(n.replace(' · start here', ''), (t, w))[1], l) for n, t, w, l in weeks]
weeks.append(('Bonus', 'Money Magic', 'Money, mindset, manifest, magic: the secret to magnetising more money than ever before.', []))
for name, title, why, lis in weeks:
    soon = not lis
    if soon:
        wk_html += '<div class="wk soon"><span class="wk-n">' + name + '</span><span class="wk-t"><b>' + title + '</b><span>' + why + '</span></span></div>'
        continue
    items = ''.join('<li class="' + ('act' if 'act' in (li.get('class') or []) else 'les') + '">' + ('<i>Activity</i>' if 'act' in (li.get('class') or []) else '') + (li.find('span', class_='t').get_text(strip=True) if li.find('span', class_='t') else li.get_text(' ', strip=True)) + (('<em>' + li.find('span', class_='m').get_text(strip=True) + '</em>') if li.find('span', class_='m') else '') + '</li>' for li in lis)
    wk_html += '<details class="wk"><summary><span class="wk-n">' + name.replace(' · start here', '') + '</span><span class="wk-t"><b>' + title + '</b><span>' + why + '</span></span></summary><ul>' + items + '</ul></details>'
wk_html += '</div>'
pocket.insert_after(frag(wk_html))

body = '\n'.join(str(x) for x in [
    v2(vbar, vhero),
    top_globe,
    v2(feel),
    q('How does it work'), v2(loop_txt), rrr, r3x,
    q('How do I know'), cls('bw-3w'), short_sec,
    flips,
    tahlia,
    q('How can I trust'), sav,
    martina,
    cls('bw-wallsec'),
    vicky,
    q('I’ve never finished'), nd,
    emma,
    opts,
    v2(guar_sec, fit, faq, final, footer),
])

# ---------- assemble: the long page's head + scripts, the new body ----------
head_end = CLASSIC.index('<body>')
start = CLASSIC.index('<div class="bw">') + len('<div class="bw">')
scripts = CLASSIC[CLASSIC.index('<script>', CLASSIC.index('\n</div>\n<script>')):CLASSIC.index('</body>')]
headp = CLASSIC[:head_end].replace('</style></head>', EXTRA + v2css + '\n</style></head>')
headp = headp.replace('<title>Breakthrough with Sav · Colour Me Neurospicy</title>', '<title>Breakthrough with Sav · Colour Me Neurospicy</title><!-- Built by tools/build_breakthrough_new.py from src/landing/breakthrough-short.html + public/breakthrough-classic.html. Edit those, not this. -->')
out = headp + '<body><div class="bw">\n' + body + '\n</div>\n' + scripts + vscript + '\n</body></html>\n'
out = out.replace('/* d3 */', '')
open('public/breakthrough.html', 'w', encoding='utf-8').write(out)
print('public/breakthrough.html', len(out))
