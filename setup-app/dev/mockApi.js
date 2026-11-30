import { createReadStream, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Dev-only mock of SetupHttpServer.kt's /api/* routes, so this app can be built and
// reviewed in a normal browser (`npm run dev`) without a physical frame on the LAN -
// see docs/onboarding-wizard-and-setup-vue-plan.md §4.5. Never bundled into the
// production build: configureServer only runs under the Vite dev server.

const MOSQUES = [
  { id: 'mca-santa-clara', name: 'Masjid Al-Noor (MCA)', prayerUrl: 'https://tv.getathan.com/x/mca', place: 'Santa Clara, CA', address: '3415 Kifer Rd' },
  { id: 'hamza-koln', name: '--Masjid Hamza Köln-- مسجد حمزة - Köln', prayerUrl: 'https://tv.getathan.com/x/hamza', place: 'Cologne, DE', address: 'Bergisch Gladbacher Str. 4' },
  { id: 'teesdale-10', name: '10 Teesdale Masallah', prayerUrl: 'https://tv.getathan.com/x/t10', place: 'Toronto, ON', address: '10 Teesdale Pl' }
]

// The same shape SetupConfigSchema.kt emits for a layout option: the preview is the
// frame's own proxy URL (already carrying a query string, which FieldControl.vue
// appends &token= to), not the upstream image - and the real previews are browser
// screenshots whose aspect ratios all differ from each other (1.49 to 1.85), which
// is exactly the thing the Theme step's preview box has to cope with. Served below
// from portal/public/prayer-dash/assets, so dev sees what the frame serves.
const LAYOUTS = [
  ['layout-9', 'Wide Schedule'], ['layout-1', 'Heritage Panel'],
  ['layout-3', 'Classic Ivory'], ['layout-4', 'Modern Tiles'],
  ['layout-5', 'Portrait Board'], ['layout-7', 'Spotlight Cards'],
  ['layout-8', 'Photo Sidebar']
].map(([value, label]) => ({ value, label, preview: `/layout-preview?key=${value}` }))

// CustomizationSchema.THEME_PRESETS verbatim, reduced to the four swatch roles
// SetupConfigSchema.kt publishes: sidebarBg, background, surface, accent. Worth
// carrying all sixteen - the hard ones for the swatch to render are the presets
// whose background and surface are both near-white, which is most of them.
const PRESETS = [
  ['Light',     '#FFFFFF', '#F9FAFB', '#FFFFFF', '#2563EB'],
  ['Dark',      '#111827', '#030712', '#1F2937', '#3B82F6'],
  ['Slate',     '#334155', '#F8FAFC', '#FFFFFF', '#475569'],
  ['Sky',       '#0284C7', '#F0F9FF', '#FFFFFF', '#0284C7'],
  ['Emerald',   '#047857', '#ECFDF5', '#FFFFFF', '#047857'],
  ['Rose',      '#E11D48', '#FFF1F2', '#FFFFFF', '#E11D48'],
  ['Coral',     '#F97316', '#FFF7ED', '#FFFFFF', '#F97316'],
  ['Coffee',    '#6F4E37', '#F8F5F2', '#FFFFFF', '#A16207'],
  ['Charcoal',  '#23272F', '#18181B', '#27272A', '#71717A'],
  ['Ottoman',   '#0F172A', '#F8F5EE', '#FFFFFF', '#D4AF37'],
  ['Medina',    '#14532D', '#F6FFF8', '#FFFFFF', '#D4AF37'],
  ['Kaaba',     '#000000', '#111111', '#1A1A1A', '#D4AF37'],
  ['Andalusia', '#7C2D12', '#FFF7ED', '#FFFFFF', '#D97706'],
  ['Mamluk',    '#1E3A5F', '#F8FAFC', '#FFFFFF', '#C2A67F'],
  ['Teal',      '#0F766E', '#F0FDFA', '#FFFFFF', '#14B8A6'],
  ['Bronze',    '#0F0F1A', '#0F0F1A', '#111111', '#CD7F32']
].map(([name, sidebarBg, background, surface, accent]) => ({
  value: name, label: name, preview: `${sidebarBg},${background},${surface},${accent}`
}))

const WIZARD = {
  steps: [
    {
      id: 'adhan', label: 'Adhan',
      fields: [
        { key: 'adhan_key', label: 'Adhan', kind: 'ENUM', step: 'adhan', options: [
          { value: 'adhan-egypt', label: 'Adhan Egypt' },
          { value: 'adhan-makkah', label: 'Adhan Mecca' },
          { value: 'minshawi', label: 'Minshawi' }
        ] },
        { key: 'fajr_adhan_key', label: 'Fajr adhan', kind: 'ENUM', step: 'adhan', options: [
          { value: 'fajir', label: 'Fajir Athan' },
          { value: 'fajr-alafasy', label: 'Fajr - Mishary Al-Afasy (Kuwait)' }
        ] }
      ]
    },
    {
      id: 'alerts', label: 'Prayer alerts',
      fields: [
        { key: 'prayer_alerts_enabled', label: 'Play the adhan on this display', kind: 'BOOLEAN', step: 'alerts' },
        ...['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map((label) => ({
          key: `trigger_${label.toLowerCase()}`, label: `${label} plays at`, kind: 'ENUM', step: 'alerts',
          options: [
            { value: 'off', label: 'Adhan off' },
            { value: 'azaan', label: 'Adhan time' },
            { value: 'iqamah', label: 'Iqamah time' }
          ]
        }))
      ]
    },
    {
      id: 'theme', label: 'Theme',
      fields: [
        { key: 'background', label: 'Layout', kind: 'ENUM_CARDS', step: 'theme', options: LAYOUTS },
        { key: '__theme_preset', label: 'Theme preset', kind: 'THEME', step: 'theme', options: PRESETS }
      ]
    },
    {
      id: 'azkar', label: 'Azkar',
      fields: [
        { key: 'l9_azkar_sabah', label: 'Azkar Al-Sabah', kind: 'ENUM', step: 'azkar', options: [
          { value: 'off', label: 'Off' }, { value: 'on', label: 'On' }
        ] },
        { key: 'l9_azkar_sabah_at', label: 'Azkar Al-Sabah Time', kind: 'ENUM', step: 'azkar', options: [
          { value: '15', label: '15 min before sunrise' }, { value: '0', label: 'At sunrise' }
        ] },
        { key: 'l9_azkar_masaa', label: 'Azkar Al-Masaa', kind: 'ENUM', step: 'azkar', options: [
          { value: 'off', label: 'Off' }, { value: 'on', label: 'On' }
        ] },
        { key: 'l9_azkar_masaa_at', label: 'Azkar Al-Masaa Time', kind: 'ENUM', step: 'azkar', options: [
          { value: 'asr30', label: '30 min after Asr' }, { value: 'maghrib30', label: '30 min before Maghrib' }
        ] }
      ]
    }
  ],
  values: {
    adhan_key: 'adhan-egypt', fajr_adhan_key: 'fajir', prayer_alerts_enabled: true,
    trigger_fajr: 'azaan', trigger_dhuhr: 'azaan', trigger_asr: 'azaan',
    trigger_maghrib: 'azaan', trigger_isha: 'azaan',
    background: 'layout-9', __theme_preset: '',
    l9_azkar_sabah: 'off', l9_azkar_sabah_at: '15', l9_azkar_masaa: 'off', l9_azkar_masaa_at: 'asr30'
  }
}

