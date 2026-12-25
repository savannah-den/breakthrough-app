// The Overthinking Exit Plan emails: the link, the "loop cut" update, and the waitlist confirmation.
// All in the look of the tool itself. Artwork lives in /img/email/exit.
const SITE = 'https://app.colourmeneurospicy.com.au';
const TOOL = SITE + '/exit-overthinking-free';
const IMG = SITE + '/img/email/exit/';
const PF = "'Playfair Display',Georgia,'Times New Roman',serif", SA = "'Poppins',Arial,Helvetica,sans-serif", HA = "'Reenie Beanie','Bradley Hand','Comic Sans MS',cursive";
const INK = '#2A0604', OX = '#350A16', CR = '#FFF8F4', LIME = '#F1F9A6', PINK = '#FFB8FF', RED = '#A8231F';
const DARK = 'background-color:#350A16;background-image:linear-gradient(180deg,#350A16 0%,#6E1B38 52%,#8A3A35 100%)';
const PALE = 'background-color:#F9CDBE;background-image:linear-gradient(160deg,#F7B9CF 0%,#FAC9A4 58%,#FBE9A8 100%)';
const TYPES = [['whatif', 'What if', 'What ifs'], ['assume', 'Assumptions', 'Assumptions'], ['replay', 'Rumination', 'Rumination'], ['decide', 'Indecision', 'Indecision'], ['critic', 'Inner critic', 'Your inner critic']];
const LOOP = { whatif: 'what if', assume: 'assumption', replay: 'rumination', decide: 'indecision', critic: 'inner critic' };
const SIZE = ['an ant', 'a mouse', 'a cat', 'a dog', 'a horse', 'an elephant'];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const and = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const link = (id, q) => TOOL + '?open=1' + (q ? '&' + q + '=1' : '') + (id ? '&l=' + id : '');

