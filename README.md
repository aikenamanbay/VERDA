<h1 align="center">🌿 VERDA</h1>

<p align="center"><b>See which bed needs you, and what to do before a cold night, from your phone.</b></p>

---

**VERDA** helps home gardeners manage an unheated greenhouse remotely. A live **zone map** shows which bed is too hot, too dry or at risk of frost. A **dashboard** shows the overall picture. A **cold-night card** lists what still needs doing before the gardener leaves. The app lets the owner control watering, roof vents, grow lights and the frost heater from their phone.

Built by **Team Supernova** for the *Smart Greenhouse* course project (6 weeks, November–December 2026).

## Target user

Aigerim, 37, grows tomato seedlings, cucumbers and lettuce in an unheated 6-bed greenhouse at her dacha. She works weekdays in the city, can't ventilate at midday, waters by guesswork, and sometimes forgets to close the vents or cover the seedlings before a frosty night. Full persona: [project charter](docs/VERDA-Week1-Project-Charter.pdf).

## Team and roles

| Member | Role | Owns in the app (code + design) |
|---|---|---|
| **Aiken Amanbay** | Lead mobile developer | Project setup, navigation, M1 Login, M2 Dashboard, Zone Map, M3 Device control |
| **Arujan Tulegenova** | Product designer | Logo, design system, Figma mockups and clickable prototype; codes the shared UI kit and the M7 Settings screen |
| **Assylai Zhumakulova** | Backend and data engineer | Firebase project, Firestore schema, security rules, test-data seed, data layer, M4 Automation, M8 Offline, cold-night logic |
| **Assel Balgabay** | Product manager and QA | Charter, README, task board, M5 Alerts, M6 History charts, testing, demo video, final presentation |

## Project status

