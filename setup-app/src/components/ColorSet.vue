<template>
  <div class="colors">
    <button type="button" class="head" :aria-expanded="open ? 'true' : 'false'" @click="open = !open">
      <!-- The colours themselves are the summary: closed, the row still says what is
           inside it, which four words never would. -->
      <span class="dots">
        <span v-for="f in fields" :key="f.key" class="dot" :style="{ background: hexOf(values[f.key]) }"></span>
      </span>
      <span class="txt">
        <span class="t">{{ t('ownColours') }}</span>
        <span class="sum">{{ names }}</span>
      </span>
      <span class="chev" v-html="CARET_ICON"></span>
    </button>

    <div v-show="open" class="grid">
      <label v-for="f in fields" :key="f.key" class="cell">
        <input
          type="color"
          :value="hexOf(values[f.key])"
          @input="$emit('update', f.key, $event.target.value + alphaOf(values[f.key]))"
        />
        <span class="nm">
          {{ f.label }}
          <span v-if="f.help" class="hint">{{ f.help }}</span>
        </span>
      </label>
    </div>
  </div>
</template>

<script setup>
/**
 * The individual colours of a theme, as one collapsed block instead of one row each.
 *
 * Four colour rows at full width were most of the "Look & layout" section's height,
 * for a control almost nobody touches: the preset above them sets all four at once,
 * and that is how a theme is meant to be chosen. So they fold away behind their own
 * swatches, and open into a grid two across rather than a column four tall.
 *
 * What each colour *means* is not this component's to invent - the labels and the
 * one-line `help` come from tv-settings.json, per layout, so wording can be fixed
 * without an app release (see CustomizationSchema.ControlSpec).
 */
import { computed, ref } from 'vue'
import { CARET_ICON } from '../icons.js'
import { t } from '../i18n.js'

const props = defineProps({
  /** The COLOR fields of one group, in schema order. */
  fields: { type: Array, required: true },
  /** The live form state, read by key - same object SettingsView edits. */
  values: { type: Object, required: true },
})
defineEmits(['update'])

const open = ref(false)

const names = computed(() => props.fields.map((f) => f.label).join(' · '))

/** The display stores #rrggbbaa for transparency; the native picker only takes
 *  #rrggbb, so the alpha is kept aside and put back on the way out. */
function hexOf(value) {
  return String(value || '#000000').slice(0, 7)
}
function alphaOf(value) {
  const raw = String(value || '')
  return raw.length === 9 ? raw.slice(7) : ''
}
</script>

<style scoped>
.colors { padding: 10px 18px 13px; border-top: 1px solid var(--line); }
.head {
  width: 100%; display: flex; align-items: center; gap: 12px;
  padding: 0; background: none; border: 0; font: inherit; color: inherit;
  text-align: start; cursor: pointer;
}
/* Overlapped, so four swatches read as one object - a palette - rather than as four
   more controls competing with the preset grid above. */
.dots { display: flex; flex: 0 0 auto; padding-inline-end: 6px; }
.dot {
  width: 20px; height: 20px; border-radius: 50%;
  box-shadow: inset 0 0 0 1px rgba(17,24,39,.28), 0 0 0 2px var(--card);
}
.dot + .dot { margin-inline-start: -7px; }
@media (prefers-color-scheme: dark) {
  .dot { box-shadow: inset 0 0 0 1px rgba(255,255,255,.32), 0 0 0 2px var(--card); }
}
.txt { flex: 1; min-width: 0; }
.t { display: block; font-size: var(--text-body); color: var(--ink); }
.sum {
  display: block; font-size: var(--text-footnote); color: var(--muted);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.chev { flex: 0 0 auto; color: var(--muted); display: flex; transform: rotate(var(--turn, 0deg)); }
.chev :deep(svg) { width: 18px; height: 18px; display: block; }
[dir="rtl"] .chev { --turn: 180deg; }
.head[aria-expanded="true"] .chev { --turn: 90deg; }

/* auto-fit: two across on the settings page, one on a narrow phone, with no width
   named twice. 148px is a swatch plus the longest of these labels. */
.grid {
  display: grid; gap: 8px; margin-top: 11px;
  grid-template-columns: repeat(auto-fit, minmax(148px, 1fr));
}
.cell {
  display: flex; align-items: center; gap: 10px; min-width: 0;
  padding: 7px 9px; border: 1px solid var(--line); border-radius: 12px; cursor: pointer;
}
.cell input[type=color] {
  width: 32px; height: 32px; flex: 0 0 auto; padding: 0;
  border: 1px solid var(--line); border-radius: 9px; background: var(--bg);
}
.nm { font-size: var(--text-subhead); color: var(--ink); min-width: 0; }
.hint { display: block; font-size: var(--text-footnote); line-height: 1.3; color: var(--muted); }
</style>
