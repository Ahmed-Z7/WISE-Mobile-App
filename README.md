# WISE Home 4.0

The phone app for **W.I.S.E. — Wireless Intelligent Safe Ecosystem**.
Team: Ahmed Ali · Mai Mohamed · ISEF category EBED.

## Install

1. **Uninstall the old HIVE app first.** The package ID is the same (`com.hive.smarthome`), but the signing key is different, so Android will refuse to update over it.
2. Install `WISE-Home-4.0.apk` (allow "install unknown apps" for your file manager).
3. On first launch, pick **Connect to my home** (live) or **Explore the demo home**. Allow notifications.

## What's in it

| Screen | What it does |
|---|---|
| Home | The status in one sentence ("All safe at home" / "Gas leak in the kitchen"), a 3D model of the home with each room lit by its status (drag to turn, tap a room), and the five units with live values and trends |
| Unit | Big reading, 15 min / 2 h chart with warning and danger bands, battery, signal, reporting cadence, **valve control** (hold 0.8 s to confirm, Sent → Confirmed), room / type / name setup |
| Emergency | Full screen on any new danger: what and where, the valve action, three steps for that hazard, one-tap calls to Fire 180 · Gas 129 · Ambulance 123, siren with mute |
| Activity | Every alert, recovery and valve action with time and reading, grouped by day, filterable |
| Insights | % of readings in the safe range, alerts in 7 days, average valve response, time in each state per unit, trends, prototype validation results |
| Settings | Live / demo switch, drills (gas, water, fire, heat, power), alerts (notifications, siren, vibration, test), reduce motion, installer settings, about |

**Demo mode** simulates all five units and the valves. It is labelled "Demo home" everywhere, and its drills are labelled "Drill". Use it for presentations without hardware.

## Making valves work on the real system (installer, once)

1. In Supabase → SQL editor, run `docs/supabase_setup.sql`. It creates the `device_commands` table, its access rules, and turns on realtime for `sensor_readings`.
2. In Node-RED on the Pi, import `docs/nodered_commands.json`. Set two environment variables for the Node-RED service: `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` (the **service-role** key — it stays on the Pi, never in the app).
3. The flow publishes each command to MQTT `home/esp1/control` as `{"unit":"…","cmd":"close_valve","id":…}`. If the ESP firmware expects another payload, edit the "to ESP payload" node.
4. Optional: if the unit reports a `valve` field (1 = closed) in its telemetry, the app shows the real valve position instead of the last command.

Until step 1 is done, the app still shows all readings, but valve buttons will say "Valve control is not set up on the gateway yet".

## How readings are read

The app reads `sensor_readings` and works out the columns itself. It finds:
- the unit (`node_id`, `unit`, `device_id`, `topic`…)
- the status (`status`, `state`, `level`…)
- the time (`created_at`, `timestamp`…)
- the numeric values

It infers each unit's type and room from the unit's ID, for example `K-W-01` becomes a leak sensor in the kitchen. Anything it gets wrong can be fixed per unit (Unit → Setup) or by mapping columns (Settings → Installer). A unit that has been silent for 20 min shows as **Offline**.

## Build from source

```bash
npm install
npm run build          # → dist/
```

To make the APK, repackage the Capacitor shell from the HIVE v3 APK. That swaps in the new web app, the name "WISE Home", the WISE icons and a WISE splash screen:

```bash
python3 tools/make_icons.py build/icons
python3 tools/pack_apk.py HIVE-Home-Monitor-v3.apk build/icons build/WISE-Home-unsigned.apk
java -jar uber-apk-signer.jar -a build/WISE-Home-unsigned.apk -o build/signed
```

The ready-made APK is attached to the GitHub release.

## Known limits

- No login: anyone holding the app's public key can read readings and request valve commands. Before a real deployment, add Supabase Auth and tie commands to the signed-in household.
- "Confirmed" means the gateway relayed the command. The physical valve position is only known if the unit reports it.
- History in Activity is stored on the phone; the cloud keeps the raw readings.

## The website

The same project as a public site, in `web/`: a twelve-scene opening story, then fifteen pages, in Arabic and English. It shares `src/data` with the phone app but only ever runs the **demo home**; the live database client is left out of its bundle (`web/src/no-live.js`), so a visitor can never reach a real valve.

| Command | What it does |
|---|---|
| `npm run dev:web` | Run the site locally |
| `npm run build:web` | Build it into `dist-web/` |

- Pages and their order: `web/src/pages/index.js`. Copy sits beside the screen that uses it, as `t('عربي', 'English')`.
- Films: `web/public/media`, named in `web/src/media.js`. The phone app download is `web/public/download`; update `web/src/media.js` and `pages/App.jsx` when the version changes.
- The repository is connected to the Vercel project `wise-website`: every push to `main` publishes to https://wise-eg.vercel.app. `vercel.json` holds the build settings.
- Add `?intro` to the address to replay the opening story.
- Fire statistics are from CAPMAS (2020 to 2025). Test figures are the team's own prototype trials and are labelled that way.
