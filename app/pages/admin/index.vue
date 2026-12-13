<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from '#imports'
const supabase = useSupabase()
import { getCategories, saveProduct, removeProduct } from '../../lib/products'
import { imageUrl, uploadProductImage, deleteProductImage } from '../../lib/images'
import config from '../../config/business.config.json'

const router = useRouter()
const products = ref([])
const categories = ref([])
const busy = ref(false)
const checkingAuth = ref(true)
const message = ref('')
const error = ref('')
const selectedFile = ref(null)
const fileInput = ref(null)
const form = ref({ id: null, name: '', slug: '', description: '', price: '', category_id: '', image_key: '', available: true, attributes: {} })

function slugify(value) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
function onName() { if (!form.value.id) form.value.slug = slugify(form.value.name) }
function selectFile(event) { selectedFile.value = event.target.files?.[0] || null }
function edit(product) {
  form.value = { ...product, category_id: product.category_id || '', attributes: { ...(product.attributes || {}) } }
  selectedFile.value = null; if (fileInput.value) fileInput.value.value = ''; message.value = ''; error.value = ''
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
function reset() {
  form.value = { id: null, name: '', slug: '', description: '', price: '', category_id: '', image_key: '', available: true, attributes: {} }
  selectedFile.value = null
  if (fileInput.value) fileInput.value.value = ''
}
async function load() {
  const [p, c] = await Promise.all([
    supabase.from('products').select('id,name,slug,description,price,image_key,category_id,available,attributes').order('created_at', { ascending: false }),
    getCategories(supabase)
  ])
  if (p.error) throw p.error
  products.value = p.data || []; categories.value = c
}
async function submit() {
  busy.value = true; error.value = ''; message.value = ''
  let uploadedKey = ''
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) throw new Error('Tu sesión expiró. Inicia sesión nuevamente.')
    if (selectedFile.value) {
      uploadedKey = await uploadProductImage(selectedFile.value, supabase)
      form.value.image_key = uploadedKey
    }
    await saveProduct(form.value, supabase)
    message.value = 'Producto guardado correctamente.'
    reset(); await load()
  } catch (e) {
    error.value = e.message || 'No se pudo guardar el producto.'
    if (uploadedKey) {
      try { await deleteProductImage(uploadedKey, supabase) } catch {}
    }
  } finally { busy.value = false }
}
async function remove(product) {
  if (!confirm(`¿Eliminar "${product.name}"?`)) return
  error.value = ''; message.value = ''
  try {
    await removeProduct(product.id, supabase)
    if (product.image_key) await deleteProductImage(product.image_key, supabase)
    message.value = 'Producto eliminado.'
    await load()
  } catch (e) { error.value = e.message }
}
async function logout() {
  await supabase.auth.signOut()
  router.push('/admin/login')
}
onMounted(async () => {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return router.replace('/admin/login')
    const { data: profile, error: profileError } = await supabase.from('profiles').select('role').eq('id', session.user.id).maybeSingle()
    if (profileError || profile?.role !== 'admin') {
      await supabase.auth.signOut()
      return router.replace('/admin/login')
    }
    checkingAuth.value = false
    await load()
  } catch (e) { error.value = e.message; checkingAuth.value = false }
})
</script>

<template>
  <section class="admin-container">
    <div class="admin-heading">
      <div><span class="eyebrow">PANEL PRIVADO</span><h1>Administrar productos</h1></div>
      <div class="admin-actions">
        <NuxtLink to="/" class="button button-light">← Ver tienda</NuxtLink>
        <button class="button button-light" @click="logout">Cerrar sesión</button>
      </div>
    </div>
    <p v-if="message" class="notice success">{{ message }}</p><p v-if="error" class="notice error">{{ error }}</p>
    <p v-if="checkingAuth" class="notice">Verificando sesión...</p>
    <div v-else class="admin-layout">
      <form class="admin-form" @submit.prevent="submit">
        <h2>{{ form.id ? 'Editar producto' : 'Nuevo producto' }}</h2>
        <label>Nombre<input v-model="form.name" @input="onName" required maxlength="100" /></label>
        <label>Slug / URL<input v-model="form.slug" required pattern="[a-z0-9-]+" /></label>
        <label>Descripción<textarea v-model="form.description" rows="3" maxlength="1000"></textarea></label>
        <label>Precio<input v-model="form.price" type="number" min="0" step="0.01" required /></label>
        <label>Categoría<select v-model="form.category_id"><option value="">Sin categoría</option><option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option></select></label>
        <label>Fotografía<input ref="fileInput" type="file" accept="image/*" @change="selectFile" /><small class="muted">Se convertirá a WebP antes de subir. Máximo 15 MB de origen y 5 MB optimizada.</small></label>
        <img v-if="form.image_key && !selectedFile" :src="imageUrl(form.image_key)" class="admin-preview" alt="Imagen actual" />
        <fieldset v-if="config.productAttributes?.fields?.some(field => field.enabled)" class="attribute-fields">
          <legend>{{ config.productAttributes.title || 'Características' }}</legend>
          <label v-for="field in config.productAttributes.fields.filter(field => field.enabled)" :key="field.key">
            {{ field.label }}
            <input v-if="field.type === 'text' || field.type === 'number'" v-model="form.attributes[field.key]" :type="field.type" :placeholder="field.placeholder || ''" />
            <input v-else-if="field.type === 'checkbox'" v-model="form.attributes[field.key]" type="checkbox" />
          </label>
        </fieldset>
        <label class="checkbox-label"><input v-model="form.available" type="checkbox" /> Disponible para consultas</label>
        <div class="form-actions"><button class="button" :disabled="busy">{{ busy ? 'Guardando...' : 'Guardar producto' }}</button><button type="button" class="button button-light" @click="reset">Limpiar</button></div>
      </form>
      <div class="admin-list">
        <h2>Productos ({{ products.length }})</h2>
        <article v-for="p in products" :key="p.id" class="admin-product">
          <img v-if="p.image_key" :src="imageUrl(p.image_key)" :alt="p.name" />
          <div class="admin-product-info"><strong>{{ p.name }}</strong><small>{{ p.available ? 'Disponible' : 'No disponible' }} · ${{ Number(p.price).toFixed(2) }}</small></div>
          <button class="text-button" @click="edit(p)">Editar</button><button class="text-button danger-text" @click="remove(p)">Eliminar</button>
        </article>
        <p v-if="!products.length" class="muted">Todavía no hay productos.</p>
      </div>
    </div>
  </section>
</template>
