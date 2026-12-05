<!--
  Layout 14: Salah Stars "Toon Town" (kids).

  The same game as Layout 13 (five stops on the sun's path, "I Prayed!" earns a
  star) drawn as a cartoon: thick ink outlines, flat bright skies, a spinning-rayed
  sun with a face, a sleepy moon, a tree and a little mosque on the hills.

  Life added on top of the mockup: the sun blinks and cheers ("Great job!") when a
  prayer is ticked, the moon rocks and breathes out z's, birds cross the day sky, a
  shooting star crosses the night one, the tree sways, the mosque window glows at
  night, earned stars bounce in, and the next prayer bobs.

  All the behaviour (salah day, stars, states, sun position, footer, stage) lives in
  utils/salahStars.js, shared with Layout 13, so the two layouts share the child's
  stars. One name per prayer: English, or Arabic when the layout language is Arabic.

  Chromium 83 (the frames' WebView): no flex `gap`, no logical properties, no
  `inset`, no `aspect-ratio`: margins and physical sides only.
-->
<template>
  <div class="l14-root" :class="{ 'is-dim': darkMode }" :style="{ background: look.sky }" :dir="dir" :lang="lang">
    <div class="l14-stage" :style="stageStyle">

      <!-- ══════════ night twinkles and a shooting star ══════════ -->
      <svg v-if="isNight" class="block-svg" :style="blockStyle" width="1280" height="560" viewBox="0 0 1280 560" aria-hidden="true">
        <g fill="#FFE9A8" stroke="#1B1F3B" stroke-width="2" stroke-linejoin="round">
          <path class="tw" d="M460 140l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" />
          <path class="tw" style="animation-delay: .8s" d="M830 120l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
          <path class="tw" style="animation-delay: 1.4s" d="M210 200l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
          <path class="tw" style="animation-delay: .4s" d="M1090 200l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" />
          <path class="tw" style="animation-delay: 1.9s" d="M560 300l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" />
          <path class="tw" style="animation-delay: 1.1s" d="M760 330l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" />
          <path class="tw" style="animation-delay: 2.2s" d="M640 90l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" />
        </g>
        <g class="shoot">
          <path d="M0 0 L-90 -34" stroke="#FFE9A8" stroke-width="5" stroke-linecap="round" opacity="0.7" />
          <circle r="6" fill="#FFE9A8" stroke="#1B1F3B" stroke-width="2.5" />
        </g>
      </svg>

      <!-- ══════════ clouds ══════════ -->
      <div class="block" :style="blockStyle">
        <svg class="drift cloud1" width="160" height="80" viewBox="0 0 160 80" aria-hidden="true">
          <path :d="CLOUD" :fill="look.cloud" stroke="#1B1F3B" stroke-width="5" stroke-linejoin="round" />
        </svg>
        <svg class="drift cloud2" width="130" height="66" viewBox="0 0 160 80" aria-hidden="true">
          <path :d="CLOUD" :fill="look.cloud" stroke="#1B1F3B" stroke-width="5" stroke-linejoin="round" />
        </svg>
        <!-- birds on the day sky -->
        <template v-if="!isNight">
          <svg class="bird b1" width="44" height="24" viewBox="0 0 44 24" aria-hidden="true">
            <path class="wing" d="M3 14 Q12 3 22 13 Q32 3 41 14" fill="none" stroke="#1B1F3B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <svg class="bird b2" width="34" height="19" viewBox="0 0 44 24" aria-hidden="true">
            <path class="wing" d="M3 14 Q12 3 22 13 Q32 3 41 14" fill="none" stroke="#1B1F3B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </template>
      </div>

      <!-- ══════════ hills (reach every edge) ══════════ -->
      <svg class="hill" :style="hillStyle" viewBox="0 560 1280 240" preserveAspectRatio="none" aria-hidden="true">
        <ellipse cx="300" cy="900" rx="640" ry="300" :fill="look.hillBack" stroke="#1B1F3B" stroke-width="6" vector-effect="non-scaling-stroke" />
        <ellipse cx="1060" cy="920" rx="580" ry="285" :fill="look.hillFront" stroke="#1B1F3B" stroke-width="6" vector-effect="non-scaling-stroke" />
      </svg>

      <!-- below the hills on a tall screen: back hill left, front hill right -->
      <div class="under" :style="[underStyle, { background: `linear-gradient(90deg, ${look.hillBack} 0, ${look.hillBack} 41.5%, #1B1F3B 41.5%, #1B1F3B 41.9%, ${look.hillFront} 41.9%)` }]"></div>

      <!-- ══════════ tree, mosque, the dotted arc ══════════ -->
      <svg class="block-svg" :style="blockStyle" width="1280" height="800" viewBox="0 0 1280 800" aria-hidden="true">
        <g :transform="rtl ? 'translate(1280 0) scale(-1 1)' : null">
          <g class="tree">
            <rect x="318" y="612" width="16" height="44" rx="4" fill="#A8663A" stroke="#1B1F3B" stroke-width="4" />
            <circle cx="326" cy="596" r="32" :fill="look.tree" stroke="#1B1F3B" stroke-width="5" />
            <circle cx="314" cy="588" r="7" fill="#FFFFFF" opacity="0.35" />
          </g>
          <g stroke="#1B1F3B" stroke-width="5" stroke-linejoin="round">
            <rect x="996" y="590" width="22" height="104" rx="4" fill="#FFF4D6" />
            <path d="M992 592l15-26 15 26z" fill="#FF8A4C" />
            <rect x="884" y="640" width="104" height="56" rx="6" fill="#FFF4D6" />
            <path d="M900 642a36 36 0 0 1 72 0z" fill="#3FB8A9" />
            <path d="M936 606v-14" fill="none" />
            <path d="M922 696v-24a14 14 0 0 1 28 0v24" fill="#6C4CF1" />
          </g>
          <path d="M940 586a6 6 0 1 1-4-10 5 5 0 0 0 4 10z" fill="#FFD64F" stroke="#1B1F3B" stroke-width="2.5" />
          <rect class="window" :class="{ lit: isNight }" x="1001" y="608" width="12" height="16" rx="6" :fill="look.window" stroke="#1B1F3B" stroke-width="3" />
        </g>
        <path :d="ARC" fill="none" stroke="#1B1F3B" stroke-width="14" stroke-dasharray="0 26" stroke-linecap="round" />
        <path :d="ARC" fill="none" stroke="#FFFFFF" stroke-width="8" stroke-dasharray="0 26" stroke-linecap="round" />
      </svg>

      <!-- ══════════ HEADER ══════════ -->
      <header class="head">
        <div class="brand">
          <div class="hello">{{ greeting }}</div>
          <h1 class="title toon">{{ T.title }}</h1>
        </div>
        <div class="date">
          <div class="date-g">{{ gregorianDate }}</div>
          <div v-if="hijriDate" class="date-h toon-sm">{{ hijriDate }}</div>
        </div>
      </header>

      <div class="block" :style="blockStyle">
        <!-- ══════════ the sun / moon ══════════ -->
        <div class="marker" :style="{ left: marker.x - 55 + 'px', top: marker.y - 55 + 'px' }">
          <svg v-if="!marker.moon" class="sun" width="110" height="110" viewBox="0 0 110 110" aria-hidden="true">
            <g class="rays">
              <path :d="RAYS" stroke="#1B1F3B" stroke-width="13" stroke-linecap="round" />
              <path :d="RAYS" stroke="#FFB020" stroke-width="6" stroke-linecap="round" />
            </g>
            <circle cx="55" cy="55" r="30" fill="#FFD64F" stroke="#1B1F3B" stroke-width="5" />
            <g class="eyes">
              <circle cx="45" cy="51" r="4.5" fill="#1B1F3B" /><circle cx="65" cy="51" r="4.5" fill="#1B1F3B" />
              <circle cx="46.5" cy="49.5" r="1.4" fill="#FFFFFF" /><circle cx="66.5" cy="49.5" r="1.4" fill="#FFFFFF" />
            </g>
            <path v-if="cheering" d="M44 59q11 14 22 0z" fill="#1B1F3B" stroke="#1B1F3B" stroke-width="3" stroke-linejoin="round" />
            <path v-else d="M45 61q10 10 20 0" fill="none" stroke="#1B1F3B" stroke-width="4" stroke-linecap="round" />
            <circle cx="37" cy="61" r="5" fill="#FF8A7A" opacity="0.8" /><circle cx="73" cy="61" r="5" fill="#FF8A7A" opacity="0.8" />
          </svg>
          <template v-else>
            <svg class="moon" width="110" height="110" viewBox="0 0 110 110" aria-hidden="true">
              <path d="M66 14A42 42 0 1 0 96 72A34 34 0 1 1 66 14z" fill="#FFE9A8" stroke="#1B1F3B" stroke-width="5" stroke-linejoin="round" />
              <path d="M38 56q6 6 12 0" fill="none" stroke="#1B1F3B" stroke-width="4" stroke-linecap="round" />
              <circle cx="36" cy="68" r="5" fill="#FF8A7A" opacity="0.8" />
            </svg>
            <div class="zzz" aria-hidden="true"><span class="z z1">z</span><span class="z z2">z</span><span class="z z3">Z</span></div>
          </template>
          <div v-if="cheering" :key="cheerKey" class="cheer">{{ cheerText }}</div>
        </div>

        <!-- ══════════ centre: clock bubble and stars ══════════ -->
        <div class="centre">
          <div class="bubble">
            <div class="bubble-clock">
              <span class="clock num">{{ clockMain }}</span>
              <span v-if="clockPeriod" class="ampm">{{ clockPeriod }}</span>
            </div>
            <div class="next">{{ nextLine }}</div>
          </div>
          <div class="stars" role="img" :aria-label="T.starsLabel(starCount)">
            <svg v-for="i in 5" :key="i + (i <= starCount ? 'on' : 'off')" class="star" :class="{ earned: i <= starCount }" width="58" height="58" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2.4l2.9 5.8 6.4.95-4.650 4.5 1.1 6.4L12 17l-5.75 3.05 1.1-6.4L2.7 9.15l6.4-.95z" :fill="i <= starCount ? '#FFD64F' : '#FFFFFF'" stroke="#1B1F3B" stroke-width="1.8" stroke-linejoin="round" />
            </svg>
          </div>
          <div class="stars-text toon-sm">{{ starCount === 5 ? T.allFive : T.starsText(starCount) }}</div>
        </div>

        <!-- ══════════ the five stops ══════════ -->
        <section
          v-for="p in stops"
          :key="p.key"
          class="stop"
          :class="[`is-${p.state}`, { pop: popKey === p.key, wiggle: wiggleKey === p.key }]"
          :style="{ left: p.x - 95 + 'px', top: p.y - 52 + 'px' }"
          @click="tap(p)"
        >
          <div class="medal" :style="p.medalStyle">
            <svg width="64" height="64" viewBox="0 0 48 48" stroke="#1B1F3B" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <template v-if="p.icon === 'fajr'"><path d="M24 13v-5M13.5 17.5l-3.5-3.5M34.5 17.5l3.5-3.5" fill="none" /><path d="M12 32a12 12 0 0 1 24 0z" fill="#FFD64F" /><path d="M4 34q10-6 20-1t20-1v10H4z" fill="#6CCB77" /></template>
              <template v-else-if="p.icon === 'dhuhr'"><path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.5 10.5l3.5 3.5M34 34l3.5 3.5M10.5 37.5l3.5-3.5M34 14l3.5-3.5" fill="none" /><circle cx="24" cy="24" r="10" fill="#FFD64F" /></template>
              <template v-else-if="p.icon === 'asr'"><path d="M18 5v3M5 18h3M8.8 8.8l2.1 2.1M27.2 8.8l-2.1 2.1" fill="none" /><circle cx="18" cy="18" r="8" fill="#FFD64F" /><path d="M15 40h19a7 7 0 0 0 0-14 9 9 0 0 0-16.6 2.4A6 6 0 0 0 15 40z" fill="#FFFFFF" /></template>
              <template v-else-if="p.icon === 'maghrib'"><path d="M9 30a15 15 0 0 1 30 0z" fill="#FF8A4C" /><path d="M5 30h38" fill="none" /><path d="M10 36h28M16 41h16" fill="none" stroke="#3D6BE5" /></template>
              <template v-else-if="p.icon === 'isha'"><path d="M35 31A14 14 0 1 1 20 11a11 11 0 0 0 15 20z" fill="#FFD64F" /><path d="M36 8l1.5 3.5 3.5 1.5-3.5 1.5L36 18l-1.5-3.5L31 13l3.5-1.5z" fill="#FFD64F" stroke-width="2" /></template>
              <template v-else><path d="M10 40V22l14-10 14 10v18z" fill="#FFF4D6" /><path d="M20 40V30a4 4 0 0 1 8 0v10" fill="#6C4CF1" /><path d="M24 6v6" fill="none" /></template>
            </svg>
            <div v-if="p.state === 'done'" class="check">
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#1B1F3B" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
            </div>
          </div>

          <h2 class="name toon" :class="{ 'name-ar': rtl }">{{ p.label }}</h2>
          <div class="time toon-sm">
            <span class="time-n num">{{ p.time }}</span>
            <span v-if="p.ampm" class="time-ap">{{ p.ampm }}</span>
          </div>
          <div class="detail toon-sm">{{ p.detail }}</div>

          <button
            v-if="p.state === 'done' || p.state === 'open'"
            class="btn pray toon-sm"
            type="button"
            :aria-pressed="p.state === 'done' ? 'true' : 'false'"
            :style="{ background: p.btnBg }"
          >{{ p.state === 'done' ? T.prayed : T.iPrayed }}</button>
          <div v-else-if="p.state === 'next'" class="btn soon">{{ p.untilText }}</div>
          <div v-else class="btn later">{{ T.later }}</div>
        </section>
      </div>

      <!-- ══════════ HADITH / DUA FOOTER ══════════ -->
      <footer v-if="starCount === 5" class="foot foot-win">
        <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true"><path :d="STAR" fill="#FFD64F" stroke="#1B1F3B" stroke-width="1.8" stroke-linejoin="round" /></svg>
        <b>{{ T.allDone }}</b>
        <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true"><path :d="STAR" fill="#FFD64F" stroke="#1B1F3B" stroke-width="1.8" stroke-linejoin="round" /></svg>
      </footer>
      <footer v-else class="foot" @click="nextReminder">
        <div class="foot-ic">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1B1F3B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" /><path d="M12 7l.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3z" /></svg>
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
        ><path :d="STAR" :fill="c.color" stroke="#1B1F3B" stroke-width="1.6" stroke-linejoin="round" /></svg>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { STAR, salahStarsProps, useSalahStars } from '../utils/salahStars.js'

const props = defineProps(salahStarsProps)

const CLOUD = 'M30 66h96a20 20 0 0 0 2-40 30 30 0 0 0-56-8A22 22 0 0 0 34 34a16 16 0 0 0-4 32z'
const RAYS = 'M93 55L103 55M81.9 81.9L88.9 88.9M55 93L55 103M28.1 81.9L21.1 88.9M17 55L7 55M28.1 28.1L21.1 21.1M55 17L55 7M81.9 28.1L88.9 21.1'

// Each prayer's colour: the medallion tint, and its fill once prayed.
const LOOK = {
  fajr:    { accent: '#3D6BE5', tint: '#E6EDFD' },
  dhuhr:   { accent: '#E8900C', tint: '#FFF3D1' },
  asr:     { accent: '#EE6A2E', tint: '#FFE6D9' },
  maghrib: { accent: '#E0466C', tint: '#FFE0E8' },
  isha:    { accent: '#7656F0', tint: '#ECE6FE' },
}
const SKY = { night: '#24306B', morning: '#5B8BEA', afternoon: '#4FB3F2', sunset: '#F2A05A', dusk: '#7A4A9E' }
const CHEERS = {
  en: ['Great job!', 'MashaAllah!', 'Keep shining!', 'Super star!', 'Well done!'],
  ar: ['أحسنت!', 'ما شاء الله!', 'رائع!', 'بارك الله فيك!', 'نجم!'],
}

const {
  lang, rtl, dir, T, greeting, arcPath: ARC,
  clockMain, clockPeriod, gregorianDate, hijriDate,
  stops: rawStops, starCount, nextLine, phase, marker,
  tap, popKey, wiggleKey, cheerKey, confetti, reminder, nextReminder,
  stageStyle, blockStyle, groundStyle, underStyle,
} = useSalahStars(props, {
  arc: { cx: 640, cy: 490, rx: 520, ry: 340 },
  text: {
    en: { sleep: 'Fajr is next, sleep well!', starsText: n => `${n} of 5 stars today`, allFive: 'MashaAllah! All 5 stars!' },
    ar: { sleep: 'الفجر هي التالية، نومًا هنيئًا!', starsText: n => `${n} من 5 نجوم اليوم`, allFive: 'ما شاء الله! النجوم الخمس!' },
  },
  confettiColors: ['#FFD64F', '#FFD64F', '#3D6BE5', '#E8900C', '#EE6A2E', '#E0466C', '#7656F0', '#3FB8A9'],
  fonts: { id: 'l14-fonts', href: 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Noto+Naskh+Arabic:wght@700&display=swap' },
})

/** Night from Maghrib to Fajr: stars out, window lit, darker hills. */
const isNight = computed(() => phase.value === 'night' || phase.value === 'dusk')
const look = computed(() => ({
  sky:       SKY[phase.value],
  cloud:     isNight.value ? '#B9C2E8' : '#FFFFFF',
  hillBack:  isNight.value ? '#2F7A52' : '#7BD389',
  hillFront: isNight.value ? '#246343' : '#5CC46A',
  tree:      isNight.value ? '#2E8A4E' : '#3FAE5A',
  window:    isNight.value ? '#FFD64F' : '#B9E6F7',
}))
const hillStyle = computed(() => groundStyle(560))

const stops = computed(() => rawStops.value.map(c => {
  const L = LOOK[c.key]
  const isDone = c.state === 'done'
  return {
    ...c,
    medalStyle: {
      background: isDone ? L.accent : L.tint,
      boxShadow: c.state === 'next' ? '0 6px 0 #1B1F3B, 0 0 0 10px rgba(255,214,79,0.75)' : '0 6px 0 #1B1F3B',
    },
    btnBg: isDone ? '#3FB8A9' : L.accent,
  }
}))

// ── The sun cheers for a moment each time a prayer is ticked ──
const cheering = ref(false)
const cheerText = ref('')
let cheerTimer = null
watch(cheerKey, () => {
  const list = CHEERS[lang.value]
  cheerText.value = list[Math.floor(Math.random() * list.length)]
  cheering.value = true
  clearTimeout(cheerTimer)
  cheerTimer = setTimeout(() => { cheering.value = false }, 2400)
})
onUnmounted(() => clearTimeout(cheerTimer))
</script>

<style scoped>
.l14-root {
  position: absolute;
  top: 0; right: 0; bottom: 0; left: 0;
  overflow: hidden;
  background: #24306B;
  font-family: 'Fredoka', 'Cairo', system-ui, sans-serif;
  color: #FFFFFF;
  transition: background 1s ease;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
.l14-root.is-dim::after {
  content: ''; position: absolute; top: 0; right: 0; bottom: 0; left: 0;
  background: rgba(0, 0, 0, .3); pointer-events: none; z-index: 60;
}
.num { direction: ltr; unicode-bidi: isolate; font-variant-numeric: tabular-nums; }
.l14-stage h1, .l14-stage h2 { margin: 0; }
[lang='ar'] .l14-stage { font-family: 'Cairo', 'Noto Naskh Arabic', sans-serif; }
.name-ar, .foot-ar, .foot-text-ar { font-family: 'Noto Naskh Arabic', 'Cairo', serif; }

.toon { text-shadow: 0 4px 0 #1B1F3B, 2px 0 0 #1B1F3B, -2px 0 0 #1B1F3B, 0 -2px 0 #1B1F3B, 2px 2px 0 #1B1F3B, -2px 2px 0 #1B1F3B, 2px -2px 0 #1B1F3B, -2px -2px 0 #1B1F3B; }
.toon-sm { text-shadow: 0 3px 0 #1B1F3B, 1.5px 0 0 #1B1F3B, -1.5px 0 0 #1B1F3B, 0 -1.5px 0 #1B1F3B, 1.5px 1.5px 0 #1B1F3B, -1.5px 1.5px 0 #1B1F3B, 1.5px -1.5px 0 #1B1F3B, -1.5px -1.5px 0 #1B1F3B; }

/* ── Stage and layers ── */
.l14-stage { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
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
  background: #FFFFFF; color: #1B1F3B; border: 4px solid #1B1F3B; border-radius: 20px 20px 20px 6px;
  padding: 3px 14px; font-weight: 600; font-size: 19px; box-shadow: 0 4px 0 #1B1F3B; white-space: nowrap;
  animation: l14-hello 6s ease-in-out infinite; transform-origin: 0 100%;
}
[dir='rtl'] .hello { border-radius: 20px 20px 6px 20px; transform-origin: 100% 100%; }
.title { margin-top: 4px !important; font-weight: 700; font-size: 54px; line-height: 1.05; color: #FFD64F; letter-spacing: .5px; white-space: nowrap; }
.date { display: flex; flex-direction: column; align-items: flex-end; }
[dir='rtl'] .date { align-items: flex-start; }
.date-g {
  background: #FFFFFF; color: #1B1F3B; border: 4px solid #1B1F3B; border-radius: 18px;
  padding: 4px 16px; font-weight: 700; font-size: 20px; box-shadow: 0 4px 0 #1B1F3B; white-space: nowrap;
}
.date-h { margin-top: 6px; font-size: 20px; font-weight: 700; color: #FFD64F; white-space: nowrap; }

/* ── Sky life ── */
.tw { animation: l14-twinkle 2.4s ease-in-out infinite; }
.shoot { animation: l14-shoot 11s linear 3s infinite; opacity: 0; }
.drift { position: absolute; animation: l14-drift 9s ease-in-out infinite; }
.cloud1 { left: 380px; top: 150px; }
.cloud2 { left: 790px; top: 132px; animation-delay: -4s; }
.bird { position: absolute; left: 0; top: 0; animation: l14-fly 26s linear infinite; }
.b1 { animation-delay: -6s; }
.b2 { animation-delay: -9s; animation-duration: 30s; }
.wing { animation: l14-flap .5s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: center; }
[dir='rtl'] .bird { animation-name: l14-fly-rtl; }
.tree { animation: l14-sway 4.5s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
.window.lit { animation: l14-glow-win 2.6s ease-in-out infinite; }

/* ── Sun / moon ── */
.marker { position: absolute; width: 110px; height: 110px; z-index: 2; transition: left 1s linear, top 1s linear; }
.marker svg { display: block; }
.rays { transform-origin: 55px 55px; animation: l14-spin 18s linear infinite; }
.eyes { animation: l14-blink 5s infinite; transform-origin: 55px 51px; }
.moon { animation: l14-rock 5s ease-in-out infinite; transform-origin: 55px 90px; }
.zzz { position: absolute; left: 78px; top: -6px; width: 40px; height: 60px; }
[dir='rtl'] .zzz { left: -8px; }
.z { position: absolute; left: 0; bottom: 0; font-weight: 700; color: #FFE9A8; opacity: 0; animation: l14-z 3.6s ease-out infinite; }
.z1 { font-size: 18px; }
.z2 { font-size: 22px; animation-delay: 1.2s; }
.z3 { font-size: 28px; animation-delay: 2.4s; }
.cheer {
  position: absolute; left: 50%; bottom: 108px; transform: translateX(-50%);
  background: #FFFFFF; color: #1B1F3B; border: 4px solid #1B1F3B; border-radius: 18px;
  padding: 4px 14px; font-weight: 700; font-size: 22px; white-space: nowrap;
  box-shadow: 0 4px 0 #1B1F3B; animation: l14-cheer 2.4s ease-out forwards;
}

/* ── Centre ── */
.centre {
  position: absolute; left: 400px; width: 480px; top: 392px; z-index: 3;
  display: flex; flex-direction: column; align-items: center; text-align: center;
}
.bubble {
  background: #FFFFFF; color: #1B1F3B; border: 5px solid #1B1F3B; border-radius: 34px;
  box-shadow: 0 8px 0 #1B1F3B; padding: 8px 30px 12px;
  display: flex; flex-direction: column; align-items: center;
}
.bubble-clock { display: flex; align-items: baseline; direction: ltr; }
.clock { font-weight: 700; font-size: 92px; line-height: .95; }
.ampm { font-weight: 700; font-size: 28px; color: #5A5F80; margin-left: 8px; }
.next { font-weight: 600; font-size: 24px; color: #6C4CF1; white-space: nowrap; }
.stars { display: flex; direction: ltr; margin-top: 18px; }
.star + .star { margin-left: 8px; }
.star.earned { animation: l14-star-in .6s cubic-bezier(.34,1.56,.64,1); }
.stars-text { margin-top: 10px; font-size: 22px; font-weight: 700; white-space: nowrap; }

/* ── Stops ── */
.stop {
  position: absolute; width: 190px; z-index: 4;
  display: flex; flex-direction: column; align-items: center; text-align: center; cursor: pointer;
}
.medal {
  position: relative; width: 104px; height: 104px; border-radius: 50%; box-sizing: border-box; flex: none;
  border: 5px solid #1B1F3B; display: flex; align-items: center; justify-content: center;
  transition: background .3s;
}
.stop.is-next .medal { animation: l14-bob 1.8s ease-in-out infinite; }
.check {
  position: absolute; right: -12px; top: -12px; width: 44px; height: 44px; border-radius: 50%; box-sizing: border-box;
  background: #FFD64F; border: 4px solid #1B1F3B; display: flex; align-items: center; justify-content: center;
  animation: l14-pop-in .5s cubic-bezier(.34,1.56,.64,1);
}
[dir='rtl'] .check { right: auto; left: -12px; }
.name { margin-top: 8px !important; font-weight: 700; font-size: 34px; line-height: 1.05; white-space: nowrap; }
.name-ar { font-size: 32px; line-height: 1.3; color: #FFD64F; margin-top: 4px !important; }
.time { margin-top: 2px; display: flex; align-items: baseline; direction: ltr; }
.time-n { font-weight: 700; font-size: 34px; line-height: 1.05; }
.time-ap { font-weight: 600; font-size: 17px; margin-left: 5px; }
.detail { margin-top: 1px; font-size: 16px; font-weight: 600; white-space: nowrap; }
.btn {
  margin-top: 8px; width: 168px; height: 52px; border-radius: 20px; box-sizing: border-box;
  display: flex; align-items: center; justify-content: center; white-space: nowrap;
  font-family: inherit; font-weight: 700; font-size: 22px;
}
.pray {
  padding: 0; border: 4px solid #1B1F3B; box-shadow: 0 5px 0 #1B1F3B; color: #FFFFFF; cursor: pointer;
  transition: transform .12s ease, box-shadow .12s ease;
}
.stop:active .pray { transform: translateY(4px); box-shadow: 0 1px 0 #1B1F3B; }
.soon { border: 4px solid #1B1F3B; box-shadow: 0 5px 0 #1B1F3B; background: #FFD64F; color: #1B1F3B; font-size: 21px; }
.later { border: 4px dashed #1B1F3B; background: rgba(255,255,255,0.75); color: #1B1F3B; font-weight: 600; font-size: 20px; }
.stop.pop .medal { animation: l14-pop .55s cubic-bezier(.175, .885, .32, 1.275); }
.stop.wiggle { animation: l14-wiggle .5s ease-in-out; }

/* ── Footer ── */
.foot {
  position: absolute; left: 32px; right: 32px; bottom: 20px; height: 78px; z-index: 6;
  box-sizing: border-box; padding: 0 22px;
  display: flex; align-items: center; cursor: pointer;
  background: #FFFFFF; color: #1B1F3B; border: 4px solid #1B1F3B; border-radius: 24px;
  box-shadow: 0 6px 0 #1B1F3B;
}
.foot-ic {
  width: 50px; height: 50px; border-radius: 16px; flex: none; box-sizing: border-box;
  background: #FFD64F; border: 3px solid #1B1F3B;
  display: flex; align-items: center; justify-content: center;
}
.foot-body { flex-grow: 1; min-width: 0; margin: 0 20px; }
.foot-text { font-size: 22px; font-weight: 600; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.foot-text-ar { font-size: 25px; color: #6C4CF1; }
.foot-src { font-size: 15px; font-weight: 600; color: #5A5F80; margin-top: 1px; }
.foot-ar { font-weight: 700; font-size: 25px; color: #6C4CF1; white-space: nowrap; flex-shrink: 0; }
.foot-win { justify-content: center; cursor: default; background: #FFD64F; animation: l14-win 1.2s ease-in-out infinite; }
.foot-win b { font-weight: 700; font-size: 30px; margin: 0 16px; white-space: nowrap; }

/* ── Celebration ── */
.confetti { position: absolute; top: 0; right: 0; bottom: 0; left: 0; pointer-events: none; z-index: 40; overflow: hidden; }
.bit { position: absolute; top: -40px; animation: l14-fall 2.8s ease-out forwards; }

@keyframes l14-bob      { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
@keyframes l14-spin     { to { transform: rotate(360deg); } }
@keyframes l14-twinkle  { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
@keyframes l14-drift    { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(18px); } }
@keyframes l14-blink    { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
@keyframes l14-rock     { 0%, 100% { transform: rotate(-6deg); } 50% { transform: rotate(6deg); } }
@keyframes l14-z        { 0% { opacity: 0; transform: translate(0, 0); } 20% { opacity: 1; } 100% { opacity: 0; transform: translate(14px, -46px); } }
@keyframes l14-sway     { 0%, 100% { transform: rotate(-2deg); } 50% { transform: rotate(2deg); } }
@keyframes l14-glow-win { 0%, 100% { opacity: 1; } 50% { opacity: .55; } }
@keyframes l14-flap     { from { transform: scaleY(1); } to { transform: scaleY(.45); } }
@keyframes l14-fly      { 0% { transform: translate(-80px, 250px); } 50% { transform: translate(640px, 205px); } 100% { transform: translate(1360px, 240px); } }
@keyframes l14-fly-rtl  { 0% { transform: translate(1360px, 250px); } 50% { transform: translate(640px, 205px); } 100% { transform: translate(-80px, 240px); } }
@keyframes l14-shoot    { 0% { opacity: 0; transform: translate(200px, 60px); } 2% { opacity: 1; } 9% { opacity: 1; transform: translate(560px, 200px); } 11%, 100% { opacity: 0; transform: translate(620px, 222px); } }
@keyframes l14-hello    { 0%, 88%, 100% { transform: rotate(0); } 91% { transform: rotate(-4deg); } 94% { transform: rotate(3deg); } 97% { transform: rotate(-2deg); } }
@keyframes l14-cheer    { 0% { opacity: 0; transform: translateX(-50%) scale(.3); } 12% { opacity: 1; transform: translateX(-50%) scale(1.1); } 20% { transform: translateX(-50%) scale(1); } 85% { opacity: 1; } 100% { opacity: 0; transform: translateX(-50%) translateY(-12px); } }
@keyframes l14-star-in  { 0% { transform: scale(.3) rotate(-90deg); } 70% { transform: scale(1.25) rotate(10deg); } 100% { transform: scale(1) rotate(0); } }
@keyframes l14-pop      { 0% { transform: scale(.85); } 60% { transform: scale(1.15); } 100% { transform: scale(1); } }
@keyframes l14-pop-in   { 0% { transform: scale(0); } 100% { transform: scale(1); } }
@keyframes l14-wiggle   { 0%, 100% { transform: rotate(0); } 25% { transform: rotate(-4deg); } 75% { transform: rotate(4deg); } }
@keyframes l14-win      { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.02); } }
@keyframes l14-fall     { 0% { transform: translateY(0) rotate(0); opacity: 1; } 100% { transform: translateY(1400px) rotate(540deg); opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .tw, .shoot, .drift, .bird, .wing, .tree, .window.lit, .rays, .eyes, .moon, .z, .hello,
  .stop.is-next .medal, .star.earned, .check, .stop.pop .medal, .stop.wiggle, .foot-win, .bit, .cheer { animation: none; }
  .shoot, .bird { display: none; }
}
</style>
