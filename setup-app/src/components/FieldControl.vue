<template>
  <div class="row" :class="{ boxed, nested }">
    <label>
      {{ field.label }}
      <span v-if="field.help" class="help">{{ field.help }}</span>
    </label>

    <!-- MULTI_ENUM: chips, because the choices are few and each is its own switch. -->
    <div v-if="field.kind === 'MULTI_ENUM'" class="chips">
      <span
        v-for="o in field.options" :key="o.value"
        class="chip" role="button"
        :aria-pressed="(modelValue || []).includes(o.value) ? 'true' : 'false'"
        @click="toggleChip(o.value)"
      >{{ o.label }}</span>
    </div>

    <!-- THEME: a grid of swatch tiles - circle + name, the same token the native TV
         sidebar's theme picker draws (com.prayer.dashboard.ui.ThemeSwatch), reused
         here rather than a second visual style for the same choice.
         A grid and not a list because there are sixteen presets: stacked full-width
         they were half a screen of scrolling, and a palette is picked by looking at
         the colours, not by reading down a column of names. The tiles reflow, so the
         same control fits the settings page (four across) and the wizard's narrow
         Theme column (two across - see WizardStep.vue).
         Write-only: picking one applies colours elsewhere, so nothing here ever reads
         back as "currently equals." -->
    <div v-else-if="field.kind === 'THEME'" class="theme-grid">
      <button
        v-for="o in field.options"
        :key="o.value"
        type="button"
        class="theme-tile"
        :class="{ on: o.value === modelValue }"
        @click="$emit('update:modelValue', o.value)"
      >
        <span class="swatch" :style="swatchStyle(o.preview)"></span>
        <span class="nm">{{ o.label }}</span>
      </button>
    </div>

    <LayoutPicker
      v-else-if="field.kind === 'ENUM_CARDS'"
      :options="field.options"
      :model-value="modelValue"
      :token="token"
      @update:model-value="(v) => $emit('update:modelValue', v)"
    />

    <!-- BOOLEAN: a switch. -->
    <label v-else-if="field.kind === 'BOOLEAN'" class="sw">
      <input
        type="checkbox"
        :checked="modelValue === true"
        @change="$emit('update:modelValue', $event.target.checked)"
      />
      <span></span>
    </label>

    <!-- ENUM: a dropdown, with a sample-playback button for the two adhan fields and
         an upload button wherever the display can hold a file of its own. A picture
         cannot be chosen from its name, so image rows show what is selected. -->
    <div v-else-if="field.kind === 'ENUM'" class="enum-row">
      <select :value="modelValue" @change="$emit('update:modelValue', $event.target.value)">
        <option v-for="o in enumOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
      <button
        v-if="field.key === 'adhan_key' || field.key === 'fajr_adhan_key'"
        type="button"
        class="play"
        :aria-label="previewing ? t('stop') : t('play')"
        @click="$emit('preview')"
        v-html="previewing ? STOP_ICON : PLAY_ICON"
      ></button>
      <button
        v-if="uploadSlot"
        type="button"
        class="play"
        :disabled="uploading"
        :aria-label="uploadSlot === 'photo' ? t('uploadPhoto') : t('uploadRecording')"
        @click="fileInput && fileInput.click()"
      >
        <span v-if="uploading">…</span>
        <!-- icons.js, same set as every other glyph here - it used to be a second
             copy of the same artwork pasted inline, which drifted. -->
        <span v-else v-html="UPLOAD_ICON"></span>
      </button>
      <input
        v-if="uploadSlot"
        ref="fileInput"
        class="hidden-file"
        type="file"
        :accept="acceptFor(uploadSlot)"
        @change="onFilePicked"
      />
    </div>
    <!-- COLOR: the display stores #rrggbbaa for transparency but the native picker
         only accepts #rrggbb, so the alpha is kept and round-tripped. -->
    <input
      v-else-if="field.kind === 'COLOR'"
      type="color"
      :value="String(modelValue || '#000000').slice(0, 7)"
      @input="$emit('update:modelValue', $event.target.value + alphaOf(modelValue))"
    />

    <input
      v-else-if="field.kind === 'TEXT'"
      type="text"
      :value="modelValue ?? ''"
      @change="$emit('update:modelValue', $event.target.value)"
    />

    <input
      v-else-if="field.kind === 'INT'"
      type="number"
      inputmode="numeric"
      :min="field.min"
      :max="field.max"
      :value="modelValue ?? 0"
      @change="$emit('update:modelValue', parseInt($event.target.value, 10))"
    />

    <!-- A picture cannot be chosen from its name. Shown under the row rather than
         inside it: a native <select> cannot hold an image, and the thumbnail wants
         more width than a 44px button slot. -->
    <img v-if="thumbSrc" class="bg-thumb" :src="thumbSrc" alt="" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import LayoutPicker from './LayoutPicker.vue'
