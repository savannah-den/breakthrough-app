# Rules for anyone (or any Claude) working on this app

## Privacy rule (Sav, 22 Dec 2026): do this on EVERY build
Sav wants the privacy policy kept up to date and shown everywhere, every time something is built or changed.

Before calling any work finished, ask: does this change **what** we collect, **why**, **who** gets it, **how AI or automation** uses it, or **how long** we keep it?

If yes:
1. Update `public/js/privacy.js` (the one source for the app and the website) and bump `version` + `updated`.
   The policy must describe what the code really does. Read the code; don't go by its comments.
2. Run `node tools/build_privacy.js`, which rebuilds `/privacy` and the website copy in `docs/privacy/`.
3. Add any new outside service or database table to `docs/privacy/register.json`.
4. Give Sav the new website version to paste into Shopify, and say in one or two lines what changed.

Always, even if nothing changed:
- Run `node tools/check_privacy.js`. It must pass.
- Every new page has a privacy link in the footer. Every form that collects information has one beside it.
- A form that asks for health or other sensitive information needs its own unticked consent box.
- Only collect what's needed. Real client information never goes in this repository, examples or the playground: use made-up people.
- Computer programs that make or shape decisions about people (scores, AI profiles, matching) go in section 6 of the policy.

The background to this is in `docs/privacy/README.md`.

## Going live
Changes go to the playground first. Nothing goes to `main` (the live app) until Sav says to send it live.
