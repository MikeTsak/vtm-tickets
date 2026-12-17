<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { api, ApiError, newKey, session, loadSession } from '../api'
import { useI18n } from '../composables/useI18n'
import LampPhoto from '../components/LampPhoto.vue'
import { useSeo, eventJsonLd } from '../composables/useSeo'
import { useCountdown, two } from '../composables/useCountdown'
import { googleUrl, icsUrl } from '../utils-calendar'

const props = defineProps({ id: String })
const { t, locale, money, parts, date } = useI18n()
const router = useRouter()
const route = useRoute()

const ev = ref(null)
const loading = ref(true)
const letter = ref(null) // { status, character, invitation } from the API, or null when logged out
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
    if (ev.value?.types.length === 1 && ev.value.types[0].left !== 0) qty[ev.value.types[0].id] = 1
  } catch { error.value = t('event.network') } finally { loading.value = false }
  await loadSession()
  if (session.user && ev.value) letter.value = await api(`/api/tickets/events/${ev.value.id}/invitation`).catch(() => null)
})

watch(() => session.user, (u) => {
  if (!u) return
  if (!form.email) form.email = u.email || ''
  if (!form.name) form.name = u.display_name || ''
}, { immediate: true })
watch([qty, form], () => { key = newKey() }, { deep: true })

const { left } = useCountdown(computed(() => ev.value?.starts_at))
const calUrl = computed(() => (ev.value ? googleUrl({ title: ev.value.title, start: ev.value.starts_at, end: ev.value.ends_at, location: ev.value.location, url: `https://tickets.attlarp.gr/event/${ev.value.id}` }) : '#'))
useSeo(() => {
  const e = ev.value
  const el = locale.value === 'el'
  if (!e) return { title: 'Athens Through Time', description: el ? 'Εισιτήρια Athens Through Time' : 'Athens Through Time tickets', path: `/event/${props.id}`, noindex: true }
  const when = date(e.starts_at, { dateStyle: 'long' })
  const price = e.types.length ? Math.min(...e.types.map((x) => x.price_cents)) : null
  return {
    title: `${e.title} | ${el ? 'Εισιτήρια' : 'Tickets'}, ${date(e.starts_at, { day: 'numeric', month: 'short' })} | Athens Through Time`,
    description: (el
      ? `Εισιτήρια για το ${e.title}, Vampire: The Masquerade LARP στην Αθήνα. ${when}${e.location ? ', ' + e.location : ''}${price != null ? `. Από ${money(price)}` : ''}. Πληρωμή με κάρτα, εισιτήρια με QR στο email.`
      : `Tickets for ${e.title}, a Vampire: The Masquerade LARP in Athens. ${when}${e.location ? ', ' + e.location : ''}${price != null ? `. From ${money(price)}` : ''}. Pay by card, tickets with a QR code by email.`).slice(0, 300),
    path: `/event/${e.id}`,
    ogType: 'website',
    jsonld: { '@context': 'https://schema.org', ...eventJsonLd(e) },
  }
})
const photo = computed(() => (ev.value ? (ev.value.id % 4) + 1 : 2)) // one of our nights behind each page
const p = computed(() => (ev.value ? parts(ev.value.starts_at) : null))
const max = computed(() => ev.value?.max_per_order ?? 6)
const count = computed(() => Object.values(qty).reduce((a, b) => a + b, 0))
const total = computed(() => (ev.value ? ev.value.types.reduce((a, x) => a + x.price_cents * (qty[x.id] || 0), 0) : 0))
const limit = (x) => Math.min(max.value - count.value + (qty[x.id] || 0), x.left ?? Infinity)
const step = (x, d) => { const n = (qty[x.id] || 0) + d; if (n >= 0 && n <= limit(x)) qty[x.id] = n }
const canPay = computed(() => ev.value?.on_sale && count.value > 0 && form.name.trim().length > 1 && /\S+@\S+\.\S+/.test(form.email) && !busy.value)

