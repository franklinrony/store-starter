import { requireAdmin } from '../utils/admin'

const MAX_BYTES = 5 * 1024 * 1024
function isWebp(bytes: Uint8Array) {
  return bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
}

export default defineEventHandler(async (event) => {
  const { user, env } = await requireAdmin(event)
  if (!env?.IMAGES) {
    throw createError({
      statusCode: 503,
      statusMessage: 'El almacenamiento R2 (binding IMAGES) no está disponible en este entorno. Usa npm run preview o Cloudflare Workers.'
    })
  }
  const contentType = (getHeader(event, 'content-type') || '').split(';')[0].trim().toLowerCase()
  if (contentType !== 'image/webp') throw createError({ statusCode: 415, statusMessage: 'Solo se aceptan imágenes WebP.' })
  const declaredLength = Number(getHeader(event, 'content-length') || 0)
  if (declaredLength > MAX_BYTES) throw createError({ statusCode: 413, statusMessage: 'La imagen supera 5 MB.' })
  const rawBody = await readRawBody(event, false)
  const bytes = rawBody ? new Uint8Array(rawBody as Uint8Array) : new Uint8Array()
  if (!bytes.byteLength || bytes.byteLength > MAX_BYTES) throw createError({ statusCode: 413, statusMessage: 'Tamaño de imagen inválido.' })
  if (!isWebp(bytes)) throw createError({ statusCode: 415, statusMessage: 'El archivo no parece ser WebP válido.' })
  const key = `products/${user.id}/${crypto.randomUUID()}.webp`
  await env.IMAGES.put(key, bytes, {
    httpMetadata: { contentType: 'image/webp', cacheControl: 'public, max-age=31536000, immutable' },
    customMetadata: { ownerId: user.id }
  })
  return { key }
})
