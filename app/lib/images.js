
export function imageUrl(key) {
  if (!key) return ''
  return `/media/${key.split('/').map(encodeURIComponent).join('/')}`
}

export async function compressToWebp(file, { maxDimension = 1400, quality = 0.82 } = {}) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Selecciona un archivo de imagen.')
  if (file.size > 15 * 1024 * 1024) throw new Error('La imagen original supera 15 MB.')

  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { alpha: false })
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(result => result ? resolve(result) : reject(new Error('No se pudo convertir la imagen a WebP.')), 'image/webp', quality)
  })
  if (blob.type !== 'image/webp') throw new Error('El navegador no pudo generar WebP.')
  if (blob.size > 5 * 1024 * 1024) throw new Error('La imagen optimizada supera 5 MB.')
  return new File([blob], `${Date.now()}.webp`, { type: 'image/webp' })
}

function extractErrorMessage(result, fallback) {
  if (typeof result?.statusMessage === 'string' && result.statusMessage) return result.statusMessage
  if (typeof result?.message === 'string' && result.message) return result.message
  if (typeof result?.error === 'string' && result.error) return result.error
  return fallback
}

export async function uploadProductImage(file, supabase) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) throw new Error('Inicia sesión para subir imágenes.')
  const webp = await compressToWebp(file)
  const response = await fetch('/api/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'image/webp' },
    body: webp
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(extractErrorMessage(result, 'No se pudo subir la imagen.'))
  return result.key
}

export async function deleteProductImage(key, supabase) {
  if (!key) return
  const { data: { session } } = await supabase.auth.getSession()
  const response = await fetch(`/api/upload?key=${encodeURIComponent(key)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${session?.access_token || ''}` }
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(extractErrorMessage(result, 'No se pudo eliminar la imagen.'))
}
