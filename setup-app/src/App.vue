<template>
  <div class="hero">
    <div class="inner">
      <div class="badge">🕌</div>
      <div>
        <h1>{{ deviceName }}</h1>
        <p class="sub">
          <span class="dot" :class="{ off: !deviceReachable }"></span>
          {{ deviceSub }}
        </p>
      </div>
    </div>
  </div>

  <div class="wrap">
    <div v-if="banner" class="banner" :class="banner.cls">{{ banner.text }}</div>

    <template v-else-if="loading">
      <div class="banner">Loading…</div>
    </template>

    <template v-else>
      <StepDots :count="stepCount" :current="stepIndex" />

      <!-- Mosque is fixed first and not optional - the gate every other step sits
           behind, same as the native on-device wizard (mosqueSelected). It advances
           itself on success rather than waiting for a Continue tap. -->
      <MosqueStep v-if="stepIndex === 0" @toast="showToast" @selected="advance" />

      <WizardStep
        v-else-if="stepIndex - 1 < wizardSteps.length"
        :key="wizardSteps[stepIndex - 1].id"
        :step="wizardSteps[stepIndex - 1]"
        :values="wizardValues"
        :is-last="stepIndex === wizardSteps.length"
        @toast="showToast"
        @advance="advance"
        @skip-all="finish"
        @back="goBack"
      />
    </template>
  </div>

  <div class="toast" :class="toast && toast.cls" ref="toastEl">{{ toast && toast.text }}</div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { api, apiPost, token } from './api.js'
import MosqueStep from './components/MosqueStep.vue'
import WizardStep from './components/WizardStep.vue'
import StepDots from './components/StepDots.vue'

const deviceName = ref('Prayer display setup')
const deviceSub = ref('Connecting…')
const deviceReachable = ref(false)
const banner = ref(null)
const loading = ref(true)
const toast = ref(null)
const toastEl = ref(null)

const wizardSteps = ref([])   // [{id,label,fields}], from /api/config/wizard
const wizardValues = ref({})
const stepIndex = ref(0)      // 0 = mosque, 1..N = wizardSteps - finishing redirects away
const stepCount = computed(() => wizardSteps.value.length + 1) // mosque + steps

// Which step we are on survives a reload. A phone browser reloads for all sorts of
// reasons nobody chose - the tab coming back from the background, a pull-to-refresh, a
// Wi-Fi blip - and without this every one of them dropped the installer back at mosque
// search, several steps from where they were.
//
// sessionStorage, keyed by the pairing token: progress belongs to this pairing session
// and this tab, so a regenerated code (a different installer, a different display) can
// never inherit someone else's half-finished wizard, and it goes away with the tab.
const PROGRESS_KEY = `wizardStep:${token}`

function saveProgress(index) {
  try { sessionStorage.setItem(PROGRESS_KEY, String(index)) } catch (e) {}
}
function clearProgress() {
  try { sessionStorage.removeItem(PROGRESS_KEY) } catch (e) {}
}
/** The stored step, clamped to what this wizard actually has - a frame whose step list
 *  shrank between reloads must not restore to a step that is no longer there. */
function restoredStep() {
  let raw = null
  try { raw = sessionStorage.getItem(PROGRESS_KEY) } catch (e) {}
  const n = Number(raw)
  if (!raw || !Number.isInteger(n) || n < 0) return 0
  return Math.min(n, wizardSteps.value.length)
}

watch(stepIndex, saveProgress)

async function loadWizard() {
  const w = await api('/api/config/wizard')
  wizardSteps.value = w.steps || []
  wizardValues.value = w.values || {}
}

// Re-fetched before every step, not just once at the start: the Azkar step's field
// *keys* are prefixed by the active layout (l9_azkar_sabah vs l11_azkar_sabah, say),
// so if the Theme step just changed the layout, a step list fetched before that
// change would still point Azkar at the previous layout's keys.
async function advance() {
  try { await loadWizard() } catch (e) {}
  // Nothing left after the step just finished - hand off to the legacy page rather
  // than showing a dead end here, same as finish() below.
  if (stepIndex.value >= wizardSteps.value.length) { finish(); return }
  stepIndex.value += 1
}
// The wizard only ever covers four steps (Adhan/Alerts/Theme/Azkar) - everything
// else (Display, screen schedule, quiet hours, individual Appearance colours) only
// exists on the legacy settings page, so finishing or skipping the rest of setup
// both hand off there rather than stranding the installer with no way to reach them.
async function finish() {
  clearProgress()
  // Tell the display the phone is done, so it can leave its pairing screen. Nothing
  // else means that: choosing a mosque and saving a step each post their own route,
  // and both happen with steps still to come (see SetupHttpServer.handleWizardComplete).
  //
  // keepalive so the POST still lands if the redirect below beats it, and a short race
  // so a display that has gone quiet cannot strand the installer on this page - the
  // frame can always be advanced by hand from its own Continue button.
  try {
    await Promise.race([
      apiPost('/api/wizard/complete', {}, { keepalive: true }),
      new Promise((resolve) => setTimeout(resolve, 2500))
    ])
  } catch (e) {}
  window.location.href = `/setup?token=${encodeURIComponent(token)}`
}
// Back from the first wizard step returns to mosque search (index 0) - selecting a
// mosque there already happened, so nothing is lost by revisiting it.
function goBack() { stepIndex.value -= 1 }

