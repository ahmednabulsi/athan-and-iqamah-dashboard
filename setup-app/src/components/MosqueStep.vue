<template>
  <section class="card">
    <header class="head">
      <span class="ico" v-html="MOSQUE_ICON"></span>
      <span class="txt">
        <span class="t">{{ t('mosque') }}</span>
        <span class="sum">{{ summary }}</span>
      </span>
    </header>

    <!-- Search: the normal path. -->
    <div v-if="mode === 'search'" class="body">
      <div class="search-row">
        <input
          v-model="query"
          type="search"
          class="search"
          :placeholder="t('searchMosque')"
          autocomplete="off"
          spellcheck="false"
        />
      </div>

      <!-- The two ways out when the mosque is not listed. Pinned under the search box
           rather than after the results, so a long result list never hides them. -->
      <div class="alts">
        <div class="alts-t">{{ t('notListedTitle') }}</div>
        <button v-for="a in ALTS" :key="a.key" type="button" class="alt" @click="a.open">
          <span class="alt-txt">
            <span class="alt-t">{{ t(a.title) }}</span>
            <span class="alt-s">{{ t(a.sub) }}</span>
          </span>
          <span class="alt-go" aria-hidden="true">›</span>
        </button>
      </div>

      <div v-if="query.trim().length > 0 && query.trim().length < 2" class="hint">
        {{ t('typeTwo') }}
      </div>
      <div v-else-if="searched && results.length === 0" class="hint">
        {{ t('noMosques', query) }} {{ t('notListedHint') }}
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

    <!-- Calculated times: pick a city, then the method. -->
    <div v-else-if="mode === 'calc'" class="body">
      <div class="panel-head">
        <button type="button" class="link" @click="mode = 'search'">‹ {{ t('back') }}</button>
        <span class="panel-t">{{ t('calcTitle') }}</span>
      </div>

      <template v-if="!place">
        <div class="search-row">
          <input
            v-model="placeQuery"
            type="search"
            class="search"
            :placeholder="t('searchCity')"
            autocomplete="off"
            spellcheck="false"
          />
        </div>
        <div v-if="placeLoading" class="hint">{{ t('searching') }}</div>
        <div v-else-if="placeSearched && places.length === 0" class="hint">{{ t('noPlaces') }}</div>
        <div class="results">
          <div v-for="p in places" :key="p.lat + ',' + p.lng" class="mosque" @click="choosePlace(p)">
            <div class="mn">{{ p.name }}</div>
            <div v-if="p.place" class="mp">{{ p.place }}</div>
          </div>
        </div>
      </template>

      <template v-else>
        <div class="form">
          <div class="chosen">
            <div>
              <div class="mn">{{ place.name }}</div>
              <div v-if="place.place" class="mp">{{ place.place }}</div>
            </div>
            <button type="button" class="link" @click="place = null">{{ t('change') }}</button>
          </div>

          <label class="field">
            <span class="lbl">{{ t('calcMethod') }}</span>
            <select v-model="method">
              <option v-for="m in METHODS" :key="m.id" :value="m.id">{{ methodLabel(m) }}</option>
            </select>
          </label>

          <div class="field">
            <span class="lbl">{{ t('asrTime') }}</span>
            <div class="seg">
              <button type="button" :class="{ on: !hanafi }" @click="hanafi = false">{{ t('asrStandard') }}</button>
              <button type="button" :class="{ on: hanafi }" @click="hanafi = true">{{ t('asrHanafi') }}</button>
            </div>
          </div>

          <div class="field">
            <span class="lbl">{{ t('iqamah') }}</span>
            <div class="seg">
              <button type="button" :class="{ on: iqamahMode === 'offsets' }" @click="iqamahMode = 'offsets'">{{ t('iqamahAfterAdhan') }}</button>
              <button type="button" :class="{ on: iqamahMode === 'fixed' }" @click="iqamahMode = 'fixed'">{{ t('iqamahFixed') }}</button>
            </div>
            <span class="mp">{{ iqamahMode === 'offsets' ? t('iqamahAfterAdhanSub') : t('iqamahFixedSub') }}</span>
            <div class="iq-grid">
              <label v-for="(p, i) in PRAYERS" :key="p" class="iq-row">
                <span class="iq-name">{{ t(p) }}</span>
                <!-- Maghrib is minutes after the adhan in both modes: sunset moves too
                     far across the year for a fixed clock time. -->
                <span v-if="iqamahMode === 'offsets' || p === 'maghrib'" class="iq-val">
                  <button type="button" class="step" :aria-label="t('decrease')"
                          :disabled="offsets[i] <= 0" @click.prevent="bump(i, -1)">−</button>
                  <input v-model.number="offsets[i]" class="iq-input" type="number"
                         inputmode="numeric" min="0" max="120" @blur="clampOffset(i)" />
                  <button type="button" class="step" :aria-label="t('increase')"
                          :disabled="offsets[i] >= 120" @click.prevent="bump(i, 1)">+</button>
                  <span class="iq-unit">{{ t('minutesShort') }}</span>
                </span>
                <input v-else v-model="fixedTimes[i]" class="iq-input iq-time" type="time" />
              </label>
            </div>
          </div>

          <button type="button" class="primary" :disabled="saving" @click="saveCalculated">
            {{ saving ? t('saving') : t('useTheseTimes') }}
          </button>
        </div>
      </template>
    </div>

    <!-- Read the mosque's own website: city, address, then today's times to confirm. -->
    <div v-else-if="mode === 'website'" class="body">
      <div class="panel-head">
        <button type="button" class="link" @click="webBack">‹ {{ t('back') }}</button>
        <span class="panel-t">{{ t('webTitle') }}</span>
      </div>

      <!-- The site already belongs to a directory mosque: offer it before making a copy. -->
      <div v-if="web.existing.length && !web.scan" class="form">
        <div class="mn">{{ t('webExistingTitle') }}</div>
        <div class="mp">{{ t('webExistingSub') }}</div>
        <div class="picks">
          <div v-for="m in web.existing" :key="m.id" class="pick" @click="useExisting(m)">
            <div class="mn">{{ m.name }}</div>
            <div v-if="m.city || m.state" class="mp">{{ [m.city, m.state].filter(Boolean).join(', ') }}</div>
          </div>
        </div>
        <div v-if="web.busy" class="mp">{{ t('webReading') }}</div>
        <button type="button" class="secondary" :disabled="web.busy" @click="readAnyway">
          {{ t('webReadAnyway') }}
        </button>
      </div>

      <div v-else-if="!web.scan" class="form">
        <div class="mp">{{ t('webIntro') }}</div>
        <label class="field">
          <span class="lbl">{{ t('reqName') }}</span>
          <input v-model="web.name" class="search" type="text" autocomplete="off" />
        </label>
        <label class="field">
          <span class="lbl">{{ t('reqWebsite') }}</span>
          <input v-model="web.url" class="search" type="url" inputmode="url"
                 placeholder="https://" autocomplete="off" autocapitalize="off" spellcheck="false" />
        </label>
        <div class="field">
          <span class="lbl">{{ t('webCity') }}</span>
          <div v-if="place" class="chosen">
            <div>
              <div class="mn">{{ place.name }}</div>
              <div v-if="place.place" class="mp">{{ place.place }}</div>
            </div>
            <button type="button" class="link" @click="place = null">{{ t('change') }}</button>
          </div>
          <template v-else>
            <input v-model="placeQuery" type="search" class="search" :placeholder="t('searchCity')"
                   autocomplete="off" spellcheck="false" />
            <div v-if="placeLoading" class="mp">{{ t('searching') }}</div>
            <div v-else-if="placeSearched && places.length === 0" class="mp">{{ t('noPlaces') }}</div>
            <div class="picks">
              <div v-for="p in places" :key="p.lat + ',' + p.lng" class="pick" @click="place = p">
                <div class="mn">{{ p.name }}</div>
                <div v-if="p.place" class="mp">{{ p.place }}</div>
              </div>
            </div>
          </template>
        </div>
        <div v-if="web.error" class="warn">{{ web.error }}</div>
        <button v-if="web.unreadable" type="button" class="secondary" @click="openCalc">{{ t('useCalculatedMeanwhile') }}</button>
        <div v-if="web.busy" class="mp">{{ t('webReading') }}</div>
        <button type="button" class="primary" :disabled="web.busy || !canScan" @click="scanWebsite()">
          {{ web.busy ? t('searching') : t('webRead') }}
        </button>
      </div>

      <div v-else class="form">
        <div class="mp">{{ t('webCheck', webHost) }}</div>
        <div v-if="web.scan.readings.length > 1" class="mp">{{ t('webPickOne') }}</div>
        <div
          v-for="r in web.scan.readings"
          :key="r.index"
          class="reading"
          :class="{ on: web.pick === r.index }"
          @click="web.pick = r.index"
        >
          <div class="mn">{{ r.title }}<span v-if="r.shape === 'monthly'" class="mp"> · {{ t('webMonthly') }}</span></div>
          <table class="times">
            <tr><th></th><th>{{ t('webAdhan') }}</th><th>{{ t('webIqamah') }}</th></tr>
            <tr v-for="(v, p) in r.times" :key="p">
              <td>{{ t(p) }}</td><td>{{ v.adhan || '' }}</td><td>{{ v.iqamah || '' }}</td>
            </tr>
          </table>
        </div>
        <label class="field">
          <span class="lbl">{{ t('reqName') }}</span>
          <input v-model="web.name" class="search" type="text" autocomplete="off" />
        </label>
        <button type="button" class="primary" :disabled="web.busy || web.name.trim().length < 2" @click="confirmWebsite">
          {{ web.busy ? t('saving') : t('useTheseTimes') }}
        </button>
      </div>
    </div>

    <!-- Ask for the mosque to be added. -->
    <div v-else-if="mode === 'request'" class="body">
      <div class="panel-head">
        <button type="button" class="link" @click="mode = 'search'">‹ {{ t('back') }}</button>
        <span class="panel-t">{{ t('requestMosque') }}</span>
      </div>

      <div v-if="requestSent" class="form">
        <div class="thanks">{{ t('requestThanks') }}</div>
        <button type="button" class="primary" @click="openCalc">{{ t('useCalculatedMeanwhile') }}</button>
      </div>

      <div v-else class="form">
        <div class="mp">{{ t('requestIntro') }}</div>
        <label class="field">
          <span class="lbl">{{ t('reqName') }}</span>
          <input v-model="req.mosqueName" class="search" type="text" autocomplete="off" />
        </label>
        <label class="field">
          <span class="lbl">{{ t('reqWebsite') }}</span>
          <input v-model="req.website" class="search" type="url" inputmode="url"
                 placeholder="https://" autocomplete="off" autocapitalize="off" spellcheck="false" />
        </label>
        <label class="field">
          <span class="lbl">{{ t('reqCity') }}</span>
          <input v-model="req.city" class="search" type="text" autocomplete="off" />
        </label>
        <label class="field">
          <span class="lbl">{{ t('reqContact') }}</span>
          <input v-model="req.contact" class="search" type="email" inputmode="email"
                 autocomplete="email" autocapitalize="off" spellcheck="false" />
        </label>
        <button type="button" class="primary" :disabled="sending || !canSend" @click="sendRequest">
          {{ sending ? t('sending') : t('sendRequest') }}
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { t, lang } from '../i18n.js'
import { MOSQUE_ICON } from '../icons.js'
import { api, apiPost, token } from '../api.js'

