<template>
  <!-- The one editor for every layout, the Iqamah Board included: prayer names,
       iqamah times and Jumu'ah. Opened by the TV app's native pencil
       (window.boardEdit, wired in App.vue) or the board's own tap-revealed ✎ on a
       frame; nothing of it is on screen otherwise. -->
  <div v-if="stage" class="iqp" :class="{ kbd: kbdMode }" @pointerdown.capture="kbdMode = false">
    <div class="scrim" @click.self="close">

      <!-- PIN -->
      <div v-if="stage === 'pin'" ref="pinEl" class="modal">
        <h3>Enter PIN</h3>
        <div class="pindots">
          <i v-for="n in PIN_LEN" :key="n" :class="{ on: pin.length >= n }"></i>
        </div>
        <p v-if="pinError" class="pinerr">{{ pinError }}</p>
        <div class="keypad">
          <button v-for="k in KEYS" :key="k" @click.stop="press(k)">{{ k }}</button>
        </div>
        <!-- On a TV the app can (re)pair from here at any time: after switching
             mosque, after a revoke, or when this screen was never paired. -->
        <div v-if="canPair" class="modalrow">
          <button class="bar-btn ghost" @click.stop="close">Cancel</button>
          <button class="bar-btn" :class="{ ghost: !needsPairing }" @click.stop="startPairing">
            Sign in on phone
          </button>
        </div>
        <div v-else class="modalrow one">
          <button class="bar-btn ghost" @click.stop="close">Cancel</button>
        </div>
      </div>

      <!-- Everything editable, at a glance -->
      <div v-else-if="stage === 'list'" ref="listEl" class="modal list">
        <h3>Edit prayer times</h3>
        <div class="cols">
          <div class="col-prayers">
            <div class="colhead"><span>Name</span><span>Iqamah</span></div>
            <div v-for="p in rows" :key="p.bind" class="prow">
              <button class="pname" :class="{ changed: p.nameChanged }" :data-k="'n-' + p.bind"
                @click.stop="openName({ kind: 'prayer', bind: p.bind })">{{ p.name }}</button>
              <button class="pval" :class="{ changed: p.changed }" :data-k="'t-' + p.bind"
                @click.stop="openTime({ kind: 'prayer', bind: p.bind })">{{ p.value || '—' }}</button>
            </div>
          </div>
          <div class="col-jumuah">
            <div class="colhead"><span>Jumu'ah</span><span v-if="jumuahChanged" class="dirty">changed</span></div>
            <div v-for="(j, i) in jumuahList" :key="i" class="prow">
              <button class="pname" :data-k="'jl-' + i"
                @click.stop="openName({ kind: 'jumuah', index: i })">{{ j.label }}</button>
              <button class="pval" :data-k="'jt-' + i"
                @click.stop="openTime({ kind: 'jumuah', index: i })">{{ j.value || '—' }}</button>
              <button class="del" :data-k="'jx-' + i" aria-label="Remove"
                @click.stop="removeJumuah(i)">✕</button>
            </div>
            <p v-if="!jumuahList.length" class="empty">None. Friday shows Dhuhr.</p>
            <button v-if="jumuahList.length < MAX_JUMUAH" class="add" data-k="j-add"
              @click.stop="addJumuah">+ Add Jumu'ah</button>
          </div>
        </div>
        <p class="status">{{ status || (kbdMode ? 'Select a name or a time and press OK. Save applies it.' : 'Tap a name or a time to change it. Save applies it.') }}</p>
        <div class="modalrow" :class="{ three: showDisplay }">
          <button v-if="showDisplay" class="bar-btn ghost" data-k="display" @click.stop="openDisplay">Display</button>
          <button class="bar-btn ghost" data-k="done" @click.stop="close">Done</button>
          <button class="bar-btn" data-k="save" :disabled="busy" @click.stop="save">{{ busy ? '…' : 'Save' }}</button>
        </div>
      </div>

      <!-- One time: hour and minute steppers. Nobody types a time on a wall. -->
      <div v-else-if="stage === 'time'" class="modal wide">
        <h3>{{ editing.title }}</h3>
        <div class="stepper">
          <div class="col" :class="{ active: col === 'h' }">
            <button class="arrow" tabindex="-1"
              @pointerdown.stop="hold('h', 1)" @pointerup.stop="release"
              @pointerleave="release" @pointercancel="release">▲</button>
            <div class="digits">{{ draftH }}</div>
            <button class="arrow" tabindex="-1"
              @pointerdown.stop="hold('h', -1)" @pointerup.stop="release"
              @pointerleave="release" @pointercancel="release">▼</button>
            <div class="unit">Hour</div>
          </div>
          <div class="colon">:</div>
          <div class="col" :class="{ active: col === 'm' }">
            <button class="arrow" tabindex="-1"
              @pointerdown.stop="hold('m', 1)" @pointerup.stop="release"
              @pointerleave="release" @pointercancel="release">▲</button>
            <div class="digits">{{ pad2(draftM) }}</div>
            <button class="arrow" tabindex="-1"
              @pointerdown.stop="hold('m', -1)" @pointerup.stop="release"
              @pointerleave="release" @pointercancel="release">▼</button>
            <div class="unit">Minute</div>
          </div>
        </div>
        <p class="hint">{{ kbdMode
          ? 'Up / Down to change. Left / Right moves to hour, minute, Cancel and Set. OK sets it.'
          : 'Hold an arrow to move faster.' }} Was {{ editing.was }}.</p>
        <div class="modalrow">
          <button class="bar-btn ghost" :class="{ sel: kbdMode && col === 'cancel' }" tabindex="-1"
            @click.stop="stage = 'list'">Cancel</button>
          <button class="bar-btn" :class="{ sel: kbdMode && col === 'set' }" tabindex="-1"
            @click.stop="commitTime">Set</button>
        </div>
      </div>

      <!-- One name: the screen's own keyboard -->
      <div v-else-if="stage === 'name'" ref="nameEl" class="modal wide">
        <h3>{{ editing.title }}</h3>
        <input ref="nameInput" v-model="nameText" class="nameinput" type="text" maxlength="40"
          autocomplete="off" autocorrect="off" spellcheck="false"
          @input="touchIdle" @keydown.enter.prevent="commitName">
        <p class="hint">{{ editing.hint }}</p>
        <div class="modalrow" :class="{ three: editing.kind === 'prayer' }">
          <button v-if="editing.kind === 'prayer'" class="bar-btn ghost" @click.stop="resetName">Default</button>
          <button class="bar-btn ghost" @click.stop="stage = 'list'">Cancel</button>
          <button class="bar-btn" @click.stop="commitName">Set</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * Editing a mosque's schedule from the screen itself, on every layout.
 *
 * A paired screen holds a frame token; the PIN exchanges it for a short-lived
 * edit token (board.php?action=unlock). Save then writes:
 *   • times that changed — action=save_times, flat-forward from today
 *   • names and Jumu'ah that changed — action=save_details, into the mosque's
 *     board document, which every layout reads (mosqueOverrides.js)
 *
 * Remote-driven on a TV: while open the page asks the app for every key (App.vue
 * relays `active`), and Back arrives through back(). Touch works the same way on
 * a frame.
 *
 * Chromium 83: no flex gap, no logical properties, no :focus-visible.
 */
