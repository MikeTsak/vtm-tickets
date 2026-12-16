<script setup>
import { ref, computed, onMounted } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'
import { useCountdown, two } from '../composables/useCountdown'
import ArchPhoto from '../components/ArchPhoto.vue'
import LampPhoto from '../components/LampPhoto.vue'
import { useSeo, eventJsonLd } from '../composables/useSeo'

const { t, money, parts, short, date, locale } = useI18n()
const events = ref([])
const archive = ref([])
const loading = ref(true)
const failed = ref(false)

onMounted(async () => {
  try {
    const [a, b] = await Promise.all([api('/api/tickets/events'), api('/api/tickets/archive')])
    events.value = a.events
    archive.value = b.events
  } catch { failed.value = true } finally { loading.value = false }
})

const next = computed(() => events.value[0] || null)
const later = computed(() => events.value.slice(1))
const { left } = useCountdown(computed(() => next.value?.starts_at))

const cheapest = (ev) => {
  const open = ev.types.filter((x) => x.left !== 0)
  return open.length ? Math.min(...open.map((x) => x.price_cents)) : null
}
const seatsLeft = (ev) => (ev.types.some((x) => x.left === null) ? null : ev.types.reduce((a, x) => a + x.left, 0))
const state = (ev) => {
  if (!ev.opened) return t('home.soon', { date: date(ev.sales_open_at, { dateStyle: 'long', timeStyle: 'short' }) })
  if (!ev.not_closed) return t('home.closed')
  const n = seatsLeft(ev)
  if (n === 0) return t('home.soldOut')
  if (n !== null && n <= 10) return t('home.left', { n })
  return ''
}
const canBook = (ev) => ev.on_sale && seatsLeft(ev) !== 0
const priceText = (ev) => { const c = cheapest(ev); return c === null ? '' : c === 0 ? t('home.free') : ev.types.length > 1 ? t('home.from', { price: money(c) }) : money(c) }

useSeo(() => {
  const el = locale.value === 'el'
  const n = next.value
  const when = n ? date(n.starts_at, { dateStyle: 'long' }) : ''
  const base = el
    ? 'Κλείσε θέση στο Vampire: The Masquerade LARP της Αθήνας, το Athens Through Time.'
    : 'Book a seat at the Vampire: The Masquerade LARP in Athens, Greece: Athens Through Time.'
  const next_ = n ? (el ? ` Επόμενη βραδιά: ${n.title}, ${when}${n.location ? ', ' + n.location : ''}.` : ` Next night: ${n.title}, ${when}${n.location ? ', ' + n.location : ''}.`) : ''
  return {
    title: el ? 'Εισιτήρια Vampire LARP Αθήνα | Athens Through Time' : 'Vampire LARP Tickets Athens, Greece | Athens Through Time',
    description: (base + next_ + (el ? ' Πληρωμή με κάρτα, εισιτήρια με QR στο email.' : ' Pay by card, tickets with a QR code by email.')).slice(0, 300),
    path: '/',
    jsonld: events.value.length ? { '@context': 'https://schema.org', '@graph': events.value.map((e) => eventJsonLd(e)) } : null,
  }
})

// photos from earlier nights: dark until the pointer reaches them, the same lamp as the top of the page
const STRIP = [1, 2, 3, 4]
</script>

