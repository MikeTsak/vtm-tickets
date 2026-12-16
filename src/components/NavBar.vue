<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '../composables/useI18n'
import { session, logout } from '../api'

const { t, locale, setLocale } = useI18n()
const router = useRouter()
const open = ref(false)

const out = async () => {
  await logout()
  open.value = false
  router.push('/')
}
</script>

<template>
  <nav class="sticky top-0 z-50 w-full border-b border-[#39282a] bg-[#181112]/95 backdrop-blur-md">
    <div class="px-4 md:px-10 lg:px-20 flex justify-center">
      <div class="flex h-16 w-full max-w-[1400px] items-center justify-between">
        <RouterLink to="/" class="flex items-center gap-3 text-white hover:text-primary transition-colors" @click="open = false">
          <img src="/img/logo.png" alt="Athens Through Time" class="h-10 w-10 object-cover rounded-full border border-primary/20" />
          <span class="text-lg font-bold uppercase tracking-widest hidden sm:block">Athens Through Time</span>
        </RouterLink>

        <div class="hidden md:flex items-center gap-8 text-xs font-bold uppercase tracking-[0.2em]">
          <RouterLink to="/" class="text-white hover:text-primary transition-colors">{{ t('nav.events') }}</RouterLink>
          <RouterLink v-if="session.user" to="/mine" class="text-white hover:text-primary transition-colors">{{ t('nav.mine') }}</RouterLink>
          <RouterLink v-if="session.user?.role === 'admin'" to="/admin" class="text-gold hover:text-primary transition-colors">{{ t('nav.admin') }}</RouterLink>
          <button v-if="session.user" class="text-text-muted hover:text-white transition-colors uppercase tracking-[0.2em]" @click="out">{{ t('nav.logout') }}</button>
          <RouterLink v-else to="/login" class="text-white hover:text-primary transition-colors">{{ t('nav.login') }}</RouterLink>
          <button class="rounded border border-[#39282a] px-2 py-1 text-text-muted hover:text-white" :aria-label="locale === 'el' ? 'English' : 'Ελληνικά'" @click="setLocale(locale === 'el' ? 'en' : 'el')">
            {{ locale === 'el' ? 'EN' : 'EL' }}
          </button>
        </div>

        <button class="md:hidden text-white text-xl" :aria-label="'Menu'" @click="open = !open"><i :class="open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars'"></i></button>
      </div>
    </div>

    <div v-if="open" class="md:hidden border-t border-[#39282a] px-4 py-4 flex flex-col gap-4 text-xs font-bold uppercase tracking-[0.2em]">
      <RouterLink to="/" class="text-white" @click="open = false">{{ t('nav.events') }}</RouterLink>
      <RouterLink v-if="session.user" to="/mine" class="text-white" @click="open = false">{{ t('nav.mine') }}</RouterLink>
      <RouterLink v-if="session.user?.role === 'admin'" to="/admin" class="text-gold" @click="open = false">{{ t('nav.admin') }}</RouterLink>
      <button v-if="session.user" class="text-left text-text-muted uppercase tracking-[0.2em]" @click="out">{{ t('nav.logout') }}</button>
      <RouterLink v-else to="/login" class="text-white" @click="open = false">{{ t('nav.login') }}</RouterLink>
      <button class="text-left text-text-muted uppercase tracking-[0.2em]" @click="setLocale(locale === 'el' ? 'en' : 'el')">{{ locale === 'el' ? 'English' : 'Ελληνικά' }}</button>
    </div>
  </nav>
</template>
