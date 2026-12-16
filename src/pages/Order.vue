<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { api, ApiError } from '../api'
import { useI18n } from '../composables/useI18n'
import { useSeo } from '../composables/useSeo'
import { icsUrl } from '../utils-calendar'

// /order/:token (the link in the email) and /return (where Viva sends the buyer back)
const props = defineProps({ token: String, fromPayment: Boolean })
const { t, money, parts } = useI18n()
useSeo({ title: 'Athens Through Time', description: 'Athens Through Time tickets', path: '/order', noindex: true })
const route = useRoute()

const order = ref(null)
const missing = ref(false)
const checking = ref(true)
const txn = String(route.query.t || '')
const token = props.token || localStorage.getItem('att_order_token') || ''
let timer = null
let tries = 0

// Viva's redirect proves nothing by itself: the server asks Viva whether this transaction paid this order.
async function load() {
  if (!token) { missing.value = true; checking.value = false; return }
  try {
    const confirming = (props.fromPayment || txn) && order.value?.status !== 'paid'
    order.value = confirming
      ? await api(`/api/tickets/orders/${token}/confirm`, { method: 'POST', body: { t: txn } })
      : await api(`/api/tickets/orders/${token}`)
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) missing.value = true
  }
  checking.value = false
  if (order.value?.status === 'pending' && ++tries < 15) timer = setTimeout(load, 4000) // the webhook can land a moment later
}
onMounted(load)
onBeforeUnmount(() => clearTimeout(timer))

