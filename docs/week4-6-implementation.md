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
- Switches write owner-scoped virtual device state documents to Firestore. The sensor simulator reads those documents and reflects watering, ventilation, lighting, and heating in the next simulated reading cycle.
- This is a software-only device simulation; it does not operate physical greenhouse equipment.

### Week 4 demonstration sequence
1. Enter an incorrect password and show the error.
2. Sign in with the test account and show Home.
3. Change one zone reading in the Firestore Console and refresh Home.
4. Switch a device in the app, open the Firestore devices collection, and show the saved virtual device-state document. Explain that the sensor simulator applies the virtual state on its next scheduled run.

## Week 5 — M4 Automation, M5 Alerts, M6 History, M7 Settings, M8 Offline

### M4 — Modes and rules
- Manual and Auto modes are available.
- The watering rule supports a soil-moisture threshold, watering duration, wait interval, and selected zones; the saved rule and Manual/Auto mode are stored in the owner's Firestore settings document.
- The app evaluates current Firestore zone readings when Auto is enabled. The scheduled simulator repeats the threshold checks on each 30-minute run.
- Virtual device state is written to Firestore and applied by the simulator on its next cycle; no physical hardware is assumed.

### M5 — Alerts
- The sensor simulator creates Firestore alert documents for out-of-range air temperature, soil moisture, and air humidity readings.
- The Alerts screen reads recent Firestore alerts, shows unread state, marks opened alerts as read, and opens the relevant zone screen.
- Push notifications are not configured; alerts are in-app.

### M6 — History
- The sensor simulator stores timestamped readings for all six zones in the Firestore history collection every 30 minutes.
- The History screen reads stored Firestore samples and displays Day, Week, and Year periods with zone filters and charts for soil moisture, air temperature, and air humidity.
- Seven days of data accumulate after the simulator has run for seven days; no cleanup job is configured to remove older records.

### M7 — Settings
- Crop-specific temperature, humidity, and soil-moisture limits can be edited.
- Schedule and units can be changed.
- Invalid or reversed ranges and percentages outside 0–100 are rejected.
- Saved settings are written to the owner's Firestore settings document and are loaded when the screens open.
- The Auto rule engine and scheduled sensor simulator use the saved crop thresholds and watering rule.

### M8 — Offline and failure handling
- The Home screen reports Firebase read failures and offers retry instead of presenting stale values as live.
- Local preferences and Cold Night checklist state remain available in AsyncStorage.
- Device commands require a connection; queued command replay is not implemented. The app reports command failures rather than claiming that an offline command succeeded.

## Week 6 — Signature feature and final defense

### Signature feature: Cold Night readiness
- Cold Night screen presents the lowest temperature forecast for the next 24 hours from Open-Meteo for the Almaty dacha persona, a preparation checklist, and a frost-risk map for zones A and D.
- Checklist progress is retained locally. Closing vents sends virtual device-state updates to Firestore; covering seedlings remains a manual checklist confirmation.
- The frost-risk map uses the project's designed zone risk scenario; it is not derived from a live greenhouse sensor model.

### Final defense/demo sequence
1. Sign in and show the four dashboard readings.
2. Open the six-zone map and select a zone.
3. Demonstrate Manual mode and explain the Auto watering/ventilation rules.
4. Open Alerts and show how a heat/dry/humidity alert navigates to the relevant zone screen.
5. Open History and change the period and zone filter.
6. Edit a threshold in Settings, save it, then return to Control.
7. Finish with the Cold Night checklist and frost-risk map.
8. Explain that History and Alerts are backed by Firestore records created by the simulator, the weather forecast is live Open-Meteo data, and device states represent virtual equipment rather than physical hardware.

## Remaining integration work before calling all criteria fully complete

- Connect virtual device-state documents to physical hardware only if the course later introduces hardware; the current assignment is software-only.
- Configure push notifications if they are required beyond in-app alerts.
- Add command queue/replay if offline device operation is required.
- Confirm the GitHub Actions sensor simulator has the FIREBASE_SERVICE_ACCOUNT repository secret and wait for at least seven days of runs to demonstrate a full week of stored history.
- Run the project checks in the development environment: install dependencies, run Expo lint, run TypeScript type-check, then test on an emulator/device with the team's Firebase configuration.

## Safety and configuration

- The project is software-only; no hardware is assumed by this implementation.
- Keep app/.env.local, passwords, private keys, and service-account credentials out of Git.
- The Firestore rules in firebase/firestore.rules are a reference file. Confirm the live Firebase Console rules match the intended owner-only access before the demo.
