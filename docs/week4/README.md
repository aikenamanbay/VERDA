# Week 4 — Login, Dashboard and Device Control (M1–M3)

**Assignment:** Week 4 presentation, Team Supernova / VERDA.

## What the week requires
- **M1 Login:** email/password authentication, readable wrong-password error, sign-in and sign-out.
- **M2 Dashboard:** four readings (air temperature, air humidity, soil moisture, light) and last-update time.
- **M3 Device control:** manual control of watering, roof vents, grow lights, and frost heater.

## Where the work is in GitHub

| Part | File / folder | What to open |
|---|---|---|
| Week 4 instructions and demo order | [week4-demo-checklist.md](../week4-demo-checklist.md) | Step-by-step live demonstration |
| Login screen | [app/src/app/login.tsx](../../app/src/app/login.tsx) | M1 form and error messages |
| Authentication logic | [app/src/data/auth.ts](../../app/src/data/auth.ts) | Firebase sign-in/out |
| Firebase setup | [app/src/data/firebase.ts](../../app/src/data/firebase.ts) | App configuration |
| Dashboard | [app/src/app/home.tsx](../../app/src/app/home.tsx) | M2 readings and refresh |
| Firestore zone readings | [app/src/data/greenhouse.ts](../../app/src/data/greenhouse.ts) | Read zones A–F and averages |
| Manual device controls | [app/src/app/control.tsx](../../app/src/app/control.tsx) | M3 switches |
| Individual zone controls | [app/src/app/zone/[id].tsx](../../app/src/app/zone/[id].tsx) | Zone-specific switches |
| Firestore devices/settings | [app/src/data/greenhouse-cloud.ts](../../app/src/data/greenhouse-cloud.ts) | Cloud data operations |
| Firestore security reference | [firebase/firestore.rules](../../firebase/firestore.rules) | Owner-only access |

## Demo sequence
1. Wrong password → show error.
2. Correct test account → open Home.
3. Change a zone reading in Firestore Console → Refresh Home.
4. Switch a virtual device → show its Firestore document.
5. Sign out.

## Important scope
This is a software-only project. Device states are virtual and stored in Firestore; there is no physical greenhouse hardware connected.
