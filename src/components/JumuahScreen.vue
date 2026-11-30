<!--
  JumuahScreen — Friday's Jumu'ah sessions and their khateebs, for every layout.

  Like EventsScreen, App.vue renders this above the active layout, so no layout has
  to know about it: on Fridays it takes the same rotation slot the events card uses,
  and the two alternate when a mosque has both. It only ever appears when the
  jummah.php feed actually has sessions for this mosque, and it yields to the
  countdown and athan screens (App.vue enforces that by not rendering it).

  Classic Ivory also folds these sessions into its own schedule table in place of
  Dhuhr; this screen is the board-wide version for the layouts that have no room
  for them inline.
-->
<template>
  <div class="ju-root" :style="groundStyle" :dir="dir" :class="`ju-n${Math.min(sessions.length, 4)}`">
    <header class="ju-head">
      <h2>{{ T.jumuah }}</h2>
      <span class="ju-date">{{ dateLabel }}</span>
    </header>

    <ul class="ju-list">
      <li
        v-for="(s, i) in sessions"
        :key="i"
        class="ju-item"
        :class="{ 'ju-next': i === nextIndex }"
      >
        <span class="ju-body">
          <span class="ju-label">
            {{ s.label }}
            <span v-if="i === nextIndex" class="ju-chip">{{ T.nextUp }}</span>
          </span>
          <span v-if="s.speaker" class="ju-speaker">
            <span class="ju-speaker-label">{{ T.khateeb }}</span>
            <span class="ju-speaker-name">{{ s.speaker }}</span>
          </span>
        </span>
        <span class="ju-time">{{ s.time }}</span>
      </li>
    </ul>

    <div class="ju-foot" v-if="mosqueName">{{ mosqueName }}</div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { debugNow, useDebugClock } from '../utils/debugClock.js'
import { useLayoutLang } from '../utils/layoutI18n.js'
import { formatClock, getPrayerDateTime } from '../utils/prayerTime.js'
import { mixHex, hexToRgb, readableOn, isOpaqueColor } from '../utils/colorAdjust.js'

const props = defineProps({
  /** [{ label, time, speaker }] straight from the feed. */
  prayers:     { type: Array,  default: () => [] },
  lang:        { type: String, default: 'en' },
  accentColor: { type: String, default: '#4FC3BD' },
  /** The running layout's ground and ink; empty keeps the built-in dark ground. */
  bgColor:     { type: String, default: '' },
  textColor:   { type: String, default: '' },
  timeFormat:  { type: String, default: '12' },
  mosqueName:  { type: String, default: '' },
})

const { dir, T, localeTag } = useLayoutLang(props, {
  en: { khateeb: 'KHATEEB', nextUp: 'NEXT', tbd: 'To be announced' },
  ar: { khateeb: 'الخطيب', nextUp: 'التالية', tbd: 'يُعلن لاحقاً' },
})

// ── Palette ─────────────────────────────────────────────────────────────────
// Same treatment as the events slide: wear the layout's colours when it has a
// flat ground, keep the dark one for the photo-backed layouts.
const themed = computed(() => isOpaqueColor(props.bgColor))
const ink    = computed(() => (themed.value ? (props.textColor || '#ECEFF3') : '#ECEFF3'))
const ground = computed(() =>
  themed.value ? props.bgColor : 'radial-gradient(ellipse at 50% 18%, #17222C 0%, #080B10 72%)'
)
/** Inline, for the same reason as EventsScreen's - see the note there. */
const groundStyle = computed(() => (
  themed.value
    ? { backgroundColor: ground.value, backgroundImage: 'none' }
    : { backgroundColor: '#0B0F14', backgroundImage: ground.value }
))
const muted = computed(() =>
  themed.value ? mixHex(props.bgColor, ink.value, 0.58) : '#93A89A'
)
const line = computed(() => {
  const { r, g, b } = hexToRgb(themed.value ? ink.value : '#FFFFFF')
  return `rgba(${r}, ${g}, ${b}, 0.16)`
})
const accentWash = computed(() => {
  const { r, g, b } = hexToRgb(props.accentColor)
  return `rgba(${r}, ${g}, ${b}, 0.13)`
})
/** The quiet card behind a session that is not the next one. */
const cardWash = computed(() => {
  const { r, g, b } = hexToRgb(themed.value ? ink.value : '#FFFFFF')
  return `rgba(${r}, ${g}, ${b}, 0.06)`
})
/** Text that sits on the accent chip. */
const onAccent = computed(() => (themed.value ? props.bgColor : '#0A0E13'))
/** The accent as label text, lifted off the ground where it would be too faint. */
const accentInk = computed(() =>
  themed.value ? readableOn(props.accentColor, props.bgColor, ink.value, 4) : props.accentColor
)

const now = ref(debugNow())
let timer = null
onMounted(() => { timer = setInterval(() => { now.value = debugNow() }, 30000) })
onUnmounted(() => clearInterval(timer))

/** Feed times are "12:15 PM"; re-format so a 24h board stays 24h. */
const asDate = t => getPrayerDateTime(t, false, true, now.value)
const sessions = computed(() => props.prayers.filter(p => p?.time).map(p => ({
  label: p.label || T.value.jumuah,
  speaker: p.speaker || '',
  time: formatClock(asDate(p.time), { hour12: props.timeFormat !== '24', seconds: false, locale: localeTag.value }),
})))

