# ha-heating-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-heating-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-heating-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-heating-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-heating-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-heating-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-heating-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-heating-card)](https://github.com/juju35/ha-heating-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-heating-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/icon.svg" alt="Heating Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-heating-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/netatmo.png" alt="Netatmo" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/tado.png" alt="tado°" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/zha.png" alt="ZHA" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/heatzy.png" alt="Heatzy" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/palazzetti.png" alt="Palazzetti" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/fumis.png" alt="Fumis" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/edilkamin.png" alt="Edilkamin" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/maestro_mcz.png" alt="MCZ Maestro" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/rika_firenet.png" alt="Rika Firenet" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/duepi_evo.png" alt="Duepi EVO" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/opentherm_gw.png" alt="OpenTherm Gateway" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/vicare.png" alt="Viessmann ViCare" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/mypyllant.png" alt="myVAILLANT" width="64">&nbsp;&nbsp;
  <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/incomfort.png" alt="Intergas InComfort" width="64">&nbsp;&nbsp;
  <a href="https://github.com/nielsfaber/scheduler-component"><img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/scheduler.png" alt="Scheduler component" width="64"></a>&nbsp;&nbsp;
  <a href="https://github.com/arozoire/schedule_creator"><img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/schedule_creator.png" alt="Schedule Creator" width="64"></a>&nbsp;&nbsp;
  <a href="https://github.com/armellarcier/ha-chauffage"><img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/chauffage.png" alt="ha-chauffage" width="64"></a>
</p>

Lovelace cards for the **heating** of your home in Home Assistant, zone by zone: **thermostats** (wall thermostats, electric radiators, radiator valves), **pilot wire radiators** (comfort, eco, frost protection, off, comfort −1 / −2) and their **weekly schedules**.

