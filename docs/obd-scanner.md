# OBD2 scanner

`/app/scan` connects to an ELM327 OBD2 adapter from Chrome on Android, reads the car's trouble codes,
self-tests (readiness), freeze frame, VIN and live readings, and asks Claude for fix steps. Scans stay on
the phone (last 5); nothing is stored on the server except the AI usage log. It is separate from the
inspection report for now; see "Report integration" below.

## How it connects

| Adapter | Browser API | Where |
|---|---|---|
| Classic Bluetooth ELM327 (most cheap dongles, pair with PIN 1234/0000) | Web Serial over RFCOMM | Chrome 137+ on Android, Chrome 117+ desktop |
| Bluetooth LE ELM327 (Vgate iCar Pro BLE, OBDLink CX, "BLE 4.0" dongles) | Web Bluetooth | Chrome on Android and desktop |
| USB cable | Web Serial | Desktop Chrome or Edge |
| Wi-Fi ELM327 | Not reachable from a browser | Needs the APK (native) |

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

## Try it on a phone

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
- Von Restorff: the one sandstone badge marks demo data.

## Report integration (later)

`ScanResult` is plain JSON validated by `scanResultSchema`, so it can be stored per car (an `obd_scans`
table, RLS like the rest) and shown as a report section: check engine light, codes, readiness and
"codes cleared N km ago". The VIN from the scan can be checked against the chassis photo.
`/api/obd/guidance` already accepts a `carId` for make, model, year and fuel.