// 'selected' is the step-advance signal: choosing a mosque is a complete choice (it is
// the one step that is not optional), so the wizard moves on the moment it succeeds
// rather than also waiting for a Continue tap - same call the native on-device wizard
// makes (OnboardingActivity.kt's onMosqueSelected). Choosing calculated times for a
// place is the same kind of complete choice, so it emits the same.
//
// 'selection' is the quieter one: the mosque this display is ALREADY set to, reported
// on load and after every change. A frame that was set up before - the common case for
// anyone reopening the wizard - needs a way past this step without re-picking the
// mosque it already has, and only the parent knows whether there is a step to go to.
// 'mode' reports which panel is open ('search' | 'calc' | 'request') so the page can
// hide its own action bar (Continue / Save settings) while a panel with its own
// primary button is showing - two primary buttons on one screen read as a choice.
const emit = defineEmits(['toast', 'selected', 'selection', 'mode'])

/** PrayerCalcMethod ids (PrayerCalcMethod.kt); the display maps them for the dashboard. */
const METHODS = [
  { id: 'NORTH_AMERICA', en: 'ISNA (North America)', ar: 'الجمعية الإسلامية لأمريكا الشمالية' },
  { id: 'MUSLIM_WORLD_LEAGUE', en: 'Muslim World League', ar: 'رابطة العالم الإسلامي' },
  { id: 'EGYPTIAN', en: 'Egyptian General Authority', ar: 'الهيئة المصرية العامة للمساحة' },
  { id: 'KARACHI', en: 'Karachi (Univ. Islamic Sciences)', ar: 'جامعة العلوم الإسلامية، كراتشي' },
  { id: 'UMM_AL_QURA', en: 'Umm Al-Qura (Makkah)', ar: 'أم القرى (مكة)' },
  { id: 'DUBAI', en: 'Gulf / Dubai', ar: 'الخليج / دبي' },
  { id: 'QATAR', en: 'Qatar', ar: 'قطر' },
  { id: 'KUWAIT', en: 'Kuwait', ar: 'الكويت' },
  { id: 'SINGAPORE', en: 'Singapore (MUIS)', ar: 'سنغافورة' },
  { id: 'TURKEY', en: 'Turkey (Diyanet)', ar: 'تركيا (ديانت)' },
  { id: 'TEHRAN', en: 'Tehran (Shia/Jafari)', ar: 'طهران (جعفري)' },
  { id: 'JORDAN', en: 'Jordan', ar: 'الأردن' },
  { id: 'MOON_SIGHTING_COMMITTEE', en: 'Moonsighting Committee', ar: 'لجنة رؤية الهلال' },
]

