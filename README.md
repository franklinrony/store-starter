# Store Starter 2.2 — Nuxt + Cloudflare Workers

Plantilla educativa para que cada emprendedor despliegue su propia tienda/catálogo independiente. Cada negocio tiene su propio proyecto Supabase, bucket R2, Worker/aplicación Nuxt y dominio.

## Infografías de arquitectura

- `docs/infografias/01-mapa-componentes-nuxt-cloudflare.png`: mapa de componentes Nuxt, tienda pública, administración e infraestructura.
- `docs/infografias/02-arquitectura-infraestructura-independiente.png`: despliegue independiente por negocio y flujo GitHub → CI/CD → Cloudflare Workers → Supabase/R2.

## Stack y arquitectura

- **Frontend y SSR:** Nuxt 4 (Vue 3) con Nitro.
- **Runtime y despliegue:** Cloudflare Workers (preset `cloudflare_module`). El mismo Worker sirve páginas SSR, recursos estáticos y endpoints `/api/*`.
- **Datos y autenticación:** Supabase PostgreSQL + Auth + Row Level Security.
- **Imágenes:** Cloudflare R2 privado, servido mediante `/media/*` en la aplicación Nuxt.
- **Repositorio y CI/CD:** GitHub + Wrangler / integración de despliegue de Cloudflare Workers.

Ya no se despliega un frontend separado en Cloudflare Pages ni un Worker separado para imágenes. Las rutas que antes vivían en `worker/src/index.js` se integraron en `server/api/` y `server/routes/`.

## Guía para asistentes de IA

Antes de personalizar esta plantilla con un LLM, leer `AGENTS.md`. Define qué puede cambiarse mediante configuración, qué constituye una extensión funcional y qué límites de arquitectura y seguridad deben preservarse.

## Qué incluye

- Catálogo público con categorías, búsqueda y páginas individuales de producto.
- SSR para el catálogo y el detalle de producto, con metadatos HTML iniciales.
- Pedidos por WhatsApp (sin carrito ni pasarela de pago).
- Panel privado para administrar productos, disponibilidad manual y atributos configurables por negocio.
- Compresión de imágenes en el navegador a WebP.
- Endpoints Nuxt protegidos para carga/eliminación de imágenes y lectura desde R2.
- Supabase Auth y políticas RLS.
- Configuración visual y comercial en `app/config/business.config.json`.

## Arquitectura por tienda

Cada participante crea sus propios recursos:
1. Un repositorio GitHub a partir de esta plantilla.
2. Un proyecto Supabase.
3. Un bucket R2.
4. Un Worker Cloudflare que ejecuta Nuxt y tiene el binding R2.
5. Un dominio propio (opcional durante las pruebas).

No se comparte la base de datos ni el almacenamiento entre emprendedores.

## Requisitos

- Node.js 20 o superior (recomendado Node 22 LTS).
- npm.
- Cuenta GitHub, Supabase y Cloudflare.

## 1. Configurar Supabase

1. Crear un proyecto Supabase.
2. Abrir SQL Editor y ejecutar `supabase/migrations/0001_initial_schema.sql`. Para una base existente que ya ejecutó la versión anterior, ejecutar también `0002_product_attributes_and_availability.sql`.
3. En Authentication > Users, crear manualmente el usuario administrador.
4. Copiar el UUID y ejecutar:

```sql
insert into public.profiles (id, role)
values ('UUID_DEL_USUARIO_ADMIN', 'admin');
```

5. Desactivar los registros públicos (Signups) en Authentication > Settings.
6. Copiar Project URL y anon/publishable key desde Project Settings > API.

No colocar nunca la `service_role` key en el navegador, variables públicas ni repositorio.

## 2. Configurar Nuxt localmente

Copiar `.env.example` a `.env` y completar:

```env
NUXT_PUBLIC_SUPABASE_URL=https://TU_PROYECTO.supabase.co
NUXT_PUBLIC_SUPABASE_ANON_KEY=TU_ANON_KEY
```

Instalar dependencias y ejecutar:

```bash
npm install
npm run dev
```

Nuxt sirve el catálogo, páginas de producto y panel administrativo usando las variables de `.env`. Las variables `NUXT_PUBLIC_*` son claves públicas para el cliente; nunca usar aquí `service_role`. En `npm run dev` no está disponible el binding R2 (`IMAGES`), por lo que la subida y lectura de imágenes mediante `/api/upload` y `/media/*` requiere ejecutar `npm run preview` o desplegar en Cloudflare Workers.