import { computed, ref, reactive, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { parseClock, BINDABLE, JUMUAH_TIMES } from '../utils/board.js'

const props = defineProps({
  prayerData: { type: Object, default: null },
  mosqueId:   { type: String, default: '' },
  frameToken: { type: String, default: '' },
  canPair:    { type: Boolean, default: false },
  boardApi:   { type: String, default: 'https://getathan.com/api/board.php' },
  idleSec:    { type: Number, default: 120 },
  /** The mosque's saved name overrides, by bind. */
  names:      { type: Object, default: () => ({}) },
  /** On the Iqamah Board: what its rows are called and the times they show. */
  boardLabels: { type: Object, default: null },
  boardTimes:  { type: Object, default: null },
  /** The Jumu'ah list on screen now, board shape: [{ label, value, venue? }]. */
  jumuah:     { type: Array, default: () => [] },
  /** The board's per-screen Display sheet is reachable from here. */
  showDisplay: { type: Boolean, default: false },
})
const emit = defineEmits(['active', 'saved', 'details-saved', 'display'])

const PIN_LEN = 6
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓']
const LABELS = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' }
const ORDINALS = ["1st Jumu'ah", "2nd Jumu'ah", "3rd Jumu'ah", "4th Jumu'ah", "5th Jumu'ah", "6th Jumu'ah"]
const MAX_JUMUAH = 6

const stage = ref(null)          // null | 'pin' | 'list' | 'time' | 'name'
const kbdMode = ref(true)
const pin = ref('')
const pinError = ref('')
const needsPairing = ref(false)
const editToken = ref('')
const busy = ref(false)
const status = ref('')
const timeDrafts = reactive({})  // bind -> "H:MM"
const nameDrafts = reactive({})  // bind -> name ('' = back to the default)
const jumuahDraft = ref(null)    // a copy of the list once anything in it changes
const editing = ref(null)
const draftH = ref(12)
const draftM = ref(0)
const col = ref('h')
const nameText = ref('')
const pinEl = ref(null)
const listEl = ref(null)
const nameEl = ref(null)
const nameInput = ref(null)
let lastKey = null
let idleTimer = null

const pad2 = n => String(n).padStart(2, '0')

/** What a prayer is called now: the board's row label, else the saved override. */
function savedName (bind) {
  return (props.boardLabels && props.boardLabels[bind]) || props.names[bind] || LABELS[bind]
}

const rows = computed(() => BINDABLE.map(bind => {
  const shown = (props.boardTimes && props.boardTimes[bind]) || props.prayerData?.[`${bind}_iqamah`] || ''
  const draft = nameDrafts[bind]
  return {
    bind,
    name: draft !== undefined ? (draft || LABELS[bind]) : savedName(bind),
    nameChanged: draft !== undefined && (draft || LABELS[bind]) !== savedName(bind),
    value: timeDrafts[bind] || shown,
    changed: !!timeDrafts[bind] && timeDrafts[bind] !== shown,
  }
}))

const jumuahList = computed(() => jumuahDraft.value || props.jumuah || [])
const jumuahChanged = computed(() =>
  jumuahDraft.value !== null && JSON.stringify(jumuahDraft.value) !== JSON.stringify(props.jumuah || []))

const dirty = computed(() =>
  rows.value.some(r => r.changed || r.nameChanged) || jumuahChanged.value)

function native (action, payload) {
  try { window.AndroidNative?.postMessage?.(action, JSON.stringify(payload || {})) } catch (e) { /* not in the app */ }
}

watch(() => stage.value !== null, open => emit('active', open))
watch(stage, s => {
  nextTick(() => focusStage(s))
  // On a TV the page only gets keyboard focus once the app has handed it over
  // ("boardKeys"), which lands just after the first attempt. Try once more.
  setTimeout(() => {
    const root = stageRoot()
    if (stage.value === s && root && !root.contains(document.activeElement)) focusStage(s)
  }, 300)
})

function touchIdle () {
  clearTimeout(idleTimer)
  if (props.idleSec > 0) idleTimer = setTimeout(close, props.idleSec * 1000)
}

/** The pencil. Unpaired: straight to pairing. Unlocked: straight to the list.
 *  @param kbd opened from the remote (focus ring, keyboard on demand) or by touch */
function open (kbd = true) {
  kbdMode.value = !!kbd
  status.value = ''
  if (!props.frameToken) { if (props.canPair) native('boardPair', {}); return }
  if (editToken.value) { stage.value = 'list'; touchIdle(); return }
  pin.value = ''; pinError.value = ''; needsPairing.value = false
  stage.value = 'pin'
  touchIdle()
}

function clearDrafts () {
  for (const k of Object.keys(timeDrafts)) delete timeDrafts[k]
  for (const k of Object.keys(nameDrafts)) delete nameDrafts[k]
  jumuahDraft.value = null
}

function close () {
  stage.value = null
  editing.value = null
  release()
  clearTimeout(idleTimer)
  // Unsaved edits do not outlive the session; the edit token expires server-side.
  clearDrafts()
  editToken.value = ''
}

function startPairing () {
  close()
  native('boardPair', {})
}

function press (k) {
  touchIdle()
  if (k === '⌫') { pin.value = pin.value.slice(0, -1); return }
  if (k === '✓') { submitPin(); return }
  if (pin.value.length >= PIN_LEN) return
  pin.value += k
  if (pin.value.length === PIN_LEN) submitPin()
}

const PIN_ERRORS = {
  wrong_pin: 'Wrong PIN',
  locked_try_later: 'Too many tries. Wait 5 minutes.',
  no_pin_set: 'No PIN set for this mosque yet',
  frame_not_recognised: 'This screen is not set up',
  frame_not_provisioned: 'This screen is not set up',
}

async function submitPin () {
  if (busy.value) return
  busy.value = true
  pinError.value = ''
  try {
    const res = await fetch(`${props.boardApi}?action=unlock`, {
      method: 'POST',
      // Body, not a header: the API's CORS policy rejects custom headers.
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: props.mosqueId, pin: pin.value, frameToken: props.frameToken }),
    })
    const data = await res.json().catch(() => null)
    if (!res.ok || !data?.editToken) {
      pinError.value = PIN_ERRORS[data?.error] || 'Wrong PIN'
      if (props.canPair && /^frame_not_/.test(data?.error || '')) {
        needsPairing.value = true
        pinError.value = 'This TV is not paired with this mosque. Sign in on your phone to pair it.'
      }
      pin.value = ''
      return
    }
    editToken.value = data.editToken
    stage.value = 'list'
  } catch (e) {
    pinError.value = 'Could not reach the server'
    pin.value = ''
  } finally {
    busy.value = false
  }
}

