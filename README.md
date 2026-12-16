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

## Project status

| Week | Deliverable | Status |
|---|---|---|
| 1 | Idea and team ([project charter PDF](docs/VERDA-Week1-Project-Charter.pdf)) | Complete |
| 2 | Design ([documentation](docs/week2-review/README.md), [PDF](docs/week2-review/VERDA-Week2-Design-Supplement.pdf), [app diagram](design/week2-review/architecture.svg)) | Prototype and documents available |
| 3 | App skeleton and test data | Complete: all screens in `app/`, login with Firebase Auth, Home reads Firestore |
| 4 | Login, dashboard and device control (M1–M3) | UI and Firebase sign-in/read screens present; device writes and live refresh still require Firebase integration |
| 5 | Automation, alerts, history, settings and offline handling (M4–M8) | Screens and demo interactions present; automation, live alerts, Firestore history/settings persistence and full offline recovery are not yet production-wired |
| 6 | Signature feature and final defense | Cold Night and frost map screens present; forecast is demo data; final video and presentation materials are in docs/week6/ |

## Weeks 4–6 delivery pack

- [Week 4 implementation and acceptance checklist](docs/week4/README.md)
- [Week 5 implementation and acceptance checklist](docs/week5/README.md)
- [Week 5 presentation slide outline](docs/week5/presentation.md)
- [Week 6 final feature and defense pack](docs/week6/README.md)
- [Week 6 presentation slide outline](docs/week6/presentation.md)
- [Demo video storyboard and narration](docs/week6/demo-video-script.md)
- [QA checklist](docs/QA-WEEKS-4-6.md)

**Important:** the existing UI includes prototype/demo state. Do not describe device actions, push notifications, automatic rules, forecast values or history charts as live hardware/cloud features until the corresponding Firebase services and tests are connected. The app currently reads greenhouse zone measurements from Firestore; the simulator writes test readings when its GitHub Actions secret is configured.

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
- [docs/](docs/) contains the Week 1 charter and Week 2 documents.
- [design/week2-review/](design/week2-review/) contains the current architecture diagram.
- [app/](app/) is the Expo app. Screens live in `app/src/app/`, shared UI in `app/src/components/`.
- [app/src/data/](app/src/data/) is the data layer: Firebase setup (`firebase.ts`), sign-in (`auth.ts`), Firestore reads (`greenhouse.ts`) and the Home hook (`use-home-summary.ts`). Screens import from `@/data` only.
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
