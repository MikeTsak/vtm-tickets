<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { api, apiUrl, ApiError, session } from '../api'
import { useI18n } from '../composables/useI18n'
import { useSeo } from '../composables/useSeo'

const { t, money, parts, short } = useI18n()
useSeo({ title: 'Athens Through Time', description: 'Athens Through Time tickets', path: '/admin', noindex: true })
const tab = ref('night')
const data = ref({ events: [], calendar_events: [], smtp_ready: false, payments_ready: false, viva_env: null })
const selected = ref(null) // ticket event id
const orders = ref([])
const onlyNoReceipt = ref(false)
const msg = ref('')
const say = (m) => { msg.value = m; setTimeout(() => { if (msg.value === m) msg.value = '' }, 3500) }
const fail = (e) => say(e instanceof ApiError ? e.message : String(e))

const toInput = (iso) => {
  if (!iso) return ''
  const d = new Date(iso); const z = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`
}
const toIso = (v) => (v ? new Date(v).toISOString() : null)
const cents = (eur) => Math.round(Number(String(eur).replace(',', '.')) * 100)
const isPast = (ev) => new Date(ev.starts_at) < new Date(Date.now() - 12 * 3600e3)

async function load() {
  const o = await api('/api/admin/tickets/overview')
  for (const ev of o.events) {
    for (const k of ['ends_at', 'sales_open_at', 'sales_close_at']) ev[`${k}_in`] = toInput(ev[k])
    ev.published = !!ev.published
    for (const ty of ev.types) { ty.price_eur = (ty.price_cents / 100).toFixed(2); ty.active = !!ty.active }
    ev.newType = { name: '', price_eur: '', capacity: '' }
  }
  data.value = o
  if (!selected.value || !o.events.some((e) => e.id === selected.value)) {
    // the night that matters most: the next one, else the latest played
    const up = [...o.events].filter((e) => !isPast(e)).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))
    selected.value = (up[0] || o.events[0])?.id ?? null
  }
}
const night = computed(() => data.value.events.find((e) => e.id === selected.value) || null)
const nightsByDate = computed(() => [...data.value.events].sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at)))

async function loadOrders() {
  if (!selected.value) { orders.value = []; return }
  orders.value = (await api(`/api/admin/tickets/events/${selected.value}/orders`)).orders
}
watch(selected, () => loadOrders().catch(fail))
onMounted(() => load().then(loadOrders).catch(fail))

const guests = computed(() => orders.value
  .filter((o) => !onlyNoReceipt.value || (o.status === 'paid' && !o.receipt_ref))
  .sort((a, b) => (a.status === 'paid' ? 0 : 1) - (b.status === 'paid' ? 0 : 1) || a.name.localeCompare(b.name)))

const saveReceipt = (o) => api(`/api/admin/tickets/orders/${o.id}`, { method: 'PATCH', body: { receipt_ref: o.receipt_ref } })
  .then(() => { say(t('admin.saved')); return load() }).catch(fail)
const resend = (o) => api(`/api/admin/tickets/orders/${o.id}/resend`, { method: 'POST' }).then(() => { say(t('admin.resent')); return loadOrders() }).catch(fail)
async function refund(o) {
  if (!confirm(t('admin.refundConfirm', { id: o.id }))) return
  try { await api(`/api/admin/tickets/orders/${o.id}`, { method: 'PATCH', body: { status: 'refunded' } }); await Promise.all([load(), loadOrders(), loadLedger()]) } catch (e) { fail(e) }
}

// ---- ledger: every purchase across all nights
const ledger = ref([])
const q = ref('')
const filter = ref('all')
let qTimer = null
async function loadLedger() {
  const params = new URLSearchParams()
  if (q.value.trim()) params.set('q', q.value.trim())
  if (filter.value !== 'all') params.set('status', filter.value)
  ledger.value = (await api(`/api/admin/tickets/orders?${params}`)).orders
}
watch(tab, (v) => { if (v === 'ledger') loadLedger().catch(fail) })
watch(filter, () => loadLedger().catch(fail))
watch(q, () => { clearTimeout(qTimer); qTimer = setTimeout(() => loadLedger().catch(fail), 300) })
const ledgerTotal = computed(() => ledger.value.filter((o) => o.status === 'paid').reduce((a, o) => a + o.total_cents, 0))

// ---- setup
const picked = ref('')
async function createEvent() {
  try { const r = await api('/api/admin/tickets/events', { method: 'POST', body: { event_id: Number(picked.value) } }); picked.value = ''; await load(); selected.value = r.id } catch (e) { fail(e) }
}
async function saveEvent(ev) {
  try {
    await api(`/api/admin/tickets/events/${ev.id}`, {
      method: 'PATCH',
      body: {
        location: ev.location, location_url: ev.location_url, partner: ev.partner, attendance: ev.attendance === '' ? null : ev.attendance,
        max_per_order: ev.max_per_order, published: ev.published,
        ends_at: toIso(ev.ends_at_in), sales_open_at: toIso(ev.sales_open_at_in), sales_close_at: toIso(ev.sales_close_at_in),
      },
    })
    say(t('admin.saved')); await load()
  } catch (e) { fail(e) }
}
async function saveType(ty) {
  try {
    await api(`/api/admin/tickets/types/${ty.id}`, { method: 'PATCH', body: { name: ty.name, price_cents: cents(ty.price_eur), capacity: ty.capacity === '' ? null : ty.capacity, active: ty.active } })
    say(t('admin.saved'))
  } catch (e) { fail(e) }
}
async function addType(ev) {
  const n = ev.newType
  try {
    await api(`/api/admin/tickets/events/${ev.id}/types`, { method: 'POST', body: { name: n.name, price_cents: cents(n.price_eur || 0), capacity: n.capacity === '' ? null : n.capacity, sort_order: ev.types.length } })
    await load()
  } catch (e) { fail(e) }
}

// ---- door
const code = ref('')
const verdict = ref(null)
const video = ref(null)
const scanning = ref(false)
const hasDetector = typeof window !== 'undefined' && 'BarcodeDetector' in window
let stream = null
let stop = false
async function check(c) {
  try { verdict.value = await api('/api/admin/tickets/checkin', { method: 'POST', body: { code: c } }) } catch (e) { fail(e) }
}
const submitCode = async () => { await check(code.value); code.value = '' }
async function startScan() {
  scanning.value = true; stop = false
  stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
  video.value.srcObject = stream
  await video.value.play()
  const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
  let last = ''
  const tick = async () => {
    if (stop) return
    try {
      const [hit] = await detector.detect(video.value)
      if (hit && hit.rawValue !== last) { last = hit.rawValue; await check(hit.rawValue); setTimeout(() => { last = '' }, 3000) }
    } catch { /* a frame without a code */ }
    setTimeout(tick, 250)
  }
  tick()
}
function stopScan() { stop = true; scanning.value = false; stream?.getTracks().forEach((x) => x.stop()) }
onBeforeUnmount(stopScan)
const verdictTone = { ok: 'border-lamp text-lamp', already: 'border-dim text-ink', unknown: 'border-velvet text-velvet', void: 'border-velvet text-velvet' }

// ---- attendance: every active character, one tap for present / absent
const people = ref([])
const peopleBusy = ref(false)
const peopleFilter = ref('all') // all | present | absent | unmarked
const peopleQ = ref('')
async function loadPeople() {
  if (!night.value) { people.value = []; return }
  peopleBusy.value = true
  try { people.value = (await api(`/api/admin/tickets/attendance/${night.value.event_id}`)).characters } catch (e) { fail(e) } finally { peopleBusy.value = false }
}
watch([tab, selected], () => { if (tab.value === 'people') loadPeople() })
// a second tap on the same mark clears it back to "not marked"
async function mark(c, present) {
  const next = c.present === present ? null : present
  const was = c.present
  c.present = next // instant: the grid is meant to be tapped through quickly
  try { await api(`/api/admin/tickets/attendance/${night.value.event_id}`, { method: 'PUT', body: { character_id: c.id, present: next } }) } catch (e) { c.present = was; fail(e) }
}
async function markAll(present) {
  const ids = shownPeople.value.map((c) => c.id)
  const before = new Map(people.value.map((c) => [c.id, c.present]))
  people.value.forEach((c) => { if (ids.includes(c.id)) c.present = present })
  try { await api(`/api/admin/tickets/attendance/${night.value.event_id}`, { method: 'PUT', body: { ids, present } }) } catch (e) { people.value.forEach((c) => { c.present = before.get(c.id) }); fail(e) }
}
const shownPeople = computed(() => people.value.filter((c) => {
  if (peopleQ.value && !`${c.name} ${c.clan}`.toLowerCase().includes(peopleQ.value.toLowerCase())) return false
  if (peopleFilter.value === 'present') return c.present === true
  if (peopleFilter.value === 'absent') return c.present === false
  if (peopleFilter.value === 'unmarked') return c.present === null
  return true
}))
const countOf = (v) => people.value.filter((c) => c.present === v).length
const initials = (n) => String(n || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()

// ---- test email
const mailTo = ref(session.user?.email || '')
const mailBusy = ref(false)
const mailResult = ref('')
async function sendTest() {
  mailBusy.value = true; mailResult.value = ''
  try { await api('/api/admin/tickets/test-email', { method: 'POST', body: { to: mailTo.value } }); mailResult.value = t('admin.mailOk') } catch (e) { mailResult.value = e.message } finally { mailBusy.value = false }
}

const TABS = ['night', 'people', 'ledger', 'setup', 'door', 'mail']
</script>

<template>
  <div class="mx-auto max-w-6xl px-5 py-8">
    <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
      <h1 class="text-2xl font-black">{{ t('admin.title') }}</h1>
      <nav class="flex flex-wrap gap-1 text-sm" role="tablist">
        <button v-for="k in TABS" :key="k" role="tab" :aria-selected="tab === k" class="px-3 py-1.5" :class="tab === k ? 'bg-lamp font-bold text-night' : 'text-dim hover:text-ink'" @click="tab = k">{{ t(`admin.tabs.${k}`) }}</button>
      </nav>
      <span v-if="msg" class="ml-auto text-sm text-lamp" role="status">{{ msg }}</span>
    </div>

    <!-- the nights, by date -->
    <div v-if="tab === 'night' || tab === 'setup' || tab === 'people'" class="mt-8 flex gap-1 overflow-x-auto pb-2">
      <button v-for="ev in nightsByDate" :key="ev.id" class="shrink-0 border px-4 py-2 text-left" :class="ev.id === selected ? 'border-lamp' : 'border-line hover:border-dim'" @click="selected = ev.id">
        <span class="block text-xl font-black tabular-nums" :class="isPast(ev) ? 'text-dim' : 'text-lamp'">{{ parts(ev.starts_at).day }} {{ parts(ev.starts_at).month }}</span>
        <span class="block max-w-[11rem] truncate text-xs text-dim">{{ ev.title }}</span>
        <span class="block text-[10px] uppercase tracking-widest" :class="ev.published ? 'text-ink/60' : 'text-velvet'">{{ isPast(ev) ? t('admin.past') : ev.published ? t('admin.published') : t('admin.draft') }}</span>
      </button>
    </div>

    <!-- PEOPLE: attendance -->
    <section v-if="tab === 'people' && night" class="mt-8">
      <h2 class="font-letter text-3xl">{{ night.title }}</h2>
      <p class="mt-1 text-dim">{{ parts(night.starts_at).weekday }} {{ short(night.starts_at) }}</p>
      <p class="mt-5 text-3xl font-black sm:text-4xl">
        <span class="tabular-nums text-lamp">{{ countOf(true) }}</span> {{ t('admin.present') }}
        <span class="text-dim">·</span> <span class="tabular-nums">{{ countOf(false) }}</span> {{ t('admin.absent') }}
        <span class="text-dim">·</span> <span class="tabular-nums text-dim">{{ countOf(null) }}</span> <span class="text-xl text-dim">{{ t('admin.unmarked') }}</span>
      </p>
      <div class="mt-6 flex flex-wrap items-end gap-4">
        <input v-model="peopleQ" class="field max-w-xs" :placeholder="t('admin.findPerson')" />
        <div class="flex flex-wrap gap-1 text-sm">
          <button v-for="f in ['all', 'present', 'absent', 'unmarked']" :key="f" class="px-3 py-1.5" :class="peopleFilter === f ? 'border border-lamp text-lamp' : 'border border-line text-dim hover:text-ink'" @click="peopleFilter = f">{{ t(`admin.pfilters.${f}`) }}</button>
        </div>
        <span class="ml-auto flex gap-2 text-sm">
          <button class="btn-line" @click="markAll(true)">{{ t('admin.allPresent') }}</button>
          <button class="btn-line" @click="markAll(false)">{{ t('admin.allAbsent') }}</button>
        </span>
      </div>
      <p v-if="peopleBusy" class="mt-8 text-dim"><i class="fa-solid fa-circle-notch fa-spin"></i></p>
      <ul v-else class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <li v-for="c in shownPeople" :key="c.id" class="card border bg-panel" :class="c.present === true ? 'border-lamp' : c.present === false ? 'border-velvet/60 absent' : 'border-line'">
          <div class="relative aspect-[4/5] overflow-hidden bg-night">
            <img v-if="c.photo" :src="c.photo" alt="" loading="lazy" class="h-full w-full object-cover" referrerpolicy="no-referrer" @error="c.photo = null" />
            <span v-else class="grid h-full w-full place-items-center font-letter text-5xl text-dim">{{ initials(c.name) }}</span>
            <span v-if="c.present !== null" class="absolute right-2 top-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest" :class="c.present ? 'bg-lamp text-night' : 'bg-velvet text-white'">{{ c.present ? t('admin.present') : t('admin.absent') }}</span>
          </div>
          <div class="p-3">
            <p class="truncate font-bold">{{ c.name }}</p>
            <p class="truncate text-xs text-dim">{{ c.clan }}<template v-if="c.status !== 'active'"> · <span class="text-velvet">{{ t(`admin.cstatus.${c.status}`) }}</span></template></p>
            <div class="mt-3 grid grid-cols-2 gap-2 text-xs font-bold">
              <button class="py-2" :class="c.present === true ? 'bg-lamp text-night' : 'border border-line hover:border-lamp hover:text-lamp'" @click="mark(c, true)">{{ t('admin.btnPresent') }}</button>
              <button class="py-2" :class="c.present === false ? 'bg-velvet text-white' : 'border border-line hover:border-velvet hover:text-velvet'" @click="mark(c, false)">{{ t('admin.btnAbsent') }}</button>
            </div>
          </div>
        </li>
      </ul>
    </section>

    <!-- NIGHT: the guest list -->
    <section v-if="tab === 'night' && night" class="mt-8">
      <h2 class="font-letter text-3xl">{{ night.title }}</h2>
      <p class="mt-1 text-dim">{{ parts(night.starts_at).weekday }} {{ short(night.starts_at) }}, {{ parts(night.starts_at).time }}<template v-if="night.location"> · {{ night.location }}</template><template v-if="night.partner"> · {{ t('home.with', { partner: night.partner }) }}</template></p>
      <p class="mt-6 text-3xl font-black leading-snug sm:text-4xl">
        <span class="tabular-nums text-lamp">{{ night.seats_sold }}</span> {{ t('admin.seats') }}
        <span class="text-dim">·</span> <span class="tabular-nums">{{ night.checked_in }}</span> {{ t('admin.inside') }}
        <span class="text-dim">·</span> <span class="tabular-nums">{{ money(night.revenue_cents) }}</span> {{ t('admin.revenue') }}
        <template v-if="night.needs_receipt"><span class="text-dim">·</span> <button class="tabular-nums text-velvet underline decoration-1 underline-offset-4" @click="onlyNoReceipt = true">{{ night.needs_receipt }} {{ t('admin.noReceipt') }}</button></template>
        <template v-if="night.attendance != null || night.marked_present"><span class="text-dim">·</span> <span class="tabular-nums">{{ night.attendance ?? night.marked_present }}</span> <span class="text-xl text-dim">{{ t('admin.attendanceManual') }}</span></template>
      </p>
      <p class="mt-4 max-w-3xl text-sm text-dim">{{ t('admin.receiptHow') }}</p>

      <div class="mt-8 flex flex-wrap items-center gap-4">
        <h3 class="fact">{{ t('admin.guestList') }}</h3>
        <label class="flex items-center gap-2 text-sm text-dim"><input v-model="onlyNoReceipt" type="checkbox" class="accent-[#d1243a]" />{{ t('admin.onlyNoReceipt') }}</label>
        <a :href="apiUrl(`/api/admin/tickets/events/${night.id}/orders.csv`)" class="btn-line ml-auto"><i class="fa-solid fa-file-csv"></i>{{ t('admin.csv') }}</a>
      </div>
      <p v-if="!guests.length" class="mt-6 text-dim">{{ t('admin.noOrders') }}</p>
      <div v-else class="mt-3 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <tbody>
            <tr v-for="o in guests" :key="o.id" class="border-t border-line align-top" :class="{ 'opacity-50': o.status !== 'paid' }">
              <td class="py-3 pr-4">
                <span class="font-bold">{{ o.name }}</span><span v-if="o.character_name" class="font-letter italic text-velvet"> · {{ o.character_name }}</span><br />
                <span class="text-dim">{{ o.email }}<template v-if="o.phone"> · {{ o.phone }}</template></span>
              </td>
              <td class="py-3 pr-4 whitespace-nowrap">{{ o.items }}<br /><span class="text-dim">#{{ o.id }} · {{ t(`admin.status.${o.status}`) }}</span></td>
              <td class="py-3 pr-4 whitespace-nowrap tabular-nums">{{ money(o.total_cents) }}<br /><span class="text-dim">{{ o.checked_in }}/{{ o.seats }} {{ t('admin.inside') }}</span></td>
              <td class="py-3 pr-4">
                <input v-if="o.status === 'paid'" v-model="o.receipt_ref" class="w-36 border bg-transparent px-2 py-1.5 text-sm" :class="o.receipt_ref ? 'border-line' : 'border-velvet'" :placeholder="t('admin.receipt')" :aria-label="t('admin.receipt')" @change="saveReceipt(o)" />
              </td>
              <td class="py-3 whitespace-nowrap text-right">
                <span class="mr-3 text-xs" :class="o.emailed_at ? 'text-dim' : 'text-velvet'">{{ o.emailed_at ? t('admin.mailed') : t('admin.notMailed') }}</span>
                <button v-if="o.status === 'paid'" class="mr-3 text-dim hover:text-lamp" :title="t('admin.resend')" :aria-label="t('admin.resend')" @click="resend(o)"><i class="fa-solid fa-envelope"></i></button>
                <button v-if="o.status === 'paid'" class="text-dim hover:text-velvet" :title="t('admin.refund')" :aria-label="t('admin.refund')" @click="refund(o)"><i class="fa-solid fa-rotate-left"></i></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- LEDGER: every purchase -->
    <section v-if="tab === 'ledger'" class="mt-8">
      <div class="flex flex-wrap items-end gap-4">
        <input v-model="q" class="field max-w-sm" :placeholder="t('admin.search')" />
        <div class="flex flex-wrap gap-1 text-sm">
          <button v-for="f in ['all', 'paid', 'no_receipt', 'pending', 'refunded']" :key="f" class="px-3 py-1.5" :class="filter === f ? 'border border-lamp text-lamp' : 'border border-line text-dim hover:text-ink'" @click="filter = f">{{ t(`admin.filters.${f}`) }}</button>
        </div>
        <span class="ml-auto text-2xl font-black tabular-nums">{{ money(ledgerTotal) }}</span>
      </div>
      <p v-if="!ledger.length" class="mt-6 text-dim">{{ t('admin.noOrders') }}</p>
      <div v-else class="mt-4 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <tbody>
            <tr v-for="o in ledger" :key="o.id" class="border-t border-line align-top">
              <td class="py-2.5 pr-4 whitespace-nowrap tabular-nums text-dim">#{{ o.id }}<br />{{ o.paid_at ? short(o.paid_at) : short(o.created_at) }}</td>
              <td class="py-2.5 pr-4"><span class="font-bold">{{ o.name }}</span><span v-if="o.character_name" class="font-letter italic text-velvet"> · {{ o.character_name }}</span><br /><span class="text-dim">{{ o.email }}</span></td>
              <td class="py-2.5 pr-4">{{ o.event_title }}<br /><span class="text-dim">{{ short(o.event_date) }} · {{ o.items }}</span></td>
              <td class="py-2.5 pr-4 whitespace-nowrap tabular-nums">{{ money(o.total_cents) }}<br /><span :class="o.status === 'paid' ? 'text-lamp' : 'text-dim'">{{ t(`admin.status.${o.status}`) }}</span></td>
              <td class="py-2.5 whitespace-nowrap"><span v-if="o.receipt_ref">{{ o.receipt_ref }}</span><span v-else-if="o.status === 'paid'" class="text-velvet">{{ t('admin.noReceipt') }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- SETUP -->
    <section v-if="tab === 'setup'" class="mt-8 grid gap-12 lg:grid-cols-[1fr_320px]">
      <div v-if="night">
        <h2 class="font-letter text-3xl">{{ night.title }}</h2>
        <div class="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          <label><span class="fact">{{ t('admin.location') }}</span><input v-model="night.location" class="field" /></label>
          <label><span class="fact">{{ t('admin.locationUrl') }}</span><input v-model="night.location_url" class="field" placeholder="https://maps.app.goo.gl/..." /></label>
          <label><span class="fact">{{ t('admin.partner') }}</span><input v-model="night.partner" class="field" placeholder="Cerebral Productions" /></label>
          <label><span class="fact">{{ t('admin.attendance') }}</span><input v-model="night.attendance" type="number" min="0" class="field" /></label>
          <label><span class="fact">{{ t('admin.salesOpen') }}</span><input v-model="night.sales_open_at_in" type="datetime-local" class="field" /></label>
          <label><span class="fact">{{ t('admin.salesClose') }}</span><input v-model="night.sales_close_at_in" type="datetime-local" class="field" /></label>
          <label><span class="fact">{{ t('admin.endsAt') }}</span><input v-model="night.ends_at_in" type="datetime-local" class="field" /></label>
          <label><span class="fact">{{ t('admin.maxPerOrder') }}</span><input v-model.number="night.max_per_order" type="number" min="1" max="50" class="field" /></label>
        </div>
        <div class="mt-6 flex items-center gap-6">
          <label class="flex items-center gap-2"><input v-model="night.published" type="checkbox" class="h-4 w-4 accent-[#e2a54a]" />{{ t('admin.published') }}</label>
          <button class="btn" @click="saveEvent(night)">{{ t('admin.save') }}</button>
        </div>

        <h3 class="fact mt-12">{{ t('admin.types') }}</h3>
        <div v-for="ty in night.types" :key="ty.id" class="mt-3 grid items-end gap-3 sm:grid-cols-[1fr_100px_150px_auto_auto]">
          <input v-model="ty.name" class="field" :aria-label="t('admin.typeName')" />
          <input v-model="ty.price_eur" class="field tabular-nums" inputmode="decimal" :aria-label="t('admin.typePrice')" />
          <input v-model="ty.capacity" type="number" min="0" class="field" :placeholder="t('admin.typeCap')" :aria-label="t('admin.typeCap')" />
          <label class="flex items-center gap-2 text-sm text-dim"><input v-model="ty.active" type="checkbox" class="accent-[#e2a54a]" />{{ t('admin.active') }}</label>
          <button class="btn-line" @click="saveType(ty)">{{ t('admin.save') }}</button>
        </div>
        <div class="mt-5 grid items-end gap-3 border-t border-line pt-5 sm:grid-cols-[1fr_100px_150px_auto]">
          <input v-model="night.newType.name" class="field" :placeholder="t('admin.typeName')" />
          <input v-model="night.newType.price_eur" class="field" inputmode="decimal" :placeholder="t('admin.typePrice')" />
          <input v-model="night.newType.capacity" type="number" min="0" class="field" :placeholder="t('admin.typeCap')" />
          <button class="btn-line" :disabled="!night.newType.name" @click="addType(night)"><i class="fa-solid fa-plus"></i>{{ t('admin.typeAdd') }}</button>
        </div>
      </div>

      <aside>
        <h3 class="fact">{{ t('admin.setupNew') }}</h3>
        <p class="mt-2 text-sm text-dim">{{ t('admin.setupAuto') }}</p>
        <p v-if="!data.calendar_events.length" class="mt-4 text-sm text-dim">{{ t('admin.noCalendar') }}</p>
        <template v-else>
          <select v-model="picked" class="field mt-4">
            <option value="">{{ t('admin.choose') }}</option>
            <option v-for="c in data.calendar_events" :key="c.id" :value="c.id">{{ short(c.date) }} {{ c.title }}</option>
          </select>
          <button class="btn-line mt-3" :disabled="!picked" @click="createEvent">{{ t('admin.create') }}</button>
        </template>
      </aside>
    </section>

    <!-- DOOR -->
    <section v-if="tab === 'door'" class="mt-8 max-w-xl">
      <h2 class="fact">{{ t('admin.doorTitle') }}</h2>
      <form class="mt-4 flex gap-3" @submit.prevent="submitCode">
        <input v-model="code" class="field font-mono text-2xl uppercase tracking-[0.25em]" :placeholder="t('admin.code')" maxlength="14" autocapitalize="characters" autocomplete="off" />
        <button class="btn" :disabled="!code">{{ t('admin.check') }}</button>
      </form>
      <div class="mt-5">
        <button v-if="hasDetector && !scanning" class="btn-line" @click="startScan"><i class="fa-solid fa-camera"></i>{{ t('admin.scan') }}</button>
        <button v-else-if="scanning" class="btn-line" @click="stopScan"><i class="fa-solid fa-stop"></i>{{ t('admin.stop') }}</button>
        <p v-else class="text-sm text-dim">{{ t('admin.noCamera') }}</p>
        <video v-show="scanning" ref="video" class="mt-4 w-full border border-line" playsinline muted></video>
      </div>
      <div v-if="verdict" class="mt-6 border-l-4 py-4 pl-5" :class="verdictTone[verdict.result]" role="status">
        <p class="text-5xl font-black">{{ t(`admin.result.${verdict.result}`) }}</p>
        <p v-if="verdict.name" class="mt-2 text-lg text-ink">{{ verdict.name }} · {{ verdict.type }}</p>
      </div>
    </section>

    <!-- EMAIL -->
    <section v-if="tab === 'mail'" class="mt-8 max-w-xl">
      <h2 class="fact">{{ t('admin.health') }}</h2>
      <p class="mt-3" :class="data.smtp_ready ? 'text-ink' : 'text-velvet'"><i class="fa-solid mr-2" :class="data.smtp_ready ? 'fa-check text-lamp' : 'fa-xmark'"></i>{{ data.smtp_ready ? t('admin.smtpOk') : t('admin.smtpNo') }}</p>
      <p class="mt-1" :class="data.payments_ready ? 'text-ink' : 'text-velvet'"><i class="fa-solid mr-2" :class="data.payments_ready ? 'fa-check text-lamp' : 'fa-xmark'"></i>{{ data.payments_ready ? t('admin.payOk', { env: data.viva_env }) : t('admin.payNo') }}</p>

      <h2 class="fact mt-10">{{ t('admin.mailTitle') }}</h2>
      <p class="mt-2 text-sm text-dim">{{ t('admin.mailText') }}</p>
      <form class="mt-4 flex gap-3" @submit.prevent="sendTest">
        <input v-model="mailTo" type="email" class="field" :placeholder="t('admin.mailTo')" required />
        <button class="btn shrink-0" :disabled="mailBusy || !mailTo"><i v-if="mailBusy" class="fa-solid fa-circle-notch fa-spin"></i>{{ t('admin.mailSend') }}</button>
      </form>
      <p v-if="mailResult" class="mt-3 text-sm" role="status">{{ mailResult }}</p>
    </section>
  </div>
</template>

<style scoped>
.absent img { filter: grayscale(1) brightness(.5); }
.card { transition: border-color .15s; }
</style>
