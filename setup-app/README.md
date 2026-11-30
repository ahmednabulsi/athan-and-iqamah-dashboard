# setup-app — the display's setup wizard

A phone-sized Vue 3 wizard for configuring a prayer display: pick the masjid, then
step through layout, adhan, night mode and the rest. It is what the installer opens
on their phone after hanging a frame on the wall.

Unlike the board in this repository's root, this page is **not deployed to the web**.
It is served by the display itself, over the LAN, by an embedded HTTP server
(`SetupHttpServer.kt`) in the Android app — so it has to work on a phone that has
joined the frame's network and may have no route to the internet at all. That also
means there is no legacy-WebView target to hit: the audience is the installer's own
current iOS Safari or Android Chrome.

## Running it

```bash
npm install
npm run dev
```

Then open `http://localhost:5174/`. There is no frame on your LAN and no Kotlin
server, so `dev/mockApi.js` stands in for one: a Vite dev-server plugin answering the
same `/api/*` routes with fixed data (three mosques, a full wizard definition). It
runs only under `npm run dev` and is never part of a production build.

**Layout previews will 404 in local development.** The mock serves them off disk from
`../../public/prayer-dash/assets`, a directory that belongs to the larger project this
is extracted from and is not in this repository. On a real frame they are proxied from
`tv.getathan.com`. Everything else in the wizard works.

## How it talks to the display

| Route | Purpose |
|---|---|
| `GET /api/device` | Name, model, app version, whether a token is required |
| `GET /api/status` | Whether the display is configured and the wizard already finished |
| `GET /api/config/wizard` | The wizard definition — steps, fields, options, defaults |
| `GET /api/mosques?q=` | Masjid search |
| `POST /api/mosque` | Select one |
| `POST /api/config` | Apply settings from a step |
| `POST /api/adhan/preview` | Play an adhan on the display so the installer can hear it; `{stop: true}` stops it |
| `POST /api/wizard/complete` | Mark setup finished |

Every request carries the setup token as an `X-Setup-Token` header. The token arrives
in the page's query string — the display prints the URL — and `src/api.js` moves it to
a header, because a phone's "Share" or "copy link" readily drops a query string.

The wizard is **server-defined**: steps, fields and options all come from
`/api/config/wizard`, so the display's own Kotlin schema decides what is asked, and
this app renders whatever it is handed. `WizardStep.vue` and `FieldControl.vue` are
the generic renderers; only the masjid step is hand-written, because it gates
everything after it.

## Building

```bash
npm run build
```

Writes to `../public/setup-app` — *outside* this repository, where the Android build
picks it up and packages it into the app's assets. Paths are relative (`base: './'`),
so the bundle works at whatever path the frame serves it from.

## A note on references

Comments here point at Kotlin files (`SetupHttpServer.kt`, `SetupConfigSchema.kt`,
`OnboardingActivity.kt`) and a design doc that live in the private Android repository,
not here. They are left as-is so this copy stays byte-identical to its source; read
them as background on the contract, not as paths you can open.

## License

PolyForm Noncommercial License 1.0.0 — see [../LICENSE](../LICENSE).
