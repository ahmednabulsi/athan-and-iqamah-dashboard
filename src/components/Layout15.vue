<!--
  Layout 15: Salah Stars "Star Cards" (kids). The original Layout 13 design, kept as
  its own layout when Layout 13 became the sun path. Its stars are the same ones
  (same localStorage key), so a child keeps them when the look changes.

  Design: "Salah Stars · 10.1 frame" mockup (dark ground, five white prayer cards,
  line icons, Baloo 2 / Nunito / Noto Naskh Arabic).

  A touch-first board for a child's room: the five prayers as big cards, each with an
  "I Prayed!" button that earns a star. Stars are kept for one *salah day* (Fajr adhan
  to the next Fajr adhan, so an Isha tapped after midnight still counts for the right
  day) in localStorage, and reset on their own — no reset button for small fingers.

  Card states, in priority order:
      done   tinted card, white "Prayed!" button, gold star badge
      next   lifted, ringed in the prayer's colour, "UP NEXT" tag, countdown pill
      later  grey card, dashed "Later today" (can't be ticked before its adhan)
      open   white card, solid "I Prayed!" button (adhan has passed)

  Collecting all five sets off confetti and a chime. The footer rotates short hadith
  and duas.

  Drawn on a fixed stage (1280 x 800, or 800 x 1280 on a portrait panel, where the
  cards become five rows) and scaled to fit. Countdown and adhan screens come from the
  shared PrayerInterrupt overlay.

  Chromium 83 (the frames' WebView): no flex `gap`, no logical properties, no
  `inset`, no `aspect-ratio` — margins and physical sides only. Grid `gap` is fine.
-->
<template>
  <div
    class="l15-root"
    :class="{ 'is-dim': darkMode, 'is-portrait': portrait }"
    :style="rootStyle"
    :dir="dir"
    :lang="lang"
  >
    <div class="l15-stage" :style="stageStyle">

      <!-- ══════════ HEADER ══════════ -->
      <header class="head">
        <div class="brand">
          <div class="mascot">
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
              <path d="M17 4l.7 1.6 1.6.7-1.6.7L17 8.6l-.7-1.6-1.6-.7 1.6-.7z" fill="#F5C451" stroke="#F5C451" />
            </svg>
          </div>
          <div class="brand-text">
            <div class="greet">{{ greeting }}</div>
            <h1 class="title">{{ T.title }}</h1>
            <div v-if="hijriDate" class="hijri">{{ hijriDate }}</div>
          </div>
        </div>

        <div class="clock">
          <div class="clock-row">
            <span class="clock-time num">{{ clockMain }}</span>
            <span v-if="clockPeriod" class="clock-ampm">{{ clockPeriod }}</span>
          </div>
          <div class="clock-date">{{ gregorianDate }}</div>
        </div>

        <div class="meter-wrap">
          <div class="meter">
            <div class="meter-top">
              <span class="meter-label">{{ T.stars }}</span>
              <span class="meter-count num">{{ starCount }}/5</span>
            </div>
            <div class="meter-stars" role="img" :aria-label="T.starsLabel(starCount)">
              <svg v-for="i in 5" :key="i" width="38" height="38" viewBox="0 0 24 24" aria-hidden="true">
                <path :d="STAR" :fill="i <= starCount ? '#F5C451' : 'none'" :stroke="i <= starCount ? '#F5C451' : '#4A5585'" stroke-width="1.6" stroke-linejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      </header>

      <!-- ══════════ FIVE PRAYERS ══════════ -->
      <main class="grid">
        <section
          v-for="p in cards"
          :key="p.key"
          class="card"
          :class="[`c-${p.key}`, `is-${p.state}`, { pop: popKey === p.key, wiggle: wiggleKey === p.key }]"
          :style="p.style"
          @click="tap(p)"
        >
          <div v-if="p.state === 'next'" class="tag">{{ T.upNext }}</div>
          <div v-if="p.state === 'done'" class="badge-star">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path :d="STAR" fill="#3A2A00" /></svg>
          </div>

          <div class="ic" :style="{ background: p.tint }">
            <svg width="56" height="56" viewBox="0 0 48 48" fill="none" :stroke="p.accent" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <template v-if="p.icon === 'fajr'"><path d="M8 34h32" /><path d="M14 34a10 10 0 0 1 20 0" /><path d="M24 12v6" /><path d="M20 15l4-4 4 4" /><path d="M10 26l3 1.5" /><path d="M38 26l-3 1.5" /><path d="M16 40h16" /></template>
              <template v-else-if="p.icon === 'dhuhr'"><circle cx="24" cy="24" r="8" /><path d="M24 6v4M24 38v4M6 24h4M38 24h4M11.3 11.3l2.8 2.8M33.9 33.9l2.8 2.8M11.3 36.7l2.8-2.8M33.9 14.1l2.8-2.8" /></template>
              <template v-else-if="p.icon === 'asr'"><circle cx="19" cy="19" r="6.5" /><path d="M19 5v3M5 19h3M9.1 9.1l2.1 2.1M28.9 9.1l-2.1 2.1" /><path d="M17 40h17a7 7 0 0 0 0-14 9 9 0 0 0-16.6 2A6 6 0 0 0 17 40z" :fill="p.tint" /></template>
              <template v-else-if="p.icon === 'maghrib'"><path d="M8 32h32" /><path d="M14 32a10 10 0 0 1 20 0" /><path d="M24 10v7" /><path d="M20 13.5l4 4 4-4" /><path d="M10 24l3 1.5" /><path d="M38 24l-3 1.5" /><path d="M14 38h20" /></template>
              <template v-else-if="p.icon === 'isha'"><path d="M36 29.5A14 14 0 1 1 18.5 12 11 11 0 0 0 36 29.5z" /><path d="M33 9l1.2 2.8 2.8 1.2-2.8 1.2L33 17l-1.2-2.8-2.8-1.2 2.8-1.2z" /></template>
              <template v-else><path d="M10 40V22l14-10 14 10v18" /><path d="M20 40V30a4 4 0 0 1 8 0v10" /><path d="M24 6v6" /><path d="M6 40h36" /></template>
            </svg>
          </div>

          <div class="mid">
            <!-- One name: English, or Arabic when the layout language is Arabic. -->
            <div class="names">
              <div v-if="lang === 'ar'" class="ar-name" lang="ar" dir="rtl" :style="{ color: p.ink }">{{ p.arName }}</div>
              <h2 v-else class="en-name">{{ p.name }}</h2>
            </div>
            <div class="when">
              <div class="time-row">
                <span class="p-time num">{{ p.time }}</span>
                <span v-if="p.ampm" class="p-ampm">{{ p.ampm }}</span>
              </div>
              <div class="pill" :style="{ color: p.ink, background: p.tint }">{{ p.pill }}</div>
            </div>
          </div>

          <div class="spacer"></div>

          <div class="action">
            <button
              v-if="p.state === 'done' || p.state === 'open'"
              class="pray-btn"
              type="button"
              :aria-pressed="p.state === 'done' ? 'true' : 'false'"
              :style="p.btnStyle"
            >
              <svg v-if="p.state === 'done'" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              <span>{{ p.state === 'done' ? T.prayed : T.iPrayed }}</span>
            </button>
            <div v-else-if="p.state === 'next'" class="countdown" :style="{ background: p.tint, color: p.ink }">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5" /><path d="M9.5 2.5h5" /></svg>
              <span>{{ p.untilText }}</span>
            </div>
            <div v-else class="later">{{ T.later }}</div>
          </div>
        </section>
      </main>

      <!-- ══════════ HADITH / DUA FOOTER ══════════ -->
      <footer v-if="starCount === 5" class="foot foot-win">
        <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true"><path :d="STAR" fill="#3A2A00" /></svg>
        <b>{{ T.allDone }}</b>
        <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true"><path :d="STAR" fill="#3A2A00" /></svg>
      </footer>
      <footer v-else class="foot" @click="nextReminder">
        <div class="foot-ic">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#3A2A00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" /><path d="M12 7l.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3z" /></svg>
        </div>
        <div class="foot-body">
          <div v-if="lang !== 'ar'" class="foot-text">“{{ reminder.text }}”</div>
          <div v-else class="foot-text foot-text-ar" lang="ar">{{ reminder.arabic }}</div>
          <div class="foot-src">{{ reminder.source[lang] }}</div>
        </div>
        <div v-if="lang !== 'ar'" class="foot-ar" lang="ar" dir="rtl">{{ reminder.arabic }}</div>
      </footer>

      <!-- ══════════ CELEBRATION ══════════ -->
      <div class="confetti" aria-hidden="true">
        <svg
          v-for="c in confetti"
          :key="c.id"
          class="bit"
          :style="{ left: c.left + '%', animationDelay: c.delay + 's', width: c.size + 'px', height: c.size + 'px' }"
          viewBox="0 0 24 24"
        ><path :d="STAR" :fill="c.color" /></svg>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { withPrayerNames } from '../utils/mosqueOverrides.js'
import { debugNow, useDebugClock } from '../utils/debugClock.js'
import { formatClock, formatHijriLocalized, getPrayerDateTime } from '../utils/prayerTime.js'
import { jumuahDate } from '../utils/jumuah.js'

const props = defineProps({
  /** Always *today's* times. The dashboard swaps to tomorrow's after Isha iqamah,
   *  but a child still needs to tick off tonight's Isha, so this layout reads today. */
  prayerData:    Object,
  jumuahPrayers: { type: Array, default: () => [] },
  lang:          { type: String, default: 'en' },       // 'en' | 'ar'
  childName:     { type: String, default: '' },          // "Yusuf" -> "Assalamu Alaikum, Yusuf!"
  showRakah:     { type: Boolean, default: true },       // rak'ah count in the pill, else the iqamah time
  sound:         { type: Boolean, default: true },       // tap / celebration chimes
  ground:        { type: String, default: '#131A35' },   // page background
  duaSeconds:    { type: [Number, String], default: 20 },

  // ── Standard dashboard toggles ──
  timeFormat:  { type: String,  default: '12' },
  hijriOffset: { type: Number,  default: 0 },
  showHijri:   { type: Boolean, default: true },
  darkMode:    { type: Boolean, default: false },
})

const STAR = 'M12 2.8l2.8 5.7 6.3.9-4.55 4.45 1.07 6.27L12 17.15l-5.62 2.97 1.07-6.27L2.9 9.4l6.3-.9z'
const STORAGE_KEY = 'l13_salah_stars'

const TEXT = {
  en: {
    hello: 'Assalamu Alaikum!', helloName: n => `Assalamu Alaikum, ${n}!`, title: 'Salah Stars',
    stars: "TODAY'S STARS", starsLabel: n => `${n} of 5 stars earned today`,
    upNext: 'UP NEXT', iPrayed: 'I Prayed!', prayed: 'Prayed!', later: 'Later today',
    iqamah: 'Iqamah', allDone: "Masha'Allah! All 5 stars today!",
    in: (h, m) => (h ? `In ${h}h ${m}m` : m ? `In ${m} min` : 'Very soon!'),
  },
  ar: {
    hello: 'السلام عليكم!', helloName: n => `السلام عليكم يا ${n}!`, title: 'نجوم الصلاة',
    stars: 'نجوم اليوم', starsLabel: n => `${n} من 5 نجوم اليوم`,
    upNext: 'التالية', iPrayed: 'صلّيت!', prayed: 'الحمد لله!', later: 'لاحقًا اليوم',
    iqamah: 'الإقامة', allDone: 'ما شاء الله! النجوم الخمس كلها!',
    in: (h, m) => (h ? `بعد ${h} س ${m} د` : m ? `بعد ${m} دقيقة` : 'قريبًا جدًا!'),
  },
}

const PRAYERS = [
  { key: 'fajr',    isFajr: true,  isDhuhr: false, ar: 'الْفَجْر',   en: 'Fajr',
    period: { en: 'Dawn', ar: 'الفجر' },           rak: { en: '2 + 2',     ar: '٢ + ٢' },
    accent: '#3D6BE5', tint: '#E6EDFD', ink: '#1E3A8A' },
  { key: 'dhuhr',   isFajr: false, isDhuhr: true,  ar: 'الظُّهْر',   en: 'Dhuhr',
    period: { en: 'Noon', ar: 'الظهيرة' },         rak: { en: '4 + 4 + 2', ar: '٤ + ٤ + ٢' },
    accent: '#E89B0C', tint: '#FDF1D8', ink: '#7A4A00', btnInk: '#3A2400' },
  { key: 'asr',     isFajr: false, isDhuhr: false, ar: 'الْعَصْر',   en: 'Asr',
    period: { en: 'Afternoon', ar: 'العصر' },      rak: { en: '4',         ar: '٤' },
    accent: '#EE6A2E', tint: '#FDE7DC', ink: '#8A3410' },
  { key: 'maghrib', isFajr: false, isDhuhr: false, ar: 'الْمَغْرِب', en: 'Maghrib',
    period: { en: 'Sunset', ar: 'الغروب' },        rak: { en: '3 + 2',     ar: '٣ + ٢' },
    accent: '#E0466C', tint: '#FCE3EA', ink: '#8C1C3A' },
  { key: 'isha',    isFajr: false, isDhuhr: false, ar: 'الْعِشَاء',  en: 'Isha',
    period: { en: 'Night', ar: 'الليل' },          rak: { en: '4 + 2 + 3', ar: '٤ + ٢ + ٣' },
    accent: '#7656F0', tint: '#ECE6FE', ink: '#3F2A9E' },
]

const REMINDERS = [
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

const lang = computed(() => (props.lang === 'ar' ? 'ar' : 'en'))
const dir  = computed(() => (lang.value === 'ar' ? 'rtl' : 'ltr'))
const T    = computed(() => withPrayerNames(TEXT[lang.value]))
const greeting = computed(() => {
  const n = props.childName.trim()
  return n ? T.value.helloName(n) : T.value.hello
})

// ── Clock ─────────────────────────────────────────────────────────────────
const now = ref(debugNow())
const hour12 = computed(() => props.timeFormat !== '24')
const bareLocale = 'en-US'
const bare = d => formatClock(d, { hour12: hour12.value, seconds: false, period: false, locale: bareLocale })
const period = d => {
  if (!hour12.value || !d) return ''
  const am = d.getHours() < 12
  return lang.value === 'ar' ? (am ? 'ص' : 'م') : (am ? 'AM' : 'PM')
}
const clockMain   = computed(() => bare(now.value))
const clockPeriod = computed(() => period(now.value))
const gregorianDate = computed(() =>
  now.value.toLocaleDateString(lang.value === 'ar' ? 'ar-u-nu-latn' : 'en-US',
    { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }))
const hijriDate = computed(() =>
  props.showHijri ? formatHijriLocalized(now.value, props.hijriOffset, lang.value) : '')

// ── Prayer times ──────────────────────────────────────────────────────────
const at = (p, suffix, base) => {
  const raw = props.prayerData?.[`${p.key}_${suffix}`]
  return raw ? getPrayerDateTime(raw, p.isFajr, p.isDhuhr, base) : null
}

/** Before today's Fajr adhan it is still yesterday's salah day: last night's Isha
 *  can still be ticked, and every card is open. */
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

// ── Stars (persisted per salah day) ───────────────────────────────────────
const done = ref({})
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    done.value = saved && saved.day === dayKey.value ? (saved.done || {}) : {}
  } catch (_) { done.value = {} }
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ day: dayKey.value, done: done.value })) } catch (_) {}
}
watch(dayKey, load)   // a new salah day starts with no stars

