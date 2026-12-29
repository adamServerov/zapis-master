# Okoshko (Окошко)

Appointment book for solo masters: calendar, clients, reminders, a picture of free times, income. Russian and English.

**Want to publish it? Open [Publishing/README.md](Publishing/README.md).**

| Folder | What is inside |
|---|---|
| `src` | The app itself |
| `static` | Page, icons |
| `android` | Android project (Capacitor) |
| `Publishing` | Texts, pictures and guides for each platform |
| `tools` | Premium keys, icons, Android settings |
| `test` | Checks |

`app.config.json` holds your name, e-mail, prices and payment links.

```
npm ci            # once
npm test          # check the rules
npm run build     # make the web version in www
```

Two editions come from one code: `store` (free part + Premium by key) and `play` (free part only, for Google Play, Huawei and Samsung).
