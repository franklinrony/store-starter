
export async function getProducts({ categoryId = null, search = '' } = {}, supabase) {
  let query = supabase.from('products')
    .select('id,name,slug,description,price,image_key,category_id,available,attributes,categories(name)')
    .order('created_at', { ascending: false })

  if (categoryId) query = query.eq('category_id', categoryId)
  if (search.trim()) query = query.ilike('name', `%${search.trim()}%`)
  const { data, error } = await query
  if (error) throw error
  return data || []
}

export async function getProductBySlug(slug, supabase) {
  const { data, error } = await supabase.from('products')
    .select('id,name,slug,description,price,image_key,category_id,available,attributes,categories(name)')
    .eq('slug', slug).maybeSingle()
  if (error) throw error
  return data
}

export async function getCategories(supabase) {
  const { data, error } = await supabase.from('categories').select('id,name,slug').order('sort_order')
  if (error) throw error
  return data || []
}

export async function saveProduct(product, supabase) {
  const payload = {
    name: product.name.trim(),
    slug: product.slug.trim(),
    description: product.description || '',
    price: Number(product.price),
    category_id: product.category_id || null,
    image_key: product.image_key || null,
    available: Boolean(product.available),
    attributes: product.attributes && typeof product.attributes === 'object' ? product.attributes : {}
  }
  const query = product.id
    ? supabase.from('products').update(payload).eq('id', product.id)
    : supabase.from('products').insert(payload)
  const { error } = await query
  if (error) throw error
}

export async function removeProduct(id, supabase) {
  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) throw error
}
