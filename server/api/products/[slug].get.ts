import { createServerSupabase } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') || ''
  const supabase = createServerSupabase(event)
  const { data, error } = await supabase.from('products')
    .select('id,name,slug,description,price,image_key,category_id,available,attributes,categories(name)')
    .eq('slug', slug).maybeSingle()
  if (error) {
    console.error('[api/products] Error al consultar producto:', error)
    throw createError({ statusCode: 502, statusMessage: 'No se pudo consultar el producto.' })
  }
  if (!data) throw createError({ statusCode: 404, statusMessage: 'Producto no encontrado.' })
  return data
})
