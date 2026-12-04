// Iqamah board — the letter-board model shared by the TV layout (layout-12) and
// the board-admin editor. See docs/iqamah-board-plan.md.
//
// A board is an ordered list of rows. Each row is one of four kinds:
//
//   time    a clock time the admin typed      -> writes back to <prayer>_iqamah
//   text    free text ("Sunset")              -> display only
//   feed    pulled from our data (sunrise)    -> updates daily, never written
//   offset  a feed value + N minutes          -> updates daily, never written
//
// `bind` is independent of `label`: renaming "Dhuhr" to "الظهر" must not break the
// write-back, and a row called "Doha" must not invent a column that does not exist.

export const BINDABLE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']
export const FEEDABLE = [...BINDABLE, 'sunrise']

/** Only these rows ever reach prayer_times. Everything else is presentation. */
export function writebackRows (board) {
  const seen = new Set()
  const out = []
  for (const row of board?.rows || []) {
    if (row.kind !== 'time') continue
    if (!BINDABLE.includes(row.bind)) continue
    if (seen.has(row.bind)) continue          // ambiguous; caller should reject
    seen.add(row.bind)
    out.push(row)
  }
  return out
}

/** Rows bound to the same prayer make the write-back ambiguous. Reject, don't guess. */
export function validateBoard (board) {
  const errors = []
  const counts = {}
  for (const row of board?.rows || []) {
    if (row.kind === 'time' && BINDABLE.includes(row.bind)) {
      counts[row.bind] = (counts[row.bind] || 0) + 1
    }
    if (row.kind === 'time' && row.value && !parseClock(row.value)) {
      errors.push(`"${row.label || row.id}" is not a time we understand: ${row.value}`)
    }
    if (!row.label) errors.push(`A row has no label.`)
  }
  for (const [bind, n] of Object.entries(counts)) {
    if (n > 1) errors.push(`${n} rows write to ${bind}. Only one may.`)
  }
  return errors
}

/**
 * Accepts "6:20", "6:20 PM", "18:30". Returns {h12, m, raw} or null.
 * Storage is the 12-hour convention, so 24h input is normalized down.
 */
export function parseClock (value) {
  const m = String(value || '').trim().match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])?$/)
  if (!m) return null
  let h = parseInt(m[1], 10)
  const min = parseInt(m[2], 10)
  if (min > 59 || h > 23) return null
  if (h > 12) h -= 12                       // 18:30 -> 6:30, the stored convention
  if (h === 0) h = 12
  return { h12: h, m: min, raw: `${h}:${String(min).padStart(2, '0')}` }
}

/**
 * Minutes-of-day for a 12-hour string. Storage carries no AM/PM, so it is
 * inferred per prayer the way every other client here does it: Fajr and sunrise
 * are morning, everything from Dhuhr on is afternoon (12:35 and 1:05 are both PM).
 */
export function minutesOfDay (raw, key) {
  const p = parseClock(raw)
  if (!p) return null
  const morning = key === 'fajr' || key === 'sunrise'
  const h = morning
    ? (p.h12 === 12 ? 0 : p.h12)
    : (p.h12 === 12 ? 12 : p.h12 + 12)
  return h * 60 + p.m
}

