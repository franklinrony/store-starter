import { requireAdmin } from '../utils/admin'

export default defineEventHandler(async (event) => {
  const { user, env } = await requireAdmin(event)
  const key = getQuery(event).key?.toString() || ''
  if (!key.startsWith(`products/${user.id}/`) || key.includes('..')) throw createError({ statusCode: 403, statusMessage: 'No autorizado.' })
  await env.IMAGES.delete(key)
  return { ok: true }
})
