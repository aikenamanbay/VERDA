# Week 5 — Automation, Alerts, History, Settings and Offline (M4–M8)

**Assignment:** Week 5 full module implementation.

## What the week requires
- **M4 Modes:** Manual and Auto; automation rules act on sensor readings.
- **M5 Alerts:** out-of-range readings create alerts; alerts open the related screen.
- **M6 History:** charts for at least two readings, selectable period, readable axes/units, stored data.
- **M7 Settings:** editable crop thresholds, schedule and units; invalid values rejected; saved settings affect automation.
- **M8 Offline:** clear Firebase connection/read failure state; app does not pretend old values are current.


## Known rubric points

The Week 5 rubric shared for the project assigns:
- **M4 Modes — 20 points:** Manual and Auto both work; rules can switch virtual devices on/off.
- **M5 Alerts — 15 points:** every out-of-range condition produces a clear alert; tapping it opens the related screen.
- **M6 History — 20 points:** at least two readable charts, period selection, clear axes and units, and actual stored samples.
- **M7 Settings — 10 points:** values are saved, used by automation, and invalid ranges are rejected.

The remaining M8/offline criterion is part of the project brief; use the course's full Week 5 rubric sheet for its exact point allocation if one is supplied separately. This repository does not invent an M8 score.

## Where the work is in GitHub

| Part | File / folder | What to open |
|---|---|---|
| Full Week 5 implementation notes | [week4-6-implementation.md](../week4-6-implementation.md) | M4–M8 scope and remaining setup |
| Manual/Auto + rules | [app/src/app/control.tsx](../../app/src/app/control.tsx) | Mode switching and automation |
| Watering rule editor | [app/src/app/watering-rule.tsx](../../app/src/app/watering-rule.tsx) | Threshold, duration, wait and zones |
| Crop thresholds/schedule/units | [app/src/app/settings.tsx](../../app/src/app/settings.tsx) | M7 settings and validation |
| Firestore cloud logic | [app/src/data/greenhouse-cloud.ts](../../app/src/data/greenhouse-cloud.ts) | Settings, device state, alerts and history |
| Alerts screen | [app/src/app/alerts.tsx](../../app/src/app/alerts.tsx) | M5 alert list, unread/read and navigation |
| Home alert cards | [app/src/app/home.tsx](../../app/src/app/home.tsx) | Unread alerts on dashboard |
| History charts | [app/src/app/history.tsx](../../app/src/app/history.tsx) | M6 Day/Week/Year and zone filter |
| Offline/error handling | [app/src/app/home.tsx](../../app/src/app/home.tsx), [app/src/data/greenhouse.ts](../../app/src/data/greenhouse.ts) | Read errors and retry |
| Sensor simulator | [tools/sensor-simulator/simulate.mjs](../../tools/sensor-simulator/simulate.mjs) | Simulated readings, history, alerts and virtual device behavior |
| Simulator schedule | [.github/workflows/sensor-simulator.yml](../../.github/workflows/sensor-simulator.yml) | GitHub Actions schedule |

## Demo sequence
1. Manual mode → toggle a virtual device.
2. Auto mode → show saved thresholds and rule.
3. Change test values → run sensor simulator → show generated alert.
4. Open alert → related zone.
5. Open History → choose Week and a zone.
6. Change Settings → save → show that Auto uses the new limits.

## Important scope and setup
- The simulator needs the GitHub Actions secret `FIREBASE_SERVICE_ACCOUNT`.
- History is accumulated every 30 minutes; a full seven days of samples require seven days of simulator runs.
- Alerts are in-app. Push notifications are not configured.
- Virtual device states are not physical hardware commands.
