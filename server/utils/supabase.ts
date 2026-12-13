import { createClient } from '@supabase/supabase-js'

export function getCloudflareEnv(event: any): Record<string, any> | undefined {
  return (event.context as { cloudflare?: { env?: Record<string, any> } }).cloudflare?.env
}

export function getSupabaseCredentials(event: any) {
  const cfEnv = getCloudflareEnv(event)
  const runtimeConfig = useRuntimeConfig(event)
  const procEnv = typeof process !== 'undefined' ? process.env : undefined

  const url = String(
    cfEnv?.NUXT_PUBLIC_SUPABASE_URL ||
    cfEnv?.SUPABASE_URL ||
    runtimeConfig.public?.supabaseUrl ||
    procEnv?.NUXT_PUBLIC_SUPABASE_URL ||
    procEnv?.SUPABASE_URL ||
    ''
  ).trim()

  const anonKey = String(
    cfEnv?.NUXT_PUBLIC_SUPABASE_ANON_KEY ||
    cfEnv?.SUPABASE_ANON_KEY ||
    runtimeConfig.public?.supabaseAnonKey ||
    procEnv?.NUXT_PUBLIC_SUPABASE_ANON_KEY ||
    procEnv?.SUPABASE_ANON_KEY ||
    ''
  ).trim()

  if (!url || !anonKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Falta configurar NUXT_PUBLIC_SUPABASE_URL y NUXT_PUBLIC_SUPABASE_ANON_KEY.'
    })
  }

  return { url, anonKey }
}

export function createServerSupabase(event: any) {
  const { url, anonKey } = getSupabaseCredentials(event)
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
}