// ── Times ───────────────────────────────────────────────────────────────────
function openTime (target) {
  const isPrayer = target.kind === 'prayer'
  const row = isPrayer ? rows.value.find(r => r.bind === target.bind) : jumuahList.value[target.index]
  const value = row?.value || ''
  const parsed = parseClock(value)
  draftH.value = parsed ? parsed.h12 : (isPrayer ? 12 : 1)
  draftM.value = parsed ? parsed.m : 0
  col.value = 'h'
  lastKey = isPrayer ? `t-${target.bind}` : `jt-${target.index}`
  editing.value = { ...target, title: isPrayer ? row.name : row.label, was: value || '—' }
  stage.value = 'time'
  touchIdle()
}

/** Hours wrap 1..12, minutes 0..59. No AM/PM: storage infers it per prayer. */
function bump (part, dir) {
  touchIdle()
  if (part === 'h') draftH.value = ((draftH.value - 1 + dir + 12) % 12) + 1
  else draftM.value = (draftM.value + dir + 60) % 60
}

// Tap steps once; holding repeats, so 3:30 -> 3:45 is a hold rather than 15 taps.
let holdTimer = null, repeatTimer = null
function hold (part, dir) {
  bump(part, dir)
  holdTimer = setTimeout(() => { repeatTimer = setInterval(() => bump(part, dir), 90) }, 400)
}
function release () {
  clearTimeout(holdTimer); clearInterval(repeatTimer)
  holdTimer = null; repeatTimer = null
}

