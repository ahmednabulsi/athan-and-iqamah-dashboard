<template>
  <div ref="boardEl" class="board" :style="styleVars" :dir="dir"
    :data-interrupt-swipe="interruptInProgress ? '' : null"
    :class="{ 'countdown-swipe': phase === 'countdown' && !styleOpen, kbd: kbdMode, turned: turned }"
    @click="wake" @pointerdown="onPointerDown" @pointerup="onPointerUp" @pointercancel="gesture = null">
    <!-- An optional photo behind the board. Dimmed by default and heavily: this is a
         letter board read from across a hall, and a photo at full strength turns every
         time on it into a guess. -->
    <div v-if="bgImage" class="photo" :style="{ backgroundImage: `url(${bgImage})` }"></div>
    <div v-if="bgImage" class="photo-dim"></div>

    <div ref="sheetEl" class="sheet" :class="{ caps, 'on-photo': bgImage, landscape, 'no-jumuah': !jumuahRows.length }">
      <div class="head">
        <div class="title">{{ title }}</div>
        <div v-if="subtitle" class="subtitle">{{ subtitle }}</div>
      </div>

      <div class="rows">
        <div v-for="row in resolvedRows" :key="row.id" class="row">
          <div class="label">{{ row.label }}</div>
          <div class="dots"></div>
          <div class="val">
            <span :class="['v', { phrase: row.isPhrase }]">{{ row.value }}</span>
            <span v-if="row.note" class="note">{{ row.note }}</span>
          </div>
        </div>
      </div>

      <div v-if="jumuahRows.length" class="jumuah">
        <div v-for="(j, i) in jumuahRows" :key="i" class="row">
          <div class="label">
            {{ j.label }}<span v-if="j.venue" class="venue">{{ j.venue }}</span>
          </div>
          <div class="dots"></div>
          <div class="val">
            <span class="v">{{ j.value || '—' }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Iqamah is imminent: count down and ask for phones. -->
    <div v-if="phase === 'countdown' && !countdownDismissed" class="overlay">
      <div class="ov-kicker">Iqamah in</div>
      <div class="ring">
        <svg viewBox="0 0 200 200">
          <circle class="track" cx="100" cy="100" r="88" />
          <circle
            class="arc" cx="100" cy="100" r="88"
            :stroke-dasharray="ARC"
            :stroke-dashoffset="ARC * (1 - ringFrac)"
          />
        </svg>
        <div class="ring-num">
          {{ countdownText }}<span class="ring-unit">{{ countdownUnit }}</span>
        </div>
      </div>
      <div class="ov-name">{{ next.label }}</div>
      <div v-if="phoneOn" class="ov-silence">
        <svg class="phone" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="6" y="2" width="12" height="20" rx="2.6" />
          <line class="thin" x1="10.2" y1="5.1" x2="13.8" y2="5.1" />
          <line class="thin" x1="10.6" y1="19" x2="13.4" y2="19" />
          <line class="cut" x1="3.6" y1="20.4" x2="20.4" y2="3.6" />
          <line class="slash" x1="3.6" y1="20.4" x2="20.4" y2="3.6" />
        </svg>
        <span>{{ phoneText }}</span>
      </div>
    </div>

    <!-- Iqamah has started. -->
    <div v-else-if="phase === 'silence'" class="overlay silent">
      <svg class="phone big" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="6" y="2" width="12" height="20" rx="2.6" />
        <line class="thin" x1="10.2" y1="5.1" x2="13.8" y2="5.1" />
        <line class="thin" x1="10.6" y1="19" x2="13.4" y2="19" />
        <line class="cut" x1="3.6" y1="20.4" x2="20.4" y2="3.6" />
        <line class="slash" x1="3.6" y1="20.4" x2="20.4" y2="3.6" />
      </svg>
      <div class="ov-big">{{ phoneText }}</div>
        <div class="ov-sub">{{ justPassed ? justPassed.label : '' }} iqamah</div>
    </div>

    <!-- Appears for a few seconds after a tap, then fades. Nothing to see for
         anyone just reading the board. Opens the shared edit panel (App.vue). -->
    <button v-if="editable && editShown" ref="editBtnEl" class="editbtn" @click.stop="requestEdit">
      <span>✎</span>
    </button>

    <!-- Display: this screen's own sizing. A bottom sheet rather than a centred
         modal, because size and position cannot be judged without seeing the
         board — it applies as you tap, and the rows above stay the preview.
         Never published — see frameStyle. -->
    <div v-if="styleOpen" class="scrim sheetscrim" @click.self="styleOpen = false">
      <div ref="stylePanelEl" class="sheetpanel">
        <div class="tabs">
          <button
            v-for="t in STYLE_TABS" :key="t.id"
            class="tab" :class="{ on: tab === t.id }"
            @click.stop="selectTab(t.id)"
          >{{ t.label }}</button>
        </div>

        <!-- One tab's worth. min-height holds the sheet still, so nothing moves
             under a finger when you switch tabs. -->
        <div class="tabbody">
          <div v-if="activeTab.fields" class="fields">
            <div v-for="f in activeTab.fields" :key="f.key" class="field">
              <div class="fname">{{ f.label }}</div>
              <button class="arrow sm"
                @pointerdown.stop="holdStyle(f, -1)" @pointerup.stop="release"
                @pointerleave="release" @pointercancel="release"
                @keydown.enter.prevent.stop="bumpStyle(f, -1)">−</button>
              <div class="fval">{{ styleText(f) }}</div>
              <button class="arrow sm"
                @pointerdown.stop="holdStyle(f, 1)" @pointerup.stop="release"
                @pointerleave="release" @pointercancel="release"
                @keydown.enter.prevent.stop="bumpStyle(f, 1)">+</button>
            </div>
          </div>

          <!-- One strip per part of the board. All four visible at once: the
               point is to see the board's palette, not to hunt through it. -->
          <div v-if="activeTab.colors" class="colorrows">
            <div v-for="t in COLOR_TARGETS" :key="t.key" class="colorrow">
              <div class="fname">{{ t.label }}</div>
              <div class="swatches">
                <button
                  v-for="c in PALETTE" :key="c"
                  class="swatch" :class="{ on: colorValue(t) === c }"
                  :style="{ background: c }"
                  @click.stop="setColor(t, c)"
                ></button>
              </div>
            </div>
          </div>

          <p v-if="activeTab.hint" class="hint">{{ activeTab.hint }}</p>
        </div>

        <div class="modalrow">
          <button class="bar-btn ghost" :disabled="!styleIsCustom" @click.stop="resetStyle">
            Use board default
          </button>
          <button class="bar-btn" @click.stop="styleOpen = false">Done</button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
/**
 * layout-12 — the Iqamah Board.
 *
 * A digital letter board: iqamah times only, in the mosque's own wording and
 * order. The board document is the source of truth for presentation; the times
 * in it are also written back to prayer_times by the admin app, so every other
 * layout agrees with what the board shows.
 *
 * Deliberately plain CSS: these frames run Chromium 83 and can never update, so
 * no :is(), no logical properties, no flex gap, no container queries.
 * See docs/iqamah-board-plan.md.
 */
import { computed, ref, reactive, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { phoneNoticeOn, phoneNoticeText } from '../utils/phoneNotice.js'
import { resolveRow, parseClock, BINDABLE, nextIqamah } from '../utils/board.js'
import { debugNow, useDebugClock } from '../utils/debugClock.js'
import { isSwipe, swipeStart } from '../utils/swipe.js'

const emit = defineEmits(['edit', 'keys'])

const props = defineProps({
  // Today's (or after-Isha, tomorrow's) slice of the feed. Only `feed` and
  // `offset` rows read it; `time` rows carry their own value.
  prayerData: Object,
  // The board document. Without one the layout renders its empty state rather
  // than inventing rows.
  board:      { type: Object, default: null },
  mosqueName: String,

  lang:   { type: String, default: 'en' },
  // 'upper' shouts like a letter board; 'normal' keeps the admin's own casing,
  // which matters for Arabic and for mosques that write "Jumu'ah", not "JUMUAH".
  textCase: { type: String, default: 'upper' },
  theme:  { type: String, default: 'letterboard' },  // letterboard | light
  accent: { type: String, default: '#f4e4b8' },
  // The three kinds of text carry their own color. One accent could not serve
  // both a mosque that wants gold names and one that wants gold times.
  titleColor: { type: String, default: '#ffffff' },
  labelColor: { type: String, default: '#f2efe6' },
  timeColor:  { type: String, default: '#f2efe6' },
  // The "silence your phone" color. Red by default: it is an instruction, not
  // decoration, and it must not read as part of the board's palette.
  warnColor: { type: String, default: '#e8402a' },
  // Independent sizing for the three kinds of text on the board. A board with
  // eight rows needs smaller labels, but not a smaller mosque name.
  scale:      { type: [String, Number], default: 1 },
  titleScale: { type: [String, Number], default: 1 },
  labelScale: { type: [String, Number], default: 1 },
  timeScale:  { type: [String, Number], default: 1 },
  // Percent insets. Frames get mounted off-centre and sit behind bezels, so the
  // board has to be nudged without re-cutting the artwork.
  padTop:   { type: [String, Number], default: 0 },   // % of height
  padLeft:  { type: [String, Number], default: 4 },   // % of width
  padRight: { type: [String, Number], default: 4 },

  // ── Editing ───────────────────────────────────────────────────────────────
  // Whether a tap reveals the pencil. Off unless the screen can edit (paired, or a
  // TV that can pair): a board in a public lobby and one in the imam's office are
  // not the same risk. The editing itself is the shared panel in App.vue.
  editable: { type: Boolean, default: false },
  // Walk-away safety: the Display sheet closes itself when left open.
  idleLockSec: { type: [String, Number], default: 120 },

  // ── Iqamah countdown ──────────────────────────────────────────────────────
  // Minutes before iqamah to start counting. 1 means the last minute only, which
  // counts in seconds. 0 turns the whole thing off.
  countdownLead: { type: [String, Number], default: 1 },
  // How long the silence notice holds after iqamah time. Short by default: it is
  // for people walking in as the rows form, not for the whole prayer.
  silenceHoldMin: { type: [String, Number], default: 1 },
  // Nudges the sheet a pixel or two over the course of an hour. These screens
  // show the same words for weeks; static pixels burn in.
  drift:  { type: [String, Number], default: 1 },
  // '0deg', or '90deg' / '270deg' for a TV hung on its side: the board then draws
  // itself into a portrait box turned to read upright.
  turn:   { type: String, default: '0deg' },

  // ── Background photo ──────────────────────────────────────────────────────
  // Empty by default, so a board that never asks for one looks exactly as it did.
  bgImage: { type: String, default: '' },
  // How far the photo is dimmed, 0-100. The default is deliberately strong - the
  // photo is atmosphere behind the times, never the subject.
  bgDim:   { type: [String, Number], default: 65 },
})

const dir = computed(() => props.board?.dir || (props.lang === 'ar' ? 'rtl' : 'ltr'))

// The board document wins over the URL default, so one frame showing two mosques'
// boards gets each mosque's own choice.
const caps = computed(() => (props.board?.textCase || props.textCase) !== 'normal')

const title = computed(() =>
  props.board?.title || props.mosqueName || 'Prayer Times')
const subtitle = computed(() => props.board?.subtitle || '')

const resolvedRows = computed(() =>
  (props.board?.rows || []).map(row => {
    const resolved = resolveRow(row, props.prayerData)
    const note = resolved.note
    return {
      id: row.id || row.label,
      label: row.label,
      value: resolved.value,
      note,
      // A phrase sits where a time would; let it set its own, smaller size.
      isPhrase: row.kind === 'text' || (row.kind === 'offset' && row.display === 'phrase'),
    }
  })
)

const jumuahRows = computed(() => props.board?.jumuah || [])

// ── Edit button ─────────────────────────────────────────────────────────────
// Editing itself happens in the shared panel (IqamahEditPanel.vue) that App.vue
// shows over every layout. The board only offers the way in — a pencil that a
// tap reveals for a few seconds — and its own Display sheet.
const editShown = ref(false)

let editTimer = null, idleTimer = null

// ── Iqamah countdown ────────────────────────────────────────────────────────
const ARC = 2 * Math.PI * 88
const nowMs = ref(debugNow().getTime())
function updateClock() { nowMs.value = debugNow().getTime() }
const tick = setInterval(updateClock, 1000)
onBeforeUnmount(() => clearInterval(tick))
useDebugClock(updateClock)

const next = computed(() => nextIqamah(props.board, new Date(nowMs.value)))

/** The row we just passed, so the silence notice can still name the prayer. */
const justPassed = computed(() => {
  const now = new Date(nowMs.value)
  const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60
  let best = null
  for (const row of props.board?.rows || []) {
    if (row.kind !== 'time' || !BINDABLE.includes(row.bind)) continue
    const p = parseClock(row.value)
    if (!p) continue
    const mins = (row.bind === 'fajr' ? (p.h12 === 12 ? 0 : p.h12)
                                      : (p.h12 === 12 ? 12 : p.h12 + 12)) * 60 + p.m
    const since = nowMin - mins
    if (since < 0) continue
    if (!best || since < best.since) best = { label: row.label, since }
  }
  return best
})

// The board document wins over the URL, so each mosque keeps its own timing.
const timing = computed(() => props.board?.timing || {})

/**
 * How long the countdown and the silence notice run is a property of where the
 * screen hangs — a board seen from inside the hall wants a long notice, a lobby
 * panel a short one — so it resolves the same way the sizes do: this frame
 * first, then the board document, then the URL default. Both are legitimately
 * 0 (that screen off), which is why padNum reads them and not num.
 */
const leadMin = computed(() => padNum(frameStyle.value.countdownLead,
  padNum(timing.value.countdownLead, padNum(props.countdownLead, 1))))
const phoneOn = computed(() => phoneNoticeOn(true))
const phoneText = computed(() => phoneNoticeText(props.lang))
const holdMin = computed(() => padNum(frameStyle.value.silenceHold,
  padNum(timing.value.silenceHold, padNum(props.silenceHoldMin, 1))))

const phase = computed(() => {
  // The notice after iqamah is nothing but the phone message, so it goes with it.
  if (phoneOn.value && holdMin.value > 0 && justPassed.value && justPassed.value.since <= holdMin.value) return 'silence'
  if (leadMin.value > 0 && next.value && next.value.minsLeft <= leadMin.value) return 'countdown'
  return 'board'
})
const interruptInProgress = computed(() => phase.value !== 'board')

const countdownKey = computed(() => {
  if (phase.value !== 'countdown') return null
  const day = new Date(nowMs.value)
  return `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}:${next.value.bind}:${next.value.at}`
})
const countdownDismissed = ref(false)

let gesture = null
function maySwipe(event) {
  return countdownKey.value && !styleOpen.value &&
    !event.target.closest('button, .scrim')
}
function onPointerDown(event) {
  gesture = maySwipe(event) ? swipeStart(event) : null
}
function onPointerUp(event) {
  const start = gesture
  gesture = null
  if (maySwipe(event) && isSwipe(start, event)) countdownDismissed.value = !countdownDismissed.value
}

const ringFrac = computed(() => {
  if (!next.value) return 0
  return Math.max(0, Math.min(1, next.value.minsLeft / (leadMin.value || 1)))
})

/** Minutes while there is time, seconds in the last minute — the useful unit. */
const countdownSecs = computed(() =>
  next.value ? Math.max(0, Math.round(next.value.minsLeft * 60)) : 0)

const countdownText = computed(() => {
  if (!next.value) return ''
  const secs = countdownSecs.value
  return String(secs >= 60 ? Math.ceil(secs / 60) : secs)
})

/** A bare "8" reads as seconds when it means minutes. Always say which. */
const countdownUnit = computed(() => (countdownSecs.value >= 60 ? 'min' : 'sec'))

/** A tap anywhere reveals the edit button briefly — no permanent furniture on the board. */
function wake () {
  if (!props.editable || styleOpen.value) return
  editShown.value = true
  clearTimeout(editTimer)
  editTimer = setTimeout(() => { editShown.value = false }, 5000)
}

/** Walk-away safety for the Display sheet: it must not stay on the wall. */
function touchIdle () {
  clearTimeout(idleTimer)
  const secs = Number(props.idleLockSec) || 0
  if (secs > 0) idleTimer = setTimeout(() => { styleOpen.value = false }, secs * 1000)
}

function requestEdit () {
  editShown.value = false
  emit('edit', kbdMode.value)
}

/** Opened from the edit panel's Display button, once the PIN has been given. */
function openStyle () {
  editShown.value = false
  styleOpen.value = true
  touchIdle()
}

// Press-and-hold repeat for the Display steppers.
let holdTimer = null, repeatTimer = null
function release () {
  clearTimeout(holdTimer); clearInterval(repeatTimer)
  holdTimer = null; repeatTimer = null
}

// ── Display panel ───────────────────────────────────────────────────────────
// Sizes and insets, adjusted here rather than on a phone: you cannot judge
// whether a time reads from the back of the hall by looking at a 380px preview.

const styleOpen = ref(false)

/** Every knob, with the bounds a wall panel can survive and the step a finger
 *  can land on. `kind` picks the reader, since a padding of 0 is legitimate.
 *
 *  One tab at a time: nine steppers and a swatch strip at once needed a panel
 *  that covered the board, which is the one thing you have to see while you
 *  size and position it. Four fields is the most any tab holds, so each gets a
 *  full-width row and a finger-sized button. */
const STYLE_TABS = [
  {
    id: 'size',
    label: 'Size',
    fields: [
      { key: 'scale', label: 'Overall', kind: 'k', min: 0.5, max: 2, step: 0.05 },
      { key: 'title', label: 'Title',   kind: 'k', min: 0.5, max: 2, step: 0.05 },
      { key: 'label', label: 'Names',   kind: 'k', min: 0.5, max: 2, step: 0.05 },
      { key: 'time',  label: 'Times',   kind: 'k', min: 0.5, max: 2, step: 0.05 },
    ],
  },
  {
    id: 'position',
    label: 'Position',
    fields: [
      { key: 'padTop',   label: 'Down',  kind: 'p', min: -20, max: 20, step: 1 },
      { key: 'padLeft',  label: 'Left',  kind: 'p', min: 0,   max: 25, step: 1 },
      { key: 'padRight', label: 'Right', kind: 'p', min: 0,   max: 25, step: 1 },
    ],
    hint: 'Nudges the board inside the bezel. Percent of the screen, so it '
        + 'survives a change of frame.',
  },
  {
    id: 'color',
    label: 'Color',
    colors: true,
    hint: 'Accent is the subtitle, the dashed underline and the countdown ring. '
        + 'The red of the silence notice is not a choice — it has to keep '
        + 'reading as an instruction.',
  },
  {
    // Minutes, and both legitimately 0 — hence `kind: 'm'` rather than reusing
    // the size reader, which rejects 0.
    id: 'timing',
    label: 'Timing',
    fields: [
      { key: 'countdownLead', label: 'Countdown', kind: 'm', min: 0, max: 30, step: 1 },
      { key: 'silenceHold',   label: 'Silence',   kind: 'm', min: 0, max: 20, step: 1 },
    ],
    hint: 'Countdown: minutes before iqamah. Silence: how long the notice holds '
        + 'after it. Off turns that screen off. Longer suits a board seen from '
        + 'the hall; 1-2 minutes suits a lobby.',
  },
]

const tab = ref(STYLE_TABS[0].id)
const activeTab = computed(() =>
  STYLE_TABS.find(t => t.id === tab.value) || STYLE_TABS[0])

function selectTab (id) {
  tab.value = id
  touchIdle()
}

/** One palette for every part of the board. Paper white first, because that is
 *  what most boards want for the times. The warning red is not offered: it is an
 *  instruction, and it has to keep reading as one. */
const PALETTE = ['#ffffff', '#f2efe6', '#f4e4b8', '#e8c86a', '#9fd3c7', '#cfd8e3', '#d8a7a0']

/** The board's three kinds of text are colored separately — a mosque that
 *  wants gold names over white times should not have to choose one. `accent`
 *  is everything else the palette touches. */
const COLOR_TARGETS = [
  { key: 'titleColor', label: 'Title' },
  { key: 'labelColor', label: 'Names' },
  { key: 'timeColor',  label: 'Times' },
  { key: 'accent',     label: 'Accent' },
]

/** Same order as every other reader here: this frame > board document > URL. */
function colorValue (t) {
  return frameStyle.value[t.key] || colors.value[t.key] || {
    titleColor: props.titleColor,
    labelColor: props.labelColor,
    timeColor:  props.timeColor,
    accent:     props.accent,
  }[t.key]
}

/** What a field resolves to right now, following the same order as the render:
 *  this frame, then the document, then the URL default. */
function styleValue (f) {
  if (f.kind === 'm') return f.key === 'countdownLead' ? leadMin.value : holdMin.value
  const doc = f.kind === 'k' ? sizes.value[f.key] : pad.value[f.key.replace('pad', '').toLowerCase()]
  const dflt = {
    scale: props.scale, title: props.titleScale, label: props.labelScale,
    time: props.timeScale, padTop: props.padTop, padLeft: props.padLeft,
    padRight: props.padRight,
  }[f.key]
  return f.kind === 'k'
    ? num(frameStyle.value[f.key], num(doc, num(dflt, 1)))
    : padNum(frameStyle.value[f.key], padNum(doc, padNum(dflt, f.key === 'padTop' ? 0 : 4)))
}

/** Shown on the button: a percentage reads better than 1.15 at arm's length,
 *  and a minute knob at 0 means off — say so rather than showing "0". */
function styleText (f) {
  const v = styleValue(f)
  if (f.kind === 'k') return Math.round(v * 100) + '%'
  if (f.kind === 'm') return v === 0 ? 'Off' : Math.round(v) + ' min'
  return String(Math.round(v))
}

function bumpStyle (f, dir) {
  const next = Math.min(f.max, Math.max(f.min,
    Math.round((styleValue(f) + dir * f.step) * 100) / 100))
  frameStyle.value = { ...frameStyle.value, [f.key]: next }
  persistStyle()
  touchIdle()
}

/** Same press-and-hold as the time stepper: 25 steps of inset is a long tap. */
function holdStyle (f, dir) {
  bumpStyle(f, dir)
  holdTimer = setTimeout(() => {
    repeatTimer = setInterval(() => bumpStyle(f, dir), 90)
  }, 400)
}

function setColor (t, c) {
  frameStyle.value = { ...frameStyle.value, [t.key]: c }
  persistStyle()
  touchIdle()
}

/** Hand the screen back to the board document. Removing the keys rather than
 *  writing the document's current values means a later publish still reaches
 *  this frame. */
function resetStyle () {
  frameStyle.value = {}
  persistStyle()
  touchIdle()
}

const styleIsCustom = computed(() => Object.keys(frameStyle.value).length > 0)

onBeforeUnmount(() => { clearTimeout(editTimer); clearTimeout(idleTimer); release() })

// ── Remote control (Android TV) ─────────────────────────────────────────────
// A TV has no touch: OK reveals the pencil, the D-pad moves around the Display
// sheet. While either is on screen the page asks the app for every key (App.vue
// sends "boardKeys" for this and the edit panel together); Back arrives through
// back(). Touch frames never see any of this: the focus ring and focus moves only
// happen after a key press.
const kbdMode = ref(false)
const editBtnEl = ref(null)
const stylePanelEl = ref(null)

/** What the remote is driving right now, top-most first. */
const layer = computed(() => {
  if (styleOpen.value) return 'style'
  if (editShown.value && props.editable) return 'button'
  return null
})

watch(() => layer.value !== null, active => emit('keys', active), { immediate: true })

function focusables (root) {
  if (!root) return []
  const all = root.querySelectorAll('button:not([disabled])')
  const out = []
  for (let i = 0; i < all.length; i++) if (all[i].offsetParent !== null) out.push(all[i])
  return out
}

/** Nearest focusable in the pressed direction, by screen geometry. */
function moveFocus (root, dir) {
  const list = focusables(root)
  if (!list.length) return
  const cur = document.activeElement
  if (list.indexOf(cur) === -1) { list[0].focus(); return }
  const r = cur.getBoundingClientRect()
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2
  let best = null, bestScore = Infinity
  for (const el of list) {
    if (el === cur) continue
    const q = el.getBoundingClientRect()
    const x = q.left + q.width / 2 - cx, y = q.top + q.height / 2 - cy
    const along = dir === 'right' ? x : dir === 'left' ? -x : dir === 'down' ? y : -y
    const across = (dir === 'left' || dir === 'right') ? Math.abs(y) : Math.abs(x)
    if (along <= 1) continue
    const score = along + across * 2
    if (score < bestScore) { bestScore = score; best = el }
  }
  if (best) best.focus()
}

/** Put focus somewhere sensible when a layer opens (or reopens). */
function focusLayer (l) {
  if (!kbdMode.value) return
  if (l === 'button') { editBtnEl.value?.focus(); return }
  const root = l === 'style' ? stylePanelEl.value : null
  if (!root || root.contains(document.activeElement)) return
  focusables(root)[0]?.focus()
}
watch(layer, l => nextTick(() => focusLayer(l)))

/** Back on the remote: close the top-most layer. True when there was one. */
function back () {
  const l = layer.value
  if (l === 'style') styleOpen.value = false
  else if (l === 'button') editShown.value = false
  return l !== null
}

const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }

function onKey (e) {
  const key = e.key
  const dir = ARROWS[key]
  const isOk = key === 'Enter' || key === ' '
  if (!dir && !isOk && key !== 'Escape') return
  kbdMode.value = true
  const l = layer.value

  if (key === 'Escape') { if (l) { back(); e.preventDefault() } return }

  if (l === null) {
    // Only OK starts anything; arrows stay with the app (gear, toolbar).
    if (isOk && props.editable) { e.preventDefault(); wake(); nextTick(() => focusLayer('button')) }
    return
  }
  e.preventDefault()
  touchIdle()

  if (l === 'button') {
    wake()     // keep the pencil up while someone is using the remote
    if (isOk) requestEdit()
    return
  }

  const root = stylePanelEl.value
  if (dir) { moveFocus(root, dir); return }
  if (isOk) {
    const el = document.activeElement
    if (el && root?.contains(el)) {
      // The steppers act on keydown.enter themselves; everything else is a click.
      if (!el.classList.contains('arrow')) el.click()
    } else {
      focusLayer(l)
    }
  }
}

function onPointer () { kbdMode.value = false }

/** For App.vue: the panel's Display button, and Back when the panel is closed. */
defineExpose({ interruptInProgress, openStyle, back })

onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('pointerdown', onPointer, true)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('pointerdown', onPointer, true)
  if (layer.value !== null) emit('keys', false)
})

