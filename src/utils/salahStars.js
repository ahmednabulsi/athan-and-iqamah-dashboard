/**
 * Shared engine for the kids' "Salah Stars" layouts (Layout 13 "Sun path" and
 * Layout 14 "Toon Town"). Each layout draws its own look; this owns everything
 * that behaves the same:
 *
 *  - the salah day (Fajr adhan to the next Fajr adhan) and its stars in
 *    localStorage, shared by both layouts so switching looks keeps the child's stars
 *  - each prayer's state: done / next / later / open
 *  - where the sun or moon is on the arc, and which part of the day it is
 *  - tapping, chimes and confetti
 *  - the rotating hadith / dua footer
 *  - the stage: scaled so a 1280 x 800 design fits, then grown to fill the screen
 *
 * Text and names follow the layout language. A prayer shows one name, never both.
 */
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { withPrayerNames } from './mosqueOverrides.js'
import { debugNow, useDebugClock } from './debugClock.js'
import { formatClock, formatHijriLocalized, getPrayerDateTime } from './prayerTime.js'
import { jumuahDate } from './jumuah.js'

export const STAR = 'M12 2.8l2.8 5.7 6.3.9-4.55 4.45 1.07 6.27L12 17.15l-5.62 2.97 1.07-6.27L2.9 9.4l6.3-.9z'
const STORAGE_KEY = 'l13_salah_stars'

export const STAGE_W = 1280
export const STAGE_H = 800

const TEXT = {
  en: {
    hello: 'Assalamu Alaikum!', helloName: n => `Assalamu Alaikum, ${n}!`, title: 'Salah Stars',
    starsLabel: n => `${n} of 5 stars earned today`,
    iPrayed: 'I Prayed!', prayed: 'Prayed!', later: 'Later',
    iqamah: 'Iqamah', allDone: "Masha'Allah! All 5 stars today!",
    in: (h, m) => (h ? `In ${h}h ${m}m` : m ? `In ${m} min` : 'Very soon!'),
    nextIn: (name, h, m) => (h ? `${name} in ${h}h ${m}m` : m ? `${name} in ${m} min` : `${name} is very soon!`),
    rakahs: r => `${r} rak'ahs`,
  },
  ar: {
    hello: 'السلام عليكم!', helloName: n => `السلام عليكم يا ${n}!`, title: 'نجوم الصلاة',
    starsLabel: n => `${n} من 5 نجوم اليوم`,
    iPrayed: 'صلّيت!', prayed: 'الحمد لله!', later: 'لاحقًا',
    iqamah: 'الإقامة', allDone: 'ما شاء الله! النجوم الخمس كلها!',
    in: (h, m) => (h ? `بعد ${h} س ${m} د` : m ? `بعد ${m} دقيقة` : 'قريبًا جدًا!'),
    nextIn: (name, h, m) => (h ? `${name} بعد ${h} س ${m} د` : m ? `${name} بعد ${m} دقيقة` : `${name} قريبًا جدًا!`),
    rakahs: r => `${r} ركعات`,
  },
}

/** ang: where the stop sits on the arc, in degrees (180 is the left end). */
export const PRAYERS = [
  { key: 'fajr',    isFajr: true,  isDhuhr: false, ar: 'الْفَجْر',   en: 'Fajr',    ang: 172, rak: { en: '2 + 2',     ar: '٢ + ٢' } },
  { key: 'dhuhr',   isFajr: false, isDhuhr: true,  ar: 'الظُّهْر',   en: 'Dhuhr',   ang: 131, rak: { en: '4 + 4 + 2', ar: '٤ + ٤ + ٢' } },
  { key: 'asr',     isFajr: false, isDhuhr: false, ar: 'الْعَصْر',   en: 'Asr',     ang: 90,  rak: { en: '4',         ar: '٤' } },
  { key: 'maghrib', isFajr: false, isDhuhr: false, ar: 'الْمَغْرِب', en: 'Maghrib', ang: 49,  rak: { en: '3 + 2',     ar: '٣ + ٢' } },
  { key: 'isha',    isFajr: false, isDhuhr: false, ar: 'الْعِشَاء',  en: 'Isha',    ang: 8,   rak: { en: '4 + 2 + 3', ar: '٤ + ٢ + ٣' } },
]

