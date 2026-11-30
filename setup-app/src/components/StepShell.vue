<template>
  <section class="card">
    <header class="head">
      <button type="button" class="back" aria-label="Back" @click="$emit('back')">←</button>
      <span class="t">{{ title }}</span>
    </header>
    <div class="body">
      <slot></slot>
    </div>
  </section>

  <!-- Fixed to the viewport bottom, not part of the page's own scroll: a step whose
       field list runs long must not be able to push Save/Skip below the fold. The
       page's own bottom padding (App.vue's .wrap) leaves room so scrolled content
       never sits behind this bar. -->
  <div class="fixed-footer">
    <div class="fixed-footer-inner">
      <footer class="actions">
        <button type="button" class="ghost" @click="$emit('skip')">Skip</button>
        <button type="button" class="primary" :disabled="busy" @click="$emit('continue')">
          {{ busy ? 'Saving…' : continueLabel }}
        </button>
      </footer>
      <button type="button" class="skip-all" @click="$emit('skip-all')">Skip remaining setup</button>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  busy: { type: Boolean, default: false },
  continueLabel: { type: String, default: 'Save & continue' }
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
  background: var(--bg); color: var(--ink); font-size: 16px; cursor: pointer;
  flex: 0 0 auto;
}
.t { font-size: 16px; font-weight: 600; }
.body { padding: 16px 18px; display: flex; flex-direction: column; gap: 16px; }

.fixed-footer {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 5;
  background: var(--bg);
  border-top: 1px solid var(--line);
  padding-bottom: env(safe-area-inset-bottom);
}
.fixed-footer-inner { max-width: 560px; margin: 0 auto; padding: 0 16px; }
.actions { display: flex; gap: 10px; padding-top: 14px; }
.ghost, .primary {
  flex: 1; height: 46px; border-radius: 12px; border: none; cursor: pointer; font-size: 15px;
}
.ghost { background: transparent; color: var(--muted); border: 1px solid var(--line); }
.primary { background: var(--accent); color: #fff; font-weight: 600; }
.primary:disabled { opacity: .6; cursor: default; }
.skip-all {
  display: block; margin: 8px auto 10px; background: none; border: none; cursor: pointer;
  color: var(--muted); font-size: 13px; text-decoration: underline;
}
</style>
