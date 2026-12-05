<template>
  <StepShell
    :title="step.label"
    :busy="saving"
    :continue-label="isLast ? t('finish') : t('saveContinue')"
    @skip="onSkip"
    @continue="onContinue"
    @skip-all="leave('skip-all')"
    @back="leave('back')"
  >
    <!-- Theme step: Layout and Theme preset side by side - the preset's compact
         circle-row (see FieldControl.vue) leaves the room to do this, rather than
         stacking two full-width sections. Every other step: one field per row. -->
    <div v-if="layoutField || themeField" class="theme-step-row">
      <div v-if="layoutField" class="theme-step-col layout-col">
        <FieldControl
          :field="layoutField"
          :token="token"
          v-model="state[layoutField.key]"
          @toast="(text, cls) => emit('toast', text, cls)"
        />
      </div>
      <div v-if="themeField" class="theme-step-col preset-col">
        <FieldControl
          :field="themeField"
          :token="token"
          v-model="state[themeField.key]"
          @toast="(text, cls) => emit('toast', text, cls)"
        />
      </div>
    </div>
    <FieldControl
      v-for="f in otherFields"
      :key="f.key"
      :field="f"
      :token="token"
      v-model="state[f.key]"
      :previewing="previewingKey === f.key"
      :nested="!!f.visibleWhen"
      @preview="togglePreview(f)"
      @toast="(text, cls) => emit('toast', text, cls)"
    />
  </StepShell>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import StepShell from './StepShell.vue'
import FieldControl from './FieldControl.vue'
import { t } from '../i18n.js'
import { apiPost, token } from '../api.js'

const props = defineProps({
  step: { type: Object, required: true },
  values: { type: Object, required: true },
  isLast: { type: Boolean, default: false }
})
const emit = defineEmits(['advance', 'skip-all', 'toast', 'back'])

// Seeded once per step (the `step` prop changes identity each time App.vue swaps in
// the next one), not kept in sync afterwards - this is a short-lived form, not a
// live-bound settings screen.
const state = reactive({})
const seed = {}
function reseed() {
  for (const key in state) delete state[key]
  for (const k in seed) delete seed[k]
  props.step.fields.forEach((f) => {
    const v = props.values[f.key]
    state[f.key] = f.kind === 'THEME' ? (v || '') : v
    seed[f.key] = state[f.key]
  })
}
reseed()
watch(() => props.step, reseed)

// A field with visibleWhen depends on another field in the SAME step holding one of a
// set of values - the per-prayer offsets, which appear under their trigger the moment
// it is set to the mode that uses them.
const visibleFields = computed(() => props.step.fields.filter((f) => {
  if (!f.visibleWhen) return true
  return f.visibleWhen.values.includes(String(state[f.visibleWhen.key]))
}))

// The Theme step's two special-cased fields, pulled out of the generic list so they
// can render side by side instead of stacked - see the template's theme-step-row.
const layoutField = computed(() => visibleFields.value.find((f) => f.key === 'background'))
const themeField = computed(() => visibleFields.value.find((f) => f.key === '__theme_preset'))
const otherFields = computed(() => visibleFields.value.filter(
  (f) => f !== layoutField.value && f !== themeField.value
))

const saving = ref(false)
const previewingKey = ref(null)

function changedFields() {
  const out = {}
  for (const f of visibleFields.value) {
    // A `wizardDefault` is a value the installer was shown but never typed: the
    // display has nothing stored, and leaving it out because "nothing changed" would
    // save a step that reads On as Off. Sending it is what makes the screen honest,
    // and re-sending a value the display already holds costs nothing.
    const suggested = f.wizardDefault !== undefined && state[f.key] === f.wizardDefault
    if (suggested || state[f.key] !== seed[f.key]) out[f.key] = state[f.key]
  }
  return out
}

async function onContinue() {
  // Leaving the step silences the sample it is playing on the display: an adhan
  // still sounding over the next step's questions has no Stop button left on
  // screen to end it.
  if (previewingKey.value) stopPreview()
  const changed = changedFields()
  if (Object.keys(changed).length === 0) { emit('advance'); return }
  saving.value = true
  try {
    await apiPost('/api/config', changed)
    emit('advance')
  } catch (e) {
    const detail = e.body && e.body.fields
      ? Object.entries(e.body.fields).map(([k, v]) => `${k}: ${v}`).join(', ')
      : e.message
    emit('toast', detail || t('saveFailed'), 'bad')
  } finally {
    saving.value = false
  }
}

function onSkip() {
  if (previewingKey.value) stopPreview()
  emit('advance')
}

/** Back and "Skip remaining setup" leave the step too, so they silence it as well. */
function leave(event) {
  if (previewingKey.value) stopPreview()
  emit(event)
}

async function togglePreview(f) {
  if (previewingKey.value === f.key) { stopPreview(); return }
  previewingKey.value = f.key
  try {
    await apiPost('/api/adhan/preview', { key: state[f.key] })
  } catch (e) {
    previewingKey.value = null
    emit('toast', e.message || t('playFailed'), 'bad')
  }
}
async function stopPreview() {
  const was = previewingKey.value
  previewingKey.value = null
  if (!was) return
  try { await apiPost('/api/adhan/preview', { stop: true }) } catch (e) {}
}
</script>

<style scoped>
.theme-step-row { display: flex; gap: 16px; align-items: flex-start; }
.layout-col { flex: 1 1 0; min-width: 0; }
.preset-col { flex: 0 0 42%; min-width: 0; }
@media (max-width: 480px) {
  /* Narrow phones: stack instead of squeezing both columns unreadably thin.
     align-items must go back to stretch here: stacked, the columns are flex items
     on the CROSS axis, where flex-start sizes them to their own content - and the
     Layout column's content is a preview image wide enough to blow the column (and
     so the preview) well past the card, clipped by .card's overflow:hidden. That is
     the "preview overflowing its box" bug. */
  .theme-step-row { flex-direction: column; align-items: stretch; }
  .preset-col { flex-basis: auto; }
}
</style>
