import { reactive } from 'vue'

/**
 * What a mosque has set from a screen's edit panel, read from its board document
 * (board.php) and applied by every layout:
 *
 *   names   — prayer-name overrides by bind ({ isha: 'Ishaa' }). They replace the
 *             layout's own name in every language; a prayer with no entry keeps
 *             its translated name.
 *   jumuah  — the mosque's own Jumu'ah list ([{ label, value, venue? }]). When it
 *             has sessions it wins over the scraper feed.
 *
 * One shared object rather than a prop threaded through a dozen layouts and their
 * focus/interrupt screens, all of which already read their strings from one place.
 */
export const mosqueOverrides = reactive({ names: {}, jumuah: [] })

export const PRAYER_BINDS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']

/** Take both halves from a board document (or clear them for null). */
export function setOverridesFromBoard (doc) {
  const names = {}
  const raw = doc && typeof doc.names === 'object' && doc.names ? doc.names : {}
  for (const b of PRAYER_BINDS) if (typeof raw[b] === 'string' && raw[b]) names[b] = raw[b]
  mosqueOverrides.names = names
  mosqueOverrides.jumuah = Array.isArray(doc?.jumuah) ? doc.jumuah.filter(j => j && j.value) : []
}

/** A string table with the mosque's prayer names laid over its own. */
export function withPrayerNames (table) {
  const names = mosqueOverrides.names
  let out = table
  for (const b of PRAYER_BINDS) {
    if (!names[b]) continue
    if (out === table) out = { ...table }
    out[b] = names[b]
  }
  return out
}

/** The board's Jumu'ah entries in the scraper feed's shape ({ label, time, speaker }). */
export function boardJumuahAsSessions (list, feed = []) {
  // A board holds labels and times only. The khateeb still comes from the scraper
  // feed, matched by time ("12:30" on the board is "12:30 PM" in the feed), so
  // publishing a board does not wipe the speakers off the wall.
  const hm = t => String(t || '').replace(/\s*[AP]M\s*$/i, '').trim().replace(/^0(?=\d:)/, '')
  return (list || []).map(j => {
    const match = (feed || []).find(f => f && hm(f.time) === hm(j.value))
    return {
      label: j.venue ? `${j.label} · ${j.venue}` : j.label,
      time: j.value,
      speaker: j.speaker || match?.speaker || '',
    }
  })
}
