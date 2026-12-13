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
      <span>{{ config.business.name }}</span>
      <span>{{ config.business.description }}</span>
    </footer>
  </div>
</template>
