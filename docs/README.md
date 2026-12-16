# VERDA — documentation index

This folder is the single starting point for the weekly assignments and final defense materials. Open the relevant week below; each page lists the requirements, exact source files, and demonstration order.

## Weekly assignment folders

| Week | Assignment | Main location |
|---|---|---|
| 1 | Idea, team and project charter | [Week 1 charter PDF](VERDA-Week1-Project-Charter.pdf) |
| 2 | Design, prototype and architecture | [Week 2 documentation](week2-review/README.md), [design PDF](week2-review/VERDA-Week2-Design-Supplement.pdf), [architecture diagram](../design/week2-review/architecture.svg) |
| 3 | App skeleton, Firebase login and test data | [App setup](../app/README.md), [data layer](../app/src/data/) |
| 4 | M1 Login, M2 Dashboard, M3 Device Control | [Week 4 folder](week4/README.md), [demo checklist](week4-demo-checklist.md) |
| 5 | M4 Automation, M5 Alerts, M6 History, M7 Settings, M8 Offline | [Week 5 folder](week5/README.md), [implementation notes](week4-6-implementation.md) |
| 6 | Signature feature and final defense | [Week 6 folder](week6/README.md), [presentation](final-defense-presentation.md), [video script](demo-video-script.md) |

## Other project references
- [Week 4–6 module-by-module implementation status](week4-6-implementation.md)
- [Final defense presentation and speaker notes](final-defense-presentation.md)
- [Demo video script](demo-video-script.md)
- [Week 4 live demo checklist](week4-demo-checklist.md)
- [Project charter](VERDA-Week1-Project-Charter.pdf)
- [Week 2 design review](week2-review/README.md)

## How the app code is organized
- `app/src/app/` — mobile screens and routes.
- `app/src/components/` — shared UI, state provider and components.
- `app/src/data/` — Firebase authentication, Firestore reads/writes and cloud logic.
- `firebase/` — Firestore security rules reference.
- `tools/sensor-simulator/` — simulated greenhouse readings and cloud data writer.
- `.github/workflows/` — scheduled simulator and automated app checks.

## Project status
The repository includes the app, weekly documentation, simulator, and defense materials. The software-only virtual device model is not physical hardware. Check the [Week 4–6 implementation status](week4-6-implementation.md) and the GitHub Actions checks before claiming the project is fully verified.
