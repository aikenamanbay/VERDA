# VERDA — Week 4–6 implementation status

This document records what is present in the repository and what still needs a real integration or a live demonstration. It intentionally separates working Firebase features from local prototype behavior.

## Week 4 — M1 Login, M2 Dashboard, M3 Device control

### M1 — Sign in
- Firebase Authentication email/password sign-in is implemented in the Login screen.
- Empty fields and invalid credentials show readable errors.
- The user session is restored by Firebase Auth persistence.
- Demonstration: try an incorrect password, then sign in with the team test account, open Home, and sign out.

### M2 — Greenhouse dashboard
- Home reads six zone documents from Cloud Firestore.
- It displays average air temperature, air humidity, soil moisture, and light, plus the latest zone update time.
- A refresh action requests current server data.
- When the read fails, the screen shows an error rather than presenting old values as live.

### M3 — Equipment controls
- Control screen exposes watering, roof vents, grow lights, and frost heater.
- Zone-level watering and ventilation controls are also shown on the zone detail screen.
- Current switch state is a local demonstration state. It is not a confirmed remote device command and is not written to Firestore.
- Do not describe a switch as physically operating greenhouse equipment.

### Week 4 demonstration sequence
1. Enter an incorrect password and show the error.
2. Sign in with the test account and show Home.
3. Change one zone reading in the Firestore Console and refresh Home.
4. Switch a device in the app and explain that the current repository demonstrates the UI state locally; verify any Firestore command write only after a real command service is added.

## Week 5 — M4 Automation, M5 Alerts, M6 History, M7 Settings, M8 Offline

### M4 — Modes and rules
- Manual and Auto modes are available.
- The watering rule supports a soil-moisture threshold, watering duration, wait interval, and selected zones.
- The app now persists its prototype settings and device state locally.
- In Auto mode, the demonstration rules inspect the six predefined bed values and switch on watering for selected dry zones or ventilation for hot zones.
- The rule engine currently uses the repository's demonstration bed readings, not a continuous Firestore sensor stream. It does not send real hardware commands.

### M5 — Alerts
- The Alerts screen contains heat, dry-soil, frost, watering-complete, and ventilation examples.
- The heat/dry/frost entries navigate to their related zone or Cold Night screen.
- The current alert list is demonstration content. It is not yet generated from every live out-of-range Firestore reading, and push notifications are not configured.

### M6 — History
- The History screen provides Day, Week, and Year selectors, zone filters, and charts for soil moisture, air temperature, and air humidity.
- Current chart values are static demonstration series. They are not yet queried from a seven-day Firestore history collection.
- A Firestore history writer, retention policy, and live period query remain to be integrated.

### M7 — Settings
- Crop-specific temperature, humidity, and soil-moisture limits can be edited.
- Schedule and units can be changed.
- Invalid or reversed ranges and percentages outside 0–100 are rejected.
- Saved settings are retained locally on the device and are used by the prototype Auto rules.
- Settings are not yet synchronized to an owner-specific Firestore document.

### M8 — Offline and failure handling
- The Home screen reports Firebase read failures and offers retry instead of presenting stale values as live.
- Prototype preferences and checklist state can still be read from local device storage.
- A complete offline sensor cache, visible global connection state, and queued/retried device commands are not implemented.

## Week 6 — Signature feature and final defense

### Signature feature: Cold Night readiness
- Cold Night screen presents a forecast card, a short preparation checklist, and a frost-risk map for zones A and D.
- Checklist progress is retained locally.
- The map and checklist provide a clear demonstration path for the greenhouse persona.
- Forecast and checklist confirmations are prototype data; the app does not use a live weather provider or receive physical confirmation from vents/covers.

### Final defense/demo sequence
1. Sign in and show the four dashboard readings.
2. Open the six-zone map and select a zone.
3. Demonstrate Manual mode and explain the Auto watering/ventilation rules.
4. Open Alerts and show how a heat/dry/frost item navigates to the relevant screen.
5. Open History and change the period and zone filter.
6. Edit a threshold in Settings, save it, then return to Control.
7. Finish with the Cold Night checklist and frost-risk map.
8. Clearly label static sample charts, forecast values, and local device switches as prototype data.

## Remaining integration work before calling all criteria fully complete

- Replace the local device switch demonstration with an authenticated Firestore command flow or a server/API command endpoint, including command status and failure feedback.
- Evaluate live sensor readings against saved thresholds and generate a deduplicated alert for each out-of-range condition.
- Store timestamped sensor samples in Firestore and query actual data for Day/Week/Year charts; confirm the required minimum seven-day retention.
- Persist owner-specific settings and automation rules in Firestore, with owner-only security rules and validation.
- Add a real connection state and safe retry/queue behavior for offline commands.
- Connect the Cold Night forecast to an agreed data source if live forecast data is part of the assessment.
- Run the project checks in the development environment: install dependencies, run Expo lint, run TypeScript type-check, then test on an emulator/device with the team's Firebase configuration.

## Safety and configuration

- The project is software-only; no hardware is assumed by this implementation.
- Keep app/.env.local, passwords, private keys, and service-account credentials out of Git.
- The Firestore rules in firebase/firestore.rules are a reference file. Confirm the live Firebase Console rules match the intended owner-only access before the demo.
