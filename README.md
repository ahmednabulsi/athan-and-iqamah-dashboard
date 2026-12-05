# athan-and-iqamah-dashboard

The prayer-times dashboard behind [Athan & Iqamah](https://getathan.com) — a full-screen
board for a TV or wall-mounted display in a masjid, showing adhan and iqamah times, a
countdown to the next prayer, Jumu'ah sessions, and events.

It is a Vue 3 single-page app built with Vite. A display loads it in a browser or a
WebView and configures itself entirely from URL parameters, so one build serves every
mosque and every layout.

## Running it

```bash
npm install
npm run dev
```

Then open a URL with at least a mosque and a layout. This one works as-is:

```
http://localhost:5173/tv.html?mosque=https%3A%2F%2Fgetathan.com%2Fapi%2Fprayers.php%3Fid%3DE5Av2wAX&name=Masjid%20Al-Noor&bg=layout-9
```

`mosque` is a URL-encoded prayer-times endpoint; `name` is the label shown on the board.
Any mosque id from `https://getathan.com/api/mosques.php` works in place of `E5Av2wAX`.

A mosque with no scraped feed can be driven by calculation instead: pass `lat`, `lng`
and `calc_method` (`MWL` by default) and the board computes the times itself. `mid` is
the bare mosque id, which the board uses to fetch that masjid's events.

### Layouts

Swap `bg=` to try each one:

| `bg=` | Layout |
|---|---|
| `layout-1` | Heritage Panel |
| `layout-3` | Classic Ivory |
| `layout-4` | Modern Tiles |
| `layout-5` | Portrait Board |
| `layout-7` | Spotlight Cards |
| `layout-8` | Photo Sidebar |
| `layout-9` | Wide Schedule |
| `layout-10` | Calligraphy Gallery |
| `layout-11` | Prayer Frame |
| `layout-12` | Iqamah Board, a letter board of iqamah times in the mosque's own wording |
| `layout-13` | Salah Stars, a prayer tracker for children: the five prayers along the sun's path |
| `layout-14` | Salah Stars "Toon Town": the same tracker drawn as a cartoon |
| `layout-15` | Salah Stars "Star Cards": the same tracker as five prayer cards |

### Useful parameters

| Parameter | Values | Effect |
|---|---|---|
| `time_format` | `12`, `24` | Clock format |
| `lang` | `en`, `ar` | Board language; `ar` switches to the Arabic layout |
| `dark_mode` | `auto`, `on`, `off` | Night mode |
| `dark_start` | `maghrib_iqamah`, `maghrib_azaan`, `isha_azaan`, `isha_iqamah`, `sunset` | When night begins. Default `maghrib_iqamah` |
| `dark_end` | `sunrise`, `fajr_azaan`, `fajr_iqamah` | When it ends. Default `sunrise`, not Fajr — the hall is still dark through the Fajr prayer |
| `dark_start_offset`, `dark_end_offset` | minutes | Shift either edge of the night window |
| `dark_brightness` | `0.3`…`1` | How far the board dims at night. Default `0.55` |
| `hijri_offset` | `-2`…`2` | Shifts the Hijri date by days |
| `show_seconds`, `show_hijri`, `show_sunrise`, `show_mosque` | `true`, `false` | Show or hide each element |
| `countdown_sunrise` | `true`, `false` | Also count down to sunrise. Off by default: sunrise is not a prayer, so it gets a countdown but never an adhan screen |
| `prayer_alerts` | `true`, `false` | Whether the adhan plays at all |
| `azkar_sabah` | `on` | Play Azkar Al-Sabah once a day around sunrise. Off unless asked: it is ~12 minutes of audio |
| `azkar_sabah_at` | minutes | Minutes *before* sunrise to start it; `0` means at sunrise. Default `15` |
| `azkar_masaa` | `on` | Play Azkar Al-Masaa once a day in the afternoon. Same opt-in rule |
| `azkar_masaa_at` | `asr30`, `maghrib30` | 30 min after the Asr adhan, or 30 min before the Maghrib adhan. Default `asr30` |
| `focus_interval` | seconds | How long each screen holds before the board alternates; `0` pins one screen |
| `countdown_for` | `athan`, `iqamah`, `both` | Which times get a full-screen countdown. Default `athan` |
| `countdown_lead` | minutes, or `off` | How long before the time the countdown takes the screen. Default `1` |
| `events_card` | `on`, `off` | The week's events card in the rotation |
| `events_after` | minutes | How long after an athan the events screen may show, filling the gap before its iqamah. Default `10`; `0` turns it off |
| `events_venue` | text | Show only events at this venue — two masjids sharing one feed are separated by it |
| `adhan` | e.g. `adhan-egypt` | Which muezzin plays |
| `<prayer>_trigger` | `off`, `azaan`, `iqamah` | When each prayer sounds (`fajr`, `dhuhr`, `asr`, `maghrib`, `isha`) |
| `<prayer>_offset` | minutes | Minutes *before* iqamah, when the trigger is `iqamah` |
| `<prayer>_azaan_offset` | minutes | Minutes *after* the adhan, when the trigger is `azaan` |
| `quiet_hours`, `quiet_from`, `quiet_to` | `true`/`false`, `HH:MM` | Never play the adhan inside this window; wraps midnight |
| `debug` | `1` | Shows the debug toolbar, including a settable clock |

Each layout also takes its own colour and size parameters, prefixed by layout
(`l4_accent`, `l9_tile_color`, `l11_adhan_scale`, and so on). The full set and the
layouts' theme presets live in `tv-settings.json`, which the board fetches at runtime.

### Iqamah Board (`layout-12`)

The board's rows come from a board document saved with the mosque
(`board.php?id=<mosque id>`, found from the `mosque` feed URL). Without one it shows
the five iqamah times from the feed.

| Parameter | Values | Effect |
|---|---|---|
| `l12_board_url` | URL | Read the board document from here instead |
| `l12_board` | base64url JSON | An inline board document; how the setup wizard previews a draft |
| `l12_lang` | `en`, `ar` | Board language |
| `l12_theme` | `letterboard`, `light` | Default `letterboard` |
| `l12_text_case` | `upper`, `normal` | Default `upper`; the board document's own setting wins |
| `l12_accent`, `l12_title_color`, `l12_label_color`, `l12_time_color`, `l12_warn` | hex colour | Defaults `#f4e4b8`, `#ffffff`, `#f2efe6`, `#f2efe6`, `#e8402a` |
| `l12_scale`, `l12_title_scale`, `l12_label_scale`, `l12_time_scale` | number | Size multipliers. Default `1` |
| `l12_pad_top`, `l12_pad_left`, `l12_pad_right` | percent | Insets for a frame behind a bezel. Defaults `0`, `4`, `4` |
| `l12_countdown_lead` | minutes | Iqamah countdown length; `0` turns it off. Default `1` |
| `l12_silence_hold` | minutes | How long "Please silence your phone" holds. Default `1` |
| `l12_drift` | pixels | Slow burn-in drift; `0` turns it off. Default `1` |
| `l12_bg_image`, `l12_bg_dim` | URL, `0`…`100` | Optional photo behind the board, and how far it is dimmed. Default dim `65` |
| `l12_rotation` | `true` | Let the events and Jumu'ah slides rotate in. Off by default |
| `l12_frame_token` | token | Pairs the screen for editing; moved to localStorage and removed from the URL at once |
| `l12_can_pair` | `true` | Set by the Android TV app, which can pair the screen itself |
| `l12_turn` | `0deg`, `90deg`, `270deg` | Draw the board turned, for a TV hung on its side. Default `0deg` |

A paired screen can edit iqamah times, prayer names and Jumu'ah with the mosque's
6-digit PIN. The editor works on every layout, not only the board. Names and Jumu'ah
are saved in the mosque's board document, and every layout shows them: a renamed
prayer replaces the layout's own name in every language, and the mosque's Jumu'ah list
replaces the scraper feed's.

### Salah Stars (`layout-13`)

| Parameter | Values | Effect |
|---|---|---|
| `l13_lang` | `en`, `ar` | Language |
| `l13_name` | text | The child's name, for the greeting |
| `l13_rakah` | `true`, `false` | Show the rak'ah count rather than the iqamah time. Default `true` |
| `l13_sound` | `true`, `false` | Tap and celebration chimes. Default `true` |
| `l13_dua_seconds` | seconds | How often the reminder line changes; `0` keeps the first one. Default `20` |

Layouts 14 and 15 take the same parameters with their own prefix (`l14_lang`,
`l15_name`, and so on). Layout 15 also takes `l15_ground`, a hex colour for the page
background (default `#131A35`). All three layouts share the child's stars, so changing
the look keeps them.

`debug=1` is the quickest way to test prayer transitions — it lets you move the clock
rather than waiting for a real adhan.

## Two things to expect in local development

**Themes and image backgrounds will be empty.** The board fetches `tv-settings.json`
from `tv.getathan.com`, which sends no CORS header for `localhost`, so the request fails
and the app falls back to its built-in defaults. Layouts still render; only the
server-driven lists (themes, image backgrounds, adhan list) are missing. In production
the file is same-origin, so this never happens there. Run a local proxy, or drop a copy
of the file alongside the app, if you need them.

**A font 404s.** `vite.config.js` serves static files from a sibling `public/` directory
that belongs to the larger project this is extracted from, so the Roboto file is not
here and the browser substitutes a fallback. The same assumption means `npm run build`
writes to `../public/prayer-dash`, *outside* this repository.

## A note on the build target

The build targets `chrome79`, which is lower than Vite's default. Cheap Android photo
frames ship an un-updatable system WebView — the Rockchip panels this runs on are on
Chromium 83 — and anything newer leaves syntax in Vue's runtime that those engines
cannot parse. That is a parse error, so the whole bundle dies and the board renders
black. CSS is lowered with Lightning CSS for the same reason. Read the comments in
`vite.config.js` before raising either.

## Running it on a photo frame

[`frame-setup/`](frame-setup/) turns a cheap onn. digital photo frame into a prayer
display: enable ADB in Frameo, plug in a USB cable, run one script. Nothing is flashed
and nothing needs root, and a single `--undo` puts the frame back to a photo frame. See
its [README](frame-setup/README.md).

## The setup wizard

[`setup-app/`](setup-app/) is a second app in this repository: the phone-sized wizard an
installer uses to configure a display — masjid, layout, adhan, night mode. It is served
by the display itself over the LAN rather than deployed to the web, and has its own
[README](setup-app/README.md).

## License

This project is licensed under the PolyForm Noncommercial License 1.0.0. You are welcome
to explore, modify, and contribute to this project for noncommercial purposes. Commercial
use, including incorporating the software into paid products or commercial services, is
not permitted without prior written permission from the copyright holder.

See [LICENSE](LICENSE) for the full text.
