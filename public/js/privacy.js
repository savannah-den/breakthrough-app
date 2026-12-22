/* THE privacy policy: one source for the app AND the website (colourmeneurospicy.com.au).
   Edit it here only, then run:  node tools/build_privacy.js   (rebuilds public/privacy.html + the copy-paste website version)
   Bump `version` whenever what we collect, why, who gets it or how AI is used changes: clients are then asked to read it again.
   Paragraphs are strings; a list is { ul: [...] }. Links are written [text](url). See docs/privacy/README.md for the rule. */
(function () {
var P = {
  version: '2026-12-23',
  updated: '23 December 2026',
  short: [
    'We collect what you give us so we can run the shop, the app and your coaching.',
    'Some of it is sensitive, like your diagnosis or what you share in coaching. We only collect that with your consent.',
    'We use AI to help with some jobs, and we tell you exactly which ones.',
    'We don’t sell your information for money.',
    'You can ask to see it, fix it or have it deleted any time: savannah@colourmeneurospicy.com.au.'
  ],
  sections: [
    ['1. Who we are and what this covers', [
      'Colour Me Neurospicy is run by SDI Interior Design Studio PTY LTD trading as Colour Me Neurospicy (Savannah Barber, also known as Savannah Denny or “Sav”), based in Queensland, Australia. In this policy, “we”, “us” and “our” mean that business.',
      'This policy covers our website and online shop (colourmeneurospicy.com.au), the Breakthrough app and its pages (app.colourmeneurospicy.com.au), our quizzes, waitlists, application forms, courses, downloads and emails, and our group and 1:1 coaching.',
      'We handle personal information in line with the Australian Privacy Principles in the Privacy Act 1988 (Cth).'
    ]],
    ['2. What we collect', [
      'It depends on what you do with us. You don’t have to give us everything, but we may not be able to provide some things without it.',
      { ul: [
        'If you visit: device and browser details, IP address, pages viewed and how you got here, collected through cookies and similar technology.',
        'If you buy: name, email, phone, billing and delivery details, what you bought and your payment status. Our payment providers handle your card details. We don’t see or store full card numbers.',
        'If you contact us, subscribe, or join a waitlist or challenge: name, email, phone, country, which programs interest you, quiz results and what you write to us.',
        'If you apply for a program: your age range, location, work, diagnosis or self-identification, pronouns, partner and family details, your challenges, what you’ve tried, your goals, your investment range and your Instagram name.',
        'If you use the app: login details, name, photo, phone, country and timezone, your answers, journal entries, notes, beliefs, emotions, goals, wins, test results, progress, calendar events if you link your calendar, when you were last active, notification settings and signed agreement.',
        'If you’re a coaching client: call bookings, Zoom recordings, transcripts and call summaries, WhatsApp, email and other messages with Sav, coaching notes, and any Human Design, DISC or similar results you share (a Human Design chart can include your birth details).'
      ] },
      'Please only share details about other people, such as your partner or children, if you’re comfortable they’d be okay with it, and leave out anything we don’t need.'
    ]],
    ['3. Sensitive information', [
      'Some of what you share may be sensitive information under Australian law. That includes health information (such as an ADHD or autism diagnosis, your mental health or medication), and details about things like your sexuality, ethnicity or beliefs.',
      'We collect it only with your consent and only to assess your application, support your coaching or run the tools you use. We don’t use it to advertise to you. You can withdraw consent at any time by emailing us. If you do, we may not be able to keep providing some parts of your coaching.'
    ]],
    ['4. How we collect it', [
      'Mostly straight from you, when you fill something in, buy, book, message, talk with us on a call or use the app. Some comes automatically from your device. Some comes from services we use, such as Shopify, Stripe, PayPal, Stan, Calendly, Google Calendar and Zoom.',
      'Coaching calls may be recorded and transcribed, and Zoom’s AI may summarise them. If you don’t want that, tell Sav before or during the call.',
      'If you connect your own calendar in the app, we read your events so they show in the app and help build your plan. Your calendar link and events are saved in your app account until you unlink it or ask us to delete them.'
    ]],
    ['5. Why we use it', [
      { ul: [
        'To take payment, deliver orders, courses and downloads, and give you support.',
        'To run your app account, save your work and send reminders, call details and recaps.',
        'To read applications and work out which program suits you.',
        'To prepare for, provide and improve your coaching.',
        'To send news and offers, where you’ve agreed or the law allows it.',
        'To keep things secure, prevent fraud, fix problems and improve what we offer.',
        'To keep records and meet our legal, tax and accounting duties.'
      ] }
    ]],
    ['6. How we use AI and automated tools', [
      'Some jobs are done, or helped along, by computer programs that use personal information. This is what they do:',
      { ul: [
        'AI Coach Sav (in the app): when you use an AI button, what you typed and any answers included with it are sent to Anthropic, the maker of Claude, which writes the reply.',
        'Call recaps: Zoom’s AI summarises your 1:1 call. Claude then turns that into takeaways and next steps, which are emailed to you and added to your app automatically. Sav gets a copy, but may not check it before you get it, so tell us if something’s wrong.',
        'Coaching profile: Claude can turn your Human Design, DISC and Representational System results, your goals and Sav’s notes into private suggestions for how to coach you.',
        'Client map: Claude can read your call summaries and transcripts, messages with Sav and what you’ve saved in the app, and organise the beliefs, emotions, memories and patterns you’ve described. Only Sav uses this.',
        'Application score: a simple points system rates how ready someone seems to join, using the programs they chose, their investment range, how much they wrote, certain words they used and whether they gave a phone number. It doesn’t score your diagnosis, age, pronouns or family details.',
        'Program quiz: your answers are matched to a suggested program.',
        'Automatic app steps: the app opens lessons, sends reminders and sets up packages based on your progress, bookings and payments.'
      ] },
      'The application score, coaching profile and client map can inform decisions such as who we contact first, whether we offer someone a place and how we coach them. They use the kinds of information listed above, which can include health and other sensitive information in the case of the coaching profile and client map. Sav makes those decisions. No program accepts or declines an application by itself.',
      'AI can get things wrong. It isn’t used to diagnose you. You can ask how one of these tools was used for you, ask Sav to look at something again, or ask us not to use AI on your coaching information. Email us and we’ll arrange it.',
      'We also use AI tools, including Claude, to help run the business, build our website and app, and write content. We may turn general teaching points from calls into learning material, but not in a way that identifies you unless you’ve agreed to that.'
    ]],
    ['7. Who we share it with', [
      'Sav can see what you save in the app, and so can anyone working with her on your coaching or the app. We also use other companies to run the business. They get what they need for their part:',
      { ul: [
        'Shop, courses and payments: Shopify, Stan, Stripe and PayPal.',
        'App, storage and email: Supabase (accounts and saved answers), Netlify (hosting), Resend (emails), Google (email, calendar and files) and your phone’s notification service.',
        'Calls, bookings and messages: Zoom, Calendly, WhatsApp and Instagram.',
        'Videos and page features: Vimeo, YouTube, Loom, Google Fonts, and services that supply page code or exchange rates (these may see your IP address).',
        'AI: Anthropic (Claude) and Zoom’s AI features.',
        'Marketing: advertising and social media partners, as described in section 8.',
        'Others when needed: professional advisers, a buyer if the business is sold, or authorities where the law requires it or someone’s safety is at serious risk.'
      ] },
      'Our pages also link to other sites, such as the 123test and My Human Design tests. What you enter there is covered by their privacy policies, not ours.',
      'If you join a group call, chat or community, other members can see and hear what you share there.',
      'We won’t share your coaching stories, image or voice in marketing unless you’ve given the consent set out in your coaching agreement or agreed separately.',
      'Our shop runs on Shopify, which also uses some information for its own purposes. See the [Shopify Consumer Privacy Policy](https://www.shopify.com/legal/privacy/app-users) and [Shopify Privacy Portal](https://privacy.shopify.com/en).'
    ]],
    ['8. Marketing, cookies and ads', [
      'You can stop marketing emails or texts at any time by using the unsubscribe option in the message, replying to it, or emailing us. We’ll still send messages you need, such as receipts and call details.',
      'Our website uses cookies and similar technology to keep your cart working, remember your choices, understand how the site is used and show relevant ads. This can involve sharing online activity with Shopify and advertising partners. You can block cookies in your browser, or [opt out of data sharing for targeted ads](https://colourmeneurospicy.com.au/pages/data-sharing-opt-out). We don’t use what you write in the app or say in coaching for targeted ads.',
      'The app keeps some information on your device so you stay logged in and your answers are saved. Clearing your browser data may remove it.'
    ]],
    ['9. Information that goes overseas', [
      'Several of the companies in section 7 store or access information outside Australia, including in the United States, Canada and Europe. Privacy laws there may be different. We choose established providers and take reasonable steps to protect your information.'
    ]],
    ['10. Keeping it safe, and for how long', [
      'We use password or email-code logins, encrypted connections and access limits, so clients can’t open each other’s accounts. No system is completely secure, so please keep your login private.',
      'If a data breach is likely to cause you serious harm, we’ll tell you and the Office of the Australian Information Commissioner as the law requires.',
      'We keep your app and coaching information while you’re a client or have access to the app, and afterwards only for as long as we reasonably need it for the purposes in this policy. We keep payment, tax and agreement records for as long as the law requires. When we no longer need information, we delete it or remove what identifies you.'
    ]],
    ['11. Your choices and rights', [
      'Email savannah@colourmeneurospicy.com.au to see your information, get a copy, correct it, have it deleted, withdraw consent or ask a question. We may need to check it’s really you. We aim to reply within 30 days. If we can’t do what you’ve asked, for example because we must keep a tax record, we’ll explain why.',
      'You can turn app notifications off in your profile at any time.',
      'If you’re in the UK or Europe, you may also have rights to restrict or object to how we use your information, to move it elsewhere, and to complain to your local data protection authority. We rely on your consent, our contract with you, our legal duties, or our legitimate interest in running and improving the business. Some other places give you extra rights too, and we’ll respect those that apply to you.'
    ]],
    ['12. Under 18s', [
      'Our app and coaching are made for adults aged 18 and over, and our website isn’t aimed at children. We don’t knowingly collect information directly from anyone under 18. If you think we have, email us and we’ll delete it.'
    ]],
    ['13. Questions and complaints', [
      'Please email us first at savannah@colourmeneurospicy.com.au and tell us what happened. We’ll take it seriously and aim to reply within 30 days. If you’re not happy with our answer, you can contact the [Office of the Australian Information Commissioner](https://www.oaic.gov.au/privacy/privacy-complaints).'
    ]],
    ['14. Changes to this policy', [
      'We’ll update this policy when we add new tools or change how we handle information. The date at the top shows the latest version. If a change is important, we’ll let app clients know in the app.'
    ]]
  ]
};
if (typeof module !== 'undefined' && module.exports) module.exports = P; else window.BT_PRIVACY = P;
})();
