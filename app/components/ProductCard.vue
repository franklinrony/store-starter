<script setup>
import { imageUrl } from '../lib/images'
import config from '../config/business.config.json'
defineProps({ product: { type: Object, required: true } })
const money = value => new Intl.NumberFormat(config.business.locale, {
  style: 'currency', currency: config.business.currency
}).format(Number(value || 0))
</script>

<template>
  <article class="product-card">
    <NuxtLink :to="`/producto/${product.slug}`" class="product-image-wrap">
      <img v-if="product.image_key" :src="imageUrl(product.image_key)" :alt="product.name" width="600" height="600" loading="lazy" decoding="async" />
      <div v-else class="image-placeholder">Sin fotografía</div>
    </NuxtLink>
    <div class="product-card-body">
      <small v-if="product.categories?.name" class="muted">{{ product.categories.name }}</small>
      <span v-if="!product.available" class="availability-badge unavailable">No disponible</span>
      <NuxtLink :to="`/producto/${product.slug}`" class="product-name">{{ product.name }}</NuxtLink>
      <strong v-if="config.catalog.showPrices">{{ money(product.price) }}</strong>
    </div>
  </article>
</template>