const btn = (href, t, dark) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td align="center" bgcolor="${dark ? INK : LIME}" style="background-color:${dark ? INK : LIME};border-radius:999px"><a href="${href}" style="display:inline-block;padding:18px 40px;font-family:${SA};font-size:17px;font-weight:600;line-height:1.2;color:${dark ? LIME : INK};text-decoration:none">${t}</a></td></tr></table>`;
const row = (style, inner, bg) => `<tr><td class="pad"${bg ? ` bgcolor="${bg}"` : ''} style="${style}">${inner}</td></tr>`;
const h2 = (t, c) => `<h2 class="h2" style="margin:0;font-family:${PF};font-weight:500;font-size:34px;line-height:1.12;color:${c || INK}">${t}</h2>`;
const p = (t, c, st) => `<p style="margin:14px 0 0;font-family:${SA};font-size:16px;line-height:1.65;color:${c || INK};${st || ''}">${t}</p>`;
const pic = (f, alt, h) => `<tr><td style="padding:0;line-height:0"><img src="${IMG}${f}" width="600" alt="${alt}" style="display:block;width:100%;max-width:600px;height:auto;border:0;font-family:${SA};font-size:14px;line-height:1.5;color:${CR}"></td></tr>`;

function shell({ title, pre, body, stop }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(title)}</title><link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;1,500&family=Poppins:wght@400;500;600&family=Reenie+Beanie&display=swap" rel="stylesheet"><style>body{margin:0;padding:0;background:${INK}}img{border:0}a{color:inherit}@media (max-width:620px){.out{padding:0!important}.wrap{width:100%!important;border-radius:0!important}.pad{padding-left:24px!important;padding-right:24px!important}.h1{font-size:43px!important}.h2{font-size:30px!important}}</style></head>`
    + `<body bgcolor="${INK}" style="margin:0;padding:0;background:${INK}"><div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${esc(pre)}${'&nbsp;&zwnj;'.repeat(60)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${INK}"><tr><td class="out" align="center" style="padding:28px 10px"><table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;border-radius:28px;overflow:hidden;background-color:${OX}">`
    + row(`padding:26px 40px 0;background-color:${OX};font-family:${PF};font-size:18px;color:${CR}`, `Colour Me <i style="color:${PINK}">Neurospicy</i>`, OX) + body
    + `<tr><td class="pad" align="center" bgcolor="${INK}" style="background-color:${INK};padding:44px 40px 40px"><img src="${SITE}/img/email/sav-face.jpg" width="84" height="84" alt="Sav" style="display:block;width:84px;height:84px;border-radius:42px;margin:0 auto 14px"><p style="margin:0;font-family:${HA};font-size:36px;line-height:1;color:${PINK}">Sav xx</p><p style="margin:26px 0 0;font-family:${SA};font-size:13px;line-height:1.8;color:#D9B9B2"><a href="https://www.instagram.com/colour_me_neurospicy/" style="color:${LIME};text-decoration:none">Instagram</a>&nbsp;&nbsp;&nbsp;<a href="mailto:savannah@colourmeneurospicy.com.au" style="color:${LIME};text-decoration:none">savannah@colourmeneurospicy.com.au</a><br><a href="${SITE}/privacy.html" style="color:#D9B9B2">Privacy policy</a>&nbsp;&nbsp;&nbsp;<a href="${stop}" style="color:#D9B9B2">Unsubscribe</a></p><p style="margin:14px 0 0;font-family:${SA};font-size:12.5px;line-height:1.7;color:#B8928C">The Exit Plan is a self-coaching tool, not medical care. If you’re not safe right now, call 000 or Lifeline on 13 11 14 in Australia, or your local emergency number.</p></td></tr></table></td></tr></table></body></html>`;
}
// the bottom of every email: a peek at the full toolkit, and the button that opens the waitlist form
function toolkit(id, joined, lead) {
  return row(`padding:54px 40px 30px;text-align:center;${DARK}`, `<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${PINK}" style="background-color:${PINK};border-radius:99px;padding:7px 18px;font-family:${SA};font-size:14px;font-weight:600;color:${INK}">Coming soon</td></tr></table><h2 class="h1" style="margin:18px 0 0;font-family:${PF};font-weight:500;font-size:46px;line-height:1.02;color:${CR}">Overthinker to<br><i style="color:${LIME}">Action Taker</i></h2>${p(joined ? 'This is what you’re first in line for. A loop cutter for all five types, guided activities to retrain your brain, and the emergency exit for the big ones.' : lead, '#F0D8D6', 'max-width:420px;margin-left:auto;margin-right:auto')}`, OX)
    + pic('toolkit.jpg', 'A peek inside the full toolkit: guided activities, a loop cutter for every type, and the emergency exit')
    + (joined ? '' : row(`padding:34px 40px 54px;${DARK}`, btn(link(id, 'waitlist'), 'Join the waitlist'), OX));
}
const stopLink = (id) => SITE + '/.netlify/functions/lead?stop=' + (id || '');

// 1. the link, the first time they put their details in
function exitPlanEmail({ first, id, later, joined }) {
  const n = esc(first || 'friend');
  return { subject: later ? 'For the next time your brain won’t shut up' : 'Your Overthinking Exit Plan (save this one)', html: shell({ title: 'Your Overthinking Exit Plan', pre: 'Your way out of the loop, any time you need it.', stop: stopLink(id), body:
    row(`padding:34px 40px 0;background-color:${OX}`, `<h1 class="h1" style="margin:0;font-family:${PF};font-weight:500;font-size:54px;line-height:1;color:${CR}">The Overthinking <i style="color:${LIME}">Exit Plan</i></h1>${p(later ? `It’s ready and waiting, ${n}. Next time your brain starts spinning, open this email and tap the button.` : `It’s yours, ${n}. Next time your brain starts spinning, open this email and tap the button.`, '#F0D8D6')}`, OX)
    + pic('hero.jpg', 'Sav with a tornado of thoughts spinning above her head')
    + row(`padding:30px 40px 46px;${DARK}`, btn(link(id), 'Open my Exit Plan') + p('Keep this email. The button works any time.', '#F0D8D6', 'text-align:center;font-size:14.5px'), OX)
    + row(`padding:52px 40px 26px;text-align:center;${PALE}`, h2('Dump it. Flip it. Get out.') + p('Two minutes, one loop at a time.'), '#F9CDBE')
    + pic('inside.jpg', 'Inside the Exit Plan: how big it feels, flipping the coin, and out the other side')
    + row(`padding:48px 40px 50px;background-color:#FBE9A8`, `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td width="104" valign="top"><img src="${SITE}/icons/spiralling-192.png" width="84" height="84" alt="" style="display:block;width:84px;height:84px;border-radius:20px"></td><td valign="middle">${h2('Put it on your phone')}${p('One tap away when the loop starts. I’ll show you how, with pictures.')}</td></tr></table><div style="height:26px;line-height:26px">&nbsp;</div>${btn(link(id, 'phone'), 'Show me how', 1)}`, '#FBE9A8')
    + toolkit(id, joined, 'The Overthinking Exit Plan gets you out of the loop you’re in. The toolkit has a specific, more in-depth way out of all five.') }) };
}

