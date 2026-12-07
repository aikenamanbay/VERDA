// Builds docs/week6/VERDA-Final-Defense.pptx (8 slides) from the app screenshots in screens/.
//   cd <folder with pptxgenjs installed> && node /path/to/docs/week6/build-deck.js
const path = require('path');
const pptxgen = require('pptxgenjs');

const S = (f) => path.join(__dirname, 'screens', f);
const OUT = path.join(__dirname, 'VERDA-Final-Defense.pptx');
// VERDA brand palette (docs/week2-review): forest, mist, lime, green, muted
const FOREST = '13231A', MIST = 'EFF3EE', LIME = 'C9F25B', GREEN = '146236', MUTED = '5F6D65', WHITE = 'FFFFFF', RED = 'B3261E';
const PH = 0.46; // phone screenshot width / height

const pres = new pptxgen();
pres.layout = 'LAYOUT_16x9'; // 10 x 5.625 in
pres.title = 'VERDA final defense';
pres.author = 'Team Supernova';
pres.theme = { headFontFace: 'Arial', bodyFontFace: 'Calibri' };

pres.defineSlideMaster({
  title: 'LIGHT', background: { color: MIST },
  objects: [{ text: { text: 'VERDA · Team Supernova', options: { x: 0.5, y: 5.2, w: 4, h: 0.3, fontSize: 10, color: MUTED, fontFace: 'Calibri', margin: 0 } } }],
  slideNumber: { x: 9.1, y: 5.2, w: 0.4, h: 0.3, fontSize: 10, color: MUTED, fontFace: 'Calibri', align: 'right' },
});
pres.defineSlideMaster({ title: 'DARK', background: { color: FOREST } });

function phone(slide, file, x, y, h, label, frame = FOREST) {
  const w = h * PH;
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x: x - 0.06, y: y - 0.06, w: w + 0.12, h: h + 0.12, rectRadius: 0.22, fill: { color: frame },
    shadow: { type: 'outer', color: '000000', opacity: 0.25, blur: 8, offset: 3, angle: 90 },
  });
  slide.addImage({ path: S(file), x, y, w, h, altText: label || file });
  if (label) slide.addText(label, { x: x - 0.3, y: y + h + 0.1, w: w + 0.6, h: 0.28, fontSize: 11, color: MUTED, align: 'center', margin: 0, isTextBox: true });
  return w;
}
function title(slide, text, sub) {
  slide.addText(text, { x: 0.5, y: 0.35, w: 9, h: 0.6, fontSize: 30, bold: true, color: FOREST, fontFace: 'Arial', margin: 0, isTextBox: true });
  if (sub) slide.addText(sub, { x: 0.5, y: 0.95, w: 9, h: 0.35, fontSize: 15, color: MUTED, margin: 0, isTextBox: true });
}
function points(slide, items, x, y, w, h, color = FOREST) {
  slide.addText(items.map((t, i) => {
    const [head, body] = t.split('|');
    return [
      { text: head, options: { bold: true, color, breakLine: true } },
      { text: body || '', options: { color: color === WHITE ? 'D9E3DC' : MUTED, fontSize: 13, breakLine: i < items.length - 1, paraSpaceAfter: 10 } },
    ];
  }).flat(), { x, y, w, h, fontSize: 15, valign: 'top', margin: 0, isTextBox: true });
}
function stat(slide, big, small, x, y, w, dark) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 1.05, rectRadius: 0.15, fill: { color: dark ? GREEN : WHITE } });
  slide.addText(big, { x: x + 0.2, y: y + 0.1, w: w - 0.4, h: 0.5, fontSize: 26, bold: true, color: dark ? LIME : GREEN, fontFace: 'Arial', margin: 0, isTextBox: true });
  slide.addText(small, { x: x + 0.2, y: y + 0.58, w: w - 0.4, h: 0.4, fontSize: 11, color: dark ? 'D9E3DC' : MUTED, margin: 0, isTextBox: true });
}

// 1. Title
let s = pres.addSlide({ masterName: 'DARK' });
s.addText('VERDA', { x: 0.6, y: 0.9, w: 5, h: 0.8, fontSize: 48, bold: true, color: LIME, fontFace: 'Arial', margin: 0, isTextBox: true });
s.addText('Know which bed needs you', { x: 0.6, y: 1.75, w: 5.2, h: 0.6, fontSize: 26, color: WHITE, fontFace: 'Arial', margin: 0, isTextBox: true });
s.addText('A phone app for an unheated 6-bed greenhouse: live readings, remote control, automatic watering and a Cold Night checklist.',
  { x: 0.6, y: 2.5, w: 5, h: 0.9, fontSize: 15, color: 'D9E3DC', margin: 0, isTextBox: true });
s.addText('Team Supernova · Smart Greenhouse course · December 2026\nAiken Amanbay · Arujan Tulegenova · Assylai Zhumakulova · Assel Balgabay',
  { x: 0.6, y: 4.3, w: 5.4, h: 0.7, fontSize: 12, color: 'B9C7BE', margin: 0, isTextBox: true });
