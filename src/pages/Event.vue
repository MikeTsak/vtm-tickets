<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { api, ApiError, newKey, session } from '../api'
import { useI18n } from '../composables/useI18n'

const props = defineProps({ id: String })
const { t, locale, date, money } = useI18n()
const router = useRouter()
const route = useRoute()

const ev = ref(null)
const loading = ref(true)
const qty = reactive({})
const form = reactive({ name: '', email: '', phone: '' })
const busy = ref(false)
const error = ref('')
let key = newKey() // one key per submit attempt: a double click or a retry lands on the same order

onMounted(async () => {
  try {
    const { events } = await api('/api/tickets/events')
    ev.value = events.find((e) => String(e.id) === props.id) || null
    ev.value?.types.forEach((x) => { qty[x.id] = 0 })
  } catch { error.value = t('event.errors.network') } finally { loading.value = false }
})

// the account's email is a convenience, not a lock: they can still send the tickets elsewhere
watch(() => session.user, (u) => { if (u && !form.email) form.email = u.email || '' }, { immediate: true })
watch([qty, form], () => { key = newKey() }, { deep: true })

const max = computed(() => ev.value?.max_per_order ?? 6)
const count = computed(() => Object.values(qty).reduce((a, b) => a + b, 0))
const total = computed(() => (ev.value ? ev.value.types.reduce((a, x) => a + x.price_cents * (qty[x.id] || 0), 0) : 0))
const limit = (x) => Math.min(max.value - count.value + (qty[x.id] || 0), x.left ?? Infinity)
const step = (x, d) => {
  const next = (qty[x.id] || 0) + d
  if (next >= 0 && next <= limit(x)) qty[x.id] = next
}
const canPay = computed(() => count.value > 0 && form.name.trim().length > 1 && /\S+@\S+\.\S+/.test(form.email) && !busy.value)

async function submit() {
  error.value = ''
  if (!count.value) { error.value = t('event.choose'); return }
  busy.value = true
  try {
    const items = ev.value.types.filter((x) => qty[x.id] > 0).map((x) => ({ ticket_type_id: x.id, qty: qty[x.id] }))
    const res = await api('/api/tickets/orders', {
      method: 'POST', key,
      body: { ticket_event_id: ev.value.id, items, ...form, locale: locale.value, client_key: key },
    })
    localStorage.setItem('att_order_token', res.token) // Viva sends the buyer back without our token
    if (res.paid) { router.push(`/order/${res.token}`); return }
    location.href = res.checkout_url
  } catch (e) {
    error.value = e instanceof ApiError && e.status === 0 ? t('event.errors.network') : e.message
    key = newKey()
    busy.value = false
  }
}
</script>