let selectedMosque = 'Not set'
let wizardComplete = false

function json(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = ''
    req.on('data', (c) => { data += c })
    req.on('end', () => resolve(data))
  })
}

export function mockApi() {
  return {
    name: 'mock-setup-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost')
        const path = url.pathname

        // The frame proxies these from tv.getathan.com; here they come straight off
        // disk, the same files that get deployed there.
        if (path === '/layout-preview') {
          const key = url.searchParams.get('key') || ''
          if (!/^[a-z0-9-]+$/.test(key)) { res.statusCode = 404; return res.end() }
          const file = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/prayer-dash/assets', `${key}.png`)
          if (!existsSync(file)) { res.statusCode = 404; return res.end() }
          res.setHeader('Content-Type', 'image/png')
          return createReadStream(file).pipe(res)
        }

        if (path === '/api/status') return json(res, 200, { configured: selectedMosque !== 'Not set', wizardComplete, tokenPersistent: true })
        if (path === '/api/device') return json(res, 200, { name: 'Athan & Iqamah', model: 'Mock Frame', appVersion: '1.5.8', requiresToken: true })
        if (path === '/api/config/wizard') return json(res, 200, WIZARD)
        if (path === '/api/mosques') {
          const q = (url.searchParams.get('q') || '').trim().toLowerCase()
          const results = q.length < 2 ? [] : MOSQUES.filter((m) =>
            m.name.toLowerCase().includes(q) || m.place.toLowerCase().includes(q))
          return json(res, 200, { results, selected: selectedMosque })
        }
        if (path === '/api/mosque' && req.method === 'POST') {
          const body = JSON.parse((await readBody(req)) || '{}')
          selectedMosque = body.name || selectedMosque
          return json(res, 200, { ok: true, selected: selectedMosque })
        }
        if (path === '/api/config' && req.method === 'POST') {
          await readBody(req)
          return json(res, 200, { ok: true, applied: [] })
        }
        if (path === '/api/wizard/complete' && req.method === 'POST') {
          await readBody(req)
          wizardComplete = true
          return json(res, 200, { ok: true })
        }
        if (path === '/api/adhan/preview' && req.method === 'POST') {
          await readBody(req)
          return json(res, 200, { ok: true })
        }
        next()
      })
    }
  }
}
