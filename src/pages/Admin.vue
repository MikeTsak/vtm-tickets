<script setup>
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue'
import { api, apiUrl, ApiError } from '../api'
import { useI18n } from '../composables/useI18n'

const { t, money } = useI18n()
const tab = ref('events')
const overview = ref({ events: [], calendar_events: [] })
const picked = ref('')
const msg = ref('')
const open = ref(null) // ticket event id whose orders are shown
const orders = ref([])
const newType = reactive({})

const say = (m) => { msg.value = m; setTimeout(() => { if (msg.value === m) msg.value = '' }, 3000) }
const fail = (e) => say(e instanceof ApiError ? e.message : String(e))

// datetime-local <-> ISO, in the browser's own (Athens) clock
const toInput = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}
const toIso = (v) => (v ? new Date(v).toISOString() : null)

async function load() {
  const o = await api('/api/admin/tickets/overview')
  for (const ev of o.events) {
    for (const k of ['ends_at', 'sales_open_at', 'sales_close_at']) ev[`${k}_in`] = toInput(ev[k])
    ev.published = !!ev.published
    for (const ty of ev.types) { ty.price_eur = (ty.price_cents / 100).toFixed(2); ty.active = !!ty.active }
    newType[ev.id] ||= { name: '', price_eur: '', capacity: '' }
  }
  overview.value = o
}
onMounted(() => load().catch(fail))

async function createEvent() {
  try { await api('/api/admin/tickets/events', { method: 'POST', body: { event_id: Number(picked.value) } }); picked.value = ''; await load() } catch (e) { fail(e) }
}

async function saveEvent(ev) {
  try {
    await api(`/api/admin/tickets/events/${ev.id}`, {
      method: 'PATCH',
      body: {
        location: ev.location, location_url: ev.location_url, max_per_order: ev.max_per_order, published: ev.published,
        ends_at: toIso(ev.ends_at_in), sales_open_at: toIso(ev.sales_open_at_in), sales_close_at: toIso(ev.sales_close_at_in),
      },
    })
    say(t('admin.saved'))
  } catch (e) { fail(e) }
}

const cents = (eur) => Math.round(Number(String(eur).replace(',', '.')) * 100)

async function saveType(ty) {
  try {
    await api(`/api/admin/tickets/types/${ty.id}`, {
      method: 'PATCH',
      body: { name: ty.name, price_cents: cents(ty.price_eur), capacity: ty.capacity === '' ? null : ty.capacity, active: ty.active },
    })
    say(t('admin.saved'))
  } catch (e) { fail(e) }
}

async function addType(ev) {
  const n = newType[ev.id]
  try {
    await api(`/api/admin/tickets/events/${ev.id}/types`, {
      method: 'POST', body: { name: n.name, price_cents: cents(n.price_eur || 0), capacity: n.capacity === '' ? null : n.capacity, sort_order: ev.types.length },
    })
    newType[ev.id] = { name: '', price_eur: '', capacity: '' }
    await load()
  } catch (e) { fail(e) }
}

async function showOrders(ev) {
  if (open.value === ev.id) { open.value = null; return }
  open.value = ev.id
  orders.value = (await api(`/api/admin/tickets/events/${ev.id}/orders`)).orders
}
const saveReceipt = (o) => api(`/api/admin/tickets/orders/${o.id}`, { method: 'PATCH', body: { receipt_ref: o.receipt_ref } }).then(() => say(t('admin.saved'))).catch(fail)
const resend = (o) => api(`/api/admin/tickets/orders/${o.id}/resend`, { method: 'POST' }).then(() => { say(t('admin.resent')); return showOrdersAgain(o) }).catch(fail)
async function refund(o) {
  if (!confirm(t('admin.refundConfirm', { id: o.id }))) return
  try { await api(`/api/admin/tickets/orders/${o.id}`, { method: 'PATCH', body: { status: 'refunded' } }); await showOrdersAgain(o); await load() } catch (e) { fail(e) }
}
async function showOrdersAgain() {
  if (open.value) orders.value = (await api(`/api/admin/tickets/events/${open.value}/orders`)).orders
}

// ---- door ----
const code = ref('')
const verdict = ref(null)
const video = ref(null)
const scanning = ref(false)
const hasDetector = typeof window !== 'undefined' && 'BarcodeDetector' in window
let stream = null
let stopFlag = false

async function check(c) {
  try { verdict.value = await api('/api/admin/tickets/checkin', { method: 'POST', body: { code: c } }) } catch (e) { fail(e) }
}
const submitCode = async () => { await check(code.value); code.value = '' }

async function startScan() {
  scanning.value = true
  stopFlag = false
  stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
  video.value.srcObject = stream
  await video.value.play()
  const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
  let last = ''
  const tick = async () => {
    if (stopFlag) return
    try {
      const [hit] = await detector.detect(video.value)
      if (hit && hit.rawValue !== last) { last = hit.rawValue; await check(hit.rawValue); setTimeout(() => { last = '' }, 3000) }
    } catch { /* a frame without a code */ }
    setTimeout(tick, 250)
  }
  tick()
}
function stopScan() {
  stopFlag = true
  scanning.value = false
  stream?.getTracks().forEach((x) => x.stop())
}
onBeforeUnmount(stopScan)

