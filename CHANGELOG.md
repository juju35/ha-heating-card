# Changelog

## Unreleased

### Features
- **`power_entity`**, `power_threshold` and `power_max_age` on a zone: its own power meter says whether it heats, before the thermostat, load shedding included. A reading too old says nothing and shows with its age (#113).
- **Window to check**: a zone whose `window` contact does not read says so, in the zone and in the overview, instead of nothing (#114).

## 1.32.0 - 2027-01-02

### Features
- **`shed_entity`** (per zone): an entity that is `on` while load shedding suspends the zone's supply. A zone that asks for heat then reads *Heating requested · suspended*, without the flame nor the heating color, and is not counted among the zones heating. Heat that is measured (a radiator that draws power, a fire, a burner) stays shown, with *Supply suspended* beside it. Nothing is sent because of it. In YAML and in the visual editor (#110).

## 1.31.0 - 2027-01-01

### Features
- **`airing_first: true`**: with a window open, a zone whose heating is only deduced from its mode or its temperatures reads *Airing* and *Heating not confirmed*, without the flame, and the overview no longer counts it among the zones heating. A zone that says it heats keeps showing both, and nothing is sent to the thermostat. Off by default, in YAML and in the visual editor (#110).

## 1.30.0 - 2027-01-01

### Features
- **`animations: false`**: stops everything that moves in one card, its animations and its transitions, and keeps its states and its buttons. In YAML and in the visual editor, for the full card, the mini card and the overview card. Nothing changes without it, and the reduced motion setting of the system still stops them everywhere.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.29.0 - 2026-12-30

### Features
- **Overview in a room of House Card**: the model each device is drawn as can be chosen in the visual editor of House Card, among the pictures of this card.

## 1.28.2 - 2026-12-29

### Fixes
- **Overview in a room of House Card** (`fold`): a single device has the same header as several, with its state, its name and the fold button, instead of a header of its own beside the others. Nothing changes without `fold`.

## 1.28.1 - 2026-12-29

### Fixes
- The *vacation* and *going to sleep* presets have their own words, in every language: they read *Away* and *Sleep*, as the presets beside them.
- The temperature of the header stays readable over the furniture of a room (`room_type`).

## 1.28.0 - 2026-12-29

### Features
- **`fold`**: the overview folds on its header, with the button of the mini cards. `auto` unfolds it when a zone is heating. House Card (1.12.0 or later) uses it for the open rooms; nothing changes without it.

## 1.27.0 - 2026-12-29

### Features
- **Overview card, redrawn**: − and + set a thermostat's target from its tile, and a tap on a zone unfolds its full card under its row, the other tiles staying in place. The orders for every zone are behind one button of the header, still confirmed.
- **As much as needed**: under four zones, the summary and the floors go and the zones that heat come first (`show_summary: true`, `group_by: floor` and `sort: area` bring them back). A single zone gets a header of its own, with its target; an open window or a low battery takes the place of its state.
- **Order and pictures**: in the visual editor of the overview, the zones in a list, dragged in the order wanted, their picture picked among the nine the card draws, hidden with an eye. In YAML, `entities`.

### Maintenance
- `zoom` no longer applies to the overview: its zones unfold in place.
- The page never jumps: a card unfolds under the row of its tile, and the tiles keep their places for a minute after they moved or the card was touched (ten seconds for a new alert).
- The cards no longer measure nor write themselves again when a state changes in something they do not show.

## 1.26.0 - 2026-12-28

### Features
- **`room_type`**: choose the room behind the device of the illustrated header, in YAML or in the visual editor: `none` for a plain wall, or one of 26 rooms (living room, bedroom, kitchen, bathroom…) with its walls, its floor and its furniture. Without it, nothing changes.


## 1.25.2 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.

## 1.25.1 - 2026-12-23

### Fixes
- Mini card of a boiler: a flow temperature or modulation read from the thermostat's attributes no longer opens another entity (the burner's on / off state) or an unavailable sensor.

## 1.25.0 - 2026-12-22

### Features
- **Tap a reading to see its graph**: the room temperature on the full and mini cards, and on the mini card the scheduled temperature, the energy today (of a single meter), the valve, a stove's power and pellets, a boiler's flow temperature, modulation and fuel open the graph of their entity, as the chips already do. The room temperature opens its sensor when it is the one shown, else the thermostat's history, with its target. A reading of a thermostat or a number opens on its history, not on its controls. A radiator's power and energy open from the keyboard too.

## 1.24.0 - 2026-12-22

### Features
- The illustrated header is redrawn: each device stands in its own room, day and night. A wall thermostat in a hallway, a radiator in a child's bedroom, an electric radiator on its pilot wire, a radiator valve in close-up, a stove in a chalet, a heated floor cut through under a dining table, a towel rail in a bathroom, a pellet, gas or oil boiler.
- The devices are larger and still live: they glow, burn and give off heat while they heat, show the target, the pellets or the fuel left. The thermometer, the readout, the leaf, the snowflakes and the colour of the ground are kept.
- On a narrower card, the room fades behind the thermometer and the title keeps its width.

## 1.23.0 - 2026-12-22

### Features
- Schedules: a zone's week also comes from **Schedule Creator** (its plan sensor, with the temperature or the pilot wire order of each slot) and from **ha-chauffage** (the thermostat's week in the active schedule, with the preset of each slot). Found by themselves for the automatic zones without a schedule helper nor a Scheduler schedule, or set as the zone's `schedule`, in YAML or in the visual editor (#89).

### Fixes
- A schedule on all week long reads *On*, no longer *On until* a midnight a week later.

## 1.22.0 - Unreleased

### Features
- Show a zone’s scheduled target when it differs from the active target and identify automatic preheating with an optional binary sensor (#85).

## 1.21.0 - 2026-12-21

### Features
- Gate a zone’s override deadline with an optional `override_active` binary sensor so a regular Intuis schedule does not appear as an override (#85).
- Set an exact thermostat `frost_preset` per zone for the overview Frost protection action. Both settings are available in the overview editor for explicit zones (#85).

## 1.20.0 - 2026-12-21

### Features
- Show the active home program once on the overview (`program_entity`) and each zone’s temporary override end time (`override_until`). Both are read-only (#85).

### Fixes
- Keep the thermostat’s own setpoint out of reach when the configured `target_entity` stops reporting a number, including during pending adjustments (#84).

## 1.19.0 - 2026-12-20

### Features
- External regulation (#81): `target_entity` (an input_number or a number) is the zone's comfort target, shown and set by − / + instead of the thermostat's technical setpoint; `heating_entity` gives the zone's heat demand; `hide_controls` (`power`, `modes`, `presets`, `target`, `timer`, `options`, `schedule`, for a zone or the whole card) hides the controls a regulation drives; `info` adds more readings as chips. Target, demand and hidden controls in the visual editor, 22 languages.

### Fixes
- An air conditioner's UV lamp (the `gree_custom` integration's `uv_lamp` switch, `switch.…_lampe_uv` in French) now reads *UV lamp* with a tube icon in *Options*, instead of *Light* (*Voyant* in French): its entity ID holds `lamp`, which the indicator light's patterns matched first. It is found by its `translation_key`, else by `uv` in the entity ID (`…_uv_led` too, no longer read as the display); the indicator light is unchanged (#82).

## 1.18.1 - 2026-12-20

### Fixes
- A thermostat that is on but reports `hvac_action: off` (for example a Versatile Thermostat at its setpoint) now reads *Idle* instead of *Off*; *Off* is kept for a thermostat whose mode is off, and a boiler whose burner fires reads *Heating*. In French, *Idle* now reads *Au repos* rather than *En veille*, as on the Scheduler Card (#77).

## 1.18.0 - 2026-12-20

### Features
- **Fireplace and wood stove sessions**: with a flue sensor, a stove or a fireplace shows the fire now (the flue, *good draught* or *reload*, the room's rise since it was lit, when it was lit), tonight's flue curve with its reload mark (*under 100 °C: reload*), the fires of the last 7 days, the chimney sweep count-down (`chimney_sweep`, `sweep_every`) and a foldable *This season* (fires, hours, wood burnt with `wood_per_hour`, the last fires and their loads). A fire burns while the flue is above 60 °C (`fire_lit`, `reload_below` for the reload mark, in the sensor's unit), else from the stove's state. A wood stove with no integration is a zone of its sensors drawn as a stove (`illustration: stove`), burning from its flue (*Burning*, *Fire lit · 2 h 14* under its name). `show_fires: false` hides the section; *This season* is folded at first whatever `collapsed` lists, `expanded: [season]` unfolds it.

## 1.17.1 - 2026-12-19

### Fixes
- A thermostat in heat mode that reports `hvac_action: off` (for example a Versatile Thermostat with no heat demand) no longer shows the heating animation: no flame and no rising heat on the illustration, consistent with its status. A stove's phase or a boiler's burner sensor can still say it heats, and with `heating_from: temperature` an `off` thermostat heats while its room is below its target, as an `idle` one (#75).

## 1.17.0 - 2026-12-15

### Features
- **Versatile Thermostat options follow the connected air conditioners**. The card keeps the thermostat's own switches and adds visible controls from each underlying climate device. Hidden, configuration and diagnostic switches on those devices stay out of the card. Use `exclude` to hide individual controls.
- **Air conditioner switches named and drawn in every language**: *Quiet*, *Health*, *Fresh air* and *X-Fan* (the gree and gree_cloud integrations), found by their registry translation_key, then by their entity ID, so that a French *switch.clim_mode_silencieux* reads *Silencieux* with a muted speaker; the panel light reads *Light*.

## 1.16.1 - 2026-12-14

### Fixes
- **Pilot wire energy edge cases** (#69):
  - A module holding several of the card's radiators (a multi-channel pilot wire module) no longer gives each of them its power or energy sensor; `{ entity, power, energy }` in YAML still does. A meter given to several radiators is counted once in a zone's and the home's energy.
  - Just after midnight, before the day's first statistic, the energy reads 0 plus what the meter counted instead of nothing; an empty answer is asked again after a minute, not five.
  - The day starts at midnight in Home Assistant's time zone, not the browser's.
  - The statistics are shared by every card (one request per meter); an answer redraws a card once, and only when the energy it shows changed. A card off the page, or a radiator removed from its configuration, is no longer polled.
  - The meter found leaves out returned, produced or exported energy, and a module's total beside its per-channel meters (`_energy_l1`, `_energy_l2`).
  - `price` accepts thousands separators and a currency before the number (*€0.25*, *1 234,50*).
  - Works on Safari before 15.4.

## 1.16.0 - 2026-12-14

### Features
- **Energy today of the pilot wire radiators** (#69): a radiator whose module counts its energy (its device's only cumulative energy sensor, else the one named as its energy, or `{ entity, power, energy }` in YAML) shows *1.2 kWh today* next to its power in the *Pilot wire* section (*1.2 kWh* on a narrow card). The mini card on one zone adds a *Today 2.1 kWh* line (with `show_sensors`), the overview the home's total in its summary and each zone's on its tile. The energy is the recorder's change since midnight, plus what the meter counted since its last 5-minute statistic, fetched again every 5 minutes.
- **`price`**: a fixed price per kWh (a decimal comma is fine), in the visual editor of the three cards, adds today's cost in Home Assistant's currency: *Today 5.2 kWh · €1.30*.

## 1.15.3 - 2026-12-14

### Fixes
- **A pilot wire module that meters its draw shows it and heats while it draws power, with no configuration** (#69): the power sensor of the radiator's own device (a Nodon SIN-4-FP-21 or a Legrand cable outlet over Zigbee2MQTT or ZHA, a metering relay) is used when none is given, so the zone reads *Heating · Comfort · 1480 W* instead of *Idle*, its radiator glows and the overview counts it among the zones heating. A sensor given with `{ entity, power }` still wins; a device with several power sensors (a multi-channel module) is left as before.

## 1.15.2 - 2026-12-13

### Fixes
- **Versatile Thermostat over a climate: fan and swing modes read as raw values** (`fixed_middle`, `left`): the thermostat passes its underlying climate's modes through, but its own strings do not translate them. They now read as Home Assistant translates them on the underlying entity (*Fixe milieu*, *Gauche* in French), and a mode translated nowhere is humanized (*Full swing*) instead of shown raw.

## 1.15.1 - 2026-12-13

### Fixes
- A Palazzetti stove in `ecomode` (target reached, flame off) shows the standby phase instead of burning (#66).
- The other Palazzetti statuses read as their phase: `heatup`, `fueling`, `ign_test` and `test_fire` as ignition, `fire_stop`, `clean_fire` and `cleanup` as cooling, `off_timer` as off.

## 1.15.0 - 2026-12-12

### Features
- **Klover stoves on Micronova Agua IOT**: drawn as a stove, with the phases of their board (*Check up* and *Flame light* read as *Ignition*, *Load pellet* as *Ignition*, *Cleaning* as *Cooling down*), the *Flame Temperature* sensor as the flue gas temperature, the fan speed of each duct (its *Canalization* climate entities) picked from buttons like the power level and labelled as Home Assistant translates them (*Off*, *Auto*), and an alarm sensor reading `0` or a row of dashes as no alarm.
- **A pressed power level, fan speed or on / off button is marked as taken into account**: it pulses in a ring until the device reports the new state (a cloud stove takes a while), the call fails, or 30 s pass.

### Fixes
- **Overview: a tap on a stove or a boiler opens nothing**: the overview's own `_tile` method replaced the one drawing a stove's readings (flue gas, fan, ignitions, boiler water), so unfolding such a zone failed; the readings' method has its own name now.
- **A stove's ducts no longer get a zone each**: a climate entity that only sets a fan speed (the *Canalization* entities of Agua IOT), beside a thermostat of its own device, is no zone; alone on its device it stays one. It is told by its features (a fan mode, and at most on / off), so a duct that also turns on and off stays a duct.

## 1.14.0 - 2026-12-12

### Features
- Versatile Thermostat: a timer button beside the presets sets a preset for a while (timed preset), its time left shown in the status, Stop now to end it early (#62).

## 1.13.1 - 2026-12-10

### Fixes
- **Zone of room sensors only** (#60): a zone with only `temperature` / `humidity` sensors (no thermostat, no pilot wire radiator) no longer always reads *Unavailable* with a *Device offline* chip. It now reads *Sensors only*, in the neutral color and never heating, and is offline only when all its sensors are unavailable — in the full card, the mini card and the overview (tile, alerts and header). Its icon is a thermometer and no heater is drawn for it (the header's thermometer alone); the mini card shows its humidity chip too.
- **Status pill cut in the illustrated header** (« Sensors … », « Unavaila… »): a label that does not fit beside the title now goes whole under it.
- **Overview tiles**: neutral background whatever the state (no more orange glow behind a zone that heats), a status dot in the corner of every tile (the zone's color while it heats or is on, amber on an alert, grey at rest) and a 10 px radius, like the summary tiles and the stove and boiler tiles.
- **No filled button**: every button of the cards (modes, presets, pilot wire orders, power levels, − / + and power, option toggles, the overview's quick actions, the confirmation's *Cancel*) is outlined on a see-through face, the active one in its accent color — the same buttons as the other ha-* cards, at the same height.
- **Long choice labels cut** (« Frost protec… »): each choice button is as wide as its whole label, and a row whose labels do not fit wraps instead of cutting them.
- **The cards no longer stay in English on the first opening of the app**: only English ships in the bundle, every other language is fetched when a card first needs it, and the cards are redrawn once it is in. That redraw only reached the cards attached to the page, while Home Assistant builds a view's cards and gives them their state before attaching them (one by one in the masonry view, and a cached view keeps them detached): a card drawn in English meanwhile kept English until the page was reloaded, whatever its `language` option. Every card and visual editor configured so far is now redrawn, attached or not; the language picked in Home Assistant's profile is fetched at start-up even when the page does not show it yet; and a language file that fails to load (a cold start, a network hiccup) is fetched again a few times, with a growing delay, instead of leaving English for good.

## 1.13.0 - 2026-12-04

### Features
- **`heating_from: temperature`** (zone option, YAML only): for a thermostat that never reports it heats (always *Idle*, such as an Aqara W600 over Matter), the zone counts as heating while its room temperature is below its target, in heat or auto mode — status, glow, overview count and header follow. A thermostat that does say *Heating* is still believed.

### Fixes
- **Page jumping by itself in Safari** (macOS, iOS and the companion app, which have no scroll anchoring): when a card above the visible part of the page changes height (a chip appearing, a zone going offline, the compact view coming back), the card now scrolls the page by the same amount before the frame is painted, so what is on screen stays put — once per grid row when cards sit side by side. Chrome and Firefox keep doing it themselves.
- **Updates held back for good**: a press whose release the page never reports (lifted over a dialog, a gesture iOS takes over) no longer stops the card from refreshing — 1.5 s at most; and a state the card fails to draw is tried again at the next update instead of leaving the card frozen on what it showed.

## 1.12.1 - 2026-12-03

### Fixes
- **Child devices** (Home Assistant 2026.12 splits multi-outlet and multi-channel devices of Matter, ZHA, HomeKit and UniFi into child devices): an entity whose child device has no area of its own takes the area of its parent device in the room grouping, so it no longer drops out of its room.

## 1.12.0 - 2026-12-03

### Features
- **Scheduler component schedules** (#54): a zone's `schedule` can now be a [Scheduler component](https://github.com/nielsfaber/scheduler-component) switch (`switch.schedule_*`, the schedules of scheduler-card), as well as a `schedule` helper. Its week is drawn from its days and time slots (workday / weekend from the Workday sensor, times relative to sunrise or sunset; a single start lasts until the next trigger, overnight and through the days the schedule does not run; a slot over midnight ends on the next day), the slots that turn the heating off left out and the others shaded by the temperature they set, or by their preset or pilot wire order (named in their tooltip); its state reads *On until …*, *Off until …* or *Disabled*. Automatic zones without a schedule helper (with or without an area) take the Scheduler schedule acting on their thermostat or radiators, the one enabled at the time when several do; the visual editor offers Scheduler switches too.

## 1.11.0 - 2026-12-03

### Features
- **Manual mode in the header** (#52): a thermostat in heat mode that offers presets but has none on (`preset_mode: none`, set by hand) now reads *Manual* in the header's subtitle, on the mini card and on the overview's tile, with the hand icon, like a zone on *Comfort* or *Eco* — cards in different modes keep the same lines. A thermostat on its schedule (`auto`), without presets, or off, shows nothing more.

### Fixes
- **A zone of pilot wire radiators heats on its power sensor** (#51): a zone made of radiators only (no thermostat) now counts as heating while one of its radiators draws more than `power_threshold`, whatever its order — its status reads *Heating · Comfort · 522 W*, the header and overview count it among the zones heating instead of *Idle*, and its tile and header glow; the status gives the draw of the radiator that heats. Without a power sensor, nothing changes.

## 1.10.0 - 2026-12-02

### Features
- **A room temperature sensor set by hand wins over the thermostat's** (#49): a zone's `temperature` (or `entities: indoor_temp:`) is now shown instead of the thermostat's `current_temperature` — on the card, the scale's tick, the illustrated header, the overview's tile, average and sort — while the thermostat keeps setting the target and the modes. A towel rail or a radiator valve that reads a few degrees off can show the room's real temperature. While the sensor has no value (unavailable), the thermostat's reading is shown. Zones without such an option read as before.

## 1.9.0 - 2026-12-01

### Features
- **Low battery and offline devices of a zone** (#47): the zone's other devices — a tado° zone's radiator valves and wall thermostat, the devices of the thermostat's integration in its area without a climate entity of their own (with another integration, only those named as a valve or a thermostat) — are watched. A battery binary sensor on (or a level at 15 % or less) shows the amber *Low battery* chip with the device (*Low battery · Radiator valve*, *Low battery · 2 devices* with the names in the tooltip), tints the header icon amber and counts the zone in the overview's low batteries; a connectivity sensor off, or a device whose entities are all unavailable, shows *Device offline · Radiator valve* and counts the zone in the overview's devices offline, while the zone itself keeps reading. `entities: battery:` takes a list (or a binary sensor) and `entities: connectivity:` a sensor or a list, to set the devices watched by hand.

## 1.8.0 - 2026-11-24

### Features
- **Versatile Thermostat auto start/stop shows as paused** (#40): a VTherm (`over_climate`) that its auto start/stop has switched off because the target is reached (`specific_states.hvac_off_reason: hvac_off_auto_start_stop`, or `auto_start_stop_manager.is_auto_stop_detected`; older releases at the root) no longer reads *Off*. The zone stays in service: its tile and card read *Paused* (*Paused · Comfort* with its preset), keep the target, count as on in the overview, and are colored as an idle zone. The power button and the overview's *Off* action set it to `off` for good. A real off (another reason) still reads *Off*.

## 1.7.3 - 2026-11-24

### Maintenance
- The card source is split into ES modules: `src/` (entry `src/index.js`), cut at its sections, with the translations in one file per language (`i18n/<lang>.js`). `scripts/bundle.mjs` concatenates them back, in their original order, into the same single file and per-language files as before; the tests evaluate that bundle.

## 1.7.2 - 2026-11-22

### Performance
- Card picker: the previews are back (`preview: true`), and light. Each card's preview is drawn only once it scrolls into view of Home Assistant's card picker, which otherwise builds the preview of every card at once: until then it holds Home Assistant's state (no render, no history request, no animation). On a dashboard or in the card editor the card is drawn as before.

## 1.7.1 - 2026-11-22

### Performance
- Card picker: the cards no longer ask Home Assistant for a live preview (`preview: false` in `window.customCards`). The picker drew every card at once (history requests, animations), which made the list slow to open; it now shows each card's description instead.

## 1.7.0 - 2026-11-21

### Features
- **A zone with a thermostat heats while a radiator draws power** (#32): in a zone with a thermostat and pilot wire radiators, the zone counts as heating when the thermostat heats **or** one of its radiators draws more than `power_threshold` (radiators with a `power` sensor only). Its status reads *Heating · Radiator* with the thermostat's own state kept in the subtitle, the overview counts it in *x of N zones heating*, and its tile and header illustration glow as for any zone heating.

## 1.6.1 - 2026-11-21

### Fixes
- **card-mod styles stay** (juju35/ha-climate-air-card#107): the in-place patch of the cards' shadow root, since they stopped rewriting it, removed the `<card-mod>` element card-mod inserts there once the card has drawn, so its styles were gone at the next state update (or, on the heating card, at the next fold of a section). Nodes the card does not render itself are now left in place, after the card's own nodes, and neither matched to its markup nor trimmed.

## 1.6.0 - 2026-11-21

### Features
- **`show_presets`**: `false` hides the preset buttons (*Away*, *Home*, *Auto*…) while keeping the target − / +, the modes and the power button, on the full card and the full card the mini card and the overview unfold into; a `presets` list keeps only the presets you name, an empty list hides the row (#27).
- **`show_options`**: `false` hides the *Options* section (child lock, window detection…) while keeping the other controls; `exclude` leaves single option toggles out (#28).
- **Power sensor per pilot wire radiator**: a `pilot_wire` entry may be `{ entity, power }`. The draw shows as *… W* next to the radiator's name, in the overview tile's tooltip and in the status of a radiator-only zone, and the radiator glows while it draws more than `power_threshold` (5 W by default) instead of whenever its order is comfort (#29).

## 1.5.1 - 2026-11-20

### Fixes
- The frosted status pill gets the `-webkit-backdrop-filter` prefix for older Safari and the iOS companion app.
- The page no longer jumps on state updates: the cards patch their content in place instead of rewriting it. The rewrite replaced `<ha-card>` and the icons, which Home Assistant draws a moment later: the status pill was measured with the card collapsed to its border, the page got shorter and its scroll position moved. The illustration's animations no longer restart on each update, and a new card measures its pill again once `<ha-card>` has rendered.

### Performance
- The registry lookups count the states once per update instead of on every lookup (each role of each zone): less work on every state change of a large home.
- The card resolves its zones (thermostat roles, pilot wire radiators, sensors) again only when its configuration, the registries, the language or the number of entities change, instead of on every state push before comparing what it shows.

## 1.5.0 - 2026-11-18

### Features
- **Boilers**: a **gas boiler** (the blue flame of its burner while it fires), an **oil boiler** or diesel heater (its flame and the gauge of its tank) and a **pellet boiler** (its fire and its hopper, its phases and pellets as a stove's) are zone devices, in the card, the illustrated header and the overview tiles. A *Boiler* section shows the flow and return temperatures, the burner's modulation, the water pressure and the fuel left, with *Low pressure* and *Low fuel* alerts; the mini card shows the flow and burner (or the fuel) on one line. Found from the integration, the brand or the name (OpenTherm Gateway, ebusd, EMS-ESP, ViCare, myVAILLANT, ÖkoFEN, Hargassner, Fröling…), or `illustration: gas_boiler | oil_boiler | pellet_boiler`; `collapsed: [boiler]` folds the section.
- **Underfloor heating**: the water loop glows in the floor and heat rises from it; the floor probe is a chip. Found from its name or brand (Danfoss Icon, Heatmiser, Uponor…), or `illustration: floor`.
- **Towel rail**: its own ladder with a towel (it was drawn as a radiator), its bars glowing while it heats; on *Boost*, the time left follows its state. Found from its name (*towel*, *sèche-serviettes*, *Handtuch*…), or `illustration: towel`.

### Maintenance
- The screenshot script renders the new devices (full cards and one animation each); the screenshot test flags only orphan files, so a capture just listed no longer fails before the Screenshots workflow renders it.

## 1.4.0 - 2026-11-18

### Features
- **Stove**: a pellet or wood stove is one more device of a zone, drawn with its fire behind the glass (flames while it burns, embers on standby), in the card, the illustrated header and the overview tiles. Its **phase** (*Off → Ignition → Burning → Cooling down*, *Standby*, or its alarm), its **power level** as numbered buttons, the **pellets** left as a bar with a *Low pellets* alert, and its flue gas, fan and ignitions as tiles, read from its device or its entity's attributes. Found from the integration, the device or the name (Palazzetti, Fumis, Edilkamin, MCZ Maestro, Rika Firenet, Duepi EVO…; *stove*, *poêle*, *pellet*… in every language), or `illustration: stove`; `collapsed: [stove]` folds its section.
- **Stove on the mini card**: its power level and the pellets left on one line (*Power 3/5 · Pellets 35 %*), next to its phase in the pill.

## 1.3.1 - 2026-11-18

### Fixes
- Illustrated header: `auto` now follows the Home Assistant theme alone — a light theme keeps the day picture after sunset, a dark theme still shows the night one.

## 1.3.0 - 2026-11-18

### Features
- **Heating Overview Card**: each tile draws its zone's own device (wall thermostat, radiator or radiator valve, from its `illustration` or found from the device), as the tiles of the climate-air overview, instead of the round state icon — with the device's animations (glow and heat while it heats, pilot wire colors). Compact and narrow tiles draw it smaller; a zone with its own `icon` keeps it.

## 1.2.1 - 2026-11-17

### Fixes
- **Heating Overview Card**: the illustrated header was missing (it kept the classic one). It now has it like the full and mini cards: the scene draws the first zone that heats (else the first one on, else the first), with its device, room temperature → target and theme; the subtitle counts the zones heating. `illustration: false` and `illustration_theme` apply to the overview itself as well as to the full card a zone unfolds into.

## 1.2.0 - 2026-11-17

### Features
- Illustrated header on the full and mini cards (90 px): the title on the sky at the left, a temperature scene at the right (thermometer, room temperature → target, the zone's own wall thermostat, radiator or radiator valve drawn big) and a 10 px ground strip edge to edge, themed by the zone: *Heating* orange (halo, heat rising, the mercury breathing), *Eco* green with a swaying leaf, *Frost protection* blue with drifting snowflakes, *Off* grey.
- Night colors after sunset (`sun.sun`) or with Home Assistant's dark theme, forced with `illustration_theme: day | night`; `illustration: false` keeps the classic header. Both are in the visual editor of every card (the overview's for the full card a zone unfolds into).
- The header icon always says the status: heating in the heat (or boost) color, eco green, frost protection blue, idle or off grey, an open window or low battery amber, unavailable red; the integration's logo (Netatmo, tado°, Heatzy, ZHA) sits in a badge on it.
- Animations stop with `prefers-reduced-motion`; each card keeps its own SVG ids, so several cards share a page.
- The **status pill** is back on the illustrated header (full and mini cards) and sits right after the title on the classic one too (`illustration: false`, where it was at the far end), on the title's row in the header icon's colour, on frosted glass; it stays beside the title only when the whole title and its whole label fit there (measured, in every language), else it takes a line of its own under the subtitle (the subtitle then on one line), and keeps its dot alone when its label does not fit there or above the ground strip, and on cards of 200 px or less. The subtitle no longer repeats the status. The mini card's detail button sits in the banner's top-right corner on the same glass as the other cards.
- Night picture with the dark theme even while the sun is up.

## 1.1.2 - 2026-11-14

### Fixes
- Mini card visual editor: **Pilot wire**, **Schedule** and **Folded sections** (`show_pilot_wire`, `show_schedule`, `collapsed`) are now offered; they set the unfolded full card.
- Overview visual editor: **Controls**, **Measurements** and **Folded sections** (`show_controls`, `show_sensors`, `collapsed`) are now offered, for the full card a zone unfolds into; an empty list of folded sections is kept (nothing folded).
- README: on the overview, `zones` is marked YAML only (the visual editor keeps it).

## 1.1.1 - 2026-11-13

### Fixes
- Folding back on a tap elsewhere now works on iOS (Safari and the companion app): a tap on something that is not clickable sent no click to the page, so the unfolded schedule, the detailed view of the mini card and the confirmation of the overview card stayed open. The press and the release are caught instead; a slider dragged out of the card and a scroll do not fold anything.
- Leaving the card (another dashboard view, a conditional card hidden) brings it back in its default state: sections folded as configured, mini card compact, confirmation closed.
- Clicks lost under an update: Home Assistant updates the card several times a second, and an update that rewrote the card between the press and the release replaced the element pressed, so that the click landed on the card itself and did nothing. The card is no longer rewritten while a press is in progress; the pending update is drawn right after the click.
- Focus ring after a mouse click: the focus was put back on the clicked element after each update, which drew the focus ring. It is now kept across updates only for the keyboard.

## 1.1.0 - 2026-11-13

### Features
- **Heating Overview Card** (`custom:heating-overview-card`): the heating of the whole home at a glance, taking over the thermostats of ha-climate-air-card's overview (removed there in 2.0.0).
  - The zones **floor by floor** (Home Assistant's floors, in the order of their levels, the areas without floor under *Other areas*), one tile each: state icon, room temperature and target, what it does and its preset, its pilot wire radiators in the color of their order, its schedule (*On until 22:00*), *Window open*, *Low battery* and *Device offline* alerts; each floor's heading counts its zones heating and gives its average temperature.
  - A **summary**: zones heating (and which), average room temperature from the coldest to the warmest zone, average target, then the open windows, low batteries, devices offline and the pilot wire radiators per order, a count each.
  - **Quick actions** for every zone: *Comfort*, *Eco*, *Frost protection*, *Away* and *Off* (`actions`), confirmed at the top of the card with the zones they set and those they cannot reach; each thermostat takes the closest preset it offers, each pilot wire radiator its own spelling of the order; a quick action every zone has already taken shows as pressed.
  - **Animations**: a zone that heats glows from the bottom of its tile, its flame flickers and heat rises over it (twice as fast and in red on Boost); a pilot wire radiator on comfort glows too, on eco its tile breathes; an alert's icon pulses.
  - A tap on a zone unfolds the full card on it (`detail: card`), or opens its more-info dialog (`more-info`); the detail button switches to the full card and back, and a click elsewhere brings the overview back.
  - Filters by area and floor (`areas`, `exclude_areas`, `floors`, `exclude_floors`) and entity (`include`, `exclude`), `group_by`, `sort` (area order, name, coldest first, alerts and heating first), `columns`, `compact` tiles, `show_summary`, `show_actions`, `show_alerts`, `show_pilot_wire`, `show_schedule`, `zoom`, and a visual editor for all of them.
  - Its new texts in the 22 languages of the cards.

## 1.0.0 - 2026-11-13

### Features
- **Heating Card** (`custom:heating-card`): the heating of the home zone by zone, as text tabs under the header (the selected one underlined in its color, a flickering flame on a zone that heats).
  - Thermostat part taken from the thermostat card of [ha-climate-air-card](https://github.com/juju35/ha-climate-air-card): animated illustration (round wall thermostat, column radiator or radiator valve, picked from the device model and name or set with `illustration`), room temperature and target, − / + sent once the taps stop (a low / high range gets both ends), heating modes, presets as segmented buttons, valve, battery, humidity, outdoor temperature and power chips, *Window open* and *Low battery* alerts, the device's other switches (child lock…) as option toggles.
  - Target: a scale from the entity's minimum to its maximum under the stepper, with the room temperature as a tick; the value is a keyboard spin button (arrows, Page Up / Down, Home / End); the − / + buttons turn off at the limits; the pending target shows in the accent color until the entity reports it.
  - `hvac_action`: *Heating*, *Preheating*, *Idle*, *Off*, *Defrosting*; the animations run only while it really heats (or, without `hvac_action`, while its valve is open); Boost doubles their speed, in red.
  - Presets: a tap on the selected preset goes back to none (manual) when the entity offers it; frost protection and comfort −1 / −2 recognized with their own label and icon.
  - Power button only when the thermostat can be turned off (`climate.turn_off` when it has no off mode); back on with the mode it had (`set_hvac_mode`, which every thermostat takes).
  - Fan mode, swing mode and target humidity as dropdowns for the thermostats that have them, and every mode of a heat pump set by hand, as in the ha-climate-air-card thermostat card; its options keep their names (`entity`, `name`, `icon`, `illustration`, `entities`, `show_*`, `zoom`, `language`).
  - **Pilot wire** radiators: `select` entities offering at least three pilot wire orders (comfort, comfort −1, comfort −2, eco, frost protection, off, whatever the integration spells them: Zigbee2MQTT, ZHA, Heatzy, French option names…), or a `switch` relay with `switch_on` / `switch_off`; one segmented row per radiator, each order in its color, the radiator glowing on comfort and breathing on eco.
  - **Weekly schedule**: a `schedule` helper read with `schedule.get_schedule` (or the helpers' list created in the UI), drawn as seven rows of time slots with a pulsing "now" line on today, and its state (*On until 22:00*).
  - Zones found automatically, grouped by area (thermostat, pilot wire radiators, schedule, room temperature and humidity sensors), or set with `zones`, `entity` or `pilot_wire`.
- **Heating Mini Card** (`custom:heating-mini-card`): the overview of the zones, one row each (state, preset, alert, room temperature and target), a click unfolding the full card on that zone; on one zone, the compact thermostat with − / + and power. Detail button at the top right, back to the compact view on a click elsewhere.
- Visual editor for both cards, the zones as folded sections; English, French, German, Spanish, Serbian (Cyrillic and Latin), Italian, Dutch, European Portuguese, Polish, Romanian, Danish, Swedish, Bulgarian, Russian, Ukrainian, Hungarian, Slovak, Czech, Slovenian, Latvian and Greek, each language but English loaded on demand.
