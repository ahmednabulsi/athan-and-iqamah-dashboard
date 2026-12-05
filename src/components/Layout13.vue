<!--
  Layout 13: Salah Stars (kids), "Sun path" design.

  The five prayers sit along a sky arc like stops on the sun's path. A smiling sun
  (a sleepy moon after Maghrib) travels the arc in real time. The sky, hills and
  stars change with the part of the day the prayer times say it is. Each stop has
  an "I Prayed!" button that earns a star. The centre crest shows the clock, what
  comes next, and the five stars. The hadith / dua footer runs along the bottom.

  Stars are kept for one *salah day* (Fajr adhan to the next Fajr adhan, so an Isha
  tapped after midnight still counts for the right day) in localStorage, and reset
  on their own; there is no reset button for small fingers.

  Stop states, in priority order:
      done   coloured medallion with a gold star crown, green "Prayed!" button
      next   gold ring and glow, gently floating, countdown pill
      later  dashed "Later" (can't be ticked before its adhan)
      open   white medallion, "I Prayed!" button in the prayer's colour

  Each prayer shows one name: English, or Arabic when the layout language is Arabic.

  Stage: the design is 1280 x 800. The stage is scaled so that box fits, then grows
  to fill the rest of the screen: the sky, hills, header and footer stretch to the
  edges while the arc and crest stay centred at design size.

  Chromium 83 (the frames' WebView): no flex `gap`, no logical properties, no
  `inset`, no `aspect-ratio`, no `fit-content`: margins and physical sides only.
-->
<template>
  <div class="l13-root" :class="{ 'is-dim': darkMode }" :style="{ background: theme.sky }" :dir="dir" :lang="lang">
    <div class="l13-stage" :style="stageStyle">

      <!-- ══════════ SKY: far hill (stretches with the stage) ══════════ -->
      <svg class="hill" :style="hillStyle" viewBox="0 490 1280 310" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="l13-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="theme.farTop" /><stop offset="100%" :stop-color="theme.farBottom" />
          </linearGradient>
        </defs>
        <path d="M0 570 Q320 490 640 555 T1280 535 L1280 800 L0 800 Z" fill="url(#l13-far)" />
      </svg>

      <!-- ══════════ The design-size block: sparkles, clouds, mosque, arc ══════════ -->
      <svg class="block-svg" :style="blockStyle" width="1280" height="800" viewBox="0 0 1280 800" aria-hidden="true">
        <defs>
          <linearGradient id="l13-arc" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#7EE8FA" stop-opacity="0.7" />
            <stop offset="50%" stop-color="#FFE680" stop-opacity="0.95" />
            <stop offset="100%" stop-color="#D896FF" stop-opacity="0.7" />
          </linearGradient>
          <filter id="l13-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <g fill="#FFF6C3" :opacity="theme.stars">
          <path class="tw1" d="M180 110l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
          <path class="tw2" d="M340 75l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5z" />
          <path class="tw3" d="M920 82l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
          <path class="tw1" d="M1090 135l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5z" />
          <path class="tw2" d="M640 60l3.5 9 9 3.5-9 3.5-3.5 9-3.5-9-9-3.5 9-3.5z" />
          <circle class="tw3" cx="255" cy="185" r="3" />
          <circle class="tw1" cx="470" cy="115" r="2.5" />
          <circle class="tw2" cx="815" cy="118" r="3" />
          <circle class="tw3" cx="1010" cy="195" r="2.5" />
        </g>

        <g class="clouds" fill="rgba(255,255,255,0.14)">
          <path d="M130 230c0-18 15-32 34-32 7 0 13 2 18 5 6-14 21-24 38-24 23 0 42 18 42 40 0 2 0 4-.5 6 12 3 21.5 14 21.5 27 0 16-13 28-29 28H142c-16 0-28-12-28-27 0-12 7-21 16-23z" />
          <path d="M1020 215c0-15 13-27 29-27 6 0 11 1.5 15.5 4 5.5-12 18-20 33-20 20 0 36 15 36 34 0 1.8 0 3.5-.4 5.2 10.5 2.5 18.4 11.8 18.4 23 0 13.5-11 23.8-25 23.8h-96c-13.5 0-24-10.2-24-23 0-10 6-18 13.5-20z" />
        </g>

        <!-- The little mosque on the far hill, on the Dhuhr side. -->
        <g :fill="theme.castle" opacity="0.55" :transform="rtl ? 'translate(1280 0) scale(-1 1)' : null">
          <rect x="268" y="472" width="10" height="62" rx="3" />
          <path d="M266 472 Q273 454 280 472 Z" />
          <circle cx="273" cy="451" r="2.5" />
          <path d="M292 534 L292 504 Q322 462 352 504 L352 534 Z" />
          <path d="M322 465 L322 454" :stroke="theme.castle" stroke-width="2.5" stroke-linecap="round" />
          <circle cx="322" cy="452" r="3" />
          <rect x="364" y="478" width="10" height="56" rx="3" />
          <path d="M362 478 Q369 460 376 478 Z" />
          <circle cx="369" cy="457" r="2.5" />
        </g>
      </svg>

      <!-- ══════════ near meadow (stretches with the stage) ══════════ -->
      <svg class="hill" :style="hillStyle" viewBox="0 490 1280 310" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="l13-near" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="theme.nearTop" /><stop offset="100%" :stop-color="theme.nearBottom" />
          </linearGradient>
        </defs>
        <path d="M0 615 Q380 565 760 615 T1280 595 L1280 800 L0 800 Z" fill="url(#l13-near)" />
        <path d="M0 615 Q380 565 760 615 T1280 595" fill="none" stroke="rgba(255,245,190,0.28)" stroke-width="3" vector-effect="non-scaling-stroke" />
      </svg>

      <div class="under" :style="[underStyle, { background: theme.nearBottom }]"></div>

      <!-- ══════════ the fairy-dust arc ══════════ -->
      <svg class="block-svg" :style="blockStyle" width="1280" height="800" viewBox="0 0 1280 800" aria-hidden="true">
        <path :d="ARC" fill="none" stroke="rgba(255,230,128,0.18)" stroke-width="14" stroke-linecap="round" filter="url(#l13-glow)" />
        <path :d="ARC" fill="none" stroke="url(#l13-arc)" stroke-width="5" stroke-dasharray="3 16" stroke-linecap="round" />
      </svg>

      <!-- ══════════ HEADER ══════════ -->
      <header class="head">
        <div class="brand">
          <div class="hello"><span class="hello-ic">✨</span><span>{{ greeting }}</span></div>
          <h1 class="title">{{ T.title }}</h1>
        </div>
        <div class="date">
          <div class="date-g">{{ gregorianDate }}</div>
          <div v-if="hijriDate" class="date-h">🌙 {{ hijriDate }}</div>
        </div>
      </header>

      <div class="block" :style="blockStyle">
        <!-- ══════════ the travelling sun / moon ══════════ -->
        <div class="marker" :class="{ moon: marker.moon }" :style="{ left: marker.x - 38 + 'px', top: marker.y - 38 + 'px' }">
          <svg v-if="marker.moon" width="46" height="46" viewBox="0 0 36 36" aria-hidden="true">
            <path d="M26 22.5A11.5 11.5 0 1 1 13.5 8a9.2 9.2 0 0 0 12.5 14.5z" fill="#6B4800" />
            <path d="M14.5 17.5 Q16.5 19.5 18.5 17.5" fill="none" stroke="#FFF6D6" stroke-width="1.8" stroke-linecap="round" />
            <path d="M25 8l1.3 3.2 3.2 1.3-3.2 1.3L25 17l-1.3-3.2-3.2-1.3 3.2-1.3z" fill="#8A5A00" />
          </svg>
          <svg v-else width="46" height="46" viewBox="0 0 36 36" aria-hidden="true">
            <circle cx="13" cy="15.5" r="2.1" fill="#6B3E00" /><circle cx="23" cy="15.5" r="2.1" fill="#6B3E00" />
            <circle cx="12.3" cy="14.8" r="0.7" fill="#FFFFFF" /><circle cx="22.3" cy="14.8" r="0.7" fill="#FFFFFF" />
            <ellipse cx="10.2" cy="18.5" rx="2.3" ry="1.3" fill="#FF7A59" opacity="0.65" />
            <ellipse cx="25.8" cy="18.5" rx="2.3" ry="1.3" fill="#FF7A59" opacity="0.65" />
            <path d="M14.5 20 Q18 23.8 21.5 20" fill="none" stroke="#6B3E00" stroke-width="2.2" stroke-linecap="round" />
          </svg>
        </div>

        <!-- ══════════ centre crest: clock, what's next, the five stars ══════════ -->
        <div class="crest">
          <div class="crest-clock">
            <span class="crest-time num">{{ clockMain }}</span>
            <span v-if="clockPeriod" class="crest-ampm">{{ clockPeriod }}</span>
          </div>
          <div class="crest-next">✨ {{ nextLine }}</div>
          <div class="crest-stars" role="img" :aria-label="T.starsLabel(starCount)">
            <div v-for="i in 5" :key="i" class="cstar" :class="{ earned: i <= starCount }">
              <svg width="50" height="50" viewBox="0 0 24 24" aria-hidden="true">
                <path :d="BIG_STAR" :fill="i <= starCount ? '#FFD84D' : 'rgba(255,255,255,0.12)'" :stroke="i <= starCount ? '#FFF7CC' : 'rgba(255,255,255,0.45)'" stroke-width="1.6" stroke-linejoin="round" />
                <circle v-if="i <= starCount" cx="9.8" cy="9.2" r="1.2" fill="#FFFDF0" />
              </svg>
            </div>
          </div>
          <div class="crest-text">{{ starCount === 5 ? T.allFive : T.starsText(starCount) }}</div>
        </div>

        <!-- ══════════ the five stops ══════════ -->
        <section
          v-for="p in stops"
          :key="p.key"
          class="stop"
          :class="[`is-${p.state}`, { pop: popKey === p.key, wiggle: wiggleKey === p.key }]"
          :style="{ left: p.x - 97 + 'px', top: p.y - 52 + 'px' }"
          @click="tap(p)"
        >
          <div class="medal" :style="p.medalStyle">
            <svg width="56" height="56" viewBox="0 0 48 48" fill="none" :stroke="p.iconInk" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <template v-if="p.icon === 'fajr'"><path d="M8 34h32" /><path d="M14 34a10 10 0 0 1 20 0" /><path d="M24 12v6" /><path d="M20 15l4-4 4 4" /><path d="M10 26l3 1.5" /><path d="M38 26l-3 1.5" /><path d="M16 40h16" /></template>
              <template v-else-if="p.icon === 'dhuhr'"><circle cx="24" cy="24" r="8" /><path d="M24 6v4M24 38v4M6 24h4M38 24h4M11.3 11.3l2.8 2.8M33.9 33.9l2.8 2.8M11.3 36.7l2.8-2.8M33.9 14.1l2.8-2.8" /></template>
              <template v-else-if="p.icon === 'asr'"><circle cx="19" cy="19" r="6.5" /><path d="M19 5v3M5 19h3M9.1 9.1l2.1 2.1M28.9 9.1l-2.1 2.1" /><path d="M17 40h17a7 7 0 0 0 0-14 9 9 0 0 0-16.6 2A6 6 0 0 0 17 40z" :fill="p.cloudFill" /></template>
              <template v-else-if="p.icon === 'maghrib'"><path d="M8 32h32" /><path d="M14 32a10 10 0 0 1 20 0" /><path d="M24 10v7" /><path d="M20 13.5l4 4 4-4" /><path d="M10 24l3 1.5" /><path d="M38 24l-3 1.5" /><path d="M14 38h20" /></template>
              <template v-else-if="p.icon === 'isha'"><path d="M36 29.5A14 14 0 1 1 18.5 12 11 11 0 0 0 36 29.5z" /><path d="M33 9l1.2 2.8 2.8 1.2-2.8 1.2L33 17l-1.2-2.8-2.8-1.2 2.8-1.2z" /></template>
              <template v-else><path d="M10 40V22l14-10 14 10v18" /><path d="M20 40V30a4 4 0 0 1 8 0v10" /><path d="M24 6v6" /><path d="M6 40h36" /></template>
            </svg>
            <div v-if="p.state === 'done'" class="crown">
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path :d="STAR" fill="#593500" /></svg>
            </div>
          </div>

          <h2 class="name" :class="{ 'name-ar': rtl }">{{ p.label }}</h2>

          <div class="time">
            <span class="time-n num">{{ p.time }}</span>
            <span v-if="p.ampm" class="time-ap">{{ p.ampm }}</span>
          </div>
          <div class="detail">{{ p.detail }}</div>

          <button
            v-if="p.state === 'done' || p.state === 'open'"
            class="btn pray"
            type="button"
            :aria-pressed="p.state === 'done' ? 'true' : 'false'"
            :style="p.btnStyle"
          >{{ p.state === 'done' ? T.prayed : T.iPrayed }}</button>
          <div v-else-if="p.state === 'next'" class="btn soon">⏳ {{ p.untilText }}</div>
          <div v-else class="btn later">{{ T.later }}</div>
        </section>
      </div>

      <!-- ══════════ HADITH / DUA FOOTER ══════════ -->
      <footer v-if="starCount === 5" class="foot foot-win">
        <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true"><path :d="STAR" fill="#3A2A00" /></svg>
        <b>{{ T.allDone }}</b>
        <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true"><path :d="STAR" fill="#3A2A00" /></svg>
      </footer>
      <footer v-else class="foot" @click="nextReminder">
        <div class="foot-ic">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#3A2A00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" /><path d="M12 7l.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3z" /></svg>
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
import { computed } from 'vue'
import { STAR, salahStarsProps, useSalahStars } from '../utils/salahStars.js'

const props = defineProps(salahStarsProps)

const BIG_STAR = 'M12 2.4l2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.25l-5.81 3.05 1.11-6.47-4.7-4.58 6.5-.95z'

// Each prayer's colours: medallion tint, button gradient and its 3D edge.
const LOOK = {
  fajr:    { accent: '#3B82F6', grad: 'linear-gradient(180deg, #60A5FA 0%, #2563EB 100%)', shadow: '#1D4ED8',
             tint: 'linear-gradient(180deg, #FFFFFF 0%, #DBEAFE 100%)', flat: '#E6F0FF' },
  dhuhr:   { accent: '#F59E0B', grad: 'linear-gradient(180deg, #FCD34D 0%, #F59E0B 100%)', shadow: '#B45309',
             tint: 'linear-gradient(180deg, #FFFFFF 0%, #FEF3C7 100%)', flat: '#FEF3C7', btnInk: '#4A2B00' },
  asr:     { accent: '#F97316', grad: 'linear-gradient(180deg, #FB923C 0%, #EA580C 100%)', shadow: '#9A3412',
             tint: 'linear-gradient(180deg, #FFFFFF 0%, #FFEDD5 100%)', flat: '#FFEDD5' },
  maghrib: { accent: '#EC4899', grad: 'linear-gradient(180deg, #F472B6 0%, #DB2777 100%)', shadow: '#9D174D',
             tint: 'linear-gradient(180deg, #FFFFFF 0%, #FCE7F3 100%)', flat: '#FCE7F3' },
  isha:    { accent: '#8B5CF6', grad: 'linear-gradient(180deg, #A78BFA 0%, #7C3AED 100%)', shadow: '#5B21B6',
             tint: 'linear-gradient(180deg, #FFFFFF 0%, #EDE9FE 100%)', flat: '#EDE9FE' },
}

// The sky and land for each part of the day.
const THEMES = {
  night:     { sky: 'linear-gradient(180deg, #0D1233 0%, #1D2966 55%, #37307A 100%)',
               farTop: '#1E2759', farBottom: '#12183B', nearTop: '#16204A', nearBottom: '#0B1029', castle: '#0D1333', stars: 0.95 },
  morning:   { sky: 'linear-gradient(180deg, #1E4DB7 0%, #3888E8 55%, #84C5FF 100%)',
               farTop: '#2E7D6B', farBottom: '#1B524A', nearTop: '#246B58', nearBottom: '#133D34', castle: '#1B4B5A', stars: 0.25 },
  afternoon: { sky: 'linear-gradient(180deg, #1664C4 0%, #2B95F0 58%, #7AD1FF 100%)',
               farTop: '#389E63', farBottom: '#1F6B43', nearTop: '#2B8A53', nearBottom: '#165232', castle: '#1E614B', stars: 0.15 },
  sunset:    { sky: 'linear-gradient(180deg, #3B2667 0%, #9E3B7B 55%, #F58A51 100%)',
               farTop: '#4A2559', farBottom: '#2A1436', nearTop: '#361A45', nearBottom: '#1D0D26', castle: '#291136', stars: 0.55 },
  dusk:      { sky: 'linear-gradient(180deg, #1F1B4D 0%, #4E2A7A 55%, #8C3B78 100%)',
               farTop: '#2D1D54', farBottom: '#191033', nearTop: '#211440', nearBottom: '#110A24', castle: '#180E30', stars: 0.8 },
}

const {
  lang, rtl, dir, T, greeting, arcPath: ARC,
  clockMain, clockPeriod, gregorianDate, hijriDate,
  stops: rawStops, starCount, nextLine, phase, marker,
  tap, popKey, wiggleKey, confetti, reminder, nextReminder,
  stageStyle, blockStyle, groundStyle, underStyle,
} = useSalahStars(props, {
  arc: { cx: 640, cy: 490, rx: 520, ry: 340 },
  text: {
    en: { iPrayed: 'I Prayed! ✨', prayed: 'Prayed! ⭐', sleep: 'Fajr is next, sweet dreams!',
          starsText: n => `${n} of 5 wishing stars today`, allFive: '🎉 MashaAllah! All 5 Magic Stars! 🎉' },
    ar: { iPrayed: 'صلّيت! ✨', prayed: 'الحمد لله! ⭐', sleep: 'الفجر هي التالية، أحلامًا سعيدة!',
          starsText: n => `${n} من 5 نجوم اليوم`, allFive: '🎉 ما شاء الله! النجوم الخمس كلها! 🎉' },
  },
  confettiColors: ['#FFD84D', '#FFD84D', '#3B82F6', '#F59E0B', '#F97316', '#EC4899', '#8B5CF6'],
  fonts: { id: 'l13-fonts-v2', href: 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Fredoka:wght@600;700&family=Nunito:wght@700;800;900&family=Noto+Naskh+Arabic:wght@600;700&display=swap' },
})

const theme = computed(() => THEMES[phase.value])
const hillStyle = computed(() => groundStyle(490))

const stops = computed(() => rawStops.value.map(c => {
  const L = LOOK[c.key]
  const isDone = c.state === 'done'
  return {
    ...c,
    iconInk: isDone ? '#FFFFFF' : L.accent,
    cloudFill: isDone ? L.accent : L.flat,
    medalStyle: {
      background: isDone ? L.grad : L.tint,
      borderColor: isDone || c.state === 'next' ? '#FFE27A' : '#FFFFFF',
      boxShadow: (c.state === 'next'
        ? '0 0 0 6px #FFD84D, 0 0 28px 12px rgba(255, 216, 77, 0.55)'
        : '0 10px 22px rgba(0,0,0,0.32)') + ', inset 0 5px 10px rgba(255,255,255,0.55)',
    },
    btnStyle: {
      background: isDone ? 'linear-gradient(180deg, #34D399 0%, #059669 100%)' : L.grad,
      color: !isDone && L.btnInk ? L.btnInk : '#FFFFFF',
      boxShadow: `0 5px 0 ${isDone ? '#065F46' : L.shadow}, 0 10px 18px rgba(0,0,0,0.3)`,
    },
  }
}))
</script>

<style scoped>
.l13-root {
  position: absolute;
  top: 0; right: 0; bottom: 0; left: 0;
  overflow: hidden;
  background: #0F1430;
  font-family: 'Nunito', 'Cairo', 'Roboto', system-ui, sans-serif;
  color: #FFFFFF;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
.l13-root.is-dim::after {
  content: ''; position: absolute; top: 0; right: 0; bottom: 0; left: 0;
  background: rgba(0, 0, 0, .3); pointer-events: none; z-index: 60;
}
.num { direction: ltr; unicode-bidi: isolate; font-variant-numeric: tabular-nums; }
.l13-stage h1, .l13-stage h2 { margin: 0; }
.title, .crest-time, .crest-ampm, .crest-next, .name, .time-n, .btn, .foot-win b {
  font-family: 'Fredoka', 'Baloo 2', 'Cairo', sans-serif;
}
.name-ar, .foot-ar, .foot-text-ar { font-family: 'Noto Naskh Arabic', 'Cairo', serif; }
[lang='ar'] .title, [lang='ar'] .crest-next, [lang='ar'] .btn, [lang='ar'] .hello, [lang='ar'] .crest-text,
[lang='ar'] .date { font-family: 'Cairo', 'Noto Naskh Arabic', sans-serif; }

/* ── Stage and layers ── */
.l13-stage { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
.hill { position: absolute; left: 0; width: 100%; pointer-events: none; }
.block-svg { position: absolute; pointer-events: none; overflow: visible; }
.block { position: absolute; width: 1280px; height: 800px; }
.under { position: absolute; left: 0; width: 100%; }

/* ── Header ── */
.head {
  position: absolute; left: 36px; right: 36px; top: 24px; z-index: 5;
  display: flex; justify-content: space-between; align-items: flex-start;
}
.brand { display: flex; flex-direction: column; align-items: flex-start; }
.hello {
  display: flex; align-items: center;
  background: rgba(255,255,255,0.14); border: 1.5px solid rgba(255,230,128,0.4);
  padding: 4px 14px; border-radius: 999px; font-size: 16px; font-weight: 800; color: #FFF3B8;
  box-shadow: 0 4px 12px rgba(0,0,0,0.18); white-space: nowrap;
}
.hello-ic { margin-right: 8px; }
[dir='rtl'] .hello-ic { margin-right: 0; margin-left: 8px; }
.title {
  margin-top: 4px !important;
  font-weight: 700; font-size: 48px; line-height: 1.05; white-space: nowrap;
  background: linear-gradient(180deg, #FFFFFF 20%, #FFE27A 95%);
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 4px 0 rgba(22, 16, 56, 0.65));
}
.date {
  display: flex; flex-direction: column; align-items: flex-end;
  background: rgba(18, 24, 58, 0.45); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
  border: 2px solid rgba(255, 224, 115, 0.35); padding: 10px 20px; border-radius: 22px;
  box-shadow: 0 8px 20px rgba(0,0,0,0.22);
}
[dir='rtl'] .date { align-items: flex-start; }
.date-g { font-size: 19px; font-weight: 900; color: #FFFFFF; white-space: nowrap; }
.date-h { font-size: 16px; font-weight: 800; color: #FFD86B; margin-top: 2px; white-space: nowrap; }

/* ── Sparkles and clouds ── */
.tw1 { animation: l13-twinkle 2.4s ease-in-out infinite; }
.tw2 { animation: l13-twinkle 3.1s ease-in-out .8s infinite; }
.tw3 { animation: l13-twinkle 2.7s ease-in-out 1.5s infinite; }
.tw1, .tw2, .tw3 { transform-box: fill-box; transform-origin: center; }
.clouds { animation: l13-drift 9s ease-in-out infinite; }

/* ── Sun / moon ── */
.marker {
  position: absolute; width: 76px; height: 76px; border-radius: 50%; z-index: 2;
  display: flex; align-items: center; justify-content: center;
  background: radial-gradient(circle at 35% 35%, #FFF7B2 0%, #FACC15 65%, #F59E0B 100%);
  box-shadow: 0 0 0 10px rgba(250, 204, 21, 0.35), 0 0 28px 14px rgba(250, 204, 21, 0.22), inset 0 -6px 12px rgba(217,119,6,0.35);
  animation: l13-pulse 3.2s ease-in-out infinite;
  transition: left 1s linear, top 1s linear;
}
.marker.moon {
  background: radial-gradient(circle at 35% 35%, #FFFDF2 0%, #FDE68A 70%, #F59E0B 100%);
  box-shadow: 0 0 0 10px rgba(254, 240, 138, 0.24), 0 0 28px 14px rgba(254, 240, 138, 0.14), inset 0 -6px 12px rgba(217,119,6,0.35);
}

/* ── Centre crest ── */
.crest {
  position: absolute; left: 410px; top: 384px; width: 460px; box-sizing: border-box; z-index: 3;
  display: flex; flex-direction: column; align-items: center; text-align: center;
  background: linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(18,22,54,0.48) 100%);
  -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
  border: 2.5px solid rgba(255, 226, 122, 0.45); border-radius: 36px;
  padding: 18px 24px 20px;
  box-shadow: 0 16px 36px rgba(0,0,0,0.35), inset 0 2px 0 rgba(255,255,255,0.3);
}
.crest-clock { display: flex; align-items: baseline; direction: ltr; }
.crest-time { font-weight: 700; font-size: 92px; line-height: .9; letter-spacing: -1px; text-shadow: 0 5px 0 rgba(20, 24, 62, 0.55); }
.crest-ampm { font-weight: 700; font-size: 28px; color: #FFE27A; margin-left: 8px; }
.crest-next {
  margin-top: 10px; font-weight: 600; font-size: 23px; color: #3D2500; white-space: nowrap;
  background: linear-gradient(180deg, #FFF3B0 0%, #FFD24C 100%);
  padding: 6px 22px; border-radius: 999px;
  box-shadow: 0 4px 0 #B87B00, 0 8px 16px rgba(0,0,0,0.25);
}
.crest-stars { display: flex; direction: ltr; margin-top: 14px; }
.cstar { transform: scale(.95); transition: transform .35s cubic-bezier(.34,1.56,.64,1); }
.cstar + .cstar { margin-left: 10px; }
.cstar.earned { transform: scale(1.12); filter: drop-shadow(0 0 8px rgba(255, 216, 77, 0.85)); }
.crest-text { margin-top: 8px; font-size: 19px; font-weight: 900; color: #FFE27A; text-shadow: 0 2px 6px rgba(0,0,0,0.45); white-space: nowrap; }

/* ── Stops ── */
.stop {
  position: absolute; width: 194px; z-index: 4;
  display: flex; flex-direction: column; align-items: center; text-align: center;
  cursor: pointer;
}
.medal {
  position: relative; width: 104px; height: 104px; border-radius: 50%; box-sizing: border-box;
  border: 4px solid #FFFFFF; flex: none;
  display: flex; align-items: center; justify-content: center;
  transition: transform .25s cubic-bezier(.34,1.56,.64,1), background .3s;
}
.stop.is-next .medal { animation: l13-float 4s ease-in-out infinite; }
.stop:active .medal { transform: scale(1.08) rotate(-2deg); }
.crown {
  position: absolute; right: -8px; top: -8px; width: 42px; height: 42px; border-radius: 50%; box-sizing: border-box;
  background: linear-gradient(180deg, #FFF099 0%, #F5B82E 100%); border: 3px solid #FFFFFF;
  display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.35);
  animation: l13-crown .5s cubic-bezier(.34,1.56,.64,1);
}
.name {
  margin-top: 8px !important; font-weight: 700; font-size: 32px; line-height: 1.05;
  text-shadow: 0 3px 0 rgba(16, 20, 52, 0.6); white-space: nowrap;
}
.name-ar { font-size: 34px; line-height: 1.25; color: #FFE27A; text-shadow: 0 2px 6px rgba(0,0,0,0.55); margin-top: 4px !important; }
.time {
  margin-top: 6px; display: flex; align-items: baseline; direction: ltr;
  background: rgba(15, 20, 48, 0.42); padding: 2px 14px; border-radius: 999px;
  border: 1px solid rgba(255,255,255,0.18);
}
.time-n { font-weight: 700; font-size: 28px; line-height: 1.15; }
.time-ap { font-weight: 800; font-size: 14px; color: #FFE27A; margin-left: 4px; }
.detail {
  margin-top: 3px; font-size: 15px; font-weight: 800; color: rgba(255,255,255,0.8);
  text-shadow: 0 1px 4px rgba(0,0,0,0.5); white-space: nowrap;
}
.btn {
  margin-top: 8px; width: 174px; height: 50px; border-radius: 999px; box-sizing: border-box;
  display: flex; align-items: center; justify-content: center;
  font-weight: 700; font-size: 20px; white-space: nowrap;
}
.pray {
  padding: 0; border: 3px solid #FFFFFF; cursor: pointer;
  transition: transform .16s cubic-bezier(.34,1.56,.64,1), box-shadow .16s ease, filter .16s ease;
}
.stop:active .pray { transform: translateY(2px) scale(.96); }
.soon {
  border: 3px solid #FFF7CC; color: #4A2B00;
  background: linear-gradient(180deg, #FFE875 0%, #F5B82E 100%);
  box-shadow: 0 5px 0 #B37400, 0 10px 20px rgba(245,196,81,0.4);
}
.later {
  border: 2.5px dashed rgba(255,255,255,0.45); background: rgba(15, 20, 48, 0.28);
  color: #E2E8FF; font-weight: 600; font-size: 19px;
}
.stop.pop .medal { animation: l13-pop .45s cubic-bezier(.175, .885, .32, 1.275); }
.stop.wiggle { animation: l13-wiggle .5s ease-in-out; }

/* ── Footer ── */
.foot {
  position: absolute; left: 32px; right: 32px; bottom: 20px; height: 80px; z-index: 6;
  box-sizing: border-box; padding: 0 24px;
  display: flex; align-items: center; cursor: pointer;
  background: rgba(15, 20, 48, 0.62); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
  border: 2px solid rgba(255, 226, 122, 0.35); border-radius: 26px;
  box-shadow: 0 10px 26px rgba(0,0,0,0.3);
}
.foot-ic {
  width: 50px; height: 50px; border-radius: 16px; flex: none;
  background: linear-gradient(180deg, #FFF3B0 0%, #FFD24C 100%);
  display: flex; align-items: center; justify-content: center;
}
.foot-body { flex-grow: 1; min-width: 0; margin: 0 20px; }
.foot-text { font-size: 22px; font-weight: 800; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.foot-text-ar { font-size: 25px; color: #FFE27A; }
.foot-src { font-size: 14px; font-weight: 800; color: #C9D2F5; margin-top: 2px; }
.foot-ar { font-weight: 700; font-size: 25px; color: #FFE27A; white-space: nowrap; flex-shrink: 0; }
.foot-win {
  justify-content: center; cursor: default; color: #3A2A00;
  background: linear-gradient(180deg, #FFF3B0 0%, #FFD24C 100%); border-color: #FFF7CC;
  animation: l13-glow 1.8s ease-in-out infinite;
}
.foot-win b { font-weight: 700; font-size: 30px; margin: 0 16px; white-space: nowrap; }

/* ── Celebration ── */
.confetti { position: absolute; top: 0; right: 0; bottom: 0; left: 0; pointer-events: none; z-index: 40; overflow: hidden; }
.bit { position: absolute; top: -40px; animation: l13-fall 2.8s ease-out forwards; }

@keyframes l13-float   { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
@keyframes l13-twinkle { 0%, 100% { opacity: .35; transform: scale(.85); } 50% { opacity: 1; transform: scale(1.2); } }
@keyframes l13-pulse   { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.06); } }
@keyframes l13-drift   { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(18px); } }
@keyframes l13-pop     { 0% { transform: scale(.9); } 60% { transform: scale(1.12); } 100% { transform: scale(1); } }
@keyframes l13-crown   { 0% { transform: scale(0) rotate(-40deg); } 100% { transform: scale(1) rotate(0); } }
@keyframes l13-wiggle  { 0%, 100% { transform: rotate(0); } 25% { transform: rotate(-3deg); } 75% { transform: rotate(3deg); } }
@keyframes l13-glow    { 0%, 100% { box-shadow: 0 0 0 0 rgba(245,196,81,.6); } 50% { box-shadow: 0 0 0 10px rgba(245,196,81,0); } }
@keyframes l13-fall    { 0% { transform: translateY(0) rotate(0); opacity: 1; } 100% { transform: translateY(1400px) rotate(540deg); opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .tw1, .tw2, .tw3, .clouds, .marker, .stop.is-next .medal, .foot-win, .stop.pop .medal, .stop.wiggle, .bit, .crown { animation: none; }
}
</style>