import { t } from '../i18n.js'
import { listMedia, mediaFileUrl, refreshMedia, uploadMedia } from '../api.js'
import { PLAY_ICON, STOP_ICON, UPLOAD_ICON } from '../icons.js'

const props = defineProps({
  field: { type: Object, required: true },
  modelValue: { required: false, default: null },
  /** This row only exists because of the row above it (schema `visibleWhen`), so it
   *  is drawn as part of that row rather than as the next one down - see the CSS. */
  nested: { type: Boolean, default: false },
  token: { type: String, default: '' },
  previewing: { type: Boolean, default: false },
  /** Settings-page rows sit in a list inside a card and need their own separator;
   *  wizard rows stand alone in a step. */
  boxed: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue', 'preview', 'toast'])

// ── This display's own adhan and photo ──────────────────────────────────────
//
// The file is uploaded to the display and stays there - nothing is hosted, so there
// is nothing to pay for and nothing to moderate (LocalMediaStore.kt). Which fields
// can take one is decided here rather than in the schema: the two adhan keys are
// named, and an image background is any control whose preference key ends in
// _bg_image, which is how the dashboard names them for every layout.
const SLOT_BY_KEY = { adhan_key: 'athan', fajr_adhan_key: 'fajr_athan' }
const uploadSlot = computed(() => {
  if (props.field.kind !== 'ENUM') return null
  if (SLOT_BY_KEY[props.field.key]) return SLOT_BY_KEY[props.field.key]
  return props.field.key.endsWith('_bg_image') ? 'photo' : null
})

/**
 * Deliberately broad. A bare `audio/*` greys out perfectly good MP3s in several
 * Android file providers, which report their own MIME type (or none) for a file that
 * came from Drive, a messaging app or an SD card - and the picker then refuses to
 * offer it at all. Extensions are listed alongside the MIME types so those files stay
 * selectable. Nothing is lost by being permissive here: the display sniffs the actual
 * bytes and rejects anything that is not what it claims.
 */
function acceptFor(slot) {
  return slot === 'photo'
    ? 'image/*,.jpg,.jpeg,.png,.webp,.heic,.heif'
    : 'audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav'
}

/** #rrggbbaa in, #rrggbb out of the native picker - keep the alpha rather than
 *  silently dropping a transparency the display relies on. */
function alphaOf(value) {
  const raw = String(value || '')
  return raw.length === 9 ? raw.slice(7) : ''
}

function toggleChip(value) {
  const list = Array.isArray(props.modelValue) ? props.modelValue.slice() : []
  const i = list.indexOf(value)
  if (i === -1) list.push(value)
  else list.splice(i, 1)
  emit('update:modelValue', list)
}

const fileInput = ref(null)
const uploading = ref(false)

/**
 * What the display is already holding for this field's slot.
 *
 * Asked for directly rather than trusting the schema's option list: that list was
 * built when the page loaded, so a file uploaded since is missing from it - and once
 * the installer picked something else, the option to go back to their own file had
 * disappeared from the dropdown entirely.
 */
const stored = ref(null)
async function loadStored(force) {
  if (!uploadSlot.value) return
  const res = await (force ? refreshMedia() : listMedia())
  stored.value = (res.media || []).find((m) => m.slot === uploadSlot.value) || null
}
onMounted(() => loadStored(false))

const localLabel = computed(() =>
  uploadSlot.value === 'photo' ? t('yourPhoto') : t('yourAdhan'))

const enumOptions = computed(() => {
  const options = props.field.options || []
  if (!stored.value) return options
  const value = `local:${uploadSlot.value}`
  if (options.some((o) => o.value === value)) return options
  // First: someone who uploaded a file came here to use it.
  return [{ value, label: localLabel.value }, ...options]
})

/**
 * The selected image, for the rows that pick one.
 *
 * A local file has to come from the display itself - its dashboard URL
 * (`…/__local/photo.jpg`) resolves only inside the frame's own WebView, and the phone
 * asking tv.getathan.com for it would get a 404.
 */
const thumbSrc = computed(() => {
  if (props.field.kind !== 'ENUM' || uploadSlot.value !== 'photo') return null
  const v = props.modelValue
  if (!v) return null
  if (String(v).startsWith('local:')) {
    return stored.value ? mediaFileUrl(uploadSlot.value, stored.value.updatedAt) : null
  }
  return /^https?:\/\//.test(v) ? v : null
})

async function onFilePicked(event) {
  const file = event.target.files && event.target.files[0]
  event.target.value = ''   // so picking the same file again still fires
  if (!file || !uploadSlot.value) return
  uploading.value = true
  try {
    await uploadMedia(uploadSlot.value, file)
    await loadStored(true)
    emit('update:modelValue', `local:${uploadSlot.value}`)
    emit('toast', t('uploaded'), 'ok')
  } catch (e) {
    // The server says what was wrong with the file; it is the installer's to fix.
    emit('toast', e.message || t('uploadFailed'), 'bad')
  } finally {
    uploading.value = false
  }
}

// One circle split into equal wedges, one per theme colour - the same token
// com.prayer.dashboard.ui.ThemeSwatch draws natively, reproduced here with a CSS
// conic-gradient (0deg already starts at 12 o'clock, matching that drawArc code),
// hairline wedge separators and all.
//
// The separators are not decoration: most presets pair a near-white `background`
// with a white `surface`, so without a line between them those two wedges read as
// one blank gap - the same reason the native canvas draws them. Native uses a white
// hairline because it sits on a dark sidebar; this page is a white card, so the line
// has to be a mid grey that survives against both a white wedge and a black one.
const SEPARATOR = 'rgba(123,130,140,.72)'
const HAIRLINE_DEG = 1.1

function swatchStyle(preview) {
  const colors = (preview || '').split(',').map((c) => c.trim()).filter(Boolean)
  if (colors.length === 0) return { background: 'var(--line)' }
  const step = 360 / colors.length
  const wedges = colors.map((c, i) => `${c} ${i * step}deg ${(i + 1) * step}deg`)
  // Drawn over the wedges, so the lines land exactly on the wedge boundaries.
  const lines = []
  for (let i = 0; i < colors.length; i++) {
    const at = i * step
    lines.push(`transparent ${at}deg`)
    lines.push(`${SEPARATOR} ${at}deg ${at + HAIRLINE_DEG}deg`)
    lines.push(`transparent ${at + HAIRLINE_DEG}deg`)
  }
  return {
    backgroundImage: `conic-gradient(${lines.join(', ')}), conic-gradient(${wedges.join(', ')})`
  }
}
</script>

<style scoped>
.row { display: flex; flex-direction: column; gap: 8px; }
.row.boxed { padding: 13px 18px; border-top: 1px solid var(--line); }
.row.boxed:first-of-type { border-top: 0; }
label { font-size: var(--text-body); color: var(--muted); }
.help {
  display: block; color: var(--muted); font-size: var(--text-subhead);
  line-height: 1.35; margin-top: 3px; font-weight: 400;
}
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip {
  font-size: var(--text-subhead); padding: 8px 13px; border-radius: 999px;
  border: 1px solid var(--line); background: var(--bg); cursor: pointer;
}
.chip[aria-pressed="true"] { background: var(--accent); color: #fff; border-color: var(--accent); }
input[type=color] { width: 56px; height: 40px; padding: 0; border: 1px solid var(--line); border-radius: 10px; background: var(--bg); }
input[type=text], input[type=number] {
  font: inherit; height: 44px; border-radius: 10px;
  border: 1.5px solid var(--line); background: var(--bg); color: var(--ink); padding: 0 12px;
}

.enum-row { display: flex; gap: 8px; }
select {
  flex: 1; height: 44px; border-radius: 10px; border: 1.5px solid var(--line);
  background: var(--bg); color: var(--ink); padding: 0 12px;
}
.play {
  width: 44px; height: 44px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--bg); color: var(--accent); cursor: pointer;
  display: flex; align-items: center; justify-content: center;
}
.play:disabled { opacity: .5; }
/* :deep, not a bare descendant: these glyphs arrive through v-html, so they carry
   no scope attribute of their own for a plain ".play svg" to match. */
.play :deep(svg) { display: block; width: 19px; height: 19px; }
/* The real control is the button beside it; this only opens the picker. */
.hidden-file { display: none; }
.bg-thumb {
  display: block;
  width: 100%;
  max-height: 150px;
  margin-top: 10px;
  border-radius: 10px;
  border: 1px solid var(--line);
  object-fit: cover;
}

.sw { display: inline-flex; align-items: center; cursor: pointer; width: fit-content; }
.sw input { display: none; }
.sw span {
  width: 46px; height: 28px; border-radius: 14px; background: var(--line); position: relative;
  transition: background .15s;
}
.sw span::after {
  content: ""; position: absolute; width: 22px; height: 22px; border-radius: 50%;
  background: #fff; top: 3px; left: 3px; transition: transform .15s;
  box-shadow: 0 1px 2px rgba(0,0,0,.3);
}
.sw input:checked + span { background: var(--accent); }
.sw input:checked + span::after { transform: translateX(18px); }

/* auto-fit, so the same markup is four columns on the settings page and two in the
   wizard's 42%-wide Theme column, with no media query naming either width. The floor
   is set to keep four across on a 390px phone (four 70s plus three gaps inside the
   card's content width) - a fifth column would be narrower than "Andalusia", and a
   third would cost two more rows of scrolling, which is what this grid replaced. */
.theme-grid {
  display: grid; gap: 7px;
  grid-template-columns: repeat(auto-fit, minmax(70px, 1fr));
}
.theme-tile {
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  padding: 9px 3px; border-radius: 14px; border: 1px solid var(--line);
  background: var(--bg); font: inherit; color: inherit; cursor: pointer;
  min-width: 0;
}
.theme-tile.on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); }
.swatch {
  width: 22px; height: 22px; border-radius: 50%; flex: 0 0 auto;
  /* An inset ring rather than a border: a border would shrink the painted circle
     and leave the wedges short of their own edge. Strong enough to outline a white
     wedge against the white card, which a .08 alpha was not. */
  box-shadow: inset 0 0 0 1px rgba(17,24,39,.28);
}
@media (prefers-color-scheme: dark) {
  .swatch { box-shadow: inset 0 0 0 1px rgba(255,255,255,.32); }
}
.theme-tile .nm {
  font-size: var(--text-footnote); line-height: 1.15; color: var(--ink);
  max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.theme-tile.on .nm { color: var(--accent); font-weight: 600; }

/* A dependent row (schema `visibleWhen`) belongs to the row above it, so it is
   indented and hung off a rail rather than left to look like the next, unrelated
   setting. The indent is on the inline-start edge, so it moves to the right side in
   Arabic without a second rule.
   The rail runs the full height of the row: a continuous line from under the parent
   down past the control is what makes the pair read as one setting. */
.row.nested { padding-inline-start: 16px; position: relative; }
.row.nested::before {
  content: ""; position: absolute; inset-inline-start: 1px; top: 0; bottom: 0;
  width: 2px; border-radius: 1px; background: var(--line);
}
/* Boxed (the settings page): also drop the divider the row would otherwise draw
   above itself, which is the line that made it read as unrelated in the first place. */
.row.boxed.nested {
  border-top: 0; padding-top: 0; padding-bottom: 11px; padding-inline-start: 34px;
}
.row.boxed.nested::before { inset-inline-start: 19px; bottom: 11px; }
</style>
