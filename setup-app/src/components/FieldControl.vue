<template>
  <div class="row">
    <label>{{ field.label }}</label>

    <!-- THEME: a named row per preset - circle swatch + label, same token the native
         TV sidebar's own theme picker draws (com.prayer.dashboard.ui.ThemeSwatch),
         reused here rather than a second visual style for the same choice. Compact
         enough that every preset shows at once, no slider needed - and compact enough
         to sit beside the Layout preview instead of below it (see WizardStep.vue's
         side-by-side Theme-step layout). Write-only: picking one applies colours
         elsewhere, so nothing here ever reads back as "currently equals." -->
    <div v-if="field.kind === 'THEME'" class="theme-list">
      <div
        v-for="o in field.options"
        :key="o.value"
        class="theme-row"
        :class="{ on: o.value === modelValue }"
        @click="$emit('update:modelValue', o.value)"
      >
        <span class="swatch" :style="swatchStyle(o.preview)"></span>
        <span class="nm">{{ o.label }}</span>
      </div>
    </div>

    <!-- ENUM_CARDS: one layout at a time, swiped between (the layout picker). A
         proxied preview image where the frame has one, otherwise just the name - no
         wireframe fallback here, unlike the legacy page, since a broken image is rare
         and not worth the extra code for a first port; revisit if it turns out to
         matter in the field. -->
    <OptionSlider
      v-else-if="field.kind === 'ENUM_CARDS'"
      :options="field.options"
      :model-value="modelValue"
      @update:model-value="(v) => $emit('update:modelValue', v)"
    >
      <template #default="{ option }">
        <img
          v-if="option.preview"
          class="layout-preview"
          :src="option.preview + '&token=' + encodeURIComponent(token)"
          alt=""
          loading="lazy"
        />
        <div v-else class="layout-preview ph"></div>
      </template>
    </OptionSlider>

    <!-- BOOLEAN: a switch. -->
    <label v-else-if="field.kind === 'BOOLEAN'" class="sw">
      <input
        type="checkbox"
        :checked="modelValue === true"
        @change="$emit('update:modelValue', $event.target.checked)"
      />
      <span></span>
    </label>

    <!-- ENUM: a dropdown, with a sample-playback button for the two adhan fields. -->
    <div v-else-if="field.kind === 'ENUM'" class="enum-row">
      <select :value="modelValue" @change="$emit('update:modelValue', $event.target.value)">
        <option v-for="o in field.options" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
      <button
        v-if="field.key === 'adhan_key' || field.key === 'fajr_adhan_key'"
        type="button"
        class="play"
        :aria-label="previewing ? 'Stop' : 'Play on the display'"
        @click="$emit('preview')"
      >{{ previewing ? '■' : '▶' }}</button>
    </div>
  </div>
</template>

<script setup>
import OptionSlider from './OptionSlider.vue'

defineProps({
  field: { type: Object, required: true },
  modelValue: { required: false, default: null },
  token: { type: String, default: '' },
  previewing: { type: Boolean, default: false }
})
defineEmits(['update:modelValue', 'preview'])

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
label { font-size: 14px; color: var(--muted); }

.enum-row { display: flex; gap: 8px; }
select {
  flex: 1; height: 44px; border-radius: 10px; border: 1.5px solid var(--line);
  background: var(--bg); color: var(--ink); padding: 0 12px;
}
.play {
  width: 44px; height: 44px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--bg); color: var(--accent); font-size: 15px; cursor: pointer;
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

.theme-list { display: flex; flex-direction: column; gap: 6px; }
.theme-row {
  display: flex; align-items: center; gap: 8px; cursor: pointer;
  padding: 8px 10px; border-radius: 14px; border: 1px solid var(--line);
}
.theme-row.on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); }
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
.theme-row .nm {
  font-size: 14px; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.theme-row.on .nm { color: var(--accent); font-weight: 600; }
/* A fixed box at the dashboard's own 1280x800 proportions, so every layout gets the
   same frame and the slider does not jump height as it is swiped. The previews
   themselves are browser screenshots whose ratios all differ (1.49 to 1.85 across
   the nine published layouts), so something has to give: `cover` fills the box and
   trims a few percent off the long edge, rather than `contain`'s letterbox bars
   around every preview but one. */
.layout-preview {
  display: block;
  width: 100%; max-width: 100%; aspect-ratio: 1280 / 800;
  border-radius: 16px; object-fit: cover;
  background: var(--bg); border: 1px solid var(--line);
}
</style>
