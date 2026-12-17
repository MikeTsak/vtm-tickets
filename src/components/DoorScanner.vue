<script setup>
// The door: point the phone at a ticket's QR, the verdict fills the screen, the next scan is ready.
// Decoding is done here with jsQR (the browser's BarcodeDetector is missing on iPhone, Firefox and desktop
// Chrome on Windows), so it works on any phone with a camera. Typing the 12-character code is the fallback.
import { ref, onBeforeUnmount, watch } from 'vue'
import jsQR from 'jsqr'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'

const props = defineProps({ night: { type: Object, default: null } }) // a ticket_events row from the overview
const emit = defineEmits(['scanned'])
const { t } = useI18n()

const video = ref(null)
const canvas = ref(null)
const running = ref(false)
const camError = ref('')
const code = ref('')
const verdict = ref(null)
const history = ref([])
const busy = ref(false)
let stream = null
let timer = 0
let lastCode = ''
let lastAt = 0
let holdUntil = 0
let audio = null

// a short tone per verdict: high for in, low double for refused, so the door can be run by ear
function beep(kind) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)()
    const tones = kind === 'ok' ? [[880, 0.12]] : kind === 'already' ? [[440, 0.12], [440, 0.12]] : [[220, 0.2], [180, 0.25]]
    let at = audio.currentTime
    for (const [f, d] of tones) {
      const o = audio.createOscillator(); const g = audio.createGain()
      o.frequency.value = f; o.connect(g); g.connect(audio.destination)
      g.gain.setValueAtTime(0.2, at); g.gain.exponentialRampToValueAtTime(0.001, at + d)
      o.start(at); o.stop(at + d); at += d + 0.05
    }
  } catch { /* no audio: the colour still says it */ }
  navigator.vibrate?.(kind === 'ok' ? 80 : [120, 60, 120])
}

async function check(raw) {
  if (busy.value) return
  busy.value = true
  try {
    const r = await api('/api/admin/tickets/checkin', { method: 'POST', body: { code: raw, ticket_event_id: props.night?.id } })
    verdict.value = r
    beep(r.result)
    history.value = [{ ...r, at: Date.now() }, ...history.value].slice(0, 8)
    emit('scanned')
  } catch (e) {
    verdict.value = { result: 'error', message: e.message }
    beep('unknown')
  } finally { busy.value = false }
}

// Android Chrome has the platform's own QR reader (fast, uses the phone's camera pipeline); jsQR covers the rest.
const native = typeof window !== 'undefined' && 'BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null

function accept(data) {
  const now = Date.now()
  // the same ticket held in view is one scan, not a stream of "already inside"
  if (data !== lastCode || now - lastAt > 4000) { lastCode = data; lastAt = now; holdUntil = now + 1200; check(data) }
}

async function tick() {
  const v = video.value
  if (!running.value || !v) return
  if (v.readyState >= 2 && Date.now() > holdUntil && !busy.value) {
    if (native) {
      try { const [hit] = await native.detect(v); if (hit?.rawValue) accept(hit.rawValue) } catch { /* a frame without a code */ }
      timer = setTimeout(tick, 90)
      return
    }
    // a small frame is enough for a QR held up close, and keeps old phones fast
    const w = 480; const h = Math.round((v.videoHeight / v.videoWidth) * w) || 360
    const c = canvas.value; c.width = w; c.height = h
    const ctx = c.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(v, 0, 0, w, h)
    const hit = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' })
    if (hit?.data) accept(hit.data)
  }
  timer = setTimeout(tick, 110)
}

async function start() {
  camError.value = ''
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false })
    video.value.srcObject = stream
    await video.value.play()
    running.value = true
    audio ||= new (window.AudioContext || window.webkitAudioContext)() // unlocked by this tap
    tick()
  } catch (e) {
    camError.value = e?.name === 'NotAllowedError' ? t('admin.camDenied') : t('admin.camMissing')
  }
}
function stop() {
  running.value = false
  clearTimeout(timer)
  stream?.getTracks().forEach((x) => x.stop())
  stream = null
}
onBeforeUnmount(stop)
watch(() => props.night?.id, () => { verdict.value = null })

const submitCode = async () => { const c = code.value; code.value = ''; if (c) await check(c) }
const tone = {
  ok: 'border-lamp bg-lamp/15 text-lamp',
  already: 'border-ink/40 bg-ink/10 text-ink',
  wrong_night: 'border-velvet bg-velvet/15 text-velvet',
  unknown: 'border-velvet bg-velvet/15 text-velvet',
  void: 'border-velvet bg-velvet/15 text-velvet',
  error: 'border-velvet bg-velvet/15 text-velvet',
}
const hm = (ms) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
</script>

