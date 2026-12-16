<script setup>
import { computed } from 'vue'
import { useI18n } from '../composables/useI18n'
import { legal, FACTS } from '../locales/legal'
import { useSeo } from '../composables/useSeo'

// kind: 'terms' | 'privacy' | 'contact'
const props = defineProps({ kind: { type: String, required: true } })
const { locale } = useI18n()

const c = computed(() => legal[locale.value])
const page = computed(() => c.value[props.kind])
useSeo(() => ({
  title: `${page.value.title} | Athens Through Time`,
  description: props.kind === 'contact' ? page.value.lead : `${page.value.title} - Athens Through Time tickets, Vampire: The Masquerade LARP Athens.`,
  path: `/${props.kind}`,
}))
</script>

<template>
  <section class="px-4 md:px-10 lg:px-20 py-12 md:py-16">
    <div class="max-w-[800px] mx-auto">
      <h1 class="text-3xl md:text-4xl font-black tracking-tight">{{ page.title }}</h1>

      <template v-if="kind === 'contact'">
        <p class="mt-5 text-dim leading-relaxed">{{ page.lead }}</p>
        <div class="mt-8 grid gap-4 sm:grid-cols-2">
          <a :href="`mailto:${FACTS.email}`" class="att-card p-5 hover:border-lamp transition-colors">
            <p class="att-label"><i class="fa-regular fa-envelope mr-2 text-lamp"></i>{{ page.emailLabel }}</p>
            <p class="mt-2 break-all">{{ FACTS.email }}</p>
          </a>
          <div class="att-card p-5">
            <p class="att-label"><i class="fa-solid fa-location-dot mr-2 text-lamp"></i>{{ page.addressLabel }}</p>
            <p class="mt-2">{{ FACTS.address[locale] }}</p>
          </div>
          <div class="att-card p-5">
            <p class="att-label"><i class="fa-solid fa-building mr-2 text-lamp"></i>{{ page.sellerLabel }}</p>
            <p class="mt-2">{{ FACTS.seller }}</p>
          </div>
          <RouterLink to="/terms" class="att-card p-5 hover:border-lamp transition-colors">
            <p class="att-label"><i class="fa-solid fa-rotate-left mr-2 text-lamp"></i>{{ page.refundTitle }}</p>
            <p class="mt-2 text-sm text-ink/80">{{ page.refund }}</p>
          </RouterLink>
        </div>
      </template>

      <template v-else>
        <p class="mt-3 text-xs text-dim">{{ c.updatedLabel }}: {{ FACTS.updated[locale] }}</p>
        <article v-for="(s, i) in page.sections" :key="s.h" class="mt-8">
          <h2 class="text-lg font-bold"><span class="text-lamp">{{ i + 1 }}.</span> {{ s.h }}</h2>
          <p v-for="para in s.p" :key="para" class="mt-3 text-dim leading-relaxed">{{ para }}</p>
        </article>
      </template>
    </div>
  </section>
</template>
