# Microsoft Store (Windows computers)

Microsoft makes the Windows package from the web version, so **there is no app file here on purpose**: it must contain your own reserved name and publisher ID.

**First turn on the [Website](../Website/).** This does not work without it.

## Steps
1. Register as an individual at https://storedeveloper.microsoft.com. It is free and asks for an ID and a selfie. Microsoft does not say whether Russia is accepted, so try this before you plan around it. Use your real country.
2. Partner Center → **Apps and games → New product → MSIX or PWA app** → reserve the name `Okoshko`.
3. **Product management → Product Identity**: copy Package ID, Publisher ID and Publisher display name.
4. Open https://www.pwabuilder.com, paste https://adamserverov.github.io/zapis-master/Publishing/Website/app/ and press **Start**. Fix anything it lists under Action Items.
5. **Package For Stores → Windows → Generate Package**. Paste the three values and download the `.zip`.
6. In Partner Center press **Start your submission**. Upload both files from the zip: `.msixbundle` and `.classic.appxbundle`.
7. **Store listing:** texts from the listing files, `icon-1024.png`, and the 1920×1080 pictures in `screenshots`.
8. Privacy policy: https://adamserverov.github.io/zapis-master/Publishing/Website/privacy.html
9. Category: Business or Productivity. Free.
10. Paste `review-notes.txt` with your test key and submit. The review usually takes 1–2 days.

**Check before you submit:** Premium is sold on your own page. Read Microsoft's current rule on outside payments in the form, and if it is not allowed, submit without mentioning prices.

The Windows version cannot remind you before a visit. Only the Android app can. Do not promise reminders on Windows.

Source: [Microsoft: publish a PWA](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/microsoft-store)
