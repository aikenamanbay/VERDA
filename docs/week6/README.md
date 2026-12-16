# Week 6 — Signature feature and final defense

## Signature feature: Cold Night readiness
VERDA helps the greenhouse owner prepare before leaving the dacha. The Cold Night screen presents the forecast context, a short checklist and a link to the frost-risk map.

### Current app screens
- app/src/app/cold-night.tsx — Cold Night checklist.
- app/src/app/map.tsx — six-zone greenhouse map and risk states.
- app/src/app/home.tsx — dashboard card linking to Cold Night.

### Demo-only boundaries
- The displayed −2° at 04:00 is a fixed demonstration value, not a live weather forecast.
- Checklist completion is saved locally on the device; it is not synced to Firestore or verified by hardware.
- Closing vents/covering seedlings is a checklist confirmation, not a verified physical device action.
- Frost-risk coloring is based on sample zone data; it is not a calibrated agronomic forecast.

## Final demonstration flow (2–3 minutes)
1. **0:00–0:20 — Problem:** an unheated six-bed greenhouse is difficult to monitor while the owner is away.
2. **0:20–0:45 — Dashboard:** show four readings, six beds, status and refresh.
3. **0:45–1:10 — Zone map:** explain how a user spots a hot, dry or frost-risk bed.
4. **1:10–1:35 — Control:** demonstrate Manual and Auto layouts and explain the sample rules.
5. **1:35–2:00 — Alerts and History:** open a sample alert and compare Day/Week/Year charts.
6. **2:00–2:25 — Settings:** show crop thresholds, schedule and units.
7. **2:25–2:50 — Cold Night:** complete the checklist and open the frost-risk map.
8. **2:50–3:00 — Conclusion:** state what is connected to Firebase and which functions remain prototype-only.

## Final deliverables checklist
- [ ] App starts using the documented Expo steps.
- [ ] Firebase test account works on the presentation device.
- [ ] Six zones contain current simulator/test readings.
- [ ] No secrets, passwords or service-account JSON are committed.
- [ ] Record a real 2–3 minute screen capture on a phone/emulator.
- [ ] Export the final presentation as PDF.
- [ ] Include screenshots and a short explanation of limitations.
- [ ] Rehearse the demo with network available and prepare a fallback screenshot/video.

See demo-video-script.md for narration and shot instructions.
