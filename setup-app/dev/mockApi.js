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
        ...['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].flatMap((label) => {
          const k = label.toLowerCase()
          return [
            { key: `trigger_${k}`, label: `${label} plays at`, kind: 'ENUM', step: 'alerts',
              options: [
                { value: 'off', label: 'Adhan off' },
                { value: 'azaan', label: 'Adhan time' },
                { value: 'iqamah', label: 'Iqamah time' }
              ] },
            // The offsets are wizard fields too now, shown under the trigger that
            // asks for them - see SetupConfigSchema.kt.
            { key: `azaan_offset_${k}`, label: `${label} adhan delay`, kind: 'ENUM', step: 'alerts',
              visibleWhen: { key: `trigger_${k}`, values: ['azaan'] },
              options: [{ value: '0', label: 'At adhan time' }, { value: '5', label: '5 min after' }] },
            { key: `offset_${k}`, label: `${label} iqamah offset`, kind: 'ENUM', step: 'alerts',
              visibleWhen: { key: `trigger_${k}`, values: ['iqamah'] },
              options: [{ value: '5', label: '5 min before' }, { value: '10', label: '10 min before' }] }
          ]
        })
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
        { key: 'l9_azkar_sabah', label: 'Azkar Al-Sabah', kind: 'ENUM', step: 'azkar', wizardDefault: 'on', options: [
          { value: 'off', label: 'Off' }, { value: 'on', label: 'On' }
        ] },
        { key: 'l9_azkar_sabah_at', label: 'Azkar Al-Sabah Time', kind: 'ENUM', step: 'azkar',
          visibleWhen: { key: 'l9_azkar_sabah', values: ['on'] }, options: [
          { value: '15', label: '15 min before sunrise' }, { value: '0', label: 'At sunrise' }
        ] },
        { key: 'l9_azkar_masaa', label: 'Azkar Al-Masaa', kind: 'ENUM', step: 'azkar', wizardDefault: 'on', options: [
          { value: 'off', label: 'Off' }, { value: 'on', label: 'On' }
        ] },
        { key: 'l9_azkar_masaa_at', label: 'Azkar Al-Masaa Time', kind: 'ENUM', step: 'azkar',
          visibleWhen: { key: 'l9_azkar_masaa', values: ['on'] }, options: [
          { value: 'asr30', label: '30 min after Asr' }, { value: 'maghrib30', label: '30 min before Maghrib' }
        ] }
      ]
    }
  ],
  values: {
    adhan_key: 'adhan-egypt', fajr_adhan_key: 'fajir', prayer_alerts_enabled: true,
    trigger_fajr: 'azaan', trigger_dhuhr: 'azaan', trigger_asr: 'azaan',
    trigger_maghrib: 'azaan', trigger_isha: 'azaan',
    // A real frame answers for every field it declares (currentValues), offsets
    // included, whether or not the row they belong to is showing.
    ...Object.fromEntries(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].flatMap((p) => [
      [`azaan_offset_${p}`, '0'], [`offset_${p}`, '5']
    ])),
    background: 'layout-9', __theme_preset: '',
    l9_azkar_sabah: 'on', l9_azkar_sabah_at: '15', l9_azkar_masaa: 'on', l9_azkar_masaa_at: 'asr30'
  }
}

/**
 * /api/config/schema - what the full settings page (SettingsView.vue) loads, as
 * opposed to the wizard's subset above. Section titles are ControlGroups.SECTION_ORDER
 * verbatim: they are the id the page keys its section icons by, so a mock that
 * paraphrases them reviews a page nobody will ever see.
 *
 * Built from WIZARD's own fields where they overlap - one definition of an adhan
 * dropdown, not two that drift - plus the handful of rows that only ever appear here.
 */
const stepFields = (id) => WIZARD.steps.find((s) => s.id === id).fields