function fmt12 (mins) {
  const h24 = Math.floor(mins / 60) % 24
  const m = mins % 60
  const h = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h}:${String(m).padStart(2, '0')}`
}

/** The feed value a `feed`/`offset` row points at. */
export function feedValue (prayerData, bind) {
  if (!prayerData || !bind) return null
  return bind === 'sunrise' ? prayerData.sunrise : prayerData[`${bind}_azaan`]
}

/**
 * What a row shows right now. Returns {value, note} — `note` is the phrase shown
 * under or beside the value for an offset row.
 */
export function resolveRow (row, prayerData) {
  if (!row) return { value: '', note: '' }
  switch (row.kind) {
    case 'text':
      return { value: row.value || '', note: '' }

    case 'feed': {
      // An Iqamah Board shows iqamah: "our schedule decides" means the
      // schedule's iqamah for that prayer, falling back to the adhan only when
      // the schedule has none. (Offset rows still count from the adhan/sunrise.)
      const iq = row.bind && row.bind !== 'sunrise' ? prayerData?.[`${row.bind}_iqamah`] : null
      const raw = iq || feedValue(prayerData, row.bind)
      return { value: raw || '—', note: '' }
    }

    case 'offset': {
      const raw = feedValue(prayerData, row.bind)
      const base = raw ? minutesOfDay(raw, row.bind) : null
      const shifted = base === null ? null : base + (Number(row.offsetMin) || 0)
      const time = shifted === null ? '—' : fmt12(shifted)
      const phrase = row.phrase || `${row.offsetMin} min after ${row.bind}`
      if (row.display === 'phrase') return { value: phrase, note: '' }
      if (row.display === 'both')   return { value: time, note: phrase }
      return { value: time, note: '' }
    }

    case 'time':
    default:
      return { value: row.value || '—', note: '' }
  }
}

/**
 * The next iqamah the board itself declares, as minutes from `now`.
 *
 * Deliberately reads the board's own `time` rows rather than the feed: the board
 * is the source of truth, and during the window between an admin editing it and
 * the write-back landing, the wall must count down to what the wall says.
 *
 * Rows that compute themselves (`feed`, `offset`) and worded rows (`text`) have
 * no iqamah to count to and are skipped.
 */
export function nextIqamah (board, now = new Date()) {
  const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60
  let best = null
  for (const row of board?.rows || []) {
    if (row.kind !== 'time' || !BINDABLE.includes(row.bind)) continue
    const mins = minutesOfDay(row.value, row.bind)
    if (mins === null) continue
    const delta = mins - nowMin
    if (delta < -0.0001) continue                 // already passed today
    if (!best || delta < best.minsLeft) {
      best = { label: row.label, bind: row.bind, at: mins, minsLeft: delta }
    }
  }
  return best
}

// ── Templates ───────────────────────────────────────────────────────────────
// Starting points, not schemas: every row can be renamed, reordered, retyped,
// deleted or added to afterwards. Served as data so a fourth template is a file
// edit rather than a release.

/**
 * What a new board's Jumuʿah rows start at: the two most common khutbah times in
 * the mosques already using this. A board arriving pre-filled with the usual
 * answer is quicker to correct than one arriving blank — and a blank Jumuʿah row
 * reaches the wall as an empty line if nobody notices it.
 *
 * 12-hour, with no AM/PM: storage infers it per prayer, and Jumuʿah is afternoon.
 */
export const JUMUAH_TIMES = ['12:30', '1:30']

export const TEMPLATES = [
  {
    id: 'classic',
    name: 'Five prayers',
    description: 'The five daily prayers and two Jumuʿah slots.',
    rows: [
      { id: 'fajr',    label: 'Fajr',    kind: 'time', bind: 'fajr' },
      { id: 'dhuhr',   label: 'Dhuhr',   kind: 'time', bind: 'dhuhr' },
      { id: 'asr',     label: 'Asr',     kind: 'time', bind: 'asr' },
      { id: 'maghrib', label: 'Maghrib', kind: 'time', bind: 'maghrib' },
      { id: 'isha',    label: 'Isha',    kind: 'time', bind: 'isha' },
    ],
    jumuah: [{ label: "1st Jumuʿah", value: JUMUAH_TIMES[0] },
              { label: "2nd Jumuʿah", value: JUMUAH_TIMES[1] }],
  },
  {
    id: 'with-duha-phrase',
    name: 'Five prayers + Duha (wording)',
    description: 'Duha written the way the letter boards read it.',
    rows: [
      { id: 'fajr',    label: 'Fajr',    kind: 'time', bind: 'fajr' },
      { id: 'duha',    label: 'Duha',    kind: 'offset', bind: 'sunrise', offsetMin: 15,
        display: 'phrase', phrase: '15 minutes after sunrise' },
      { id: 'dhuhr',   label: 'Dhuhr',   kind: 'time', bind: 'dhuhr' },
      { id: 'asr',     label: 'Asr',     kind: 'time', bind: 'asr' },
      { id: 'maghrib', label: 'Maghrib', kind: 'time', bind: 'maghrib' },
      { id: 'isha',    label: 'Isha',    kind: 'time', bind: 'isha' },
    ],
    jumuah: [{ label: "1st Jumuʿah", value: JUMUAH_TIMES[0] },
              { label: "2nd Jumuʿah", value: JUMUAH_TIMES[1] }],
  },
  {
    id: 'with-sunrise',
    name: 'Five prayers + Sunrise',
    description: 'Sunrise pulled from our data and updated daily.',
    rows: [
      { id: 'fajr',    label: 'Fajr',    kind: 'time', bind: 'fajr' },
      { id: 'sunrise', label: 'Sunrise', kind: 'feed', bind: 'sunrise' },
      { id: 'dhuhr',   label: 'Dhuhr',   kind: 'time', bind: 'dhuhr' },
      { id: 'asr',     label: 'Asr',     kind: 'time', bind: 'asr' },
      { id: 'maghrib', label: 'Maghrib', kind: 'time', bind: 'maghrib' },
      { id: 'isha',    label: 'Isha',    kind: 'time', bind: 'isha' },
    ],
    jumuah: [{ label: "1st Jumuʿah", value: JUMUAH_TIMES[0] },
              { label: "2nd Jumuʿah", value: JUMUAH_TIMES[1] }],
  },
  {
    id: 'musalla',
    name: 'Musalla (one or two prayers)',
    description: 'For a prayer room that holds jamaʿah for Dhuhr, or Dhuhr and Asr.',
    rows: [
      { id: 'dhuhr', label: 'Dhuhr', kind: 'time', bind: 'dhuhr' },
      { id: 'asr',   label: 'Asr',   kind: 'time', bind: 'asr' },
    ],
    jumuah: [{ label: "Jumuʿah", value: JUMUAH_TIMES[0] }],
  },
]

/** Prefill a template's `time` rows from what we already hold, so a new board starts right. */
export function applyTemplate (template, prayerData, base = {}) {
  return {
    schemaVersion: 1,
    template: template.id,
    title: base.title || '',
    subtitle: base.subtitle || '',
    lang: base.lang || 'en',
    dir: base.dir || 'ltr',
    // 'upper' matches the plastic board; 'normal' keeps the admin's own casing.
    textCase: base.textCase || 'upper',
    // 1 = the design size, sized independently for the three kinds of text.
    sizes: { title: 1, label: 1, time: 1, ...(base.sizes || {}) },
    // Percent insets: left/right of the width, top of the height. 4% matches the
    // old fixed margin, so an existing board is unchanged.
    padding: { top: 0, left: 4, right: 4, ...(base.padding || {}) },
    // Minutes. countdownLead 0 hides the countdown; silenceHold 0 hides the notice.
    timing: { countdownLead: 1, silenceHold: 1, ...(base.timing || {}) },
    rows: template.rows.map(r => ({
      ...r,
      value: r.kind === 'time'
        ? (prayerData?.[`${r.bind}_iqamah`] || '')
        : (r.value || ''),
    })),
    jumuah: (template.jumuah || []).map(j => ({ ...j })),
  }
}

/**
 * What the board shows before anyone has edited one: the five prayers, read
 * straight from the feed. Picking "Iqamah Board" in the layout picker has to
 * give a usable wall immediately — an empty board would look broken, and a
 * mosque that never opens the editor still gets a correct letter board.
 */
export function defaultBoard (prayerData, mosqueName = '') {
  const labels = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' }
  return {
    schemaVersion: 1,
    template: 'classic',
    title: (mosqueName || 'Prayer Times'),
    subtitle: '',
    lang: 'en',
    dir: 'ltr',
    textCase: 'upper',
    sizes: { title: 1, label: 1, time: 1 },
    padding: { top: 0, left: 4, right: 4 },
    timing: { countdownLead: 1, silenceHold: 1 },
    rows: BINDABLE.map(bind => ({
      id: bind, label: labels[bind], kind: 'time', bind,
      value: prayerData?.[`${bind}_iqamah`] || '',
    })).filter(r => r.value),
    jumuah: [],
  }
}

// ── Transport ───────────────────────────────────────────────────────────────
// The editor hands a draft board to the preview through the URL, so the preview
// is the real layout with no backend involved.

export function encodeBoard (board) {
  const json = JSON.stringify(board)
  const bytes = new TextEncoder().encode(json)
  let bin = ''
  bytes.forEach(b => { bin += String.fromCharCode(b) })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeBoard (encoded) {
  if (!encoded) return null
  try {
    const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const bin = atob(b64)
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch (e) {
    return null
  }
}

/**
 * The payload the admin app would POST to mosque_edit.php?action=save_times.
 * Flat-forward: today through 31 December, never wrapping into January — a
 * perpetual table has no year, so wrapping would overwrite the earlier part of
 * the same cycle. See docs/iqamah-board-plan.md, Decision 3.
 */
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December']

/**
 * NOTE the field name: mosque_edit.php?action=save_times reads `mosqueId`, not
 * `id` — unlike board.php, which reads `id`. Sending the wrong one fails with
 * `missing_id` even though the payload plainly contains the mosque.
 */
export function buildSaveTimesPayload (board, mosqueId, from = new Date()) {
  // A blank or unparseable value must never reach the database: writing '' would
  // wipe a column that currently holds a correct time.
  const rows = writebackRows(board).filter(r => parseClock(r.value))
  if (!rows.length) return { mosqueId, iqamah: {} }

  const iqamah = {}
  const year = from.getFullYear()
  const cursor = new Date(year, from.getMonth(), from.getDate())
  const end = new Date(year, 11, 31)

  while (cursor <= end) {
    const month = MONTHS[cursor.getMonth()]
    const day = String(cursor.getDate())
    iqamah[month] = iqamah[month] || {}
    iqamah[month][day] = Object.fromEntries(
      rows.map(r => [`${r.bind}_iqamah`, parseClock(r.value).raw])
    )
    cursor.setDate(cursor.getDate() + 1)
  }
  return { mosqueId, iqamah }
}