const tone = { ok: 'border-green-600 bg-green-950 text-green-300', already: 'border-yellow-600 bg-yellow-950 text-yellow-300', unknown: 'border-primary bg-[#2a0a0d] text-red-300', void: 'border-primary bg-[#2a0a0d] text-red-300' }
const dateShort = (d) => new Date(d).toLocaleString()
</script>

<template>
  <section class="px-4 md:px-10 lg:px-20 py-12">
    <div class="max-w-[1200px] mx-auto">
      <h1 class="text-3xl md:text-4xl font-black uppercase tracking-tight">{{ t('admin.title') }}</h1>
      <div class="mt-6 flex gap-3 text-xs font-bold uppercase tracking-[0.2em]">
        <button v-for="k in ['events', 'door']" :key="k" class="rounded-lg border px-4 py-2" :class="tab === k ? 'border-primary text-primary' : 'border-[#39282a] text-text-muted hover:text-white'" @click="tab = k">{{ t(`admin.tabs.${k}`) }}</button>
        <span v-if="msg" class="ml-auto self-center text-gold normal-case tracking-normal">{{ msg }}</span>
      </div>

      <!-- EVENTS -->
      <div v-if="tab === 'events'" class="mt-8 space-y-8">
        <div class="att-card p-5">
          <p class="att-label">{{ t('admin.sell') }}</p>
          <p v-if="!overview.calendar_events.length" class="mt-3 text-sm text-gray-500">{{ t('admin.noCalendar') }}</p>
          <div v-else class="mt-3 flex flex-col sm:flex-row gap-3">
            <select v-model="picked" class="att-input flex-1">
              <option value="">{{ t('admin.choose') }}</option>
              <option v-for="c in overview.calendar_events" :key="c.id" :value="c.id">{{ c.title }} ({{ dateShort(c.date) }})</option>
            </select>
            <button class="att-btn" :disabled="!picked" @click="createEvent">{{ t('admin.create') }}</button>
          </div>
        </div>

        <article v-for="ev in overview.events" :key="ev.id" class="att-card p-6 space-y-6">
          <header class="flex flex-wrap items-center gap-4">
            <h2 class="text-xl font-bold flex-1">{{ ev.title }} <span class="text-sm font-normal text-gray-500">{{ dateShort(ev.starts_at) }}</span></h2>
            <p class="text-sm text-gray-400">{{ t('admin.stats', { sold: ev.seats_sold, inn: ev.checked_in, rev: money(ev.revenue_cents) }) }}</p>
          </header>

          <div class="grid gap-4 md:grid-cols-3">
            <label><span class="att-label">{{ t('admin.location') }}</span><input v-model="ev.location" class="att-input mt-2" /></label>
            <label><span class="att-label">{{ t('admin.locationUrl') }}</span><input v-model="ev.location_url" class="att-input mt-2" placeholder="https://maps.google.com/..." /></label>
            <label><span class="att-label">{{ t('admin.maxPerOrder') }}</span><input v-model.number="ev.max_per_order" type="number" min="1" max="50" class="att-input mt-2" /></label>
            <label><span class="att-label">{{ t('admin.endsAt') }}</span><input v-model="ev.ends_at_in" type="datetime-local" class="att-input mt-2" /></label>
            <label><span class="att-label">{{ t('admin.salesOpen') }}</span><input v-model="ev.sales_open_at_in" type="datetime-local" class="att-input mt-2" /></label>
            <label><span class="att-label">{{ t('admin.salesClose') }}</span><input v-model="ev.sales_close_at_in" type="datetime-local" class="att-input mt-2" /></label>
          </div>
          <div class="flex items-center gap-6">
            <label class="flex items-center gap-2 text-sm"><input v-model="ev.published" type="checkbox" class="h-4 w-4 accent-[#d41121]" />{{ t('admin.published') }}</label>
            <button class="att-btn" @click="saveEvent(ev)">{{ t('admin.save') }}</button>
          </div>

          <div>
            <p class="att-label">{{ t('admin.types') }}</p>
            <div class="mt-3 space-y-2">
              <div v-for="ty in ev.types" :key="ty.id" class="grid gap-2 sm:grid-cols-[1fr_120px_140px_auto_auto] items-center">
                <input v-model="ty.name" class="att-input" :aria-label="t('admin.typeName')" />
                <input v-model="ty.price_eur" class="att-input" inputmode="decimal" :aria-label="t('admin.typePrice')" />
                <input v-model="ty.capacity" type="number" min="0" class="att-input" :placeholder="'∞'" :aria-label="t('admin.typeCap')" />
                <label class="flex items-center gap-2 text-sm"><input v-model="ty.active" type="checkbox" class="h-4 w-4 accent-[#d41121]" />{{ t('admin.active') }}</label>
                <button class="att-btn-ghost" @click="saveType(ty)">{{ t('admin.save') }}</button>
              </div>
              <div class="grid gap-2 sm:grid-cols-[1fr_120px_140px_auto] items-center pt-2 border-t border-[#39282a]">
                <input v-model="newType[ev.id].name" class="att-input" :placeholder="t('admin.typeName')" />
                <input v-model="newType[ev.id].price_eur" class="att-input" inputmode="decimal" :placeholder="t('admin.typePrice')" />
                <input v-model="newType[ev.id].capacity" type="number" min="0" class="att-input" :placeholder="t('admin.typeCap')" />
                <button class="att-btn-ghost" :disabled="!newType[ev.id].name" @click="addType(ev)"><i class="fa-solid fa-plus"></i>{{ t('admin.typeAdd') }}</button>
              </div>
            </div>
          </div>

          <div>
            <div class="flex flex-wrap gap-3">
              <button class="att-btn-ghost" @click="showOrders(ev)"><i class="fa-solid fa-list"></i>{{ t('admin.orders') }}</button>
              <a :href="apiUrl(`/api/admin/tickets/events/${ev.id}/orders.csv`)" target="_blank" rel="noopener" class="att-btn-ghost"><i class="fa-solid fa-file-csv"></i>{{ t('admin.csv') }}</a>
            </div>
            <div v-if="open === ev.id" class="mt-4 overflow-x-auto">
              <table class="w-full text-sm text-left">
                <thead class="att-label"><tr><th class="py-2 pr-3">#</th><th class="pr-3">&nbsp;</th><th class="pr-3">Name / Email</th><th class="pr-3">&nbsp;</th><th class="pr-3">&euro;</th><th class="pr-3">{{ t('admin.receipt') }}</th><th></th></tr></thead>
                <tbody>
                  <tr v-for="o in orders" :key="o.id" class="border-t border-[#39282a] align-top">
                    <td class="py-2 pr-3">{{ o.id }}</td>
                    <td class="pr-3"><span class="text-xs font-bold uppercase tracking-[0.15em]" :class="o.status === 'paid' ? 'text-gold' : 'text-text-muted'">{{ t(`admin.status.${o.status}`) }}</span></td>
                    <td class="pr-3"><b>{{ o.name }}</b><br /><span class="text-gray-500">{{ o.email }}<template v-if="o.phone"> &middot; {{ o.phone }}</template></span></td>
                    <td class="pr-3 text-gray-400">{{ o.items }}<br /><span class="text-xs">{{ o.checked_in }}/{{ o.seats }} &middot; {{ o.emailed_at ? t('admin.emailed') : t('admin.notEmailed') }}</span></td>
                    <td class="pr-3 whitespace-nowrap">{{ money(o.total_cents) }}</td>
                    <td class="pr-3"><input v-model="o.receipt_ref" class="att-input !py-1.5 !text-xs w-36" @change="saveReceipt(o)" /></td>
                    <td class="whitespace-nowrap space-x-2">
                      <button v-if="o.status === 'paid'" class="text-gold hover:text-white" :title="t('admin.resend')" @click="resend(o)"><i class="fa-solid fa-envelope"></i></button>
                      <button v-if="o.status === 'paid'" class="text-primary hover:text-white" :title="t('admin.refund')" @click="refund(o)"><i class="fa-solid fa-rotate-left"></i></button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </article>
      </div>

      <!-- DOOR -->
      <div v-else class="mt-8 max-w-xl space-y-6">
        <h2 class="att-label text-primary">{{ t('admin.doorTitle') }}</h2>
        <form class="flex gap-3" @submit.prevent="submitCode">
          <input v-model="code" class="att-input font-mono uppercase tracking-[0.3em]" :placeholder="t('admin.code')" maxlength="14" autocapitalize="characters" autocomplete="off" />
          <button class="att-btn" :disabled="!code">{{ t('admin.check') }}</button>
        </form>
        <div>
          <button v-if="hasDetector && !scanning" class="att-btn-ghost" @click="startScan"><i class="fa-solid fa-camera"></i>{{ t('admin.scan') }}</button>
          <button v-else-if="scanning" class="att-btn-ghost" @click="stopScan"><i class="fa-solid fa-stop"></i>{{ t('admin.stop') }}</button>
          <p v-else class="text-sm text-gray-500">{{ t('admin.noCamera') }}</p>
          <video v-show="scanning" ref="video" class="mt-4 w-full rounded-xl border border-[#39282a]" playsinline muted></video>
        </div>
        <div v-if="verdict" class="rounded-xl border-2 p-6 text-center" :class="tone[verdict.result]" role="status">
          <p class="text-xl font-black uppercase tracking-tight">{{ t(`admin.result.${verdict.result}`) }}</p>
          <p v-if="verdict.name" class="mt-2">{{ verdict.name }} &middot; {{ verdict.type }}</p>
        </div>
      </div>
    </div>
  </section>
</template>