// The four per-layout colour knobs tv-settings.json publishes alongside a preset -
// what ColorSet.vue folds away. Labels and help come from that file on a real frame,
// so the mock carries the same wording to review.
// A field that exists only while another holds a particular value - the shape the
// real schema sends for every per-prayer offset, and what FieldControl draws nested
// under its parent instead of as the next row down.
const DEPENDENTS = [
  { key: 'azaan_offset_fajr', label: 'Fajr adhan delay', kind: 'ENUM',
    visibleWhen: { key: 'trigger_fajr', values: ['azaan'] },
    options: [{ value: '0', label: 'At adhan time' }, { value: '5', label: '5 min after' }] },
  { key: 'offset_fajr', label: 'Fajr iqamah offset', kind: 'ENUM',
    visibleWhen: { key: 'trigger_fajr', values: ['iqamah'] },
    options: [{ value: '0', label: 'At iqamah time' }, { value: '-5', label: '5 min before' }] }
]

const COLORS = [
  { key: 'l3_text', label: 'Text', kind: 'COLOR', help: 'Prayer names and times.' },
  { key: 'l3_accent', label: 'Highlight', kind: 'COLOR', help: 'The next prayer, and headings.' },
  { key: 'l3_bg', label: 'Background', kind: 'COLOR', help: 'Behind the whole screen.' },
  { key: 'l3_surface', label: 'Cards', kind: 'COLOR', help: 'The box behind each prayer.' }
]

const SCHEMA = {
  sections: [
    {
      id: 'Look & layout', title: 'Look & layout',
      fields: [...stepFields('theme'), ...COLORS],
      groups: [
        { title: 'Layout', keys: ['background'] },
        { title: 'Theme & colours', keys: ['__theme_preset', ...COLORS.map((c) => c.key)] }
      ]
    },
    {
      id: 'Prayers & sound', title: 'Prayers & sound',
      fields: [...stepFields('adhan'), ...stepFields('alerts'), ...DEPENDENTS, ...stepFields('azkar')],
      groups: [
        { title: 'Adhan', keys: ['adhan_key', 'fajr_adhan_key'] },
        { title: 'Prayer alerts', keys: ['prayer_alerts_enabled', 'trigger_fajr', 'azaan_offset_fajr', 'offset_fajr', 'trigger_dhuhr', 'trigger_asr', 'trigger_maghrib', 'trigger_isha'] },
        { title: 'Azkar', keys: ['l9_azkar_sabah', 'l9_azkar_sabah_at', 'l9_azkar_masaa', 'l9_azkar_masaa_at'] }
      ]
    },
    {
      id: 'Screen', title: 'Screen',
      fields: [
        { key: 'screen_always_on', label: 'Keep the screen on', kind: 'BOOLEAN' },
        { key: 'night_dim', label: 'Dim overnight', kind: 'ENUM', options: [
          { value: 'off', label: 'Off' }, { value: 'low', label: 'Low' }, { value: 'dark', label: 'Dark' }
        ] }
      ],
      groups: [{ title: 'Display', keys: ['screen_always_on', 'night_dim'] }]
    },
    {
      id: 'Device', title: 'Device',
      fields: [
        { key: 'auto_update', label: 'Install updates automatically', kind: 'BOOLEAN' }
      ],
      groups: [{ title: 'Software', keys: ['auto_update'] }]
    }
  ],
  values: {
    ...WIZARD.values,
    screen_always_on: true, night_dim: 'low', auto_update: true,
    azaan_offset_fajr: '0', offset_fajr: '0',
    l3_text: '#543D24', l3_accent: '#C2A67F', l3_bg: '#FFFDF9', l3_surface: '#FBF5E8'
  }
}

// Empty, not "Not set": a real frame answers selectedMosqueName.orEmpty(), and
// "" is what the page tests for when deciding whether this step is already done.
let selectedMosque = ''
let calculated = null
let wizardComplete = false

