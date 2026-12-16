# Week 4 — Core application (M1–M3)

## Goal
Deliver a dependable sign-in flow, a readable six-zone dashboard and a clear device-control interface.

## M1 — Login and session
- Sign in with Firebase Authentication (email/password).
- Wait for Firebase to restore the saved session before requesting owner-only data.
- Log out through Firebase Auth, then return to the welcome route.
- Show a readable error for invalid credentials, missing Firebase configuration and network failure.

**Repository implementation:** app/src/app/login.tsx, app/src/data/auth.ts, app/src/data/firebase.ts. The Profile logout action now calls the shared signOut() function before navigation.

## M2 — Dashboard and zones
- Show air temperature, air humidity, soil moisture and light.
- Display six greenhouse zones and a clear last-updated label.
- Pull-to-refresh must request current Firestore values.
- Never present old readings as newly fetched values after a failed request.

**Repository implementation:** app/src/app/home.tsx, app/src/data/greenhouse.ts, app/src/data/use-home-summary.ts. The current implementation performs an explicit server read on screen load/refresh; it is not a realtime listener. The scheduled simulator writes test values only when FIREBASE_SERVICE_ACCOUNT is configured in GitHub Actions.

## M3 — Device control
- Present watering, roof vents, grow lights and frost heater.
- Manual mode allows the user to operate the demo switches.
- Auto mode displays the configured rules and disables manual switches.
- Show clear pending/success/failure feedback for a real device command.

**Current limitation:** demo controls are stored locally on the device with AsyncStorage; they are not synced to Firestore and do not control physical hardware. Treat the switches as a UI prototype until a device gateway and authenticated write path are installed.

## Evidence for the defense
1. Sign in with the Firebase test account.
2. Show the dashboard and six zones.
3. Refresh and point out the timestamp.
4. Open Control and switch Manual/Auto.
5. Show all four device cards.
6. Log out and confirm the session returns to the welcome screen.

## Acceptance checklist
- [ ] Correct credentials open Home.
- [ ] Wrong credentials show a readable error.
- [ ] Logout ends the Firebase session.
- [ ] Dashboard shows four metrics and six zones from Firestore.
- [ ] Refresh updates the readings timestamp.
- [ ] Control clearly labels demo-only device actions until hardware integration is complete.
