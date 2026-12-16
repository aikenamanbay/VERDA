# Week 6 — Presentation slides

## Slide 1 — Week 6: Cold Night and final demo
Signature feature · User journey · Validation · Final defense

## Slide 2 — Signature feature: Cold Night readiness
- Helps the owner prepare before leaving an unheated greenhouse.
- Shows a cold-night warning and a short preparation checklist.
- Links to the six-zone frost-risk map.

## Slide 3 — User journey
- Open Home and review four greenhouse readings.
- Inspect the six-zone map.
- Open Cold Night from the dashboard.
- Complete the preparation checklist.
- Return to the map and review zones.

## Slide 4 — Project architecture
- React Native + Expo + TypeScript mobile app.
- Firebase Authentication for sign-in.
- Cloud Firestore for greenhouse test readings.
- Scheduled sensor simulator writes generated test values when configured.
- No physical sensors or actuators are included in this prototype.

## Slide 5 — Validation and demo
- Check login, dashboard refresh and six-zone data.
- Test Control, Alerts, History and Settings screens.
- Verify navigation and offline error handling.
- Record a 2–3 minute screen capture from the real app.

## Slide 6 — Conclusion
VERDA combines monitoring, clear guidance and a simple mobile workflow. The next stage is persistent Firebase data for each module and integration with real weather/device services.

**Prototype note:** the −2°C forecast is a sample value; checklist state is stored locally, not a live forecast or verified hardware action.
