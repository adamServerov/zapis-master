# Okoshko: publish the free version now

This folder has everything for the first release. This edition has **no Premium, no prices and no Buy buttons**, so it can go out before YooKassa is ready. It has no limit on clients.

| File | Use it for |
|---|---|
| `okoshko-free-1.1.0.apk` | RuStore, Uptodown, APKPure, NashStore, Huawei |
| `okoshko-free-1.1.0.aab` | Google Play |
| `listing-ru.txt`, `listing-en.txt` | Name, descriptions, "what's new" |
| `icon-512.png`, `feature-*.png`, `screenshots` | Pictures |
| `review-notes.txt` | Comment for the moderator |

**Privacy link, the same in every store:** https://adamserverov.github.io/zapis-master/Publishing/Website/privacy-free.html

## 1. Website (first, 2 minutes)
Repository **Settings → Pages → Deploy from a branch → main → / (root) → Save**. After a few minutes open the privacy link above in a private window. Start page: https://adamserverov.github.io/zapis-master/Publishing/Website/

## 2. RuStore
1. Pass the Gosuslugi check once for your account: https://console.rustore.ru → «Разработчик» → VK Business ID → «Подтвердить профиль» → Госуслуги.
2. «Приложения» → «Добавить приложение» → name from `listing-ru.txt`.
3. «Загрузить версию» → `okoshko-free-1.1.0.apk`.
4. Copy the short text, full text and «Что нового» from `listing-ru.txt`.
5. `icon-512.png` and the five pictures from `screenshots/ru`, 9:16.
6. Type and category: app, «Бизнес-сервисы». Age 0+. Free. Payments: **none**.
7. E-mail adamsinov85@gmail.com, and the privacy link. Data: nothing is collected.
8. Paste `review-notes.txt` → «Отправить на модерацию». Usually up to 7 days, sometimes 2 weeks.

## 3. Uptodown
https://en.uptodown.com/developers-console → **Add new app → Android** → the APK. Category Productivity. Texts and pictures from here (short text up to 70 characters). Licence: free, no purchases, no ads.

## 4. APKPure
https://developer.apkpure.com → register with the start page above as your website → **Add application** (package `app.okoshko`) → **Manage versions** → the APK → submit. Usually 24–48 hours.

## 5. Google Play
Follow [Google-Play](../Google-Play/). It needs $25 from a non-Russian card and 12 testers for 14 days. **Choose your own signing key before the first upload.**

## 6. Huawei
Follow [Huawei-AppGallery](../Huawei-AppGallery/). It uses the same free APK.

## 7. Microsoft Store
Follow [Microsoft-Store](../Microsoft-Store/), but use the texts from this folder, the privacy link above, and answer that there are **no purchases**. The web app is already the free edition.

## Not yet
- **NashStore** needs self-employed, ИП or company status. Then upload the same APK.
- **Samsung** needs a registered company.

When YooKassa is ready, see [Premium-later](../Premium-later/).
