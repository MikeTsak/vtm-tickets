<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { login, ApiError } from '../api'
import { useI18n } from '../composables/useI18n'
import { useSeo } from '../composables/useSeo'

const { t } = useI18n()
useSeo({ title: 'Athens Through Time', description: 'Athens Through Time tickets', path: '/login', noindex: true })
const route = useRoute()
const router = useRouter()
const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)

async function submit() {
  busy.value = true
  error.value = ''
  try {
    await login(email.value.trim(), password.value)
    const next = String(route.query.next || '/')
    router.push(next.startsWith('/') && !next.startsWith('//') ? next : '/') // never bounce to another site
  } catch (e) {
    error.value = e instanceof ApiError && e.status === 429 ? t('login.throttled') : t('login.bad')
  } finally { busy.value = false }
}
</script>

<template>
  <section class="px-4 py-16">
    <form class="att-card max-w-md mx-auto p-8 space-y-5" @submit.prevent="submit">
      <div class="text-center">
        <i class="fa-solid fa-user-shield text-3xl text-lamp"></i>
        <h1 class="mt-4 text-2xl font-black tracking-tight">{{ t('login.title') }}</h1>
        <p class="mt-2 text-sm text-dim">{{ t('login.help') }}</p>
      </div>
      <label class="block"><span class="att-label">{{ t('login.email') }}</span><input v-model="email" type="email" class="att-input mt-2" autocomplete="username" required /></label>
      <label class="block"><span class="att-label">{{ t('login.password') }}</span><input v-model="password" type="password" class="att-input mt-2" autocomplete="current-password" required /></label>
      <p v-if="error" class="text-sm text-velvet" role="alert">{{ error }}</p>
      <button class="att-btn w-full" :disabled="busy"><i v-if="busy" class="fa-solid fa-spinner fa-spin"></i>{{ t('login.submit') }}</button>
      <p class="text-center text-xs text-dim space-x-4">
        <a href="https://portal.attlarp.gr/forgot" class="hover:text-ink">{{ t('login.forgot') }}</a>
        <a href="https://portal.attlarp.gr/register" class="hover:text-ink">{{ t('login.register') }}</a>
      </p>
    </form>
  </section>
</template>
