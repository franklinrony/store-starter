<script setup>
import { ref, computed } from 'vue'
import config from '../config/business.config.json'
import { getProducts, getCategories } from '../lib/products'
const supabase = useSupabase()

const products = ref([])
const categories = ref([])
const categoryId = ref('')
const search = ref('')
const loading = ref(true)
const error = ref('')
const filtered = computed(() => products.value)

const heroStyle = computed(() => {
  const hero = config.hero || {}
  const image = hero.image ? `url("${hero.image.replaceAll('"', '')}")` : null
  const overlay = Math.min(0.85, Math.max(0, Number(hero.overlay ?? 0.42)))
  return {
    backgroundImage: image
      ? `linear-gradient(90deg, rgba(22, 17, 17, ${overlay}) 0%, rgba(22, 17, 17, ${Math.max(0, overlay - 0.16)}) 55%, rgba(22, 17, 17, 0.08) 100%), ${image}`
      : 'linear-gradient(120deg, #5b4038 0%, #9a6a58 100%)',
    backgroundPosition: hero.position || 'center'
  }
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [p, c] = await Promise.all([
      getProducts({ categoryId: categoryId.value || null, search: search.value }, supabase),
      getCategories(supabase)
    ])
    products.value = p
    categories.value = c
  } catch (e) {
    error.value = e.message || 'No se pudo cargar el catálogo.'
  } finally {
    loading.value = false
  }
}

const { data: initialCatalog, error: initialError } = await useAsyncData('store-catalog', () => $fetch('/api/catalog'))
if (initialError.value) {
  error.value = initialError.value.data?.statusMessage || initialError.value.statusMessage || 'No se pudo cargar el catálogo.'
} else {
  products.value = initialCatalog.value?.products || []
  categories.value = initialCatalog.value?.categories || []
}
loading.value = false
</script>

<template>
  <section
    v-if="config.hero?.enabled !== false"
    class="hero"
    :class="`hero-align-${config.hero?.textAlignment || 'left'}`"
    :style="heroStyle"
  >
    <div class="hero-inner">
      <span v-if="config.hero?.eyebrow" class="hero-eyebrow">{{ config.hero.eyebrow }}</span>
      <h1>{{ config.hero?.title || config.business.name }}</h1>
      <p>{{ config.hero?.subtitle || config.business.description }}</p>
      <a class="button hero-button" href="#catalogo">
        {{ config.hero?.buttonText || 'Ver catálogo' }}
        <span aria-hidden="true">→</span>
      </a>
    </div>
  </section>

  <section id="catalogo" class="catalog-section">
    <div class="section-heading">
      <div>
        <span class="eyebrow">{{ config.catalog.subtitle || 'DESCUBRE' }}</span>
        <h2>{{ config.catalog.title || 'Nuestros productos' }}</h2>
      </div>
      <span class="muted product-count">{{ products.length }} productos</span>
    </div>

    <div class="catalog-controls">
      <input v-model="search" @input="load" placeholder="Buscar productos..." aria-label="Buscar productos" />
      <select v-if="config.catalog.showCategories" v-model="categoryId" @change="load" aria-label="Filtrar por categoría">
        <option value="">Todas las categorías</option>
        <option v-for="category in categories" :key="category.id" :value="category.id">{{ category.name }}</option>
      </select>
    </div>

    <p v-if="loading" class="notice">Cargando catálogo...</p>
    <p v-else-if="error" class="notice error">{{ error }}</p>
    <p v-else-if="!filtered.length" class="notice">Todavía no hay productos publicados.</p>
    <div v-else class="product-grid">
      <ProductCard v-for="product in filtered" :key="product.id" :product="product" />
    </div>
  </section>
</template>