/** The usual method for a country. A starting point the installer can change. */
function methodForCountry(cc) {
  switch ((cc || '').toUpperCase()) {
    case 'US': case 'CA': return 'NORTH_AMERICA'
    case 'SA': return 'UMM_AL_QURA'
    case 'EG': case 'SY': case 'LB': case 'IQ': case 'LY': case 'SD': return 'EGYPTIAN'
    case 'PK': case 'IN': case 'BD': case 'AF': return 'KARACHI'
    case 'AE': case 'OM': case 'BH': return 'DUBAI'
    case 'QA': return 'QATAR'
    case 'KW': return 'KUWAIT'
    case 'SG': case 'MY': case 'ID': case 'BN': return 'SINGAPORE'
    case 'TR': return 'TURKEY'
    case 'JO': case 'PS': return 'JORDAN'
    case 'IR': return 'TEHRAN'
    case 'GB': return 'MOON_SIGHTING_COMMITTEE'
    default: return 'MUSLIM_WORLD_LEAGUE'
  }
}

function methodLabel(m) {
  return lang.value === 'ar' ? m.ar : m.en
}

/** 'search' | 'calc' | 'request' | 'website' */
const mode = ref('search')

const query = ref('')
const results = ref([])
/** What the header shows: the mosque's name, the calculated place, or "Not set". */
const selected = ref('')
/** Non-null while the display runs on calculated times. */
const calculated = ref(null)
const busyId = ref(null)
const searched = ref(false)

