# VERDA demo video script (about 3 minutes)

## Recording preparation
- Use the team's test Firebase account; do not show the password.
- Start the Expo app and sign in before recording.
- Make sure the sensor simulator has written current readings, history samples, and alerts to Firestore.
- Close unrelated windows and hide personal notifications.
- Record the app screen and narrate the steps clearly.
- Do not show Firebase service-account JSON, passwords, or `.env.local`.

## Scene 1 — Problem and solution (0:00–0:20)
**On screen:** VERDA title and Home screen.

**Narration:** “VERDA is a mobile Smart Greenhouse application for an owner who cannot check the greenhouse throughout the day. It brings six growing zones, sensor readings, virtual equipment control, alerts, and preparation for a cold night into one app.”

## Scene 2 — Login and dashboard (0:20–0:50)
**On screen:** Login, then Home.

**Narration:** “The application uses Firebase Authentication. After sign-in, the dashboard displays air temperature, air humidity, soil moisture, and light from Firestore. The last-update label and Refresh action help the owner check current data.”

## Scene 3 — Six-zone map and controls (0:50–1:20)
**On screen:** Map, open Zone B, then Control in Manual mode.

**Narration:** “The greenhouse map contains six zones. A zone page shows its crop and readings. Manual controls save virtual watering and ventilation states to Firestore. The sensor simulator applies those states to later simulated readings.”

## Scene 4 — Auto mode and settings (1:20–1:55)
**On screen:** Control → Auto, then Settings and Automatic watering.

**Narration:** “Auto mode uses crop limits and the watering rule saved in Firestore. The rule defines a soil-moisture threshold, watering duration, wait interval, and selected zones. Quiet hours and the grow-light schedule are also applied by the simulator.”

## Scene 5 — Alerts and history (1:55–2:30)
**On screen:** Alerts, then History with Week and a zone filter.

**Narration:** “When simulated readings move outside the saved limits, the simulator creates an in-app alert. The alert list is read from Firestore. Timestamped readings are also stored, so the History screen can show soil moisture, air temperature, and air humidity over a selected period.”

## Scene 6 — Cold Night and conclusion (2:30–3:00)
**On screen:** Cold Night forecast, checklist, frost-risk map.

**Narration:** “The Cold Night screen shows the lowest temperature forecast for the next 24 hours and a short preparation checklist. The frost-risk map highlights the zones that need attention. VERDA demonstrates how a software-only greenhouse system can help the owner monitor conditions and decide what to do while away.”

## Final caption
**VERDA — See which bed needs you, and what to do before a cold night.**

## Honest demo notes
- The project uses simulated sensor readings and virtual devices; no physical greenhouse hardware is connected.
- Weather forecast data comes from Open-Meteo for the Almaty dacha persona.
- Checklist progress is stored locally; covering seedlings is a manual checklist confirmation.
- In-app alerts are implemented; push notifications are not configured.
