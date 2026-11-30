<template>
  <div class="dots">
    <span
      v-for="i in count"
      :key="i"
      class="dot"
      :class="{ active: i - 1 === current }"
    ></span>
  </div>
</template>

<script setup>
defineProps({ count: { type: Number, required: true }, current: { type: Number, required: true } })
</script>

<style scoped>
.dots { display: flex; gap: 8px; justify-content: center; padding: 14px 0 2px; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: var(--line); }
.dot.active { background: var(--accent); width: 18px; border-radius: 4px; }
</style>
