# دوائي · Dawai

تطبيق عربي لتذكير الأدوية والملف الطبي للعائلة. كل البيانات تبقى على الجهاز، بلا حساب ولا خادم ولا إعلانات.

An Arabic-first medication reminder and family medical file. All data stays on the device: no account, no server, no ads.

## Structure

| Path | What |
| --- | --- |
| `src/app/*.js`, `src/css/*.css`, `src/shell.html` | The web app, concatenated in file-name order into `www/index.html` |
| `src/engine/*.ts` | Scheduling and stock logic (bundled with esbuild), tests in `src/engine/test` |
| `src/static/privacy.html` | Privacy policy; copied to `www/` and to `docs/index.html` for GitHub Pages |
| `www/` | The built web app with its fonts, sounds and pdf.js |
| `ocr/` | Tesseract.js and language data for reading medicine boxes |
| `android/` | Java WebView shell: Gradle project for Android Studio, and `build.sh` for a quick signed APK |

## Build

```bash
npm install
npm test          # builds www/index.html and runs the engine tests
```

Android App Bundle for Google Play: open `android/` in Android Studio, copy `keystore.properties.example` to `keystore.properties`, then **Build → Generate Signed App Bundle** (or `gradle bundleRelease`).

The app id and version live in `android/version.properties`; raise `versionCode` for every release.

## Privacy policy

https://reslaan.github.io/dawai/

## Notice

Dawai helps with reminders and record keeping. It does not diagnose and does not replace a doctor's or pharmacist's advice.
