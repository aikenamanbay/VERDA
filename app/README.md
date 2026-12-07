# VERDA app

The Expo (React Native, TypeScript) app for VERDA. Screens are in `src/app/`, shared UI in `src/components/`, Firebase and the greenhouse rules in `src/data/`.

How to run it, set up Firebase, use the sensor simulator, build the Android APK and run the demo is in the [main README](../README.md).

```bash
npm install
cp .env.example .env.local   # fill in the Firebase web config
npx expo start
npm run typecheck && npm run lint && npm test
```