phone(s, '02-home.jpg', 6.9, 0.55, 4.5);
s.addNotes('Introduce the team and the one-line promise: open the app and see at once which bed needs you.');

// 2. Problem and user
s = pres.addSlide({ masterName: 'LIGHT' });
title(s, 'Aigerim cannot be at the dacha every day', 'Our user: 37, works in the city, grows tomatoes, cucumbers and lettuce in an unheated greenhouse');
const pains = [
  ['Too hot at midday', 'Nobody opens the vents, beds pass 40 °C'],
  ['Watering by guesswork', 'Soil dries out between weekend visits'],
  ['Frosty nights', 'Vents left open, seedlings not covered'],
];
pains.forEach(([h, b], i) => {
  const x = 0.5 + i * 3.05;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.55, w: 2.8, h: 1.75, rectRadius: 0.15, fill: { color: WHITE } });
  s.addShape(pres.shapes.OVAL, { x: x + 0.25, y: 1.8, w: 0.5, h: 0.5, fill: { color: LIME } });
  s.addText(String(i + 1), { x: x + 0.25, y: 1.8, w: 0.5, h: 0.5, fontSize: 16, bold: true, color: FOREST, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
  s.addText(h, { x: x + 0.25, y: 2.4, w: 2.35, h: 0.35, fontSize: 16, bold: true, color: FOREST, margin: 0, isTextBox: true });
  s.addText(b, { x: x + 0.25, y: 2.75, w: 2.35, h: 0.4, fontSize: 13, color: MUTED, margin: 0, isTextBox: true });
});
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.5, y: 3.6, w: 8.9, h: 1.3, rectRadius: 0.15, fill: { color: GREEN } });
s.addText([
  { text: 'VERDA answers three questions from the phone: ', options: { bold: true, color: LIME } },
  { text: 'Which bed needs me now? What can I switch on from here? Is the greenhouse ready for tonight?', options: { color: WHITE } },
], { x: 0.8, y: 3.7, w: 8.3, h: 1.1, fontSize: 17, valign: 'middle', margin: 0, isTextBox: true });
s.addNotes('Persona from the Week 1 charter. Each of the three pains maps to a part of the app: alerts and vents, automatic watering, Cold Night.');

// 3. Live greenhouse
s = pres.addSlide({ masterName: 'LIGHT' });
title(s, 'One live picture of six beds', 'Home, Map and Zone read the same Firestore data and update without a refresh');
phone(s, '02-home.jpg', 0.6, 1.45, 3.3, 'Home');
phone(s, '03-map.jpg', 2.35, 1.45, 3.3, 'Map');
phone(s, '05-zone.jpg', 4.1, 1.45, 3.3, 'Zone A');
points(s, [
  'Update time on every screen|“Updated 8 Dec at 02:26 · 24 s ago”, Live / Offline badge',
  'Problems first|“2 beds need you”: Zone A overheating, Zone B dry',
  'Owner-only data|Firestore rules: only the owner reads the greenhouse; a second account sees nothing',
], 6.05, 1.5, 3.4, 3.4);
s.addNotes('Show the three screens. The 36 degree reading in Zone A is the same on Home, Map and Zone because they share one live subscription.');

// 4. Control and automation
s = pres.addSlide({ masterName: 'LIGHT' });
title(s, 'Act from anywhere, or let Auto do it', 'Each command is saved in Firestore and shown as confirmed by the greenhouse');
phone(s, '04-control.jpg', 0.6, 1.45, 3.3, 'Control');
points(s, [
  'Manual|Watering per bed, roof vents, grow lights, frost heater',
  'Auto watering rule|Soil below 30% → water 2 min, then wait 30 min; never in no-watering hours',
  'Overheat|Zone A at 45 °C → vents open → 39.9 → 38.3 °C in the test',
], 2.5, 1.5, 3.9, 3.4);
stat(s, '20 → 44%', 'Zone B soil after one auto run', 6.7, 1.5, 2.7, true);
stat(s, '1 s', 'vents confirmed by the greenhouse', 6.7, 2.7, 2.7, false);
stat(s, '45 → 38 °C', 'Zone A after the vents opened', 6.7, 3.9, 2.7, false);
s.addNotes('Numbers are from our own test run on the test greenhouse with the sensor simulator.');

// 5. Alerts, history, settings
s = pres.addSlide({ masterName: 'LIGHT' });
title(s, 'Know what happened and why', 'Alerts name the zone and the reason; History is built from stored readings');
phone(s, '06-alerts.jpg', 0.6, 1.45, 3.3, 'Alerts');
phone(s, '09-history.jpg', 2.35, 1.45, 3.3, 'History, Week, Zone B');
phone(s, '10-settings.jpg', 4.1, 1.45, 3.3, 'Settings');
points(s, [
  'Alerts|“Zone A is overheating. 36°, limit 30°. Open the vents.” Tap opens the zone',
  'History|Soil, temperature and humidity; Day and Week; finds “Too dry Fri 11:00 to Sat 17:00”',
  'Settings|Limits per crop drive alerts and rules; −50% is rejected, nothing is saved',
], 6.05, 1.5, 3.4, 3.4);
s.addNotes('History reads the history collection, keeps the chosen zone and shows an empty state when there is no data.');

