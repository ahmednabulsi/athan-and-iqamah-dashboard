<template>
  <SectionCard
    id="Device controls"
    :title="t('deviceControls')"
    :summary="t('deviceControlsSum')"
    :open="open"
    @toggle="$emit('toggle')"
  >
    <div class="row">
      <label>{{ t('volume') }}<span class="help">{{ volText }}</span></label>
      <input class="vol" type="range" min="0" :max="maxVolume" v-model.number="volume" @change="setVolume" />
    </div>

    <div class="row">
      <label>{{ t('brightness') }}<span class="help">{{ brightText }}</span></label>
      <input class="vol" type="range" min="10" max="255" v-model.number="brightness" @change="setBrightness" />
    </div>

    <div class="row">
      <label>{{ t('adhanNow') }}<span class="help">{{ t('adhanNowSum') }}</span></label>
      <button type="button" class="rowbtn" @click="silence">{{ t('silence') }}</button>
    </div>

    <div class="row">
      <label>{{ t('dashboard') }}<span class="help">{{ t('dashboardSum') }}</span></label>
      <button type="button" class="rowbtn" @click="restartDashboard">{{ t('restart') }}</button>
    </div>

    <div class="row">
      <label>{{ t('displayRow') }}<span class="help">{{ t('displaySum') }}</span></label>
      <button type="button" class="rowbtn danger" @click="reboot">{{ t('reboot') }}</button>
    </div>

    <div class="row">
      <label>{{ t('software') }}<span class="help">{{ updateStatus }}</span></label>
      <button type="button" class="rowbtn" :disabled="checking" @click="checkUpdates">
        {{ t('check') }}
      </button>
    </div>

    <div class="row">
      <label>{{ t('boardEditing') }}<span class="help">{{ t('boardEditingSum') }}</span></label>
      <a class="rowbtn" :href="boardUrl">{{ t('setUp') }}</a>
    </div>
  </SectionCard>
</template>

<script setup>
/**
 * Things you do to the display right now, as opposed to settings you save.
 *
 * Kept out of the schema and out of the Save/Discard flow deliberately: a volume
 * slider that only takes effect after pressing Save would be useless for setting a
 * level by ear, and silencing an adhan that is sounding cannot wait for a round trip
 * through a form.
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import SectionCard from './SectionCard.vue'
import { api, apiPost, token } from '../api.js'
import { t } from '../i18n.js'

const props = defineProps({ open: { type: Boolean, default: false } })
const emit = defineEmits(['toggle', 'toast'])

const volume = ref(0)
const maxVolume = ref(15)
const brightness = ref(128)
const brightnessKnown = ref(false)
const updateStatus = ref('—')
const checking = ref(false)
const mosqueId = ref('')

const volText = computed(() => `${volume.value} / ${maxVolume.value}`)
const brightText = computed(() =>
  brightnessKnown.value ? `${Math.round((brightness.value / 255) * 100)}%` : t('notSupported'))

/**
 * The board editor, told where to come back to and which mosque to edit.
 *
 * `frame` is this server's own /board-token address: the editor is HTTPS and this
 * server is plain HTTP on the LAN, so it navigates back with the token rather than
 * posting it. `mosque` is the id the display is showing - the editor selects it
 * instead of guessing, because a frame token is bound to one mosque.
 */
const boardUrl = ref('')
function rebuildBoardUrl() {
  let url =
    'https://tv.getathan.com/board/?frame=' +
    encodeURIComponent(location.origin + '/board-token?token=' + token)
  if (mosqueId.value) url += '&mosque=' + encodeURIComponent(mosqueId.value)
  boardUrl.value = url
}
rebuildBoardUrl()