const summary = computed(() => {
  if (!selected.value) return t('loading')
  return calculated.value ? t('calculatedFor', selected.value) : selected.value
})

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
    calculated.value = null
    results.value = []
    query.value = ''
    emit('toast', t('mosqueSet', res.selected), 'ok')
    emit('selection', res.selected)
    emit('selected')
  } catch (e) {
    emit('toast', e.message || t('mosqueFailed'), 'bad')
  } finally {
    busyId.value = null
  }
}

// ---- calculated times --------------------------------------------------------

const placeQuery = ref('')
const places = ref([])
const placeSearched = ref(false)
const placeLoading = ref(false)
const place = ref(null)
const method = ref('MUSLIM_WORLD_LEAGUE')
const hanafi = ref(false)
const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']
/** 'offsets' | 'fixed' - the phone app's two iqamah presets (Typical Mosque / Custom). */
const iqamahMode = ref('offsets')
/** Starting values are the phone app's own defaults (IqamahOffsets / CustomFixedTimes). */
const offsets = ref([20, 20, 20, 5, 5])
const fixedTimes = ref(['05:30', '13:30', '17:00', '18:35', '20:00'])

function clampOffset(i) {
  const n = Math.round(Number(offsets.value[i]) || 0)
  offsets.value[i] = Math.min(120, Math.max(0, n))
}
/** The stepper: one minute a tap, kept within what the display accepts (0-120). */
function bump(i, delta) {
  clampOffset(i)
  offsets.value[i] = Math.min(120, Math.max(0, offsets.value[i] + delta))
}
const saving = ref(false)