| Week | Deliverable | Status |
|---|---|---|
| 1 | Idea and team ([project charter PDF](docs/VERDA-Week1-Project-Charter.pdf)) | Complete |
| 2 | Design ([documentation](docs/week2-review/README.md), [PDF](docs/week2-review/VERDA-Week2-Design-Supplement.pdf), [app diagram](design/week2-review/architecture.svg), [presentation](docs/week2/VERDA-Week2-Presentation.pdf)) | Prototype and documents available |
| 3 | App skeleton and test data | Complete: all screens in `app/`, login with Firebase Auth, Home reads Firestore |
| 4 | Login, dashboard and device control (M1–M3) | Complete: logout, clear sign-in errors, owner-only data, live Home/Map/Zone, device commands saved in Firestore |
| 5 | Automation, alerts, history, settings and offline handling (M4–M8) ([presentation](docs/week5/VERDA-Week5-Presentation.pdf)) | Complete: Auto watering rule, alerts with zone and reason, Day/Week history, validated settings, offline banner and recovery |
| 6 | Signature feature and final defense | Cold Night checklist, Android APK build, [presentation](docs/week6/VERDA-Week6-Final-Presentation.pdf), [APK and demo video](https://github.com/aikenamanbay/VERDA/releases/tag/v1.0.0), [demo video script](docs/week6/video-script.md) |

## Current Figma prototype

[Open Verda Copy in Figma](https://www.figma.com/design/Cpu2TuHMSD0BYgCJ9bxeu6/Verda--Copy-?node-id=2029-1402)

- Welcome, sign-in and sign-in error
- Home dashboard, greenhouse status and no-connection state
- Greenhouse map with heat, soil moisture, plants and frost risk, plus details for zones A–F
- Device control, Manual and Auto modes, and automatic watering
- Alerts, Day and Week history, Profile and Settings
- Cold Night forecast and checklist

The Week 2 documentation lists the remaining prototype fixes before the defense.

## Tech stack

**React Native (Expo, TypeScript) + Firebase (Auth, Cloud Firestore).** We preview the app on iPhones with Expo Go and build the Android APK locally with Gradle (see [Build the Android APK](#build-the-android-apk)). See the [stack rationale](docs/week2-review/README.md#stack).

## Repository layout

- [brief/](brief/) contains the team’s idea presentation.
- [docs/](docs/) contains the Week 1 charter and Week 2 documents.
- [design/week2-review/](design/week2-review/) contains the current architecture diagram.
- [app/](app/) is the Expo app. Screens live in `app/src/app/`, shared UI in `app/src/components/`.
- [app/src/data/](app/src/data/) is the data layer: Firebase setup (`firebase.ts`), sign-in (`auth.ts`), live listeners and device commands (`live.tsx`), history (`history.ts`) and the rules and limits (`model.ts`). Screens import from `@/data` only.
- [app/src/i18n/](app/src/i18n/) holds every text in English, Russian and Kazakh (`strings.ts`). The language is chosen on the first screen or in **Profile → Language** and is kept on the phone; English is the default.
- [firebase/firestore.rules](firebase/firestore.rules) is the copy of the published Firestore security rules.
- [tools/sensor-simulator/](tools/sensor-simulator/) holds the sensor simulator (`simulate.mjs`), the test-data seed (`seed.mjs`) and the demo helper (`demo.mjs`).
- [docs/week6/](docs/week6/) holds the final presentation, the [defense notes](docs/week6/defense.md), the demo video script and app screenshots.

## Run the app

You need Node.js 22+ and the Expo Go app on a phone, an Android emulator or the iOS Simulator.

```bash
cd app
npm install
cp .env.example .env.local   # then fill in the Firebase web config
npx expo start
```

Press `a` for the Android emulator, `i` for the iOS Simulator, or scan the QR code with Expo Go. Log in with the greenhouse owner account (ask the team; passwords are never stored in the repository).

Checks before a commit:

```bash
cd app
npm run typecheck && npm run lint && npm test
cd ../tools/sensor-simulator && npm test
```

GitHub runs the same checks on every pull request (`.github/workflows/app-checks.yml`).

### Firebase setup

- **Web config:** `app/.env.local` (ignored by Git) holds the `EXPO_PUBLIC_FIREBASE_*` values from Firebase Console → Project settings → Your apps → Web app. They are public client settings; access is protected by the security rules, not by hiding them.
- **Security rules:** paste [firebase/firestore.rules](firebase/firestore.rules) into Firebase Console → Firestore Database → Rules and press **Publish**. Only the greenhouse owner (`greenhouses/{id}.ownerId`) can read or change it. The app may write only the mode, device state, the activity log, settings (with range checks) and the Cold Night checklist.
- **Service-account key:** needed only by the tools in `tools/sensor-simulator/`. Keep it in a local file outside Git (`*-firebase-adminsdk-*.json` is ignored) and, for GitHub Actions, in the repository secret `FIREBASE_SERVICE_ACCOUNT`. Never commit it.

Data model: `greenhouses/verda-demo` (`ownerId`, `mode`, `simulatorPaused`) → `zones/A…F` (readings and `updatedAt`), `devices/*` (`isOn`, `source`, `runUntil`), `settings/main` (crop limits, watering rule, schedule, units), `history/*` (hourly readings), `activity/*` (device log), `forecast/tonight` and `checklist/{date}` (Cold Night).

### Sensor simulator and test data

Until real sensors exist, the **Sensor simulator** workflow (`.github/workflows/sensor-simulator.yml`) runs every 30 minutes. It moves the readings with the time of day, applies the devices the app switches on (watering raises soil moisture, vents cool the air), runs the Auto rules while the app is closed, writes `history` and updates the Cold Night forecast from [Open-Meteo](https://open-meteo.com/). GitHub often delays scheduled runs to a few per day, so for a demo run `node simulate.mjs --watch` on a laptop: it sends readings for every bed each 15 s.

```bash
cd tools/sensor-simulator
npm ci
export FIREBASE_SERVICE_ACCOUNT_FILE=../../<service-account-key>.json
node seed.mjs                      # devices, settings, test frost forecast, 7 days of history (safe to repeat)
node simulate.mjs --watch          # local demo: new readings for every bed each 15 s
node demo.mjs save                 # remember the current state before a test
node demo.mjs set A airTemp 45     # overheat Zone A (same as editing the field in Firebase Console)
node demo.mjs set B soilMoisture 20
node demo.mjs pause | resume       # stop/restart the simulator's own drift so test values stay put
node demo.mjs restore              # put back readings, devices, settings and mode; untick test checklists
```

The app also has a development-only switch, **Profile → Test: no connection**, which disconnects Firestore to test the offline banner and the refused commands. It is not shown in the APK.

## Build the Android APK

The APK is built locally (no EAS account needed). You need JDK 17 and the Android SDK (`ANDROID_HOME`).

```bash
cd app
npx expo prebuild --platform android      # creates app/android (ignored by Git)
cd android
./gradlew assembleRelease
```

The file appears at `app/android/app/build/outputs/apk/release/app-release.apk`. It is signed with the debug key, which is enough to install it on a phone for the demo (allow installing from unknown sources). The Firebase web config from `app/.env.local` is built into the APK, so make that file before building. The APK is not committed to Git; share it through the team drive or a GitHub release.

## Demo (final defense)

1. **Before:** `node demo.mjs save`, then start `node simulate.mjs --watch`. Log in as the owner.
2. **Live data (M1–M2):** Home shows the update time, Live/Offline and the beds that need attention; Map and Zone show the same numbers.
3. **Overheat (M3, M5):** `node demo.mjs set A airTemp 45` → banner “Zone A is overheating” → open Zone A → turn on Roof vents → “Confirmed” → the temperature falls on the next simulator steps.
4. **Auto watering (M4):** Control → Auto. `node demo.mjs set B soilMoisture 20` → Watering, Zone B turns on “by rule” for 2 minutes, soil rises, then it waits 30 minutes before another run. During no-watering hours the screen explains why it waits.
5. **History (M6):** History → Week → Zone B: “Too dry … at the lowest”, with soil, temperature and humidity charts.
6. **Settings (M7):** enter −50 for the watering threshold → the change is refused and nothing is saved.
7. **Offline (M8):** turn on airplane mode on the phone (or the development switch) → banner, controls refused; turn it off → fresh data returns.
8. **Cold Night (signature):** Home → Frost tonight → vents closed → Cover the seedlings → Done → “You can leave now”. Reopen the app: the checklist is still saved for tonight.
9. **After:** stop the simulator and run `node demo.mjs restore`.

The presentation is [docs/week6/VERDA-Week6-Final-Presentation.pptx](docs/week6/VERDA-Week6-Final-Presentation.pptx) and the frame-by-frame video plan is [docs/week6/video-script.md](docs/week6/video-script.md).

Never commit `.env.local`, passwords or service-account keys; they are in `.gitignore`.
