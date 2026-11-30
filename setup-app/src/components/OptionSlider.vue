<template>
  <div class="slider-wrap">
    <div class="slider" ref="trackEl" @scroll="onScroll">
      <div v-for="o in options" :key="o.value" class="slide">
        <slot :option="o"></slot>
        <div class="nm">{{ o.label }}</div>
      </div>
    </div>
    <div v-if="options.length > 1" class="dots">
      <span
        v-for="(o, i) in options"
        :key="o.value"
        class="dot"
        :class="{ on: i === current }"
        @click="goTo(i)"
      ></span>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'

const props = defineProps({
  options: { type: Array, required: true },
  modelValue: { required: false, default: null }
})
const emit = defineEmits(['update:modelValue'])

const trackEl = ref(null)
const current = ref(Math.max(0, props.options.findIndex((o) => o.value === props.modelValue)))

let scrollTimer = null
function onScroll() {
  clearTimeout(scrollTimer)
  // Debounced to the scroll settling, not every frame: this is "which page is the
  // user on now," not a live drag position.
  scrollTimer = setTimeout(() => {
    const el = trackEl.value
    if (!el) return
    const index = Math.round(el.scrollLeft / el.clientWidth)
    if (index !== current.value && props.options[index]) {
      current.value = index
      emit('update:modelValue', props.options[index].value)
    }
  }, 120)
}

function goTo(index) {
  const el = trackEl.value
  if (!el) return
  el.scrollTo({ left: index * el.clientWidth, behavior: 'smooth' })
}

onMounted(() => {
  const el = trackEl.value
  if (el && current.value > 0) {
    el.scrollTo({ left: current.value * el.clientWidth, behavior: 'instant' })
  }
})
</script>

<style scoped>
.slider-wrap { display: flex; flex-direction: column; gap: 10px; }
.slider {
  display: flex; overflow-x: auto; scroll-snap-type: x mandatory;
  -webkit-overflow-scrolling: touch; border-radius: 16px;
}
.slide {
  flex: 0 0 100%; scroll-snap-align: center; display: flex; flex-direction: column;
  align-items: center; padding: 0 2px;
}
.nm { font-size: 15px; font-weight: 500; margin-top: 10px; color: var(--ink); }

.dots { display: flex; gap: 6px; justify-content: center; }
.dot { width: 6px; height: 6px; border-radius: 50%; background: var(--line); cursor: pointer; }
.dot.on { background: var(--accent); width: 18px; border-radius: 4px; }
</style>
