# Weeks 5–6 defense notes

Any member can be asked about any part. Read your own section and the common questions.

## One hour before

1. In `tools/sensor-simulator`, set `FIREBASE_SERVICE_ACCOUNT_FILE`, then run `node seed.mjs`. It fills the last 7 days of history and sets a test frost for tonight. Run it on the day itself, because the forecast is valid for one night.
2. Run `node demo.mjs save`, then start `node simulate.mjs --watch` and leave it running.
3. Install the latest APK on the phone, log in and set Control to **Manual** with every device off.
4. Keep both accounts at hand. Do not show the passwords on screen.

Automatic watering does not start in the no-watering hours (22:00 to 06:00), and a bed that was just watered waits 30 minutes. For Auto tests, use Zone B, C or E: these are the beds in the saved rule.

## Week 5 steps

| Step | Do | Expect |
|---|---|---|
| M4 | Control → Auto. Set `zones/B/soilMoisture` to 20 in Firebase Console | Watering, Zone B turns on by rule for 2 minutes |
| M5 | Set `zones/A/airTemp` to 45 | "Zone A is overheating"; a tap opens Zone A |
| M6 | History → Day, then Week | Soil, temperature and humidity charts |
| M7 | Settings → change "Water when soil is below" | The rule uses the new value at once; −50 is refused |
| M8 | Airplane mode on, then off | "No connection to the greenhouse"; fresh data returns by itself |

If another bed is too cold, the shared roof vents stay closed even when Zone A is at 45 °C. The alert still appears.

## Final defense: 10 minutes

1. Presentation, 2 min.
2. Live demo, 4 min: Home status → overheating and vents → Auto watering → weekly chart → Cold Night.
3. Stress test, 2 min: no internet, 45 °C, threshold −50.
4. Questions, 2 min: every member answers about their own part.

## Questions by member

**Aiken: login, Home, map, Control** (`login.tsx`, `home.tsx`, `map.tsx`, `control.tsx`)
- *How does the app know a command arrived?* It shows the confirmation only after Firestore accepts the write. After 8 seconds without an answer it shows an error.
- *How does Home update without a refresh?* `live.tsx` subscribes with `onSnapshot`, and every screen reads the same provider.

**Arujan: design, shared UI, Settings** (`verda-auth.tsx`, `verda-sheet.tsx`, `settings.tsx`)
- *How is the status clear within 5 seconds?* Home starts with one sentence, such as "2 beds need you", and lists problems before numbers.
- *What happens with −50%?* `validateSettings` refuses it before saving, and the Firestore rules refuse it on the server.

**Assylai: Firebase, rules, automation, offline, Cold Night data** (`app/src/data/`, `firestore.rules`, `simulate.mjs`)
- *Where is the automatic rule checked?* In `automationCommands` in `model.ts` while the app is open, and in `autoCommands` in `simulate.mjs` on scheduled runs.
- *How does the app notice the internet is back?* NetInfo reports the connection and Firestore resumes its listeners.
- *Where does the frost forecast come from?* Scheduled simulator runs read Open-Meteo for Almaty. The screen names the source.

**Assel: alerts, history, testing** (`alerts.tsx`, `history.tsx`)
- *When does an alert appear?* When any of temperature, air humidity or soil moisture is outside that crop's limits. Light has no limit.
- *How is the chart built?* From stored readings, averaged over 2 hours for Day and 6 hours for Week. A gap in the data is a gap in the line.

## What is simulated

There is no hardware: readings and devices are virtual. Alerts appear inside the app, not as phone push notifications.