let placeDebounce = null
let placeSeq = 0
watch(placeQuery, (q) => {
  clearTimeout(placeDebounce)
  placeDebounce = setTimeout(async () => {
    const trimmed = q.trim()
    if (trimmed.length < 2) { places.value = []; placeSearched.value = false; return }
    // The display goes out to the geocoder for each search, which is slower than
    // the mosque directory: drop answers that arrive after a newer question.
    const seq = ++placeSeq
    placeLoading.value = true
    try {
      const d = await api(`/api/places?q=${encodeURIComponent(trimmed)}`)
      if (seq === placeSeq) places.value = d.results || []
    } catch (e) {
      if (seq === placeSeq) places.value = []
    } finally {
      if (seq === placeSeq) { placeLoading.value = false; placeSearched.value = true }
    }
  }, 400)
})

function openCalc() {
  place.value = null
  // Whatever was typed into the mosque search is usually the city ("Santa Clara"),
  // or at least contains it - a better start than an empty box, and easy to edit.
  const typed = query.value.trim()
  if (typed) placeQuery.value = typed
  else if (!placeQuery.value) placeQuery.value = req.value.city || ''
  mode.value = 'calc'
}

function choosePlace(p) {
  place.value = p
  method.value = methodForCountry(p.countryCode)
}

async function saveCalculated() {
  if (!place.value) return
  if (iqamahMode.value === 'fixed' && !fixedTimes.value.every((v) => /^\d{2}:\d{2}$/.test(v || ''))) {
    emit('toast', t('iqamahFixedMissing'), 'bad')
    return
  }
  saving.value = true
  try {
    const p = place.value
    const res = await apiPost('/api/calculated', {
      label: p.label || p.name,
      lat: p.lat,
      lng: p.lng,
      countryCode: p.countryCode || '',
      timezone: p.timezone || '',
      method: method.value,
      hanafi: hanafi.value,
      // Sent in both modes: fixed times still take Maghrib from here.
      iqamahOffsets: offsets.value.map((m) => Math.min(120, Math.max(0, Math.round(Number(m) || 0)))),
      iqamahFixed: iqamahMode.value === 'fixed' ? fixedTimes.value : null,
    })
    selected.value = res.selected
    calculated.value = { label: res.selected, method: method.value, hanafi: hanafi.value }
    mode.value = 'search'
    query.value = ''
    emit('toast', t('calculatedSet', res.selected), 'ok')
    emit('selection', res.selected)
    emit('selected')
  } catch (e) {
    emit('toast', e.message || t('saveFailed'), 'bad')
  } finally {
    saving.value = false
  }
}

// ---- read the mosque's website -----------------------------------------------
//
// getathan.com reads the page (through the display, like everything else here) and
// sends back today's times; on "Use these times" it makes a private mosque from
// them and keeps it updated nightly, and the display selects it like any other.

const emptyWeb = () => ({ name: '', url: '', scan: null, pick: 0, busy: false, error: '', unreadable: false, existing: [], pendingScan: null })
const web = ref(emptyWeb())
const canScan = computed(() => web.value.url.trim().length > 3 && !!place.value)
const webHost = computed(() => {
  try { return new URL(web.value.scan.url).host.replace(/^www\./, '') } catch (e) { return '' }
})

function openWebsite() {
  if (!web.value.name) web.value.name = query.value.trim() || req.value.mosqueName
  if (!web.value.url) web.value.url = req.value.website
  if (!place.value && !placeQuery.value) placeQuery.value = req.value.city || ''
  web.value.error = ''
  mode.value = 'website'
}

function webBack() {
  if (web.value.scan) { web.value.scan = null; return }
  if (web.value.existing.length) { web.value.existing = []; web.value.pendingScan = null; return }
  mode.value = 'search'
}

function webErrorText(code) {
  switch (code) {
    case 'unreachable': case 'blocked': case 'invalid_website': return t('webUnreachable')
    case 'noTimesFound': case 'notEnoughPrayers': case 'implausible': return t('webUnreadable')
    case 'too_many_requests': return t('webTooMany')
    case 'scan_expired': return t('webExpired')
    case 'offline': return t('requestOffline')
    default: return t('requestFailed')
  }
}

