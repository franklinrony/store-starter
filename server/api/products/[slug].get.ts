import { createClient } from '@supabase/supabase-js'

export default defineEventHandler(async (event) => {
  const env = event.context.cloudflare.env
  const slug = getRouterParam(event, 'slug') || ''
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await supabase.from('products')
    .select('id,name,slug,description,price,image_key,category_id,available,attributes,categories(name)')
    .eq('slug', slug).maybeSingle()
  if (error) throw createError({ statusCode: 502, statusMessage: 'No se pudo consultar el producto.' })
  if (!data) throw createError({ statusCode: 404, statusMessage: 'Producto no encontrado.' })
  return data
})
