<template>
  <div class="wrap">
    <div v-if="banner" class="banner bad">{{ banner }}</div>

    <template v-else-if="!schema">
      <div class="banner">{{ t('loading') }}…</div>
    </template>

    <template v-else>
      <MosqueStep @toast="(a, b) => $emit('toast', a, b)" @mode="(m) => (mosquePanel = m)" />

      <DeviceControls
        :open="openIds.includes(CONTROLS_ID)"
        @toggle="toggle(CONTROLS_ID)"
        @toast="(a, b) => $emit('toast', a, b)"
      />

      <SectionCard
        v-for="section in schema.sections"
        :key="section.id || section.title"
        :id="section.id || section.title"
        :title="section.title"
        :summary="summaryFor(section)"
        :dirty="dirtyCount(section.fields) > 0"
        :open="openIds.includes(section.id || section.title)"
        @toggle="toggle(section.id || section.title)"
      >
        <template v-for="group in groupsOf(section)" :key="group.title">
          <div v-if="group.title" class="grp" :class="{ dirty: dirtyCount(group.fields) > 0 }">
            {{ group.title }}
          </div>
          <FieldControl
            v-for="f in group.rows"
            v-show="visible(f)"
            :key="f.key"
            :field="f"
            :token="token"
            :model-value="state[f.key]"
            :previewing="previewingKey === f.key"
            :nested="!!f.visibleWhen"
            boxed
            @update:model-value="(v) => set(f.key, v)"
            @preview="togglePreview(f)"
            @toast="(a, b) => $emit('toast', a, b)"
          />
          <ColorSet
            v-if="group.colors.length"
            :fields="group.colors"
            :values="state"
            @update="set"
          />
        </template>
      </SectionCard>
    </template>
  </div>

  <!-- Hidden while the mosque card has a panel open (calculated times, request form):
       that panel's own button is the action, and "Save settings" beside it is a second
       primary button that saves nothing the panel holds. -->
  <div v-if="schema && mosquePanel === 'search'" class="bar">
    <div class="bar-inner">
      <span class="status" :class="statusCls">{{ status }}</span>
      <button v-if="isDirty" type="button" class="discard" @click="discard">{{ t('discard') }}</button>
      <button type="button" class="save" :disabled="saving" @click="save">{{ t('save') }}</button>
    </div>
    <div class="tip">{{ tip }}</div>
  </div>
</template>

<script setup>
/**
 * The full settings page - every setting the display has, not the wizard's subset.
 *
 * Ported from the hand-written page this replaced, keeping its behaviour on purpose:
 * only changed keys are sent, a save does not rebuild the form unless the change
 * reshapes it, and a folded section summarises what it is set to so nobody has to
 * open all of them to find anything.
 */
import { computed, onMounted, reactive, ref } from 'vue'
import MosqueStep from '../components/MosqueStep.vue'
import DeviceControls from '../components/DeviceControls.vue'
import SectionCard from '../components/SectionCard.vue'
import ColorSet from '../components/ColorSet.vue'
import FieldControl from '../components/FieldControl.vue'
import { api, apiPost, token } from '../api.js'
import { t } from '../i18n.js'

const emit = defineEmits(['toast'])

const CONTROLS_ID = 'Device controls'

const schema = ref(null)
const banner = ref('')
const mosquePanel = ref('search')
const saving = ref(false)
const status = ref('')
const statusCls = ref('')
const previewingKey = ref(null)
const openIds = ref([])

/** The live form, and what the display last told us, so "changed" is answerable.
 *  `initial` is a ref and not a plain object on purpose: the dirty computeds read it,
 *  and a plain object mutated after a save left Discard on screen with nothing to
 *  discard, because nothing told Vue to look again. */
const state = reactive({})
const initial = ref({})

const tip = computed(() => {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent)
  return ios
    ? 'Tip: Share → Add to Home Screen to keep this handy.'
    : 'Tip: browser menu → Add to Home screen to keep this handy.'
})

function seed(payload) {
  schema.value = payload
  initial.value = JSON.parse(JSON.stringify(payload.values || {}))
  for (const k in state) delete state[k]
  payload.sections.forEach((s) =>
    s.fields.forEach((f) => {
      const v = payload.values?.[f.key]
      state[f.key] =
        v !== undefined && v !== null
          ? (f.kind === 'MULTI_ENUM' ? v.slice() : v)
          : defaultFor(f)
    })
  )
}

