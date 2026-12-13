<script setup>
import { computed } from 'vue'
import { useRoute } from '#imports'
import config from './config/business.config.json'

const route = useRoute()
const isAdmin = computed(() => route.path.startsWith('/admin'))
const style = {
  '--primary': config.theme.primary,
  '--secondary': config.theme.secondary,
  '--page-bg': config.theme.background,
  '--text': config.theme.text,
  '--font': config.theme.font
}

const whatsappDigits = computed(() => (config.contact?.whatsapp || '').replace(/\D/g, ''))
const whatsappHref = computed(() => {
  if (!whatsappDigits.value) return ''
  const message = encodeURIComponent(`Hola, me gustaría recibir información sobre ${config.business.name}.`)
  return `https://wa.me/${whatsappDigits.value}?text=${message}`
})
const hasContact = computed(() => Boolean(whatsappHref.value || config.contact?.email || config.contact?.address))
const showFloatingWhatsapp = computed(() => !isAdmin.value && config.features?.whatsappOrders !== false && Boolean(whatsappHref.value))

useHead({
  htmlAttrs: { lang: config.business.locale || 'es' },
  title: config.business.name,
  meta: [{ name: 'description', content: config.business.description }],
  link: [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
      media: 'print',
      onload: "this.media='all'"
    }
  ]
})
</script>

<template>
  <div class="app-shell" :style="style">
    <header v-if="!isAdmin" class="site-header">
      <NuxtLink to="/" class="brand">
        <img v-if="config.business.logo" :src="config.business.logo" alt="" class="brand-logo" width="36" height="36" />
        <span>{{ config.business.name }}</span>
      </NuxtLink>
      <nav><NuxtLink to="/">Catálogo</NuxtLink><NuxtLink to="/admin">Administrar</NuxtLink></nav>
    </header>
    <main :class="{ 'admin-main': isAdmin }"><NuxtPage /></main>
    <footer v-if="!isAdmin" class="site-footer">
      <div class="footer-brand">
        <strong>{{ config.business.name }}</strong>
        <span>{{ config.business.description }}</span>
      </div>
      <div v-if="hasContact" class="footer-contact">
        <a v-if="whatsappHref" :href="whatsappHref" target="_blank" rel="noopener">WhatsApp: {{ config.contact.whatsapp }}</a>
        <a v-if="config.contact?.email" :href="`mailto:${config.contact.email}`">{{ config.contact.email }}</a>
        <span v-if="config.contact?.address">{{ config.contact.address }}</span>
      </div>
    </footer>
    <a
      v-if="showFloatingWhatsapp"
      class="whatsapp-float"
      :href="whatsappHref"
      target="_blank"
      rel="noopener"
      aria-label="Consultar por WhatsApp"
      title="Consultar por WhatsApp"
    >
      <svg viewBox="0 0 32 32" width="26" height="26" fill="currentColor" aria-hidden="true">
        <path d="M16.01 3.2c-7.07 0-12.8 5.73-12.8 12.8 0 2.26.59 4.46 1.71 6.4L3.1 28.8l6.58-1.72a12.76 12.76 0 0 0 6.33 1.67h.01c7.06 0 12.79-5.73 12.79-12.8 0-3.42-1.33-6.64-3.75-9.05a12.7 12.7 0 0 0-9.05-3.7zm0 23.38h-.01a10.6 10.6 0 0 1-5.41-1.48l-.39-.23-3.9 1.02 1.04-3.8-.25-.39a10.58 10.58 0 0 1-1.62-5.68c0-5.86 4.77-10.63 10.64-10.63 2.84 0 5.51 1.11 7.52 3.12a10.56 10.56 0 0 1 3.11 7.52c0 5.86-4.77 10.63-10.63 10.63zm5.83-7.96c-.32-.16-1.89-.93-2.18-1.04-.29-.11-.5-.16-.72.16-.21.32-.82 1.04-1.01 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66s1.15 3.09 1.31 3.3c.16.21 2.26 3.45 5.47 4.84.76.33 1.36.53 1.82.68.77.24 1.46.21 2.01.13.61-.09 1.89-.77 2.15-1.52.27-.75.27-1.38.19-1.52-.08-.13-.29-.21-.61-.37z" />
      </svg>
    </a>
  </div>
</template>