<template>
  <!-- phone: counter, verdict, camera, code, history (the verdict must be in view while aiming); desktop: two columns -->
  <div class="grid gap-5 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-x-10">
    <p v-if="night" class="text-5xl font-black tabular-nums sm:text-6xl lg:col-start-1 lg:row-start-1">
      <span class="text-lamp">{{ night.checked_in }}</span><span class="text-dim"> / {{ night.seats_sold }}</span>
      <span class="ml-2 text-lg font-normal text-dim">{{ t('admin.inside') }}</span>
    </p>

    <!-- the verdict: big, coloured, readable across a table -->
    <div class="lg:col-start-2 lg:row-span-2 lg:row-start-1">
      <div v-if="verdict" class="border-l-8 px-5 py-4 sm:px-6 sm:py-6" :class="tone[verdict.result]" role="status" aria-live="assertive">
        <p class="text-4xl font-black leading-tight sm:text-6xl">{{ verdict.result === 'error' ? verdict.message : t(`admin.result.${verdict.result}`) }}</p>
        <p v-if="verdict.name" class="mt-2 text-xl text-ink sm:text-2xl">{{ verdict.name }}</p>
        <p v-if="verdict.type" class="text-base text-dim sm:text-lg">{{ verdict.type }}<template v-if="verdict.party > 1"> · {{ t('admin.partyOf', { n: verdict.party_in, m: verdict.party }) }}</template></p>
        <p v-if="verdict.result === 'already' && verdict.at" class="mt-1 text-sm text-dim">{{ t('admin.cameAt') }} {{ hm(verdict.at) }}</p>
      </div>
      <p v-else class="border-l-8 border-line px-5 py-4 text-lg text-dim sm:px-6 sm:py-6">{{ t('admin.doorWaiting') }}</p>

      <ul v-if="history.length" class="mt-6 hidden divide-y divide-line/60 text-sm lg:block">
        <li v-for="h in history" :key="h.at" class="flex items-baseline gap-3 py-2">
          <span class="w-20 shrink-0 tabular-nums text-dim">{{ hm(h.at) }}</span>
          <span class="font-mono">{{ h.code }}</span>
          <span class="flex-1 truncate">{{ h.name }}</span>
          <span :class="h.result === 'ok' ? 'text-lamp' : h.result === 'already' ? 'text-dim' : 'text-velvet'">{{ t(`admin.result.${h.result}`) }}</span>
        </li>
      </ul>
    </div>

    <div class="lg:col-start-1 lg:row-start-2">
      <div class="relative aspect-[4/3] w-full overflow-hidden border border-line bg-black sm:aspect-square">
        <video ref="video" class="absolute inset-0 h-full w-full object-cover" playsinline muted></video>
        <canvas ref="canvas" class="hidden"></canvas>
        <!-- the frame to aim into -->
        <div v-if="running" class="pointer-events-none absolute inset-[18%] border-2 border-lamp/80"></div>
        <button v-if="!running" class="btn absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" @click="start"><i class="fa-solid fa-camera"></i>{{ t('admin.scan') }}</button>
      </div>
      <button v-if="running" class="btn-line mt-3 w-full" @click="stop"><i class="fa-solid fa-stop"></i>{{ t('admin.stop') }}</button>
      <p v-if="camError" class="mt-3 text-sm text-velvet" role="alert">{{ camError }}</p>

      <form class="mt-5 flex gap-3" @submit.prevent="submitCode">
        <input v-model="code" class="field min-w-0 font-mono text-xl uppercase tracking-[0.2em]" :placeholder="t('admin.code')" maxlength="14" autocapitalize="characters" autocomplete="off" />
        <button class="btn shrink-0" :disabled="!code || busy">{{ t('admin.check') }}</button>
      </form>

      <ul v-if="history.length" class="mt-6 divide-y divide-line/60 text-sm lg:hidden">
        <li v-for="h in history" :key="h.at" class="flex items-baseline gap-2 py-2">
          <span class="w-16 shrink-0 tabular-nums text-dim">{{ hm(h.at) }}</span>
          <span class="flex-1 truncate">{{ h.name }}</span>
          <span :class="h.result === 'ok' ? 'text-lamp' : h.result === 'already' ? 'text-dim' : 'text-velvet'">{{ t(`admin.result.${h.result}`) }}</span>
        </li>
      </ul>
    </div>
  </div>
</template>
