<template>
  <div class="layout-picker">
    <div class="layout-options">
      <button
        v-for="option in shown"
        :key="option.value"
        type="button"
        :aria-pressed="option.value === modelValue"
        @click="$emit('update:modelValue', option.value)"
      >
        <span class="layout-preview" aria-hidden="true">
          <img
            v-if="option.preview"
            :key="option.preview"
            :src="option.preview + '&token=' + encodeURIComponent(token)"
            alt=""
            loading="lazy"
            decoding="async"
            @error="$event.currentTarget.hidden = true"
          />
          <span v-if="option.value === modelValue" class="selected-mark">✓</span>
        </span>
        <span class="layout-name">{{ option.label }}</span>
        <span v-if="uses[option.value]" class="layout-use">{{ t(uses[option.value]) }}</span>
      </button>
    </div>
    <button
      v-if="extras.length"
      class="toggle-layouts"
      type="button"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >{{ t(expanded ? 'fewerLayouts' : 'allLayouts') }}</button>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { t } from '../i18n.js'

const props = defineProps({
  options: { type: Array, required: true },
  modelValue: { type: String, default: '' },
  token: { type: String, default: '' },
})
defineEmits(['update:modelValue'])

const uses = {
  'layout-11': 'layoutForHome',
  'layout-9': 'layoutForSharedRoom',
  'layout-12': 'layoutForMasjid',
}
const featured = computed(() =>
  Object.keys(uses).map(key => props.options.find(option => option.value === key)).filter(Boolean)
)
const extras = computed(() => props.options.filter(option => !uses[option.value]))
const selected = computed(() => props.options.find(option => option.value === props.modelValue))
const expanded = ref(false)
const shown = computed(() => {
  if (expanded.value || !featured.value.length) return [...featured.value, ...extras.value]
  return selected.value && !uses[selected.value.value]
    ? [...featured.value, selected.value]
    : featured.value
})
</script>

<style scoped>
.layout-picker { min-width: 0; display: grid; gap: 10px; }
.layout-preview {
  display: block;
  position: relative;
  aspect-ratio: 8 / 5;
  overflow: hidden;
  border-radius: 7px;
  background: var(--line);
}
.layout-preview img { display: block; width: 100%; height: 100%; object-fit: contain; }
.layout-preview img[hidden] { display: none; }
.selected-mark {
  position: absolute;
  inset-block-start: 5px;
  inset-inline-end: 5px;
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border: 1px solid #fff;
  border-radius: 50%;
  background: var(--accent);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
}
.layout-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
@media (min-width: 540px) {
  .layout-options { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
.layout-options button, .toggle-layouts {
  appearance: none;
  min-height: 44px;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: transparent;
  color: var(--ink);
  font: inherit;
  cursor: pointer;
  overflow-wrap: anywhere;
}
.layout-options button { display: flex; flex-direction: column; align-items: stretch; text-align: start; padding: 5px; }
.layout-options button[aria-pressed='true'] { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
.layout-name { margin: 5px 3px 0; font-size: .82rem; font-weight: 600; line-height: 1.25; }
.layout-use { margin: 2px 3px 3px; font-size: .72rem; line-height: 1.25; }
.toggle-layouts { justify-self: start; }
</style>