function defaultFor(f) {
  if (f.kind === 'BOOLEAN') return true
  if (f.kind === 'MULTI_ENUM') return []
  if (f.kind === 'INT') return 0
  if (f.options?.length) return f.options[0].value
  return ''
}

function set(key, value) {
  state[key] = value
}

// ── Grouping ───────────────────────────────────────────────────────────────
/**
 * The schema sends fields flat in sub-group order, plus the key list per group.
 *
 * Each group comes back with its fields split three ways: `fields` is all of them
 * (what "is anything here unsaved" and the summary line are answered from), `rows`
 * are the ones drawn as ordinary rows, and `colors` are the individual colour knobs
 * of a group that also offers a theme preset - those fold into one [ColorSet] block
 * instead of taking a full row each, because the preset sets all of them at once.
 */
function groupsOf(section) {
  const byKey = {}
  section.fields.forEach((f) => { byKey[f.key] = f })
  const split = (title, fields) => {
    const presetLed = fields.some((f) => f.kind === 'THEME')
    const colors = presetLed ? fields.filter((f) => f.kind === 'COLOR') : []
    return { title, fields, rows: fields.filter((f) => !colors.includes(f)), colors }
  }
  const groups = (section.groups || []).map((g) =>
    split(g.title, g.keys.map((k) => byKey[k]).filter(Boolean))
  )
  // A display too old to send `groups` still renders every field, just unlabelled.
  if (!groups.length) return [split('', section.fields)]
  return groups.filter((g) => g.fields.length)
}

// ── Conditional rows ───────────────────────────────────────────────────────
/** Compared as strings: a boolean dependency arrives as true, while the schema can
 *  only express its values as "true"/"false". */
function visible(f) {
  if (!f.visibleWhen) return true
  return f.visibleWhen.values.map(String).includes(String(state[f.visibleWhen.key]))
}

// ── Summaries ──────────────────────────────────────────────────────────────
function labelOf(field, value) {
  const o = (field.options || []).find((x) => x.value === value)
  return o ? o.label : value
}

/** The one value worth naming for a run of fields - a layout name, a palette, the
 *  mode a prayer plays at. A chosen value says more than a switch that is merely on,
 *  so booleans are only the fallback when the group has no named value at all. */
function headline(fields) {
  let fallback = ''
  for (const f of fields) {
    const v = state[f.key]
    if (v === undefined || v === null || v === '') continue
    if (!visible(f)) continue
    if (f.kind === 'THEME' || f.kind === 'ENUM' || f.kind === 'ENUM_CARDS') return labelOf(f, v)
    if (f.kind === 'BOOLEAN' && v === true && !fallback) fallback = f.label
  }
  return fallback
}

/** Two headlines at most: a line of five reads as noise, and the leading groups are
 *  the identifying ones (which layout, which palette) by design of the group order. */
function summaryFor(section) {
  const parts = []
  groupsOf(section).forEach((g) => {
    const h = headline(g.fields)
    if (h && parts.length < 2 && !parts.includes(h)) parts.push(h)
  })
  return parts.join('  ·  ')
}

// ── Dirty tracking ─────────────────────────────────────────────────────────
function changed(f) {
  return JSON.stringify(state[f.key]) !== JSON.stringify(initial.value[f.key])
}
function dirtyCount(fields) {
  return fields.filter((f) => visible(f) && changed(f)).length
}
/** A hidden field is not an edit: a value the chosen mode will never read must not
 *  be sent just because the form still holds it. */
function changedKeys() {
  const out = {}
  schema.value?.sections.forEach((s) =>
    s.fields.forEach((f) => {
      if (visible(f) && changed(f)) out[f.key] = state[f.key]
    })
  )
  return out
}
const isDirty = computed(() => Object.keys(changedKeys()).length > 0)

function toggle(id) {
  const i = openIds.value.indexOf(id)
  if (i === -1) openIds.value = [...openIds.value, id]
  else openIds.value = openIds.value.filter((x) => x !== id)
}

