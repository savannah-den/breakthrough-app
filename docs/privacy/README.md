# Privacy: how it fits together

- `public/js/privacy.js` is the only place the policy is written. The `/privacy` page (which every link opens, including inside the app) and the website copy (`website-copy-page.html`) come from it.
- `register.json` lists every outside service and database table the policy covers.
- `tools/check_privacy.js` compares the code with that list and checks that the main public pages link to the policy.
- Clients say yes at welcome. When `version` changes, a pop-up asks existing clients again. The answer is saved in `bt-profile` (`privV`, `privAt`, `sensAt`).
- Applications need a tick before sending. It's saved in `application.privacyConsent`.

## Automated decisions (Australian Privacy Principles 1.7 to 1.9, from 10 December 2026)
The policy has to say what kinds of personal information a program uses, and which decisions it makes or substantially helps make, where the decision could significantly affect someone. A person checking the result doesn't take a program out of scope. We describe all of ours in section 6, including ones that may not strictly need it.

| Tool | Code | Uses | Outcome |
|---|---|---|---|
| Application score | `public/js/lead-score.js` | programs picked, investment range, length and wording of answers, phone given | how warm a lead looks to Sav |
| Coaching profile | `coach-profile-background.js` | Human Design, DISC, Rep System, goals, notes | private coaching suggestions |
| Client map | `client-map-background.js` | calls, transcripts, messages, app entries | private map of beliefs and emotions |
| Call recap | `auto-recaps.js` | Zoom summary | emailed to the client automatically |
| AI Coach Sav | `ai.js` | what the client types | a reply to the client |

Have a lawyer check the policy before relying on it.
