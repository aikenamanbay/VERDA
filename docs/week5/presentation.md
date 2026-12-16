# Week 5 — Presentation slides

## Slide 1 — Week 5: Smart monitoring and control
Automation · Alerts · History · Settings · Offline

## Slide 2 — M4: Manual and Auto modes
- Manual mode gives the user direct access to four device controls.
- Auto mode presents the rules and disables manual switches.
- Example: water selected zones when soil moisture drops below the configured limit.
- Example: open roof vents when air temperature exceeds the crop limit.

## Slide 3 — M5: Alerts
- Overheating, dry soil, frost and device-action messages.
- Each alert should show the zone, value, threshold and time.
- Tapping an alert opens the related zone or Cold Night screen.
- Production alerts must be generated from threshold crossings.

## Slide 4 — M6: History
- Day, Week and Year period selection.
- Soil moisture, air temperature and humidity charts.
- Filter by greenhouse zone A–F.
- Production charts must use timestamped Firestore records.

## Slide 5 — M7: Settings
- Crop-specific temperature, humidity and soil limits.
- Celsius/Fahrenheit display.
- Grow-light and quiet-watering schedules.
- Validate ranges and persist settings.

## Slide 6 — M8: Offline and summary
- Show offline status and last successful update.
- Disable remote actions while disconnected.
- Retry after connection returns.
- Next step: connect automation, alerts, history and settings to persistent Firebase data.

**Prototype note:** local settings/control state is saved on the device, but automation, live push alerts, Firestore history and cloud-synced settings are not yet connected.
