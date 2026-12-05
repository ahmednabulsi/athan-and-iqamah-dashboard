<template>
  <div class="fixed-footer">
    <div class="fixed-footer-inner">
      <slot></slot>
    </div>
  </div>
</template>

<script setup>
/**
 * The wizard's action bar, pinned to the bottom of the viewport.
 *
 * Fixed rather than part of the page's own scroll, deliberately: a step whose field
 * list runs long must not be able to push Continue below the fold. The page's bottom
 * padding (App.vue's .wrap) leaves room, so scrolled content never ends up hidden
 * behind it.
 *
 * Its own component because two different steps need it - [StepShell] for the
 * schema-driven steps, and the mosque step, which is not a StepShell and still has to
 * offer a way forward. A copy of this markup in both was how the mosque step ended up
 * without one.
 */
</script>

<style scoped>
.fixed-footer {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 5;
  background: var(--bg);
  border-top: 1px solid var(--line);
  padding-bottom: env(safe-area-inset-bottom);
}
.fixed-footer-inner { max-width: 560px; margin: 0 auto; padding: 0 16px; }
</style>
