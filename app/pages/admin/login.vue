<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from '#imports'
const supabase = useSupabase()
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)
const checkingSession = ref(true)
const router = useRouter()

onMounted(async () => {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (session) {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .maybeSingle()
      if (!profileError && profile?.role === 'admin') {
        return router.replace('/admin')
      }
    }
  } finally {
    checkingSession.value = false
  }
})
async function login() {
  loading.value = true; error.value = ''
  const { error: authError } = await supabase.auth.signInWithPassword({ email: email.value, password: password.value })
  loading.value = false
  if (authError) error.value = 'No se pudo iniciar sesión. Verifica tus credenciales.'
  else router.push('/admin')
}
</script>

<template>
  <section class="auth-card">
    <NuxtLink to="/" class="back-link">← Volver a la tienda</NuxtLink>
    <span class="eyebrow">ADMINISTRACIÓN</span><h1>Iniciar sesión</h1><p class="muted">Acceso exclusivo para el administrador de la tienda.</p>
    <p v-if="checkingSession" class="notice">Verificando sesión...</p>
    <form v-else @submit.prevent="login">
      <label>Correo electrónico<input v-model="email" type="email" autocomplete="username" required /></label>
      <label>Contraseña<input v-model="password" type="password" autocomplete="current-password" required /></label>
      <p v-if="error" class="notice error">{{ error }}</p>
      <button class="button" :disabled="loading">{{ loading ? 'Ingresando...' : 'Ingresar' }}</button>
    </form>
  </section>
</template>
