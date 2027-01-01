// Applies our settings to the Android project that Capacitor generated. Safe to run again.
import { readFileSync as r, writeFileSync as w, mkdirSync } from 'node:fs';
const conf = JSON.parse(r('app.config.json')), look = JSON.parse(r('tools/android/look.json')), res = 'android/app/src/main/res';
let g = r('android/app/build.gradle', 'utf8');
if (!g.includes('SIGNING_FILE')) {
  g = g.replace("apply plugin: 'com.android.application'", "apply plugin: 'com.android.application'\nimport groovy.json.JsonSlurper\ndef appConf = new JsonSlurper().parse(rootProject.file('../app.config.json'), 'UTF-8')");
  g = g.replace(/versionCode \d+/, 'versionCode appConf.versionCode').replace(/versionName "[^"]*"/, 'versionName appConf.version');
  g = g.replace('    buildTypes {\n        release {', `    signingConfigs {
        release {
            // Set these on the build machine. Without them the files come out unsigned.
            if (System.getenv('SIGNING_FILE')) {
                storeFile file(System.getenv('SIGNING_FILE'))
                storePassword System.getenv('SIGNING_PASSWORD')
                keyAlias System.getenv('SIGNING_ALIAS')
                keyPassword System.getenv('SIGNING_PASSWORD')
            }
        }
    }
    buildTypes {
        release {
            if (System.getenv('SIGNING_FILE')) signingConfig signingConfigs.release`);
  w('android/app/build.gradle', g);
}
let m = r('android/app/src/main/AndroidManifest.xml', 'utf8');
m = m.replace('<manifest xmlns:android="http://schemas.android.com/apk/res/android">', '<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">').replace('android:allowBackup="true"', 'android:allowBackup="false"').replace(/\s*<uses-permission android:name="android.permission.INTERNET" \/>/, '');
if (!m.includes('tools:node')) m = m.replace('<!-- Permissions -->', '<!-- The app works without internet, so it does not ask for it. -->\n' + look.removePermissions.map(p => `    <uses-permission android:name="android.permission.${p}" tools:node="remove" />`).join('\n'));
if (look.portrait && !m.includes('screenOrientation')) m = m.replace('android:launchMode="singleTask"', 'android:launchMode="singleTask"\n            android:screenOrientation="' + look.portrait + '"');
w('android/app/src/main/AndroidManifest.xml', m);
for (const d of ['values', 'values-night', 'values-en']) mkdirSync(`${res}/${d}`, { recursive: true });
const strings = (n, share) => `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="app_name">${n}</string>\n    <string name="title_activity_main">${n}</string>\n    <string name="share_label">${share}</string>\n</resources>\n`;
w(`${res}/values/strings.xml`, strings(conf.appName, 'Записать в Окошко').replace('</resources>', `    <string name="package_name">${conf.appId}</string>\n    <string name="custom_url_scheme">${conf.appId}</string>\n</resources>`));
w(`${res}/values-en/strings.xml`, strings(look.nameEn, 'Book in Okoshko'));
const colors = c => `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="screen">${c}</color>\n    <color name="ic_launcher_background">${look.iconBackground}</color>\n</resources>\n`;
w(`${res}/values/colors.xml`, colors(look.screen)); w(`${res}/values-night/colors.xml`, colors(look.screenNight));
w(`${res}/values/ic_launcher_background.xml`, '<?xml version="1.0" encoding="utf-8"?>\n<resources></resources>\n');
w(`${res}/values/styles.xml`, `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="colorAccent">${look.accent}</item>
        <item name="android:windowBackground">@color/screen</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="AppTheme">
        <item name="android:background">@null</item>
    </style>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/screen</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="windowSplashScreenIconBackgroundColor">${look.iconBackground}</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>
</resources>
`);
console.log('android project ready');
