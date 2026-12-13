import { createServerSupabase } from '../utils/supabase'

export default defineEventHandler(async (event) => {
  const supabase = createServerSupabase(event)
  const [products, categories] = await Promise.all([
    supabase.from('products').select('id,name,slug,description,price,image_key,category_id,available,attributes,categories(name)').order('created_at', { ascending: false }),
    supabase.from('categories').select('id,name,slug').order('sort_order')
  ])
  if (products.error) {
    console.error('[api/catalog] Error al consultar productos:', products.error)
    throw createError({ statusCode: 502, statusMessage: 'No se pudo cargar el catálogo.' })
  }
  if (categories.error) {
    console.error('[api/catalog] Error al consultar categorías:', categories.error)
    throw createError({ statusCode: 502, statusMessage: 'No se pudieron cargar las categorías.' })
  }
  return { products: products.data || [], categories: categories.data || [] }
})
