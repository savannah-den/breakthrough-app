#!/usr/bin/env node
/* node tools/check_privacy.js: fails if the code uses an outside service or database table the privacy register doesn't list,
   if the built policy pages are out of date, or if a public page has no privacy link. */
const fs = require('fs'), path = require('path'), cp = require('child_process');
process.chdir(path.join(__dirname, '..'));
const R = JSON.parse(fs.readFileSync('docs/privacy/register.json', 'utf8')), bad = [];
const known = R.services.reduce((a, s) => a.concat(s.hosts), R.not_personal);
const files = cp.execSync('git ls-files --cached --others --exclude-standard public netlify supabase', { maxBuffer: 1e8 }).toString().split('\n').filter(f => /\.(js|html|sql)$/.test(f) && !/vendor/.test(f));
const hosts = {}, tables = {};
files.forEach(f => {
  if (!fs.existsSync(f)) return;
  const s = fs.readFileSync(f, 'utf8');
  (s.match(/https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+/gi) || []).forEach(u => { hosts[u.replace(/^https?:\/\//i, '').toLowerCase()] = f; });
  (s.match(/create table if not exists public\.(\w+)/g) || []).forEach(t => { tables[t.split('.').pop()] = f; });
  (s.match(/\.from\('(\w+)'\)/g) || []).forEach(t => { tables[t.slice(7, -2)] = f; });
});
Object.keys(hosts).forEach(h => { if (!known.some(k => h === k || h.endsWith('.' + k))) bad.push('New outside service: ' + h + ' (' + hosts[h] + ')'); });
Object.keys(tables).forEach(t => { if (!R.tables.includes(t)) bad.push('New database table: ' + t + ' (' + tables[t] + ')'); });
const policy = JSON.stringify(require('../public/js/privacy.js'));
R.services.forEach(s => { if (!policy.includes(s.name)) bad.push(s.name + ' is in the register but not named in the policy'); });
const v = require('../public/js/privacy.js');
['public/privacy.html', 'docs/privacy/website-privacy-policy.html'].forEach(f => { if (!fs.existsSync(f) || !fs.readFileSync(f, 'utf8').includes('Last updated: ' + v.updated)) bad.push(f + ' is out of date: run node tools/build_privacy.js'); });
fs.readdirSync('public').filter(f => f.endsWith('.html') && !R.no_link_needed.includes(f)).forEach(f => { if (!/colourmeneurospicy\.com\.au\/privacy|js\/privacy\.js/.test(fs.readFileSync('public/' + f, 'utf8'))) bad.push('No privacy link on public/' + f); });
if (bad.length) { console.error('PRIVACY CHECK FAILED\n- ' + bad.join('\n- ')); process.exit(1); }
console.log('Privacy check passed:', Object.keys(hosts).length, 'sites,', Object.keys(tables).length, 'tables, all covered.');
