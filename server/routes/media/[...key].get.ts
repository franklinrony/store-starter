export default defineEventHandler(async (event) => {
  const key = getRouterParam(event, 'key') || ''
  if (!key.startsWith('products/') || key.includes('..')) throw createError({ statusCode: 404, statusMessage: 'Not found' })
  const env = event.context.cloudflare.env
  const object = await env.IMAGES.get(key)
  if (!object) throw createError({ statusCode: 404, statusMessage: 'Not found' })
  setHeader(event, 'Content-Type', 'image/webp')
  setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
  setHeader(event, 'ETag', object.httpEtag)
  return object.body
})
