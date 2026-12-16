# Week 6 — Signature Feature and Final Defense

**Assignment:** final project polish, signature feature, demonstration and defense.

## What the week requires
- Present the project's signature feature clearly.
- Complete the main demonstration path.
- Prepare final presentation and spoken defense.
- Prepare a short demo video.
- Explain limitations honestly.

## Where the work is in GitHub

| Part | File / folder | What to open |
|---|---|---|
| Signature feature | [app/src/app/cold-night.tsx](../../app/src/app/cold-night.tsx) | Cold Night checklist |
| Frost-risk map | [app/src/app/map.tsx](../../app/src/app/map.tsx) | Six zones and frost view |
| Zone detail | [app/src/app/zone/[id].tsx](../../app/src/app/zone/[id].tsx) | Readings and virtual devices |
| Forecast service | [app/src/data/greenhouse-cloud.ts](../../app/src/data/greenhouse-cloud.ts) | Open-Meteo forecast retrieval |
| Final presentation | [final-defense-presentation.md](../final-defense-presentation.md) | Slide text and speaker notes |
| Demo video script | [demo-video-script.md](../demo-video-script.md) | About 3-minute recording script |
| Full implementation status | [week4-6-implementation.md](../week4-6-implementation.md) | Implemented vs remaining work |

## Final defense order
1. Sign in.
2. Show Home readings.
3. Show the six-zone map.
4. Demonstrate Manual and Auto.
5. Open Alerts and History.
6. Change a setting.
7. Finish with Cold Night and the frost-risk map.

## Honest limitations to state
- No physical greenhouse hardware is connected; devices are virtual.
- Checklist progress is stored locally; covering seedlings is a manual confirmation.
- Forecast comes from Open-Meteo.
- Push notifications and offline command queueing are not configured.
- Seven days of history accumulate after the simulator has run for a full week.