export const REMINDERS = [
  { text: 'The most beloved deed to Allah is prayer on time.',
    arabic: 'أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ الصَّلَاةُ عَلَى وَقْتِهَا',
    source: { en: 'Bukhari & Muslim', ar: 'متفق عليه' } },
  { text: 'My Lord, make me one who establishes prayer.',
    arabic: 'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ',
    source: { en: 'Surah Ibrahim 14:40', ar: 'سورة إبراهيم ٤٠' } },
  { text: 'Prayer is light.',
    arabic: 'الصَّلَاةُ نُورٌ',
    source: { en: 'Sahih Muslim', ar: 'صحيح مسلم' } },
  { text: 'Indeed, prayer keeps us away from bad deeds.',
    arabic: 'إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ',
    source: { en: 'Surah Al-Ankabut 29:45', ar: 'سورة العنكبوت ٤٥' } },
  { text: 'After salah: SubhanAllah 33 · Alhamdulillah 33 · Allahu Akbar 34',
    arabic: 'سُبْحَانَ اللَّهِ • الْحَمْدُ لِلَّهِ • اللَّهُ أَكْبَرُ',
    source: { en: 'Dhikr after prayer', ar: '٣٣ · ٣٣ · ٣٤ بعد الصلاة' } },
]

/** The props both layouts take. */
export const salahStarsProps = {
  /** Always *today's* times. The dashboard swaps to tomorrow's after Isha iqamah,
   *  but a child still needs to tick off tonight's Isha, so these layouts read today. */
  prayerData:    Object,
  jumuahPrayers: { type: Array, default: () => [] },
  lang:          { type: String, default: 'en' },       // 'en' | 'ar'
  childName:     { type: String, default: '' },
  showRakah:     { type: Boolean, default: true },       // rak'ah guide under the time, else the iqamah time
  sound:         { type: Boolean, default: true },
  duaSeconds:    { type: [Number, String], default: 20 },
  timeFormat:    { type: String,  default: '12' },
  hijriOffset:   { type: Number,  default: 0 },
  showHijri:     { type: Boolean, default: true },
  darkMode:      { type: Boolean, default: false },
}

/**
 * @param props   the layout's props (salahStarsProps)
 * @param opts.arc        { cx, cy, rx, ry } in design pixels
 * @param opts.text       per-language overrides merged over TEXT
 * @param opts.confettiColors
 */