// Burn-in drift: a slow 0..N px wander, distinct per axis so it is never a
// straight diagonal. Recomputed from the clock, so it costs nothing to animate.
const driftPx = computed(() => {
  const amp = Number(props.drift) || 0
  if (!amp) return { x: 0, y: 0 }
  const t = Date.now() / 1000
  return {
    x: Math.round(Math.sin(t / 1800) * amp),
    y: Math.round(Math.cos(t / 2300) * amp),
  }
})

const sizes = computed(() => props.board?.sizes || {})
const colors = computed(() => props.board?.colors || {})
const num = (v, fallback) => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

const pad = computed(() => props.board?.padding || {})
// num() rejects <= 0, which a padding of 0 needs, so pads get their own reader.
const padNum = (v, fallback) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

/**
 * How big the text is and where the sheet sits are properties of THIS SCREEN —
 * its size, its mounting height, its bezel, how far back the room goes. Two
 * frames at one mosque legitimately disagree, and only someone standing in the
 * room can judge it. So the frame's own setting wins over the shared board
 * document, which keeps what is genuinely editorial: title, rows, Jumu'ah,
 * casing, language.
 *
 * Order: this frame > board document > URL default. The document still applies
 * to a frame that has never been adjusted, so boards styled before this existed
 * keep the sizes they were given.
 */
