# Publishing Okoshko: START HERE

> **Publishing now, before YooKassa is ready? Use only [Free-now](Free-now/).** When the payment links exist, go to [Premium-later](Premium-later/). The RuStore, NashStore, Uptodown and APKPure folders below hold the edition **with** Premium: do not upload it yet.

One folder per platform. Each has the app file, icon, pictures, texts and a step-by-step guide.

**The free files (Free-now, Google Play, Huawei, Samsung) are version 1.1.0 with the new tools. The Premium files below are still 1.0.0 and will be rebuilt when the payment links exist. All are signed and accepted by an Android 15 emulator test.** The Buy buttons in them do not work yet, because there are no payment links. Finish steps 1–4 below before you publish anywhere that sells Premium.

| Order | Platform | Can you do it now? |
|---|---|---|
| 1 | [Website](Website/) + web app | Yes. Every store needs its privacy link |
| 2 | [RuStore](RuStore/) | Yes, after Gosuslugi verification |
| 3 | [Uptodown](Uptodown/) | Yes |
| 4 | [APKPure](APKPure/) | Yes, after the website |
| 5 | [NashStore](NashStore/) | Needs self-employed, ИП or company status |
| 6 | [Google Play](Google-Play/) | Slow: $25 and 12 testers for 14 days. Free edition only |
| 7 | [Huawei AppGallery](Huawei-AppGallery/) | Once your developer account is approved |
| 8 | [Microsoft Store](Microsoft-Store/) | After the website is on, if registration accepts your country |
| 9 | [Samsung Galaxy Store](Samsung-Galaxy-Store/) | Only with a registered company |

Posts, banners and videos are in [Promotion](Promotion/).

Rules were checked on 29–30 December 2026. If a store shows something different, trust the store.

## Do this once

**1. Fill in `app.config.json`** in the main folder: `privacyUrl`, `buyMonthUrl`, `buyYearUrl`. The app shows them inside.

**2. Create two payment links** in YooKassa: 199 ₽ (month) and 1490 ₽ (year). Until they are filled in, the Buy buttons say that payment is not set up.

**3. Put the signing key into GitHub.** It is in the private file you got in the chat. In PowerShell, in the folder with the key:
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\okoshko-release.jks")) | Set-Clipboard
```
GitHub → **Settings → Secrets and variables → Actions → New repository secret**: `SIGNING_KEY_BASE64` (paste) and `SIGNING_PASSWORD` (the password). Never put the key itself into the repository.

**4. Build.** Saving a change to `app.config.json` starts **Actions → Build app** by itself; you can also press **Run workflow**. After about 15 minutes the files are in the **`builds`** branch:

| File | For |
|---|---|
| `okoshko-store-1.0.0.apk` | RuStore, NashStore, Uptodown, APKPure |
| `okoshko-play-1.1.0.aab` | Google Play, Samsung |
| `okoshko-play-1.1.0.apk` | Huawei |

Stores reject files with `UNSIGNED` in the name: step 3 is missing.

**5. Replace the words in square brackets** in the web pages and review notes: `[RUSTORE_URL]`, `[TEST_KEY]`.

## Selling Premium
1. Check in YooKassa that the payment has succeeded and the amount is right. A screenshot from the buyer proves nothing.
2. On your computer, with `premium-private.pem` outside the repository: `node tools/make-key.mjs --private premium-private.pem --plan month --email buyer@mail.ru` (or `--plan year`).
3. E-mail the key to the buyer, and issue a receipt («Мой налог» if you are self-employed). Check the tax and refund rules for your status; this is not legal advice.

You send keys by hand, and a month key works for 31 days. This is fine for the first 20–30 buyers. After that, automate it.

## Every update
Raise `version` and `versionCode` in `app.config.json`, build, upload to each store. Always use the same signing key: with a different one nobody can update. Keep two offline copies.
