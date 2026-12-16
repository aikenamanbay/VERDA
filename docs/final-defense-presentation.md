# VERDA — final defense presentation outline

Team Supernova · Smart Greenhouse · December 2026

## Slide 1 — VERDA: Smart Greenhouse
**See which bed needs attention and what to do before a cold night.**

VERDA is a mobile app for managing an unheated greenhouse remotely. It brings six growing zones, sensor readings, virtual device controls, alerts, history, and a Cold Night preparation checklist into one place.

**Speaker notes:** VERDA is designed around the everyday problem of looking after a greenhouse while the owner is away during the day. The app helps identify which zone needs attention and provides clear actions.

## Slide 2 — User problem and solution
**Target user:** Aigerim, 37, manages a six-bed unheated dacha greenhouse with tomatoes, cucumbers, lettuce, and other crops.

**Problems:** overheating, dry soil, changing weather, and difficulty checking the greenhouse while away.

**Solution:** a dashboard, six-zone map, automatic rules, alerts, history charts, and Cold Night checklist.

**Speaker notes:** The app focuses on quick decisions. The dashboard gives the overall situation, while the map helps locate a specific bed.

## Slide 3 — App structure and technology
- React Native + Expo + TypeScript.
- Firebase Authentication for email/password sign-in.
- Cloud Firestore for zone readings, settings, virtual device states, alerts, and history.
- AsyncStorage for local interface preferences and Cold Night checklist progress.
- GitHub Actions sensor simulator updates virtual readings every 30 minutes.
- Open-Meteo provides the next-24-hour forecast for the Almaty dacha persona.

**Speaker notes:** The project is software-only. The simulator replaces physical sensors and equipment for the course demonstration. Owner-only Firestore rules protect greenhouse data.

## Slide 4 — Dashboard, map, and control (M1–M3)
- Secure login with readable error handling.
- Four readings: air temperature, air humidity, soil moisture, and light.
- Six-zone greenhouse map and zone details.
- Manual controls for watering, roof vents, grow lights, and frost heater.
- Refresh action and clear no-connection error state.

**Speaker notes:** The Home screen shows the four main measurements. The zone map helps find a specific bed. Manual controls write virtual device states to Firestore.

## Slide 5 — Automation, alerts, history, and settings (M4–M8)
- Manual and Auto modes.
- Soil-moisture threshold, watering duration, wait interval, and selected zones.
- Temperature and humidity limits by crop.
- In-app alerts generated from out-of-range sensor readings.
- Day, Week, and Year history charts with zone filtering.
- Saved settings and schedule.
- Firebase read errors shown without presenting stale values as current.

**Speaker notes:** Auto mode uses the saved limits and current Firestore readings. The sensor simulator stores timestamped samples and generates alerts when readings leave their allowed ranges.

## Slide 6 — Signature feature: Cold Night readiness
- Live lowest temperature forecast for the next 24 hours.
- Preparation checklist for closing vents and covering seedlings.
- Frost-risk map highlighting zones A and D.
- Vent-close action saved to the virtual device state in Firestore.

**Speaker notes:** Cold Night helps the owner check preparation tasks before leaving the greenhouse. Covering seedlings is a manual checklist confirmation, while closing vents updates the virtual device state.

## Slide 7 — Demonstration and project outcome
**Demo path:** sign in → Home dashboard → edit a Firestore reading → refresh → Manual controls → Auto rules → Alerts → History → Settings → Cold Night.

**Outcome:** a connected software prototype that demonstrates monitoring, automation rules, alerts, history, settings, and cold-night preparation for a six-zone greenhouse.

**Limitations:** virtual devices only; no physical hardware is connected. Push notifications and offline command queueing are not configured. Seven days of history accumulate after the simulator has run for a full week.

**Speaker notes:** The demonstration uses the team Firebase account and sensor simulator. All live cloud-backed features are shown separately from local checklist state and virtual device behavior.