function editableJumuah () {
  if (!jumuahDraft.value) jumuahDraft.value = JSON.parse(JSON.stringify(props.jumuah || []))
  return jumuahDraft.value
}

function commitTime () {
  const v = `${draftH.value}:${pad2(draftM.value)}`
  const t = editing.value
  if (t.kind === 'prayer') timeDrafts[t.bind] = v
  else { const list = editableJumuah(); if (list[t.index]) list[t.index].value = v }
  editing.value = null
  stage.value = 'list'
  touchIdle()
}

// ── Names ───────────────────────────────────────────────────────────────────
function openName (target) {
  const isPrayer = target.kind === 'prayer'
  const current = isPrayer ? rows.value.find(r => r.bind === target.bind).name : jumuahList.value[target.index].label
  lastKey = isPrayer ? `n-${target.bind}` : `jl-${target.index}`
  nameText.value = current
  editing.value = {
    ...target,
    title: isPrayer ? `Rename ${LABELS[target.bind]}` : "Rename Jumu'ah",
    hint: isPrayer
      ? `Shown on every screen of this mosque, in every language. Default puts back the screen's own name.`
      : 'Shown on every screen of this mosque on Fridays.',
  }
  stage.value = 'name'
  touchIdle()
}

function commitName () {
  const t = editing.value
  const v = nameText.value.replace(/\s+/g, ' ').trim().slice(0, 40)
  if (t.kind === 'prayer') {
    // Typing the default name back is the same as asking for the default: the
    // screen then keeps translating it.
    nameDrafts[t.bind] = v === LABELS[t.bind] ? '' : v
  } else if (v) {
    const list = editableJumuah()
    if (list[t.index]) list[t.index].label = v
  }
  editing.value = null
  stage.value = 'list'
  touchIdle()
}

