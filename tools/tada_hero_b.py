# Option B for the Ta-Da landing page: a calmer top section (for comparing in the playground only)
import re
def hero_b(html):
    a = html.index('<header class="hero">'); b = html.index('</header>', a) + len('</header>')
    old = html[a:b]
    flip = old[old.index('<div class="flip">'):old.rindex('</div>\n</div>\n</div>\n</header>')]
    # fewer sticky notes so the photo can breathe
    flip = re.sub(r'<i class="sn s\d">[^<]*</i>', '', flip)  # no sticky notes
    flip = re.sub(r'<div class="tlist".*?</div>', '', flip, flags=re.S)  # no ta-da list
    new = '''<header class="hero heroB">
<div class="wrap">
<div class="hgrid">
<div>
<p class="eyeB">From procrastination to taking action <span>·</span> 7-day ADHD challenge</p>
<h1>Turn your <s style="white-space:nowrap">to-do’s</s> into <em style="white-space:nowrap">ta-da’s.</em></h1>
<p class="sub" style="margin-top:16px">You know exactly what you need to do.<br>It’s the <em>doing</em> bit that’s got you stuck.</p>
<div class="ctaB"><a class="btn" href="#join"><span>Get it for <s>$67</s> $47 early bird ↓</span></a>
<label class="ccy ccyB"><span>Prices in</span><select class="ccy-sel" aria-label="Show prices in"></select></label></div>
</div>
''' + flip + '''</div>
</div>
</header>'''
    css = '''.heroB{background:linear-gradient(to bottom,rgba(255,244,238,0) 70%,#FFF4EE 100%),radial-gradient(60% 70% at 88% 10%,rgba(244,194,247,.85) 0%,rgba(244,194,247,0) 70%),radial-gradient(55% 60% at 8% 95%,rgba(241,249,166,.75) 0%,rgba(241,249,166,0) 70%),radial-gradient(40% 45% at 55% 55%,rgba(255,179,209,.35) 0%,rgba(255,179,209,0) 70%),#FFF7F3}.heroB::before{display:none}.heroB .hgrid{margin-top:0;align-items:center}.heroB .ph{border-width:0;border-radius:28px;box-shadow:0 18px 40px -18px rgba(78,12,8,.45)!important}.heroB .ph.todo{transform:rotate(-2deg)}.heroB .ph.tada{transform:rotate(2deg) translateY(18px)}.heroB .lab{font-size:16px;padding:2px 12px;border-width:1px}.heroB .arrow{width:48px;height:48px;font-size:22px;border-width:3px}.eyeB{font:700 14px Poppins,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--red)}.eyeB span{color:var(--pink)}.heroB h1{margin-top:10px}.ctaB{display:flex;flex-wrap:wrap;align-items:center;gap:14px 18px;margin-top:26px}.ccyB{font-weight:500;color:#6A5A57}.ccyB select{min-height:30px;font-size:12.5px}
@media(max-width:900px){.heroB .hgrid .flip{order:-1}}
</style>'''
    html = html[:a] + new + html[b:]
    return html.replace('</style>', css, 1)