// "Προς {name}, της φατρίας των {clan}" -> the reader's own character
const salutation = computed(() => {
  const s = letter.value?.invitation?.salutation
  if (!s) return ''
  const c = letter.value.character
  if (!c) return '' // nobody to address (an account without a character): no "Προς , της φατρίας των"
  return s.replaceAll('{name}', c.name || '').replaceAll('{clan}', c.clan || '')
})
const letterState = computed(() => {
  if (!session.loaded) return 'wait'
  if (!session.user) return 'sealed'
  if (!letter.value) return 'wait'
  if (letter.value.status === 'invited') return 'open'
  if (!letter.value.character) return 'noCharacter'
  return letter.value.status === 'barred' ? 'barred' : 'noLetter'
})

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
    error.value = e instanceof ApiError && e.status === 0 ? t('event.network') : e.message
    key = newKey()
    busy.value = false
  }
}
</script>

<template>
  <div>
    <LampPhoto v-if="ev" src="/img/banner-columns.webp" small="/img/banner-columns-s.webp" focus="62% 40%" pos="50% 30%" :radius="340">
      <div class="mx-auto max-w-6xl px-5 pb-12 pt-8">
        <RouterLink to="/" class="text-sm text-ink/60 hover:text-ink"><i class="fa-solid fa-arrow-left mr-2"></i>{{ t('event.back') }}</RouterLink>
        <h1 class="mt-16 max-w-3xl font-letter text-5xl leading-tight sm:text-7xl">{{ ev.title }}</h1>
        <p v-if="ev.partner" class="mt-3 text-ink/60">{{ t('home.with', { partner: ev.partner }) }}</p>
      </div>
    </LampPhoto>
  <div class="mx-auto max-w-6xl px-5 py-8">
    <RouterLink v-if="!ev" to="/" class="text-sm text-dim hover:text-ink"><i class="fa-solid fa-arrow-left mr-2"></i>{{ t('event.back') }}</RouterLink>
    <p v-if="loading" class="py-24 text-dim"><i class="fa-solid fa-circle-notch fa-spin"></i></p>
    <p v-else-if="!ev" class="py-24 text-lg text-dim">{{ error || t('event.notFound') }}</p>

    <div v-else class="mt-4 grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
      <!-- the real night, then the booking: first on a phone, a column that stays in view on a desktop -->
      <aside class="lg:order-2">
        <div class="lg:sticky lg:top-6">
          <p class="fact">{{ t('event.when') }}</p>
          <p class="mt-2 leading-none"><span class="text-7xl font-black tabular-nums text-lamp">{{ p.day }}</span> <span class="text-3xl font-black uppercase">{{ p.month }}</span></p>
          <p class="mt-2 text-dim">{{ p.weekday }}, {{ t('event.doors') }} {{ p.time }}</p>

          <p v-if="left" class="mt-5 flex gap-4 font-mono" aria-label="countdown">
            <span v-for="[v, u] in [[left.d, 'd'], [two(left.h), 'h'], [two(left.m), 'm'], [two(left.s), 's']]" :key="u" class="text-center">
              <span class="block text-2xl font-bold tabular-nums">{{ v }}</span><span class="block text-[10px] uppercase tracking-[0.3em] text-dim">{{ u }}</span>
            </span>
          </p>
          <p class="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <a :href="calUrl" target="_blank" rel="noopener" class="text-lamp hover:underline"><i class="fa-brands fa-google mr-1"></i>{{ t('event.addGoogle') }}</a>
            <a :href="icsUrl(ev.id)" class="text-lamp hover:underline"><i class="fa-regular fa-calendar-plus mr-1"></i>{{ t('event.addIcs') }}</a>
          </p>
          <template v-if="ev.location">
            <p class="fact mt-6">{{ t('event.where') }}</p>
            <p class="mt-1 text-2xl">{{ ev.location }}</p>
            <a v-if="ev.location_url" :href="ev.location_url" target="_blank" rel="noopener" class="text-sm text-lamp hover:underline">{{ t('event.map') }} <i class="fa-solid fa-arrow-up-right-from-square text-xs"></i></a>
          </template>


          <form class="mt-8 rule pt-6" @submit.prevent="submit">
            <p class="fact">{{ t('event.seat') }}</p>
            <div v-for="x in ev.types" :key="x.id" class="mt-4 flex items-center gap-4">
              <div class="flex-1">
                <p>{{ x.name }} <span class="tabular-nums text-dim">· {{ x.price_cents ? money(x.price_cents) : t('home.free') }}</span></p>
                <p v-if="x.description" class="text-sm text-dim">{{ x.description }}</p>
                <p v-if="x.left === 0" class="text-sm text-velvet">{{ t('event.soldOut') }}</p>
                <p v-else-if="x.left !== null && x.left <= 10" class="text-sm text-lamp">{{ t('event.left', { n: x.left }) }}</p>
              </div>
              <div class="flex items-center border border-line" role="group" :aria-label="t('event.qty')">
                <button type="button" class="h-10 w-10 hover:text-lamp disabled:opacity-30" :disabled="!qty[x.id]" aria-label="-" @click="step(x, -1)"><i class="fa-solid fa-minus"></i></button>
                <span class="w-8 text-center text-lg font-bold tabular-nums" aria-live="polite">{{ qty[x.id] || 0 }}</span>
                <button type="button" class="h-10 w-10 hover:text-lamp disabled:opacity-30" :disabled="limit(x) <= (qty[x.id] || 0)" aria-label="+" @click="step(x, 1)"><i class="fa-solid fa-plus"></i></button>
              </div>
            </div>

            <p class="fact mt-8">{{ t('event.you') }}</p>
            <p v-if="session.user" class="mt-2 text-sm text-dim"><i class="fa-solid fa-circle-check mr-1 text-lamp"></i>{{ t('event.asMember', { name: session.user.display_name || session.user.email }) }}</p>
            <p v-else-if="session.loaded" class="mt-2 text-sm text-dim">
              {{ t('event.memberTip') }}
              <RouterLink :to="{ path: '/login', query: { next: route.fullPath } }" class="text-lamp hover:underline">{{ t('event.memberBtn') }}</RouterLink>
            </p>
            <label class="mt-3 block"><span class="sr-only">{{ t('event.name') }}</span><input v-model="form.name" class="field" :placeholder="t('event.name')" autocomplete="name" required maxlength="191" /></label>
            <label class="block"><span class="sr-only">{{ t('event.email') }}</span><input v-model="form.email" type="email" class="field" :placeholder="t('event.email')" autocomplete="email" required maxlength="255" /></label>
            <label class="block"><span class="sr-only">{{ t('event.phone') }}</span><input v-model="form.phone" type="tel" class="field" :placeholder="t('event.phone')" autocomplete="tel" maxlength="40" /></label>

            <div class="mt-8 flex items-end justify-between">
              <span class="fact">{{ t('event.total') }}</span>
              <span class="text-4xl font-black tabular-nums">{{ money(total) }}</span>
            </div>
            <button type="submit" class="btn mt-4 w-full" :disabled="!canPay">
              <i v-if="busy" class="fa-solid fa-circle-notch fa-spin"></i><i v-else-if="total > 0" class="fa-solid fa-lock"></i>
              {{ busy ? t('event.redirect') : total > 0 ? t('event.pay') : t('event.free') }}
            </button>
            <p v-if="error" class="mt-3 text-sm text-velvet" role="alert">{{ error }}</p>
            <p v-if="total > 0" class="mt-3 text-xs text-dim">{{ t('event.hold') }} {{ t('event.secure') }}</p>
            <p class="mt-2 text-xs text-dim">
              {{ t('event.accept') }} <RouterLink to="/terms" target="_blank" class="underline hover:text-ink">{{ t('event.termsName') }}</RouterLink>
              {{ t('event.and') }} <RouterLink to="/privacy" target="_blank" class="underline hover:text-ink">{{ t('event.privacyName') }}</RouterLink>.
            </p>
          </form>
        </div>
      </aside>

      <!-- the fiction -->
      <article class="lg:order-1">
        <p v-if="ev.description" class="mt-4 max-w-2xl text-lg text-dim">{{ ev.description }}</p>

        <section v-if="ev.is_elysium || ev.has_invitation" class="mt-4">
          <p class="fiction">{{ t('event.letter') }}</p>

          <!-- invited: the envelope from our own table opens, then the letter -->
          <div v-if="letterState === 'open'" class="overflow-hidden"><img src="/img/envelope.webp" alt="" class="envelope opening mt-6 w-full max-w-md" /></div>
          <div v-if="letterState === 'open'" class="letter mt-5">
            <h2 v-if="letter.invitation.name" class="font-letter text-3xl text-velvet">{{ letter.invitation.name }}</h2>
            <p v-if="letter.invitation.location" class="mt-1 font-letter italic text-dim">{{ letter.invitation.location }}</p>
            <p v-if="salutation" class="mt-8 font-letter text-lg italic">{{ salutation }}</p>
            <div class="mt-4 max-w-2xl whitespace-pre-line font-letter text-lg leading-relaxed text-ink/90">{{ letter.invitation.body }}</div>
            <p v-if="letter.invitation.dress_code" class="mt-8 max-w-2xl border-l-2 border-velvet pl-4 text-sm"><span class="fiction mr-2">{{ t('event.dress') }}</span>{{ letter.invitation.dress_code }}</p>
            <p v-if="letter.invitation.signature" class="mt-8 font-letter text-lg italic text-velvet">{{ letter.invitation.signature }}</p>
          </div>

          <div v-else-if="letterState === 'sealed'" class="mt-6 max-w-xl">
            <RouterLink :to="{ path: '/login', query: { next: route.fullPath } }" :aria-label="t('event.sealedBtn')"><img src="/img/envelope.webp" alt="" class="envelope sealed w-full max-w-md" /></RouterLink>
            <p class="mt-6 font-letter text-lg italic">{{ t('event.sealed') }}</p>
            <RouterLink :to="{ path: '/login', query: { next: route.fullPath } }" class="btn-line mt-5 border-velvet/60 hover:border-velvet hover:text-velvet">{{ t('event.sealedBtn') }}</RouterLink>
          </div>
          <p v-else-if="letterState === 'barred'" class="mt-5 max-w-xl font-letter text-lg italic text-dim">{{ t('event.barred') }}</p>
          <p v-else-if="letterState === 'noCharacter'" class="mt-5 max-w-xl text-dim">{{ t('event.noCharacter') }}</p>
          <p v-else-if="letterState === 'noLetter'" class="mt-5 max-w-xl font-letter italic text-dim">{{ t('event.noLetter') }}</p>
          <p v-else class="mt-5 text-dim"><i class="fa-solid fa-circle-notch fa-spin"></i></p>
        </section>
      </article>
    </div>
  </div>
  </div>
</template>

<style scoped>
.envelope { box-shadow: 0 30px 60px -20px rgba(0, 0, 0, .8); }
.sealed { transform: rotate(-3deg); transition: transform .4s cubic-bezier(.2, .8, .2, 1); }
.sealed:hover { transform: rotate(0deg) scale(1.03); animation: rattle .35s 1; }
@keyframes rattle { 25% { transform: rotate(1.5deg) scale(1.03); } 50% { transform: rotate(-1.5deg) scale(1.03); } 75% { transform: rotate(1deg) scale(1.03); } }
/* the envelope slides away and the letter comes up from under it */
.opening { animation: away 1.1s .5s cubic-bezier(.6, 0, .4, 1) forwards; transform-origin: 50% 100%; }
@keyframes away { 40% { transform: rotate(-4deg) translateY(-10px); } 100% { transform: rotate(8deg) translate(40%, -30%) scale(.6); opacity: 0; height: 0; margin: 0; } }
.letter { animation: rise .9s 1.1s both cubic-bezier(.2, .8, .2, 1); }
@keyframes rise { from { opacity: 0; transform: translateY(24px); } }
@media (prefers-reduced-motion: reduce) { .opening { display: none; } .letter { animation: none; } .sealed:hover { animation: none; } }
</style>
