<script setup>
import { useI18n } from '../composables/useI18n'
const { t } = useI18n()
</script>

<template>
  <footer class="mt-20 border-t border-line">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-8 text-sm text-dim">
      <span>&copy; {{ new Date().getFullYear() }} {{ t('footer.rights') }}</span>
      <span>{{ t('footer.viva') }}</span>
      <span class="flex-1"></span>
      <RouterLink to="/terms" class="hover:text-ink">{{ t('footer.termsLink') }}</RouterLink>
      <RouterLink to="/privacy" class="hover:text-ink">{{ t('footer.privacyLink') }}</RouterLink>
      <RouterLink to="/contact" class="hover:text-ink">{{ t('footer.contact') }}</RouterLink>
      <a href="https://portal.attlarp.gr" class="hover:text-ink">{{ t('nav.portal') }}</a>
      <a href="https://attlarp.gr" class="hover:text-ink">{{ t('nav.site') }}</a>
    </div>
  </footer>
</template>