const STYLE_KEY = 'l12_style'
function readStyle () {
  try {
    const raw = JSON.parse(localStorage.getItem(STYLE_KEY) || '{}')
    return raw && typeof raw === 'object' ? raw : {}
  } catch (e) {
    return {}   // private mode, or someone else's JSON in the slot
  }
}
const frameStyle = ref(readStyle())
function persistStyle () {
  try {
    if (Object.keys(frameStyle.value).length) {
      localStorage.setItem(STYLE_KEY, JSON.stringify(frameStyle.value))
    } else {
      localStorage.removeItem(STYLE_KEY)
    }
  } catch (e) {
    // Storage unavailable: the change still applies until this page reloads.
  }
}

// ── Landscape: two panels, sized to fill the screen ─────────────────────────
// The vmin sizes below were tuned for a portrait frame. On a landscape TV they
// leave a thin column of text with dot leaders running the full width and, on a
// short board, a quarter of the screen empty. In landscape the title and Jumu'ah
// move to a left panel, and --fit scales every size until the taller panel fills
// the height, backing off if any row would overflow its width. Portrait keeps
// --fit at 1, so frames that are already tuned do not move.
const boardEl = ref(null)
const sheetEl = ref(null)
const landscape = ref(false)
const turned = computed(() => props.turn === '90deg' || props.turn === '270deg')
const fit = ref(1)
const FIT_MAX = 2.6
const FIT_FILL = 0.86   // of the screen height, leaving a margin top and bottom

