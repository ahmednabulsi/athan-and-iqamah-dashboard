<template>
  <section class="card">
    <header class="head">
      <span class="ico">🕌</span>
      <span class="txt">
        <span class="t">Mosque</span>
        <span class="sum">{{ selected || 'Loading…' }}</span>
      </span>
    </header>

    <div class="body">
      <div class="search-row">
        <input
          v-model="query"
          type="search"
          class="search"
          placeholder="Search by name or city"
          autocomplete="off"
          spellcheck="false"
        />
      </div>

      <div v-if="query.trim().length > 0 && query.trim().length < 2" class="hint">
        Type at least 2 characters to search
      </div>
      <div v-else-if="searched && results.length === 0" class="hint">
        No mosques found for "{{ query }}"
      </div>

      <div class="results">
        <div
          v-for="m in results"
          :key="m.id"
          class="mosque"
          :class="{ busy: busyId === m.id }"
          @click="select(m)"
        >
          <div class="mn">{{ m.name }}</div>
          <div v-if="m.place" class="mp">{{ m.place }}</div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { api, apiPost } from '../api.js'

// 'selected' is the step-advance signal: choosing a mosque is a complete choice (it is
// the one step that is not optional), so the wizard moves on the moment it succeeds
// rather than also waiting for a Continue tap - same call the native on-device wizard
// makes (OnboardingActivity.kt's onMosqueSelected).
const emit = defineEmits(['toast', 'selected'])

const query = ref('')
const results = ref([])
const selected = ref('')
const busyId = ref(null)
const searched = ref(false)

let debounce = null
watch(query, (q) => {
  clearTimeout(debounce)
  // Debounced: the directory is searched on the display, and a request per keystroke
  // on a phone is wasted work for no visible benefit.
  debounce = setTimeout(async () => {
    const trimmed = q.trim()
    if (trimmed.length < 2) { results.value = []; searched.value = false; return }
    try {
      const d = await api(`/api/mosques?q=${encodeURIComponent(trimmed)}`)
      results.value = d.results || []
    } catch (e) {
      results.value = []
    } finally {
      searched.value = true
    }
  }, 300)
})

async function select(m) {
  busyId.value = m.id
  try {
    const res = await apiPost('/api/mosque', m)
    selected.value = res.selected
    results.value = []
    query.value = ''
    emit('toast', `Mosque set to ${res.selected}`, 'ok')
    emit('selected')
  } catch (e) {
    emit('toast', e.message || 'Could not set the mosque', 'bad')
  } finally {
    busyId.value = null
  }
}

onMounted(async () => {
  try {
    const d = await api('/api/mosques?q=')
    selected.value = d.selected || 'Not set'
  } catch (e) {
    selected.value = 'Unknown'
  }
})
</script>

<style scoped>
.card {
  background: var(--card); border: 1px solid var(--line); border-radius: 18px;
  margin: 18px 0; overflow: hidden; box-shadow: var(--shadow);
}
.head {
  display: flex; align-items: center; gap: 12px; padding: 16px 18px;
}
.ico { font-size: 22px; flex: 0 0 auto; }
.txt { display: flex; flex-direction: column; gap: 2px; }
.t { font-size: 16px; font-weight: 600; }
.sum { font-size: 13px; color: var(--muted); }

.body { border-top: 1px solid var(--line); }
.search-row { padding: 12px 18px; }
.search {
  width: 100%; height: 44px; border-radius: 10px; border: 1.5px solid var(--line);
  background: var(--bg); color: var(--ink); padding: 0 14px; outline: none;
}
.search:focus { border-color: var(--accent); }

.hint { padding: 4px 18px 14px; font-size: 13px; color: var(--muted); }

.mosque { padding: 12px 18px; border-top: 1px solid var(--line); cursor: pointer; }
.mosque:active { background: var(--bg); }
.mosque.busy { opacity: .5; pointer-events: none; }
.mn { font-size: 16px; }
.mp { font-size: 13px; color: var(--muted); margin-top: 2px; }
</style>