export function useSalahStars (props, opts) {
  const { arc } = opts
  const lang = computed(() => (props.lang === 'ar' ? 'ar' : 'en'))
  const rtl  = computed(() => lang.value === 'ar')
  const dir  = computed(() => (rtl.value ? 'rtl' : 'ltr'))
  const T    = computed(() => withPrayerNames({ ...TEXT[lang.value], ...(opts.text?.[lang.value] || {}) }))
  const greeting = computed(() => {
    const n = (props.childName || '').trim()
    return n ? T.value.helloName(n) : T.value.hello
  })
  const arcPath = `M${arc.cx - arc.rx} ${arc.cy} A${arc.rx} ${arc.ry} 0 0 1 ${arc.cx + arc.rx} ${arc.cy}`

  /** A point on the arc. In Arabic the path runs right to left, so Fajr is on the right. */
  function arcPoint (ang) {
    const r = ang * Math.PI / 180
    const x = arc.rx * Math.cos(r)
    return { x: Math.round(arc.cx + (rtl.value ? -x : x)), y: Math.round(arc.cy - arc.ry * Math.sin(r)) }
  }

  // ── Clock ──
  const now = ref(debugNow())
  const hour12 = computed(() => props.timeFormat !== '24')
  const bare = d => formatClock(d, { hour12: hour12.value, seconds: false, period: false, locale: 'en-US' })
  const period = d => {
    if (!hour12.value || !d) return ''
    const am = d.getHours() < 12
    return rtl.value ? (am ? 'ص' : 'م') : (am ? 'AM' : 'PM')
  }
  const clockMain   = computed(() => bare(now.value))
  const clockPeriod = computed(() => period(now.value))
  const gregorianDate = computed(() =>
    now.value.toLocaleDateString(rtl.value ? 'ar-u-nu-latn' : 'en-US', { weekday: 'long', month: 'short', day: 'numeric' }))
  const hijriDate = computed(() =>
    props.showHijri ? formatHijriLocalized(now.value, props.hijriOffset, lang.value) : '')

  // ── Prayer times ──
  const at = (p, suffix, base) => {
    const raw = props.prayerData?.[`${p.key}_${suffix}`]
    return raw ? getPrayerDateTime(raw, p.isFajr, p.isDhuhr, base) : null
  }
  /** Before today's Fajr adhan it is still yesterday's salah day: last night's Isha
   *  can still be ticked, and every stop is open. */
  const beforeFajr = computed(() => {
    const fajr = at(PRAYERS[0], 'azaan', now.value)
    return !!fajr && now.value < fajr
  })
  const dayKey = computed(() => {
    const d = new Date(now.value)
    if (beforeFajr.value) d.setDate(d.getDate() - 1)
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
  })
  const isFriday = computed(() => !beforeFajr.value && now.value.getDay() === 5)

  // ── Stars (persisted per salah day) ──
  const done = ref({})
  function load () {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
      done.value = saved && saved.day === dayKey.value ? (saved.done || {}) : {}
    } catch (_) { done.value = {} }
  }
  function save () {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ day: dayKey.value, done: done.value })) } catch (_) {}
  }
  watch(dayKey, load)

  const untilParts = d => {
    const mins = Math.max(0, Math.ceil((d - now.value) / 60000))
    return [Math.floor(mins / 60), mins % 60]
  }

  const base = computed(() => PRAYERS.map(p => {
    const adhanAt = at(p, 'azaan', now.value)
    let iqamahAt = at(p, 'iqamah', now.value)
    const jumuah = p.key === 'dhuhr' && isFriday.value
    if (jumuah && props.jumuahPrayers[0]?.time) {
      iqamahAt = jumuahDate(props.jumuahPrayers[0].time, now.value) || iqamahAt
    }
    const rak = jumuah ? (rtl.value ? 'خطبة + ٢' : 'Khutbah + 2') : T.value.rakahs(p.rak[lang.value])
    const ar = jumuah ? 'الْجُمُعَة' : p.ar
    const en = jumuah ? "Jumu'ah" : p.en
    return {
      ...p,
      icon: jumuah ? 'jumuah' : p.key,
      /** The one name shown: the layout language decides which. */
      label: rtl.value ? ar : en,
      detail: props.showRakah || !iqamahAt ? rak : `${T.value.iqamah} ${bare(iqamahAt)} ${period(iqamahAt)}`.trim(),
      time: adhanAt ? bare(adhanAt) : '—',
      ampm: period(adhanAt),
      adhanAt,
      open: beforeFajr.value || !adhanAt || adhanAt <= now.value,
      isDone: !!done.value[p.key],
    }
  }))
  const nextPrayer = computed(() =>
    beforeFajr.value ? null : base.value.find(c => c.adhanAt && c.adhanAt > now.value) || null)

  /** The five stops with their state and place on the arc. */
  const stops = computed(() => base.value.map(c => {
    const state = c.isDone ? 'done' : c === nextPrayer.value ? 'next' : c.open ? 'open' : 'later'
    return {
      ...c,
      ...arcPoint(c.ang),
      state,
      untilText: state === 'next' ? T.value.in(...untilParts(c.adhanAt)) : '',
    }
  }))
  const starCount = computed(() => stops.value.filter(c => c.isDone).length)

  /** "Asr in 1h 5m", or the layout's goodnight line when the day's prayers are past. */
  const nextLine = computed(() => {
    const n = nextPrayer.value
    if (!n) return T.value.sleep
    return T.value.nextIn(n.label, ...untilParts(n.adhanAt))
  })

  // ── Sky ──
  const times = computed(() => base.value.map(c => c.adhanAt))
  const haveTimes = computed(() => times.value.every(Boolean))
  /** night | morning | afternoon | sunset | dusk, from today's adhan times. */
  const phase = computed(() => {
    const t = times.value, n = now.value
    if (!haveTimes.value) return 'night'
    if (n < t[0] || n >= t[4]) return 'night'
    if (n < t[1]) return 'morning'
    if (n < t[2]) return 'afternoon'
    if (n < t[3]) return 'sunset'
    return 'dusk'
  })
  /** The sun travels between the stops in step with the clock; after Maghrib it is the moon. */
  const marker = computed(() => {
    const t = times.value, n = now.value
    let ang = 180, moon = true
    if (haveTimes.value) {
      if (n < t[0]) ang = 180
      else if (n >= t[4]) ang = Math.max(0, 8 - (n - t[4]) / 1800000)
      else {
        for (let j = 0; j < 4; j++) {
          if (n >= t[j] && n < t[j + 1]) {
            const f = (n - t[j]) / (t[j + 1] - t[j])
            ang = PRAYERS[j].ang + (PRAYERS[j + 1].ang - PRAYERS[j].ang) * f
          }
        }
        moon = n >= t[3]
      }
    }
    return { ...arcPoint(ang), moon }
  })

  // ── Tapping ──
  const popKey = ref('')
  const wiggleKey = ref('')
  const cheerKey = ref(0)
  let popTimer = null, wiggleTimer = null

  function tap (stop) {
    if (!stop.open) {
      wiggleKey.value = ''
      clearTimeout(wiggleTimer)
      requestAnimationFrame(() => { wiggleKey.value = stop.key })
      wiggleTimer = setTimeout(() => { wiggleKey.value = '' }, 600)
      return
    }
    const becoming = !done.value[stop.key]
    done.value = { ...done.value, [stop.key]: becoming }
    save()
    popKey.value = ''
    clearTimeout(popTimer)
    requestAnimationFrame(() => { popKey.value = stop.key })
    popTimer = setTimeout(() => { popKey.value = '' }, 600)
    if (!becoming) return
    cheerKey.value++
    if (starCount.value === 5) { chime(true); spawnConfetti() } else chime(false)
  }

  // ── Chime (Web Audio, no asset) ──
  let audioCtx = null
  function chime (grand) {
    if (!props.sound) return
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (!Ctx) return
      audioCtx = audioCtx || new Ctx()
      const ctx = audioCtx
      const notes = grand ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880]
      notes.forEach((f, i) => {
        const t = ctx.currentTime + i * 0.11
        const osc = ctx.createOscillator(), gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(f, t)
        gain.gain.setValueAtTime(0.14, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45)
        osc.connect(gain); gain.connect(ctx.destination)
        osc.start(t); osc.stop(t + 0.46)
      })
    } catch (_) { /* audio blocked: stars still work */ }
  }

  // ── Confetti ──
  const confetti = ref([])
  let confettiId = 0, confettiTimer = null
  function spawnConfetti () {
    const colors = opts.confettiColors || ['#FFD84D']
    confetti.value = Array.from({ length: 30 }, (_, i) => ({
      id: ++confettiId,
      color: colors[i % colors.length],
      left: Math.random() * 94 + 2,
      delay: Math.random() * 0.6,
      size: 22 + Math.round(Math.random() * 18),
    }))
    clearTimeout(confettiTimer)
    confettiTimer = setTimeout(() => { confetti.value = [] }, 3400)
  }

  // ── Footer rotation ──
  const reminderIndex = ref(0)
  const reminder = computed(() => REMINDERS[reminderIndex.value])
  let duaTimer = null
  function nextReminder () {
    reminderIndex.value = (reminderIndex.value + 1) % REMINDERS.length
    restartDuaTimer()
  }
  function restartDuaTimer () {
    clearInterval(duaTimer)
    const s = Number(props.duaSeconds) || 0
    if (s > 0) duaTimer = setInterval(() => { reminderIndex.value = (reminderIndex.value + 1) % REMINDERS.length }, s * 1000)
  }
  watch(() => props.duaSeconds, restartDuaTimer)

  // ── Stage ──
  const view = ref({ w: STAGE_W, h: STAGE_H, s: 1 })
  function fitStage () {
    const w = window.innerWidth, h = window.innerHeight
    const s = Math.min(w / STAGE_W, h / STAGE_H)
    view.value = { w: w / s, h: h / s, s }
  }
  const stageStyle = computed(() => ({
    width: view.value.w + 'px', height: view.value.h + 'px',
    transform: `scale(${view.value.s})`,
  }))
  /** The design block, centred on the screen. */
  const blockTop  = computed(() => Math.max(0, (view.value.h - STAGE_H) / 2))
  const blockLeft = computed(() => (view.value.w - STAGE_W) / 2)
  const blockStyle = computed(() => ({ left: blockLeft.value + 'px', top: blockTop.value + 'px' }))
  /** The ground band from design height `fromY` to the block's bottom, full width.
   *  Only stretched sideways, so scenery drawn in the block still sits on the hills. */
  const groundStyle = fromY => ({ top: blockTop.value + fromY + 'px', height: STAGE_H - fromY + 'px' })
  /** Whatever is left below the block on a tall screen, for the layout to fill with ground. */
  const underStyle = computed(() => ({ top: blockTop.value + STAGE_H + 'px', height: Math.max(0, view.value.h - blockTop.value - STAGE_H) + 'px' }))

  function loadFonts (id, href) {
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = href
    document.head.appendChild(link)
  }

  let clockTimer = null
  onMounted(() => {
    if (opts.fonts) loadFonts(opts.fonts.id, opts.fonts.href)
    load()
    fitStage()
    window.addEventListener('resize', fitStage)
    clockTimer = setInterval(() => { now.value = debugNow() }, 1000)
    restartDuaTimer()
  })
  onUnmounted(() => {
    window.removeEventListener('resize', fitStage)
    clearInterval(clockTimer)
    clearInterval(duaTimer)
    clearTimeout(popTimer); clearTimeout(wiggleTimer); clearTimeout(confettiTimer)
  })
  useDebugClock(() => { now.value = debugNow() })

  return {
    lang, rtl, dir, T, greeting, arcPath, arcPoint,
    now, clockMain, clockPeriod, gregorianDate, hijriDate,
    stops, starCount, nextLine, phase, marker,
    tap, popKey, wiggleKey, cheerKey, confetti,
    reminder, nextReminder,
    view, stageStyle, blockStyle, blockTop, groundStyle, underStyle,
  }
}
