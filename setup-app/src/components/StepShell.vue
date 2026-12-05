<template>
  <section class="card">
    <header class="head">
      <button type="button" class="back" :aria-label="t('back')" @click="$emit('back')" v-html="BACK_ICON"></button>
      <span class="t">{{ title }}</span>
    </header>
    <div class="body">
      <slot></slot>
    </div>
  </section>

  <FixedFooter>
    <footer class="actions">
      <button type="button" class="ghost" @click="$emit('skip')">{{ t('skip') }}</button>
      <button type="button" class="primary" :disabled="busy" @click="$emit('continue')">
        {{ busy ? t('saving') : continueLabel }}
      </button>
    </footer>
    <button type="button" class="skip-all" @click="$emit('skip-all')">{{ t('skipAll') }}</button>
  </FixedFooter>
</template>

<script setup>
import { t } from '../i18n.js'
import { BACK_ICON } from '../icons.js'
import FixedFooter from './FixedFooter.vue'

defineProps({
  title: { type: String, required: true },
  busy: { type: Boolean, default: false },
  continueLabel: { type: String, default: '' }
})
defineEmits(['skip', 'continue', 'skip-all', 'back'])
</script>

<style scoped>
.card {
  background: var(--card); border: 1px solid var(--line); border-radius: 18px;
  margin: 18px 0; overflow: hidden; box-shadow: var(--shadow);
}
.head {
  padding: 12px 18px; border-bottom: 1px solid var(--line);
  display: flex; align-items: center; gap: 10px;
}
.back {
  width: 34px; height: 34px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--bg); color: var(--ink); cursor: pointer;
  flex: 0 0 auto; display: flex; align-items: center; justify-content: center;
}
.back :deep(svg) { width: 18px; height: 18px; display: block; }
/* "Back" is a direction, not a side: in Arabic the previous step is to the right.
   Same reason as SectionCard's caret - the '←' this replaced was mirrored by the
   text renderer itself, which is not something a stylesheet can see or control. */
[dir="rtl"] .back :deep(svg) { transform: scaleX(-1); }
.t { font-size: var(--text-body); font-weight: 600; }
.body { padding: 16px 18px; display: flex; flex-direction: column; gap: 16px; }

.actions { display: flex; gap: 10px; padding-top: 14px; }
.ghost, .primary {
  flex: 1; height: 46px; border-radius: 12px; border: none; cursor: pointer;
  font: inherit;
}
.ghost { background: transparent; color: var(--muted); border: 1px solid var(--line); }
.primary { background: var(--accent); color: #fff; font-weight: 600; }
.primary:disabled { opacity: .6; cursor: default; }
.skip-all {
  display: block; margin: 8px auto 10px; background: none; border: none; cursor: pointer;
  color: var(--muted); font-size: var(--text-footnote); text-decoration: underline;
}
</style>