// 6. Cold Night (signature feature)
s = pres.addSlide({ masterName: 'DARK' });
s.addText('Signature feature: Cold Night', { x: 0.5, y: 0.35, w: 9, h: 0.6, fontSize: 30, bold: true, color: LIME, fontFace: 'Arial', margin: 0, isTextBox: true });
s.addText('Before a frost, VERDA turns the forecast into a short checklist', { x: 0.5, y: 0.95, w: 9, h: 0.35, fontSize: 15, color: 'D9E3DC', margin: 0, isTextBox: true });
phone(s, '07-cold-night.jpg', 0.6, 1.45, 3.4, null, GREEN);
phone(s, '08-cold-night-done.jpg', 2.4, 1.45, 3.4, null, GREEN);
points(s, [
  'Forecast|−2 °C at 04:00, beds A and D at risk',
  'Vents closed|Checked from the real device state, not a tick box',
  'Cover the seedlings|You confirm once per night; it is saved and survives a restart',
  '“You can leave now”|Back returns to Home or Alerts, wherever you came from',
], 4.6, 1.5, 4.9, 3.6, WHITE);
s.addNotes('Walk through: Home card Frost tonight → checklist → Done → You can leave now. Close and reopen the app: the tick is still there.');

// 7. Reliability and security
s = pres.addSlide({ masterName: 'LIGHT' });
title(s, 'Safe when the internet or the user is wrong', 'Tested on the live test greenhouse in the iOS Simulator');
phone(s, '11-offline.jpg', 0.6, 1.45, 3.3, 'Offline');
points(s, [
  'No connection|Banner with the last data time; commands are refused with a clear message',
  'Recovery|Readings changed while offline appear as soon as the connection is back',
  'Wrong password|“Wrong email or password. Check both and try again.”',
  'Secrets|No passwords, .env.local or service keys in Git; the simulator key lives in GitHub Secrets',
], 2.5, 1.5, 4.1, 3.5);
stat(s, '16 / 16', 'Firestore rule checks passed', 6.9, 1.5, 2.5, true);
stat(s, '11 / 11', 'unit tests for alerts and rules', 6.9, 2.7, 2.5, false);
stat(s, '0', 'secrets in the repository', 6.9, 3.9, 2.5, false);
s.addNotes('Offline was tested with a development-only switch that disconnects Firestore. Real airplane mode on a phone is still to be checked.');

// 8. How it is built and next steps
s = pres.addSlide({ masterName: 'DARK' });
s.addText('How it is built, and what is next', { x: 0.5, y: 0.35, w: 9, h: 0.6, fontSize: 30, bold: true, color: LIME, fontFace: 'Arial', margin: 0, isTextBox: true });
const flow = [
  ['Sensor simulator', 'GitHub Actions, every 30 min'],
  ['Cloud Firestore', 'readings, devices, history'],
  ['VERDA app', 'Expo, React Native, TypeScript'],
];
flow.forEach(([h, b], i) => {
  const x = 0.5 + i * 3.1;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.3, w: 2.7, h: 1.1, rectRadius: 0.15, fill: { color: GREEN } });
  s.addText(h, { x: x + 0.2, y: 1.4, w: 2.3, h: 0.4, fontSize: 16, bold: true, color: WHITE, margin: 0, isTextBox: true });
  s.addText(b, { x: x + 0.2, y: 1.8, w: 2.3, h: 0.45, fontSize: 12, color: 'D9E3DC', margin: 0, isTextBox: true });
  if (i < 2) s.addText('→', { x: x + 2.7, y: 1.55, w: 0.4, h: 0.5, fontSize: 22, color: LIME, align: 'center', margin: 0, isTextBox: true });
});
s.addText('Firebase Auth sign-in · owner-only security rules · Android APK built from the same code', { x: 0.5, y: 2.6, w: 9, h: 0.35, fontSize: 13, color: 'B9C7BE', margin: 0, isTextBox: true });
points(s, [
  'Next 1: real sensors|Replace the simulator with ESP32 boards writing the same fields',
  'Next 2: push notifications|Alerts on the lock screen when the app is closed',
  'Next 3: real weather forecast|Feed Cold Night from a weather API instead of the test forecast',
], 0.5, 3.15, 9, 2.1, WHITE);
s.addNotes('Close with the architecture and three next steps. Then switch to the live demo or the video.');

pres.writeFile({ fileName: OUT }).then(() => console.log('Wrote', OUT));