async function refresh() {
  try {
    const c = await api('/api/control')
    maxVolume.value = c.maxVolume || 15
    volume.value = c.volume
    brightnessKnown.value = c.brightness > 0
    if (c.brightness > 0) brightness.value = c.brightness
    updateStatus.value = c.updateStatus || `${t('version', c.appVersion || '')}`
  } catch (e) { /* the card still works; the numbers just stay as they were */ }
  try {
    const s = await api('/api/status')
    mosqueId.value = s.mosqueId || ''
    rebuildBoardUrl()
  } catch (e) { /* no mosque id: the editor asks for one itself */ }
}
// Asked for only when the card is actually opened: it is three requests nobody
// needs while they are choosing a layout.
watch(() => props.open, (isOpen) => { if (isOpen) refresh() }, { immediate: true })

// Fires on release, not on every pixel of the drag: each change is a request.
async function setVolume() {
  try {
    const r = await apiPost('/api/volume', { level: volume.value })
    volume.value = r.volume
  } catch (e) { emit('toast', e.message || t('volumeFailed'), 'bad') }
}

async function setBrightness() {
  try {
    const r = await apiPost('/api/brightness', { level: brightness.value })
    if (r.ok === false) { emit('toast', r.error || t('notSupported'), 'bad'); return }
    brightnessKnown.value = true
    brightness.value = r.brightness
  } catch (e) { emit('toast', e.message || t('brightnessFailed'), 'bad') }
}

async function silence() {
  try {
    await api('/api/silence', { method: 'POST' })
    emit('toast', t('silenced'), 'ok')
  } catch (e) { emit('toast', e.message || t('silenceFailed'), 'bad') }
}

async function restartDashboard() {
  try {
    await apiPost('/api/restart', { what: 'dashboard' })
    emit('toast', t('restarting'), 'ok')
  } catch (e) { emit('toast', e.message || t('restartFailed'), 'bad') }
}

async function reboot() {
  // Confirmed: the board goes dark for a minute, and whoever is in the hall sees it.
  if (!confirm(t('rebootConfirm'))) return
  try {
    const r = await apiPost('/api/restart', { what: 'device' })
    if (r.ok === false) { emit('toast', r.error || t('notSupported'), 'bad'); return }
    emit('toast', t('rebooting'), 'ok')
  } catch (e) { emit('toast', e.message || t('rebootFailed'), 'bad') }
}

let pollTimer = null
function stopPolling() { clearInterval(pollTimer); pollTimer = null }
onBeforeUnmount(stopPolling)

async function checkUpdates() {
  checking.value = true
  updateStatus.value = t('checking')
  try {
    await api('/api/update/check', { method: 'POST' })
    // The check runs on the display; poll its reported result rather than guessing
    // how long it takes.
    let tries = 0
    stopPolling()
    pollTimer = setInterval(async () => {
      tries++
      try {
        const c = await api('/api/control')
        updateStatus.value = c.updateStatus
        if (tries > 20 || /latest|Installing|failed|reject|Updated/i.test(c.updateStatus)) {
          stopPolling(); checking.value = false
        }
      } catch (e) { stopPolling(); checking.value = false }
    }, 1500)
  } catch (e) {
    checking.value = false
    updateStatus.value = e.message || t('checkFailed')
  }
}
</script>

<style scoped>
.row {
  display: flex; align-items: center; gap: 14px;
  padding: 13px 18px; border-top: 1px solid var(--line);
}
.row:first-child { border-top: 0; }
label { flex: 1; min-width: 0; font-size: var(--text-body); }
.help { display: block; color: var(--muted); font-size: var(--text-subhead); line-height: 1.35; margin-top: 3px; }
input[type=range].vol { flex: 1; max-width: 58%; accent-color: var(--accent); }
.rowbtn {
  flex: 0 0 auto; font: inherit; font-weight: 600; color: var(--accent);
  background: var(--bg); border: 1px solid var(--line); border-radius: 12px;
  padding: 9px 16px; cursor: pointer; text-decoration: none;
}
.rowbtn.danger { color: var(--bad); }
.rowbtn:disabled { opacity: .5; }
</style>