// SetupCalculated.searchPlaces' shape, without going out to the geocoder.
const PLACES = [
  { name: 'San Jose', place: 'California, United States', label: 'San Jose, California, United States', lat: 37.33939, lng: -121.89496, countryCode: 'US', timezone: 'America/Los_Angeles' },
  { name: 'San José', place: 'San José, Costa Rica', label: 'San José, San José, Costa Rica', lat: 9.93333, lng: -84.08333, countryCode: 'CR', timezone: 'America/Costa_Rica' },
  { name: 'Nablus', place: 'Palestinian Territory', label: 'Nablus, Palestinian Territory', lat: 32.22111, lng: 35.25444, countryCode: 'PS', timezone: 'Asia/Hebron' },
  { name: 'Cologne', place: 'North Rhine-Westphalia, Germany', label: 'Cologne, North Rhine-Westphalia, Germany', lat: 50.93333, lng: 6.95, countryCode: 'DE', timezone: 'Europe/Berlin' }
]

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

        if (path === '/api/status') return json(res, 200, { configured: !!selectedMosque, wizardComplete, tokenPersistent: true })
        if (path === '/api/device') return json(res, 200, { name: 'Athan & Iqamah', model: 'Mock Frame', appVersion: '1.5.8', requiresToken: true })
        if (path === '/api/config/wizard') return json(res, 200, WIZARD)
        if (path === '/api/config/schema') return json(res, 200, SCHEMA)
        if (path === '/api/mosques') {
          const q = (url.searchParams.get('q') || '').trim().toLowerCase()
          const results = q.length < 2 ? [] : MOSQUES.filter((m) =>
            m.name.toLowerCase().includes(q) || m.place.toLowerCase().includes(q))
          return json(res, 200, { results, selected: selectedMosque, calculated })
        }
        if (path === '/api/mosque' && req.method === 'POST') {
          const body = JSON.parse((await readBody(req)) || '{}')
          selectedMosque = body.name || selectedMosque
          calculated = null
          return json(res, 200, { ok: true, selected: selectedMosque })
        }
        if (path === '/api/places') {
          const q = (url.searchParams.get('q') || '').trim().toLowerCase()
          const results = q.length < 2 ? [] : PLACES.filter((p) => p.label.toLowerCase().includes(q))
          return json(res, 200, { results })
        }
        if (path === '/api/calculated' && req.method === 'POST') {
          const body = JSON.parse((await readBody(req)) || '{}')
          if (!body.label || typeof body.lat !== 'number') return json(res, 400, { error: 'label, lat and lng required' })
          selectedMosque = body.label
          calculated = { label: body.label, method: body.method, hanafi: !!body.hanafi }
          return json(res, 200, { ok: true, selected: selectedMosque })
        }
        // The scan is real (getathan.com reads the page); confirm is faked so trying
        // the page here never creates a mosque.
        if (path === '/api/website-scan' && req.method === 'POST') {
          const body = (await readBody(req)) || '{}'
          if (url.searchParams.get('action') === 'confirm') {
            const b = JSON.parse(body)
            return json(res, 200, { id: 'mockweb', name: b.name, prayerUrl: 'https://getathan.com/api/prayers.php?id=mockweb' })
          }
          const scan = (payload) => fetch('https://getathan.com/api/website_scan.php?action=scan', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
          })
          try {
            const input = JSON.parse(body)
            let r = await scan(input)
            let d = await r.json()
            // As SetupCalculated.forwardWebsiteScan: a host that refuses the server is fetched here.
            if (d.error === 'unreachable') {
              const target = /^https?:\/\//i.test(input.url) ? input.url : 'https://' + input.url
              const page = await fetch(target, { headers: { 'User-Agent': 'Mozilla/5.0' } }).catch(() => null)
              if (page && page.ok) {
                r = await scan({ ...input, html: await page.text(), pageUrl: page.url })
                d = await r.json()
              }
            }
            return json(res, r.status, d)
          } catch (e) {
            return json(res, 503, { error: 'offline' })
          }
        }
        if (path === '/api/mosque-request' && req.method === 'POST') {
          const body = JSON.parse((await readBody(req)) || '{}')
          console.log('[mock] mosque request', body)
          return json(res, 200, { ok: true })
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
