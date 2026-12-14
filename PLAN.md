# WISE Home — Build Plan (v4.0)

The replacement for the "HIVE Home Monitor v3" app. It carries the W.I.S.E. identity, works with the real hardware stack (ESP32 units → Raspberry Pi gateway → Supabase), and ships as an installable Android APK.

## 1. Product decisions (made, not open)

| # | Decision | Why |
|---|----------|-----|
| D1 | **Name: "WISE Home"**. Launcher label "WISE". | Brand architecture: one master brand, so "HIVE" is retired everywhere. |
| D2 | **Keep the Capacitor shell, rebuild all the web code** (Vite + Preact + three.js). The new web bundle goes into the existing native shell, and I re-sign the APK. | The native shell already has the LocalNotifications plugin and background mode. The Android SDK can't be downloaded in this environment, so repackaging is the reliable way to produce an APK. |
| D3 | **Live data from Supabase.** Realtime websocket, with REST polling as a fallback (5 s). | The board and poster claim Supabase Realtime, so the app now actually uses it. Polling covers networks that block websockets. |
| D4 | **Built-in Demo mode** (a hardware simulator) that you switch on in Settings. It is clearly labelled "DEMO" in the header. | Lets the team present the full app at competitions without the hardware or internet, and gives me a way to test without access to your database. |
| D5 | **Unit state = latest reading per unit.** No 7-second auto-clear. A unit is **offline** after 20 min of silence (normal reporting is every 15 min). | v3 hid real warnings and called old warnings "safe". |
| D6 | **Valve control through a `device_commands` table in Supabase.** The app inserts `{unit, command:"close_valve"/"open_valve"}`. A Node-RED flow on the gateway forwards it to MQTT `home/esp1/control` (the topic the v1 app used) and marks it `done`. SQL and the Node-RED flow are included in `docs/`. | The app never talks to the MQTT broker directly (that would be unsafe and wouldn't work outside the home). The command is shown as *Sent → Confirmed* only when the gateway acknowledges, so the app never claims an action that didn't happen. |
| D7 | **Critical actions need a hold-to-confirm** (0.8 s press). | Prevents an accidental valve close or open. |
| D8 | **Hazard type and room are detected from unit names** (gas/MQ, water/leak/W, fire/flame/smoke, temp, current/power/elec, plus the old IDs like `K-W-01`, `HTW-GAS-V2`). The homeowner can correct them in Unit details, and the correction is saved. | v3 guessed rooms by list order. |
| D9 | **Database connection settings move under Settings → Installer.** The defaults are pre-filled. | Homeowners never see table or column names. |
| D10 | **English UI for v4.** The code keeps all strings in one dictionary, so adding Arabic is mechanical work for v4.1. | Judges and the brand material are in English. |
| D11 | **Emergency screen**: full-screen, calm-urgent design. Actions: Close valve · I'm safe (acknowledge) · Call **180** Fire · **129** Gas emergency · **123** Ambulance. | In a real emergency the next step must be one tap away. |
| D12 | **No account or login in v4.** One home per installation. | There is no auth backend yet. Supabase Auth is the v5 path. |
| D13 | **Motion respects "reduce motion"**, and the 3D scene pauses when the app is in the background. | Accessibility and battery life. |

## 2. Identity applied
- Colours: Midnight `#020C1F` background · Navy `#071A3D` surfaces · Signal Blue `#2F80E0` actions · Pulse Cyan `#4FC3FF` live glow · Status Safe `#1FC98E` / Warning `#F5A524` / Danger `#F0453A` (always with an icon and a label) · Hazard accents for unit types.
- Type: Sora (display) · Inter (UI) · JetBrains Mono (readings). All bundled offline.
- Icons: Lucide line icons at 1.8 stroke, in Navy tiles with a cyan inner glow.
- Principles: calm by default · state first · show proof · one action one tap away · the home is the interface.

## 3. Screens
1. **Welcome / onboarding** (first launch): animated logo reveal, then 3 cards (Detect · Decide · Act), then enable alerts, then name your home.
2. **Home**
   - Status hero: a breathing ring with "Your home is safe" / "1 warning" / "Danger in Kitchen".
   - **Interactive 3D house** (three.js): an isometric home whose rooms light up in their status colour. Unit orbs float above each room. Drag to rotate, tap a room for details. The camera turns slowly when idle, and danger rooms pulse.
   - Unit cards: hazard icon, live reading, status chip, a 24-point sparkline, and last-seen time.
3. **Unit details** (bottom sheet): big live value, a chart with threshold bands, recent events, actions (Close or Open valve for gas and water units), and settings to fix the room or type.
4. **Activity**: a timeline of state changes grouped by day, with filters (All · Danger · Warning · Recovered · Commands).
5. **Insights**: messages by status, hazard readings over time (one axis per chart), uptime per unit, and the response timeline.
6. **Settings**: alerts (sound, vibration, notifications, test), Demo mode, rooms, Installer (Supabase URL/key/table, column mapping, poll interval), About (version, team Ahmed Ali · Mai Mohamed, code EBED).
7. **Emergency overlay** (described in D11).

## 4. Architecture

```
src/
  main.jsx          app shell, router (tabs + sheets), boot
  theme.css         tokens from the identity + components
  i18n.js           all UI strings
  data/
    store.js        single state store (units, readings, events, commands, conn)
    normalize.js    row → {unit, ts, status, metrics} (column auto-detect)
    hazards.js      unit → hazard type / room inference, thresholds, icons
    supabase.js     realtime + REST polling + commands
    demo.js         simulator (5 units, realistic drift, scripted incidents)
    alerts.js       notifications, siren (WebAudio), vibration
  ui/
    House3D.jsx     three.js scene
    StatusHero.jsx, UnitCard.jsx, Sparkline.jsx, LineChart.jsx, Sheet.jsx,
    HoldButton.jsx, Emergency.jsx, Onboarding.jsx, icons.js
  screens/ Home.jsx, Activity.jsx, Insights.jsx, Settings.jsx, UnitSheet.jsx, RoomSheet.jsx
docs/
  supabase_setup.sql     device_commands table + RLS policies
  nodered_commands.json  Node-RED flow: device_commands → MQTT → ack
```

## 5. Quality gates (done = all pass)
1. `vite build` succeeds. The bundle is self-contained, with no CDN.
2. Playwright on a Pixel 7 viewport: every screen renders with **0 console errors** in Demo mode and against a mocked Supabase REST.
3. Scripted incident: gas leak → warning → danger → emergency overlay → close valve (hold) → command confirmed → recovered. Screenshot of every step.
4. 3D scene renders, rotates and recolours, with fps measured in headless Chromium.
5. Visual review of every screen against the identity: contrast, 48 dp touch targets, no overflow at 360 px width.
6. The APK is repackaged and signed, and its contents, label and icon are checked.

## 6. Limits I can't remove from here
- This environment can't reach your Supabase project, so live mode is tested against a mocked API with the same REST format. Demo mode is fully tested.
- The APK is signed with a new key, so **uninstall HIVE before installing WISE Home**. The internal package id stays `com.hive.smarthome` (users never see it). Changing it needs a full Android Studio rebuild; the steps are in the README.
- Valve control works once `docs/supabase_setup.sql` is run and the Node-RED flow is imported on the gateway.