function resetName () {
  nameText.value = LABELS[editing.value.bind]
  commitName()
}

// ── Jumu'ah ─────────────────────────────────────────────────────────────────
function addJumuah () {
  const list = editableJumuah()
  if (list.length >= MAX_JUMUAH) return
  list.push({ label: ORDINALS[list.length], value: JUMUAH_TIMES[list.length] || JUMUAH_TIMES[JUMUAH_TIMES.length - 1] })
  lastKey = `jt-${list.length - 1}`
  nextTick(() => focusStage('list'))
  touchIdle()
}

function removeJumuah (i) {
  const list = editableJumuah()
  list.splice(i, 1)
  lastKey = list.length ? `jx-${Math.min(i, list.length - 1)}` : 'j-add'
  nextTick(() => focusStage('list'))
  touchIdle()
}

function openDisplay () {
  if (dirty.value) { status.value = 'Save first, or press Done to drop the changes.'; return }
  // Display needs no write access, but it is part of editing this screen, so it
  // sits behind the PIN like everything else here.
  close()
  emit('display')
}

// ── Save ────────────────────────────────────────────────────────────────────
/** Today on this screen, as YYYY-MM-DD: "flat-forward from today" means today here. */
function localDate () {
  const d = new Date()
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

async function post (action, body) {
  const res = await fetch(`${props.boardApi}?action=${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: props.mosqueId, editToken: editToken.value, ...body }),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) { const err = new Error(data?.error || 'failed'); err.code = data?.error; throw err }
  return data
}

function expired () {
  editToken.value = ''
  status.value = ''
  pinError.value = 'Session expired. Enter the PIN again.'
  pin.value = ''
  stage.value = 'pin'
}

async function save () {
  if (busy.value) return
  const times = {}
  for (const r of rows.value) if (r.changed && parseClock(r.value)) times[r.bind] = r.value
  const details = {}
  const nameChanges = rows.value.filter(r => r.nameChanged)
  if (nameChanges.length) {
    details.names = {}
    for (const r of nameChanges) details.names[r.bind] = nameDrafts[r.bind]
  }
  if (jumuahChanged.value) details.jumuah = jumuahDraft.value.filter(j => j.value)
  const hasTimes = Object.keys(times).length > 0
  const hasDetails = Object.keys(details).length > 0
  if (!hasTimes && !hasDetails) { status.value = 'Nothing changed'; return }

  busy.value = true
  status.value = 'Saving…'
  const done = []
  try {
    if (hasTimes) {
      const data = await post('save_times', { times, today: localDate() })
      done.push(data?.changed === 0 ? 'times already up to date' : `times · ${data?.days ?? 0} days`)
      // The time drafts stay on screen until the refreshed schedule arrives with
      // the same values; then the layout underneath shows them too.
      emit('saved')
    }
    if (hasDetails) {
      const data = await post('save_details', details)
      // The document comes back as saved; the layouts take it straight away.
      emit('details-saved', data?.board || null)
      for (const k of Object.keys(nameDrafts)) delete nameDrafts[k]
      jumuahDraft.value = null
      done.push(details.names && details.jumuah ? "names and Jumu'ah" : details.names ? 'names' : "Jumu'ah")
    }
    status.value = `Saved · ${done.join(' · ')}`
  } catch (e) {
    if (e.code === 'unlock_expired' || e.code === 'not_unlocked') { expired(); return }
    const what = done.length ? `Saved ${done.join(', ')}, but not the rest: ` : ''
    status.value = what + (e.code === 'no_schedule' ? 'no schedule for this mosque.'
                 : e.code === 'bad_jumuah_time' ? "a Jumu'ah time is not valid."
                 : e.code ? 'could not save.' : 'no connection.')
    if (!what) status.value = status.value.charAt(0).toUpperCase() + status.value.slice(1)
  } finally {
    busy.value = false
    touchIdle()
  }
}

// ── Remote ──────────────────────────────────────────────────────────────────
function focusables (root) {
  if (!root) return []
  const all = root.querySelectorAll('button:not([disabled]):not([tabindex="-1"]), input')
  const out = []
  for (let i = 0; i < all.length; i++) if (all[i].offsetParent !== null) out.push(all[i])
  return out
}

function focusEl (el) {
  if (!el) return
  el.focus()
  // The list scrolls on a portrait frame with several Jumu'ah sessions.
  if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest' })
}

function moveFocus (root, dir) {
  const list = focusables(root)
  if (!list.length) return
  const cur = document.activeElement
  if (list.indexOf(cur) === -1) { focusEl(list[0]); return }
  const r = cur.getBoundingClientRect()
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2
  const sideways = dir === 'left' || dir === 'right'
  let best = null, bestScore = Infinity
  for (const el of list) {
    if (el === cur) continue
    const q = el.getBoundingClientRect()
    const x = q.left + q.width / 2 - cx, y = q.top + q.height / 2 - cy
    const along = dir === 'right' ? x : dir === 'left' ? -x : dir === 'down' ? y : -y
    const across = sideways ? Math.abs(y) : Math.abs(x)
    if (along <= 1) continue
    // Something in the same row (or column) always beats something nearer but
    // off to the side: Right from Done is Save, not the time above it.
    const inLine = sideways
      ? q.top < r.bottom && q.bottom > r.top
      : q.left < r.right && q.right > r.left
    const score = (inLine ? 0 : 100000) + along + across * 2
    if (score < bestScore) { bestScore = score; best = el }
  }
  if (best) focusEl(best)
}

function stageRoot () {
  return { pin: pinEl.value, list: listEl.value, name: nameEl.value }[stage.value] || null
}

function focusStage (s) {
  if (s === 'pin') { focusables(pinEl.value)[0]?.focus(); return }
  if (s === 'list') {
    const root = listEl.value
    if (!root) return
    // Times are what people come to change, so a fresh list starts on Fajr's.
    const back = root.querySelector(`[data-k="${lastKey || 't-fajr'}"]`)
    focusEl(back || focusables(root)[0])
    return
  }
  if (s === 'name') {
    const input = nameInput.value
    if (!input) return
    input.focus()
    try { input.setSelectionRange(input.value.length, input.value.length) } catch (e) { /* older engines */ }
    // A WebView only raises the keyboard for a tap; on a TV the app does it.
    if (kbdMode.value) native('showKeyboard', {})
  }
}

/** Back on the remote: one step out. */
function back () {
  if (stage.value === 'time' || stage.value === 'name') { release(); stage.value = 'list'; return }
  close()
}

const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
const TIME_STOPS = ['h', 'm', 'cancel', 'set']

function onKey (e) {
  if (!stage.value) return
  const key = e.key
  const dir = ARROWS[key]
  const ok = key === 'Enter'
  // The layout underneath never sees a key while the panel is open.
  e.stopImmediatePropagation()
  kbdMode.value = true
  touchIdle()

  // Typing a name: the field keeps its own keys (letters, Left/Right, Backspace).
  if (stage.value === 'name' && document.activeElement === nameInput.value) {
    if (ok) { e.preventDefault(); commitName(); return }
    if (key === 'Escape') { e.preventDefault(); back(); return }
    if (dir === 'down') { e.preventDefault(); moveFocus(nameEl.value, 'down'); return }
    if (dir === 'up') e.preventDefault()
    return
  }

  if (!dir && !ok && key !== 'Escape' && key !== 'Backspace' && !/^[0-9]$/.test(key)) return
  e.preventDefault()
  if (key === 'Escape') { back(); return }

  if (stage.value === 'time') {
    // Left / Right walk hour → minute → Cancel → Set. On the digits Up / Down
    // change the value; on the buttons Up goes back to the digits.
    const onButton = col.value === 'cancel' || col.value === 'set'
    if (dir === 'left' || dir === 'right') {
      const i = TIME_STOPS.indexOf(col.value) + (dir === 'right' ? 1 : -1)
      col.value = TIME_STOPS[Math.max(0, Math.min(TIME_STOPS.length - 1, i))]
    } else if (dir === 'up') {
      if (onButton) col.value = col.value === 'cancel' ? 'h' : 'm'
      else bump(col.value, 1)
    } else if (dir === 'down') {
      if (!onButton) bump(col.value, -1)
    } else if (ok) {
      if (col.value === 'cancel') stage.value = 'list'
      else commitTime()
    }
    return
  }
  if (stage.value === 'pin') {
    if (/^[0-9]$/.test(key)) { press(key); return }
    if (key === 'Backspace') { press('⌫'); return }
  }
  const root = stageRoot()
  if (dir) { moveFocus(root, dir); return }
  if (ok) {
    const el = document.activeElement
    if (el && root && root.contains(el)) el.click()
    else focusStage(stage.value)
  }
}

const isOpen = () => stage.value !== null
defineExpose({ open, back, isOpen })

onMounted(() => {
  // Capture phase, so a layout's own key handling never sees keys meant for the panel.
  window.addEventListener('keydown', onKey, true)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey, true)
  clearTimeout(idleTimer)
  release()
  if (stage.value) emit('active', false)
})
</script>

<style scoped>
.iqp {
  position: fixed;
  top: 0; right: 0; bottom: 0; left: 0;
  z-index: 9000;
  --accent: #f0dcaa;
  color: #f2efe6;
  font-family: 'Helvetica Neue', Arial, sans-serif;
}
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
  max-width: 94vw;
  max-height: 94vh;
  overflow-y: auto;
  box-sizing: border-box;
  padding: 3vmin;
  border-radius: 2vmin;
  background: #1b1c1f;
  border: 1px solid rgba(242, 239, 230, 0.18);
}
.modal.wide { width: 60vmin; }
.modal.list { width: 124vmin; padding: 2.6vmin 3vmin; }
.modal h3 { margin: 0 0 1.8vmin; font-size: 3.2vmin; font-weight: 700; }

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

.keypad { display: grid; grid-template-columns: repeat(3, 1fr); grid-gap: 1.2vmin; }
.keypad button {
  padding: 2vmin 0;
  border-radius: 1vmin;
  border: 1px solid rgba(242, 239, 230, 0.2);
  background: rgba(242, 239, 230, 0.07);
  color: #f2efe6;
  font-size: 3.4vmin;
  cursor: pointer;
}

/* Prayers on the left, Jumu'ah on the right; one column on a portrait frame. */
.cols { display: grid; grid-template-columns: 1fr 1fr; grid-gap: 4vmin; text-align: left; }
@media (orientation: portrait) {
  .modal.list { width: 94vw; }
  .cols { grid-template-columns: 1fr; grid-gap: 2.4vmin; }
}
.colhead {
  display: flex;
  justify-content: space-between;
  padding: 0 0.4vmin 0.6vmin;
  font-size: 1.8vmin;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  opacity: 0.55;
}
.colhead .dirty { color: var(--accent); opacity: 1; }
.prow {
  display: flex;
  align-items: center;
  padding: 0.6vmin 0;
  border-bottom: 1px solid rgba(242, 239, 230, 0.08);
}
.prow button { cursor: pointer; color: #f2efe6; }
.pname {
  flex: 1 1 auto;
  min-width: 0;
  margin-right: 1.2vmin;
  padding: 0.8vmin 1.4vmin;
  border-radius: 1vmin;
  border: 1px solid transparent;
  background: transparent;
  text-align: left;
  font-size: 3vmin;
  font-weight: 600;
  letter-spacing: 0.04em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pval {
  flex: 0 0 auto;
  min-width: 15vmin;
  padding: 0.8vmin 1.6vmin;
  border-radius: 1vmin;
  border: 1px solid rgba(242, 239, 230, 0.2);
  background: rgba(242, 239, 230, 0.07);
  font-size: 3.4vmin;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.del {
  flex: 0 0 auto;
  margin-left: 1vmin;
  width: 5.2vmin;
  padding: 0.8vmin 0;
  border-radius: 1vmin;
  border: 1px solid rgba(242, 239, 230, 0.2);
  background: transparent;
  font-size: 2.4vmin;
}
.pname.changed, .pval.changed { color: var(--accent); border-color: var(--accent); }
.empty { margin: 1.2vmin 0.4vmin; font-size: 2.2vmin; opacity: 0.6; }
.add {
  display: block;
  width: 100%;
  margin-top: 1.2vmin;
  padding: 1vmin;
  border-radius: 1vmin;
  border: 1px dashed rgba(242, 239, 230, 0.35);
  background: transparent;
  color: #f2efe6;
  font-size: 2.4vmin;
  cursor: pointer;
}
.status { margin: 1.6vmin 0 0; font-size: 2.1vmin; opacity: 0.75; }

.nameinput {
  display: block;
  width: 100%;
  box-sizing: border-box;
  padding: 1.6vmin 2vmin;
  border-radius: 1vmin;
  border: 1px solid var(--accent);
  background: rgba(242, 239, 230, 0.07);
  color: #f2efe6;
  font-size: 4vmin;
  font-family: inherit;
  text-align: center;
}

.stepper {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  grid-gap: 1vmin;
  margin-bottom: 1vmin;
}
.stepper .col { text-align: center; border-radius: 1.2vmin; }
.stepper .col.active { background: rgba(242, 239, 230, 0.06); }
.stepper .col.active .digits { color: var(--accent); }
.stepper .colon { font-size: 7vmin; font-weight: 700; transform: translateY(-1.4vmin); }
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
}
.digits { padding: 1.2vmin 0; font-size: 8.5vmin; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1.05; }
.unit { margin-top: 0.4vmin; font-size: 1.9vmin; letter-spacing: 0.16em; text-transform: uppercase; opacity: 0.55; }
.hint { margin: 1vmin 0 0; font-size: 2vmin; opacity: 0.6; }

.modalrow { display: grid; grid-template-columns: 1fr 1fr; grid-gap: 1.2vmin; margin-top: 1.8vmin; }
.modalrow.three { grid-template-columns: 1fr 1fr 1fr; }
.modalrow.one { grid-template-columns: 1fr; }
.bar-btn {
  padding: 1.3vmin 3vmin;
  border-radius: 1vmin;
  border: 0;
  background: var(--accent);
  color: #15130f;
  font-size: 2.6vmin;
  font-weight: 700;
  cursor: pointer;
}
.bar-btn.ghost { background: transparent; color: #f2efe6; border: 1px solid rgba(242, 239, 230, 0.35); }
.bar-btn:disabled { opacity: 0.4; }
.iqp.kbd .bar-btn.sel { outline: 0.5vmin solid var(--accent); outline-offset: 0.3vmin; }

.iqp :focus { outline: none; }
.iqp.kbd :focus { outline: 0.5vmin solid var(--accent); outline-offset: 0.3vmin; }
.iqp.kbd .nameinput:focus { outline-offset: 0.5vmin; }
</style>
