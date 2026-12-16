<h1 align="center">🌿 VERDA</h1>

<p align="center"><b>See which bed needs you, and what to do before a cold night, from your phone.</b></p>

---

**VERDA** helps home gardeners manage an unheated greenhouse remotely. A live **zone map** shows which bed is too hot, too dry or at risk of frost. A **dashboard** shows the overall picture. A **cold-night card** lists what still needs doing before the gardener leaves. The planned app lets the owner control watering, roof vents, grow lights and the frost heater from their phone.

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

Team responsibilities are listed above. Application development starts in Week 3.

## Start here — weekly assignment map

Open the [documentation index](docs/README.md). It shows exactly where each week's assignment, source code, demo checklist, presentation, and video script are stored. Direct links: [Week 4](docs/week4/README.md) · [Week 5](docs/week5/README.md) · [Week 6](docs/week6/README.md).

## Project status

| Week | Deliverable | Status |
|---|---|---|
| 1 | Idea and team ([project charter PDF](docs/VERDA-Week1-Project-Charter.pdf)) | Complete |
| 2 | Design ([documentation](docs/week2-review/README.md), [PDF](docs/week2-review/VERDA-Week2-Design-Supplement.pdf), [app diagram](design/week2-review/architecture.svg)) | Prototype and documents available |
| 3 | App skeleton and test data | Complete: all screens in `app/`, login with Firebase Auth, Home reads Firestore |
| 4 | Login, dashboard and device control (M1–M3) | Implemented in the PR branch; verification with the team Firebase project pending |
| 5 | Automation, alerts, history, settings and offline handling (M4–M8) | Implemented in the PR branch; CI and seven-day history verification pending |
| 6 | Signature feature and final defense | Cold Night feature and defense materials added; final recording and live demo pending |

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

**React Native (Expo, TypeScript) + Firebase (Auth, Cloud Firestore).** We plan to preview the app on iPhones with Expo Go and build the Android APK with EAS. See the [stack rationale](docs/week2-review/README.md#stack).

## Repository layout

- [brief/](brief/) contains the team’s idea presentation.
- [docs/](docs/) contains the [weekly assignment index](docs/README.md), [Week 1 charter](docs/VERDA-Week1-Project-Charter.pdf), [Week 2 documents](docs/week2-review/README.md), [Week 4 folder](docs/week4/README.md), [Week 5 folder](docs/week5/README.md), [Week 6 folder](docs/week6/README.md), [Week 4 demo checklist](docs/week4-demo-checklist.md), [implementation status](docs/week4-6-implementation.md), [final presentation](docs/final-defense-presentation.md), and [demo video script](docs/demo-video-script.md).
- [design/week2-review/](design/week2-review/) contains the current architecture diagram.
- [app/](app/) is the Expo app. Screens live in `app/src/app/`, shared UI in `app/src/components/`.
- [app/src/data/](app/src/data/) is the data layer: Firebase setup, authentication, Firestore readings, owner-scoped settings/devices/alerts/history (`greenhouse-cloud.ts`), and the Home hook. Screens import from `@/data` only.
- [firebase/firestore.rules](firebase/firestore.rules) is the reference copy of the Firestore read rules.

## Run the app (Week 3)

You need Node.js 20+ and either the Expo Go app on a phone, an Android emulator or the iOS Simulator.

```bash
cd app
npm install
cp .env.example .env.local   # then fill in the Firebase web config
npx expo start
```

Press `a` for the Android emulator, `i` for the iOS Simulator, or scan the QR code with Expo Go. Log in with the test account (ask the team; the password is never stored in the repository). Home shows the average of the six beds from `greenhouses/verda-demo/zones/A…F`; pull down or tap **Refresh** to load fresh values.

Data model: `greenhouses/verda-demo` (`ownerId` = owner UID) → `zones/A…F` with `name, crop, plantCount, airTemp, airHumidity, soilMoisture, light` (klx) and `updatedAt` (Timestamp). Only the owner can read; nothing is public.

Never commit `.env.local`, passwords or service-account keys; they are in `.gitignore`.

## Week 4–6 implementation notes

The current application is a software-only prototype. The Week 4 foundation includes Firebase email/password sign-in, a Home dashboard that reads the four greenhouse measurements from Firestore, and a device-control screen. Device switches write virtual device states to Firestore. The scheduled sensor simulator reads those states and reflects their effects in simulated readings; no physical greenhouse hardware is connected.

- **Week 4 (M1–M3):** Firebase sign-in and Firestore dashboard are implemented. Manual device controls are available in the app prototype. Verify the Firebase test account and live Firestore data before the class demonstration.
- **Week 5 (M4–M8):** Manual/Auto mode evaluates Firestore zone readings, editable watering rules and crop limits are saved to Firestore, the sensor simulator generates threshold alerts and timestamped history samples, and the app reads those records. The simulator runs on the repository's 30-minute GitHub Actions schedule when its Firebase secret is configured.
- **Week 6:** The Cold Night checklist and frost-risk map are included as the signature feature. The next-24-hour forecast is fetched from Open-Meteo for the Almaty dacha persona. Checklist state is saved locally; seedling-cover confirmation remains a user checklist action rather than a physical sensor confirmation.

### Local state and privacy

The app stores interface preferences and Cold Night checklist progress in AsyncStorage. Owner-specific limits, schedules, mode, watering rules, and virtual device states are also saved in Firestore. Firebase credentials and service-account keys must never be committed.

### Verification checklist

1. Add the Firebase web configuration to app/.env.local and sign in with the team-provided test account.
2. Confirm that Home loads the four readings from greenhouses/verda-demo/zones/A…F.
3. Try an incorrect password and confirm that the Login screen shows a readable error.
4. Open Control, test Manual switches, then switch to Auto and inspect the displayed rules.
5. Edit and save a watering threshold; enter an invalid range or time and confirm that Settings rejects it.
6. Restart the app and confirm that local checklist progress and preferences remain; confirm cloud settings and device states are loaded after sign-in.
7. Open Alerts and History after the sensor simulator has run; confirm that alerts and chart points come from Firestore. Open Cold Night and check the live forecast; checklist confirmations remain local.

See [Week 4–6 implementation status](docs/week4-6-implementation.md) for the module-by-module scope and remaining integration work. A GitHub Actions workflow is configured to run Expo lint, TypeScript checks, and the sensor simulator dry run through [app-checks.yml](.github/workflows/app-checks.yml).
