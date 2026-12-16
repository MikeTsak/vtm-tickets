<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { api, ApiError } from '../api'
import { useI18n } from '../composables/useI18n'

// Used for /order/:token (the link in the email) and /return (where Viva sends the buyer back)
const props = defineProps({ token: String, fromPayment: Boolean })
const { t, date, money } = useI18n()
const route = useRoute()

const order = ref(null)
const missing = ref(false)
const checking = ref(true)
const txn = String(route.query.t || '')
let timer = null
let tries = 0

const token = props.token || localStorage.getItem('att_order_token') || ''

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
  // the webhook can land a moment after the buyer: look again for about a minute
  if (order.value?.status === 'pending' && ++tries < 15) timer = setTimeout(load, 4000)
}

onMounted(load)
onBeforeUnmount(() => clearTimeout(timer))

const print = () => window.print()
const again = () => { tries = 0; checking.value = true; load() }
const head = computed(() => {
  const s = order.value?.status
  if (s === 'paid') return { icon: 'fa-circle-check text-gold', title: t('order.paidTitle'), text: t('order.paidText', { email: order.value.email }) }
  if (s === 'refunded') return { icon: 'fa-rotate-left text-text-muted', title: t('order.refundedTitle'), text: t('order.refundedText') }
  if (s === 'expired') return { icon: 'fa-clock text-primary', title: t('order.expiredTitle'), text: t('order.expiredText') }
  return { icon: 'fa-hourglass-half text-gold', title: t('order.pendingTitle'), text: t('order.pendingText') }
})
</script>

<template>
  <section class="px-4 md:px-10 lg:px-20 py-12 md:py-16">
    <div class="max-w-[800px] mx-auto">
      <div v-if="checking" class="att-card p-10 text-center text-text-muted"><i class="fa-solid fa-spinner fa-spin mr-2"></i>{{ t('order.checking') }}</div>
      <div v-else-if="missing || !order" class="att-card p-10 text-center">
        <i class="fa-solid fa-ticket text-3xl text-text-muted"></i>
        <p class="mt-4 text-gray-400">{{ t('order.notFound') }}</p>
        <RouterLink to="/" class="att-btn mt-6">{{ t('nav.events') }}</RouterLink>
      </div>

      <template v-else>
        <div class="text-center">
          <i class="fa-solid text-5xl" :class="head.icon"></i>
          <h1 class="mt-5 text-3xl md:text-4xl font-black uppercase tracking-tight">{{ head.title }}</h1>
          <p class="mt-3 text-gray-400 leading-relaxed">{{ head.text }}</p>
          <button v-if="order.status === 'pending'" class="att-btn-ghost mt-5" @click="again"><i class="fa-solid fa-rotate"></i>{{ t('order.pendingAgain') }}</button>
          <RouterLink v-if="order.status === 'expired'" :to="'/'" class="att-btn mt-5">{{ t('order.again') }}</RouterLink>
        </div>

        <div class="mt-10 att-card p-6 space-y-4">
          <h2 class="text-xl font-bold">{{ order.event.title }}</h2>
          <ul class="space-y-2 text-sm text-gray-300">
            <li><i class="fa-regular fa-calendar w-6 text-gold"></i>{{ date(order.event.starts_at) }}</li>
            <li v-if="order.event.location"><i class="fa-solid fa-location-dot w-6 text-gold"></i>{{ order.event.location }}</li>
          </ul>
          <ul class="border-t border-[#39282a] pt-4 space-y-1 text-sm">
            <li v-for="i in order.items" :key="i.name" class="flex justify-between"><span>{{ i.qty }} x {{ i.name }}</span><span>{{ money(i.qty * i.unit_price_cents) }}</span></li>
            <li class="flex justify-between font-bold pt-2"><span>{{ t('order.total') }}</span><span>{{ money(order.total_cents) }}</span></li>
            <li v-if="order.receipt_ref" class="flex justify-between text-gray-500"><span>{{ t('order.receipt') }}</span><span>{{ order.receipt_ref }}</span></li>
          </ul>
          <a v-if="order.status === 'paid'" :href="order.calendar_url" target="_blank" rel="noopener" class="att-btn-ghost"><i class="fa-brands fa-google"></i>{{ t('order.calendar') }}</a>
        </div>

        <template v-if="order.status === 'paid'">
          <h2 class="mt-10 att-label text-primary">{{ t('order.tickets') }}</h2>
          <p class="mt-1 text-sm text-gray-500">{{ t('order.show') }}</p>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div v-for="k in order.tickets" :key="k.code" class="att-card p-5 text-center" :class="{ 'opacity-50': k.checked_in }">
              <p class="font-bold">{{ k.type }}</p>
              <img :src="k.qr" :alt="`QR ${k.code}`" class="mx-auto mt-3 h-44 w-44 rounded bg-white p-2" />
              <p class="mt-3 font-mono tracking-[0.3em] text-sm">{{ k.code }}</p>
              <p v-if="k.checked_in" class="mt-2 text-xs font-bold uppercase tracking-[0.2em] text-primary">{{ t('order.checkedIn') }}</p>
            </div>
          </div>
          <button class="att-btn-ghost mt-8 print:hidden" @click="print"><i class="fa-solid fa-print"></i>{{ t('order.print') }}</button>
        </template>
      </template>
    </div>
  </section>
</template>
