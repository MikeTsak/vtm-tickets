<script setup>
import { ref, computed, onMounted } from 'vue'
import { api, session } from '../api'
import { useI18n } from '../composables/useI18n'

const { t, date, money } = useI18n()
const events = ref([])
const loading = ref(true)
const failed = ref(false)

onMounted(async () => {
  try { events.value = (await api('/api/tickets/events')).events } catch { failed.value = true } finally { loading.value = false }
})

const cheapest = (ev) => {
  const open = ev.types.filter((x) => x.left !== 0)
  return open.length ? Math.min(...open.map((x) => x.price_cents)) : null
}
const totalLeft = (ev) => (ev.types.some((x) => x.left === null) ? null : ev.types.reduce((a, x) => a + x.left, 0))

// one label per card: what the buyer should know before clicking
const state = (ev) => {
  if (!ev.opened) return { text: t('home.soon', { date: date(ev.sales_open_at) }), tone: 'text-gold', can: false }
  if (!ev.not_closed) return { text: t('home.closed'), tone: 'text-text-muted', can: false }
  const left = totalLeft(ev)
  if (left === 0) return { text: t('home.soldOut'), tone: 'text-primary', can: false }
  if (left !== null && left <= 10) return { text: t('home.left', { n: left }), tone: 'text-gold', can: true }
  return { text: '', tone: '', can: true }
}
const showTip = computed(() => session.loaded && !session.user)
</script>

<template>
  <section class="px-4 md:px-10 lg:px-20 py-14 md:py-20">
    <div class="max-w-[1100px] mx-auto">
      <p class="att-label text-primary">{{ t('home.kicker') }}</p>
      <h1 class="mt-3 text-4xl md:text-6xl font-black uppercase tracking-tight">{{ t('home.title') }}</h1>
      <p class="mt-5 max-w-2xl text-gray-400 leading-relaxed">{{ t('home.lead') }}</p>

      <RouterLink v-if="showTip" to="/login" class="mt-8 flex items-center gap-4 att-card px-5 py-4 text-sm text-gray-300 hover:border-primary transition-colors">
        <i class="fa-solid fa-user-shield text-gold text-lg"></i>
        <span class="flex-1">{{ t('home.loginTip') }}</span>
        <i class="fa-solid fa-arrow-right text-primary"></i>
      </RouterLink>

      <div v-if="loading" class="mt-12 text-text-muted"><i class="fa-solid fa-spinner fa-spin mr-2"></i></div>
      <p v-else-if="failed" class="mt-12 text-primary">{{ t('event.errors.network') }}</p>
      <p v-else-if="!events.length" class="mt-12 att-card p-8 text-center text-text-muted">{{ t('home.empty') }}</p>

      <div v-else class="mt-12 grid gap-6">
        <article v-for="ev in events" :key="ev.id" class="att-card p-6 md:p-8 flex flex-col md:flex-row gap-6 md:items-center">
          <div class="flex-1 min-w-0">
            <h2 class="text-2xl md:text-3xl font-bold">{{ ev.title }}</h2>
            <ul class="mt-4 space-y-2 text-sm text-gray-300">
              <li><i class="fa-regular fa-calendar w-6 text-gold"></i>{{ date(ev.starts_at) }}</li>
              <li v-if="ev.location"><i class="fa-solid fa-location-dot w-6 text-gold"></i>{{ ev.location }}</li>
            </ul>
            <p v-if="ev.description" class="mt-4 text-sm text-gray-500 leading-relaxed line-clamp-3">{{ ev.description }}</p>
          </div>
          <div class="md:text-right md:min-w-[200px] space-y-3">
            <p v-if="cheapest(ev) !== null" class="text-xl font-bold">
              {{ cheapest(ev) === 0 ? t('home.free') : t('home.from', { price: money(cheapest(ev)) }) }}
            </p>
            <p v-if="state(ev).text" class="text-xs font-bold uppercase tracking-[0.2em]" :class="state(ev).tone">{{ state(ev).text }}</p>
            <RouterLink v-if="state(ev).can" :to="`/event/${ev.id}`" class="att-btn w-full md:w-auto">{{ t('home.open') }}<i class="fa-solid fa-arrow-right"></i></RouterLink>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>