const again = () => { tries = 0; checking.value = true; load() }
const print = () => window.print()
// the ticket leans toward the pointer, as if held up to a lamp
const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
function tilt(e) {
  if (still || e.pointerType !== 'mouse') return
  const r = e.currentTarget.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5
  e.currentTarget.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`
}
const untilt = (e) => { e.currentTarget.style.transform = '' }
const p = computed(() => (order.value ? parts(order.value.event.starts_at) : null))
const head = computed(() => {
  const s = order.value?.status
  if (s === 'paid') return { title: t('order.paid'), text: order.value.emailed ? t('order.paidText', { email: order.value.email }) : t('order.paidNoMail'), tone: 'text-lamp' }
  if (s === 'refunded') return { title: t('order.refunded'), text: t('order.refundedText'), tone: 'text-dim' }
  if (s === 'expired') return { title: t('order.expired'), text: t('order.expiredText'), tone: 'text-velvet' }
  return { title: t('order.pending'), text: t('order.pendingText'), tone: 'text-ink' }
})
</script>

<template>
  <div class="mx-auto max-w-4xl px-5 py-12">
    <p v-if="checking" class="py-20 text-dim"><i class="fa-solid fa-circle-notch fa-spin mr-2"></i>{{ t('order.checking') }}</p>
    <div v-else-if="missing || !order" class="py-20">
      <p class="text-lg text-dim">{{ t('order.notFound') }}</p>
      <RouterLink to="/" class="btn mt-6">{{ t('nav.nights') }}</RouterLink>
    </div>

    <template v-else>
      <h1 class="text-5xl font-black sm:text-7xl" :class="head.tone">{{ head.title }}</h1>
      <p class="mt-4 max-w-xl text-lg text-dim">{{ head.text }}</p>
      <div class="no-print mt-5 flex flex-wrap gap-3">
        <button v-if="order.status === 'pending'" class="btn-line" @click="again"><i class="fa-solid fa-rotate"></i>{{ t('order.again') }}</button>
        <RouterLink v-if="order.status === 'expired'" to="/" class="btn">{{ t('order.newOrder') }}</RouterLink>
        <a v-if="order.status === 'paid'" :href="order.calendar_url" target="_blank" rel="noopener" class="btn"><i class="fa-brands fa-google"></i>{{ t('order.calendar') }}</a>
        <a v-if="order.status === 'paid' && order.event.id" :href="icsUrl(order.event.id)" class="btn-line"><i class="fa-regular fa-calendar-plus"></i>{{ t('order.calendarIcs') }}</a>
        <button v-if="order.status === 'paid'" class="btn-line" @click="print"><i class="fa-solid fa-print"></i>{{ t('order.print') }}</button>
      </div>

      <section class="mt-12 grid gap-8 rule pt-8 sm:grid-cols-[auto_1fr]">
        <p class="leading-none"><span class="text-6xl font-black tabular-nums text-lamp">{{ p.day }}</span> <span class="text-2xl font-black uppercase">{{ p.month }}</span><br /><span class="text-sm text-dim">{{ p.weekday }}, {{ p.time }}</span></p>
        <div>
          <p class="font-letter text-2xl">{{ order.event.title }}</p>
          <p v-if="order.event.location" class="mt-1">{{ order.event.location }}
            <a v-if="order.event.location_url" :href="order.event.location_url" target="_blank" rel="noopener" class="no-print ml-2 text-sm text-lamp hover:underline">{{ t('event.map') }}</a></p>
          <dl class="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
            <template v-for="i in order.items" :key="i.name"><dt class="text-dim">{{ i.qty }} &times; {{ i.name }}</dt><dd class="tabular-nums">{{ money(i.qty * i.unit_price_cents) }}</dd></template>
            <dt class="text-dim">{{ t('order.total') }}</dt><dd class="font-bold tabular-nums">{{ money(order.total_cents) }}</dd>
            <template v-if="order.receipt_ref"><dt class="text-dim">{{ t('order.receipt') }}</dt><dd>{{ order.receipt_ref }}</dd></template>
          </dl>
        </div>
      </section>

      <section v-if="order.status === 'paid'" class="mt-12">
        <p class="fact">{{ t('order.show') }}</p>
        <div class="mt-6 grid gap-6 sm:grid-cols-2">
          <figure v-for="(k, i) in order.tickets" :key="k.code" class="stub bg-panel" :class="{ 'opacity-40': k.checked_in }" @pointermove="tilt" @pointerleave="untilt">
            <div class="relative h-28 overflow-hidden">
              <img :src="`/img/prop-${(i % 4) + 1}.webp`" alt="" class="h-full w-full object-cover" style="filter: brightness(.55) saturate(1.2)" />
              <p class="absolute bottom-2 left-4 font-letter text-lg leading-tight">{{ order.event.title }}</p>
              <p class="absolute right-4 top-2 text-right leading-none"><span class="text-3xl font-black text-lamp">{{ p.day }}</span><br /><span class="text-xs font-bold uppercase">{{ p.month }} {{ p.time }}</span></p>
            </div>
            <div class="perf" aria-hidden="true"></div>
            <div class="flex items-center gap-5 p-5">
              <img :src="k.qr" :alt="`QR ${k.code}`" class="w-32 bg-white p-2 sm:w-36" />
              <figcaption>
                <span class="block font-mono text-lg tracking-[0.2em]">{{ k.code }}</span>
                <span class="text-sm text-dim">{{ k.type }}<template v-if="k.checked_in"> · <span class="text-velvet">{{ t('order.used') }}</span></template></span>
                <span v-if="order.event.location" class="mt-2 block text-sm">{{ order.event.location }}</span>
              </figcaption>
            </div>
          </figure>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.stub { border: 1px solid theme('colors.line'); transition: transform .25s ease-out; box-shadow: 0 24px 50px -24px rgba(0, 0, 0, .9); }
.perf { height: 0; border-top: 2px dashed theme('colors.line'); position: relative; }
.perf::before, .perf::after { content: ''; position: absolute; top: -11px; width: 20px; height: 20px; border-radius: 50%; background: theme('colors.night'); border: 1px solid theme('colors.line'); }
.perf::before { left: -11px; } .perf::after { right: -11px; }
@media print { .stub { transform: none !important; box-shadow: none; break-inside: avoid; } }
</style>
