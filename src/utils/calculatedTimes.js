// Prayer times for a display with no mosque: computed from a location.
//
// Uses `adhan` (batoulapps), the JS edition of the library the Android app
// computes with (com.batoulapps.adhan). Both have to agree: on a frame the native
// side schedules the adhan audio from its own calculation, and this page draws the
// times. The hand-rolled solver this replaces ignored the time zone entirely and
// put San Jose's Dhuhr at 03:51.
//
// Loaded with a dynamic import() so only calculated-mode displays pay for it.
//
// URL contract (all optional except lat/lng, which App.vue already requires):
//   calc_method  method key, see METHODS (old web keys and the Android ids both work)
//   asr          "Hanafi" for the later Asr; anything else is Shafi/standard
//   iqamah       "f,d,a,m,i" minutes after each adhan
//   iqamah_fixed "HH:mm,HH:mm,HH:mm,+N,HH:mm" fixed daily iqamah times (wins over iqamah).
//                Maghrib is "+N", minutes after its adhan: sunset moves too far across the
//                year for a fixed clock time. A bare HH:mm is still read, for old links.
//                Any slot may be +N.
//   adj          "f,d,a,m,i" minutes to shift each adhan (may be negative)

import {
  CalculationMethod, CalculationParameters, Coordinates, Madhab, PrayerTimes
} from 'adhan'

// Every key the dashboard has ever been sent, plus the Android PrayerCalcMethod ids.
// Turkey/Tehran/Jordan are angle pairs, the same way PrayerCalcMethod.kt builds them,
// because neither library ships them as named methods.
const METHODS = {
  MWL: () => CalculationMethod.MuslimWorldLeague(),
  MUSLIM_WORLD_LEAGUE: () => CalculationMethod.MuslimWorldLeague(),
  ISNA: () => CalculationMethod.NorthAmerica(),
  NORTH_AMERICA: () => CalculationMethod.NorthAmerica(),
  Egypt: () => CalculationMethod.Egyptian(),
  EGYPTIAN: () => CalculationMethod.Egyptian(),
  Karachi: () => CalculationMethod.Karachi(),
  KARACHI: () => CalculationMethod.Karachi(),
  Makkah: () => CalculationMethod.UmmAlQura(),
  UMM_AL_QURA: () => CalculationMethod.UmmAlQura(),
  Dubai: () => CalculationMethod.Dubai(),
  DUBAI: () => CalculationMethod.Dubai(),
  Qatar: () => CalculationMethod.Qatar(),
  QATAR: () => CalculationMethod.Qatar(),
  Kuwait: () => CalculationMethod.Kuwait(),
  KUWAIT: () => CalculationMethod.Kuwait(),
  Singapore: () => CalculationMethod.Singapore(),
  SINGAPORE: () => CalculationMethod.Singapore(),
  MoonsightingCommittee: () => CalculationMethod.MoonsightingCommittee(),
  MOON_SIGHTING_COMMITTEE: () => CalculationMethod.MoonsightingCommittee(),
  Turkey: () => new CalculationParameters('Other', 18, 17),
  TURKEY: () => new CalculationParameters('Other', 18, 17),
  Tehran: () => new CalculationParameters('Other', 17.7, 14),
  TEHRAN: () => new CalculationParameters('Other', 17.7, 14),
  Jafari: () => new CalculationParameters('Other', 16, 14),
  Jordan: () => new CalculationParameters('Other', 18, 18),
  JORDAN: () => new CalculationParameters('Other', 18, 18),
}

const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']

/** "20,20,20,5,5" -> [20,20,20,5,5]; null unless all five are integers. */
function parseFive(raw, re) {
  if (!raw) return null
  const parts = String(raw).split(',').map(s => s.trim())
  if (parts.length !== 5 || !parts.every(p => re.test(p))) return null
  return parts
}

/** Reads the calculated-mode options from the dashboard's query string. */
export function calcOptionsFromParams(params) {
  const offsets = parseFive(params.get('iqamah'), /^-?\d{1,3}$/)
  const fixed = parseFive(params.get('iqamah_fixed'), /^(\d{1,2}:\d{2}|\+\d{1,3})$/)
  const adj = parseFive(params.get('adj'), /^-?\d{1,3}$/)
  return {
    method: params.get('calc_method') || 'MWL',
    hanafi: (params.get('asr') || '').toLowerCase() === 'hanafi',
    iqamahOffsets: offsets ? offsets.map(Number) : null,
    iqamahFixed: fixed,
    adhanAdjust: adj ? adj.map(Number) : null,
  }
}

function to12h(date) {
  let h = date.getHours()
  const m = date.getMinutes()
  const period = h >= 12 ? 'PM' : 'AM'
  h = h % 12
  if (h === 0) h = 12
  return `${h}:${String(m).padStart(2, '0')} ${period}`
}

function fixedTo12h(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date()
  d.setHours(h, m, 0, 0)
  return to12h(d)
}

/**
 * One day's times in the shape every layout already reads from prayers.php
 * ("5:43 AM" strings, *_iqamah null when there is none).
 */
export function buildCalculatedPrayerData(lat, lng, date = new Date(), opts = {}) {
  const make = METHODS[opts.method] || METHODS.MWL
  const params = make()
  params.madhab = opts.hanafi ? Madhab.Hanafi : Madhab.Shafi
  if (opts.adhanAdjust) {
    PRAYERS.forEach((p, i) => { params.adjustments[p] = opts.adhanAdjust[i] })
  }

  // PrayerTimes reads only the calendar day from this Date, in local time.
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const t = new PrayerTimes(new Coordinates(lat, lng), day, params)

  const data = { sunrise: to12h(t.sunrise) }
  PRAYERS.forEach((p, i) => {
    const adhan = t[p]
    data[`${p}_azaan`] = to12h(adhan)
    if (opts.iqamahFixed) {
      const slot = opts.iqamahFixed[i]
      data[`${p}_iqamah`] = slot.charAt(0) === '+'
        ? to12h(new Date(adhan.getTime() + Number(slot.slice(1)) * 60000))
        : fixedTo12h(slot)
    } else if (opts.iqamahOffsets) {
      data[`${p}_iqamah`] = to12h(new Date(adhan.getTime() + opts.iqamahOffsets[i] * 60000))
    } else {
      data[`${p}_iqamah`] = null
    }
  })
  return data
}