function overflowing (sheet) {
  if (sheet.scrollWidth > sheet.clientWidth + 1) return true
  const rows = sheet.querySelectorAll('.row, .head')
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].scrollWidth > rows[i].clientWidth + 1) return true
  }
  return false
}

let fitting = false
async function refit () {
  const board = boardEl.value
  if (!board || fitting) return
  fitting = true
  try {
    landscape.value = board.clientWidth > board.clientHeight * 1.15
    if (!landscape.value) { fit.value = 1; return }
    fit.value = 1
    await nextTick()
    const sheet = sheetEl.value
    if (!sheet || !sheet.offsetHeight) return
    // offsetHeight is the untransformed layout height, so the user's own
    // scale (applied as a transform) stays a multiplier on top of this.
    const usable = board.clientHeight
    let f = Math.min(FIT_MAX, Math.max(0.5, (usable * FIT_FILL) / sheet.offsetHeight))
    fit.value = f
    await nextTick()
    // Height is now right; back off until nothing is clipped sideways or
    // pushed past the bottom (wrapping titles can grow taller as text grows).
    for (let i = 0; i < 14; i++) {
      const tooTall = sheet.offsetHeight > usable * 0.94
      if (!tooTall && !overflowing(sheet)) break
      f = f * 0.94
      fit.value = f
      await nextTick()
    }
  } finally {
    fitting = false
  }
}

