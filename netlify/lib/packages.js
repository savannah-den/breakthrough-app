// The coaching packages, server side: how a Stripe payment maps to a package, and the agreement terms it fills in.
// Keep in step with PRESETS in public/js/contract.js (the coach dashboard's "Start from a package" buttons)
// and PACKAGES in netlify/functions/checkout.js (the prices people pay).
const PACKAGES = {
  group:    { label: 'Group', package: 'Group', ongoing: true, months: 0, group: { n: 2, per: 'Week' }, one: { n: 0, per: 'Week' }, monthly: 799, oneOnOne: false },
  starter:  { label: 'Starter · 4 hours', package: 'Starter', months: 4, weeks: 17, group: { n: 2, per: 'Week' }, one: { n: 4, per: '4 months' }, full: 4800, each: 1200, oneOnOne: true },
  momentum: { label: 'Momentum · 8 hours', package: 'Momentum', months: 4, weeks: 17, group: { n: 2, per: 'Week' }, one: { n: 8, per: '4 months' }, full: 6800, each: 1700, oneOnOne: true },
  allin:    { label: 'All in · 12 hours', package: 'All in', months: 4, weeks: 17, group: { n: 2, per: 'Week' }, one: { n: 12, per: '4 months' }, full: 8800, each: 2200, oneOnOne: true },
  // 1:1 only (no group): a weekly call + the private chat for 6 months, paid weekly. 26 × $577 (~$15,000)
  private6: { label: 'Private · 6 months, weekly 1:1', package: 'Private 6 months', months: 6, weeks: 26, group: { n: 0, per: 'Week' }, one: { n: 1, per: 'Week' }, hours: 26, weekly: 577, payments: 26, oneOnOne: true, noGroup: true }
};

// Which package a Stripe checkout was for: our own checkout tags it (metadata.pkg); a payment link made in Stripe
// is matched by the product name (e.g. "Momentum") or the amount ($6,800 in full, $1,700 a month, etc).
function packageFromSession(s, names) {
  const meta = (s && s.metadata) || {};
  if (meta.pkg && PACKAGES[meta.pkg]) return { key: meta.pkg, plan: meta.plan === 'full' ? 'full' : meta.plan === 'weekly' ? 'weekly' : meta.pkg === 'group' ? 'monthly' : 'in4' };
  const text = String((names || []).join(' ') + ' ' + (meta.package || '')).toLowerCase();
  const amt = Math.round(Number(s && s.amount_total) / 100);
  for (const k of Object.keys(PACKAGES)) {
    const p = PACKAGES[k];
    const nameHit = new RegExp('\\b' + p.package.toLowerCase().replace(/ /g, '\\s*') + '\\b').test(text);
    if (p.full && amt === p.full) return { key: k, plan: 'full' };
    if (p.weekly && amt === p.weekly && (nameHit || s.mode === 'subscription')) return { key: k, plan: 'weekly' };
    if (p.each && amt === p.each && (nameHit || s.mode === 'subscription')) return { key: k, plan: 'in4' };
    if (p.monthly && amt === p.monthly && (nameHit || s.mode === 'subscription')) return { key: k, plan: 'monthly' };
    if (nameHit) return { key: k, plan: s.mode === 'subscription' ? (p.monthly ? 'monthly' : 'in4') : 'full' };
  }
  return null;
}

function money(n) { return '$' + Number(n).toLocaleString('en-AU') + ' AUD'; }
function planLine(key, plan) {
  const p = PACKAGES[key];
  if (plan === 'monthly') return 'Monthly: ' + money(p.monthly) + ' per month';
  if (plan === 'full') return 'Pay in full: ' + money(p.full);
  if (plan === 'weekly') return 'Weekly: ' + money(p.weekly) + ' per week for ' + p.payments + ' weeks';
  return 'Pay in 4: ' + money(p.each) + ' per month';
}

// agreement terms, the same shape the coach dashboard saves
function termsFor(key, plan, start, old) {
  const p = PACKAGES[key], o = old || {};
  return Object.assign({}, o, {
    preset: key, package: p.package, programs: ['Breakthrough'], group: Object.assign({}, p.group), one: Object.assign({}, p.one),
    weeks: p.weeks || 8, months: p.months || 0, ongoing: !!p.ongoing, start,
    plan, amount: plan === 'full' ? p.full : plan === 'in4' ? p.each * 4 : plan === 'weekly' ? p.weekly * p.payments : 0,
    inclusions: { privateChat: p.oneOnOne, groupChats: !p.noGroup, modules: true, library: !!(o.inclusions && o.inclusions.library) },
    bespoke: { per: '', freq: '', count: '', notes: '' }, coach: 'Savannah Barber'
  });
}

module.exports = { PACKAGES, packageFromSession, planLine, termsFor };
