<template>
  <div class="card">
    <button
      type="button"
      class="sec"
      :class="{ dirty }"
      :aria-expanded="open ? 'true' : 'false'"
      @click="$emit('toggle')"
    >
      <span class="ico" v-html="icon"></span>
      <span class="txt">
        <span class="t">{{ title }}</span>
        <span class="sum">{{ summary }}</span>
      </span>
      <span class="chev" v-html="CARET_ICON"></span>
    </button>
    <div v-show="open" class="sec-body">
      <slot></slot>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { CARET_ICON, sectionIcon } from '../icons.js'

const props = defineProps({
  /** The English title - the stable key the icon is chosen by. */
  id: { type: String, default: '' },
  title: { type: String, required: true },
  summary: { type: String, default: '' },
  open: { type: Boolean, default: false },
  dirty: { type: Boolean, default: false },
})
defineEmits(['toggle'])

const icon = computed(() => sectionIcon(props.id || props.title))
</script>

<style scoped>
.card {
  background: var(--card); border: 1px solid var(--line); border-radius: 18px;
  margin: 14px 0; overflow: hidden; box-shadow: var(--shadow);
}
.sec {
  width: 100%; display: flex; align-items: center; gap: 14px;
  padding: 14px 18px; background: none; border: 0; font: inherit;
  color: inherit; text-align: start; cursor: pointer;
}
.ico {
  width: 36px; height: 36px; border-radius: 11px; background: var(--bg);
  display: flex; align-items: center; justify-content: center;
  flex: 0 0 auto; color: var(--accent);
}
.ico :deep(svg) { width: 20px; height: 20px; display: block; }
.txt { flex: 1; min-width: 0; }
.t { display: block; font-size: var(--text-body); font-weight: 600; }
.sum {
  display: block; font-size: var(--text-subhead); color: var(--muted);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
/* A dot, not a word: "something here is unsaved" needs no sentence, and the
   save bar already says what to do about it. */
.sec.dirty .t::after {
  content: ""; display: inline-block; width: 7px; height: 7px;
  border-radius: 50%; background: var(--accent); margin-inline-start: 8px;
  vertical-align: middle;
}
/* One rotation variable, two rules, because a chevron has to point four ways:
   along the reading direction when folded (right in English, LEFT in Arabic) and
   down when open, in both languages. The glyph this replaced was a '›' character,
   which the text renderer silently mirrored in RTL on its own - so the old
   scaleX(-1) flipped an already-flipped arrow and it pointed the wrong way. */
.chev {
  --turn: 0deg;
  flex: 0 0 auto; color: var(--muted); display: flex;
  transform: rotate(var(--turn));
  transition: transform .15s;
}
.chev :deep(svg) { width: 20px; height: 20px; display: block; }
[dir="rtl"] .chev { --turn: 180deg; }
.sec[aria-expanded="true"] .chev { --turn: 90deg; }
.sec-body { border-top: 1px solid var(--line); }
</style>
