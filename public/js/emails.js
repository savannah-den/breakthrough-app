// Branded emails (welcome + call reminders). Same look as the 1:1 invite email: maroon, cream, lime, pink.
// Lives in public/js so the coach dashboard can preview it; the Netlify functions load it via netlify/lib/emails.js.
// img: a function that turns an image name into its URL (the live site by default).
(function () {
// Week 1 is the Set yourself up for success mini course, so course weeks show one higher than their number in the data
const WKN = (n) => { n = Number(n); return n >= 1 ? n + 1 : n; };
const SITE = 'https://app.colourmeneurospicy.com.au';
const C = { bg: '#3A0E0C', card: '#4A1210', line: '#6A2420', lime: '#F2F7AE', pink: '#EFC6EE', cream: '#FCF3EF', ink: '#1E1414', soft: '#F3DCD6', red: '#A3302A' };
const HAND = "'Patrick Hand SC','Trebuchet MS',Arial,sans-serif", SERIF = "'Playfair Display',Georgia,'Times New Roman',serif", SANS = "'Poppins',Arial,Helvetica,sans-serif";
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
const defImg = (site) => (n) => (n === 'logo' ? site + '/icons/icon-192.png' : site + '/img/email/' + n + (/^icons\//.test(n) ? '.png' : '.jpg')); // welcome step pictures: 'welcome/home' etc.

// email apps differ: give every coloured table/cell a bgcolor attribute too, so the maroon/cream always shows
function solid(html) {
  return html.replace(/<(table|td)([^>]*?)style="([^"]*?)background:(#[0-9A-Fa-f]{6})/g, function (m, tag, pre, st, col) { return '<' + tag + ' bgcolor="' + col + '"' + pre + 'style="' + st + 'background-color:' + col; });
}
function shell(o) { return solid(shell0(o)); }
function shell0(o) {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>' + esc(o.title) + '</title>'
    + '<link href="https://fonts.googleapis.com/css2?family=Patrick+Hand+SC&family=Playfair+Display:ital,wght@0,700;0,800;1,700&family=Poppins:wght@400;600&display=swap" rel="stylesheet">'
    + '<style>body{margin:0;padding:0;background:' + C.bg + '}img{border:0;display:block}a{color:' + C.card + '}@media (max-width:620px){.wrap{width:100%!important}.pad{padding-left:22px!important;padding-right:22px!important}.stack{display:block!important;width:100%!important}.h1{font-size:34px!important}.ph{width:100%!important;max-width:280px!important;height:auto!important;margin:0 auto 18px!important}}</style></head>'
    + '<body bgcolor="' + C.bg + '" style="margin:0;padding:0;background:' + C.bg + '">'
    + '<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">' + esc(o.pre) + '</div>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + C.bg + '"><tr><td align="center" style="padding:24px 10px">'
    + '<table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;background:' + C.card + ';border-radius:24px;overflow:hidden;font-family:' + SANS + '">'
    + '<tr><td class="pad" style="padding:22px 36px 18px;border-bottom:1px solid ' + C.line + '"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
    + '<td width="46" style="padding-right:12px"><img src="' + o.img('logo') + '" width="40" height="40" alt="" style="width:40px;height:40px;border-radius:10px"></td>'
    + '<td style="font-family:' + HAND + ';font-size:21px;letter-spacing:2px;color:' + C.lime + '">Colour Me Neurospicy</td>'
    + '<td align="right"><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="right"><tr><td style="background:' + C.lime + ';color:' + C.card + ';font-size:13px;font-weight:600;padding:6px 14px;border-radius:999px;white-space:nowrap">' + esc(o.pill) + '</td></tr></table></td>'
    + '</tr></table></td></tr>'
    + o.body
    + '<tr><td align="center" style="border-top:1px solid ' + C.line + ';padding:20px 36px 26px;font-family:' + SANS + ';font-size:13px;line-height:1.8;color:#D9B9B2">'
    + '<a href="https://www.instagram.com/colour_me_neurospicy/" style="color:' + C.lime + ';text-decoration:none;font-weight:600">Instagram</a>&nbsp;&nbsp;&middot;&nbsp;&nbsp;<a href="mailto:savannah@colourmeneurospicy.com.au" style="color:' + C.lime + ';text-decoration:none;font-weight:600">Email Sav</a>'
    + '<div style="font-family:' + HAND + ';font-size:15px;letter-spacing:2px;margin-top:6px">Colour Me Neurospicy &middot; Breakthrough</div></td></tr>'
    + '</table></td></tr></table></body></html>';
}
function button(href, label, big) {
  return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td align="center" style="background:' + C.lime + ';border:2px solid ' + C.ink + ';border-radius:999px">'
    + '<a href="' + esc(href) + '" style="display:inline-block;padding:' + (big ? '18px 42px' : '15px 36px') + ';font-family:' + SANS + ';font-size:' + (big ? 20 : 18) + 'px;font-weight:600;color:#2A0A08;text-decoration:none">' + label + '</a></td></tr></table>';
}
function signoff(img, line) {
  return '<tr><td class="pad" align="center" style="padding:44px 40px 40px;text-align:center">'
    + '<img src="' + img('sav-face') + '" width="96" height="96" alt="Savannah" style="width:96px;height:96px;border-radius:48px;border:3px solid ' + C.lime + ';margin:0 auto 16px">'
    + '<p style="margin:0 0 6px;font-family:' + SERIF + ';font-style:italic;font-weight:700;font-size:22px;line-height:1.4;color:' + C.cream + '">' + line + '</p>'
    + '<p style="margin:14px 0 0;font-family:' + SERIF + ';font-weight:700;font-size:28px;color:' + C.pink + '">Savannah xx</p></td></tr>';
}

/* ---------- Welcome (new 1:1 client) ---------- */
function step(n, title, time, text, how, pic) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FFFFFF;border:2px solid ' + C.ink + ';border-radius:18px;margin-bottom:12px"><tr>'
    + '<td width="58" valign="top" style="padding:18px 0 18px 16px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="42" height="42" align="center" valign="middle" style="width:42px;height:42px;border-radius:21px;background:' + C.card + ';color:' + C.lime + ';font-family:' + SERIF + ';font-weight:700;font-size:21px">' + n + '</td></tr></table></td>'
    + '<td style="padding:18px 18px 18px 8px">'
    + '<div style="font-family:' + HAND + ';font-size:16px;letter-spacing:1.5px;color:' + C.red + '">' + time + '</div>'
    + '<div style="font-family:' + SERIF + ';font-weight:800;font-size:21px;line-height:1.25;color:' + C.ink + ';margin:2px 0 6px">' + title + '</div>'
    + '<div style="font-size:15px;line-height:1.6;color:#4A3A38">' + text + '</div>'
    + (how ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px"><tr><td style="background:' + C.cream + ';border-radius:12px;padding:10px 14px;font-size:13.5px;line-height:1.6;color:#3A2A28">' + how + '</td></tr></table>' : '')
    + '</td></tr>'
    + (pic ? '<tr><td colspan="2" align="center" style="padding:0 18px 20px"><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td style="background:' + C.card + ';border-radius:22px;padding:8px">'
      + '<img src="' + pic.src + '" width="300" alt="' + esc(pic.alt) + '" style="display:block;width:300px;max-width:100%;height:auto;border-radius:16px"></td></tr></table>'
      + '<div style="font-family:' + HAND + ';font-size:15px;letter-spacing:1px;color:#6A5A57;margin-top:8px">' + pic.cap + '</div></td></tr>' : '')
    + '</table>';
}
function welcomeEmail(o) {
  o = o || {}; const site = o.site || SITE, img = o.img || defImg(site), link = o.link || site + '/1to1', first = esc(o.first || '');
  const body =
    '<tr><td class="pad" style="padding:36px 36px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
    + '<td class="stack" width="230" valign="middle" style="padding-right:24px"><img class="ph" src="' + img('sav-welcome') + '" width="210" alt="Savannah with her arms in the air, celebrating" style="width:210px;height:auto;border-radius:22px;border:4px solid ' + C.lime + '"></td>'
    + '<td class="stack" valign="middle">'
    + '<p style="margin:0 0 10px;font-family:' + HAND + ';font-size:21px;letter-spacing:2px;color:' + C.pink + '">Hiya' + (first ? ' ' + first : '') + '!! Welcome</p>'
    + '<h1 class="h1" style="margin:0 0 14px;font-family:' + SERIF + ';font-weight:800;font-size:38px;line-height:1.1;color:' + C.cream + '">You’re in. Let’s get you set up.</h1>'
    + '<p style="margin:0;font-size:16px;line-height:1.65;color:' + C.soft + '">I’m so excited to be working with you. Your private Breakthrough app is ready, and everything for our time together lives in there.</p>'
    + '</td></tr></table></td></tr>'
    + '<tr><td align="center" style="padding:28px 36px 36px">' + button(link, 'Download your app &rarr;', true)
    + '<p style="margin:10px 0 0;font-size:13px;color:#D9B9B2">' + esc(link.replace(/^https?:\/\//, '')) + '</p></td></tr>'
    + '<tr><td class="pad" style="background:' + C.cream + ';padding:40px 36px 36px;color:' + C.ink + '">'
    + '<p style="margin:0 0 6px;font-family:' + HAND + ';font-size:20px;letter-spacing:2px;color:' + C.red + '">Your game plan</p>'
    + '<h2 style="margin:0 0 8px;font-family:' + SERIF + ';font-weight:800;font-size:32px;line-height:1.15;color:' + C.ink + '">Before our first 1:1 call</h2>'
    + '<p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:#4A3A38">Four things, in this order. Doing them before we meet means we can skip the admin and go straight to the good stuff.</p>'
    + step(1, 'Download the app', 'About 5 minutes',
        'Tap the button above on your phone and log in with this email address. You’ll get a 6-digit code by email, no password needed.',
        '<strong>iPhone:</strong> open it in Safari, tap Share, then <em>Add to Home Screen</em>.<br><strong>Android:</strong> open it in Chrome, tap the ⋮ menu, then <em>Install app</em>.',
        { src: img('sav-phone'), alt: 'Savannah holding up her phone showing the Breakthrough app login screen', cap: 'Pop in your email, get your code, you’re in' })
    + step(2, 'Do your set-up steps', 'About 30 minutes',
        'They’re right on your Home screen: sign your agreement, connect with me on WhatsApp, and do your 3 quick tests (Representational System, Human Design and DISC). Your results save to your profile so I can see them too.',
        null, { src: img('welcome/steps'), alt: 'Before our first call: save the app, sign your agreement, join WhatsApp, your 3 tests, welcome module', cap: 'You’ll see this checklist on your Home screen' })
    + step(3, 'Set yourself up for success', 'Mini course &middot; about 2 hours',
        'Short videos with an activity under each one, so this is the program you actually finish. Find it in the <strong>Course</strong> tab, under Week 1.',
        null, { src: img('welcome/mini'), alt: 'The Set yourself up for success mini course: an intro and 8 short steps', cap: 'Course tab → Week 1' })
    + step(4, 'Setting Intentions', 'About 20 minutes',
        'Anchor into your why and your North Star, then turn them into your lock screen. This one sets you up beautifully for our first session.',
        null, { src: img('welcome/intentions'), alt: 'The Intentions activity: your North Star and your why', cap: 'Right after the mini course' })
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + C.card + ';border-radius:18px;margin-top:8px"><tr><td style="padding:18px 22px">'
    + '<div style="font-weight:600;font-size:15px;color:' + C.lime + ';margin-bottom:4px">Turn on notifications</div>'
    + '<p style="margin:0;font-size:14px;line-height:1.6;color:' + C.soft + '">In the app, go to <strong style="color:' + C.cream + '">Profile</strong> and switch on notifications. The app will remind you about our calls the day before, 2 hours before and 15 minutes before.</p>'
    + '</td></tr></table>'
    + '</td></tr>'
    + signoff(img, 'I can’t wait to see you in there. Let’s go!');
  return { subject: 'Welcome to Breakthrough' + (o.first ? ', ' + o.first : '') + ' ✨ Here’s what to do before our first call', html: shell({ title: 'Welcome to Breakthrough', pre: 'Your private 1:1 app is ready. Here’s exactly what to do before our first call.', pill: '1:1 client', img, body }) };
}

/* ---------- Call reminder (24 hours / 2 hours before) ---------- */
// o: { first, kind: '1:1' | 'Group', start (ISO), tz, lead: '24h' | '2h', zoom, site, img }
function whenText(start, tz) {
  const d = new Date(start), opt = (x) => Object.assign({ timeZone: tz || 'Australia/Brisbane' }, x);
  let day, time, zone = '';
  try {
    day = new Intl.DateTimeFormat('en-AU', opt({ weekday: 'long', day: 'numeric', month: 'long' })).format(d);
    time = new Intl.DateTimeFormat('en-AU', opt({ hour: 'numeric', minute: '2-digit', hour12: true })).format(d).replace(/\s/g, '').toLowerCase();
    const p = new Intl.DateTimeFormat('en-AU', opt({ timeZoneName: 'short' })).formatToParts(d).find(x => x.type === 'timeZoneName');
    zone = p ? p.value : '';
  } catch (e) { day = d.toUTCString(); time = ''; }
  return { day, time, zone };
}
// "Australia/Sydney" + "AU" -> "Sydney, Australia"
function placeOf(tz, country) {
  let city = String(tz || '').split('/').pop().replace(/_/g, ' '), land = '';
  if (country) { try { land = new Intl.DisplayNames(['en'], { type: 'region' }).of(String(country).toUpperCase()) || ''; } catch (e) { land = ''; } }
  if (!land && /^Australia\//.test(tz || '')) land = 'Australia';
  return [city, land].filter(Boolean).join(', ');
}
// Sav's own time, shown small under the client's time
const COACH_TZ = 'Australia/Brisbane', COACH_PLACE = 'Queensland, Australia';
function reminderEmail(o) {
  o = o || {}; const site = o.site || SITE, img = o.img || defImg(site), first = esc(o.first || '');
  const group = o.kind === 'Group', what = group ? 'group call' : '1:1 call', w = whenText(o.start, o.tz), now = o.lead === '15m', soon = o.lead === '2h' || now;
  const cw = whenText(o.start, COACH_TZ), same = cw.time === w.time && cw.day === w.day, place = o.place || placeOf(o.tz || COACH_TZ, o.country);
  const head = group ? (now ? 'Group call starts in 15 minutes' : soon ? 'Group call in 2 hours' : 'Group coaching call tomorrow') : now ? 'We’re starting in 15 minutes' : soon ? 'Our ' + what + ' is in 2 hours' : 'Our ' + what + ' is tomorrow';
  const zoom = o.zoom || site + '/#Profile';
  const tips = group ? (now ? ['Grab a water and find your comfy spot.', 'Camera on if you can. It’s just us.', 'Tap the button and come say hi.'] : ['Bring one win from the last fortnight, big or tiny.', 'Bring one question or something you’re stuck on.', 'Camera on if you can. Nobody cares about your messy bun, I promise.'])
    : now ? ['Grab a water and find your quiet spot.', 'Tap the button below and you’re in.', 'Running late or can’t make it? Message me so I know.'] : soon
    ? ['Find a quiet, comfy spot where you can talk freely.', 'Grab water, a notebook and anything you want to bring to the call.', 'Laptop is best for Zoom. Your phone works too.']
    : ['Have a little think about what’s been coming up for you this week.', 'Pop it in your calendar if it isn’t already.', 'Anything you want to make sure we cover? Jot it down so it’s ready.'];
  const body =
    '<tr><td class="pad" style="padding:36px 36px 8px">'
    + '<p style="margin:0 0 10px;font-family:' + HAND + ';font-size:21px;letter-spacing:2px;color:' + C.pink + '">' + (group ? 'CMS group coaching 💬' : 'Hiya' + (first ? ' ' + first : '') + '!') + '</p>'
    + '<h1 class="h1" style="margin:0 0 20px;font-family:' + SERIF + ';font-weight:800;font-size:38px;line-height:1.1;color:' + C.cream + '">' + head + '</h1>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#6A1E1A;border-radius:18px"><tr>'
    + '<td width="80" valign="middle" style="padding:18px 0 18px 18px"><img src="' + img('sav-call') + '" width="64" height="64" alt="Savannah" style="width:64px;height:64px;border-radius:32px;border:3px solid ' + C.lime + '"></td>'
    + '<td valign="middle" style="padding:18px 20px">'
    + '<div style="font-family:' + HAND + ';font-size:16px;letter-spacing:1.5px;color:' + C.lime + '">' + (group ? 'CMS group call with Savannah' : '1:1 with Savannah') + '</div>'
    + '<div style="font-family:' + SERIF + ';font-weight:800;font-size:26px;line-height:1.2;color:' + C.cream + '">' + esc(w.time) + ' for you</div>'
    + '<div style="font-size:17px;font-weight:700;line-height:1.4;color:' + C.cream + '">' + esc(w.day) + '</div>'
    + '<div style="font-size:14px;font-weight:600;line-height:1.4;color:' + C.lime + '">' + esc([place, w.zone].filter(Boolean).join(' · ')) + ' · your time</div>'
    + (same ? '' : '<div style="margin-top:8px;font-size:12.5px;line-height:1.4;color:#D9B9B2">That’s ' + esc(cw.time) + (cw.day !== w.day ? ' on ' + esc(cw.day) : '') + ' for Sav (' + esc(COACH_PLACE) + (cw.zone ? ' · ' + esc(cw.zone) : '') + ')</div>')
    + '</td></tr></table></td></tr>'
    + '<tr><td align="center" style="padding:26px 36px 8px">' + button(zoom, '🎥&nbsp; Join on Zoom', true)
    + '<p style="margin:12px 0 0;font-size:13px;line-height:1.5;color:#D9B9B2">One tap and you’re in. Save this email so the link’s handy.' + (o.zoom ? '<br><a href="' + esc(o.zoom) + '" style="color:#D9B9B2;word-break:break-all">' + esc(o.zoom) + '</a>' : '') + '</p></td></tr>'
    + '<tr><td class="pad" style="padding:26px 36px 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + C.cream + ';border-radius:18px"><tr><td style="padding:20px 22px">'
    + '<div style="font-family:' + HAND + ';font-size:18px;letter-spacing:1.5px;color:' + C.red + ';margin-bottom:8px">' + (now ? 'Right now' : soon ? 'Before we start' : 'To get ready') + '</div>'
    + tips.map(t => '<div style="font-size:15px;line-height:1.6;color:#3A2A28;margin:0 0 6px">&#10022;&nbsp; ' + t + '</div>').join('')
    + '</td></tr></table></td></tr>'
    + (group ? '<tr><td class="pad" style="padding:20px 36px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:' + C.cream + ';border-radius:20px;padding:18px 20px">' + note(img, 'sav-sparkle', 'Why group calls are magic', 'Hearing someone else say the thing you thought only you felt? That’s where the shift happens. You’re not doing this alone.') + '</td></tr></table></td></tr>' : '')
    + signoff(img, now ? 'See you in a minute!' : soon ? 'See you very soon!' : group ? 'Can’t wait to see all your faces.' : 'Can’t wait to see you tomorrow.');
  const subject = group ? (now ? 'the CMS group call starts in 15 minutes 🎥 Your Zoom link' : soon ? 'CMS group call in 2 hours at ' + (w.time || '') + ' your time 💬' : 'CMS group coaching call tomorrow at ' + (w.time || '') + ' your time 💬') : now ? 'Starting in 15 minutes: our ' + what + ' 🎥 Your Zoom link' : (soon ? 'In 2 hours: ' : 'Tomorrow: ') + 'our ' + what + ' at ' + (w.time || '') + ' your time 🎥';
  return { subject, html: shell({ title: head, pre: (now ? 'We start in 15 minutes. ' : soon ? 'Starting in 2 hours. ' : 'See you tomorrow. ') + 'Your Zoom link is inside, one tap and you’re in.', pill: group ? 'Group call' : '1:1 client', img, body }) };
}



/* ---------- visual pieces: sketchy icons (same art as the app) and photos of Sav ---------- */
function ic(img, name, size) { return '<img src="' + img('icons/' + name).replace(/\.jpg$/, '.png') + '" width="' + (size || 26) + '" height="' + (size || 26) + '" alt="" style="display:inline-block;width:' + (size || 26) + 'px;height:' + (size || 26) + 'px;vertical-align:middle;border:0">'; }
// "4 lessons" as 4 play buttons, "9 reps" as 9 ticks, "5 proof" as 5 stars
function iconRow(img, name, count, label, max) {
  max = max || 14; var shown = Math.min(count, max), icons = '';
  for (var i = 0; i < shown; i++) icons += ic(img, name, 26) + '&nbsp;';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FFFFFF;border:2px solid ' + C.ink + ';border-radius:18px;margin:0 0 10px"><tr>'
    + '<td width="70" align="center" valign="middle" style="padding:12px 0 12px 12px;font-family:' + SERIF + ';font-weight:800;font-size:34px;line-height:1;color:' + C.card + '">' + count + '</td>'
    + '<td valign="middle" style="padding:12px 14px 12px 8px"><div style="font-size:14px;font-weight:600;color:' + C.ink + ';margin-bottom:6px">' + label + '</div><div style="line-height:30px">' + (icons || '<span style="font-size:13px;color:#6A5A57">Not yet, and that’s okay</span>') + (count > max ? '<span style="font-size:13px;font-weight:600;color:' + C.red + '">+' + (count - max) + ' more</span>' : '') + '</div></td></tr></table>';
}
function visualStats(img, d) {
  return (d.lessons != null ? iconRow(img, 'play', d.lessons, d.lessons === 1 ? 'lesson watched' : 'lessons watched') : '')
    + (d.acts != null ? iconRow(img, 'setup', d.acts, d.acts === 1 ? 'activity done' : 'activities done') : '')
    + (d.reps != null ? iconRow(img, 'tick', d.reps, 'reps ticked off') : '')
    + (d.proof != null ? iconRow(img, 'sparkle', d.proof, d.proof === 1 ? 'piece of proof' : 'pieces of proof') : '')
    + (d.streak != null ? iconRow(img, 'flame', d.streak, 'day streak') : '');
}
// a little note from Sav with a photo of her
function note(img, photo, kick, text) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 16px"><tr>'
    + '<td class="stack" width="150" valign="top" style="padding-right:16px"><img class="ph" src="' + img(photo) + '" width="140" alt="Savannah" style="width:140px;height:auto;border-radius:20px;border:3px solid ' + C.ink + '"></td>'
    + '<td class="stack" valign="middle"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:' + C.pink + ';border:2px solid ' + C.ink + ';border-radius:20px;padding:16px 18px">'
    + '<div style="font-family:' + HAND + ';font-size:17px;letter-spacing:1px;color:' + C.red + ';margin-bottom:4px">' + kick + '</div>'
    + '<div style="font-size:15px;line-height:1.6;color:' + C.ink + '">' + text + '</div></td></tr></table></td></tr></table>';
}
function photoPair(img, a, b) { // [photo, label, alt] x2: a little "then / now" pair
  const cell = function (q, hot) {
    return '<td class="stack" width="50%" valign="top" align="center" style="padding:0 6px 10px">'
      + '<img src="' + img(q[0]) + '" width="230" alt="' + esc(q[2]) + '" style="display:block;width:230px;max-width:100%;height:auto;border-radius:22px;border:4px solid ' + (hot ? C.lime : '#A99A97') + '">'
      + '<div style="font-family:' + HAND + ';font-size:19px;letter-spacing:1.5px;color:' + (hot ? C.lime : C.soft) + ';margin-top:8px">' + q[1] + '</div></td>';
  };
  return '<tr><td class="pad" style="padding:26px 30px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' + cell(a, false) + cell(b, true) + '</tr></table></td></tr>';
}
function bigPhoto(img, photo, alt) {
  return '<tr><td align="center" style="padding:26px 36px 0"><img src="' + img(photo) + '" width="320" alt="' + esc(alt || 'Savannah') + '" style="display:block;width:320px;max-width:100%;height:auto;border-radius:26px;border:4px solid ' + C.lime + '"></td></tr>';
}
function doneList(img, rows) { // [[icon, text, sub]]
  return rows.map(function (r) {
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 6px"><tr>'
      + '<td width="40" valign="middle" style="padding:4px 0">' + ic(img, r[0], 32) + '</td>'
      + '<td valign="middle" style="padding:4px 8px;font-size:15px;line-height:1.4;color:' + C.ink + '">' + r[1] + (r[2] ? '<br><span style="font-size:13px;color:#6A5A57">' + r[2] + '</span>' : '') + '</td>'
      + '<td width="34" align="right" valign="middle">' + ic(img, 'tick', 22) + '</td></tr></table>';
  }).join('');
}
function thenNow(then, now) { // [[label, then text, now text]]
  return then.map(function (r, i) {
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 14px"><tr>'
      + '<td class="stack" width="50%" valign="top" style="padding:0 6px 8px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:#FFFFFF;border:2px dashed #A99A97;border-radius:18px;padding:14px 16px">'
      + '<div style="font-family:' + HAND + ';font-size:15px;letter-spacing:1px;color:#6A5A57">' + r[0] + ' · when you started</div><div style="font-size:15px;line-height:1.55;color:#4A3A38;margin-top:4px">“' + r[1] + '”</div></td></tr></table></td>'
      + '<td class="stack" width="50%" valign="top" style="padding:0 0 8px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:' + C.lime + ';border:2px solid ' + C.ink + ';border-radius:18px;padding:14px 16px">'
      + '<div style="font-family:' + HAND + ';font-size:15px;letter-spacing:1px;color:' + C.red + '">' + r[0] + ' · now</div><div style="font-size:15px;line-height:1.55;font-weight:600;color:' + C.ink + ';margin-top:4px">“' + now[i] + '”</div></td></tr></table></td></tr></table>';
  }).join('');
}

/* ---------- The client journey: building blocks ---------- */
function hero(kick, h, p) {
  return '<tr><td class="pad" style="padding:36px 36px 8px">'
    + '<p style="margin:0 0 10px;font-family:' + HAND + ';font-size:21px;letter-spacing:2px;color:' + C.pink + '">' + kick + '</p>'
    + '<h1 class="h1" style="margin:0 0 14px;font-family:' + SERIF + ';font-weight:800;font-size:36px;line-height:1.12;color:' + C.cream + '">' + h + '</h1>'
    + (p ? '<p style="margin:0;font-size:16px;line-height:1.65;color:' + C.soft + '">' + p + '</p>' : '') + '</td></tr>';
}
function cta(href, label, note) {
  return '<tr><td align="center" style="padding:26px 36px 32px">' + button(href, label, true)
    + (note ? '<p style="margin:12px 0 0;font-size:13px;line-height:1.5;color:#D9B9B2">' + note + '</p>' : '') + '</td></tr>';
}
function creamOpen(k, h) {
  return '<tr><td class="pad" style="background:' + C.cream + ';padding:34px 36px 30px;color:' + C.ink + '">'
    + (k ? '<p style="margin:0 0 6px;font-family:' + HAND + ';font-size:19px;letter-spacing:2px;color:' + C.red + '">' + k + '</p>' : '')
    + (h ? '<h2 style="margin:0 0 14px;font-family:' + SERIF + ';font-weight:800;font-size:28px;line-height:1.15;color:' + C.ink + '">' + h + '</h2>' : '');
}
const creamClose = '</td></tr>';
function para(t) { return '<p style="margin:0 0 14px;font-size:16px;line-height:1.65;color:#3A2A28">' + t + '</p>'; }
function box(inner, bg, border) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + (bg || '#FFFFFF') + ';border:2px ' + (border || 'solid') + ' ' + C.ink + ';border-radius:18px;margin:0 0 12px"><tr><td style="padding:16px 18px;font-size:15px;line-height:1.6;color:' + C.ink + '">' + inner + '</td></tr></table>';
}
function checks(items) { // [[done, text, sub]]
  return items.map(function (x) {
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + (x[0] ? '#E4F3DF' : '#FFFFFF') + ';border:2px solid ' + C.ink + ';border-radius:16px;margin:0 0 8px"><tr>'
      + '<td width="44" align="center" valign="middle" style="padding:12px 0 12px 12px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="28" height="28" align="center" valign="middle" style="width:28px;height:28px;border-radius:14px;background:' + (x[0] ? '#2D6A22' : '#FFFFFF') + ';border:2px solid ' + C.ink + ';color:#FFFFFF;font-size:15px;font-weight:700">' + (x[0] ? '&#10003;' : '&nbsp;') + '</td></tr></table></td>'
      + '<td style="padding:12px 14px;font-size:15px;line-height:1.45;color:' + C.ink + '"><strong>' + x[1] + '</strong>' + (x[2] ? '<br><span style="font-size:13px;color:#6A5A57">' + x[2] + '</span>' : '') + '</td>'
      + '<td align="right" style="padding:12px 14px;font-size:12px;font-weight:600;white-space:nowrap;color:' + (x[0] ? '#2D6A22' : C.red) + '">' + (x[0] ? 'Done' : 'To do') + '</td></tr></table>';
  }).join('');
}
function bar(pct, label) {
  pct = Math.max(0, Math.min(100, Math.round(pct)));
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 6px"><tr>'
    + (pct ? '<td width="' + pct + '%" height="16" style="background:' + C.red + ';border-radius:8px 0 0 8px;font-size:1px;line-height:1px">&nbsp;</td>' : '')
    + (pct < 100 ? '<td height="16" style="background:#E9D9D4;border-radius:' + (pct ? '0 8px 8px 0' : '8px') + ';font-size:1px;line-height:1px">&nbsp;</td>' : '')
    + '</tr></table><p style="margin:0 0 16px;font-size:13px;color:#6A5A57">' + label + '</p>';
}
function stats(list) { // [[number, label]]
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px"><tr>' + list.map(function (s) {
    return '<td width="' + Math.floor(100 / list.length) + '%" align="center" style="padding:0 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="background:' + C.card + ';border-radius:16px;padding:14px 6px">'
      + '<div style="font-family:' + SERIF + ';font-weight:800;font-size:30px;line-height:1;color:' + C.lime + '">' + s[0] + '</div><div style="font-size:12px;line-height:1.35;color:' + C.soft + ';margin-top:6px">' + s[1] + '</div></td></tr></table></td>';
  }).join('') + '</tr></table>';
}
function quote(t, who) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px"><tr><td style="background:' + C.lime + ';border:2px solid ' + C.ink + ';border-radius:18px;padding:16px 20px">'
    + '<div style="font-family:' + SERIF + ';font-style:italic;font-weight:700;font-size:19px;line-height:1.45;color:' + C.ink + '">“' + t + '”</div>'
    + (who ? '<div style="font-family:' + HAND + ';font-size:15px;letter-spacing:1px;color:' + C.red + ';margin-top:6px">' + who + '</div>' : '') + '</td></tr></table>';
}
function flip(oldB, truth) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 10px"><tr><td style="background:#FFFFFF;border:2px solid ' + C.ink + ';border-radius:16px;padding:12px 16px">'
    + '<div style="font-size:15px;color:#6A5A57;text-decoration:line-through;text-decoration-color:#D3302B;text-decoration-thickness:2px">' + oldB + '</div>'
    + '<div style="font-family:' + HAND + ';font-size:22px;color:' + C.card + ';margin-top:2px">' + truth + '</div></td></tr></table>';
}
function J(o, kick) { o = o || {}; const site = o.site || SITE; return { o: o, site: site, img: o.img || defImg(site), first: esc(o.first || 'Bec'), app: site + (o.tier === 'self' ? '/course' : '/1to1') }; }

/* 1. Login code (paste into Supabase → Authentication → Emails → Magic link / OTP; {{ .Token }} is the code) */
function loginCodeEmail(o) {
  const x = J(o), code = (o && o.code) || '{{ .Token }}';
  const body = hero('Your login code', 'Here’s your code', 'Pop this into the app to log in. It works for the next hour, and only once.')
    + '<tr><td align="center" style="padding:20px 36px 34px"><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td align="center" style="background:' + C.lime + ';border:2px solid ' + C.ink + ';border-radius:20px;padding:18px 34px;font-family:' + SANS + ';font-size:40px;font-weight:600;letter-spacing:10px;color:' + C.ink + '">' + code + '</td></tr></table>'
    + '<p style="margin:14px 0 0;font-size:13px;line-height:1.5;color:#D9B9B2">Didn’t ask for this? You can ignore it. Nobody can log in without this code.</p></td></tr>';
  return { subject: 'Your Breakthrough login code', html: shell({ title: 'Your login code', pre: 'Your code to log in to Breakthrough.', pill: 'Login', img: x.img, body: body }) };
}
/* 2b. Welcome for self-paced */
function welcomeSelfEmail(o) {
  const x = J(Object.assign({ tier: 'self' }, o));
  const body = hero('Hiya ' + x.first + '!! Welcome', 'You’re in. Let’s get started.', 'Your Breakthrough course lives in its own app: every lesson, every activity and your Becoming Book, all in one place. Go at your own pace. Small and done beats big and someday.')
    + cta(x.app, 'Open your app &rarr;', x.app.replace(/^https?:\/\//, ''))
    + bigPhoto(x.img, 'sav-phone-self', 'Savannah holding up her phone showing the Breakthrough app login screen') + creamOpen('Your first 30 minutes', 'Start here')
    + checks([[false, 'Save the app to your home screen', 'iPhone: Safari → Share → Add to Home Screen. Android: Chrome → ⋮ → Install app.'], [false, 'Watch Lesson 1: Welcome', 'Course tab → Introduction'], [false, 'Set yourself up for success', 'The 2-hour mini course, so this is the course you actually finish'], [false, 'Set your intentions', 'Your North Star and your why, turned into your lock screen']])
    + creamClose + signoff(x.img, 'So proud of you for investing in yourself.');
  return { subject: 'Welcome to Breakthrough, ' + x.first + ' ✨ Start here', html: shell({ title: 'Welcome to Breakthrough', pre: 'Your course app is ready. Here’s where to start.', pill: 'Self-paced', img: x.img, body: body }) };
}
/* Breakthrough launch: doors open 1 February 2027 and close 8 February.
   December (it's coming, register interest, apply; calls get booked in January) then January into doors open.
   o.n = 1..15. [X] = group spots left, filled in on the day. */
const LAUNCH = [
  // ---- December: it's coming ----
  { s: 'Doors open 1 February. Secure your seat.', k: 'You’re first to know', h: 'Doors open 1 February', pre: 'Applications are open now. 15 group spots. Calls in January.', btn: 'Apply now', to: 'apply',
    p: ['Hey {first},', 'You put your hand up for Breakthrough, so you get to hear this before anyone else: doors open on <strong>Monday 1 February</strong>, and applications are open right now.', 'I’ve spent months rebuilding it from the ground up. There’s a whole app now. Every lesson is 5 to 20 minutes. There are tools for the 3am what-if spirals, the text that got left on read, and the days your brain just won’t start.', 'Here’s how it works this round:'],
    list: ['<strong>Apply now</strong> (about 5 minutes, mostly taps).', '<strong>In January</strong> I’ll book a call with every applicant, so we can work out which way in is right for you.', '<strong>1 February</strong> doors open, and applicants get first pick of the 15 group spots.'],
    after: ['Applying doesn’t lock you in. It just saves your seat at the front of the line.'],
    ps: 'Hit reply and tell me the one thing you’d love to change next year. I read every one.' },
  { s: 'You never put yourself first', k: 'Real talk', h: 'When did you last put yourself first?', pre: 'Not as a reward. Not when everyone else is sorted. First.', btn: 'Apply now', to: 'apply',
    p: ['I want to ask you something, and I want you to actually sit with it.', 'When was the last time you put yourself first? Not as a reward once everything else was done. Not after the kids, the partner, the boss, the group chat and the dog were all sorted. First.', 'If you had to think about it, you’re not alone. So many of us were taught, without anyone saying it out loud, that our needs come last. That being “too much” means taking up less space. That rest is earned. That if we just hold it all together a little longer, it’ll get easier.', 'It doesn’t. You just get more tired.', 'I see you. The one who remembers everyone’s birthday and forgets to eat lunch. The one who holds space for everyone and has nowhere to put your own stuff. The one who’s so good at coping that nobody knows how hard it is.', 'What if next year was different? Not a new-year-new-me different. A “for once, I chose me” different.'],
    after: ['Doors open 1 February. Applying now saves your seat, and in January we’ll have a call about what you actually need.'] },
  { s: 'Don’t settle for PJs this Christmas', k: 'A Christmas wish', h: 'Ask for something that changes your life', pre: 'Not another pair of pyjamas. An experience.', btn: 'Apply now', to: 'apply',
    p: ['Every year someone asks “what do you want for Christmas?” and every year you say “oh, nothing, I don’t need anything.”', 'And every year you get pyjamas. Candles. A voucher you forget about. A bunch of stuff you didn’t really want, from people who love you and had no idea what else to get.', 'This year, ask for something that actually changes your life.', 'Ask for Breakthrough. Ask your people to chip in, or put the money you’d spend on presents nobody needs towards yourself. Self-paced is $997, or 4 payments of $269. The group is $3,700, or 4 payments of $975.', 'Not sure how to ask? Copy this and send it to whoever’s been asking:'],
    quote: '“This Christmas I don’t want stuff. I want an experience: the Breakthrough program. It’s something I’ve wanted to do for myself for a long time, and it would mean the world if you chipped in. Here’s the link: app.colourmeneurospicy.com.au/breakthrough”',
    after: ['Doors open 1 February. Apply now and your seat is saved while you work on Santa.'] },
  { s: 'Before you switch off for Christmas', k: 'Quick one', h: 'Before you switch off', pre: 'Two minutes now saves your seat for 1 February.', btn: 'Apply before Christmas', to: 'apply',
    p: ['Quick one before you switch off for Christmas (please do switch off, your nervous system will thank you).', 'Doors open on 1 February, and I’m booking calls with applicants through January. Applications go in the order they come in, so if you’ve been meaning to do it, now’s the time.', 'It takes about 5 minutes, it’s mostly taps, and it doesn’t lock you in.'],
    after: ['Have the most beautiful Christmas. I’ll see you on the other side.'] },
  // ---- January: into doors opening ----
  { s: 'New year, new me? Bullshit.', k: 'Happy new year', h: 'New year, new me? Bullshit.', pre: 'Why resolutions don’t stick for brains like ours, and what does.', btn: 'Apply now', to: 'apply',
    p: ['It’s that time again. Gym memberships, 5am alarms, a brand new planner you’ll use for 9 days. New year, new me.', 'Can I tell you why that never sticks for brains like ours? It’s not because you’re lazy, or don’t want it badly enough. It’s because you’re trying to white-knuckle your way out of a loop.', 'Thoughts create feelings. Feelings drive actions. Actions create your reality. And your reality proves the thought right: “See? I never stick to anything.” Round and round.', 'You don’t need a new you. You need to snip the loop, so the you that’s already in there can finally come out.', 'That’s what Breakthrough does: regulate your nervous system, rewire the loop, and rise into who you actually are. In tiny, doable reps that work with your brain, not against it.'],
    after: ['Doors open 1 February. If you haven’t applied yet, do it now and we’ll book your call this month.'] },
  { s: 'From burnout to badass: Tahlia’s story', k: 'Real stories', h: 'From burnout to badass', pre: 'Six years of panic attacks. Then this.', btn: 'Apply now', to: 'apply',
    p: ['When Tahlia joined, she was stuck in a cycle: take on way too much, burn out, quit, start again. For six years she’d had panic attacks and nightmares, and avoided anything that reminded her of her trauma.', 'Here’s what she wrote to me over the next few months:'],
    list: ['“This year I didn’t have a big PTSD flare up. This year was just another day.”', '“I went to the place it happened. I didn’t have a panic attack.”', '“I did a fun thing this morning!!! I resigned.”', '“I have 19 people booked in for Pilates tomorrow morning.”'],
    after: ['She didn’t become a different person. She became herself, without the loop running the show.', 'If you’re in the burnout cycle right now, this is your sign. Doors open 1 February.'] },
  { s: '“I’ve never finished a course”', k: 'The big fear', h: 'Me neither', pre: 'So I built one for brains like ours.', btn: 'See how it works', to: 'page',
    p: ['I hear this every single launch. And I get it, because I’d never finished one either.', 'So I built Breakthrough for brains like ours:'],
    list: ['Lessons are 5 to 20 minutes. Not three-hour webinars.', 'One week opens at a time, so you’re never drowning in 47 tabs.', 'Your phone nudges you kindly. No guilt spiral.', 'Fall behind? There’s no behind. You just do the next small thing.'],
    after: ['Lelia said it best: “I mentioned my fear that this course would be like every other course: dopamine hit then crickets. It has been anything but that.”'] },
  { s: 'What a Tuesday looks like inside Breakthrough', k: 'A day inside', h: 'Around 20 minutes. Some days it’s 2.', pre: 'People ask how much time it really takes. Here’s a real Tuesday.', btn: 'Apply now', to: 'apply',
    p: ['People ask how much time it really takes. Here’s a real Tuesday:'],
    list: ['<strong>7:15am, with your coffee:</strong> 2 minutes of breathing and your daily DOSE in the app.', '<strong>Lunch:</strong> one 12-minute lesson.', '<strong>3pm, someone says something that stings:</strong> you open the Understanding Bridge instead of spiralling for a week.', '<strong>Night:</strong> one win in your Becoming Book.'],
    after: ['That’s it. Small, doable, and it adds up. Some days the bare minimum is the win, and it still counts.'] },
  { s: 'Let’s talk about money', k: 'Real talk', h: 'Let’s talk about money', pre: 'The price, the payment plans, and the guarantee.', btn: 'See the ways in', to: 'page',
    p: ['Let’s just talk about it, because I know it’s on your mind.', 'Self-paced is <strong>$997</strong>, or 4 payments of $269. The group is <strong>$3,700</strong>, or 4 payments of $975. 1:1 starts from $4,997.', 'Now think about what not changing costs. The therapy sessions that help for a day. The courses you bought and never finished. The job you hate but can’t leave. The money you spend just to feel something.', 'And you’re covered: go all in for 14 days (do the work, watch the lessons, show up to the calls, follow the app) and if you feel you haven’t seen any benefit, I’ll refund you in full.'],
    after: ['Doors open 1 February.'] },
  { s: 'Last calls before doors open', k: 'This week', h: 'Last calls before doors open', pre: 'I’m booking the last calls this week.', btn: 'Apply now', to: 'apply',
    p: ['Doors open on Monday, and I’m booking the last applicant calls this week.', 'If you’ve been circling the group or 1:1, this is the moment. Apply now and we’ll talk before doors open, so you can walk in on Monday knowing exactly which way in is yours.', 'Self-paced doesn’t need a call. You’ll be able to join the minute doors open.'] },
  { s: 'Doors open tomorrow (applicants first)', k: 'Tomorrow', h: 'Doors open tomorrow', pre: 'Applicants get 24 hours’ head start.', btn: 'See the ways in', to: 'page',
    p: ['Tomorrow, Monday 1 February, at 9am (Brisbane time) the doors open, and applicants get a 24-hour head start.', 'Here’s what you’ll be choosing between:'],
    list: ['<strong>Self-paced</strong> ($997, or 4 × $269): the whole app, every tool, for life, plus the community board. Start the same day.', '<strong>The group</strong> ($3,700, or 4 × $975): everything above, plus 8 weeks of live calls with me, my voice notes and WhatsApp support. 15 spots.', '<strong>1:1</strong> (from $4,997): just you and me, every week.'],
    after: ['Doors close Monday 8 February.'] },
  { s: 'Doors are open', k: 'They’re open', h: 'Doors are open', pre: 'Applicants first, for the next 24 hours.', btn: 'Choose my way in', to: 'page',
    p: ['They’re open. And for the next 24 hours, applicants get first pick.', 'If you’ve been waiting for a sign, this is it. Not because it’s perfect timing (it never is), but because you’re tired of feeling like this: the overthinking, the starting and stalling, the feeling like everyone else got a manual you didn’t.', 'It’s not you. It’s a loop. Breakthrough is where we snip it.'],
    after: ['Doors close Monday 8 February.'] },
  { s: '[X] group spots left', k: 'Spots are going', h: '[X] group spots left', pre: 'Doors close Monday.', btn: 'Choose my way in', to: 'page',
    p: ['Quick update: there are <strong>[X] spots left</strong> in the group, and doors close on Monday.', 'I keep it at 15 so I can read every message and send every voice note myself. When it’s full, it’s full until the next round.', 'Self-paced stays open until the doors close.'] },
  { s: 'Doors close tonight', k: 'Last day', h: 'Doors close tonight', pre: 'Midnight, Brisbane time.', btn: 'Join Breakthrough', to: 'page',
    p: ['Today’s the day. Doors close at midnight (Brisbane time).', 'You don’t need to feel ready. Nobody does. You just need to be more tired of this loop than you are scared of trying something new.'] },
  { s: '3 hours', k: 'Last call', h: 'Three hours left', pre: 'I’ll see you inside.', btn: 'Join now', to: 'page',
    p: ['Three hours left.', 'If you’re still here reading my emails, there’s a part of you that knows. I’ll see you inside.'],
    ps: 'Not this round? That’s okay. Hit reply and tell me what’s stopping you. I read every one, and I’ll help if I can.' }
];
function launchEmail(o) {
  const x = J(o), n = Math.max(1, Math.min(LAUNCH.length, Number(o && o.n) || 1)), L = LAUNCH[n - 1];
  const link = L.to === 'apply' ? x.site + '/apply.html' : x.site + '/breakthrough#ways';
  const fill = function (t) { return t.replace(/\{first\}/g, x.first); };
  let body = hero(L.k, L.h, '') + '<tr><td class="pad" style="padding:6px 36px 0">'
    + L.p.map(function (t) { return '<p style="margin:0 0 14px;font-size:16px;line-height:1.65;color:#F3E6E2">' + fill(t) + '</p>'; }).join('')
    + (L.list ? '<ul style="margin:0 0 16px;padding-left:20px;color:#F3E6E2;font-size:16px;line-height:1.6">' + L.list.map(function (t) { return '<li style="margin:0 0 8px">' + t + '</li>'; }).join('') + '</ul>' : '')
    + (L.quote ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px"><tr><td style="background:#FBE6FC;border:2px solid #1F1412;border-radius:16px;padding:16px 18px;font-size:15.5px;line-height:1.6;color:#1F1412;font-style:italic">' + L.quote + '</td></tr></table>' : '')
    + (L.after || []).map(function (t) { return '<p style="margin:0 0 14px;font-size:16px;line-height:1.65;color:#F3E6E2">' + t + '</p>'; }).join('')
    + '</td></tr>' + cta(link, L.btn + ' &rarr;', L.to === 'apply' ? 'About 5 minutes. Applying doesn’t lock you in.' : '');
  body += signoff(x.img, L.ps ? 'P.S. ' + L.ps : 'See you on the inside.');
  return { subject: L.s, html: shell({ title: L.h, pre: L.pre, pill: n <= 4 ? 'Breakthrough · coming 1 February' : 'Breakthrough · ' + (n <= 10 ? 'doors open 1 February' : 'doors are open'), img: x.img, body: body }) };
}
/* Waitlist welcome (sent the moment someone joins the waitlist): the win-win nudge to fill in the application */
function waitlistEmail(o) {
  const x = J(o), link = (o && o.applyLink) || (x.site + '/apply.html');
  const go = function (want) { return link + (link.indexOf('?') >= 0 ? '&' : '?') + 'want=' + want; };
  const perk = function (icon, t, sub) { return box('<span style="font-size:22px;vertical-align:middle">' + icon + '</span>&nbsp; <strong>' + t + '</strong><br><span style="font-size:13.5px;color:#6A5A57">' + sub + '</span>'); };
  const body = hero('You’re on the list, ' + x.first + ' 🎉', 'Doors are closed. But you’re in the front row.', 'You’ll be the first to know the minute Breakthrough opens again. Spaces are limited, so here’s how to make sure one of them is yours.')
    + creamOpen('5 minutes now = first dibs later', 'Tell me about you, and skip the queue')
    + para('Fill in your Breakthrough application and you get:')
    + perk('🔑', 'Early access', 'Doors open for you before they open to everyone else.')
    + perk('🎟️', 'First pick of the spaces', 'The group program is small on purpose. Applicants get offered spots first.')
    + perk('💌', 'A personal reply from me', 'I read every single one. If group or 1:1 is right for you, I’ll invite you to a call.')
    + perk('🧠', 'A program built around you', 'Your answers shape what we cover, so it fits your brain, not someone else’s.')
    + para('Tick what you’re keen on inside the form: the community program, the intimate group program, or 1:1 with me. Not sure yet? Tick them all.')
    + creamClose
    + '<tr><td align="center" style="padding:30px 36px 6px">' + button(go('group'), 'Apply for group or 1:1 &rarr;', true) + '</td></tr>'
    + '<tr><td align="center" style="padding:12px 36px 30px">' + button(go('community'), 'Get early community access &rarr;') + '<p style="margin:12px 0 0;font-size:13px;line-height:1.5;color:#D9B9B2">Same quick form. Takes about 5 minutes (or one dopamine hit).</p></td></tr>'
    + signoff(x.img, 'If nothing changes, nothing changes. So proud of you for raising your hand.');
  return { subject: 'You’re on the Breakthrough waitlist 🎉 (+ how to get in first)', html: shell({ title: 'You’re on the waitlist', pre: 'Doors are closed, but here’s how to get early access and first pick of the spaces.', pill: 'Waitlist', img: x.img, body: body }) };
}
/* To-Do to Ta-Da: the instant emails. One for the free early bird list, one for people who've already paid.
   Both mirror their answers back, give them a tiny win today, ask for a reply (good for them, and keeps us out of spam),
   and set up 11 January. */
function tadaParts(o) {
  o = o || {}; const x = J(o), page = x.site + '/ta-da';
  const proc = esc(String(o.proc || '').trim().replace(/[.!]+$/, '').slice(0, 140)), feel = esc(String(o.feel || '').trim().replace(/[.!]+$/, '').slice(0, 140));
  const low = function (s) { return s ? s.charAt(0).toLowerCase() + s.slice(1) : s; };
  const tile = function (emo, bg, t, sub) {
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FFFFFF;border:2px solid ' + C.ink + ';border-radius:18px;margin-bottom:12px"><tr>'
      + '<td width="76" valign="middle" style="padding:14px 0 14px 14px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="58" height="58" align="center" valign="middle" style="width:58px;height:58px;border-radius:16px;background:' + bg + ';border:1.5px solid ' + C.ink + ';font-size:30px;line-height:58px">' + emo + '</td></tr></table></td>'
      + '<td valign="middle" style="padding:14px 16px 14px 6px"><div style="font-family:' + SERIF + ';font-weight:800;font-size:19px;line-height:1.25;color:' + C.ink + '">' + t + '</div>'
      + '<div style="font-size:14px;line-height:1.5;color:#5A4A48;margin-top:3px">' + sub + '</div></td></tr></table>';
  };
  const heroImg = '<tr><td style="padding:0;line-height:0"><img src="' + x.img('tada-hero-2') + '" width="600" alt="Sav with her head in her hands, covered in sticky notes, then smiling with her laptop and a ticked-off ta-da list" style="display:block;width:100%;max-width:600px;height:auto"></td></tr>';
  const mirror = creamOpen('', 'First, the thing you’re putting off')
    + (proc
      ? para('You told me you procrastinate most on <strong>' + low(proc) + '</strong>' + (feel ? ', and that it makes you feel <strong>' + low(feel) + '</strong>.' : '.'))
        + para('I want you to hear this: that’s not you being lazy, and it’s not a character flaw. Your ADHD brain runs on interest, urgency and dopamine, not importance. So “just do it” was never going to work. Working <em>with</em> your brain will.')
      : para('Whatever you’re putting off right now, big or small: that’s not you being lazy. Your ADHD brain runs on interest, urgency and dopamine, not importance. So “just do it” was never going to work. Working <em>with</em> your brain will.'))
    + creamClose;
  const tiny = creamOpen('Your first tiny ta-da', 'To get you started while you wait for doors to open')
    + para('<strong>Your very first procrastination hack is waiting for you here</strong>, and you can come back to it every time you catch yourself putting something off:')
    + '<div style="text-align:center;padding:6px 0 4px">' + button(x.site + '/ta-da/thanks', 'Try your first hack &rarr;') + '</div>'
    + creamClose;
  const inside = tile('🎬', C.pink, '7 days, 13 short videos', 'One small shift a day. Short enough to actually finish.')
    + tile('💬', C.lime, 'Community chat', 'To support you through the whole challenge, with people whose brains work like yours.')
    + tile('🎥', C.pink, 'Live Q+A with me', 'Bring every question you’ve got about procrastination and taking action.')
    + tile('♾️', C.lime, 'Lifetime access', 'Come back every time the to-do list starts winning.');
  const quick = function (friendLine) {
    return creamOpen('Two quick things', '')
      + para('📥 <strong>Make sure you get my emails.</strong> Move this one to your main inbox and add <a href="mailto:savannah@colourmeneurospicy.com.au" style="color:' + C.red + ';font-weight:600">savannah@colourmeneurospicy.com.au</a> to your contacts, so nothing ends up in spam or promotions.')
      + para('👯 <strong>Invite a friend to join you.</strong> ' + friendLine + ' <a href="' + page + '" style="color:' + C.red + ';font-weight:600">' + page.replace('https://', '') + '</a>')
      + creamClose;
  };
  const insta = '<tr><td align="center" style="padding:30px 36px 10px">' + button('https://www.instagram.com/colour_me_neurospicy/', 'Follow along on Instagram &rarr;') + '</td></tr>';
  return { x: x, page: page, tile: tile, heroImg: heroImg, mirror: mirror, tiny: tiny, inside: inside, quick: quick, insta: insta };
}
// joined the free early bird list (hasn't paid)
function challengeEmail(o) {
  const P = tadaParts(o), x = P.x;
  const body = P.heroImg
    + hero('You’re on the waitlist, ' + x.first + ' 🎉', 'Doors open Monday 11 January 2027', 'We’ll email you the moment it opens. Want your spot locked in now? Grab it for <s style="opacity:.65">$67</s> <strong>$47</strong> early bird.')
    + '<tr><td align="center" style="padding:6px 36px 30px">' + button(P.page + '#join', 'Grab the $47 early bird spot &rarr;')
      + '<div style="margin-top:12px;font-size:13px;line-height:1.5;color:#D9B9B2">Already paid? Disregard this. You’ll have a confirmation email from Stan Store with everything you need.</div></td></tr>'
    + P.mirror + P.tiny
    + creamOpen('What happens next', 'Here’s the plan')
    + P.tile('🗓️', C.lime, 'Doors open 11 January 2027', 'We’ll email you the moment they do. Or skip the wait and grab it now for <s style="opacity:.65">$67</s> <strong>$47</strong> early bird.')
    + P.inside + creamClose
    + P.quick('Doing it together is easier (hello, body doubling). Send them here to grab the early bird:')
    + P.insta
    + signoff(x.img, 'From to-do to ta-da. See you in January.')
    + '<tr><td class="pad" align="center" style="padding:0 40px 34px;font-size:14px;line-height:1.6;color:#D9B9B2">P.S. Questions before we start? Just hit reply. It comes straight to me.</td></tr>';
  return { subject: 'You’re on the To-Do to Ta-Da waitlist 🎉 (+ your first tiny ta-da)', html: shell({ title: 'You’re on the waitlist', pre: 'Doors open 11 January 2027. Here’s a 5-minute ta-da for today.', pill: 'To-Do to Ta-Da', img: x.img, body: body }) };
}
// already paid the $47 early bird
function challengePaidEmail(o) {
  const P = tadaParts(o), x = P.x;
  const body = P.heroImg
    + hero('You’re in, ' + x.first + '! 🎉', 'Your spot is locked in', 'Thank you for backing yourself. You’ve got the early bird spot, and the challenge starts on <strong>Monday 11 January 2027</strong>.')
    + P.mirror + P.tiny
    + creamOpen('What you’ve got', 'Everything that’s coming your way')
    + P.tile('🗓️', C.lime, 'Day 1 lands on 11 January 2027', 'Keep an eye on your inbox that morning for how to get in and start.')
    + P.inside + creamClose
    + P.quick('Doing it together is easier (hello, body doubling). They can grab it for <s style="opacity:.65">$67</s> <strong>$47</strong> early bird here:')
    + P.insta
    + signoff(x.img, 'You’ve already taken the first action. That’s a ta-da.')
    + '<tr><td class="pad" align="center" style="padding:0 40px 34px;font-size:14px;line-height:1.6;color:#D9B9B2">P.S. Questions before we start? Just hit reply. It comes straight to me.</td></tr>';
  return { subject: 'You’re in! Your To-Do to Ta-Da spot is locked in 🎉', html: shell({ title: 'You’re in', pre: 'The challenge starts 11 January 2027. Here’s a 5-minute ta-da for today.', pill: 'To-Do to Ta-Da', img: x.img, body: body }) };
}
/* 3. Haven't opened the app yet (2 days after the welcome, only if they haven't logged in) */
function notOpenedEmail(o) {
  const x = J(o);
  const body = hero('Hey ' + x.first + ' 👋', 'Your app’s still waiting for you', 'Totally normal for life to get in the way. It takes about 5 minutes to get in and save it to your phone, and then you’re set.')
    + cta(x.app, 'Open my app &rarr;', 'Log in with this email. You’ll get a 6-digit code, no password needed.')
    + bigPhoto(x.img, 'sav-phone', 'Savannah holding up her phone showing the Breakthrough app login screen')
    + creamOpen('', '') + note(x.img, 'sav-sparkle', 'Stuck?', 'If something isn’t working, just reply to this email and tell me what you see. I’ll sort it, promise.') + creamClose
    + signoff(x.img, 'Can’t wait to see you in there.');
  return { subject: x.first + ', your Breakthrough app is ready when you are', html: shell({ title: 'Your app is waiting', pre: 'Five minutes and you’re set up.', pill: '1:1 client', img: x.img, body: body }) };
}
/* 4. Agreement ready to sign (when Sav sends it; one reminder 3 days later if unsigned) */
function agreementEmail(o) {
  const x = J(o), again = o && o.reminder;
  const body = hero(again ? 'Quick reminder' : 'One last bit of admin', again ? 'Your agreement is still waiting' : 'Your coaching agreement is ready', 'It covers your package, our calls, payments and how we work together. Read it in the app, then sign with your name. It takes about 5 minutes.')
    + cta(x.app, 'Read and sign &rarr;', 'It opens as soon as you log in.')
    + creamOpen('', '') + para('Questions about anything in it? Message me before you sign. That’s exactly what I’m here for.') + creamClose
    + signoff(x.img, 'Then we’re all locked in. Yay!');
  return { subject: again ? 'Reminder: your Breakthrough agreement is ready to sign' : 'Your Breakthrough coaching agreement is ready ✍️', html: shell({ title: 'Your agreement', pre: 'Read it and sign in the app. About 5 minutes.', pill: '1:1 client', img: x.img, body: body }) };
}
/* 5b. Signed: their copy of the agreement (sent the moment they sign), saved in their profile with a PDF button */
function agreementSignedEmail(o) {
  o = o || {}; const x = J(o), t = o.terms || { package: 'Momentum', start: new Date().toISOString().slice(0, 10), months: 4, one: { n: 8 }, group: { n: 2, per: 'Week' }, plan: 'in4', amount: 6800 };
  const money = function (n) { return '$' + Number(n || 0).toLocaleString('en-AU') + ' AUD'; };
  const fmt = function (d) { try { return new Date(String(d).length === 10 ? d + 'T00:00:00' : d).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return String(d || ''); } };
  const plan = t.plan === 'full' ? 'Paid in full: ' + money(t.amount) : t.plan === 'monthly' ? 'Monthly' + (t.amount ? ': ' + money(t.amount) : '') : t.plan === 'in4' ? 'Pay in 4: ' + money((t.amount || 0) / 4) + ' a month (' + money(t.amount) + ' total)' : '';
  const rows = [['Package', esc(t.package || 'Coaching')], ['Starts', t.start ? fmt(t.start) : ''], ['Length', t.ongoing ? 'Ongoing, month to month' : t.months ? t.months + ' months' : t.weeks ? t.weeks + ' weeks' : ''],
    ['1:1 time', t.one && Number(t.one.n) ? t.one.n + (t.one.per === '4 months' ? ' hours over 4 months' : ' per ' + String(t.one.per || '').toLowerCase()) : ''], ['Group calls', t.group && Number(t.group.n) ? t.group.n + ' a ' + String(t.group.per || 'week').toLowerCase() : ''],
    ['Payment', plan], ['Signed', (o.signedName ? esc(o.signedName) + ', ' : '') + fmt(o.signedAt || new Date().toISOString())]].filter(function (r) { return r[1]; });
  const table = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px">' + rows.map(function (r) { return '<tr><td style="padding:9px 0;border-bottom:1px solid #EAD9D3;font-size:14px;color:#7A5A55;width:120px">' + r[0] + '</td><td style="padding:9px 0;border-bottom:1px solid #EAD9D3;font-size:15px;font-weight:600;color:' + C.ink + '">' + r[1] + '</td></tr>'; }).join('') + '</table>';
  const body = hero('Signed and saved ✍️', 'Here’s your copy of our agreement', 'Thank you for signing' + (x.first ? ', ' + x.first : '') + '. Here are the key details. The full agreement, word for word, is saved in your profile so you can look back at it any time.')
    + creamOpen('Your agreement', 'The key details') + table
    + para('Want the whole thing as a PDF? Open your profile, tap <strong>Your coaching agreement</strong>, then <strong>Download as PDF</strong>. Keep it in your Files or email it to yourself.')
    + creamClose + cta(x.site + '/1to1#Profile', 'See my agreement &rarr;', 'Questions about anything in it? Just reply to this email.')
    + signoff(x.img, 'We’re all locked in. Let’s go!');
  return { subject: 'Your signed coaching agreement (a copy for you) ✍️', html: shell({ title: 'Your signed agreement', pre: 'Your copy of our agreement. It’s saved in your profile too, with a PDF button.', pill: /^group$/i.test(t.package || '') ? 'Group' : '1:1 client', img: x.img, body: body }) };
}
/* 5. First call prep (2 days before the first 1:1, only if their set-up isn't finished) */
function firstCallPrepEmail(o) {
  const x = J(o), w = whenText((o && o.start) || new Date(Date.now() + 2 * 864e5).toISOString(), o && o.tz);
  const s = (o && o.status) || { home: true, agree: true, wa: true, tests: false, mini: false, intent: false };
  const left = ['home', 'agree', 'wa', 'tests', 'mini', 'intent'].filter(function (k) { return !s[k]; }).length;
  const body = hero('Two sleeps to go ✨', 'Our first call is ' + esc(w.day), 'At ' + esc(w.time) + (w.zone ? ' (' + esc(w.zone) + ', your time)' : '') + '. Here’s where you’re up to. ' + (left ? 'Just ' + left + ' thing' + (left === 1 ? '' : 's') + ' left, and you’ll walk in ready.' : 'You’re all done. Legend.'))
    + creamOpen('Before our first call', 'Your checklist')
    + checks([[s.home, 'Saved the app'], [s.agree, 'Signed your agreement'], [s.wa, 'Joined WhatsApp'], [s.tests, 'Your 3 tests', 'Rep System, Human Design and DISC'], [s.mini, 'Set yourself up for success', 'The mini course'], [s.intent, 'Setting Intentions', 'The one I really want done before we meet']])
    + note(x.img, 'sav-sparkle', 'See you on Zoom', 'Grab a cuppa, find a quiet spot and bring yourself exactly as you are. Laptop is best, but your phone works too.')
    + creamClose + cta(x.app, 'Finish my set-up &rarr;') + signoff(x.img, 'So excited for this one.');
  return { subject: 'Two sleeps until our first call ✨ Here’s your checklist', html: shell({ title: 'Before our first call', pre: 'Where you’re up to, and what’s left before we meet.', pill: '1:1 client', img: x.img, body: body }) };
}
/* 7b. Three days before each 1:1 call (from the 2nd call on): where you are, where we're heading, three blocks to get there */
function callPrepEmail(o) {
  const x = J(o), w = whenText((o && o.start) || new Date(Date.now() + 3 * 864e5).toISOString(), o && o.tz);
  const tl = (o && o.targetLabel) || 'Week 3', labels = (o && o.labels) || ['1', '2', '3', '4', '5', '6', '7', '8'], target = (o && o.target) || 3, doneW = o && o.doneWeeks != null ? o.doneWeeks : 1, behind = Math.max(0, target - doneW);
  const mins = function (m) { m = Math.round(m / 5) * 5; return m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '') : Math.max(5, m) + ' min'; };
  const good = (o && o.good) || 75, better = (o && o.better) || 135, best = (o && o.best) || 170, blk = Math.max(10, Math.round(good / 3 / 5) * 5);
  const left = (o && o.left) || ['Lesson 3: Your Rep System', 'Lesson 4: Wired for safety', 'Activity: Your Energy Audit'];
  const head = behind ? 'Three sleeps until our call ✨' : 'Three sleeps, and you’re right on track 💛';
  const lead = behind
    ? 'Our next call is ' + esc(w.day) + ' at ' + esc(w.time) + '. To get the most out of our time together, aim to finish ' + esc(tl) + ' before then. You’re not behind, you’re just mid-way. Here’s an easy way to get there.'
    : 'Our next call is ' + esc(w.day) + ' at ' + esc(w.time) + '. You’ve already done what we need for it, so the next few days are yours. Keep going if you’re in the flow, or rest and come in fresh.';
  const track = '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 14px"><tr>' + Array.from({ length: Math.min(labels.length, Math.max(target + 1, doneW + 2, 4)) }, function (_, i) { const n = i + 1, st = n <= doneW ? 'done' : n <= target ? 'aim' : 'later';
    return '<td style="padding:0 4px 0 0"><div style="width:38px;height:38px;border-radius:19px;line-height:38px;text-align:center;font-weight:800;font-size:15px;' + (st === 'done' ? 'background:#5BA86B;color:#fff' : st === 'aim' ? 'background:#FDF6C9;color:#7A5A00;border:2px dashed #E9C22B;line-height:34px;width:34px;height:34px' : 'background:#EFE7E4;color:#8A7A77') + '">' + (st === 'done' ? '&#10003;' : esc(labels[i] || String(n))) + '</div>' + (n === target ? '<div style="font-size:12px;text-align:center;color:#7A5A00">&#9971;</div>' : '') + '</td>'; }).join('') + '</tr></table>';
  const gbb = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' + [['Good', 'Watch the videos', good, '#EEF7EA'], ['Better', '+ do the activities', better, '#FDF6C9'], ['Best', '+ your journal entries', best, '#FBE6FC']].map(function (g) {
    return '<td width="33%" valign="top" style="padding:0 4px"><div style="background:' + g[3] + ';border-radius:14px;padding:12px 10px;text-align:center"><div style="font-family:' + SERIF + ';font-weight:800;font-size:18px;color:' + C.ink + '">' + g[0] + '</div><div style="font-size:13px;line-height:1.4;color:#3A2A28">' + g[1] + '</div><div style="font-size:15px;font-weight:800;color:' + C.ink + ';margin-top:4px">' + mins(g[2]) + '</div></div></td>'; }).join('') + '</tr></table>';
  const body = hero(head, behind ? 'Let’s get you ready for our call' : 'You’re ready for our call', lead)
    + creamOpen('Where you are · where we’re heading', '') + track
    + (behind ? '<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:#3A2A28"><b>All you need is 3 blocks of about ' + mins(blk) + '.</b> Pop them in your calendar now and you’re there. Any of these counts:</p>' + gbb
      + '<h2 style="margin:22px 0 12px;font-family:' + SERIF + ';font-weight:800;font-size:22px;color:' + C.ink + '">What’s left for ' + esc(tl) + '</h2>' + checks(left.slice(0, 8).map(function (t) { return [false, esc(t)]; }))
      + note(x.img, 'sav-sparkle', 'Progress, not perfect', 'Even just the videos makes our call so much richer. Do what you can, and bring whatever comes up. That’s exactly what we work with.')
      : note(x.img, 'sav-laugh', 'So proud of you', 'You’ve been showing up for yourself. Notice that. Jot down anything that’s come up so we can dig into it on the call.'))
    + creamClose + cta(x.app + '#Course', behind ? 'Pick up where I left off &rarr;' : 'Open my app &rarr;') + signoff(x.img, 'See you in three sleeps.');
  return { subject: behind ? 'Three sleeps until our call ✨ Your easy catch-up plan' : 'Three sleeps until our call, and you’re on track 💛', html: shell({ title: 'Before our next call', pre: behind ? 'Where you are, where we’re heading, and three easy blocks to get there.' : 'You’re right where you need to be for our next call.', pill: '1:1 client', img: x.img, body: body }) };
}
/* 9. After the call: recap (when Sav adds the session summary in the coach dashboard) */
function recapEmail(o) {
  const x = J(o), n = (o && o.n) || 2, lab = (o && o.label) || ('Session ' + n);
  const pts = (o && o.points) || ['You noticed the “I have to earn rest” program running at work, not just at home.', 'The anger that shows up when the house gets loud is your nervous system asking for a pause, not you being a bad mum.', 'You already have proof you can say no: you did it twice this week.'];
  const todo = (o && o.todo) || ['Do the Pause activity once a day, even for 30 seconds.', 'Add 3 pieces of proof against “I’m not good enough”.', 'Watch Week 3, Lessons 1 and 2.'];
  const coach = (o && o.coach) || ['Send you the Pause and Rewind worksheet tonight.', 'Unlock Week 3 for you once you’ve finished Week 2.'];
  const body = hero(lab.charAt(0).toUpperCase() + lab.slice(1) + ' recap', 'What we covered today', 'Here’s the summary so you can come back to it any time. It’s saved in your app too.')
    + creamOpen('Your big takeaways', '') + note(x.img, 'sav-laugh', 'From today', 'You showed up and did the real work. Here’s what I want you to hold on to.') + pts.map(function (p) { return box('✦&nbsp; ' + esc(p)); }).join('')
    + '<h2 style="margin:22px 0 12px;font-family:' + SERIF + ';font-weight:800;font-size:24px;color:' + C.ink + '">Before our next call</h2>'
    + checks(todo.map(function (t) { return [false, esc(t)]; }))
    + (coach.length ? '<h2 style="margin:22px 0 12px;font-family:' + SERIF + ';font-weight:800;font-size:24px;color:' + C.ink + '">Your coach will…</h2>' + coach.map(function (t) { return box('💛&nbsp; ' + esc(t), '#FBE6FC'); }).join('') : '')
    + creamClose
    + cta(x.app + '#Book', 'Open my notes &rarr;') + signoff(x.img, 'So proud of the work you did today.');
  return { subject: 'Your ' + (o && o.label ? o.label : 'session ' + n) + ' recap + what’s next 💛', html: shell({ title: 'Session recap', pre: 'What we covered, and your next steps before our next call.', pill: '1:1 client', img: x.img, body: body }) };
}
/* 10. Week unlocked (1:1, when Sav taps Unlock) */
function weekUnlockedEmail(o) {
  const x = J(o), wk = (o && o.week) || 2, title = o && o.title != null ? o.title : 'The Reality Framework', lessons = (o && o.lessons) || ['Your Experience of the World', 'Your Memories + RAS Filter', 'Proof Portfolio', 'Beliefs', 'Programs'];
  const body = hero('🔓 Unlocked', 'Week ' + wk + ' is open' + (title ? ': ' + esc(title) : ''), 'Go at your own pace, one small step at a time. I’m so proud of the work you’re putting in.')
    + (lessons.length ? creamOpen('What’s inside', '') + lessons.map(function (l, i) { return box('<strong>' + (i + 1) + '.</strong>&nbsp; ' + esc(l)); }).join('') + creamClose : '')
    + cta(x.app + '#Course', 'Start Week ' + wk + ' &rarr;') + signoff(x.img, 'Let’s go!');
  return { subject: '🔓 Week ' + WKN(wk) + ' is open for you, ' + x.first, html: shell({ title: 'Week ' + WKN(wk) + ' is open', pre: 'Your next week is ready. One small step at a time.', pill: (o && o.tier === 'self') ? 'Self-paced' : '1:1 client', img: x.img, body: body }) };
}
/* 11. Weekly check-in: where you're up to (Sunday 6pm their time, only if they've started) */
function weeklyEmail(o) {
  const x = J(o), d = Object.assign(o && o.real ? { done: 0, total: 1, week: '', next: '', thisWeek: 0, reps: 0, proof: 0, win: '' } : { done: 12, total: 49, week: 'Week 2 · The Foundations', next: 'Lesson 6: Fight or Flight', thisWeek: 4, reps: 9, proof: 5, win: 'I said no to extra work without explaining myself.' }, (o && o.data) || {});
  const body = hero('Your week in Breakthrough', x.first + ', look what you did this week', 'A little Sunday snapshot of your progress. Every tick is your brain rewiring.')
    + creamOpen('Where you’re up to', esc(d.week)) + bar(100 * d.done / d.total, d.done + ' of ' + d.total + ' lessons done')
    + '<p style="margin:0 0 10px;font-family:' + HAND + ';font-size:17px;letter-spacing:1px;color:' + C.red + '">This week you…</p>'
    + visualStats(x.img, { lessons: d.thisWeek, reps: d.reps, proof: d.proof })
    + (d.win ? '<p style="margin:0 0 8px;font-family:' + HAND + ';font-size:17px;letter-spacing:1px;color:' + C.red + '">Your win this week</p>' + quote(esc(d.win)) : '')
    + (d.next ? box('<span style="font-family:' + HAND + ';font-size:16px;letter-spacing:1px;color:' + C.red + '">Up next</span><br><strong style="font-size:17px">' + esc(d.next) + '</strong>', C.lime) : '')
    + note(x.img, 'sav-sparkle', 'A note from me', 'Every tick, every lesson, every bit of proof is your brain learning a new way. I see you doing the work. Keep going, gorgeous.')
    + creamClose + cta(x.app + '#Course', 'Keep going &rarr;') + signoff(x.img, 'Slower and deeper always wins.');
  return { subject: (d.thisWeek || d.proof ? 'Your Breakthrough week: ' + (d.thisWeek ? d.thisWeek + ' lesson' + (d.thisWeek === 1 ? '' : 's') : '') + (d.thisWeek && d.proof ? ', ' : '') + (d.proof ? d.proof + ' piece' + (d.proof === 1 ? '' : 's') + ' of proof' : '') : 'Your week in Breakthrough') + ' ✨', html: shell({ title: 'Your week', pre: 'Where you’re up to, your win this week, and what’s next.', pill: o && o.tier === 'self' ? 'Self-paced' : '1:1 client', img: x.img, body: body }) };
}
/* 18. Sunday reset: their Energy Audit week (Sunday 3pm their time, for anyone using the Energy Audit) */
const EA_E = {
  batt: ['Empty', 'Low', 'Okay', 'Good', 'Full'], battC: ['#E5534B', '#F2994A', '#F2C94C', '#A5D88F', '#3DAA4A'],
  rungs: ['Fight + flight', 'Overstimulated', 'Excite + activate', 'Regulated', 'Rest + digest', 'Understimulated', 'Shutdown + freeze'], nsC: ['#E5534B', '#F2994A', '#F2C94C', '#3DAA4A', '#7CC46A', '#8F9BD6', '#9B8AAE'],
  kinds: [['green', 'Recharges me', '#5FA052'], ['red', 'Drains me fast', '#C0392B'], ['yellow', 'Drains me slowly', '#F2B705'], ['pink', 'Neutral / disassociating', '#E8338A']]
};
// the numbers for the email, from their Energy Audit and the 7 day keys (YYYY-MM-DD, oldest first)
function energyWeekData(ea, keys) {
  const mins = (s) => { const m = /^(\d+):(\d+)/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : 0; };
  const now = Date.now(), real = (bl) => (bl || []).filter(b => !(b && b.plan && b.at && b.at > now));
  const days = keys.map(k => { const bl = real(((ea.days || {})[k] || {}).blocks), r = bl.filter(b => b.rate).map(b => b.rate), dt = new Date(k + 'T12:00:00');
    return { d: dt.toLocaleDateString('en-AU', { weekday: 'short' }), batt: r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0, n: bl.length, bl }; });
  const all = [].concat.apply([], days.map(x => x.bl));
  const ns = [0, 0, 0, 0, 0, 0, 0]; let nsAll = 0; const tm = {}; let tAll = 0, drain = 0, fill = 0;
  all.forEach(b => { const m = Math.max(15, mins(b.end) - mins(b.start)); const bn = b.ns != null ? b.ns : ({ red: 1, yellow: 2, green: 3, pink: 5 })[b.kind]; if (bn != null) { ns[bn] += m; nsAll += m; } tm[b.kind] = (tm[b.kind] || 0) + m; tAll += m;
    if (b.kind === 'yellow') drain += m / 3; if (b.kind === 'red') drain += m / 2; if (b.kind === 'green') fill += m; });
  return { logged: days.filter(x => x.n).length, days: days.map(x => ({ d: x.d, batt: x.batt })),
    ns: EA_E.rungs.map((r, i) => ({ name: r, c: EA_E.nsC[i], pct: nsAll ? Math.round(ns[i] / nsAll * 100) : 0 })).filter(x => x.pct).sort((a, b) => b.pct - a.pct),
    kinds: EA_E.kinds.map(k => ({ name: k[1], c: k[2], pct: tAll ? Math.round((tm[k[0]] || 0) / tAll * 100) : 0 })).filter(x => x.pct).sort((a, b) => b.pct - a.pct),
    recharge: tAll ? Math.round((tm.green || 0) / tAll * 100) : 0, drainPc: tAll ? Math.round(((tm.red || 0) + (tm.yellow || 0)) / tAll * 100) : 0, short: Math.max(0, Math.round(drain - fill)) };
}
function hbar(label, pct, color, right) {
  pct = Math.max(0, Math.min(100, Math.round(pct)));
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 7px"><tr>'
    + '<td width="34%" style="font-size:13px;line-height:1.3;color:' + C.ink + ';padding-right:8px">' + label + '</td>'
    + '<td><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
    + (pct ? '<td width="' + Math.max(pct, 3) + '%" height="14" style="background:' + color + ';border-radius:7px 0 0 7px;font-size:1px;line-height:1px">&nbsp;</td>' : '')
    + (pct < 100 ? '<td height="14" style="background:#EFE3DF;border-radius:' + (pct ? '0 7px 7px 0' : '7px') + ';font-size:1px;line-height:1px">&nbsp;</td>' : '')
    + '</tr></table></td><td width="62" align="right" style="font-size:12px;font-weight:600;color:' + color + ';padding-left:8px;white-space:nowrap">' + right + '</td></tr></table>';
}
function energyWeekEmail(o) {
  const x = J(o), sample = { logged: 6, days: [{ d: 'Mon', batt: 2.4 }, { d: 'Tue', batt: 3.5 }, { d: 'Wed', batt: 1.6 }, { d: 'Thu', batt: 3.2 }, { d: 'Fri', batt: 4.1 }, { d: 'Sat', batt: 4.6 }, { d: 'Sun', batt: 3.8 }],
    ns: [{ name: 'Regulated', c: '#3DAA4A', pct: 31 }, { name: 'Overstimulated', c: '#F2994A', pct: 24 }, { name: 'Rest + digest', c: '#7CC46A', pct: 17 }, { name: 'Fight + flight', c: '#E5534B', pct: 12 }, { name: 'Shutdown + freeze', c: '#9B8AAE', pct: 9 }, { name: 'Understimulated', c: '#8F9BD6', pct: 7 }],
    kinds: [{ name: 'Drains me slowly', c: '#F2B705', pct: 41 }, { name: 'Drains me fast', c: '#C0392B', pct: 22 }, { name: 'Recharges me', c: '#5FA052', pct: 21 }, { name: 'Neutral / disassociating', c: '#E8338A', pct: 16 }], recharge: 21, drainPc: 63, short: 95 };
  const d = Object.assign({}, o && o.real ? { logged: 0, days: [], ns: [], kinds: [], recharge: 0, drainPc: 0, short: 0 } : sample, (o && o.data) || {});
  const H3 = (t) => '<p style="margin:18px 0 8px;font-family:' + HAND + ';font-size:18px;letter-spacing:1px;color:' + C.red + '">' + t + '</p>';
  const lowDay = d.days.filter(z => z.batt).sort((a, b) => a.batt - b.batt)[0], highDay = d.days.filter(z => z.batt).sort((a, b) => b.batt - a.batt)[0];
  const ok = d.short <= 0, sh = d.short >= 120 ? Math.round(d.short / 60) + ' hours' : d.short + ' minutes';
  const body = hero('Sunday reset 🗓️', x.first + ', here’s your week', 'Your Energy Audit for the last 7 days. Have a look, then take five minutes to look back and plan a week that fills you up instead of draining you.')
    + creamOpen('Your Energy Audit', 'Your week at a glance')
    + (d.logged ? '' : para('You didn’t log anything this week, and that’s okay. Next week, try logging three days and your patterns start showing up.'))
    + (d.days.some(z => z.batt) ? H3('🔋 Your energy across the week') + d.days.map(z => hbar(z.d, z.batt / 5 * 100, z.batt ? EA_E.battC[Math.round(z.batt) - 1] : '#B9ADAA', z.batt ? EA_E.batt[Math.round(z.batt) - 1] : '–')).join('')
      + (lowDay && highDay && lowDay !== highDay ? '<p style="margin:6px 0 0;font-size:14px;line-height:1.55;color:#4A3A38">Your battery was fullest on <strong>' + esc(highDay.d) + '</strong> and lowest on <strong>' + esc(lowDay.d) + '</strong>. What was different about those days?</p>' : '') : '')
    + (d.ns.length ? H3('🌡️ Where your nervous system spent the week') + d.ns.map(z => hbar(esc(z.name), z.pct, z.c, z.pct + '%')).join('') : '')
    + (d.kinds.length ? H3('⚡ Where your time went') + d.kinds.map(z => hbar(esc(z.name), z.pct, z.c, z.pct + '%')).join('')
      + box('<strong>⚖️ ' + (ok ? 'Balanced week.' : 'Tipping towards drain.') + '</strong> ' + d.recharge + '% recharge · ' + d.drainPc + '% drain. ' + (ok ? 'Your green kept up with your drain. Notice what made that possible.' : 'About ' + sh + ' more recharge across the week would balance it. Where could you plan some in?'), ok ? '#E4F3DF' : C.lime) : '')
    + H3('✎ Five minutes to look back')
    + checks([[false, 'What worked this week?', 'When did you feel most like yourself?'], [false, 'What didn’t work?', 'What drained you more than it was worth?'], [false, 'What patterns are you noticing?', ''], [false, 'What do you want to change next week?', 'Then plan it in.']])
    + creamClose
    + cta(x.site + '/?go=ea-audit#Energy', 'Look back + plan next week &rarr;', 'Opens your Energy Audit in the app.')
    + signoff(x.img, 'Design your time to serve you, not drain you.');
  return { subject: 'Your Sunday reset: your week at a glance 🗓️', html: shell({ title: 'Your week at a glance', pre: 'Your Energy Audit for the last 7 days, and five minutes to plan next week.', pill: o && o.tier === 'self' ? 'Self-paced' : '1:1 client', img: x.img, body: body }) };
}
/* 12. Milestone: halfway (and the same shape for other big moments) */
function milestoneEmail(o) {
  const x = J(o), d = Object.assign(o && o.real ? { done: 0, total: 1, flips: [], proof: 0 } : { done: 25, total: 49, flips: [['I’m not good enough', 'I am good enough'], ['I have to earn rest', 'Rest is safe']], proof: 18 }, (o && o.data) || {});
  const body = hero('🎉 Halfway!', 'You’re halfway through Breakthrough', 'Most people never get this far with anything they start. You did. Take a second and actually let that land.')
    + bigPhoto(x.img, 'sav-welcome', 'Savannah celebrating with her arms in the air')
    + creamOpen('Look how far you’ve come', '') + visualStats(x.img, { lessons: d.done, proof: d.proof })
    + (d.flips.length ? '<p style="margin:0 0 10px;font-family:' + HAND + ';font-size:17px;letter-spacing:1px;color:' + C.red + '">Old stories you’ve been rewriting</p>' + d.flips.map(function (f) { return flip(esc(f[0]), esc(f[1])); }).join('') : '')
    + creamClose + cta(x.app + '#Proof', 'See my proof portfolio &rarr;') + signoff(x.img, 'I’m so bloody proud of you.');
  return { subject: '🎉 ' + x.first + ', you’re halfway through Breakthrough', html: shell({ title: 'Halfway', pre: 'Look how far you’ve come.', pill: o && o.tier === 'self' ? 'Self-paced' : '1:1 client', img: x.img, body: body }) };
}
/* 13. We miss you (7 days quiet; a softer one at 14; then emails stop and only the app nudges carry on) */
function missYouEmail(o) {
  const x = J(o), second = o && o.second, why = (o && o.why) || (o && o.real ? '' : 'I want to stop living in survival mode and actually enjoy my kids');
  const body = hero(second ? 'No catching up needed 🌿' : 'Hey ' + x.first + ' 💛', second ? 'Whenever you’re ready, I’m here' : 'Just checking in on you', second ? 'Life gets full. That’s not failing, that’s being human. Your course is right where you left it, and so is your why.' : 'It’s been a week since you were last in. No guilt, no pressure. I just wanted to remind you why you started.')
    + creamOpen(why ? 'Your why' : 'Your next small step', '') + (why ? quote(esc(why), 'You wrote this in your intentions') : '')
    + note(x.img, 'sav-sparkle', 'From me', second ? 'I’m not going anywhere. When you’re ready, open the app and do one tiny thing. That’s a win.' : 'Five minutes counts. Open the app and do the next small thing, that’s it. And if something’s in the way, tell me.') + creamClose
    + cta(x.app + '#Course', 'Pick up where I left off &rarr;', second ? 'This is the last email like this. The app will still gently remind you.' : 'Feeling stuck or overwhelmed? Reply and tell me. That’s what I’m here for.')
    + signoff(x.img, 'Still cheering for you.');
  return { subject: second ? 'Whenever you’re ready, ' + x.first + ' 🌿' : x.first + ', remember why you started? 💛', html: shell({ title: 'Checking in', pre: 'No guilt, no pressure. Your next small step is waiting.', pill: o && o.tier === 'self' ? 'Self-paced' : '1:1 client', img: x.img, body: body }) };
}
/* 13b. Module (week) complete: a big celebration with everything they've done so far */
function moduleCompleteEmail(o) {
  const x = J(o), d = Object.assign(o && o.real ? { week: 1, title: '', next: '', lessons: [], acts: [], wins: [], reps: 0, proof: 0, streak: 0, highlight: '' } : {
    week: 1, title: 'The Foundations', next: 'Week 3 · The Reality Framework',
    lessons: ['Brain + Body', 'Conscious + Unconscious Mind', 'Nervous System', 'Neurotransmitters + Hormones', 'Anxiety', 'Fight or Flight', 'Body', 'Neuroplasticity', 'Breathing'],
    acts: [['dose', 'Your daily DOSE', 'Your plan: music while you cook, morning sun, dance in the kitchen'], ['whatif', 'The What If Workout', 'Worst case → best case, 3 times'], ['pause', 'Pause', 'Your 30-second reset'], ['move', 'Move', 'Your daily movement menu'], ['breathe', 'Breathwork', 'The physiological sigh'], ['vagal', 'Vagal Tone Workout', '']],
    wins: ['I said no to extra work without explaining myself.', 'Did my breathwork before a hard conversation and stayed calm.', 'Danced in the kitchen with the kids instead of scrolling.'],
    reps: 23, proof: 7, streak: 5, highlight: 'My body tells me I’m overwhelmed before my head does. Tight jaw and shoulders.'
  }, (o && o.data) || {});
  const body = hero('🎉 Week ' + d.week + ' complete!', 'You finished ' + esc(d.title) + ', ' + x.first + '!', 'Hold on, stop scrolling for a second. You just finished a whole module of rewiring your brain. That deserves a proper celebration.')
    + bigPhoto(x.img, 'sav-jump', 'Savannah jumping in the air, celebrating')
    + creamOpen('Your Week ' + d.week + ' in pictures', 'Look at everything you did')
    + visualStats(x.img, { lessons: d.lessons.length, acts: d.acts.length, reps: d.reps, proof: d.proof, streak: d.streak })
    + (d.highlight ? '<p style="margin:16px 0 8px;font-family:' + HAND + ';font-size:17px;letter-spacing:1px;color:' + C.red + '">A moment from your notebook</p>' + quote(esc(d.highlight), 'You wrote this in Week ' + WKN(d.week)) : '')
    + (d.wins.length ? '<p style="margin:16px 0 8px;font-family:' + HAND + ';font-size:17px;letter-spacing:1px;color:' + C.red + '">Your wins</p>' : '')
    + d.wins.map(function (w) { return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px"><tr><td width="40" valign="top" style="padding-top:2px">' + ic(x.img, 'sparkle', 30) + '</td><td style="background:' + C.lime + ';border:2px solid ' + C.ink + ';border-radius:16px;padding:10px 14px;font-size:15px;font-weight:600;color:' + C.ink + '">' + esc(w) + '</td></tr></table>'; }).join('')
    + '<h2 style="margin:26px 0 12px;font-family:' + SERIF + ';font-weight:800;font-size:24px;color:' + C.ink + '">Everything you’ve completed so far</h2>'
    + doneList(x.img, d.lessons.map(function (l) { return ['play', esc(l)]; }).concat(d.acts.map(function (a) { return [a[0], '<strong>' + esc(a[1]) + '</strong>', a[2] ? esc(a[2]) : '']; })))
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 4px"><tr><td style="background:' + C.card + ';border-radius:20px;padding:20px 22px">'
    + '<div style="font-family:' + HAND + ';font-size:17px;letter-spacing:1px;color:' + C.lime + '">Make it official</div>'
    + '<div style="font-family:' + SERIF + ';font-weight:700;font-size:21px;line-height:1.3;color:' + C.cream + ';margin:4px 0 8px">Add “I finished Week ' + WKN(d.week) + '” to your proof portfolio</div>'
    + '<div style="font-size:14px;line-height:1.6;color:' + C.soft + '">This is proof you finish things. Proof you’re capable. Proof the old story is out of date. Put it in your portfolio so your brain keeps the receipt.</div></td></tr></table>'
    + note(x.img, 'sav-sparkle', 'From me', 'I am doing a little happy dance for you right now.' + (d.next ? ' Next up: <strong>' + esc(d.next) + '</strong>.' : ''))
    + creamClose + cta(x.app + '#Proof', 'Add it to my proof &rarr;') + signoff(x.img, 'So bloody proud of you.');
  return { subject: '🎉 ' + x.first + ', you finished Week ' + WKN(d.week) + '! Look at everything you did', html: shell({ title: 'Week ' + WKN(d.week) + ' complete', pre: 'A whole module of rewiring your brain. Let’s celebrate.', pill: o && o.tier === 'self' ? 'Self-paced' : '1:1 client', img: x.img, body: body }) };
}
/* 14. Program complete: where you started vs where you are now, a testimonial invite, and what's next */
function completeEmail(o) {
  const x = J(o), d = Object.assign(o && o.real ? { lessons: 0, acts: 0, proof: 0, reps: 0, then: [], now: [], flips: [] } : {
    lessons: 49, acts: 15, sessions: 8, proof: 41, reps: 212,
    then: [['Who I was', 'Done being the one who over-explains and apologises for taking up space.'], ['What I believed', 'I’m not good enough unless I’m busy.'], ['How I felt', 'Overwhelmed, anxious, burnt out, numb.']],
    now: ['I said no to extra work without explaining myself, and nothing bad happened.', 'I am good enough. I have 41 pieces of proof.', 'Calm most days. I catch it in my jaw before it takes over.'],
    flips: [['I’m not good enough', 'I am good enough'], ['I have to earn rest', 'Rest is safe'], ['I’m too much', 'I can take up space']]
  }, (o && o.data) || {});
  const body = hero('🎓 YOU. DID. IT.', x.first + ', you finished Breakthrough!', 'Every lesson. Every rep. Every hard, brave conversation with yourself. This is what it looks like when someone actually does the work. Let’s look at it properly.')
    + photoPair(x.img, ['sav-overwhelm', 'Day one', 'Savannah with her head in her hands, covered in sticky notes'], ['sav-sparkler', 'Now', 'Savannah laughing with a sparkler'])
    + creamOpen(d.then.length ? 'Then → now, in your own words' : 'Look how far you’ve come', d.then.length ? 'Look how far you’ve come' : '')
    + (d.then.length ? para('These are things you wrote in the app. On the left, when you started. On the right, you now.') + thenNow(d.then, d.now) : '')
    + (d.flips.length ? '<p style="margin:10px 0 10px;font-family:' + HAND + ';font-size:17px;letter-spacing:1px;color:' + C.red + '">The old stories, flipped</p>' + d.flips.map(function (f) { return flip(esc(f[0]), esc(f[1])); }).join('') : '')
    + '<h2 style="margin:24px 0 12px;font-family:' + SERIF + ';font-weight:800;font-size:24px;color:' + C.ink + '">Your Breakthrough, in pictures</h2>'
    + visualStats(x.img, { lessons: d.lessons, acts: d.acts, reps: d.reps, proof: d.proof })
    + creamClose
    // testimonial invite
    + '<tr><td class="pad" style="padding:36px 36px 8px">'
    + '<p style="margin:0 0 8px;font-family:' + HAND + ';font-size:20px;letter-spacing:2px;color:' + C.lime + '">Your story could change someone’s life</p>'
    + '<h2 style="margin:0 0 14px;font-family:' + SERIF + ';font-weight:800;font-size:30px;line-height:1.15;color:' + C.cream + '">I’d love you to write me a testimonial</h2>'
    + '<p style="margin:0 0 12px;font-size:16px;line-height:1.65;color:' + C.soft + '">Somewhere out there is a person who feels exactly how you felt when you started. Overwhelmed, stuck, sure something’s wrong with them. Your words might be the thing that tells them it can change.</p>'
    + '<p style="margin:0 0 12px;font-size:16px;line-height:1.65;color:' + C.soft + '">For me, it means everything. It’s how I know this works, and it’s how the next person finds me. And for you, writing it down locks in how far you’ve come. Win, win.</p>'
    + '</td></tr>'
    + '<tr><td class="pad" style="padding:8px 36px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:' + C.cream + ';border-radius:20px;padding:20px 22px;color:' + C.ink + '">'
    + '<div style="font-family:' + HAND + ';font-size:17px;letter-spacing:1px;color:' + C.red + ';margin-bottom:8px">A few prompts, if you want them</div>'
    + ['Where were you when you started? What wasn’t working?', 'What changed? What do you do, think or feel differently now?', 'What would you say to someone thinking about joining?'].map(function (q, i) { return '<div style="font-size:15px;line-height:1.55;margin:0 0 8px">' + ic(x.img, 'sparkle', 18) + '&nbsp; ' + q + '</div>'; }).join('')
    + '<div style="font-size:13px;line-height:1.5;color:#6A5A57;margin-top:10px">I’ll only ever share it the way you chose in your agreement.</div></td></tr></table></td></tr>'
    + cta('mailto:savannah@colourmeneurospicy.com.au?subject=My%20Breakthrough%20story', 'Write my testimonial &rarr;', 'Or just hit reply. A few sentences is perfect.')
    // what's next
    + creamOpen('What’s next', 'Keep the momentum going')
    + box('<div style="font-family:' + SERIF + ';font-weight:800;font-size:20px;margin-bottom:4px">ECT with me</div>Emotional Change Technique: release the heaviest emotions and the two limiting beliefs holding you back most. Six fortnightly 1:1 sessions.', C.lime)
    + box('<div style="font-family:' + SERIF + ';font-weight:800;font-size:20px;margin-bottom:4px">Keep going 1:1</div>Ongoing monthly coaching with me, to keep building on everything you’ve started.')
    + box('<div style="font-family:' + SERIF + ';font-weight:800;font-size:20px;margin-bottom:4px">Group calls</div>8 live group calls a month (two a week) with people doing the same work.')
    + note(x.img, 'sav-sparkle', 'From me', 'Want to chat about what’s right for you? Reply to this email and we’ll work it out together. Either way, your app stays yours. Keep adding proof and doing your reps.')
    + creamClose + cta(x.site + '/coaching', 'See how we can keep working together &rarr;', 'Group, Starter, Momentum and All in, side by side.') + signoff(x.img, 'I am so, so proud of you.');
  return { subject: '🎓 ' + x.first + ', you finished Breakthrough! Look how far you’ve come', html: shell({ title: 'You did it', pre: 'Then and now, in your own words. Plus a little favour to ask.', pill: o && o.tier === 'self' ? 'Self-paced' : '1:1 client', img: x.img, body: body }) };
}

/* Subject lines: always start with their name and end with "Savannah - Colour Me Neurospicy", so they're easy to find */
const BRAND_TAIL = ' | Savannah - Colour Me Neurospicy';
function nameFirst(subject, first) {
  let s = String(subject || '').trim(); first = String(first || '').trim();
  if (!first) return s + BRAND_TAIL;
  const lead = /^((?:[\u{1F300}-\u{1FAFF}\u2600-\u27BF]\uFE0F?\s*)*)/u.exec(s)[1] || '', rest = s.slice(lead.length);
  let body = rest;
  const re = new RegExp('^' + first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ',?\\s*', 'i');
  if (re.test(body)) body = body.replace(re, '');
  else body = body.replace(new RegExp(',?\\s*' + first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[\\s!.?,]|$)', 'i'), '');
  if (!/^(I|I’m|Breakthrough|Week|Zoom)\b/.test(body) && !/^[A-Z]{2}/.test(body)) body = body.charAt(0).toLowerCase() + body.slice(1);
  return first + ', ' + (lead ? lead.trim() + ' ' : '') + body.replace(/\s+/g, ' ').trim() + BRAND_TAIL;
}
function withName(fn) { return function (o) { const m = fn(o); m.subject = nameFirst(m.subject, o && o.noName ? '' : (o && o.first) || (fn === loginCodeEmail ? '' : 'Bec')); return m; }; }
// Sent the moment someone buys a 1:1 coaching package (Stripe webhook): celebrate them, then exactly what to do next.
// o: { first, pkg ('Momentum'), hours (8), plan ('Pay in 4: $1,700 AUD per month'), months (4), book (Calendly link), site }
function packageWelcomeEmail(o) {
  o = o || {}; const site = o.site || SITE, img = o.img || defImg(site), first = esc(o.first || ''), pkg = esc(o.pkg || 'your coaching package'), hours = Number(o.hours) || 0, months = Number(o.months) || 4;
  const grp = /^group$/i.test(o.pkg || ''); // Group: ongoing monthly, two group calls a week, no 1:1 hours to book
  const book = o.book || 'https://calendly.com/savannah-colourmeneurospicy/colour-me-neurospicy-1-1-coaching-call', link = site + '/1to1';
  const body =
    '<tr><td class="pad" style="padding:36px 36px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
    + '<td class="stack" width="230" valign="middle" style="padding-right:24px"><img class="ph" src="' + img('sav-sparkler') + '" width="210" alt="Savannah celebrating with a sparkler" style="width:210px;height:auto;border-radius:22px;border:4px solid ' + C.lime + '"></td>'
    + '<td class="stack" valign="middle">'
    + '<p style="margin:0 0 10px;font-family:' + HAND + ';font-size:21px;letter-spacing:2px;color:' + C.pink + '">' + (first ? first + ', you' : 'You') + ' did it!!</p>'
    + '<h1 class="h1" style="margin:0 0 14px;font-family:' + SERIF + ';font-weight:800;font-size:38px;line-height:1.1;color:' + C.cream + '">Welcome to ' + pkg + ' 🎉</h1>'
    + '<p style="margin:0 0 12px;font-size:16px;line-height:1.65;color:' + C.soft + '">Can we just stop for a second and celebrate you? You just invested in your growth and your future. That’s huge, especially for someone who usually puts everyone else first.</p>'
    + '<p style="margin:0;font-size:16px;line-height:1.65;color:' + C.soft + '">' + (grp ? 'Two live group calls a week with me and people doing the same work. I can’t wait to see who you become.' : 'The next ' + months + ' months are all about you' + (hours ? ', with ' + hours + ' hours of 1:1 time with me' : '') + '. I can’t wait to see who you become.') + '</p>'
    + '</td></tr></table></td></tr>'
    + '<tr><td align="center" style="padding:28px 36px 36px">' + button(link, 'Open your app &rarr;', true)
    + '<p style="margin:10px 0 0;font-size:13px;color:#D9B9B2">Already got the app? Just open it. Your Home screen has been set up fresh for ' + (grp ? 'Group' : 'your 1:1 journey') + '.</p></td></tr>'
    + '<tr><td class="pad" style="background:' + C.cream + ';padding:40px 36px 36px;color:' + C.ink + '">'
    + '<p style="margin:0 0 6px;font-family:' + HAND + ';font-size:20px;letter-spacing:2px;color:' + C.red + '">What to do now</p>'
    + '<h2 style="margin:0 0 8px;font-family:' + SERIF + ';font-weight:800;font-size:32px;line-height:1.15;color:' + C.ink + '">Your first five steps</h2>'
    + '<p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:#4A3A38">They’re all waiting on your Home screen, in this order.</p>'
    + step(1, 'Download the app', 'About 5 minutes',
        'Tap the button above on your phone and log in with this email address. You’ll get a 6-digit code by email, no password needed. Already have it? Skip to step 2.',
        '<strong>iPhone:</strong> open it in Safari, tap Share, then <em>Add to Home Screen</em>.<br><strong>Android:</strong> open it in Chrome, tap the ⋮ menu, then <em>Install app</em>.', null)
    + step(2, 'Sign your agreement', 'About 5 minutes', 'It opens in your app straight away, with your ' + pkg + ' package and payment plan' + (o.plan ? ' (' + esc(o.plan) + ')' : '') + ' already filled in.', null, null)
    + step(3, 'Do your three tests', 'About 30 minutes', 'Representational System, Human Design and DISC. They’re on your Home screen and your results save to your profile, so I can see them before we meet.', null, null)
    + (grp ? step(4, 'Join the group chat', '1 minute', 'The button is on your Home screen. It’s where we share wins, questions and what’s coming up between calls.', null, null)
        + step(5, 'Tell me what you want from Group', 'About 10 minutes', 'What would you love to change while you’re in Group? I read every word, so I know what to bring to our calls.', null, null)
      : step(4, 'Join me on WhatsApp', '1 minute', 'The button is on your Home screen. This is your direct line to me between calls.', null, null)
        + step(5, 'Tell me about your goals', 'About 15 minutes', 'What would you love to have achieved by the end of our ' + months + ' months? Family, relationships, money, work, identity, health, joy… I read every word before our first call.', null, null))
    + (grp ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + C.card + ';border-radius:18px;margin-top:8px"><tr><td style="padding:20px 22px">'
      + '<div style="font-weight:600;font-size:16px;color:' + C.lime + ';margin-bottom:6px">Then just come to your first group call</div>'
      + '<p style="margin:0;font-size:14px;line-height:1.6;color:' + C.soft + '">8 calls a month, two a week. The times and the Zoom link are on your Home screen, and I’ll remind you the day before and 2 hours before. Bring one win and one thing you’re stuck on.</p>'
      + '</td></tr></table></td></tr>' + signoff(img, 'So proud of you for saying yes to you. Let’s go!') : '')
    + (grp ? '' : '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + C.card + ';border-radius:18px;margin-top:8px"><tr><td style="padding:20px 22px">'
    + '<div style="font-weight:600;font-size:16px;color:' + C.lime + ';margin-bottom:6px">Then book your first session</div>'
    + '<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:' + C.soft + '">Your hours show on your Home screen as 1 to ' + (hours || 'N') + ', so you can always see what’s booked and what’s left. Book at least 24 hours ahead (a week ahead is best). A call can be up to 2 hours.</p>'
    + button(book, 'Book my first session &rarr;')
    + '</td></tr></table>'
    + '</td></tr>'
    + signoff(img, 'So proud of you for saying yes to you. Let’s go!'));
  return { subject: (o.first ? o.first + ', you' : 'You') + ' did it 🎉 Welcome to ' + (o.pkg || 'your coaching') + ': here’s what to do next', html: shell({ title: 'Welcome to ' + (o.pkg || 'coaching'), pre: grp ? 'Celebrate! Then five quick steps in your app, and see you at your first group call.' : 'Celebrate! Then five quick steps in your app, and book your first session.', pill: grp ? 'Group' : '1:1 client', img, body }) };
}
const API = { whenText, placeOf, SITE, nameFirst, energyWeekData };
[welcomeEmail, reminderEmail, loginCodeEmail, welcomeSelfEmail, launchEmail, notOpenedEmail, agreementEmail, firstCallPrepEmail, recapEmail, weekUnlockedEmail, weeklyEmail, milestoneEmail, missYouEmail, completeEmail, moduleCompleteEmail, waitlistEmail, challengeEmail, challengePaidEmail, energyWeekEmail, packageWelcomeEmail, callPrepEmail, agreementSignedEmail].forEach(function (f) { API[f.name] = withName(f); });
if (typeof module !== 'undefined' && module.exports) module.exports = API; else window.BT_EMAILS = API;
})();