// 2. every time they cut a loop: this one, and the count so far
function loopEmail({ first, id, type, from, to, loops, joined }) {
  const n = esc(first || 'friend'), by = loops.by || {}, total = loops.total, T = TYPES.find(t => t[0] === type), top = TYPES.slice().sort((a, b) => (by[b[0]] || 0) - (by[a[0]] || 0))[0], topN = by[top[0]] || 0;
  const shrunk = Number.isInteger(from) && Number.isInteger(to) && to < from, max = Math.max(1, topN);
  const list = TYPES.slice().sort((a, b) => (by[b[0]] || 0) - (by[a[0]] || 0)).map(t => { const c = by[t[0]] || 0, w = c ? Math.max(14, Math.round(c / max * 100)) : 0, me = t[0] === type;
    return `<tr><td width="60" style="padding:9px 0"><img src="${IMG}t-${t[0]}.png" width="46" height="46" alt="" style="display:block;width:46px;height:46px${c ? '' : ';opacity:.45'}"></td><td style="padding:9px 0;font-family:${SA};font-size:15.5px;color:${INK}"><span style="font-weight:600">${t[1]}</span>${me ? `<span style="color:${RED}">&nbsp; this one</span>` : ''}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:7px"><tr><td bgcolor="#EFC3A8" style="background-color:rgba(42,6,4,.1);border-radius:9px;line-height:9px;font-size:0">${w ? `<table role="presentation" width="${w}%" cellpadding="0" cellspacing="0" border="0"><tr><td height="9" bgcolor="${RED}" style="background-color:${RED};border-radius:9px;height:9px;line-height:9px;font-size:0">&nbsp;</td></tr></table>` : '&nbsp;'}</td></tr></table></td><td width="52" align="right" valign="bottom" style="padding:9px 0;font-family:${PF};font-size:28px;line-height:1;font-variant-numeric:lining-nums;color:${INK}">${c}</td></tr>`; }).join('');
  const pattern = total > 1 && topN > 1 ? `${topN} of your ${total} loops were ${LOOP[top[0]]} ones. That’s the one to go after.` : 'You might find one type shows up more than the rest. I’ll keep count for you.';
  const left = T ? `You’re out of ${/^[aeiou]/.test(LOOP[type]) ? 'an' : 'a'} ${LOOP[type]} loop. But what about the other four?` : 'You’re out of this one. But what about the next?';
  return { subject: total === 1 ? 'That’s your first loop cut' : `That’s ${total} loops cut` + (T ? `. ${T[1]} this time` : ''), html: shell({ title: 'Loop cut', pre: pattern, stop: stopLink(id), body:
    row(`padding:38px 40px 44px;text-align:center;${DARK}`, `<p style="margin:0;font-family:${PF};font-weight:500;font-size:120px;line-height:1.12;font-variant-numeric:lining-nums;font-feature-settings:'lnum' 1;color:${LIME}">${total}</p><h1 class="h1" style="margin:4px 0 0;font-family:${PF};font-weight:500;font-size:46px;line-height:1.04;color:${CR}">${total === 1 ? 'loop cut' : 'loops cut'}, ${n}</h1>`, OX)
    + (shrunk ? row(`padding:40px 40px 34px;text-align:center;${PALE}`, `<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td valign="bottom"><img src="${IMG}a-${from}.png" width="112" height="112" alt="${cap(SIZE[from])}" style="display:block;width:112px;height:112px;opacity:.55"></td><td valign="middle" style="padding:0 20px;font-family:${SA};font-size:40px;line-height:1;color:${RED}">&rarr;</td><td valign="bottom"><img src="${IMG}a-${to}.png" width="112" height="112" alt="${cap(SIZE[to])}" style="display:block;width:112px;height:112px"></td></tr></table>${p(`It was ${SIZE[from]}. Now it’s ${SIZE[to]}.`, INK, 'font-size:17px')}`, '#F9CDBE') : '')
    + row(`padding:44px 40px 46px;background-color:#FBE4C4`, h2('Your loops so far') + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:18px">${list}</table>${p(pattern, INK, 'margin:20px 0 28px;font-size:17px')}${btn(link(id), 'Cut another one', 1)}${p('I only get the type and the size. What you wrote stays on your phone.', '#7A4A40', 'text-align:center;font-size:13.5px')}<p style="margin:18px 0 0;text-align:center;font-family:${SA};font-size:16px"><a href="${link(id, 'review')}" style="color:${INK};font-weight:600">Let me know what you thought</a></p>`, '#FBE4C4')
    + toolkit(id, joined, left) }) };
}

// 3. they've finished the waitlist form: they're in
function onTheListEmail({ first, id, answers }) {
  const n = esc(first || 'friend'), a = answers || {}, split = (s) => String(s || '').split(/,\s+/).map(x => x.trim()).filter(Boolean).slice(0, 4);
  const lo = (x) => /^I\b/.test(x) ? x : x.charAt(0).toLowerCase() + x.slice(1);
  const L = [['I will use the Exit Plan toolkit when I spiral about', split(a.overthink).map(lo)], ['So I can take back my', split(a.overthinkBack).map(x => lo(x.replace(/^(my|the)\s+/i, '')))], ['And I’ll get to become', split(a.overthinkWho).map(lo)]].filter(x => x[1].length);
  return { subject: `You’re on the list, ${String(first || 'friend').replace(/[\r\n]/g, ' ')}`, html: shell({ title: 'You’re on the list', pre: 'Your spot’s saved. You’ll be the first to know when it opens.', stop: stopLink(id), body:
    row(`padding:46px 40px 50px;text-align:center;${DARK}`, `<img src="${IMG}t-ok.png" width="84" height="84" alt="" style="display:block;width:84px;height:84px;margin:0 auto 22px"><h1 class="h1" style="margin:0;font-family:${PF};font-weight:500;font-size:54px;line-height:1.02;color:${CR}">You’re on<br><i style="color:${LIME}">the list</i></h1>${p(`Your spot’s saved, ${n}. You’ll be the first to know when Overthinker to Action Taker opens.`, '#F0D8D6', 'max-width:400px;margin-left:auto;margin-right:auto')}`, OX)
    + (L.length ? row(`padding:48px 40px 50px;${PALE}`, h2('Look what you built') + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px"><tr><td bgcolor="${INK}" style="background-color:${INK};border-radius:26px;padding:30px 30px 32px"><p style="margin:0;font-family:${PF};font-size:25px;color:${CR}">My way out</p>${L.map(x => `<p style="margin:20px 0 0;font-family:${SA};font-size:14px;line-height:1.5;color:${PINK}">${x[0]}</p><p style="margin:4px 0 0;font-family:${HA};font-size:32px;line-height:1.08;color:${LIME}">${esc(and(x[1]))}</p>`).join('')}</td></tr></table>${p('This came straight to me, and it shapes what goes in the toolkit. Thank you for building it with me.')}`, '#F9CDBE') : '')
    + row(`padding:44px 40px 48px;text-align:center;background-color:#FBE9A8`, h2('Looping before then?') + p('Your free Exit Plan’s right here.', INK, 'margin-bottom:26px') + btn(link(id), 'Open my Exit Plan', 1), '#FBE9A8')
    + toolkit(id, true) }) };
}
module.exports = { exitPlanEmail, loopEmail, onTheListEmail, stopLink, TYPES: TYPES.map(t => t[0]), TOOL };