// ── Load, save, discard ────────────────────────────────────────────────────
async function load() {
  try {
    const dialogId = new URLSearchParams(location.search).get('qrDialog')
    const options = dialogId ? { headers: { 'X-Setup-QR-Dialog': dialogId } } : {}
    seed(await api('/api/config/schema', options))
  } catch (e) {
    banner.value =
      e.message === 'invalid or expired token' ? t('expired') : t('loadFailed')
  }
}
onMounted(load)
defineExpose({ reload: load })

async function save() {
  // Only what actually changed. Sending the whole form would make one value the
  // display no longer offers - a layout dropped from tv-settings.json, say - fail
  // the entire save, including the settings that are perfectly valid.
  const changes = changedKeys()
  if (!Object.keys(changes).length) { emit('toast', t('nothingToSave')); return }

  saving.value = true
  status.value = t('saving')
  statusCls.value = ''
  try {
    await apiPost('/api/config', changes)
    emit('toast', t('savedToast'), 'ok')
    status.value = t('saved')
    statusCls.value = 'ok'
    clearTimeout(save._clear)
    save._clear = setTimeout(() => { status.value = ''; statusCls.value = '' }, 5000)

    // Only two kinds of change reshape the form: the layout (its appearance controls
    // are a different set) and a theme preset (it writes several colours at once, so
    // the swatches on screen are stale). Everything else is a value the display has
    // now accepted - keep the page exactly where it is, open sections and all.
    const reshapes = Object.keys(changes).some(
      (k) => k === 'background' || k === '__theme_preset'
    )
    if (reshapes) await load()
    else initial.value = { ...initial.value, ...changes }
  } catch (e) {
    const detail = e.body?.fields
      ? Object.entries(e.body.fields).map(([k, v]) => `${k}: ${v}`).join(', ')
      : e.message
    status.value = ''
    emit('toast', detail || t('couldNotSave'), 'bad')
  } finally {
    saving.value = false
  }
}

function discard() {
  // Back to the values the display reported, which resets every control, the
  // summaries and the conditional rows in one pass.
  Object.keys(initial.value).forEach((k) => { if (k in state) state[k] = initial.value[k] })
  status.value = ''
  emit('toast', t('discarded'))
}

// ── Adhan sampling, on the display's own speaker ───────────────────────────
async function togglePreview(f) {
  const stop = previewingKey.value === f.key
  try {
    await apiPost('/api/adhan/preview', stop ? { stop: true } : { key: state[f.key] })
    previewingKey.value = stop ? null : f.key
    if (!stop) emit('toast', t('playing'), 'ok')
  } catch (e) {
    previewingKey.value = null
    emit('toast', e.message || t('playFailed'), 'bad')
  }
}
</script>

<style scoped>
.wrap { max-width: 560px; margin: 0 auto; padding: 14px 16px 150px; }
.banner { padding: 16px 18px; border-radius: 16px; margin: 18px 0; font-size: var(--text-subhead); }
.banner.bad { background: rgba(217,48,37,.1); color: var(--bad); }

/* A labelled run of rows inside an open section, not a second accordion -
   everything stays one tap deep. */
.grp {
  padding: 14px 18px 6px; font-size: var(--text-footnote); font-weight: 700;
  letter-spacing: .04em; text-transform: uppercase; color: var(--muted);
}
.grp.dirty::after {
  content: ""; display: inline-block; width: 6px; height: 6px; border-radius: 50%;
  background: var(--accent); margin-inline-start: 7px; vertical-align: middle;
}

/* Fixed to the viewport, so a long section cannot push Save below the fold. */
.bar {
  position: fixed; inset-inline: 0; bottom: 0; background: var(--card);
  border-top: 1px solid var(--line); padding: 10px 16px calc(env(safe-area-inset-bottom) + 10px);
}
.bar-inner { max-width: 560px; margin: 0 auto; display: flex; align-items: center; gap: 10px; }
.status { flex: 1; min-width: 0; font-size: var(--text-subhead); color: var(--muted); }
.status.ok { color: var(--ok); }
.save, .discard {
  font: inherit; font-weight: 700; border-radius: 12px;
  padding: 12px 20px; cursor: pointer; border: 1px solid transparent;
}
.save { background: var(--accent); color: #fff; }
.save:disabled { opacity: .5; }
.discard { background: var(--bg); color: var(--ink); border-color: var(--line); }
.tip {
  max-width: 560px; margin: 8px auto 0; font-size: var(--text-caption);
  color: var(--muted); text-align: center;
}
</style>