<template>
  <div>
    <p v-if="loading" class="mx-auto max-w-6xl px-5 py-24 text-dim"><i class="fa-solid fa-circle-notch fa-spin"></i></p>
    <p v-else-if="failed" class="mx-auto max-w-6xl px-5 py-24 text-lamp">{{ t('event.network') }}</p>

    <template v-else>
      <!-- the next night, over a photo from one of ours: move the pointer, the lamp moves -->
      <LampPhoto v-if="next" src="/img/acropolis.webp" small="/img/acropolis-s.webp" focus="38% 38%" pos="50% 40%" :radius="420" class="hero">
        <section class="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-12 md:grid-cols-[auto_1fr] lg:grid-cols-[auto_1fr_400px] md:gap-14 md:pt-20">
          <RouterLink :to="`/event/${next.id}`" class="block leading-none" :aria-label="next.title">
            <span class="fact">{{ t('home.next') }}</span>
            <span class="day mt-4 block text-[9rem] font-black tabular-nums tracking-tighter text-lamp sm:text-[13rem]">{{ parts(next.starts_at).day }}</span>
            <span class="-mt-3 block text-4xl font-black uppercase tracking-tight sm:text-6xl">{{ parts(next.starts_at).month }}</span>
            <span class="mt-3 block text-lg text-ink/70">{{ parts(next.starts_at).weekday }}, {{ parts(next.starts_at).time }}</span>
          </RouterLink>

          <div class="flex flex-col justify-end gap-6 md:pb-4">
            <!-- the clock to the doors -->
            <p v-if="left" class="flex gap-4 font-mono text-ink/90" aria-live="off">
              <span v-for="[v, u] in [[left.d, 'd'], [two(left.h), 'h'], [two(left.m), 'm'], [two(left.s), 's']]" :key="u" class="text-center">
                <span class="block text-3xl font-bold tabular-nums sm:text-4xl">{{ v }}</span>
                <span class="block text-[10px] uppercase tracking-[0.3em] text-dim">{{ u }}</span>
              </span>
            </p>
            <h1 class="font-letter text-4xl leading-tight sm:text-6xl">{{ next.title }}</h1>
            <p v-if="next.partner" class="-mt-3 text-ink/60">{{ t('home.with', { partner: next.partner }) }}</p>
            <dl class="grid max-w-xl grid-cols-2 gap-6 border-t border-ink/15 pt-6">
              <div v-if="next.location">
                <dt class="fact">{{ t('home.where') }}</dt>
                <dd class="mt-1 text-2xl">{{ next.location }}</dd>
                <a v-if="next.location_url" :href="next.location_url" target="_blank" rel="noopener" class="text-sm text-lamp hover:underline">{{ t('event.map') }} <i class="fa-solid fa-arrow-up-right-from-square text-xs"></i></a>
              </div>
              <div v-if="priceText(next)">
                <dt class="fact">{{ t('home.price') }}</dt>
                <dd class="mt-1 text-2xl tabular-nums">{{ priceText(next) }}</dd>
              </div>
            </dl>
            <div class="flex flex-wrap items-center gap-5">
              <RouterLink v-if="canBook(next)" :to="`/event/${next.id}`" class="btn glow text-base">{{ t('home.book') }} <i class="fa-solid fa-arrow-right"></i></RouterLink>
              <span v-if="state(next)" class="text-sm text-lamp">{{ state(next) }}</span>
            </div>
            <RouterLink v-if="next.has_invitation" :to="`/event/${next.id}`" class="group flex max-w-xl items-center gap-4">
              <img src="/img/envelope.webp" alt="" class="h-14 w-20 rotate-[-6deg] object-cover shadow-lg shadow-black/60 transition-transform group-hover:rotate-0 group-hover:scale-110" />
              <span class="font-letter italic text-ink/80 group-hover:text-ink">{{ t('home.invited') }}</span>
            </RouterLink>
          </div>
        
        <ArchPhoto :src="next.is_elysium ? '/img/arch-columns.webp' : '/img/arch-past.webp'" :pos="next.is_elysium ? '55% 35%' : '84% 45%'" :tone="next.is_elysium ? 'neon' : 'sepia'" :alt="next.title" class="order-first mx-auto md:order-none md:col-span-2 lg:col-span-1 lg:order-last" />
      </section>
      </LampPhoto>

      <p v-else class="mx-auto max-w-6xl px-5 py-24 text-lg text-dim">{{ t('home.none') }}</p>

      <div class="mx-auto max-w-6xl px-5">
        <section v-if="later.length" class="rule py-10">
          <h2 class="fact">{{ t('home.later') }}</h2>
          <RouterLink v-for="ev in later" :key="ev.id" :to="`/event/${ev.id}`" class="mt-4 flex items-baseline gap-6 py-2 hover:text-lamp">
            <span class="w-28 shrink-0 text-2xl font-black tabular-nums">{{ parts(ev.starts_at).day }} {{ parts(ev.starts_at).month }}</span>
            <span class="font-letter text-xl">{{ ev.title }}</span>
            <span class="ml-auto hidden text-sm text-dim sm:inline">{{ ev.location }}</span>
          </RouterLink>
        </section>

        <!-- earlier nights: their photos, then the list -->
        <section v-if="archive.length" class="py-14">
          <h2 class="text-[11px] font-bold uppercase tracking-[0.22em] text-dim">{{ t('home.played') }}</h2>
          <div class="strip mt-8 flex gap-4 overflow-x-auto pb-6 pt-2 sm:gap-6">
            <figure v-for="n in STRIP" :key="n" class="shot shrink-0 overflow-hidden">
              <img :src="`/img/prop-${n}.webp`" alt="" loading="lazy" class="h-56 w-72 object-cover sm:h-72 sm:w-96" />
            </figure>
          </div>
          <p class="text-xs text-dim">{{ t('home.photos') }}</p>
          <ol class="mt-8">
            <li v-for="ev in archive" :key="ev.id" class="flex flex-wrap items-baseline gap-x-6 gap-y-1 border-b border-line/60 py-3 text-dim">
              <span class="w-24 shrink-0 tabular-nums">{{ short(ev.starts_at) }}</span>
              <span class="font-letter text-lg text-ink/80">{{ ev.title }}</span>
              <span v-if="ev.partner" class="ml-auto text-sm">{{ t('home.with', { partner: ev.partner }) }}</span>
            </li>
          </ol>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.day { text-shadow: 0 0 60px rgba(226, 165, 74, .35); }
.glow { box-shadow: 0 0 0 0 rgba(226, 165, 74, .5); animation: breathe 3.2s ease-in-out infinite; }
@keyframes breathe { 50% { box-shadow: 0 0 34px 4px rgba(226, 165, 74, .35); } }
.shot img { filter: brightness(.3) saturate(.6); transform: scale(1.04); transition: filter .5s, transform .8s cubic-bezier(.2, .8, .2, 1); }
.shot:hover img, .shot:focus-within img { filter: brightness(1.05) saturate(1.15); transform: scale(1); }
.strip { scrollbar-width: thin; scrollbar-color: #35201f transparent; }
@media (prefers-reduced-motion: reduce) { .glow { animation: none; } .shot img { transition: none; } }
</style>
