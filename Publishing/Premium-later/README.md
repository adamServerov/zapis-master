# Okoshko: turn on Premium when YooKassa is ready

The free app and the Premium app are the same app with the same signing key. Premium arrives as a normal update: people keep their data, and see the trial, the prices and the Buy buttons. People who already have more than 25 clients keep all of them; Premium is needed only to add more.

## What you do
1. In YooKassa create two links: **199 ₽** (1 month) and **1490 ₽** (1 year). Turn on the field that asks for the buyer's **e-mail**: the key is sent there.
2. Give both links to Claude, or put them into `app.config.json` yourself (below).
3. In RuStore open the app → new version → upload the new store APK, take the texts from the [RuStore](../RuStore/) folder, change the privacy link to `privacy.html`, and **declare the external payment** through YooKassa with both prices.
4. Do the same in Uptodown, APKPure and NashStore. **Google Play stays free**, and so does Huawei.
5. Buy one key yourself, from start to finish, before you tell people about it.

## What changes in the project
In `app.config.json`: `buyMonthUrl`, `buyYearUrl`, `privacyUrl`, `version` → `1.2.0`, `versionCode` → `3`. Saving starts **Actions → Build app**; the files appear in the `builds` branch and must be signed with the same `okoshko-release.jks`. Then copy `index.html` from this folder over the website's start page (fix the picture links) and rebuild the web app with `--edition=store`.

## Selling a key
Check the payment in YooKassa, then run this on your computer, with the private file outside the repository:
`node tools/make-key.mjs --private premium-private.pem --plan month --email buyer@mail.ru` (or `--plan year`). E-mail the key to the buyer and issue the receipt.

Page with prices, if YooKassa asks for one: https://adamserverov.github.io/zapis-master/Publishing/Premium-later/
