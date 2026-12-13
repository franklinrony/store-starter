import { requireAdmin } from '../utils/admin'

export default defineEventHandler(async (event) => {
  const { user, env } = await requireAdmin(event)
  if (!env?.IMAGES) {
    throw createError({
      statusCode: 503,
      statusMessage: 'El almacenamiento R2 (binding IMAGES) no está disponible en este entorno. Usa npm run preview o Cloudflare Workers.'
    })
  }
  const key = getQuery(event).key?.toString() || ''
  if (!key.startsWith(`products/${user.id}/`) || key.includes('..')) throw createError({ statusCode: 403, statusMessage: 'No autorizado.' })
  await env.IMAGES.delete(key)
  return { ok: true }
})