## 3. Configurar R2 y Cloudflare Workers

### 3.1 Crear el bucket R2 desde cero (Free Tier)

1. Entrar al panel de Cloudflare (`https://dash.cloudflare.com`) e iniciar sesión.
2. En el menú lateral izquierdo, abrir **R2 Object Storage** (si es la primera vez, completar la activación de R2; Cloudflare solicita método de pago para verificación, pero incluye gratis **10 GB/mes** de almacenamiento, **1 millón** de operaciones Clase A, **10 millones** Clase B y **$0** de tráfico de salida mientras no se superen esos límites).
3. Hacer clic en **Create bucket**.
4. Escribir un nombre usando **solo letras minúsculas, números y guiones** (sin mayúsculas, espacios ni guiones bajos), por ejemplo `store-starter-images` o `mi-tienda-images`.
5. Dejar la ubicación en **Automatic** y la clase de almacenamiento en **Standard** (requerida para el nivel gratuito).
6. Hacer clic en **Create bucket**.
7. **Importante (seguridad):** dejar el bucket **privado**; no habilitar el subdominio público `r2.dev`. La aplicación Nuxt servirá las imágenes de forma controlada en `/media/*`.

### 3.2 Configurar `wrangler.jsonc` y variables

1. Editar `wrangler.jsonc` y confirmar que `r2_buckets[0].bucket_name` tenga el nombre real del bucket creado (por defecto viene `store-starter-images`; cambiarlo si elegiste otro nombre). No coloques tus URLs o claves de Supabase dentro de `wrangler.jsonc`: el archivo incluye `"keep_vars": true` para que cada despliegue respete las variables configuradas en el panel de Cloudflare.
2. Configurar estas variables en **Cloudflare Workers > Settings > Variables and Secrets**:
   - `NUXT_PUBLIC_SUPABASE_URL`: URL del proyecto Supabase (usada tanto por el cliente Nuxt como por las rutas de servidor; mantiene compatibilidad con `SUPABASE_URL`).
   - `NUXT_PUBLIC_SUPABASE_ANON_KEY`: clave pública anon/publishable (usada tanto por el cliente Nuxt como por las rutas de servidor; mantiene compatibilidad con `SUPABASE_ANON_KEY`).
   - Nunca colocar aquí la clave `service_role`.
3. Para desarrollo local (`npm run dev` y `npm run preview`), usar `.env` o `.dev.vars` (ambos ignorados por Git). No versionar `.env` ni `.dev.vars`.

El binding R2 `IMAGES` ya está declarado en `wrangler.jsonc` y apunta al bucket privado.

## 4. Desarrollo, previsualización y despliegue

```bash
npm run dev
npm run preview
npm run deploy
```

- `npm run dev`: servidor Nuxt de desarrollo.
- `npm run preview`: compila para Cloudflare y ejecuta Wrangler localmente.
- `npm run deploy`: compila y despliega el Worker.
- `npm run cf-typegen`: genera tipos de bindings Wrangler.

### Despliegue automático con Cloudflare Workers Builds (recomendado para no técnicos)

No necesitas crear archivos de GitHub Actions manualmente; Cloudflare puede compilar y desplegar cada cambio de tu repositorio:

1. En Cloudflare Dashboard ir a **Workers & Pages** → **Create** → **Workers** → **Import a repository** y conectar tu cuenta de GitHub.
2. Seleccionar el repositorio de la tienda.
3. En la configuración de compilación indicar:
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
4. En **Variables and Secrets** añadir `NUXT_PUBLIC_SUPABASE_URL` y `NUXT_PUBLIC_SUPABASE_ANON_KEY` (nunca usar `service_role`).
5. Verificar que en **Bindings** aparezca el binding R2 `IMAGES` apuntando al bucket creado (Wrangler lo toma automáticamente de `wrangler.jsonc`).
6. Guardar y desplegar; a partir de ahí, cada cambio en la rama principal volverá a publicar automáticamente la tienda.

El dominio personalizado se configura directamente en el Worker de Cloudflare. No se crea un proyecto Cloudflare Pages separado.

## 5. Flujo de imágenes