// matchExisting: getathan.com first checks whether a directory mosque already uses this
// website, and answers {existing: [...]} instead of making a copy (see
// server/getathan.com/api/_lib/webscan/existing.php). "Read anyway" skips the check.
async function scanWebsite(ignoreExisting = false) {
  const p = place.value
  if (!p) return
  web.value.busy = true
  web.value.error = ''
  web.value.unreadable = false
  try {
    const d = await apiPost('/api/website-scan?action=scan', {
      url: web.value.url.trim(),
      lat: p.lat,
      lng: p.lng,
      timeZone: p.timezone || '',
      name: web.value.name.trim(),
      matchExisting: !ignoreExisting,
    })
    if (!ignoreExisting && Array.isArray(d.existing) && d.existing.length) {
      web.value.existing = d.existing
      // After a redirect the server read the page too; keep it for "read anyway".
      web.value.pendingScan = Array.isArray(d.readings) && d.readings.length ? d : null
      return
    }
    web.value.existing = []
    if (d.error || !Array.isArray(d.readings) || d.readings.length === 0) throw new Error(d.error || 'noTimesFound')
    web.value.scan = d
    web.value.pick = d.readings[0].index
  } catch (e) {
    web.value.error = webErrorText(e.message)
    web.value.unreadable = ['noTimesFound', 'notEnoughPrayers', 'implausible'].includes(e.message)
  } finally {
    web.value.busy = false
  }
}

async function confirmWebsite() {
  web.value.busy = true
  try {
    const d = await apiPost('/api/website-scan?action=confirm', {
      scanId: web.value.scan.scanId,
      reading: web.value.pick,
      name: web.value.name.trim(),
    })
    if (d.error || !d.prayerUrl) throw new Error(d.error || 'failed')
    await select({ id: d.id, name: d.name, prayerUrl: d.prayerUrl })
    web.value = emptyWeb()
    mode.value = 'search'
  } catch (e) {
    if (e.message === 'scan_expired') web.value.scan = null
    web.value.error = webErrorText(e.message)
    emit('toast', web.value.error, 'bad')
  } finally {
    web.value.busy = false
  }
}

async function useExisting(m) {
  await select({ id: m.id, name: m.name, prayerUrl: m.prayerUrl })
  web.value = emptyWeb()
  mode.value = 'search'
}

function readAnyway() {
  const d = web.value.pendingScan
  web.value.existing = []
  web.value.pendingScan = null
  if (d) {
    web.value.scan = d
    web.value.pick = d.readings[0].index
  } else {
    scanWebsite(true)
  }
}

/** The ways out when the mosque is not listed, under the search box. */
const ALTS = [
  { key: 'website', title: 'altWebsite', sub: 'altWebsiteSub', open: () => openWebsite() },
  { key: 'calc', title: 'altCalc', sub: 'altCalcSub', open: () => openCalc() },
  { key: 'request', title: 'altRequest', sub: 'altRequestSub', open: () => openRequest() },
]

// ---- request a mosque --------------------------------------------------------

const req = ref({ mosqueName: '', website: '', city: '', contact: '' })
const sending = ref(false)
const requestSent = ref(false)
const canSend = computed(() =>
  req.value.mosqueName.trim().length > 1 || req.value.website.trim().length > 3)

function openRequest() {
  if (!req.value.mosqueName) req.value.mosqueName = query.value.trim()
  mode.value = 'request'
}

async function sendRequest() {
  sending.value = true
  try {
    // The place picked for calculated times, when there is one: the website check
    // compares the mosque's page with times calculated for that spot.
    const at = place.value ? { lat: place.value.lat, lng: place.value.lng } : {}
    await apiPost('/api/mosque-request', { ...req.value, ...at, lang: lang.value })
    requestSent.value = true
  } catch (e) {
    const msg = e.message === 'offline' ? t('requestOffline')
      : e.message === 'too_many_requests' ? t('requestTooSoon')
      : e.message === 'invalid_website' ? t('requestBadWebsite')
      : t('requestFailed')
    emit('toast', msg, 'bad')
  } finally {
    sending.value = false
  }
}

// ---- surviving a reload -------------------------------------------------------
//
// Same reasoning as App.vue's wizard step: a phone reloads the page for reasons nobody
// chose, and landing back on the mosque search mid-way through typing a city or a
// request loses what was entered. Saved per tab and per pairing token, and dropped the
// moment a choice is actually made.
const DRAFT_KEY = `mosqueStepDraft:${token}`