The cards work on top of the integrations you already use: any `climate` entity that heats (Netatmo, tado°, Zigbee2MQTT and ZHA radiator valves, Generic Thermostat, Heatzy…), any `select` entity offering pilot wire orders (Nodon, Legrand and other pilot wire modules through Zigbee2MQTT or ZHA, Heatzy…) or a `switch` relay, Home Assistant's own `schedule` helpers and the schedules of the [Scheduler component](https://github.com/nielsfaber/scheduler-component), [Schedule Creator](https://github.com/arozoire/schedule_creator) and [ha-chauffage](https://github.com/armellarcier/ha-chauffage). Zones are **found automatically** and grouped by area: you don't pick the entities one by one. Air conditioners, fans and purifiers are left to [ha-climate-air-card](https://github.com/juju35/ha-climate-air-card): this card only shows heating.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-heating-card&category=plugin)

| Heating Card | Heating Mini Card | Heating Overview Card |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card.png" alt="heating card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/mini-card.png" alt="heating mini card" width="380"><br><img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-dial.gif" alt="heating mini card on one thermostat, animated" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-heating.gif" alt="heating overview card, animated" width="400"> |

## Features

- Three cards: a full **Heating Card** (`custom:heating-card`), a compact **Heating Mini Card** (`custom:heating-mini-card`) and a **Heating Overview Card** (`custom:heating-overview-card`) for the whole home
- Several **zones**, as text tabs under the header (the selected one underlined in its color, a flickering flame on a zone that heats); found automatically by area or set with `zones`
- **Thermostat** (from the thermostat card of [ha-climate-air-card](https://github.com/juju35/ha-climate-air-card)): animated illustration (round wall thermostat, column radiator, radiator valve, stove, underfloor heating, towel rail or boiler, picked from the device model and name), room temperature and target, heating modes (*Heat*, *Auto*) and a power button
- **Target**: − / + buttons sent once the taps stop, a scale from the entity's minimum to its maximum with the room temperature as a tick, keyboard spin button (arrows, Page Up / Down, Home / End), buttons off at the limits, a low / high range for thermostats that set one
- **What it does** from `hvac_action` (*Heating*, *Preheating*, *Idle*, *Off*, *Defrosting*; `off` reads *Idle* while the thermostat's mode is not off): the flame flickers and warm air rises only while it really heats; **Boost** doubles the animation speed, in red
- **Presets** as segmented buttons (*Comfort*, *Eco*, *Away*, *Boost*, *Frost protection*, *Comfort −1 / −2*…), a dropdown when there are more than seven; a tap on the selected one goes back to manual. A thermostat in heat mode that offers presets but has none on reads *Manual*, in its subtitle and on its tile, like a zone on a preset
- The fan mode, swing mode and target humidity of the thermostats that have them, as dropdowns
- **Pilot wire** radiators: one row of orders per radiator (`select` or `switch` relay), each order in its color (*−1* / *−2* stay on the icon-only buttons of comfort −1 / −2); the radiator glows on comfort and breathes on eco
- **Stove** (pellet or wood stove, insert): drawn with its fire behind the glass (flames while it burns, embers glowing on standby), its **phase** on a line (*Off → Ignition → Burning → Cooling down*, *Standby*, or the alarm in red), its **power level** as numbered buttons (a `number` of its device), the **pellets** left as a bar (*Low pellets* alert at 10 % or below, or from its reserve sensor), and its flue gas, fan and ignitions as tiles; an alarm of the stove is an alert chip. Found from the integration and the device (Palazzetti, Fumis, Edilkamin, MCZ Maestro, Rika Firenet, Duepi EVO…) or its name, or set `illustration: stove`
- **Fireplace and wood stove sessions**: from a flue probe, the fire now (the flue in the stove's color, *good draught* or *reload* under 100 °C, the room's rise since it was lit, the time it was lit), tonight's flue curve with its reload mark (*under 100 °C: reload*), the fires of the last 7 days as bars (today's in full color), the **chimney sweep** count-down and, folded, *This season* (fires, hours, wood burnt, the last fires and their loads). A fire burns while the flue is above 60 °C (`fire_lit`), else the stove's own state; °F probes get °F thresholds. A stove without a thermostat is a zone of its sensors with `illustration: stove`
- **Weekly schedule**: the week of a `schedule` helper or of a Scheduler component schedule (its slots shaded by the temperature they set, those that turn the heating off left out) as seven rows of time slots, today highlighted with a pulsing "now" line, and its state (*On until 22:00*)
- Valve opening, battery, humidity, outdoor temperature and power chips; *Window open* and *Low battery* (15 % or less) alerts; *Low battery* and *Device offline* for the zone's other devices too — a tado° zone's radiator valves and wall thermostat (a battery binary sensor on, a connectivity sensor off, or all their entities unavailable), named in the chip (*Low battery · Radiator valve*, or *Low battery · 2 devices* with the names in the tooltip) and counted in the overview; the thermostat's other switches (child lock, window detection…) as option toggles — for a Versatile Thermostat over an air conditioner, those of the air conditioner (a Gree's *Quiet*, *Health*, *Fresh air*, *X-Fan*, *UV lamp* and panel light)
- **Boilers**: a **gas boiler** (its burner's blue flame while it fires), an **oil boiler** or diesel heater (its flame and the gauge of its tank) and a **pellet boiler** (its fire and its hopper, its phases as a stove's), with their flow and return temperatures, the burner's modulation, the water pressure (*Low pressure* alert under 0.8 bar) and the fuel left (*Low fuel* alert at 15 % or below), in a *Boiler* section folded with `collapsed: [boiler]`
- **Underfloor heating** (the water loop glowing in the floor, heat rising from it, the floor temperature as a chip) and **towel rails** (a ladder of bars and a towel, the time left of a *Boost*)
- **Illustrated header** (full, mini and overview cards, 90 px): the zone's own device in its room on the right (a wall thermostat in a hallway, a radiator in a child's bedroom, an electric radiator, a radiator valve, a stove in a chalet, a heated floor cut through under a dining table, a towel rail in a bathroom, a pellet, gas or oil boiler), with a thermometer and the room temperature → target, over a 10 px ground strip edge to edge. *Heating* is orange (the device glows, heat rises, the mercury breathes), *Eco* green with a swaying leaf, *Frost protection* blue with drifting snowflakes, *Off* grey. Night colors with a dark Home Assistant theme, forced with `illustration_theme`; `illustration: false` keeps the classic header
- The header icon says the status (heating in the heat or boost color, eco green, frost protection blue, idle or off grey, an open window or low battery amber, unavailable red), with the integration's logo (Netatmo, tado°, Heatzy, ZHA) in a badge; the subtitle counts the zones heating, or gives the zone's state and preset
- **Energy today** of the pilot wire radiators metered by their module (a Nodon SIN-4-FP-21, a Legrand cable outlet, a metering relay…): *1.2 kWh today* next to each radiator's power, the zone's total on the mini card and on its overview tile, the whole home's in the overview summary, with its cost at `price` (a fixed price per kWh, in Home Assistant's currency)
- Mini card: the overview of the zones, one row each, a click unfolding the full card on that zone; on one zone, the compact thermostat with − / + and power. Detail button at the top right; a click anywhere outside the card brings the compact view back
- **Overview card**: the heating of the whole home at a glance, **floor by floor** (one tile per zone: the zone's own device drawn small — wall thermostat, radiator or radiator valve, as on the climate-air overview —, state, room temperature and target, preset, pilot wire radiators, schedule, alerts), a **summary** (zones heating, average room temperature from the coldest to the warmest zone, average target, open windows, low batteries, devices offline, pilot wire radiators per order) and **quick actions** for every zone (*Comfort*, *Eco*, *Frost protection*, *Away*, *Off*) behind the button of the header, confirmed at the top of the card; − and + set a thermostat's target from its tile, and a tap on a zone unfolds its full card under its row, the other tiles staying in place. Under four zones, the summary and the floors go and what heats comes first; a single zone gets a header of its own. Tiles keep a neutral background: each one has a status dot in its corner (the zone's color while it heats or is on, amber on an alert, grey at rest) and a colored state line, the device of a zone that heats heats as on the full card and heat rises over it; filters by area, floor and entity, sorts, compact tiles, and in the visual editor the zones in a list: their order, their picture, hidden with an eye
- Collapsible sections (the schedule folded by default), folded back on a click elsewhere
- Sections view: the full card and the overview take 12 columns and at least 6, the mini card 6; narrow widths get their own layout (see [Screenshots](#screenshots))
- Click a temperature or another reading, a chip, the illustration or the schedule state to open its Home Assistant history (more-info dialog)
- Visual editor in the dashboard UI for every card, zones and overview filters included (no YAML needed)
- Light and dark mode, English, French, German, Spanish, Serbian (Cyrillic and Latin), Italian, Dutch, European Portuguese, Polish, Romanian, Danish, Swedish, Bulgarian, Russian, Ukrainian, Hungarian, Slovak, Czech, Slovenian, Latvian and Greek
- Single file, no external dependency, the illustrations and icons are embedded

## Supported integrations

| Entities | Integrations (examples) | What the cards show |
|---|---|---|
| `climate` of a pellet or wood stove | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/palazzetti.png" alt="" width="16"> [Palazzetti](https://www.home-assistant.io/integrations/palazzetti/), <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/fumis.png" alt="" width="16"> [Fumis](https://www.home-assistant.io/integrations/fumis/), <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/edilkamin.png" alt="" width="16"> [Edilkamin](https://github.com/nghaye/ha-edilkamin), <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/maestro_mcz.png" alt="" width="16"> [MCZ Maestro](https://github.com/Robbe-B/maestro_mcz), <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/rika_firenet.png" alt="" width="16"> [Rika Firenet](https://github.com/antibill51/rika-firenet-custom-component), <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/duepi_evo.png" alt="" width="16"> [Duepi EVO](https://github.com/aceindy/Duepi_EVO), [Micronova Agua IOT](https://github.com/vincentwolsink/home_assistant_micronova_agua_iot) (Klover Home…) | Stove: target, power, phase (its status sensor or `burner_status`), power level (`number`), pellets, flue gas, fan, ignitions and alarm of its device |
| `climate` of a boiler (gas, oil, pellet) | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/opentherm_gw.png" alt="" width="16"> [OpenTherm Gateway](https://www.home-assistant.io/integrations/opentherm_gw/), <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/vicare.png" alt="" width="16"> [Viessmann ViCare](https://www.home-assistant.io/integrations/vicare/), <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/mypyllant.png" alt="" width="16"> [myVAILLANT](https://github.com/signalkraft/mypyllant-component), <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/incomfort.png" alt="" width="16"> [Intergas InComfort](https://www.home-assistant.io/integrations/incomfort/), <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/ebusd.png" alt="" width="16"> [ebusd](https://github.com/john30/ebusd), [EMS-ESP](https://github.com/emsesp/EMS-ESP32) (Bosch, Buderus, Nefit), ÖkoFEN, Hargassner, Fröling, an ESPHome diesel heater | Boiler: target, flow and return temperatures, burner (flame and modulation), water pressure, the tank of an oil boiler; a pellet boiler's phases and pellets as a stove's |
| `climate` of underfloor heating or a towel rail | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/heatmiser.png" alt="" width="16">&nbsp;<img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/uponor.png" alt="" width="16">&nbsp;<img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/atlantic.svg" alt="" width="16">&nbsp;<img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/thermor.svg" alt="" width="16"> Danfoss Icon, Heatmiser, Uponor, Zigbee floor thermostats; Atlantic / Thermor / Acova towel rails | Underfloor heating: the floor probe; towel rail: the time left of a boost |
| `climate` that heats and cannot cool, dry or only blow | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/netatmo.png" alt="" width="16"> [Netatmo](https://www.home-assistant.io/integrations/netatmo/), <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/tado.png" alt="" width="16"> [tado°](https://www.home-assistant.io/integrations/tado/), <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/zigbee2mqtt.png" alt="" width="16"> [Zigbee2MQTT](https://www.zigbee2mqtt.io/) and <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/zha.png" alt="" width="16"> [ZHA](https://www.home-assistant.io/integrations/zha/) radiator valves and thermostats, <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/home_assistant.png" alt="" width="16"> [Generic Thermostat](https://www.home-assistant.io/integrations/generic_thermostat/), <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/heatzy.png" alt="" width="16"> [Heatzy](https://github.com/Cyr-ius/hass-heatzy), [Versatile Thermostat](https://github.com/jmcollin78/versatile_thermostat) | Thermostat: target, modes, presets, `hvac_action`, and the valve, window and battery sensors of its device |
| `select` offering pilot wire orders | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/zigbee2mqtt.png" alt="" width="16"> [Zigbee2MQTT](https://www.zigbee2mqtt.io/) / <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/zha.png" alt="" width="16"> [ZHA](https://www.home-assistant.io/integrations/zha/) pilot wire modules (Nodon SIN-4-FP-21, Legrand cable outlet…), any select whose options are pilot wire orders | Pilot wire orders, comfort / comfort −1 / comfort −2 / eco / frost protection / off |
| `switch` | A relay on the pilot wire (with or without a diode) | The two orders set with `switch_on` / `switch_off` |
| `schedule` | Home Assistant's <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/home_assistant.png" alt="" width="16"> [Schedule](https://www.home-assistant.io/integrations/schedule/) helper | Weekly plan and current state |
| `switch.schedule_*` | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/scheduler.png" alt="" width="16"> [Scheduler component](https://github.com/nielsfaber/scheduler-component) by nielsfaber (Marketplace) | Weekly plan from its `weekdays`, `timeslots` and `actions` (the temperature of each slot), current state; *Disabled* when the schedule is off |
| `sensor.schedule_creator_plan_*` | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/schedule_creator.png" alt="" width="16"> [Schedule Creator](https://github.com/arozoire/schedule_creator) by arozoire (Marketplace) | Weekly plan from the plan sensor of the zone's thermostat or pilot wire radiator (the temperature or the order of each slot), current state; *Disabled* when no schedule of an active profile is enabled |
| *Planned preset* sensor | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/images/chauffage.png" alt="" width="16"> [ha-chauffage](https://github.com/armellarcier/ha-chauffage) by armellarcier (Marketplace) | Weekly plan of the thermostat in the active schedule (the preset of each slot), current state; *Disabled* while the thermostat is paused |
| `sensor` | Any temperature and humidity sensor | Room temperature and humidity of a zone without thermostat |

Pilot wire orders are recognized whatever the integration spells them: `comfort`, `comfort_-1`, `comfort-2`, `eco`, `frost_protection`, `off`, and French names (`Confort`, `Hors-gel`, `Arrêt`…). A Versatile Thermostat paused by its auto start/stop (target reached, it restarts on its own) reads *Paused* and keeps its target and preset, instead of *Off*; the power button and the overview's *Off* action turn it off for good. Air conditioners and heat pumps that can cool are left out (see [ha-climate-air-card](https://github.com/juju35/ha-climate-air-card)).

## Prerequisites

Home Assistant 2024.8 or later. The week of every schedule is read with the `schedule.get_schedule` action (Home Assistant 2025.1 or later); on earlier versions, only the schedules created in the UI are drawn.

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-heating-card&category=plugin)

Then click **Install**, and reload your browser when the Marketplace asks you to.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-heating-card` — Type: **Dashboard**
3. Open **Heating Card** and click **Install**
4. Check that **Settings → Dashboards → ⋮ → Resources** lists `/local/community/ha-heating-card/heating-card.js`
5. Clear your browser cache and refresh

### Manual

1. Download `heating-card.js` and the `heating-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-heating-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → ⋮ → Resources** → Add resource:
   - URL: `/local/heating-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

### Card types

| Card | Type |
|---|---|
| Heating Card | `custom:heating-card` |
| Heating Mini Card | `custom:heating-mini-card` |
| Heating Overview Card | `custom:heating-overview-card` |

### Visual editor

Edit a dashboard, click **Add card** and search for **Heating Card**, **Heating Mini Card** or **Heating Overview Card**. Without zones, every heating thermostat and pilot wire radiator is found and grouped by area. Open **Add a zone** to set your own: name, thermostat, pilot wire radiators, room temperature and humidity sensors, schedule, window sensor, illustration and, for a relay, the orders it sends. The overview's editor sets the areas and floors to show or leave out, the entities to add or leave out, the grouping, the sort, what a tap on a zone does, the parts shown (those of the full card a zone unfolds into too) and the quick actions offered; its zones (`zones`) are set in YAML. The preview updates live, and options left at their default are kept out of the generated YAML.

### Minimal

```yaml
type: custom:heating-card
```

```yaml
type: custom:heating-mini-card
```

```yaml
type: custom:heating-overview-card
```

One thermostat:

```yaml
type: custom:heating-card
entity: climate.living_room
schedule: schedule.living_room_heating
```

### Coming from ha-climate-air-card

The thermostat card of [ha-climate-air-card](https://github.com/juju35/ha-climate-air-card) lives on here: replace `custom:climate-air-thermostat-card` with `custom:heating-card` and `custom:climate-air-thermostat-mini-card` with `custom:heating-mini-card`. Its options keep their names and meaning: `entity`, `name`, `icon`, `illustration`, `entities`, `show_title`, `show_subtitle`, `show_controls`, `show_sensors`, `show_alerts`, `zoom` and `language`.

```yaml
type: custom:heating-card
entity: climate.bedroom_radiator
illustration: valve
```

Since ha-climate-air-card 2.0.0, its `custom:climate-air-overview-card` shows air conditioners, purifiers and fans only: the thermostats moved to `custom:heating-overview-card`, which shows them by zone (an area's thermostat, pilot wire radiators and schedule together), floor by floor. What the old overview showed of a thermostat is here: what it does (*Heating*, *Idle*, *Off*), its target, the room temperature, the *Window open* and *Low battery* alerts, the flickering flame while it heats, a tap unfolding its full card, and the detail button. These options keep their name and meaning: `title`, `columns`, `show_title`, `show_alerts`, `include`, `exclude` and `language`. `zoom` still shows or hides the detail button, which now switches to the full card. `group_by: area` needs no option any more (a zone is an area; `group_by: floor`, the default, groups the areas by floor); `show_all` neither (every zone is always shown, the summary tells which ones heat); the tiles draw each zone's device (its `illustration`, or its own `icon`), so `icons`, `illustrations` and `devices` are not used.

```yaml
type: custom:heating-overview-card
exclude:
  - climate.garage_frost_guard
```

### Full options

```yaml
type: custom:heating-card
title: Heating
zones:
  - name: Living room
    entity: climate.living_room_thermostat
    pilot_wire:
      - select.living_room_radiator_pilot_wire_mode
    schedule: schedule.living_room_heating
  - name: Bedroom
    entity: climate.bedroom_radiator_valve
    illustration: valve
    window: binary_sensor.bedroom_window
  - name: Bathroom
    pilot_wire: select.towel_radiator_mode
    temperature: sensor.bathroom_temperature
    humidity: sensor.bathroom_humidity
  - name: Hallway
    pilot_wire: switch.hallway_radiator_relay
    switch_on: eco
    switch_off: comfort
price: 0.2516
show_title: true
show_subtitle: true
show_controls: true
show_sensors: true
show_alerts: true
show_pilot_wire: true
show_schedule: true
show_fires: true
collapsed:
  - schedule
illustration_theme: auto
language: en
```

```yaml
type: custom:heating-mini-card
zoom: true
```

```yaml
type: custom:heating-overview-card
title: Home heating
floors:
  - ground_floor
  - first_floor
exclude_areas:
  - garage
include:
  - climate.hidden_radiator_valve
exclude:
  - select.attic_radiator_pilot_wire_mode
group_by: floor
sort: state
columns: 2
compact: false
detail: card
show_title: true
show_subtitle: true
show_summary: true
show_actions: true
show_alerts: true
show_pilot_wire: true
show_schedule: true
price: 0.2516
actions:
  - comfort
  - eco
  - frost
  - away
language: en
```

### Options reference

| Option | Card | Default | Description |
|---|---|---|---|
| `zones` | All | Auto | The zones (see [Zone options](#zone-options)); a zone may also be a bare entity id: a thermostat, or a pilot wire `select` / `switch`. Without `zones`, `entity` or `pilot_wire`, every zone is found by area. In the visual editor of the full and mini cards, one section per zone; on the overview, YAML only (the visual editor keeps it) |
| `entity`, `pilot_wire`, … | Full, Mini | — | One zone set at the top level: every [zone option](#zone-options) works there too |
| `title` | All | *Heating*, or the zone name with one zone | Card title (`name` is accepted too) |
| `show_title` | All | `true` | Show the title in the header (e.g. `false` under a section heading of your own) |
| `show_subtitle` | All | `true` | Show the subtitle (zones heating, or the zone and its preset) |
| `show_controls` | All | `true` | Modes, power, target, presets and option toggles (the overview's full card) |
| `show_presets` | All | `true` | The preset buttons (*Away*, *Home*, *Eco*…) of the full card and of the full card the mini card and the overview unfold into; `false` hides them and keeps the modes, target and power |
| `presets` | All | All | YAML only. The presets offered, e.g. `[eco, comfort]` (the preset ids of the thermostat); an empty list `[]` hides the row |
| `show_timed_preset` | All | All | Versatile Thermostat only: the timer button beside the presets, to set a preset for a while (`versatile_thermostat.set_timed_preset`; the previous preset comes back afterwards). Default `true` |
| `timed_preset_durations` | All | All | YAML only. The durations offered by the timer, in minutes. Default `[15, 30, 60, 120, 180]` |
| `timed_preset_presets` | All | All | YAML only. The presets offered by the timer, e.g. `[boost, comfort]`. Default: the thermostat's presets |
| `show_options` | All | `true` | The *Options* section (the thermostat's other switches: child lock, window detection…, and visible switches on a Versatile Thermostat's underlying climates, such as quiet and health modes, excluding configuration and diagnostic switches); `false` hides it and keeps the other controls |
| `exclude` | All | — | Full and mini cards: option toggles left out of *Options* (switch entity ids), e.g. `[switch.living_room_child_lock]`. On the overview, it also leaves out zones and radiators (see [Overview options](#overview-options)) |
| `show_sensors` | All | `true` | Valve, battery, humidity, outdoor temperature and power chips (the overview's full card); on the mini card on one zone, the *Today … kWh* line of its pilot wire radiators |
| `show_alerts` | All | `true` | *Window open* and *Low battery* alerts (and *Device offline* on the overview) |
| `airing_first` | All | `false` | With a window open, a zone whose heating is only deduced (its thermostat says neither `hvac_action` nor a heat demand, its valve is unknown, or `heating_from: temperature`) reads *Airing* and *Heating not confirmed*: no flame, and not counted among the zones heating. A zone that says it heats keeps both. Nothing is sent to the thermostat |
| `show_pilot_wire` | All | `true` | Pilot wire section; on the overview, the pilot wire orders and energy today of the summary and of the tiles |
| `program_entity` | Overview | — | A read-only `select` showing the active home program once above the zones |
| `show_schedule` | All | `true` | Weekly schedule section; on the overview, the schedule state of the tiles |
| `show_fires` | All | `true` | A stove's or a fireplace's fires (with a flue sensor): the fire now, tonight's flue, the last 7 days, the chimney sweep and *This season* |
| `fire_lit` | All | `60` | YAML only. Flue temperature (°C, read in °F for a °F sensor) above which a fire burns |
| `reload_below` | All | `100` | YAML only. Flue temperature (°C) under which a wood fire wants a log (*reload*, and the mark under the curve); a pellet stove (with a pellets sensor) has none |
| `chimney_sweep` | All | — | The last chimney sweep: a date (`"2026-01-30"`) or an entity (`input_datetime` with a date, a date sensor); the count-down turns orange within 30 days, red once overdue |
| `sweep_every` | All | `12` | YAML only. Months between two chimney sweeps |
| `wood_per_hour` | All | — | YAML only. Wood burnt per hour of fire, for *This season*'s estimate, in `wood_unit` |
| `wood_unit` | All | `kg` | YAML only. The unit of `wood_per_hour` (`kg`, `stere`, `logs`…) |
| `price` | All | — | The price of a kWh, for the cost of the pilot wire radiators' energy today, in Home Assistant's currency (a decimal comma is fine: `"0,2516"`); without it, the energy shows alone. Both: on the mini card, the overview and the full card they unfold into |
| `power_threshold` | All | `5` | YAML only. Power (W) above which a pilot wire radiator with a `power` sensor counts as heating |
| `collapsed` | All | `[schedule]` | Sections folded at first: `stove`, `boiler`, `pilot_wire`, `schedule` (the mini card and the overview once unfolded). The fires' *This season* is always folded at first: see `expanded` |
| `expanded` | All | — | YAML only. Sections unfolded at first even when folded by default: `[season]` opens the fires' *This season* |
| `illustration` | All | `true` | `false` keeps the classic header (round icon, title and status pill) instead of the illustrated one, the device then drawn next to the temperatures. Any other value is the zone's illustration (see [Zone options](#zone-options)) |
| `illustration_theme` | All | `auto` | Colors of the illustrated header: `auto` (follows the Home Assistant theme: night with a dark theme, day with a light theme), `day` or `night` |
| `animations` | All | `true` | The animations and the transitions: `false` stops everything that moves in this card, as the reduced motion setting of the system does for all of them |
| `room_type` | All | — | The room behind the device of the illustrated header. Not set: the usual one, by device. A heated floor keeps its own. `none`: a plain wall; or a room, with its walls, its floor and its furniture: `living`, `kitchen`, `dining`, `bedroom`, `kids`, `nursery`, `teen`, `guest`, `bathroom`, `toilets`, `hallway`, `entry`, `office`, `laundry`, `garage`, `workshop`, `cellar`, `attic`, `cinema`, `gym`, `games`, `loggia`, `veranda`, `terrace`, `garden`, `pool` |
| `zoom` | Mini | `true` | Detail button at the top right that unfolds the full card (a click elsewhere folds it back). The full card's options (`show_controls`, `show_sensors`, `show_pilot_wire`, `show_schedule`, `collapsed`…) set the unfolded view, and can be set on the mini card and the overview too, in YAML or in their visual editor |
| `language` | All | Auto | Force language: `en`, `fr`, `de`, `es`, `sr`, `sr-Latn`, `it`, `nl`, `pt`, `pl`, `ro`, `da`, `sv`, `bg`, `ru`, `uk`, `hu`, `sk`, `cs`, `sl`, `lv` or `el` (auto-detects from HA settings; `pt-BR` gets European Portuguese) |

### Overview options

| Option | Default | Description |
|---|---|---|
| `areas` | Every area | Only the zones of these areas (area ids) |
| `exclude_areas` | — | Areas left out |
| `floors` | Every floor | Only the zones of these floors (floor ids) |
| `exclude_floors` | — | Floors left out |
| `include` | — | Thermostats (`climate`) or pilot wire radiators (`select` / `switch`) not found on their own (a hidden entity, say): added to their area's zone, else as a zone of their own |
| `exclude` | — | Entities left out: a thermostat (its zone goes too, unless it has pilot wire radiators, which then show with the area's room temperature), a pilot wire radiator, or an option toggle of the unfolded full card |
| `entities` | — | The zones shown, in this order: a thermostat or a pilot wire radiator each, alone or as an object with `entity`, `illustration` (one of the [illustrations](#zone-options)), `name`, `icon`, `hidden` or any other [zone option](#zone-options). What the card finds about a zone (its radiators, sensors, schedule) is kept. Written by the list of the visual editor; without it, every zone |
| `group_by` | `floor` from four zones on | `floor`: the zones under their floor's name (in the order of the floor levels, the areas without floor last, under *Other areas*); `none`: all together. Without floors in Home Assistant, the zones are not grouped |
| `sort` | `area`, or `state` under four zones | Order of the zones within a floor: `area` (the area registry's, or that of `entities`), `name`, `temperature` (coldest first) or `state` (alerts, then heating, on, off, offline). The tiles keep their places for a minute after they moved or the card was touched (ten seconds for a new alert), and while one is unfolded |
| `columns` | Auto | Number of tile columns (1 to 6); by default as many as fit, 150 px each at least |
| `fold` | — | Folds the card on its header, with the button of the mini cards: `true` folded, `false` unfolded, `auto` unfolded when a zone is heating, or something is wrong. A single device then has the header of a list. Not set, nothing folds. **YAML only** |
| `compact` | `false` | One line per zone: the zone's device, name and room temperature (an alert shows as a dot on the device) |
| `detail` | `card` | What a tap on a zone does: `card` unfolds its full card under its row (folded back by its cross, Escape, a second tap or a click elsewhere), `more-info` opens the more-info dialog of its thermostat (or first pilot wire radiator), `none` nothing |
| `show_summary` | `true` from four zones on | The summary: zones heating, average room temperature (coldest – warmest), average target, then the open windows, low batteries, devices offline and pilot wire radiators per order |
| `show_actions` | `true` | The quick actions for every zone, behind the button of the header (none for a single zone) |
| `actions` | `[comfort, eco, frost, away]` | The quick actions offered: `comfort`, `eco`, `frost`, `away`, `off` (see [Overview](#overview)) |

The `zones` option works on the overview too: its zones are then the ones shown, grouped by the floor of their area.

### Zone options

| Option | Default | Description |
|---|---|---|
| `name` | Area or device name | Zone name (tab and row) |
| `entity` | — | The thermostat (`climate`) |
| `pilot_wire` | — | Pilot wire radiators: one entity or a list (`select` or `switch`). An entry may also be `{ entity, power, energy }`, with the power and energy sensors of the radiator's relay (YAML only, see below); without them, those of the radiator's own device are used |
| `temperature` / `humidity` | The thermostat's, or the area's sensors (automatic zones) | Room temperature and humidity sensors. Set by hand, they are read before the thermostat's own room temperature and humidity (while they have a value), the thermostat still setting the target and modes — for a towel rail or a valve that reads a few degrees off. A zone with these sensors only (no `entity` nor `pilot_wire`) reads *Sensors only*: a thermometer for its icon and no device drawn (the header's thermometer alone), never heating, in the neutral color, its humidity chip on the mini card too, *Device offline* only when all its sensors are unavailable |
| `schedule` | The area's schedule helper, else a Scheduler component schedule acting on the zone's thermostat or radiators, else their Schedule Creator plan, else the thermostat's ha-chauffage planned preset (automatic zones) | A `schedule` helper, a Scheduler component switch (`switch.schedule_*`), a Schedule Creator plan sensor (`sensor.schedule_creator_plan_*`) or an ha-chauffage *Planned preset* sensor, drawn as the zone's week |
| `window` | The device's open-window sensor | `binary_sensor` raising the *Window open* alert |
| `illustration` | `auto` | `dial` (round wall thermostat), `radiator`, `valve` (radiator valve), `stove` (pellet or wood stove), `floor` (underfloor heating), `towel` (towel rail), `pellet_boiler`, `gas_boiler` or `oil_boiler`; `auto` picks one from the integration, the device model and name, `radiator` for a pilot wire zone |
| `icon` | — | An `mdi:` icon instead of the illustration |
| `heating_from` | `action` | `temperature`: for a thermostat that never reports it heats (always *Idle*, e.g. an Aqara W600 over Matter), the zone counts as heating while its room temperature is below its target, in heat or auto mode (YAML only) |
| `scheduled_temperature` | — | Numeric sensor, number or input_number in the Home Assistant temperature unit. Shows the scheduled target alongside a different active single target. Read-only. |
| `preheating_active` | — | Binary sensor. While on, shows Preheating and hides an override deadline unless `override_active` explicitly confirms it. |
| `override_active` | — | Optional binary sensor. Show the deadline only when this sensor is `on` and `override_until` is valid and in the future. Useful when Intuis also reports the end of a normal schedule slot. |
| `frost_preset` | Auto | Overview Frost protection action only. Exact value from the thermostat’s `preset_modes`. If missing from that list, the thermostat receives no command. Pilot wire orders are unchanged. |
| `override_until` | — | Timestamp sensor for the end of a temporary override, displayed in Home Assistant’s time zone only while in the future |
| `target_entity` | — | An external regulation's comfort target: an `input_number` (or a `number`) shown as the zone's target and set by − / +, its own bounds and step; the thermostat's setpoint is then never shown nor sent (see [External regulation](#external-regulation)) |
| `heating_entity` | — | The zone's heat demand from an external regulation: a `binary_sensor`, `input_boolean` or `switch` (on), or a sensor reading `heating` / `true` / `1`; the zone heats (and reads *Heating* / *Idle*) from it instead of the thermostat |
| `shed_entity` | — | Load shedding: a `binary_sensor`, `input_boolean`, `switch` or `schedule` that is `on` while the zone's supply is suspended (see [Load shedding](#load-shedding)). Unavailable, unknown or missing, nothing changes. Nothing is sent because of it |
| `power_entity` | — | A power sensor on the zone's heating circuit: what it measures says whether the zone heats (see [A zone's own power meter](#a-zones-own-power-meter)) |
| `power_threshold` | the card's | Power (W) above which `power_entity` says the zone heats |
| `power_max_age` | — | Seconds after which a reading of `power_entity` says nothing. Without it, a reading never gets too old |
| `hide_controls` | — | Controls not shown for this zone (on the card itself too, for every zone): `power`, `modes`, `presets`, `target`, `timer`, `options`, `schedule` |
| `info` | — | More readings of the zone as chips: entity ids or `{ entity, name }` (a radiator's own temperature, its technical setpoint, a sensor's battery…) (YAML only) |
| `switch_on` / `switch_off` | `comfort` / `off` | The orders a `switch` relay sends when on and off: `comfort`, `comfort_1`, `comfort_2`, `eco`, `frost`, `off` (e.g. `eco` / `comfort` for a relay with a diode) |
| `entities` | Auto | Override the sensors found on the thermostat's device: `indoor_temp`, `outdoor_temp`, `humidity`, `power`, `valve`, `window`, `battery`. `battery` also takes a list (or a binary sensor, on = low) and `connectivity` a sensor or a list (off = offline): the zone's devices to watch, instead of those found (YAML only) |

### Home program and temporary overrides

```yaml
type: custom:heating-overview-card
program_entity: select.house_program
zones:
  - entity: climate.zone_a
    override_until: sensor.zone_a_override_expires
    override_active: binary_sensor.zone_a_override_active
    scheduled_temperature: sensor.zone_a_scheduled_temperature
    preheating_active: binary_sensor.zone_a_preheating
    frost_preset: frost_protection
```

For explicitly configured zones, expand the zone in the Overview editor to edit these settings. Omit `override_active` to rely on the timestamp outside preheating. Omit `frost_preset` to keep automatic selection (frost protection, then away).

The program is read from the select, independently of weekly schedules. The overview excludes this select from pilot wire radiators and quick actions, even if its options match pilot wire orders. Use one zone per shared thermostat. The timestamp sensor must include a time zone, for example `2030-01-15T09:30:00Z`. The notice disappears at expiry or if the sensor stops reporting a valid time. The integration handles the return to the program. In the overview editor, set the program directly and configure individual zones in YAML.

### External regulation

When an automation (or Node-RED) runs the heating — the room temperature from its own sensors, a comfort target and night setbacks in helpers, the valves opened at 30 °C and closed at 7 °C, the boiler fired by a technical setpoint — the card can stay the zone's interface without ever touching that regulation:

```yaml
type: custom:heating-card
zones:
  - entity: climate.bedroom_valve          # the valve, driven by the automation
    temperature: sensor.bedroom_temperature
    humidity: sensor.bedroom_humidity
    target_entity: input_number.bedroom_comfort   # shown and set by − / +
    heating_entity: binary_sensor.bedroom_heat_demand
    hide_controls: [power, modes, presets]
    info:
      - entity: sensor.bedroom_valve_setpoint
        name: Valve
```

If the helper is missing, unavailable or non-numeric, the card marks the target unavailable and removes the adjustment buttons until the helper recovers.

The valve's own 7 / 30 °C setpoint is neither shown nor sent: − / + call `input_number.set_value` on `target_entity`, and the zone heats while `heating_entity` is on. `show_controls: false` makes the card read-only.

A pilot wire module that meters its draw (a Nodon SIN-4-FP-21 or a Legrand cable outlet over Zigbee2MQTT or ZHA, a metering relay) needs nothing more: the power sensor of the radiator's own device is used (its only one in W or kW, or the one named as its real-time power; none when the device has several, a multi-channel module). Its energy meter likewise (its only cumulative energy sensor in Wh, kWh or MWh, else the one named `…_energy`, `…_energie` or `…_summation_delivered`). A radiator switched by a relay of another device (a Shelly relay, say), or to use other sensors, can take its power and energy sensors:

```yaml
zones:
  - entity: climate.bathroom
    pilot_wire:
      - entity: switch.bathroom_radiator
        power: sensor.bathroom_radiator_power
        energy: sensor.bathroom_radiator_energy
    switch_on: comfort
    switch_off: "off"
```

The draw shows as *… W* next to the radiator's name in the *Pilot wire* section (a tap opens the sensor), in the tooltip of the overview tile, and in the status of a zone made of radiators only. The radiator glows while it draws more than `power_threshold` (5 W by default) rather than whenever its order is comfort, so a radiator whose own thermostat has cut the element stays dark. A zone made of radiators only counts as heating while one of them draws more than `power_threshold`, whatever its order: its status reads *Heating · Comfort · 522 W*, the overview counts it among the zones heating and its tile and header glow. In a zone with a thermostat **and** pilot wire radiators, the zone also counts as heating while one of its radiators draws more than `power_threshold`, even when the thermostat is idle: its status reads *Heating · Radiator* (the thermostat's own state stays in the subtitle), the overview counts it among the zones heating and its tile and header glow. A radiator without a power sensor (given or found on its device) never makes such a zone heat. `entities.power` remains the thermostat's power chip.

With an energy meter, the radiator's energy since midnight shows as *1.2 kWh today* next to its power in the *Pilot wire* section (*1.2 kWh* alone on a card narrower than 300 px, a tap opens the meter); a zone's total (the sum of its radiators) as *Today 2.1 kWh* on the mini card on that zone (with `show_sensors`) and on its overview tile; the whole home's as *Today 5.2 kWh* in the overview summary. With `price` set, the cost follows: *Today 5.2 kWh · €1.30*.

### Load shedding

When load shedding can cut a zone's supply, its thermostat keeps asking for heat that does not come. `shed_entity` tells the card:

```yaml
type: custom:heating-card
zones:
  - entity: climate.bedroom
    shed_entity: binary_sensor.bedroom_shed   # on = supply suspended
```

While it is on, a zone that asks for heat (from its mode, `hvac_action` or `heating_entity`) reads *Heating requested · suspended*: no flame, no heating color, and not counted among the zones heating. A zone that asks for nothing does not change. With a window open, the *Window open* alert stays beside it. A zone made of pilot wire radiators reads it on a comfort order, when its first radiator has no power sensor.

Heat that is measured stays shown, with *Supply suspended* beside it: a zone's own meter (`power_entity`, below) or a radiator that draws more than `power_threshold`, a stove or a fireplace that burns, a boiler whose burner fires.

### A zone's own power meter

`power_entity` is a power sensor on the zone's heating circuit. What it measures is believed before what the thermostat says:

```yaml
type: custom:heating-card
zones:
  - entity: climate.bedroom
    power_entity: sensor.bedroom_heater_power
    power_threshold: 50     # W, above it the zone heats
    power_max_age: 300      # seconds, an older reading says nothing
```

Above the threshold the zone heats and counts in the overview, its supply said suspended or not; below it, the zone does not heat, whatever it asks for. A reading older than `power_max_age` confirms nothing, neither heating nor its absence: the thermostat says it again, and the reading shows with its age (*1500 W · 12 min ago*). Home Assistant dates a reading from its last change: with a sensor whose value may stay the same for long, set a longer `power_max_age`. No command is ever sent.

## Screenshots

All screenshots are rendered from the cards' own code with mock data (`npm run screenshots`), in the light and dark themes.

### Animations

The wall thermostat heats: its flame flickers, warm air rises above it, its halo glows and its LED blinks; the arc shows where the target sits between the minimum and the maximum.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-dial.gif" alt="wall thermostat heating" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-dial-dark.gif" alt="wall thermostat heating, dark theme" width="380"> |

The same thermostat drawn as a column radiator (`illustration: radiator`): its columns glow from the bottom up and heat rises.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-radiator.gif" alt="radiator heating" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-radiator-dark.gif" alt="radiator heating, dark theme" width="380"> |

A radiator valve open at 45 %: its radiator glows and heat rises.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-valve.gif" alt="radiator valve heating" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-valve-dark.gif" alt="radiator valve heating, dark theme" width="380"> |

A pellet stove burning: the flames flicker behind its glass, its embers glow and its halo breathes.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-stove.gif" alt="pellet stove burning" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-stove-dark.gif" alt="pellet stove burning, dark theme" width="380"> |

Underfloor heating: the water loop glows in the floor and heat rises from the whole floor.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-floor.gif" alt="underfloor heating" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-floor-dark.gif" alt="underfloor heating, dark theme" width="380"> |

A towel rail on Boost: its bars glow from the bottom up and the heat rises twice as fast.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-towel.gif" alt="towel rail on boost" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-towel-dark.gif" alt="towel rail on boost, dark theme" width="380"> |

A pellet boiler burning: flames behind its door, its embers glowing, its hopper beside it.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-pellet-boiler.gif" alt="pellet boiler burning" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-pellet-boiler-dark.gif" alt="pellet boiler burning, dark theme" width="380"> |

A gas boiler firing: the blue flame of its burner flickers.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-gas-boiler.gif" alt="gas boiler firing" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-gas-boiler-dark.gif" alt="gas boiler firing, dark theme" width="380"> |

An oil boiler burning: the flame behind its round window, the gauge of its tank.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-oil-boiler.gif" alt="oil boiler burning" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/heating-oil-boiler-dark.gif" alt="oil boiler burning, dark theme" width="380"> |

Boost: the flame and the heat go twice as fast, in red.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/boost.gif" alt="boost" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/boost-dark.gif" alt="boost, dark theme" width="380"> |

A pilot wire radiator on comfort glows and gives off heat.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/pilot-comfort.gif" alt="pilot wire comfort" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/pilot-comfort-dark.gif" alt="pilot wire comfort, dark theme" width="380"> |

On eco, it breathes slowly in green.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/pilot-eco.gif" alt="pilot wire eco" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/pilot-eco-dark.gif" alt="pilot wire eco, dark theme" width="380"> |

The overview: the flame of each zone that heats flickers, and the heat waves of the header radiator rise.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview.gif" alt="zones overview" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-dark.gif" alt="zones overview, dark theme" width="380"> |

The overview card with two zones heating: the illustrated header draws the first zone that heats (its device, room temperature → target), each tile draws its zone's device heating, its status dot and state line in the heat color and heat rises over it; the bathroom's tile on eco has a green dot and state line, and the icon of the open window's alert pulses.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-heating.gif" alt="overview card, zones heating" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-heating-dark.gif" alt="overview card, zones heating, dark theme" width="400"> |

The living room on Boost: its status dot and state line turn red and its flame and heat go twice as fast; the bathroom's pilot wire radiator on comfort glows and gives off heat.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-boost.gif" alt="overview card, boost and pilot wire comfort" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-boost-dark.gif" alt="overview card, boost and pilot wire comfort, dark theme" width="400"> |

### Heating Card

Every zone found on its own: the living room's wall thermostat heating, its presets, its pilot wire radiator and its schedule (folded).

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card.png" alt="heating card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-dark.png" alt="heating card, dark theme" width="400"> |

The weekly schedule unfolded, today highlighted with its "now" line.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-schedule.png" alt="weekly schedule" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-schedule-dark.png" alt="weekly schedule, dark theme" width="400"> |

The bedroom's radiator valve: idle, window open, battery and valve chips; with heat as its only mode, the power button sits next to the target.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-valve.png" alt="radiator valve" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-valve-dark.png" alt="radiator valve, dark theme" width="400"> |

A pellet stove as a zone: burning at power 3 of 5 (numbered buttons), its phases, the pellets left, the flue gas, the fan and the ignitions.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-stove.png" alt="pellet stove" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-stove-dark.png" alt="pellet stove, dark theme" width="400"> |

A wood stove with no integration (a flue probe and the room's sensor, `illustration: stove`, `chimney_sweep: "2026-01-30"`): the fire lit at 17:40 with a good draught, the room 3.2 °C warmer since, tonight's flue, the 10 fires of the last 7 days, the chimney sweep due in 41 days and *This season* folded; then unfolded (`expanded: [season]`), with the wood burnt (`wood_per_hour: 0.0125`, `wood_unit: stere`) and the last fires.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-fires.png" alt="wood stove fires" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-fires-dark.png" alt="wood stove fires, dark theme" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-fires-season.png" alt="wood stove season unfolded" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-fires-season-dark.png" alt="wood stove season unfolded, dark theme" width="400"> |

Underfloor heating: its floor temperature as a chip.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-floor.png" alt="underfloor heating" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-floor-dark.png" alt="underfloor heating, dark theme" width="400"> |

A towel rail on Boost, 30 min left.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-towel.png" alt="towel rail on boost" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-towel-dark.png" alt="towel rail on boost, dark theme" width="400"> |

A pellet boiler burning: its phases, the pellets left, its flow and return temperatures and the flue gas.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-pellet-boiler.png" alt="pellet boiler" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-pellet-boiler-dark.png" alt="pellet boiler, dark theme" width="400"> |

A gas boiler on OpenTherm: flow, return, the burner at 42 % and the water pressure.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-gas-boiler.png" alt="gas boiler" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-gas-boiler-dark.png" alt="gas boiler, dark theme" width="400"> |

An oil boiler: its tank at 48 % and its flow temperature.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-oil-boiler.png" alt="oil boiler" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-oil-boiler-dark.png" alt="oil boiler, dark theme" width="400"> |

The bathroom's towel radiator on pilot wire, with the room's temperature and humidity.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-pilot-wire.png" alt="pilot wire radiator" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-pilot-wire-dark.png" alt="pilot wire radiator, dark theme" width="400"> |

### Heating Mini Card

The overview of the zones (state, preset, alert, room temperature and target), and the mini card on one thermostat.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/mini-card.png" alt="mini card" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/mini-card-dark.png" alt="mini card, dark theme" width="380"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/mini-card-thermostat.png" alt="mini card on one thermostat" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/mini-card-thermostat-dark.png" alt="mini card on one thermostat, dark theme" width="380"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/mini-card-room.png" alt="a radiator in a bedroom, room_type: bedroom" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/mini-card-room-dark.png" alt="a radiator in a bedroom, room_type: bedroom, dark" width="400"> |

A click on a row unfolds the full card on that zone (here the bedroom).

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/mini-card-zoom.png" alt="mini card unfolded" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/mini-card-zoom-dark.png" alt="mini card unfolded, dark theme" width="400"> |

The bathroom's towel radiator with its energy today and its cost (`price: 0.2516`).

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/mini-card-energy.png" alt="mini card with the energy today" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/mini-card-energy-dark.png" alt="mini card with the energy today, dark theme" width="380"> |

### Heating Overview Card

The whole home floor by floor: the summary (one zone of four heating, average room temperature from the office, the coldest, to the bathroom, the warmest, average target), the open window and the pilot wire radiators per order, the quick actions and one tile per zone (the living room's pilot wire radiator and schedule on its tile).

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card.png" alt="overview card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-dark.png" alt="overview card, dark theme" width="400"> |

A quick action asks first, at the top of the card: the zones it sets, and those it cannot reach (here the office, turned off). The thermostats without a frost protection preset take *Away*, the pilot wire radiators their frost protection order.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-confirm.png" alt="quick action confirmation" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-confirm-dark.png" alt="quick action confirmation, dark theme" width="400"> |

Compact tiles without the quick actions, coldest zone first (`compact: true`, `show_actions: false`, `sort: temperature`): the bedroom's open window is a dot on its icon.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-compact.png" alt="compact overview" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-compact-dark.png" alt="compact overview, dark theme" width="380"> |

The pilot wire radiators' energy today with its cost (`price: 0.2516`): the whole home's in the summary, each zone's on its tile.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-energy.png" alt="overview with the energy today" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-energy-dark.png" alt="overview with the energy today, dark theme" width="400"> |

A tap on a zone unfolds its full card under its row, the other tiles staying in place. Three zones here, without the picture of the header (`illustration: false`): neither summary nor floors, and the zone that heats on a row of its own.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-open.png" alt="overview, a zone unfolded" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-open-dark.png" alt="overview, a zone unfolded, dark theme" width="400"> |

A single zone gets a header of its own, with its target.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-single.png" alt="overview of a single zone" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-single-dark.png" alt="overview of a single zone, dark theme" width="400"> |

### Narrow cards

The full card at 6 columns of a narrow Sections view (238 px): the tabs scroll, the segments not selected keep their icon only. The mini card at 6 columns of a phone (170 px): the status pill keeps its dot, the rows drop their icon.

| Full card | Mini card |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-narrow.png" alt="narrow card" width="240"> <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-narrow-dark.png" alt="narrow card, dark theme" width="240"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/mini-card-narrow.png" alt="narrow mini card" width="180"> <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/mini-card-narrow-dark.png" alt="narrow mini card, dark theme" width="180"> |

The overview at 6 columns of a narrow Sections view (238 px): the summary keeps one row without its icons, the quick actions keep their icon, one tile per row.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-narrow.png" alt="narrow overview" width="240"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/overview-card-narrow-dark.png" alt="narrow overview, dark theme" width="240"> |

The *Pilot wire* section of the narrow full card: the radiator's power and its energy today, without *today*.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-narrow-energy.png" alt="narrow card with the energy today" width="240"> | <img src="https://raw.githubusercontent.com/juju35/ha-heating-card/main/screenshots/card-narrow-energy-dark.png" alt="narrow card with the energy today, dark theme" width="240"> |

## How it works

### Zones

Without `zones`, the cards take every heating thermostat (a `climate` entity with a heating mode and no cooling, drying or fan-only mode) and every pilot wire `select` of the instance (except the selects of an air conditioner's or a fan's device), hidden entities left out, and group them by area, in the order of the area registry: an area's first thermostat, all its pilot wire radiators and its schedule helper make one zone; a zone without thermostat takes the area's temperature and humidity sensors. A second thermostat in an area (named after its device), and entities without an area, get a zone of their own.

### Thermostats

The other devices of a zone are the devices of the thermostat's integration in its area that have no climate entity of their own: any of them with tado° (a zone's radiator valves and wall thermostat), only those named as a valve or a thermostat with another integration. Their battery binary sensors (on = low), battery levels (15 % or less) and connectivity sensors (off = offline) are watched, and a device whose entities are all unavailable is offline.

The sensors of a thermostat's device are found through the entity registry, by translation key, entity id (English, French, German and Spanish) or device class: room and outdoor temperature, humidity, power, valve opening, open-window detection and battery. A thermostat heats when its `hvac_action` says so (`heating`, `preheating`), or, without `hvac_action`, while its valve is open. The power button turns the thermostat off with `climate.set_hvac_mode` (`climate.turn_off` when it has no off mode) and back on with `set_hvac_mode` in the mode it had before the card turned it off (else *Heat*, *Auto*, then *Heat/Cool*), which every thermostat takes, unlike `climate.turn_on`. A target change is shown at once, sent 0.9 s after the last tap, and kept on screen until the entity reports it (10 s at most); a target still waiting when the card is removed is sent right away.

### Stoves

A thermostat is drawn as a stove when its integration, device or name says so (Palazzetti, Fumis, Edilkamin, MCZ Maestro, Rika Firenet, Duepi EVO, Ecoforest, Extraflame, Micronova Agua IOT, Klover; *stove*, *poêle*, *pellet*, *Ofen*, *estufa*, *stufa*…), or with `illustration: stove`. On its device the card reads: its status (a text sensor, else the entity's `burner_status`), mapped in any language to *Off*, *Ignition*, *Burning*, *Cooling down*, *Standby* or *Alarm*; its power level (a `number`, set with `number.set_value`; else the `power_level` attribute, shown only); the pellets (a sensor in %, or in kg shown as a tile; a reserve `binary_sensor`); the flue gas temperature (a *flame temperature* sensor, else the `flu_gas_temp` attribute); the room fan (a `number`, `fan` or `select`, else the fan-only `climate` entities of its device, one per duct, set as buttons with `climate.set_fan_mode`); an alarm sensor (any state but *none*); the ignitions counted. A stove heats when its `hvac_action` says so, else while it burns or ignites. Ecoforest stoves have no `climate` entity: give the zone its sensors with `temperature` and `entities`. The section is folded with `collapsed: [stove]`.

### Fires

A stove or a fireplace with a flue sensor (the stove's *flue gas* sensor, or `entities: { flue_gas: … }`) shows its fires. A wood stove or an open fireplace with no integration is a zone of its sensors drawn as a stove:

```yaml
type: custom:heating-card
zones:
  - name: Wood stove
    illustration: stove
    temperature: sensor.den_temperature
    entities:
      flue_gas: sensor.stove_flue_temperature
chimney_sweep: input_datetime.chimney_sweep
```

A fire burns while the flue is above `fire_lit` (60 °C; 140 °F for a sensor in °F), else from the stove's state when its flue is unknown; it burns and heats the zone (*Burning*, *Fire lit · 2 h 14* under its name). The card reads the recorder's statistics of the flue (and of the room): the 5-minute means and maxima of the last 7 days (the recorder keeps them 10 days) for tonight's curve, the week's fires and each fire's loads (the times the flue rose over `reload_below` again), and the hourly maxima since 1 September for the season's older fires. The times are Home Assistant's (its time zone, 12 or 24 hours as its profile says). The chimney sweep is due `sweep_every` months (12) after `chimney_sweep`; the bar is the time gone since. *This season* is folded at first whatever `collapsed` lists, so existing configurations keep it folded; `expanded: [season]` shows it unfolded (a click on its title folds or unfolds it too).

### Boilers, underfloor heating and towel rails

A thermostat is drawn as a **boiler** when its integration, device or name says so: a **pellet boiler** for ÖkoFEN, Hargassner, Fröling, KWB, ETA, Windhager or a *pellet boiler* / *chaudière à granulés* / *Pelletkessel*; an **oil boiler** for *oil*, *fioul*, *Heizöl*, *gasóleo*, *diesel* (Webasto, Eberspächer); a **gas boiler** for OpenTherm Gateway, ebusd, EMS-ESP, ViCare, myVAILLANT, Buderus, Nefit, Remeha, Saunier Duval, Frisquet… or a *boiler* / *chaudière* / *Kessel* / *caldera*. Or set `illustration: pellet_boiler`, `gas_boiler` or `oil_boiler`. On its device the card reads: the flow and return water temperatures (else the `flow_temperature` / `return_temperature` attributes), the burner's modulation (else the `relative_modulation_level` attribute) and flame (`binary_sensor`), the water pressure (in bar: *Low pressure* under 0.8), the fuel left in an oil tank (in %: *Low fuel* at 15 % or below; in litres, a tile) and an alarm. A boiler heats when its `hvac_action` says so, else while its burner fires. A pellet boiler also reads a stove's status and pellets, and shows its phases as a stove does. The *Boiler* section is folded with `collapsed: [boiler]` (`collapsed: [stove]` for a pellet boiler).

**Underfloor heating** is found from *underfloor*, *floor heating*, *plancher*, *Fußboden*, *suelo radiante*, Danfoss Icon, Heatmiser, Uponor… (or `illustration: floor`); its floor probe (a `floor_temperature` sensor of its device, else the `floor_temperature` attribute) is a chip. A **towel rail** is found from *towel*, *sèche-serviettes*, *Handtuch*, *toallero*… (or `illustration: towel`); on *Boost*, the time left (`boost_remaining_time`, `boost_remaining` or `boost_time_left` attribute, in minutes) follows its state. A towel rail on pilot wire keeps its orders.

### Pilot wire

A `select` is a pilot wire radiator when at least three of its options are pilot wire orders. A button calls `select.select_option` with the select's own spelling of the order. A `switch` relay offers the two orders of `switch_on` and `switch_off` and calls `switch.turn_on` / `turn_off`.

A radiator's energy today comes from the recorder's long-term statistics of its meter (so a meter with a `state_class`, `total` or `total_increasing`): `recorder/statistic_during_period` over the calendar day (`calendar: { period: day }`, the change in kWh), which adds up the hourly statistics since midnight and the 5-minute ones of the hour going on, so it stops at the last 5-minute statistic compiled. What the meter counted since then (its state now less its state at the end of that statistic, from `recorder/statistics_during_period`) is added, so the value follows the meter live. Both are fetched again every 5 minutes, and after midnight. A meter without statistics (a new one, or one the recorder leaves out) shows nothing.

### Overview

The overview takes the same zones as the other cards (found by area, or `zones`), less `exclude`, plus `include`, kept by `areas` / `floors` and their exclusions, and groups them by the floor of their area (`hass.floors`, Home Assistant 2024.4 or later). A zone heats as on the other cards (`hvac_action`, else its valve); the averages take every zone with a room temperature, and the thermostats that are on with a single target.

A quick action sets every zone it can reach, once confirmed:

| Quick action | Thermostat (on) | Pilot wire radiator |
|---|---|---|
| `comfort` | Preset *comfort*, else *home*, else *none* (manual) | Comfort |
| `eco` | Preset *eco* | Eco |
| `frost` | Configured `frost_preset`, or by default *frost protection* then *away* | Frost protection |
| `away` | Preset *away*, else *frost protection*, else *eco* | Frost protection, else eco |
| `off` | Turned off (`set_hvac_mode: off`, else `climate.turn_off`) | Off |

A thermostat turned off or offline is left as it is (only `off` reaches it, as already off), and so is a device without such a preset or order: the confirmation lists the zones left out. A quick action every zone it reaches has already taken shows as pressed.

### Schedules

The week is read once per state change of the schedule with `schedule.get_schedule`, else with the list of the schedule helpers created in the UI (matched by unique id or name), and shared by every card of the page. The "now" line moves every minute.

A [Scheduler component](https://github.com/nielsfaber/scheduler-component) schedule (`switch.schedule_*`, the one of [scheduler-card](https://github.com/nielsfaber/scheduler-card)) is read from its attributes, nothing to fetch: its days (`daily`, `mon`…`sun`, or `workday` / `weekend` from the [Workday](https://www.home-assistant.io/integrations/workday/) sensor's days, Monday to Friday without it), its slots and their actions. A start alone lasts until the next trigger: the next start of the day, and for the last one of the day, the first start of the next day the schedule runs (through the days it does not run); a slot over midnight ends on the next day; times relative to sunrise or sunset use today's `sun.sun`. Slots that turn the heating off (`turn_off`, `hvac_mode: off`, the pilot wire order *off*) are left out; the others are shaded by the temperature they set, the warmest strongest, or by their preset or pilot wire order (*Comfort* strongest, *Eco* lighter, *Frost protection* and *Away* lightest), named in their tooltip. The state reads *On until …* while a slot runs, *Off until …* between slots, and *Disabled* when the schedule is switched off. In automatic zones (thermostats and radiators without an area included), a zone without a schedule helper takes the Scheduler schedule whose entities include its thermostat or one of its pilot wire radiators; when several do, the one enabled at the time is shown.

```yaml
type: custom:heating-card
zones:
  - entity: climate.living_room
    schedule: switch.schedule_living_room
```

[Schedule Creator](https://github.com/arozoire/schedule_creator) keeps a plan sensor per device it schedules (`sensor.schedule_creator_plan_climate_living_room`): the current week is read from its attributes, nothing to fetch, with its enabled schedules in the active profiles. Slots that turn the heating off are left out; the others are shaded by their temperature or their pilot wire order. A slot whose condition is not met reads *Off*. A Pro action `set_hvac_mode` reaches the plan sensor without its mode, so a slot that turns the heating off that way is drawn as heating: choose *Off* in the action's buttons instead.

[ha-chauffage](https://github.com/armellarcier/ha-chauffage) gives the thermostat's week in the active schedule with its `chauffage.get_week` action, asked for through the thermostat's *Planned preset* sensor: at each change of slot or of active schedule, and every five minutes while the card shows it, so a week edited in Chauffage follows shortly. Slots are shaded by their preset (*Comfort* strongest, *Eco* lighter, *Frost protection* lightest).

In automatic zones, both are found by themselves from the zone's thermostat (Schedule Creator: from its pilot wire radiators too). Otherwise:

```yaml
type: custom:heating-card
zones:
  - entity: climate.living_room
    schedule: sensor.schedule_creator_plan_climate_living_room
  - entity: climate.bedroom
    schedule: sensor.bedroom_planned_preset
```

## Development

```bash
npm install
npm run build        # bundles src/heating-card.js into dist/heating-card.js and its dist/heating-card.i18n.<lang>.js translations
npm run check        # builds and checks the card (run in CI)
npm test             # unit tests (and, with Playwright and Chromium installed, the layout tests)
npm run screenshots  # renders the cards (and one GIF per animated state, needs ffmpeg) with mock data into screenshots/
```

The source is split into ES modules under `src/` (entry `src/index.js`); `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built files to the release, which is where the Marketplace installs it from. Screenshots are compared pixel by pixel with the committed ones, exactly: the **Screenshots** workflow commits them on the pull request's branch only when they change.

### Releasing

1. Bump `version` in `package.json` (and `package-lock.json`, with `npm install`)
2. Add a `## <version>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-heating-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog section as notes, and attaches `heating-card.js` and its translation files

## Translations

The cards auto-detect the language from your Home Assistant settings. Currently supported:

| Language | Code |
|---|---|
| English | `en` |
| Français | `fr` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (European; also used for `pt-BR`) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## Credits

The thermostat illustrations and the thermostat logic come from [ha-climate-air-card](https://github.com/juju35/ha-climate-air-card). Icons from [Material Design Icons](https://pictogrammers.com/library/mdi/) (Apache License 2.0). Netatmo, tado°, Heatzy, Nodon and Legrand are trademarks of their respective owners; this project is not affiliated with them.

## License

[MIT](https://github.com/juju35/ha-heating-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
