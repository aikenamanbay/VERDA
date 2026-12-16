# Week 5 — Automation, alerts, history, settings and offline (M4–M8)

## M4 — Manual and Auto modes
- Manual: user can switch the four demo devices.
- Auto: rules are shown and manual switches are disabled.
- Target rule set: water selected zones when soil moisture falls below the configured threshold; open roof vents when air temperature exceeds the crop limit; run grow lights during the configured schedule; protect plants when frost risk is confirmed.

**Current limitation:** the current Control screen changes presentation between Manual and Auto, but does not run a background rule evaluator or issue real device commands. The configured rule must be evaluated against fresh sensor readings before it can be called automation.

## M5 — Alerts
- Alert categories: overheating, dry soil, frost and completed device actions.
- Each alert must show the zone/value, threshold and time.
- Tapping a zone alert opens that zone; tapping frost opens Cold Night.

**Current limitation:** app/src/app/alerts.tsx uses preset local examples. These are not Firestore-triggered alerts or operating-system push notifications. The Profile switch is a preference UI, not a registered push token.

## M6 — History
- Provide Day, Week and Year period controls.
- Show at least two readable time-series charts with labels, units and thresholds.
- Filter readings by greenhouse zone.

**Current limitation:** chart values in app/src/app/history.tsx are demo arrays. A production history screen must query timestamped documents from greenhouses/{greenhouseId}/history, handle empty periods and show the selected time range.

## M7 — Settings
- Crop profiles contain air temperature, humidity and soil-moisture limits.
- Validate numeric values and require minimum ≤ maximum; percentages must stay between 0 and 100.
- Convert temperature display units without changing canonical Celsius values.
- Save schedules and thresholds, then load them on next app start.

**Current limitation:** the settings and demo control state are saved locally on the device with AsyncStorage, so they can survive an app restart. They are not synced to Firestore, and automation does not yet evaluate live readings or issue device commands.

## M8 — No Internet
- Show an offline state and the timestamp of the last successful reading.
- Disable remote device commands while disconnected.
- Retry when connectivity returns; do not label stale readings as live.
- Explain that the JavaScript Firestore SDK in this project does not provide a durable native offline cache by default.

**Current limitation:** Home shows a failed-load state and retry action, but there is no app-wide connectivity listener or persistent offline cache/recovery flow.

## Defense sequence
1. Open Control, demonstrate Manual, then Auto.
2. Explain one watering rule and one ventilation rule.
3. Open Alerts and tap a Zone A or Zone B example to navigate to its detail.
4. Open History, switch Day/Week/Year and select a zone.
5. Open Settings, change a limit, enter an invalid range and show validation.
6. Explain the current demo-data boundary and the Firebase work required for production.

## Acceptance checklist
- [ ] Auto mode evaluates current readings and uses saved rules (not just a label).
- [ ] Alerts are created from threshold crossings and navigate correctly.
- [ ] History charts read timestamped Firestore records.
- [ ] Settings persist and are loaded after restart.
- [ ] Invalid limits are rejected.
- [ ] Offline state disables remote commands and clearly marks stale data.
