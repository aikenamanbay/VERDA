# Week 4 — live demonstration checklist (M1–M3)

Use the team-provided Firebase test account. Do not put its password or Firebase service-account key in this repository.

## Before the demonstration
- [ ] Add the Firebase Web App values to `app/.env.local`.
- [ ] Confirm that `greenhouses/verda-demo` has an `ownerId` matching the test account UID.
- [ ] Confirm that zones A–F contain numeric `airTemp`, `airHumidity`, `soilMoisture`, and `light` fields.
- [ ] Confirm that the live Firestore rules match `firebase/firestore.rules`.
- [ ] Start the app with `cd app`, `npm install`, and `npx expo start`.

## Demonstration sequence

### M1 — Sign in
1. Open VERDA and select Log in.
2. Enter an incorrect password and show the readable error message.
3. Enter the team test account credentials.
4. Confirm that the app opens Home.
5. Open Profile and use Log out to demonstrate Firebase sign-out.

### M2 — Check the greenhouse
1. Sign in again and open Home.
2. Point out air temperature, air humidity, soil moisture, and light.
3. Point out the last update label and Refresh action.
4. In Firebase Console → Firestore Database → Data, open `greenhouses/verda-demo/zones`.
5. Change one numeric reading in a zone document, return to Home, tap Refresh, and confirm the dashboard changes.

### M3 — Control equipment
1. Open Control and keep Manual selected.
2. Toggle Watering, Roof vents, Grow lights, and Frost heater.
3. In Firestore, open `greenhouses/verda-demo/devices` and show the matching virtual device-state document.
4. Open a zone detail page and test the Watering or Roof vents switch.
5. Explain that this is a software simulator: the device state is stored in Firestore and the scheduled sensor simulator reflects it in the next reading cycle. No physical greenhouse hardware is connected.

## Expected evidence
- Login error and successful Home screen.
- Four live Firestore readings and last-update time.
- Firestore zone value changed and reflected after refresh.
- Firestore device-state documents created/updated by Manual controls.
- Successful Firebase sign-out.
