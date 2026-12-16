<script setup>
import { useI18n } from '../composables/useI18n'

const { t } = useI18n()
</script>

<template>
  <footer class="bg-[#0a0606] border-t border-[#221012] py-10 px-4 md:px-10 lg:px-20">
    <div class="max-w-[1400px] mx-auto flex flex-col md:flex-row gap-6 md:items-center md:justify-between text-sm text-gray-500">
      <div class="flex items-center gap-4">
        <img src="/img/logo.png" alt="" class="h-10 w-10 object-contain rounded-full border border-primary/20" />
        <p class="max-w-md leading-relaxed">{{ t('footer.terms') }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-6 text-xs uppercase tracking-[0.2em]">
        <a href="https://attlarp.gr" class="hover:text-white transition-colors"><i class="fa-solid fa-arrow-left mr-2"></i>{{ t('nav.site') }}</a>
        <a href="https://portal.attlarp.gr" class="hover:text-white transition-colors">{{ t('nav.portal') }}</a>
        <RouterLink to="/terms" class="hover:text-white transition-colors">{{ t('footer.termsLink') }}</RouterLink>
        <RouterLink to="/privacy" class="hover:text-white transition-colors">{{ t('footer.privacyLink') }}</RouterLink>
        <RouterLink to="/contact" class="hover:text-white transition-colors">{{ t('footer.contact') }}</RouterLink>
      </div>
    </div>
    <p class="max-w-[1400px] mx-auto mt-6 text-xs text-gray-600">&copy; {{ new Date().getFullYear() }} {{ t('footer.rights') }}</p>
  </footer>
</template>
