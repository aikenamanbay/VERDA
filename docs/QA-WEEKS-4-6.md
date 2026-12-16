# VERDA — Week 4–6 QA checklist

Use this checklist on the actual phone/emulator build. Mark an item complete only after testing it; a screen existing in the repository is not proof that its backend behavior works.

## Week 4 — M1–M3
- [ ] Valid Firebase account signs in.
- [ ] Invalid credentials show a useful message.
- [ ] Session remains available after app restart.
- [ ] Logout calls Firebase Auth sign-out.
- [ ] Home displays four metrics from Firestore.
- [ ] Six zone records load and refresh successfully.
- [ ] Failed refresh does not label old values as fresh.
- [ ] Device controls clearly indicate whether they are demo-only or connected.

## Week 5 — M4–M8
- [ ] Manual mode permits demo/device actions only when online.
- [ ] Auto mode evaluates fresh sensor readings against saved rules.
- [ ] Threshold crossing creates one alert and does not spam duplicates.
- [ ] Alert opens the correct zone or Cold Night screen.
- [ ] History queries timestamped records and handles empty periods.
- [ ] Day/Week/Year charts show correct axes and units.
- [ ] Settings survive app restart.
- [ ] Invalid limits are rejected.
- [ ] Automation uses the saved crop profile and schedule.
- [ ] Offline state is visible, stale values are labelled and remote commands are disabled.

## Week 6 — signature feature and defense
- [ ] Forecast source and update time are shown, or the value is clearly labelled as sample data.
- [ ] Cold Night checklist completion persists if required by the rubric.
- [ ] Frost-risk map matches the selected zone readings.
- [ ] App demo has been rehearsed from a clean launch.
- [ ] 2–3 minute MP4 is recorded from the real running app.
- [ ] Final presentation PDF and screenshots are saved.
- [ ] Final defense explains prototype limitations honestly.

## Security and release
- [ ] Firestore rules permit only the signed-in greenhouse owner.
- [ ] Writes validate field types and allowed ranges.
- [ ] .env.local and service-account keys are not committed.
- [ ] Test GitHub Actions simulator only with a repository secret; never paste the key into source files.
- [ ] npm run lint passes and the app is tested on the presentation device.