1. El navegador reduce la imagen y la convierte a WebP.
2. Envía `POST /api/upload` con el JWT de Supabase.
3. Nuxt valida sesión y rol `admin` consultando Supabase Auth y `profiles`.
4. Nuxt valida el tipo, tamaño y firma básica WebP y guarda el objeto en R2 usando el binding `IMAGES`.
5. La tabla `products` conserva campos comunes, `available` para visibilidad/estado y `attributes` (JSONB) para características específicas. La definición de campos se controla en `app/config/business.config.json`.
6. La base de datos conserva la clave del objeto (`products/{userId}/{uuid}.webp`).
7. El navegador muestra la imagen mediante `GET /media/{key}`, servido por el mismo Worker Nuxt.
8. `DELETE /api/upload?key=...` valida que el objeto pertenezca al administrador autenticado antes de eliminarlo.

La comprobación WebP actual valida la firma del contenedor, no decodifica completamente el contenido. Antes de producción conviene añadir decodificación/verificación robusta, límites de tasa, observabilidad y alertas.

## 6. SSR y SEO

- El catálogo se obtiene desde `server/api/catalog.get.ts` durante el renderizado.
- Cada producto tiene una ruta `/producto/:slug` con consulta SSR y metadatos propios.
- El SSR genera HTML inicial con contenido, mejorando la disponibilidad del catálogo para rastreadores y previsualizaciones sociales.
- El catálogo y las fichas de producto incluyen `canonical`, Open Graph y datos estructurados JSON-LD (`Store` y `Product`/`Offer` con `additionalProperty` para atributos dinámicos). Como extensión futura puede añadirse `sitemap.xml` y `robots.txt`.

## 7. Personalización comercial

Editar `app/config/business.config.json` para cambiar:
- Nombre, descripción, logo y contacto.
- WhatsApp, moneda y locale.
- Colores y tipografía.
- Hero, textos e imagen comercial.
- Visibilidad de precios, categorías y funcionalidades.

Para cambiar de rubro (repostería, zapatería, ropa, tecnología, artesanías, etc.), conserva la estructura y lógica común. Cambia textos, imágenes, colores y datos del catálogo. Define los atributos específicos mediante `productAttributes.fields`; sus valores se guardan en `products.attributes` (JSONB), sin añadir columnas por cada rubro.

## Seguridad y limitaciones

- Las tablas mantienen RLS habilitado.
- Visitantes anónimos pueden leer productos y categorías; los productos no disponibles se muestran con su estado, pero no permiten iniciar consultas/pedidos.
- El administrador debe existir en `auth.users` y tener `profiles.role = 'admin'`.
- El usuario no puede autoasignarse el rol.
- Las rutas de carga y eliminación validan JWT y rol admin en servidor.
- El bucket R2 permanece privado; la aplicación sirve las imágenes.
- La carga limita a 5 MB y comprueba firma básica WebP. La lectura del cuerpo aún no implementa streaming con límite incremental; revisar antes de producción.
- Un solo administrador por tienda.
- Disponibilidad manual (disponible/no disponible) y atributos específicos guardados en JSONB.
- No hay carrito, pagos online, inventario por cantidades/variantes ni facturación.
- Se retiró el Cron Trigger que consultaba Supabase: no era una garantía fiable para evitar pausas de proyectos Free y no es parte esencial del catálogo.

## Validación antes de publicar

- Crear administrador y comprobar login/logout.
- Comprobar que visitantes no pueden modificar productos.
- Comprobar que usuarios no administradores no pueden subir/eliminar imágenes.
- Probar carga WebP, formato no permitido y archivo demasiado grande.
- Verificar que `/media/*` solo sirve claves bajo `products/`.
- Verificar SSR en `/` y `/producto/:slug` con `curl` y revisar el HTML recibido.
- Probar tienda en móvil y escritorio.
- Ejecutar Lighthouse / PageSpeed y corregir problemas de imágenes, accesibilidad y rendimiento.

## Personalizar el hero

La sección principal se configura en `hero` dentro de `app/config/business.config.json`: `enabled`, `eyebrow`, `title`, `subtitle`, `image`, `position`, `overlay`, `buttonText` y `textAlignment`. Para imágenes locales, usa `public/images/` y una ruta como `/images/hero-bakery.webp`. Se recomienda WebP, ancho aproximado de 1600–2000 px y peso reducido.
