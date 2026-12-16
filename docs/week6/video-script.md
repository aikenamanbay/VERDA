# VERDA — сценарий демо-видео (2 мин 40 с)

Видео записывает команда: запись экрана телефона (или iOS Simulator) с голосом за кадром. Приложение на английском, поэтому реплики за кадром даны на английском; можно читать и по-русски.

## Подготовка (до записи, 10 минут)

| Шаг | Окно | Что нажать / ввести | Что должно получиться |
|---|---|---|---|
| 1 | Терминал, папка `tools/sensor-simulator` | `export FIREBASE_SERVICE_ACCOUNT_FILE=../../<ключ>.json`, затем `node demo.mjs save` | «Saved to … demo-backup.json» |
| 2 | Тот же терминал | `node demo.mjs set A airTemp 36` и `node demo.mjs set B soilMoisture 22` | Зона A горячая, B сухая |
| 3 | Второй терминал | `node simulate.mjs --watch` | Строка о шаге симулятора каждые 15 с |
| 4 | Телефон, Expo Go или APK | Войти владельцем теплицы | Home: «2 beds need you», значок Live |
| 5 | Телефон | Control → Manual; все устройства выключены | Стартовое состояние для кадра 4 |
| 6 | Телефон | Включить запись экрана (iPhone: Пункт управления → Запись; Android: Быстрые настройки → Запись экрана) | Идёт запись |

## Кадры

| # | Время | На экране | Действие | Голос за кадром |
|---|---|---|---|---|
| 1 | 0:00–0:12 | Welcome | Показать экран, нажать **Log in** | “Aigerim grows vegetables in an unheated greenhouse at her dacha, an hour from the city. VERDA shows her which bed needs her, from the phone.” |
| 2 | 0:12–0:30 | Login → Home | Войти. Задержаться на Home | “Home updates live. Here is the update time, and the two beds that need attention: Zone A is overheating, Zone B is dry.” |
| 3 | 0:30–0:42 | Map → Zone A | Map → Heat, нажать плитку A | “The map shows the same numbers. Zone A is at 36 degrees, the tomato limit is 30.” |
| 4 | 0:42–1:02 | Zone A | Включить **Roof vents**, дождаться «Confirmed». Через 15–30 с показать, как температура падает | “I open the roof vents. The greenhouse confirms in a second, and the temperature starts to fall.” |
| 5 | 1:02–1:25 | Control | Нажать **Auto**. Показать «Watering, Zone B … by rule» (если сейчас часы без полива, показать объяснение «it will be watered at 06:00») | “In Auto, VERDA waters by itself: when soil drops below 30 percent it waters for two minutes, then waits half an hour.” |
| 6 | 1:25–1:40 | Alerts | На Home нажать колокольчик (Alerts): список «Now» и «Earlier» | “Every alert says which zone and why. The log shows what was switched by hand and what by the rule.” |
| 7 | 1:40–1:55 | History | History → Week → B | “History is built from stored readings. Last week Zone B was too dry from Friday to Saturday.” |
| 8 | 1:55–2:05 | Settings | Profile → Settings, ввести −50 в «Water when soil is below», нажать **Save settings** | “Wrong values are refused, and nothing is saved.” |
| 9 | 2:05–2:15 | Home offline | Включить авиарежим, показать баннер и попытку переключить устройство; выключить авиарежим | “Without internet the app says so, keeps the last data, and refuses commands instead of failing silently.” |
| 10 | 2:15–2:35 | Cold Night | Home → Frost tonight → **Done** у «Cover the seedlings» | “Before a frosty night, VERDA checks the vents are closed and asks me to cover the seedlings. Done — I can leave now.” |
| 11 | 2:35–2:40 | Home | Закончить на Home | “VERDA. Know which bed needs you.” |

## После записи

| Шаг | Окно | Что нажать / ввести | Что должно получиться |
|---|---|---|---|
| 1 | Терминал с `--watch` | Ctrl+C | Симулятор остановлен |
| 2 | Терминал | `node demo.mjs restore` | «Restored readings, devices, settings and mode…»; галочка Cold Night снята |
| 3 | Видеоредактор (iMovie / CapCut) | Обрезать паузы, добавить голос, проверить длину 2–3 мин | Файл `VERDA-demo.mp4` |
| 4 | Google Drive / YouTube (по ссылке) | Загрузить файл | Ссылка для сдачи; в репозиторий видео не кладём |

Готовые скриншоты всех экранов лежат в [screens/](screens/); их можно вставить вместо кадров, если что-то не получилось записать.
