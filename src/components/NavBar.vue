<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '../composables/useI18n'
import { session, logout } from '../api'

const { t, locale, setLocale } = useI18n()
const router = useRouter()
const open = ref(false)
const out = async () => { await logout(); open.value = false; router.push('/') }
const flip = () => setLocale(locale.value === 'el' ? 'en' : 'el')
</script>

<template>
  <nav class="border-b border-line">
    <div class="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
      <RouterLink to="/" class="flex items-center gap-3" @click="open = false">
        <img src="/img/logo.png" alt="" class="h-8 w-8" />
        <span class="text-sm font-bold tracking-wide">Athens Through Time <span class="text-dim font-normal">/ tickets</span></span>
      </RouterLink>
      <div class="ml-auto hidden items-center gap-6 text-sm md:flex">
        <RouterLink to="/" class="hover:text-lamp" active-class="text-lamp">{{ t('nav.nights') }}</RouterLink>
        <RouterLink v-if="session.user" to="/mine" class="hover:text-lamp" active-class="text-lamp">{{ t('nav.mine') }}</RouterLink>
        <RouterLink v-if="session.user?.role === 'admin'" to="/admin" class="hover:text-lamp" active-class="text-lamp">{{ t('nav.admin') }}</RouterLink>
        <button v-if="session.user" class="text-dim hover:text-ink" @click="out">{{ t('nav.logout') }}</button>
        <RouterLink v-else to="/login" class="hover:text-lamp">{{ t('nav.login') }}</RouterLink>
        <button class="text-dim hover:text-ink" @click="flip">{{ locale === 'el' ? 'EN' : 'ΕΛ' }}</button>
      </div>
      <button class="ml-auto text-lg md:hidden" aria-label="Menu" @click="open = !open"><i :class="open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars'"></i></button>
    </div>
    <div v-if="open" class="flex flex-col gap-4 border-t border-line px-5 py-4 text-sm md:hidden">
      <RouterLink to="/" @click="open = false">{{ t('nav.nights') }}</RouterLink>
      <RouterLink v-if="session.user" to="/mine" @click="open = false">{{ t('nav.mine') }}</RouterLink>
      <RouterLink v-if="session.user?.role === 'admin'" to="/admin" @click="open = false">{{ t('nav.admin') }}</RouterLink>
      <button v-if="session.user" class="text-left text-dim" @click="out">{{ t('nav.logout') }}</button>
      <RouterLink v-else to="/login" @click="open = false">{{ t('nav.login') }}</RouterLink>
      <button class="text-left text-dim" @click="flip">{{ locale === 'el' ? 'English' : 'Ελληνικά' }}</button>
    </div>
  </nav>
</template>