const cards = computed(() => {
  const base = PRAYERS.map(p => {
    const adhanAt = at(p, 'azaan', now.value)
    let iqamahAt = at(p, 'iqamah', now.value)
    const jumuah = p.key === 'dhuhr' && isFriday.value
    if (jumuah && props.jumuahPrayers[0]?.time) {
      iqamahAt = jumuahDate(props.jumuahPrayers[0].time, now.value) || iqamahAt
    }
    const rak = jumuah ? (lang.value === 'ar' ? 'خطبة + ٢' : 'Khutbah + 2') : p.rak[lang.value]
    return {
      ...p,
      icon: jumuah ? 'jumuah' : p.key,
      arName: jumuah ? 'الْجُمُعَة' : p.ar,
      name: jumuah ? "Jumu'ah" : p.en,
      // "Dawn · 2 + 2", or with the rak'ah guide off just "Iqamah 6:10" (both won't fit).
      pill: props.showRakah || !iqamahAt
        ? `${p.period[lang.value]} · ${rak}`
        : `${T.value.iqamah} ${bare(iqamahAt)}`,
      time: adhanAt ? bare(adhanAt) : '—',
      ampm: period(adhanAt),
      adhanAt,
      open: beforeFajr.value || !adhanAt || adhanAt <= now.value,
      isDone: !!done.value[p.key],
    }
  })
  const next = beforeFajr.value ? null : base.find(c => c.adhanAt && c.adhanAt > now.value)
  return base.map(c => {
    const state = c.isDone ? 'done' : c === next ? 'next' : c.open ? 'open' : 'later'
    let untilText = ''
    if (state === 'next') {
      const mins = Math.max(0, Math.ceil((c.adhanAt - now.value) / 60000))
      untilText = T.value.in(Math.floor(mins / 60), mins % 60)
    }
    return {
      ...c,
      state,
      untilText,
      style: {
        background: state === 'done' ? c.tint : state === 'later' ? '#E9EBF5' : '#FFFFFF',
        boxShadow: state === 'next' ? `0 0 0 5px ${c.accent}, 0 18px 40px rgba(0,0,0,.35)` : '0 8px 22px rgba(0,0,0,.18)',
      },
      btnStyle: {
        borderColor: c.accent,
        background: state === 'done' ? '#FFFFFF' : c.accent,
        color: state === 'done' ? c.ink : (c.btnInk || '#FFFFFF'),
      },
    }
  })
})
const starCount = computed(() => cards.value.filter(c => c.isDone).length)