function saveDraft() {
  if (mode.value === 'search') { clearDraft(); return }
  const draft = {
    mode: mode.value,
    placeQuery: placeQuery.value,
    place: place.value,
    method: method.value,
    hanafi: hanafi.value,
    iqamahMode: iqamahMode.value,
    offsets: offsets.value,
    fixedTimes: fixedTimes.value,
    req: req.value,
    requestSent: requestSent.value,
    web: { name: web.value.name, url: web.value.url },
  }
  try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)) } catch (e) {}
}
function clearDraft() {
  try { sessionStorage.removeItem(DRAFT_KEY) } catch (e) {}
}
/** True when a draft was put back, so the display's saved settings do not overwrite it. */
function restoreDraft() {
  let d = null
  try { d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null') } catch (e) {}
  if (!d || !['calc', 'request', 'website'].includes(d.mode)) return false
  mode.value = d.mode
  if (typeof d.placeQuery === 'string') placeQuery.value = d.placeQuery
  if (d.place && typeof d.place.lat === 'number') place.value = d.place
  if (METHODS.some((m) => m.id === d.method)) method.value = d.method
  hanafi.value = !!d.hanafi
  iqamahMode.value = d.iqamahMode === 'fixed' ? 'fixed' : 'offsets'
  if (Array.isArray(d.offsets) && d.offsets.length === 5) offsets.value = d.offsets
  if (Array.isArray(d.fixedTimes) && d.fixedTimes.length === 5) fixedTimes.value = d.fixedTimes
  if (d.req && typeof d.req === 'object') req.value = { ...req.value, ...d.req }
  requestSent.value = !!d.requestSent
  if (d.web && typeof d.web === 'object') {
    web.value.name = String(d.web.name || '')
    web.value.url = String(d.web.url || '')
  }
  return true
}

const restored = restoreDraft()
watch(mode, (m) => emit('mode', m), { immediate: true })
watch(
  [mode, placeQuery, place, method, hanafi, iqamahMode, offsets, fixedTimes, req, requestSent,
   () => web.value.name, () => web.value.url],
  saveDraft,
  { deep: true }
)

onMounted(async () => {
  try {
    const d = await api('/api/mosques?q=')
    // The display answers with an empty name when it has none, so "" is the only
    // honest test for "nothing chosen yet" - never the translated "Not set" the
    // header shows, which is a label and not a value.
    const current = (d.selected || '').trim()
    calculated.value = d.calculated || null
    if (d.calculated && !restored) {
      method.value = d.calculated.method || method.value
      hanafi.value = !!d.calculated.hanafi
      iqamahMode.value = d.calculated.iqamahMode === 'fixed' ? 'fixed' : 'offsets'
      if (Array.isArray(d.calculated.iqamahOffsets) && d.calculated.iqamahOffsets.length === 5) {
        offsets.value = d.calculated.iqamahOffsets.slice()
      }
      if (Array.isArray(d.calculated.iqamahFixed) && d.calculated.iqamahFixed.length === 5) {
        fixedTimes.value = d.calculated.iqamahFixed.slice()
      }
    }
    selected.value = current || t('notSet')
    emit('selection', current)
  } catch (e) {
    selected.value = t('unknown')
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
/* The same tile SectionCard gives its own icon, so the mosque card reads as one
   of the rows below it and not as a different kind of thing. */
.ico {
  width: 36px; height: 36px; border-radius: 11px; background: var(--bg);
  display: flex; align-items: center; justify-content: center;
  flex: 0 0 auto; color: var(--accent);
}
.ico :deep(svg) { width: 20px; height: 20px; display: block; }
.txt { display: flex; flex-direction: column; gap: 2px; }
.t { font-size: var(--text-body); font-weight: 600; }
.sum { font-size: var(--text-subhead); color: var(--muted); }

.body { border-top: 1px solid var(--line); }
.search-row { padding: 12px 18px; }
.search {
  width: 100%; height: 44px; border-radius: 10px; border: 1.5px solid var(--line);
  background: var(--bg); color: var(--ink); padding: 0 14px; outline: none;
}
.search:focus { border-color: var(--accent); }

.hint { padding: 4px 18px 14px; font-size: var(--text-subhead); color: var(--muted); }

.mosque { padding: 12px 18px; border-top: 1px solid var(--line); cursor: pointer; }
.mosque:active { background: var(--bg); }
.mosque.busy { opacity: .5; pointer-events: none; }
.mn { font-size: var(--text-body); }
.mp { font-size: var(--text-subhead); color: var(--muted); margin-top: 2px; }

/* Not-listed alternatives: a small titled list under the search box, one row each. */
.alts {
  margin: 0 18px 14px; border: 1px solid var(--line); border-radius: 14px; overflow: hidden;
}
.alts-t {
  padding: 10px 14px 8px; font-size: var(--text-subhead); font-weight: 600; color: var(--muted);
  background: var(--bg);
}
.alt {
  display: flex; align-items: center; gap: 12px; width: 100%; cursor: pointer;
  text-align: start; background: var(--card); border: 0; border-top: 1px solid var(--line);
  padding: 12px 14px; color: var(--ink); font: inherit;
}
.alt:active { background: var(--bg); }
.alt-txt { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.alt-t { font-size: var(--text-body); font-weight: 600; color: var(--accent); }
.alt-s { font-size: var(--text-subhead); color: var(--muted); }
.alt-go { flex: 0 0 auto; font-size: 24px; line-height: 1; color: var(--muted); }

/* Sub-panels. */
.panel-head { display: flex; align-items: center; gap: 12px; padding: 12px 18px 0; }
.panel-t { font-weight: 600; }
.link {
  background: none; border: 0; padding: 0; cursor: pointer;
  color: var(--accent); font-weight: 600;
}
.form { padding: 12px 18px 18px; display: flex; flex-direction: column; gap: 14px; }
.chosen {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  background: var(--bg); border: 1px solid var(--line); border-radius: 12px; padding: 10px 14px;
}
.field { display: flex; flex-direction: column; gap: 6px; }
.lbl { font-size: var(--text-subhead); font-weight: 600; }
select {
  height: 44px; border-radius: 10px; border: 1.5px solid var(--line);
  background: var(--bg); color: var(--ink); padding: 0 12px;
}
.seg { display: flex; border: 1.5px solid var(--line); border-radius: 10px; overflow: hidden; }
.seg button {
  flex: 1; height: 40px; border: 0; background: var(--bg); cursor: pointer; color: var(--ink);
}
.seg button.on { background: var(--accent); color: #fff; font-weight: 600; }
.iq-grid {
  border: 1px solid var(--line); border-radius: 12px; overflow: hidden; margin-top: 4px;
}
.iq-row {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 8px 14px; background: var(--bg);
}
.iq-row + .iq-row { border-top: 1px solid var(--line); }
.iq-name { font-size: var(--text-body); }
.iq-val { display: flex; align-items: center; gap: 8px; }
.step {
  width: 40px; height: 40px; border-radius: 10px; flex: 0 0 auto;
  border: 1.5px solid var(--line); background: var(--card); color: var(--accent);
  font-size: 22px; font-weight: 600; line-height: 1; cursor: pointer;
  display: flex; align-items: center; justify-content: center; padding: 0;
  touch-action: manipulation;
}
.step:active { border-color: var(--accent); }
.step:disabled { opacity: .35; }
/* The number box with the browser's own tiny spinners hidden: the steppers beside it
   replace them, and two sets of arrows read as two different controls. */
.iq-input::-webkit-outer-spin-button,
.iq-input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.iq-input[type=number] { -moz-appearance: textfield; appearance: textfield; }
.iq-input {
  width: 56px; height: 40px; border-radius: 10px; border: 1.5px solid var(--line);
  background: var(--card); color: var(--ink); padding: 0 10px; text-align: center;
}
.iq-time { width: 150px; }
.iq-input:focus { border-color: var(--accent); outline: none; }
.iq-unit { font-size: var(--text-subhead); color: var(--muted); }
.primary {
  height: 48px; border: 0; border-radius: 12px; cursor: pointer;
  background: var(--accent); color: #fff; font-weight: 600;
}
.primary:disabled { opacity: .5; }
.thanks { font-size: var(--text-body); }
.secondary {
  height: 44px; border-radius: 12px; cursor: pointer; font-weight: 600;
  background: var(--bg); color: var(--accent); border: 1.5px solid var(--line);
}
.warn { font-size: var(--text-subhead); color: #c0392b; }
.picks { border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
.picks:empty { display: none; }
.pick { padding: 10px 14px; cursor: pointer; background: var(--bg); }
.pick + .pick { border-top: 1px solid var(--line); }
.reading {
  border: 1.5px solid var(--line); border-radius: 12px; padding: 10px 14px; cursor: pointer;
  background: var(--bg);
}
.reading.on { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.times { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: var(--text-subhead); }
.times th { text-align: start; color: var(--muted); font-weight: 600; padding: 2px 0; }
.times td { padding: 3px 0; }
</style>
