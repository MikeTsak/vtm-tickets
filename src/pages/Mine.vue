<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'
import { useSeo } from '../composables/useSeo'

const { t, date, money } = useI18n()
useSeo({ title: 'Athens Through Time', description: 'Athens Through Time tickets', path: '/mine', noindex: true })
const orders = ref([])
const loading = ref(true)

onMounted(async () => {
  try { orders.value = (await api('/api/tickets/mine')).orders } finally { loading.value = false }
})
</script>

<template>
  <section class="px-4 md:px-10 lg:px-20 py-12 md:py-16">
    <div class="max-w-[800px] mx-auto">
      <h1 class="text-3xl md:text-4xl font-black tracking-tight">{{ t('mine.title') }}</h1>
      <div v-if="loading" class="mt-8 text-dim"><i class="fa-solid fa-spinner fa-spin"></i></div>
      <p v-else-if="!orders.length" class="mt-8 att-card p-8 text-center text-dim">{{ t('mine.empty') }}</p>
      <div v-else class="mt-8 grid gap-4">
        <RouterLink v-for="o in orders" :key="o.token" :to="`/order/${o.token}`" class="att-card p-5 flex items-center gap-4 hover:border-lamp transition-colors">
          <i class="fa-solid fa-ticket text-2xl text-lamp"></i>
          <div class="flex-1 min-w-0">
            <p class="font-bold">{{ o.event.title }}</p>
            <p class="text-sm text-dim">{{ date(o.event.starts_at) }} &middot; {{ o.tickets.length }} &times; &middot; {{ money(o.total_cents) }}</p>
          </div>
          <span class="text-xs font-bold uppercase tracking-[0.2em] text-lamp">{{ t('mine.open') }}<i class="fa-solid fa-arrow-right ml-2"></i></span>
        </RouterLink>
      </div>
    </div>
  </section>
</template>