let fitTimer = 0
function scheduleFit () {
  clearTimeout(fitTimer)
  fitTimer = setTimeout(refit, 60)
}
onMounted(() => {
  scheduleFit()
  window.addEventListener('resize', scheduleFit)
  // Web fonts change every width; measure again once they have landed.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleFit)
})
onBeforeUnmount(() => {
  clearTimeout(fitTimer)
  window.removeEventListener('resize', scheduleFit)
})

const labelK = computed(() =>
  num(frameStyle.value.label, num(sizes.value.label, num(props.labelScale, 1))))
const timeK  = computed(() =>
  num(frameStyle.value.time,  num(sizes.value.time,  num(props.timeScale, 1))))

const styleVars = computed(() => ({
  '--accent': colorValue(COLOR_TARGETS[3]),
  '--title-c': colorValue(COLOR_TARGETS[0]),
  '--label-c': colorValue(COLOR_TARGETS[1]),
  '--time-c': colorValue(COLOR_TARGETS[2]),
  '--warn': props.warnColor,
  '--scale': String(num(frameStyle.value.scale, num(sizes.value.scale, num(props.scale, 1)))),
  '--title-k': String(num(frameStyle.value.title, num(sizes.value.title, num(props.titleScale, 1)))),
  '--label-k': String(labelK.value),
  '--time-k': String(timeK.value),
  // Row spacing follows whichever side is taller, so shrinking only the labels
  // still buys vertical space instead of leaving a ragged gap.
  '--gap-k': String(Math.max(labelK.value, timeK.value)),
  '--pad-top': padNum(frameStyle.value.padTop, padNum(pad.value.top, padNum(props.padTop, 0))) + 'vh',
  '--pad-left': padNum(frameStyle.value.padLeft, padNum(pad.value.left, padNum(props.padLeft, 4))) + '%',
  '--pad-right': padNum(frameStyle.value.padRight, padNum(pad.value.right, padNum(props.padRight, 4))) + '%',
  '--dx': driftPx.value.x + 'px',
  '--dy': driftPx.value.y + 'px',
  '--photo-dim': String(Math.min(100, Math.max(0, padNum(props.bgDim, 65))) / 100),
  '--fit': String(fit.value),
  '--turn': turned.value ? props.turn : '0deg',
  // The name grows less than the rows: at full fit a short board's name breaks
  // one word per line ("AL-" / "NOOR") in the narrow left panel.
  '--title-fit': String(Math.min(fit.value, 1.35)),
}))

