<script setup>
import { ref } from 'vue'
import { useRoute } from '#imports'
import config from '../../config/business.config.json'
import { imageUrl } from '../../lib/images'

const route = useRoute()
const product = ref(null)
const error = ref('')
const money = value => new Intl.NumberFormat(config.business.locale, { style: 'currency', currency: config.business.currency }).format(Number(value || 0))
const attributeLabel = key => config.productAttributes?.fields?.find(field => field.key === key)?.label || key
const whatsappLink = () => {
  const phone = (config.contact.whatsapp || '').replace(/\D/g, '')
  const message = encodeURIComponent(`Hola, me interesa ${product.value.name}. ¿Me brindas más información?`)
  return `https://wa.me/${phone}?text=${message}`
}
const { data: productData, error: productError } = await useAsyncData(
  () => `product-${route.params.slug}`,
  () => $fetch(`/api/products/${encodeURIComponent(String(route.params.slug))}`)
)
product.value = productData.value
if (productError.value) {
  error.value = productError.value.data?.statusMessage || productError.value.statusMessage || productError.value.message
}
useHead({
  title: () => product.value ? `${product.value.name} | ${config.business.name}` : config.business.name,
  meta: [{ name: 'description', content: () => product.value?.description || config.business.description }]
})
</script>

<template>
  <section class="detail-wrap">
    <NuxtLink to="/" class="back-link">← Volver al catálogo</NuxtLink>
    <p v-if="error" class="notice error">{{ error }}</p>
    <p v-else-if="!product" class="notice">Cargando producto...</p>
    <div v-else class="product-detail">
      <img v-if="product.image_key" :src="imageUrl(product.image_key)" :alt="product.name" fetchpriority="high" />
      <div v-else class="image-placeholder">Sin fotografía</div>
      <div><span class="eyebrow">{{ product.categories?.name || 'PRODUCTO' }}</span><h1>{{ product.name }}</h1><strong class="detail-price" v-if="config.catalog.showPrices">{{ money(product.price) }}</strong><p>{{ product.description }}</p>
        <dl v-if="product.attributes && Object.keys(product.attributes).length" class="product-attributes">
          <div v-for="(value, key) in product.attributes" :key="key"><dt>{{ attributeLabel(key) }}</dt><dd>{{ value }}</dd></div>
        </dl>
        <p v-if="!product.available" class="availability-badge unavailable">Producto no disponible por el momento.</p>
        <a v-else-if="config.features.whatsappOrders && config.contact.whatsapp" class="button" :href="whatsappLink()" target="_blank" rel="noopener">Consultar por WhatsApp</a>
      </div>
    </div>
  </section>
</template>
