import { getCloudflareEnv, getSupabaseCredentials } from './supabase'

export async function requireAdmin(event: any) {
  const env = getCloudflareEnv(event)
  const { url, anonKey } = getSupabaseCredentials(event)
  const authorization = getHeader(event, 'authorization') || ''
  if (!authorization.startsWith('Bearer ')) throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  const token = authorization.slice(7)
  const userResponse = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${token}` }
  })
  if (!userResponse.ok) throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  const user = await userResponse.json() as { id: string }
  const profileResponse = await fetch(`${url}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${token}` }
  })
  if (!profileResponse.ok) throw createError({ statusCode: 403, statusMessage: 'Acceso denegado' })
  const profiles = await profileResponse.json() as Array<{ role: string }>
  if (!profiles.some(profile => profile.role === 'admin')) throw createError({ statusCode: 403, statusMessage: 'Acceso denegado' })
  return { user, env }
}