// Anything that changes how much text there is, or how big it is relative to
// the rest, needs a fresh fit. Drift and --fit itself are left out: drift moves
// the sheet without resizing it, and --fit would loop.
const fitKey = computed(() => {
  const v = styleVars.value
  return JSON.stringify([
    title.value, subtitle.value, caps.value,
    resolvedRows.value.map(r => [r.label, r.value, r.note || '']),
    jumuahRows.value.map(j => [j.label, j.value || '', j.venue || '']),
    v['--title-k'], v['--label-k'], v['--time-k'], v['--pad-top'], v['--pad-left'], v['--pad-right'],
  ])
})
watch(fitKey, scheduleFit)

watch(countdownKey, () => { countdownDismissed.value = false })
</script>

<style scoped>
/* Chromium 83: physical properties only, margins instead of gap. */
.board {
  position: absolute;
  top: 0; right: 0; bottom: 0; left: 0;
  background: #0b0b0c;
  color: #f2efe6;
  font-family: 'Helvetica Neue', Arial, sans-serif;
  overflow: hidden;
  /* The ridged felt of a letter board. */
  background-image: repeating-linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.035) 0px,
    rgba(255, 255, 255, 0.035) 1px,
    rgba(0, 0, 0, 0) 1px,
    rgba(0, 0, 0, 0) 7px
  );
}
.board.countdown-swipe { touch-action: none; }
/* Turned for a TV on its side: a portrait box (screen height wide, screen width
   tall) rotated about the screen's centre. vmin sizes are unchanged by the swap,
   and clientWidth/Height stay untransformed, so the fit sees a portrait board. */
.board.turned {
  position: fixed;
  top: 50%; left: 50%; right: auto; bottom: auto;
  width: 100vh;
  height: 100vw;
  transform: translate(-50%, -50%) rotate(var(--turn));
  transform-origin: center center;
}

/* Dimming alone cannot save a time that lands on a bright minaret: the photo has
   detail at every scale, and the board has to stay readable from the back of the
   hall whatever is behind it. */
.sheet.on-photo { text-shadow: 0 2px 12px rgba(0, 0, 0, 0.8); }

/* Cover, not contain: a letterboxed photo would show the board's own ground down
   the sides and read as a mistake. */
.photo {
  position: absolute;
  top: 0; right: 0; bottom: 0; left: 0;
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
}
.photo-dim {
  position: absolute;
  top: 0; right: 0; bottom: 0; left: 0;
  background: #000;
  opacity: var(--photo-dim);
}

.sheet {
  position: absolute;
  top: 50%;
  left: var(--pad-left);
  right: var(--pad-right);
  /* Centred vertically, then pushed down by the top padding. */
  transform: translateY(-50%) translateY(var(--pad-top))
             translate(var(--dx), var(--dy)) scale(var(--scale));
  text-align: center;
}

.head { margin-bottom: calc(3.2vmin * var(--fit, 1)); }

.title {
  font-size: calc(5.4vmin * var(--title-k) * var(--title-fit, 1));
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--title-c);
}

.subtitle {
  margin-top: calc(0.6vmin * var(--fit, 1));
  font-size: calc(2.9vmin * var(--title-k) * var(--title-fit, 1));
  letter-spacing: 0.1em;
  color: var(--accent);
}

.rows { margin-top: calc(1vmin * var(--fit, 1)); }

.row {
  display: flex;
  align-items: baseline;
  margin-bottom: calc(2.1vmin * var(--gap-k) * var(--fit, 1));
  text-align: left;
}

.label {
  font-size: calc(4.6vmin * var(--label-k) * var(--fit, 1));
  font-weight: 600;
  letter-spacing: 0.08em;
  white-space: nowrap;
  color: var(--label-c);
}

.venue {
  display: inline-block;
  margin-left: 0.6em;
  font-size: 0.62em;
  font-weight: 400;
  letter-spacing: 0.06em;
  color: var(--accent);
}

/* The dotted run between label and value, as on a printed board. */
.dots {
  flex: 1 1 auto;
  margin: 0 0.7em;
  height: 0;
  border-bottom: 2px dotted rgba(242, 239, 230, 0.22);
  transform: translateY(-0.35em);
}

.val {
  text-align: right;
  white-space: nowrap;
}

.v {
  font-size: calc(4.6vmin * var(--time-k) * var(--fit, 1));
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--time-c);
}

/* "SUNSET" or "15 minutes after sunrise" — words, not a time. */
.v.phrase {
  font-size: calc(3.1vmin * var(--time-k) * var(--fit, 1));
  font-weight: 600;
  letter-spacing: 0.05em;
  color: var(--accent);
}

.note {
  display: block;
  margin-top: calc(0.2vmin * var(--fit, 1));
  font-size: calc(1.9vmin * var(--time-k) * var(--fit, 1));
  font-weight: 400;
  letter-spacing: 0.05em;
  color: rgba(242, 239, 230, 0.55);
}

.jumuah {
  margin-top: calc(3.4vmin * var(--fit, 1));
  padding-top: calc(2.4vmin * var(--fit, 1));
  border-top: 2px solid rgba(242, 239, 230, 0.18);
}

/* Remote-control focus. Only after a key press (.kbd), so a touch frame never
   shows a ring on the button it was just tapped on. Chromium 83 has no
   :focus-visible. */
.board.kbd :focus { outline: 0.5vmin solid var(--accent); outline-offset: 0.6vmin; }
.board :focus { outline: none; }
.board.kbd .v.tappable:focus { outline-offset: 0.4vmin; border-radius: 0.6vmin; }
.board.kbd .col.active .digits { color: var(--accent); }
.board.kbd .col.active { background: rgba(242, 239, 230, 0.06); border-radius: 1.2vmin; }

/* ── Landscape: name and Jumu'ah on the left, the day's rows on the right ──
   Grid, not flex gap (Chromium 83). Rows span both left-hand cells so the two
   panels centre on each other however tall either one ends up. */
.sheet.landscape {
  display: grid;
  grid-template-columns: 34% 1fr;
  grid-template-rows: auto auto;
  align-items: center;
}
.sheet.landscape .head {
  grid-column: 1;
  grid-row: 1;
  align-self: end;
  margin: 0;
  padding-right: calc(3vmin * var(--fit, 1));
}
.sheet.landscape .title { line-height: 1.15; }
.sheet.landscape .rows {
  grid-column: 2;
  grid-row: 1 / span 2;
  margin: 0;
  padding-left: calc(4vmin * var(--fit, 1));
  border-left: 2px solid rgba(242, 239, 230, 0.18);
}
.sheet.landscape .rows .row:last-child { margin-bottom: 0; }
/* Jumu'ah under the name: one line each ("1st Jumuʿah 12:30"), no leaders —
   the narrow column has no room for a dotted run worth reading. A touch
   smaller than the day's rows so two words and a time fit on one line. */