<template>
  <section class="px-4 md:px-10 lg:px-20 py-12 md:py-16">
    <div class="max-w-[1000px] mx-auto">
      <RouterLink to="/" class="text-xs font-bold uppercase tracking-[0.2em] text-text-muted hover:text-white"><i class="fa-solid fa-arrow-left mr-2"></i>{{ t('event.back') }}</RouterLink>

      <div v-if="loading" class="mt-10 text-text-muted"><i class="fa-solid fa-spinner fa-spin"></i></div>
      <p v-else-if="!ev" class="mt-10 att-card p-8 text-center text-text-muted">{{ error || t('event.notFound') }}</p>

      <template v-else>
        <h1 class="mt-6 text-3xl md:text-5xl font-black uppercase tracking-tight">{{ ev.title }}</h1>
        <div class="mt-6 grid sm:grid-cols-2 gap-4">
          <div class="att-card p-5"><p class="att-label">{{ t('event.when') }}</p><p class="mt-2">{{ date(ev.starts_at) }}</p></div>
          <div v-if="ev.location" class="att-card p-5">
            <p class="att-label">{{ t('event.where') }}</p>
            <p class="mt-2">{{ ev.location }}</p>
            <a v-if="ev.location_url" :href="ev.location_url" target="_blank" rel="noopener" class="mt-1 inline-block text-sm text-gold hover:text-primary"><i class="fa-solid fa-map-location-dot mr-1"></i>{{ t('event.map') }}</a>
          </div>
        </div>
        <p v-if="ev.description" class="mt-6 text-gray-400 leading-relaxed whitespace-pre-line">{{ ev.description }}</p>

        <h2 class="mt-12 att-label text-primary">{{ t('event.pick') }}</h2>
        <div class="mt-4 att-card divide-y divide-[#39282a]">
          <div v-for="x in ev.types" :key="x.id" class="p-5 flex items-center gap-4">
            <div class="flex-1 min-w-0">
              <p class="font-bold">{{ x.name }}</p>
              <p v-if="x.description" class="text-sm text-gray-500">{{ x.description }}</p>
              <p v-if="x.left === 0" class="mt-1 text-xs font-bold uppercase tracking-[0.2em] text-primary">{{ t('event.soldOut') }}</p>
              <p v-else-if="x.left !== null && x.left <= 10" class="mt-1 text-xs font-bold uppercase tracking-[0.2em] text-gold">{{ t('event.left', { n: x.left }) }}</p>
            </div>
            <p class="font-bold whitespace-nowrap">{{ x.price_cents ? money(x.price_cents) : t('home.free') }}</p>
            <div class="flex items-center gap-3">
              <button class="h-9 w-9 rounded-lg border border-[#39282a] hover:border-primary disabled:opacity-30" :disabled="!qty[x.id]" :aria-label="'-'" @click="step(x, -1)"><i class="fa-solid fa-minus"></i></button>
              <span class="w-6 text-center font-bold">{{ qty[x.id] || 0 }}</span>
              <button class="h-9 w-9 rounded-lg border border-[#39282a] hover:border-primary disabled:opacity-30" :disabled="limit(x) <= (qty[x.id] || 0)" :aria-label="'+'" @click="step(x, 1)"><i class="fa-solid fa-plus"></i></button>
            </div>
          </div>
        </div>

        <h2 class="mt-12 att-label text-primary">{{ t('event.you') }}</h2>
        <div v-if="session.loaded && !session.user" class="mt-4 att-card p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <i class="fa-solid fa-user-shield text-gold text-xl"></i>
          <div class="flex-1"><p class="font-bold">{{ t('event.loginTitle') }}</p><p class="text-sm text-gray-500">{{ t('event.loginText') }}</p></div>
          <RouterLink :to="{ path: '/login', query: { next: route.fullPath } }" class="att-btn-ghost">{{ t('event.loginBtn') }}</RouterLink>
        </div>
        <p v-else-if="session.user" class="mt-4 text-sm text-gold"><i class="fa-solid fa-circle-check mr-2"></i>{{ t('event.signedIn') }}</p>

        <form class="mt-4 grid gap-4 sm:grid-cols-2" @submit.prevent="submit">
          <label class="block"><span class="att-label">{{ t('event.name') }}</span><input v-model="form.name" class="att-input mt-2" autocomplete="name" required maxlength="191" /></label>
          <label class="block"><span class="att-label">{{ t('event.email') }}</span><input v-model="form.email" type="email" class="att-input mt-2" autocomplete="email" required maxlength="255" /><span class="mt-1 block text-xs text-gray-500">{{ t('event.emailHint') }}</span></label>
          <label class="block sm:col-span-2"><span class="att-label">{{ t('event.phone') }}</span><input v-model="form.phone" type="tel" class="att-input mt-2" autocomplete="tel" maxlength="40" /></label>

          <div class="sm:col-span-2 att-card p-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <div class="flex-1">
              <p class="att-label">{{ t('event.total') }}</p>
              <p class="text-3xl font-black">{{ money(total) }}</p>
              <p v-if="total > 0" class="mt-1 text-xs text-gray-500">{{ t('event.holdNote') }}</p>
            </div>
            <button type="submit" class="att-btn" :disabled="!canPay">
              <i v-if="busy" class="fa-solid fa-spinner fa-spin"></i><i v-else :class="total > 0 ? 'fa-solid fa-lock' : 'fa-solid fa-check'"></i>
              {{ busy ? t('event.redirect') : total > 0 ? t('event.pay') : t('event.free') }}
            </button>
          </div>
          <p v-if="error" class="sm:col-span-2 text-sm text-primary" role="alert"><i class="fa-solid fa-triangle-exclamation mr-2"></i>{{ error }}</p>
          <p class="sm:col-span-2 text-xs text-gray-500">
            {{ t('event.accept') }} <RouterLink to="/terms" target="_blank" class="text-gold hover:text-primary underline">{{ t('event.termsName') }}</RouterLink>
            {{ t('event.and') }} <RouterLink to="/privacy" target="_blank" class="text-gold hover:text-primary underline">{{ t('event.privacyName') }}</RouterLink>.
          </p>
          <p v-if="total > 0" class="sm:col-span-2 text-xs text-gray-500"><i class="fa-solid fa-shield-halved mr-2"></i>{{ t('event.secure') }}</p>
        </form>
      </template>
    </div>
  </section>
</template>
