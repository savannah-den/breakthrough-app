# Ta-Da Challenge HQ (playground back-of-house page): injects the notes, emails, Creator Studio ideas
# and Campaign HQ plan into playground-src/ta-da-hq.html. Snapshots live in docs/ta-da/ (Claude refreshes them).
import json, os, subprocess, glob
def build(out_dir):
    tpl = open('playground-src/ta-da-hq.html', encoding='utf-8').read()
    notes = []
    for f in sorted(glob.glob('docs/ta-da/sav-notes-part-*.md')):
        t = open(f, encoding='utf-8').read().split('\n')
        title = t[0].lstrip('# ').strip(); body = '\n'.join(x for x in t[1:] if not x.startswith('Raw transcript') and x.strip() != '---').strip()
        notes.append({'title': title, 'text': body})
    js = r"""const E=require('./public/js/emails.js');const o={first:'Jess',proc:'my tax return',feel:'guilty, like a fraud'};
const a=E.challengeEmail(o),b=E.challengePaidEmail(o);process.stdout.write(JSON.stringify([{id:'auto-wait',subject:a.subject,html:a.html},{id:'auto-paid',subject:b.subject,html:b.html}]));"""
    auto = json.loads(subprocess.check_output(['node', '-e', js]))
    # images load from the playground's own copies (an artifact can't load pictures from another website)
    for e in auto: e['html'] = e['html'].replace('https://app.colourmeneurospicy.com.au/img/', 'img/').replace('https://app.colourmeneurospicy.com.au/icons/', 'icons/')
    hq = json.load(open('docs/ta-da/campaign-hq.json', encoding='utf-8'))
    ideas = json.load(open('docs/ta-da/studio-ideas.json', encoding='utf-8'))
    pulled = open('docs/ta-da/studio-pulled.txt').read().strip() if os.path.exists('docs/ta-da/studio-pulled.txt') else ''
    stan = json.load(open('docs/ta-da/stan-email.json', encoding='utf-8')) if os.path.exists('docs/ta-da/stan-email.json') else None
    notes_db = json.load(open('docs/ta-da/notes-db.json', encoding='utf-8')) if os.path.exists('docs/ta-da/notes-db.json') else []
    data = {'notesDb': notes_db, 'stan': stan, 'notes': notes, 'autoEmails': auto, 'launchEmails': hq.get('emails', []), 'assets': hq.get('assets', []), 'ideas': ideas, 'pulled': pulled}
    s = tpl.replace('/*DATA*/{}', json.dumps(data, ensure_ascii=False).replace('</', '<\\/'))
    open(os.path.join(out_dir, 'ta-da-hq.html'), 'w', encoding='utf-8').write(s)
if __name__ == '__main__': build('playground')
