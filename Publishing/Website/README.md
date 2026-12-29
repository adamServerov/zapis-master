# Website and web app

A small ready site: `index.html` (start page), `privacy.html` (for RuStore, NashStore, Uptodown and APKPure), `privacy-free.html` (for Google Play, Huawei and Samsung), and the `app` folder: the full app that runs in a browser. **iPhone and computer users can use it too.**

## Steps with GitHub Pages (free)
1. Replace every word in square brackets in the three `.html` files.
2. Create a **new public repository**, for example `okoshko-site`. Upload everything from this folder except `README.md`.
3. **Settings → Pages → Deploy from a branch → main → Save.**
4. After a few minutes open `https://YOUR-NAME.github.io/okoshko-site/privacy.html` in a private window. That is your privacy link for the stores.
5. Open `.../okoshko-site/app/`. On iPhone: Safari → Share → **Add to Home Screen**. On a computer: Chrome → the install icon in the address bar.

## Good to know
- In the browser version, data lives in that browser. Clearing site data deletes it. Tell people to make a backup (More → Backup).
- The browser cannot show reminders before a visit. Only the Android app can.
- Rebuild the `app` folder after changes: `npm ci && npm run build`, then copy `www` here as `app`.
