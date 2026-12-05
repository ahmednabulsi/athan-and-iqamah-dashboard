export function stripAmPm(t) {
  return t ? t.replace(/\s*(AM|PM)\s*$/i, '').trim() : t
}

const HIJRI_MONTHS_EN = [
  'Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani",
  'Jumada al-Awwal', 'Jumada al-Thani', 'Rajab', "Sha'ban",
  'Ramadan', 'Shawwal', "Dhu'l-Qa'dah", "Dhu'l-Hijjah",
]

export function formatHijri(date, offsetDays = 0, locale = 'en') {
  const d = new Date(date)
  d.setDate(d.getDate() + Number(offsetDays || 0))

  try {
    if (locale.startsWith('ar')) {
      return d.toLocaleDateString(`${locale}-u-ca-islamic-umalqura`, {
        day: 'numeric', month: 'long', year: 'numeric',
      })
    }

    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric', month: 'numeric', year: 'numeric',
    }).formatToParts(d)
    const get = t => parts.find(p => p.type === t)?.value
    const month = parseInt(get('month') || '1', 10) - 1
    if (month >= 0 && month < 12) return `${get('day')} ${HIJRI_MONTHS_EN[month]} ${get('year')} AH`
  } catch (_) {}

  return ''
}

const HIJRI_MONTHS_AR = [
  'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر',
  'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان',
  'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة',
]

/**
 * Hijri date using month names we supply ourselves.
 *
 * Some WebViews (e.g. the Allwinner frame's Chromium 106) ship ICU without Islamic
 * month-name data, so `month: 'long'` with the islamic-umalqura calendar silently
 * falls back to Gregorian names — Jumada al-Awwal, the 5th Hijri month, rendered as
 * "May". Asking Intl only for the numeric parts avoids that entirely.
 */
export function formatHijriLocalized(date, offsetDays = 0, lang = 'en') {
  const d = new Date(date)
  d.setDate(d.getDate() + Number(offsetDays || 0))
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric', month: 'numeric', year: 'numeric',
    }).formatToParts(d)
    const get = t => parts.find(p => p.type === t)?.value
    const month = parseInt(get('month') || '0', 10) - 1
    if (month < 0 || month > 11) return ''
    const isAr = lang === 'ar'
    const names = isAr ? HIJRI_MONTHS_AR : HIJRI_MONTHS_EN
    return `${get('day')} ${names[month]} ${get('year')}${isAr ? ' هـ' : ' AH'}`
  } catch (_) {
    return ''
  }
}

export function formatClock(date, options = {}) {
  const {
    hour12 = true,
    seconds = false,
    split = false,
    period: showPeriod = true,
    locale = 'en-US',
    hour = 'numeric',
  } = options

  const fmtLocale = !hour12 && locale === 'en-US' ? 'en-GB' : locale
  const fmt = new Intl.DateTimeFormat(fmtLocale, {
    hour,
    minute: '2-digit',
    ...(seconds ? { second: '2-digit' } : {}),
    hour12,
  })

  if (!split) {
    const value = fmt.format(date)
    return showPeriod ? value : stripAmPm(value)
  }

  let num = ''
  let period = ''
  for (const p of fmt.formatToParts(date)) {
    if (p.type === 'dayPeriod') period = p.value
    else num += p.value
  }
  return { num: num.trim(), period: showPeriod ? period : '' }
}

export function getPrayerDateTime(timeStr, isFajr, isDhuhr, baseDate = new Date()) {
  if (!timeStr) return new Date(baseDate)
  const hasAmPm = /[AP]M/i.test(timeStr)
  const clean = timeStr.replace(/\s*(AM|PM)\s*$/i, '').trim()
  const [hours, minutes] = clean.split(':').map(Number)
  const d = new Date(baseDate)
  let h = hours
  if (hasAmPm) {
    if (/PM/i.test(timeStr) && h < 12) h += 12
    if (/AM/i.test(timeStr) && h === 12) h = 0
  } else {
    if (!isFajr && !isDhuhr && h < 12) h += 12  // Asr/Maghrib/Isha always PM
    if (isDhuhr && h < 10) h += 12               // Dhuhr 1:xx = PM; 10:xx/11:xx = AM
  }
  d.setHours(h, minutes, 0, 0)
  return d
}

export function getNextPrayerDateTime(timeStr, isFajr, isDhuhr, from = new Date()) {
  const base = new Date(from)
  const target = getPrayerDateTime(timeStr, isFajr, isDhuhr, base)
  if (target < base) target.setDate(target.getDate() + 1)
  return target
}