.sheet.landscape .jumuah {
  grid-column: 1;
  grid-row: 2;
  align-self: start;
  margin: calc(4vmin * var(--fit, 1)) calc(3vmin * var(--fit, 1)) 0 0;
  padding-top: calc(3vmin * var(--fit, 1));
}
.sheet.landscape .jumuah .row {
  display: flex;
  justify-content: center;
  align-items: baseline;
  font-size: 0.8em;
}
.sheet.landscape .jumuah .dots { display: none; }
.sheet.landscape .jumuah .label { font-size: calc(4.6vmin * var(--label-k) * var(--fit, 1) * 0.8); }
.sheet.landscape .jumuah .v { font-size: calc(4.6vmin * var(--time-k) * var(--fit, 1) * 0.8); }
.sheet.landscape .jumuah .val { margin-left: 0.9em; }
.board[dir='rtl'] .sheet.landscape .jumuah .val { margin-left: 0; margin-right: 0.9em; }
.sheet.landscape .jumuah .venue { display: block; margin: 0.2em 0 0; }
/* With no Jumu'ah the name holds the whole left panel. */
.sheet.landscape.no-jumuah .head { grid-row: 1 / span 2; align-self: center; }
/* Right-to-left: the grid mirrors itself, the divider and insets must follow. */
.board[dir='rtl'] .sheet.landscape .head { padding-right: 0; padding-left: calc(3vmin * var(--fit, 1)); }
.board[dir='rtl'] .sheet.landscape .jumuah { margin-right: 0; margin-left: calc(3vmin * var(--fit, 1)); }
.board[dir='rtl'] .sheet.landscape .rows {
  padding-left: 0;
  padding-right: calc(4vmin * var(--fit, 1));
  border-left: 0;
  border-right: 2px solid rgba(242, 239, 230, 0.18);
}

/* Opt-in only: a board that keeps its own casing must keep it everywhere. */
.sheet.caps .title,
.sheet.caps .subtitle,
.sheet.caps .label,
.sheet.caps .venue,
.sheet.caps .v.phrase,
.sheet.caps .note { text-transform: uppercase; }

/* ── Iqamah countdown and the silence notice ─────────────────────────────── */
.overlay {
  position: absolute;
  top: 0; right: 0; bottom: 0; left: 0;
  background: #0b0b0c;
  text-align: center;
  padding-top: 6vmin;
}

.ov-kicker {
  font-size: 2.8vmin;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--accent);
}

.ring {
  position: relative;
  width: 46vmin;
  height: 46vmin;
  margin: 2vmin auto 0;
}
.ring svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.ring .track { fill: none; stroke: rgba(242, 239, 230, 0.12); stroke-width: 10; }
.ring .arc {
  fill: none;
  stroke: var(--accent);
  stroke-width: 10;
  stroke-linecap: round;
  /* One-second steps, so the ring never animates continuously. A loop that
     never ends costs about a core on these frames. */
  transition: stroke-dashoffset 0.9s linear;
}
.ring-unit {
  display: block;
  margin-top: -1.5vmin;
  font-size: 3.4vmin;
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgba(242, 239, 230, 0.55);
}

.ring-num {
  position: absolute;
  top: 50%; left: 0; right: 0;
  transform: translateY(-50%);
  font-size: 18vmin;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #f2efe6;
}

.ov-name {
  margin-top: 1vmin;
  font-size: 6vmin;
  font-weight: 700;
  color: #ffffff;
}

.ov-silence {
  margin-top: 3vmin;
  font-size: 3.3vmin;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--warn);
}
.ov-silence span { vertical-align: middle; }

