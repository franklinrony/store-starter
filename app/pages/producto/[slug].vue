<script setup>
import { computed, ref } from 'vue'
import { useHead, useRequestURL, useRoute } from '#imports'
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

const requestUrl = useRequestURL()
const origin = requestUrl.origin
const toAbsoluteUrl = (path) => {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  return `${origin}${path.startsWith('/') ? path : `/${path}`}`
}

const canonicalUrl = computed(() => `${origin}/producto/${encodeURIComponent(String(route.params.slug))}`)
const productImage = computed(() => {
  if (product.value?.image_key) return toAbsoluteUrl(imageUrl(product.value.image_key))
  return toAbsoluteUrl(config.hero?.image || config.business.logo || '')
})

const productJsonLd = computed(() => {
  const p = product.value
  if (!p) return null

  const additionalProperty = Object.entries(p.attributes || {})
    .filter(([, value]) => value !== '' && value !== null && value !== undefined)
    .map(([key, value]) => ({
      '@type': 'PropertyValue',
      name: attributeLabel(key),
      value: typeof value === 'boolean' ? (value ? 'Sí' : 'No') : value
    }))

  const offers = {
    '@type': 'Offer',
    url: canonicalUrl.value,
    availability: p.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    ...(config.catalog.showPrices
      ? {
          price: Number(p.price || 0).toFixed(2),
          priceCurrency: config.business.currency || 'USD'
        }
      : {})
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.description || config.business.description,
    url: canonicalUrl.value,
    ...(p.image_key ? { image: [toAbsoluteUrl(imageUrl(p.image_key))] } : {}),
    ...(p.categories?.name ? { category: p.categories.name } : {}),
    brand: { '@type': 'Brand', name: config.business.name },
    offers,
    ...(additionalProperty.length ? { additionalProperty } : {})
  }
})

useHead({
  title: () => product.value ? `${product.value.name} | ${config.business.name}` : config.business.name,
  link: [{ rel: 'canonical', href: () => canonicalUrl.value }],
  meta: [
    { name: 'description', content: () => product.value?.description || config.business.description },
    { property: 'og:type', content: 'product' },
    { property: 'og:title', content: () => product.value ? `${product.value.name} | ${config.business.name}` : config.business.name },
    { property: 'og:description', content: () => product.value?.description || config.business.description },
    { property: 'og:url', content: () => canonicalUrl.value },
    { property: 'og:image', content: () => productImage.value },
    { name: 'twitter:card', content: 'summary_large_image' }
  ],
  script: () => productJsonLd.value
    ? [{
        key: 'product-jsonld',
        type: 'application/ld+json',
        innerHTML: JSON.stringify(productJsonLd.value).replace(/</g, '\\u003c')
      }]
    : []
})
</script>

<template>
  <section class="detail-wrap">
    <NuxtLink to="/" class="back-link">← Volver al catálogo</NuxtLink>
    <p v-if="error" class="notice error">{{ error }}</p>
    <p v-else-if="!product" class="notice">Cargando producto...</p>
    <div v-else class="product-detail">
      <img v-if="product.image_key" :src="imageUrl(product.image_key)" :alt="product.name" width="800" height="800" decoding="async" fetchpriority="high" />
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
