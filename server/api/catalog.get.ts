import { createClient } from '@supabase/supabase-js'

export default defineEventHandler(async (event) => {
  const env = event.context.cloudflare.env
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const [products, categories] = await Promise.all([
    supabase.from('products').select('id,name,slug,description,price,image_key,category_id,available,attributes,categories(name)').order('created_at', { ascending: false }),
    supabase.from('categories').select('id,name,slug').order('sort_order')
  ])
  if (products.error) throw createError({ statusCode: 502, statusMessage: 'No se pudo cargar el catálogo.' })
  if (categories.error) throw createError({ statusCode: 502, statusMessage: 'No se pudieron cargar las categorías.' })
  return { products: products.data || [], categories: categories.data || [] }
})
