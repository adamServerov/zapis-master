# Website and web app

A small ready site: `index.html` (start page), `privacy.html` (for RuStore, NashStore, Uptodown and APKPure), `privacy-free.html` (for Google Play, Huawei and Samsung), and the `app` folder: the full app that runs in a browser. **iPhone and computer users can use it too.**

## Steps with GitHub Pages (free)
1. In this repository open **Settings → Pages → Deploy from a branch → main → / (root) → Save**.
2. After a few minutes open these in a private window:
   - Privacy policy for RuStore, NashStore, Uptodown, APKPure: https://adamserverov.github.io/zapis-master/Publishing/Website/privacy.html
   - Privacy policy for Google Play, Huawei, Samsung: https://adamserverov.github.io/zapis-master/Publishing/Website/privacy-free.html
   - The app in a browser: https://adamserverov.github.io/zapis-master/Publishing/Website/app/
   - Start page: https://adamserverov.github.io/zapis-master/Publishing/Website/
3. The Android button downloads the free APK from this repository. When RuStore approves the app, point it to the RuStore page instead.
4. On iPhone open the app link in Safari → Share → **Add to Home Screen**. On a computer use the install icon in Chrome's address bar.

## Good to know
- The start page and the web app are the free edition now. The page with prices waits in [Premium-later](../Premium-later/).
- In the browser version, data lives in that browser. Clearing site data deletes it. Tell people to make a backup (More → Backup).
- The browser cannot show reminders before a visit. Only the Android app can.
- Rebuild the `app` folder after changes: `npm ci && node build.mjs --edition=play`, then copy `www` here as `app`.
