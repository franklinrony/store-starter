export async function requireAdmin(event: any) {
  const env = event.context.cloudflare.env
  const authorization = getHeader(event, 'authorization') || ''
  if (!authorization.startsWith('Bearer ')) throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  const token = authorization.slice(7)
  const userResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
  })
  if (!userResponse.ok) throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  const user = await userResponse.json() as { id: string }
  const profileResponse = await fetch(`${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`, {
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
  })
  if (!profileResponse.ok) throw createError({ statusCode: 403, statusMessage: 'Acceso denegado' })
  const profiles = await profileResponse.json() as Array<{ role: string }>
  if (!profiles.some(profile => profile.role === 'admin')) throw createError({ statusCode: 403, statusMessage: 'Acceso denegado' })
  return { user, env }
}
