# OBD2 scanner

`/app/scan` connects to an ELM327 OBD2 adapter from Chrome on Android or the Treadmark Android app, reads the car's trouble codes,
self-tests (readiness), freeze frame, VIN and live readings, and asks Claude for fix steps. Scans stay on
the phone (last 5); nothing is stored on the server except the AI usage log. It is separate from the
inspection report for now; see "Report integration" below.

## How it connects

| Adapter | In Chrome | In the Android app |
|---|---|---|
| Classic Bluetooth ELM327 (most cheap dongles, pair with PIN 1234/0000) | Web Serial over RFCOMM, Chrome 137+ on Android | `ObdLink` plugin: list of paired devices, RFCOMM socket |
| Bluetooth LE ELM327 (Vgate iCar Pro BLE, OBDLink CX, "BLE 4.0" dongles) | Web Bluetooth | `@capacitor-community/bluetooth-le` |
| USB cable | Web Serial, desktop Chrome or Edge | Not supported |
| Wi-Fi ELM327 (default 192.168.0.10:35000) | Not reachable from a browser | `ObdLink` plugin: TCP over the Wi-Fi network |

iPhone browsers have neither API, so the screen says so there.

## Code

| What | Where |
|---|---|
| Byte pipe interface | `lib/obd/transport.ts` |
| Web Serial and Web Bluetooth links | `lib/obd/transports.ts` (types in `web-apis.d.ts`) |
| ELM327 commands, prompt handling, multi-frame CAN | `lib/obd/elm327.ts` |
| Mode 01 PIDs and formulas | `lib/obd/pids.ts` |
| Trouble codes, readiness monitors | `lib/obd/dtc.ts`; titles for about 200 generic codes in `dtc-codes.ts` |
| Scan order, saved JSON shape (zod), clear codes | `lib/obd/scan.ts` |
| Simulated adapter + car (CAN and ISO 9141) | `lib/obd/demo.ts`, used by the tests and "Try a demo car" |
| Scans kept on the phone | `lib/obd/history.ts` |
| Fix guidance prompt and schema | `lib/ai/obd-guidance.ts`; call in `lib/ai/claude.ts` (`adviseOnScan`); route `app/api/obd/guidance` |
| Screen | `app/app/(dashboard)/scan/*`; preview without login at `/dev/scan` (dev only) |
| Limits (live refresh, history size, guidance per day) | `OBD` in `lib/config.ts` |

Code titles are reference data and stay English in Hindi too (like part names); everything else,
including the fix guidance, is in the reader's language.

## Android app

The app is a Capacitor shell (`capacitor.config.ts`, `android/`) that opens the deployed site in a
WebView, so every screen, login and payment is the same code as the web app and ships with each Vercel
deploy. Only the scanner links are native:

- `android/app/src/main/java/in/treadmark/app/ObdLinkPlugin.java`: paired classic Bluetooth devices
  (likely OBD names first), RFCOMM connect (secure, insecure, then channel 1), Wi-Fi TCP bound to the
  Wi-Fi network (the dongle's Wi-Fi has no internet, so Android would otherwise route over mobile data),
  and shortcuts to the Bluetooth and Wi-Fi settings.
- `lib/obd/native-transports.ts`: the JS side, plus BLE through the community plugin. The scanner picks
  these when `Capacitor.isNativePlatform()` is true.
- `native/www/offline.html`: shown when the site can't load (no signal), in English and Hindi.

Permissions: Bluetooth connect and scan (Android 12+, `neverForLocation`), location only on Android 11
and older (needed there for BLE scans), network state.

The app id `in.treadmark.app` can't change once the app is on the Play Store.

### Build the APK

GitHub Actions (`.github/workflows/android.yml`) builds a debug APK on every push that touches the app
and attaches it to the run as an artifact: open the run, download `treadmark-debug-N`, unzip, and open the
APK on the phone (allow "Install unknown apps" for the browser or Files). Set the `APP_URL` repository
variable to the site the app should open; without it, it opens `https://treadmark.vercel.app`.

For a signed release APK and Play Store bundle, add the secrets `ANDROID_KEYSTORE_BASE64`,
`ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. Make the keystore once and
keep it safe; Play needs the same key for every update:

```bash
keytool -genkeypair -v -keystore treadmark-release.jks -alias treadmark -keyalg RSA -keysize 2048 -validity 10000
```

```bash
base64 -w0 treadmark-release.jks
```

Locally (Node 24, JDK 21, Android SDK): `CAP_SERVER_URL=https://your-site npm run android:apk`. The APK is
in `android/app/build/outputs/apk/debug/`. `CAP_SERVER_URL=http://<laptop-ip>:3000` points the app at a
dev server (cleartext is allowed only for http URLs); `CAP_DEBUG=1` turns on `chrome://inspect`.

## Try it in Chrome

1. `npm run dev:lan`, open `http://<laptop-ip>:3000/app/scan` in Chrome on the Android phone (Web Serial
   and Web Bluetooth need HTTPS or localhost, so use a tunnel such as the one in `DEV_LAN_ORIGIN`, or the
   Vercel preview).
2. Pair the dongle in Android Bluetooth settings, plug it in, key to ON, close Car Scanner.
3. Tap Connect scanner and pick the dongle. If nothing appears, try "My scanner is Bluetooth LE".
4. "Try a demo car" runs the whole flow without a car.

## UX rules applied

- Hick: one primary action in the bottom bar per state (Connect, Get fix steps, Scan again, Stop).
  Bluetooth type and the demo are quiet text links.
- Fitts: 44px+ targets, primary in thumb reach, destructive Clear codes away from it and behind a sheet.
- Miller: setup in 4 numbered steps; self-tests, freeze frame, live readings and car details folded.
- Doherty and goal-gradient: the scan shows each of its 5 steps as it runs, with a progress bar.
- Jakob: codes, badges and folds look like the rest of Treadmark; Android's own device picker.
- Peak-end: results open on one verdict (light on or off, number of codes), then any red flag.
- Postel: Hindi and English, any adapter type, any OBD protocol; errors say what to do next.
- Von Restorff: the one highlight badge marks demo data.

## On the report

A scan can go on a car's report: "Add to a car's report" on the scan results, or "Scan with OBD2" on the
report screen, which opens the scanner with that car already chosen. Demo scans are refused in the browser,
the server action and the table.

- Stored in `obd_scans` (one row per car, the latest scan replaces the last; RLS like the rest), checked with
  `scanResultSchema` on the way in and out.
- `lib/report/scan.ts` turns it into what buyers read, on the page and in the PDF: check engine light, codes,
  self-tests, distance since codes were cleared, battery voltage. The VIN is never shown.
- Stored codes and a lit check engine light are a red flag; a pending code, or codes cleared a short drive ago,
  an amber one. Each stored code also takes 1.0 off
  the condition score and each pending one 0.3 (`lib/score.ts`), even when the section is hidden.
- The owner can hide the section, like the price.
- The scan comes from the user's own phone, like the checklist. When the car was filled in from a real RC lookup
  that gives a chassis number, `lib/obd/vin-check.ts` compares it with the scan's VIN, allowing for masked digits.
  A mismatch asks the user to confirm before saving, and shows on their report screen until the scan is replaced
  or removed. Buyers are not told, and neither number leaves the server. Cars entered by hand, or found by the
  mock provider, have no number to compare.
- Each code comes with what it means and a question to ask the seller, in English and Hindi, on the scan results,
  the report page and the PDF (English). `lib/obd/code-help.ts` maps a code to its explanation (`t.obd.codeHelp`),
  falling back to its system for codes not in our list. This is fixed text: no AI call. Code titles stay English.

`/api/obd/guidance` already accepts a `carId` for make, model, year and fuel.