.phone {
  width: 4.4vmin;
  height: 4.4vmin;
  margin-right: 1.4vmin;
  vertical-align: -0.9vmin;
  fill: none;
  stroke: var(--warn);
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.phone.big {
  display: block;
  width: 24vmin;
  height: 24vmin;
  margin: 9vmin auto 4vmin;
  stroke-width: 1.3;
}
/* The quiet details stay lighter than the outline. */
.phone .thin { stroke-width: 1.2; opacity: 0.75; }
/* Drawn in the background color under the slash so the stroke reads as a gap
   rather than crossing the phone's edges. */
.phone .cut { stroke: #0b0b0c; stroke-width: 4.2; }
.phone.big .cut { stroke-width: 3.4; }
.phone .slash { stroke: var(--warn); }

.overlay.silent { padding-top: 0; }
.ov-big {
  font-size: 8vmin;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 0.01em;
}
.ov-sub {
  margin-top: 2vmin;
  font-size: 4vmin;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--accent);
}

/* ── Edit mode ─────────────────────────────────────────────────────────────
   Touch targets are sized for a wall panel and a finger, not a mouse. */
/* Bottom-left: the kiosk app draws its own controls (settings, events, pairing)
   down the top-right corner, and they sit above the page. A button there is
   unreachable on a real frame. A pencil, not a gear: it opens times editing,
   not display settings. */
.editbtn {
  position: absolute;
  bottom: 2vmin; left: 2vmin;
  width: 9vmin; height: 9vmin;
  border-radius: 50%;
  border: 1px solid rgba(242, 239, 230, 0.25);
  background: rgba(0, 0, 0, 0.55);
  color: #f2efe6;
  font-size: 4vmin;
  cursor: pointer;
}

.v.tappable {
  border-bottom: 3px dashed var(--accent);
  padding-bottom: 0.1em;
  cursor: pointer;
}

.editbar {
  position: absolute;
  left: 0; right: 0; bottom: 0;
  padding: 1.6vmin 2vmin;
  background: rgba(0, 0, 0, 0.82);
  border-top: 1px solid rgba(242, 239, 230, 0.2);
  text-align: right;
}
.editing { float: left; font-size: 2.4vmin; opacity: 0.8; padding-top: 1vmin; }

.bar-btn {
  margin-left: 1vmin;
  padding: 1.3vmin 3vmin;
  border-radius: 1vmin;
  border: 0;
  background: var(--accent);
  color: #15130f;
  font-size: 2.6vmin;
  font-weight: 700;
  cursor: pointer;
}
.bar-btn.ghost {
  background: transparent;
  color: #f2efe6;
  border: 1px solid rgba(242, 239, 230, 0.35);
}
.bar-btn.wide { display: block; width: 100%; margin: 1.5vmin 0 0; }

.scrim {
  position: absolute;
  top: 0; right: 0; bottom: 0; left: 0;
  background: rgba(0, 0, 0, 0.75);
  text-align: center;
}
.modal {
  position: absolute;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  width: 44vmin;
  padding: 3vmin;
  border-radius: 2vmin;
  background: #1b1c1f;
  border: 1px solid rgba(242, 239, 230, 0.18);
}
.modal h3 { margin: 0 0 2vmin; font-size: 3.2vmin; font-weight: 700; }

.pindots { margin-bottom: 2vmin; }
.pindots i {
  display: inline-block;
  width: 1.8vmin; height: 1.8vmin;
  margin: 0 0.8vmin;
  border-radius: 50%;
  border: 2px solid rgba(242, 239, 230, 0.5);
}
.pindots i.on { background: var(--accent); border-color: var(--accent); }

.pinerr { margin: 0 0 1.5vmin; color: #ff9a8f; font-size: 2.2vmin; }

.modal.wide { width: 56vmin; }

.stepper {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  grid-gap: 1vmin;
  margin-bottom: 1vmin;
}
.stepper .col { text-align: center; }
.stepper .colon {
  font-size: 7vmin;
  font-weight: 700;
  transform: translateY(-1.4vmin);
}

/* Big enough to hit with a thumb on a wall, at arm's length. */
.arrow {
  display: block;
  width: 100%;
  padding: 1.6vmin 0;
  border-radius: 1.2vmin;
  border: 1px solid rgba(242, 239, 230, 0.2);
  background: rgba(242, 239, 230, 0.07);
  color: #f2efe6;
  font-size: 3.4vmin;
  cursor: pointer;
  -webkit-user-select: none;
  user-select: none;
  /* Stops the long-press text-selection callout on a touch panel. */
  -webkit-touch-callout: none;
}
.arrow:active { background: rgba(242, 239, 230, 0.18); }

.digits {
  padding: 1.2vmin 0;
  font-size: 8.5vmin;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.05;
}
.unit {
  margin-top: 0.4vmin;
  font-size: 1.9vmin;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  opacity: 0.55;
}
.hint {
  margin: 0.6vmin 0 0;
  font-size: 2vmin;
  opacity: 0.6;
}

/* Grid gap is fine on Chromium 83 — it is flex gap that is not. */
.keypad {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-gap: 1.2vmin;
}
.keypad button {
  padding: 2vmin 0;
  border-radius: 1vmin;
  border: 1px solid rgba(242, 239, 230, 0.2);
  background: rgba(242, 239, 230, 0.07);
  color: #f2efe6;
  font-size: 3.4vmin;
  cursor: pointer;
}

.modalrow { display: grid; grid-template-columns: 1fr 1fr; grid-gap: 1.2vmin; margin-top: 1.8vmin; }

/* Display panel — a bottom sheet, not a centred modal. The old panel was
   86vmin x 88vh, which on an 800x1280 frame covered the board it was adjusting.
   This one takes the bottom third and leaves the rows visible, so the board is
   genuinely the preview the Display button promises.

   Chromium 83: grid-gap, never gap; no :is(), no logical properties. */
.sheetscrim {
  /* Barely a dim. The point of the sheet is that you can still read the board. */
  background: rgba(0, 0, 0, 0.18);
}
.sheetpanel {
  position: absolute;
  right: 0; bottom: 0; left: 0;
  padding: 2.4vmin 3vmin 3vmin;
  background: #1b1c1f;
  border-top: 1px solid rgba(242, 239, 230, 0.18);
  border-radius: 2vmin 2vmin 0 0;
  max-height: 72vh;
  overflow-y: auto;
}
.tabs { display: grid; grid-template-columns: repeat(4, 1fr); grid-gap: 1vmin; }
.tab {
  height: 6.6vmin;
  padding: 0 1vmin;
  border-radius: 1vmin;
  border: 1px solid rgba(242, 239, 230, 0.18);
  background: transparent;
  color: #f2efe6;
  font-size: 2.3vmin;
  font-family: inherit;
  white-space: nowrap;
  cursor: pointer;
}
.tab.on {
  background: rgba(242, 239, 230, 0.14);
  border-color: rgba(242, 239, 230, 0.5);
  font-weight: 700;
}
/* Holds the sheet at one height across all four tabs: four field rows is the
   tallest body, and a sheet that resizes under a finger is a mis-tap. */
.tabbody {
  min-height: 36vmin;
  padding-top: 2vmin;
}
.fields { display: grid; grid-template-columns: 1fr; grid-gap: 1.2vmin; }
.field {
  display: grid;
  /* The readout column holds "100%" and "1 min", so it is sized for the longer
     of the two and never wraps — a wrapped value pushed the + button out. */
  grid-template-columns: 1fr auto 12vmin auto;
  align-items: center;
}
.fname {
  font-size: 2.4vmin;
  opacity: 0.8;
  text-align: left;
  white-space: nowrap;
  padding-right: 1vmin;
}
.fval { font-size: 2.8vmin; font-weight: 700; text-align: center; white-space: nowrap; }
.arrow.sm {
  width: 7vmin; height: 7vmin;
  font-size: 3.6vmin; line-height: 1;
}
.swatches { display: grid; grid-template-columns: repeat(7, 1fr); grid-gap: 1.2vmin; }
.colorrow {
  display: grid;
  grid-template-columns: 13vmin 1fr;
  align-items: center;
  margin-bottom: 1.2vmin;
}
.colorrow .swatch { height: 5.2vmin; }

/* Landscape: vmin is the 800px short side, so the same sheet that takes a third
   of a portrait frame takes well over half a landscape one — and there the
   width is spare, not the height. Two columns, shorter body, and the board
   keeps most of the screen. */
@media (orientation: landscape) {
  .sheetpanel { padding: 1.8vmin 3vmin 2.2vmin; }
  .tabbody { min-height: 17vmin; padding-top: 1.6vmin; }
  .fields { grid-template-columns: 1fr 1fr; grid-gap: 1vmin 4vmin; }
  /* Four color strips stacked would cost half a landscape screen. */
  .colorrows { display: grid; grid-template-columns: 1fr 1fr; grid-gap: 0 4vmin; }
}
.swatch {
  height: 8vmin;
  border-radius: 1vmin;
  border: 2px solid rgba(242, 239, 230, 0.2);
  cursor: pointer;
}
/* The selected swatch has to be obvious from across the room, and a brighter
   border is not — the swatches are already pale. A dark gap plus a white ring
   reads at a glance. box-shadow, not outline-offset: Chromium 83. */
.swatch.on {
  border-color: #1b1c1f;
  border-width: 3px;
  box-shadow: 0 0 0 3px #f2efe6;
}
.bar-btn:disabled { opacity: 0.4; }
.modalrow .bar-btn { margin-left: 0; }

/* Portrait: the type stays the same physical size (vmin), so the spare height is
   spent on breathing room rather than on bigger letters — a tall board should look
   deliberate, not letterboxed. */
@media (orientation: portrait) {
  .head { margin-bottom: 6vmin; }
  .row { margin-bottom: calc(4vmin * var(--gap-k)); }
  .jumuah { margin-top: 6vmin; padding-top: 4.5vmin; }
  .rows { margin-top: 2vmin; }
}

[dir='rtl'] .row { text-align: right; }
[dir='rtl'] .val { text-align: left; }
[dir='rtl'] .venue { margin-left: 0; margin-right: 0.6em; }
</style>
