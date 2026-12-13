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

useHead({
  title: config.business.name,
  meta: [{ name: 'description', content: config.business.description }]
})
</script>

<template>
  <div class="app-shell" :style="style">
    <header v-if="!isAdmin" class="site-header">
      <NuxtLink to="/" class="brand">
        <img v-if="config.business.logo" :src="config.business.logo" alt="" class="brand-logo" />
        <span>{{ config.business.name }}</span>
      </NuxtLink>
      <nav><NuxtLink to="/">Catálogo</NuxtLink><NuxtLink to="/admin/login">Administrar</NuxtLink></nav>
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
  </div>
</template>
