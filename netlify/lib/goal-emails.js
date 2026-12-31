// The one email people get when they join the Goal Setting for AuDHD Brains waitlist. Same look as the page: wine, pink, a yellow edge.
const SITE = 'https://app.colourmeneurospicy.com.au', X = require('./exit-emails');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nice = (f) => { f = String(f || '').replace(/[\r\n]/g, ' ').trim().slice(0, 24); return f && f === f.toLowerCase() ? f.charAt(0).toUpperCase() + f.slice(1) : f; };
const BIG = "Anton,Impact,'Arial Narrow',sans-serif", SA = "'Instrument Sans',Helvetica,Arial,sans-serif", WINE = '#6A0D28', GUM = '#FFB8FF', CREAM = '#FFF1E7';
const p = (t, c) => `<p style="margin:16px 0 0;font-family:${SA};font-size:17px;line-height:1.6;color:${c || CREAM}">${t}</p>`;
const btn = (href, t) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px"><tr><td bgcolor="#FF87E8" style="background-color:#FF87E8;border-radius:99px"><a href="${href}" style="display:inline-block;padding:16px 30px;font-family:${SA};font-size:17px;font-weight:700;color:${WINE};text-decoration:none">${t}</a></td></tr></table>`;

function goalListEmail({ first, id }) {
  const f = nice(first), n = esc(f);
  return { subject: f ? `You’re on the list, ${f}` : 'You’re on the list', html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light only"><title>You’re on the list</title><link href="https://fonts.googleapis.com/css2?family=Anton&family=Instrument+Sans:wght@500;700&display=swap" rel="stylesheet"></head>`
    + `<body bgcolor="${CREAM}" style="margin:0;padding:0;background:${CREAM}"><div style="display:none;max-height:0;overflow:hidden">The goal setting tool for AuDHD brains. You’ll hear first.</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${CREAM}"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px">`
    + `<tr><td bgcolor="${WINE}" style="background-color:${WINE};border-radius:26px;border:4px solid #EFF52F;padding:34px 28px 36px"><p style="margin:0;font-family:${SA};font-size:15px;font-weight:700;color:${GUM}">Colour Me Neurospicy</p><h1 style="margin:18px 0 0;font-family:${BIG};font-weight:400;font-size:46px;line-height:1.08;color:${GUM}">You’re on the list${n ? ', ' + n : ''}</h1>`
    + p('I’m building the goal setting tool for AuDHD brains right now, and you’ll hear the moment it’s ready.')
    + p('It’s for you if you’re sick of falling short, giving up before it’s done, or forgetting what the goal even was in the first place.')
    + p('<b>Until then, one thing.</b> “More money” could be $10. Take the goal in your head and make it so specific you’d know the exact minute you got it. Then hit reply and tell me what it is. I read them.')
    + `</td></tr><tr><td style="padding:30px 28px 10px"><h2 style="margin:0;font-family:${BIG};font-weight:400;font-size:30px;line-height:1.15;color:${WINE}">Don’t want to wait?</h2>${p('If you’re ready to go all in, work with me 1:1. Send me a DM and tell me what you want 2027 to look like.', '#4A0719')}${btn('https://ig.me/m/colour_me_neurospicy', 'DM me on Instagram')}${p('Sav xx', WINE)}</td></tr>`
    + `<tr><td style="padding:22px 28px 30px;font-family:${SA};font-size:13px;line-height:1.7;color:#7d3a4d">You’re getting this because you joined the waitlist at ${SITE.replace('https://', '')}/goal-setting.<br><a href="${SITE}/privacy.html" style="color:#7d3a4d">Privacy policy</a> &nbsp; <a href="${X.stopLink(id)}" style="color:#7d3a4d">Unsubscribe</a></td></tr></table></td></tr></table></body></html>` };
}
module.exports = { goalListEmail };