/** The session still ahead, so the board says which one people are waiting for. */
const nextIndex = computed(() =>
  props.prayers.filter(p => p?.time).findIndex(p => asDate(p.time) >= now.value)
)

const dateLabel = computed(() =>
  now.value.toLocaleDateString(localeTag.value, { weekday: 'long', month: 'short', day: 'numeric' })
)

// Debug toolbar: follow its time travel, and its view swap where there is one.
useDebugClock(() => { now.value = debugNow() })
</script>

<style scoped>
.ju-root {
  position: fixed;
  inset: 0;
  z-index: 880;              /* under the countdown/athan screens (900) */
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 4.5vh 5vw;
  gap: 2.4vh;
  /* Last-resort ground - see EventsScreen. [groundStyle] paints the real one inline. */
  background: #0B0F14;
  color: v-bind(ink);
  font-family: 'Cairo', 'Noto Sans Arabic', 'Inter', system-ui, sans-serif;
  touch-action: none;        /* let horizontal swipes reach the handlers */
  animation: ju-in 260ms ease-out;
}
@keyframes ju-in { from { opacity: 0 } to { opacity: 1 } }

.ju-head { display: flex; align-items: baseline; justify-content: space-between; gap: 2vw; }
.ju-head h2 {
  margin: 0;
  font-size: clamp(2.7rem, 7.8vh, 6rem);
  font-weight: 700;
  line-height: 1.1;
}
.ju-date {
  font-size: clamp(1.2rem, 3.15vh, 2.25rem);
  letter-spacing: .14em;
  text-transform: uppercase;
  color: v-bind(accentInk);
  white-space: nowrap;
}

/* ── The sessions ────────────────────────────────────────────────────────────
   One or two sessions is the normal week, three is rare — so the type scales with
   how many there are instead of being sized for the crowded case and then read as
   small print from the back of the hall. Each session is a card that takes its
   share of the height, so two of them fill the board instead of hugging the middle. */
.ju-root { --ju-s: 1; }
.ju-n1 { --ju-s: 1.3; }
.ju-n2 { --ju-s: 1.24; }
.ju-n3 { --ju-s: 1; }
.ju-n4 { --ju-s: .84; }

.ju-list {
  list-style: none;
  margin: 0;
  padding: 0;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 1.8vh;
}
.ju-item {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 2.4vw;
  align-items: center;
  padding: 2.6vh 2.2vw;
  border-radius: 1.6vh;
  background: v-bind(cardWash);
  box-shadow: inset 0 0 0 1px v-bind(line);
}
/* Two or fewer: let the cards stretch into the space the list is not using. */
.ju-n1 .ju-item { flex: 1; max-height: 46vh; }
.ju-n2 .ju-item { flex: 1; max-height: 34vh; }

/* The session people are actually waiting for carries the screen. */
.ju-item.ju-next {
  background: v-bind(accentWash);
  box-shadow: inset .55vw 0 0 0 v-bind(accentColor), inset 0 0 0 1px v-bind(line);
  padding-left: 2.8vw;
}
[dir='rtl'] .ju-item.ju-next {
  box-shadow: inset -.55vw 0 0 0 v-bind(accentColor), inset 0 0 0 1px v-bind(line);
  padding-left: 2.2vw;
  padding-right: 2.8vw;
}

.ju-body { min-width: 0; display: flex; flex-direction: column; gap: 1vh; }
.ju-label {
  font-size: clamp(1.9rem, calc(min(4.3vw, 7vh) * var(--ju-s)), 5.6rem);
  font-weight: 700;
  line-height: 1.1;
}
.ju-chip {
  display: inline-block;
  margin-inline-start: .8vw;
  padding: .18em .62em .22em;
  border-radius: 999px;
  background: v-bind(accentColor);
  color: v-bind(onAccent);
  font-size: .38em;
  font-weight: 800;
  letter-spacing: .14em;
  vertical-align: .26em;
}
/* The khateeb is the one thing people come to this slide for after the time:
   the label steps back to a kicker and the name carries the line. */
.ju-speaker {
  display: flex;
  align-items: baseline;
  gap: .9vw;
  min-width: 0;
  font-size: clamp(1.6rem, calc(min(3.7vw, 6vh) * var(--ju-s)), 4.6rem);
  font-weight: 600;
  color: v-bind(ink);
}
/* A long khateeb name wraps rather than being cut: the card has the height. */
.ju-speaker-name { min-width: 0; overflow-wrap: anywhere; }
.ju-speaker-label {
  flex: none;
  font-size: .46em;
  font-weight: 800;
  letter-spacing: .14em;
  color: v-bind(accentInk);
}

.ju-time {
  font-size: clamp(2.2rem, calc(min(5.4vw, 8.6vh) * var(--ju-s)), 7rem);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: v-bind(accentInk);
  white-space: nowrap;
  direction: ltr;
  unicode-bidi: isolate;
  line-height: 1;
}

.ju-foot {
  font-size: clamp(1.1rem, 2.8vh, 2rem);
  color: v-bind(muted);
  text-align: center;
}

/* Arabic is cursive: tracked-out Latin labels would pull the letterforms apart. */
[dir='rtl'] .ju-date, [dir='rtl'] .ju-chip, [dir='rtl'] .ju-speaker-label { letter-spacing: 0; }

@media (prefers-reduced-motion: reduce) {
  .ju-root { animation: none; }
}
</style>
