# Google Play

File: **`okoshko-play-1.0.0.aab`**. This edition is free and never mentions Premium, because Google does not pay out to Russian bank accounts and forbids sending people to other payment pages. It has no client limit and no Premium features. Do not add prices or shop links to this listing.

1. Register at https://play.google.com/console as a personal account: one-time $25, and Russian cards are declined. Pass the identity check.
2. **Create app** → name from the listing, App, Free.
3. **App integrity → App signing:** before the first upload choose your own key (`okoshko-release.jks`) and follow Google's `pepk` steps. Otherwise people cannot move between the Play and RuStore versions without reinstalling.
4. **Store listing:** both listing files, `icon-512.png`, `feature-ru.png` / `feature-en.png`, five screenshots per language.
5. **App content:** privacy policy = `privacy-free.html` on your website; no ads; everything works without login; target audience: **18 and over**; content rating form, all answers "No".
6. **Data safety:** nothing is collected or shared.
7. **Exact alarms:** if Google asks why the app uses `USE_EXACT_ALARM`, choose the calendar option: the app reminds the master about appointments at a set time.
8. **Closed testing:** upload the AAB and invite at least **12 testers** who stay opted in for **14 days in a row**.
9. **Apply for production**, answer the questions, then start the rollout.

Sources: [testing rule](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en-GB), [Families policy](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en), [Russian bank accounts](https://support.google.com/googleplay/android-developer/answer/15685001?hl=en)