// ── Tapping ───────────────────────────────────────────────────────────────
const popKey = ref('')
const wiggleKey = ref('')
let popTimer = null, wiggleTimer = null

function tap(card) {
  if (!card.open) {
    wiggleKey.value = ''
    clearTimeout(wiggleTimer)
    requestAnimationFrame(() => { wiggleKey.value = card.key })
    wiggleTimer = setTimeout(() => { wiggleKey.value = '' }, 600)
    return
  }
  const becoming = !done.value[card.key]
  done.value = { ...done.value, [card.key]: becoming }
  save()
  popKey.value = ''
  clearTimeout(popTimer)
  requestAnimationFrame(() => { popKey.value = card.key })
  popTimer = setTimeout(() => { popKey.value = '' }, 400)
  if (!becoming) return
  if (starCount.value === 5) { chime(true); spawnConfetti() } else chime(false)
}

// ── Chime (Web Audio, no asset) ───────────────────────────────────────────
let audioCtx = null
function chime(grand) {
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

// ── Confetti (gold and prayer-colour stars) ───────────────────────────────
const confetti = ref([])
let confettiId = 0, confettiTimer = null
function spawnConfetti() {
  const colors = ['#F5C451', '#F5C451', '#3D6BE5', '#E89B0C', '#EE6A2E', '#E0466C', '#7656F0']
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

// ── Footer rotation ───────────────────────────────────────────────────────
const reminderIndex = ref(0)
const reminder = computed(() => REMINDERS[reminderIndex.value])
let duaTimer = null
function nextReminder() {
  reminderIndex.value = (reminderIndex.value + 1) % REMINDERS.length
  restartDuaTimer()
}
function restartDuaTimer() {
  clearInterval(duaTimer)
  const s = Number(props.duaSeconds) || 0
  if (s > 0) duaTimer = setInterval(() => { reminderIndex.value = (reminderIndex.value + 1) % REMINDERS.length }, s * 1000)
}
watch(() => props.duaSeconds, restartDuaTimer)

// ── Stage: 1280 x 800, or 800 x 1280 on a portrait panel ──────────────────
const portrait = ref(false)
const scale = ref(1)
function fitStage() {
  const w = window.innerWidth, h = window.innerHeight
  portrait.value = h > w
  const [sw, sh] = portrait.value ? [800, 1280] : [1280, 800]
  scale.value = Math.min(w / sw, h / sh)
}
const stageStyle = computed(() => ({ transform: `translate(-50%, -50%) scale(${scale.value})` }))
const rootStyle = computed(() => ({ background: /^#[0-9a-f]{3,8}$/i.test(props.ground) ? props.ground : '#131A35' }))

// Baloo 2 / Nunito / Noto Naskh Arabic. Offline it falls back to Cairo and the
// bundled stack, so this is decoration, not a dependency.
function loadFonts() {
  if (document.getElementById('l13-fonts')) return
  const link = document.createElement('link')
  link.id = 'l13-fonts'
  link.rel = 'stylesheet'
  link.href = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@600;700;800&family=Noto+Naskh+Arabic:wght@600;700&display=swap'
  document.head.appendChild(link)
}

let clockTimer = null
onMounted(() => {
  loadFonts()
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
</script>

<style scoped>
.l15-root {
  position: absolute;
  top: 0; right: 0; bottom: 0; left: 0;
  overflow: hidden;
  background: #131A35;
  font-family: 'Nunito', 'Cairo', 'Roboto', system-ui, sans-serif;
  color: #FFFFFF;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
.l15-root.is-dim::after {
  content: ''; position: absolute; top: 0; right: 0; bottom: 0; left: 0;
  background: rgba(0, 0, 0, .3); pointer-events: none; z-index: 60;
}
.num { direction: ltr; unicode-bidi: isolate; font-variant-numeric: tabular-nums; }
.l15-stage h1, .l15-stage h2 { margin: 0; }
.baloo, .title, .clock-time, .clock-ampm, .meter-count, .en-name, .p-time,
.pray-btn, .countdown, .later, .foot-win b {
  font-family: 'Baloo 2', 'Cairo', sans-serif;
}
.ar-name, .hijri:lang(ar), .foot-ar, .foot-text-ar { font-family: 'Noto Naskh Arabic', 'Cairo', serif; }

/* ── Stage ── */
.l15-stage {
  position: absolute; left: 50%; top: 50%;
  width: 1280px; height: 800px;
  box-sizing: border-box;
  padding: 28px 32px;
  display: flex; flex-direction: column;
  transform-origin: center center;
}
.is-portrait .l15-stage { width: 800px; height: 1280px; padding: 32px 28px; }

/* ── Header ── */
.head {
  flex: none; height: 112px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  grid-gap: 24px; gap: 24px;
}
.brand { display: flex; align-items: center; min-width: 0; }
.mascot {
  width: 76px; height: 76px; border-radius: 22px; background: #6C4CF1; flex: none;
  display: flex; align-items: center; justify-content: center;
}
.brand-text { margin-left: 18px; min-width: 0; }
[dir='rtl'] .brand-text { margin-left: 0; margin-right: 18px; }
.greet { font-size: 17px; font-weight: 700; color: #B9C2E8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.title { font-weight: 800; font-size: 44px; line-height: 1.05; letter-spacing: -0.5px; margin: 2px 0 !important; white-space: nowrap; }
.hijri { font-size: 16px; font-weight: 700; color: #F5C451; white-space: nowrap; }

.clock { display: flex; flex-direction: column; align-items: center; }
.clock-row { display: flex; align-items: baseline; }
.clock-time { font-weight: 800; font-size: 84px; line-height: .95; letter-spacing: -2px; }
.clock-ampm { font-weight: 700; font-size: 28px; color: #B9C2E8; margin-left: 8px; }
[dir='rtl'] .clock-ampm { margin-left: 0; margin-right: 8px; }
.clock-date { font-size: 18px; font-weight: 700; color: #B9C2E8; white-space: nowrap; }

.meter-wrap { display: flex; justify-content: flex-end; }
.meter {
  background: #1E2750; border-radius: 26px; padding: 16px 22px;
  display: flex; flex-direction: column; align-items: flex-end;
}
.meter-top { display: flex; align-items: baseline; margin-bottom: 8px; }
.meter-label { font-size: 15px; font-weight: 800; letter-spacing: 1.5px; color: #B9C2E8; }
.meter-count { font-weight: 800; font-size: 26px; color: #F5C451; margin-left: 8px; }
[dir='rtl'] .meter-count { margin-left: 0; margin-right: 8px; }
.meter-stars { display: flex; direction: ltr; }
.meter-stars svg + svg { margin-left: 6px; }

/* ── Cards ── */
.grid {
  flex: 1; min-height: 0;
  margin: 22px 0;
  padding-top: 14px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  grid-gap: 18px; gap: 18px;
}
.card {
  position: relative; min-height: 0; box-sizing: border-box;
  border-radius: 30px; color: #1B1F3B;
  padding: 26px 18px 18px;
  display: flex; flex-direction: column; align-items: center; text-align: center;
  cursor: pointer;
  transition: box-shadow .3s, background .3s, transform .3s;
}
.card.is-next { transform: translateY(-8px); }
.card.pop { animation: l13-pop .35s cubic-bezier(.175, .885, .32, 1.275); }
.card.wiggle { animation: l13-wiggle .5s ease-in-out; }

.tag {
  position: absolute; top: -15px; left: 50%; transform: translateX(-50%);
  background: #F5C451; color: #3A2A00; font-weight: 800; font-size: 14px; letter-spacing: 1px;
  padding: 5px 14px; border-radius: 999px; white-space: nowrap; z-index: 2;
}
.badge-star {
  position: absolute; top: 14px; right: 14px; width: 34px; height: 34px; border-radius: 50%;
  background: #F5C451; display: flex; align-items: center; justify-content: center;
}
[dir='rtl'] .badge-star { right: auto; left: 14px; }

.ic {
  width: 96px; height: 96px; border-radius: 50%; flex: none;
  display: flex; align-items: center; justify-content: center;
}
.card.is-done .ic { background: transparent !important; }

.mid { display: flex; flex-direction: column; align-items: center; }
.names { display: flex; flex-direction: column; align-items: center; }
.ar-name { font-weight: 700; font-size: 30px; line-height: 1.5; margin-top: 14px; }
.en-name { font-weight: 800; font-size: 38px; line-height: 1; margin-top: 14px !important; }
[lang='ar'] .ar-name { font-size: 40px; line-height: 1.4; }
.when { display: flex; flex-direction: column; align-items: center; }
.time-row { display: flex; align-items: baseline; margin-top: 14px; }
.p-time { font-weight: 800; font-size: 46px; line-height: 1; letter-spacing: -0.5px; }
.p-ampm { font-weight: 800; font-size: 19px; color: #4A5072; margin-left: 6px; }
[dir='rtl'] .p-ampm { margin-left: 0; margin-right: 6px; }
.pill {
  font-size: 20px; font-weight: 800; padding: 6px 16px; border-radius: 999px;
  margin-top: 14px; white-space: nowrap;
}
.card.is-done .pill { background: transparent !important; }
.spacer { flex-grow: 1; }

.action { width: 100%; }
.pray-btn, .countdown, .later {
  width: 100%; height: 60px; border-radius: 20px; box-sizing: border-box;
  display: flex; align-items: center; justify-content: center;
  font-weight: 800; font-size: 22px;
}
.pray-btn {
  margin: 0; padding: 0; border: 3px solid; cursor: pointer;
  transition: transform .15s ease;
}
.pray-btn:active { transform: scale(.96); }
.pray-btn > * + *, .countdown > * + * { margin-left: 8px; }
[dir='rtl'] .pray-btn > * + *, [dir='rtl'] .countdown > * + * { margin-left: 0; margin-right: 8px; }
.later { border: 3px dashed #C9CDE0; color: #5A6080; font-weight: 700; font-size: 20px; }

/* ── Footer ── */
.foot {
  flex: none; height: 86px; box-sizing: border-box;
  background: #1E2750; border-radius: 26px; padding: 0 28px;
  display: flex; align-items: center; cursor: pointer;
}
.foot-ic {
  width: 54px; height: 54px; border-radius: 16px; background: #F5C451; flex: none;
  display: flex; align-items: center; justify-content: center;
}
.foot-body { flex-grow: 1; min-width: 0; margin: 0 22px; }
.foot-text { font-size: 23px; font-weight: 700; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.foot-text-ar { font-size: 26px; color: #F5C451; }
.foot-src { font-size: 15px; font-weight: 700; color: #B9C2E8; margin-top: 2px; }
.foot-ar { font-weight: 700; font-size: 26px; color: #F5C451; white-space: nowrap; flex-shrink: 0; }

/* ── Celebration ── */
.confetti { position: absolute; top: 0; right: 0; bottom: 0; left: 0; pointer-events: none; z-index: 40; overflow: hidden; }
.bit { position: absolute; top: -40px; animation: l13-fall 2.6s ease-out forwards; }
.foot-win {
  justify-content: center; background: #F5C451; color: #3A2A00; cursor: default;
  animation: l13-glow 1.8s ease-in-out infinite;
}
.foot-win b { font-weight: 800; font-size: 30px; margin: 0 16px; white-space: nowrap; }

/* ── Portrait: header in two rows, cards as five full-width rows ── */
.is-portrait .head {
  height: auto;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: auto auto;
  grid-row-gap: 18px; row-gap: 18px;
}
.is-portrait .clock { grid-column: 1 / span 2; grid-row: 2; }
.is-portrait .meter-wrap { grid-column: 2; grid-row: 1; }
.is-portrait .grid {
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: repeat(5, minmax(0, 1fr));
  grid-gap: 16px; gap: 16px;
}
.is-portrait .card {
  flex-direction: row; text-align: left; padding: 14px 20px;
}
[dir='rtl'].is-portrait .card { text-align: right; }
.is-portrait .card.is-next { transform: none; }
.is-portrait .ic { width: 84px; height: 84px; }
.is-portrait .mid { flex-direction: row; align-items: center; margin-left: 18px; }
[dir='rtl'].is-portrait .mid { margin-left: 0; margin-right: 18px; }
.is-portrait .names { align-items: flex-start; width: 170px; }
.is-portrait .ar-name { margin-top: 0; font-size: 26px; line-height: 1.35; }
.is-portrait .en-name { font-size: 34px; margin-top: 0 !important; }
.is-portrait .when { align-items: flex-start; }
.is-portrait .time-row { margin-top: 0; }
.is-portrait .p-time { font-size: 42px; }
.is-portrait .pill { font-size: 17px; margin-top: 8px; padding: 4px 12px; }
.is-portrait .action { width: 196px; flex: none; }
.is-portrait .pray-btn, .is-portrait .countdown, .is-portrait .later { font-size: 20px; }
.is-portrait .tag { top: -13px; }
.is-portrait .foot { height: 110px; }
.is-portrait .foot-text { white-space: normal; font-size: 21px; }
.is-portrait .foot-ar { display: none; }
.is-portrait .foot-win b { font-size: 26px; }

@keyframes l13-pop    { 0% { transform: scale(.94); } 60% { transform: scale(1.04); } 100% { transform: scale(1); } }
@keyframes l13-wiggle { 0%, 100% { transform: rotate(0); } 25% { transform: rotate(-1.5deg); } 75% { transform: rotate(1.5deg); } }
@keyframes l13-glow   { 0%, 100% { box-shadow: 0 0 0 0 rgba(245,196,81,.6); } 50% { box-shadow: 0 0 0 10px rgba(245,196,81,0); } }
@keyframes l13-fall   { 0% { transform: translateY(0) rotate(0); opacity: 1; } 100% { transform: translateY(840px) rotate(540deg); opacity: 0; } }
.is-portrait .bit { animation-name: l13-fall-tall; }
@keyframes l13-fall-tall { 0% { transform: translateY(0) rotate(0); opacity: 1; } 100% { transform: translateY(1320px) rotate(540deg); opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .foot-win, .card.pop, .card.wiggle, .bit { animation: none; }
}
</style>
