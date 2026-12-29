# RuStore

File: **`okoshko-store-1.0.0.apk`**. The best first store for you: it is Russian, and it allows payment on your own page.

## Before you start
- **Verify through Gosuslugi.** Since 23 December 2026 private developers without it cannot upload apps or updates. Console → «Разработчик» → VK Business ID → «Подтвердить профиль» → Госуслуги.
- RuStore's own payments are open only to ИП and companies. Payment on your own page is allowed, but you **must declare it** in the console.

## Steps
1. Open https://console.rustore.ru and sign in with VK ID.
2. «Приложения» → «Добавить приложение» → name from `listing-ru.txt`.
3. «Загрузить версию» → upload `okoshko-store-1.0.0.apk`.
4. Copy the short description, full description and «Что нового» from `listing-ru.txt`.
5. Icon: `icon-512.png`. Screenshots: the five files in `screenshots/ru`, in order, 9:16.
6. Category: Business (Бизнес) or Productivity. Age: 0+.
7. Contacts: your support e-mail. Privacy policy: the link to `privacy.html` on your website.
8. Data: nothing is sent to you. Permissions: notifications and exact alarms remind the master about visits on time.
9. Payments: declare the external payment through YooKassa and both prices, 199 ₽ and 1490 ₽.
10. Comment for the moderator: paste `review-notes.txt`, with your test key in place of `[TEST_KEY]`.
11. «Отправить на модерацию». Usually up to 7 days, sometimes 2 weeks.

Sources: [publication](https://www.rustore.ru/help/developers/publishing-and-verifying-apps/app-publication), [rules](https://rustore.ru/help/developers/publishing-and-verifying-apps/requirement-apps), [Gosuslugi verification](https://trashbox.ru/link/2026-12-21-rustore-vvodit-verifikaciyu-cherez-gosuslugi)
