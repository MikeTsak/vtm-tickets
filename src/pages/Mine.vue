<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'

const { t, date, money } = useI18n()
const orders = ref([])
const loading = ref(true)

onMounted(async () => {
  try { orders.value = (await api('/api/tickets/mine')).orders } finally { loading.value = false }
})
</script>

<template>
  <section class="px-4 md:px-10 lg:px-20 py-12 md:py-16">
    <div class="max-w-[800px] mx-auto">
      <h1 class="text-3xl md:text-4xl font-black uppercase tracking-tight">{{ t('mine.title') }}</h1>
      <div v-if="loading" class="mt-8 text-text-muted"><i class="fa-solid fa-spinner fa-spin"></i></div>
      <p v-else-if="!orders.length" class="mt-8 att-card p-8 text-center text-text-muted">{{ t('mine.empty') }}</p>
      <div v-else class="mt-8 grid gap-4">
        <RouterLink v-for="o in orders" :key="o.token" :to="`/order/${o.token}`" class="att-card p-5 flex items-center gap-4 hover:border-primary transition-colors">
          <i class="fa-solid fa-ticket text-2xl text-gold"></i>
          <div class="flex-1 min-w-0">
            <p class="font-bold">{{ o.event.title }}</p>
            <p class="text-sm text-gray-500">{{ date(o.event.starts_at) }} &middot; {{ o.tickets.length }} &times; &middot; {{ money(o.total_cents) }}</p>
          </div>
          <span class="text-xs font-bold uppercase tracking-[0.2em] text-primary">{{ t('mine.open') }}<i class="fa-solid fa-arrow-right ml-2"></i></span>
        </RouterLink>
      </div>
    </div>
  </section>
</template>