function showToast(text, cls = '') {
  toast.value = { text, cls: `show ${cls}` }
  clearTimeout(showToast._t)
  showToast._t = setTimeout(() => { toast.value = null }, 3200)
}

onMounted(async () => {
  if (!token) {
    banner.value = {
      text: 'This link is missing its pairing code. Scan the QR code on the display again.',
      cls: 'bad'
    }
    loading.value = false
    return
  }

  try {
    const d = await api('/api/device')
    deviceName.value = d.name || 'Prayer display'
    deviceSub.value = `Connected · app ${d.appVersion || ''}`
    deviceReachable.value = true
  } catch (e) {
    deviceSub.value = 'Could not reach the display'
  }

  // The wizard's own steps - what the post-mosque screens offer - come from the
  // same schema the full settings screen uses (SetupConfigSchema.wizardStepsJson),
  // so this is the one request standing in for both "is the token valid" and
  // "what do we show."
  try {
    await loadWizard()
    // Only after the step list is known, so the restored index can be clamped to it.
    // A restored index past 0 implies a mosque was already chosen in this session, so
    // there is nothing to re-ask on the way back in - resume where the installer was.
    stepIndex.value = restoredStep()
  } catch (e) {
    banner.value = {
      text: e.message === 'invalid or expired token'
        ? 'This pairing code has expired. Tap New code on the display and scan again.'
        : 'Could not load settings from the display.',
      cls: 'bad'
    }
  }
  loading.value = false
})
</script>

<style scoped>
.hero {
  background: linear-gradient(160deg, #1b4a89 0%, var(--navy) 70%);
  color: #fff; padding: calc(env(safe-area-inset-top) + 26px) 20px 26px;
}
.inner {
  max-width: 560px; margin: 0 auto; display: flex; gap: 14px; align-items: center;
}
.badge {
  width: 46px; height: 46px; border-radius: 12px; flex: 0 0 auto;
  background: rgba(255,255,255,.12); display: flex; align-items: center; justify-content: center;
  font-size: 24px;
}
h1 { margin: 0; font-size: 21px; font-weight: 650; letter-spacing: -.01em; }
.sub { margin-top: 3px; font-size: 14px; opacity: .82; display: flex; align-items: center; gap: 7px; }
.dot { width: 8px; height: 8px; border-radius: 50%; background: #58d68d; flex: 0 0 auto; }
.dot.off { background: #f0a202; }

/* Extra bottom padding clears StepShell's fixed footer (Skip / Save & continue /
   Skip remaining setup), which sits outside the page's own scroll on purpose. */
.wrap { max-width: 560px; margin: 0 auto; padding: 0 16px 160px; }
.banner {
  margin-top: 18px; padding: 16px; border-radius: 14px; font-size: 14px;
  background: var(--card); border: 1px solid var(--line); box-shadow: var(--shadow);
}
.banner.bad { color: var(--bad); border-color: color-mix(in srgb, var(--bad) 30%, var(--line)); }
.banner.ok { color: var(--ok); border-color: color-mix(in srgb, var(--ok) 30%, var(--line)); }

.toast {
  position: fixed; left: 50%; bottom: 24px; transform: translate(-50%, 16px);
  background: var(--ink); color: var(--bg); padding: 10px 18px; border-radius: 12px;
  font-size: 14px; opacity: 0; pointer-events: none; transition: all .2s ease;
  max-width: calc(100vw - 32px); text-align: center;
}
.toast.show { opacity: 1; transform: translate(-50%, 0); }
.toast.show.ok { background: var(--ok); color: #fff; }
.toast.show.bad { background: var(--bad); color: #fff; }
</style>
