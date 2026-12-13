# AGENTS.md — Reglas para personalizar Store Starter con IA

Este archivo es la guía principal para cualquier LLM o agente de programación que modifique esta plantilla.

## 1. Objetivo y alcance

Store Starter es una plantilla educativa para publicar catálogos comerciales independientes. Cada emprendedor despliega su propia instancia, base de datos, almacenamiento, aplicación Nuxt desplegada en Worker y dominio.

El objetivo de la versión base es mostrar productos y recibir consultas/pedidos por WhatsApp. **No convertirla en una plataforma de comercio electrónico transaccional.**

### Funcionalidades incluidas
- Catálogo público con categorías, búsqueda y fichas individuales.
- Panel administrativo protegido para gestionar productos.
- Autenticación de administrador con Supabase Auth.
- PostgreSQL y políticas RLS.
- Imágenes WebP almacenadas en R2 y servidas por rutas Nuxt en el mismo Worker.
- Contacto y pedidos por WhatsApp.
- Aplicación Nuxt 4 (Vue 3) desplegada en Cloudflare Workers.

### Fuera de alcance salvo autorización explícita
- Carrito de compras y checkout.
- Pasarelas de pago, cobros o suscripciones.
- Inventario avanzado por cantidades, variantes, múltiples almacenes o ERP. La disponibilidad manual sí forma parte del MVP.
- Facturación electrónica.
- Multiempresa dentro de una misma instalación.
- Registro público de administradores o clientes.

No agregues estas funciones por iniciativa propia.

## 2. Regla principal: personalizar antes de programar

Antes de modificar componentes Vue, revisa si el cambio puede resolverse mediante:
1. `app/config/business.config.json`
2. Imágenes y otros recursos en `public/`
3. Contenido de productos y categorías en Supabase. Los campos comunes viven en columnas; atributos específicos se guardan en `products.attributes` (JSONB). `available=false` no oculta el producto: la interfaz muestra “No disponible” y bloquea el contacto/pedido.
4. Variables de entorno documentadas.

Para cambiar de rubro (repostería, zapatería, ropa, tecnología, artesanías, etc.), conserva la estructura y la lógica común. Cambia textos, imágenes, colores, moneda, contacto y datos del catálogo.

El hero es configurable mediante `hero` en `business.config.json`: imagen, textos, encuadre, overlay, alineación y texto del botón. No codifiques el nombre de un negocio, sus colores o sus fotografías directamente en los componentes.

## 3. Dos niveles de personalización

### Nivel A — Personalización comercial (permitida sin cambiar arquitectura)
Ejemplos:
- Cambiar el rubro y nombre del negocio.
- Cambiar logo, hero, fotografías, textos y colores.
- Ajustar categorías y productos.
- Cambiar moneda, locale y WhatsApp.
- Ocultar o mostrar elementos ya soportados por la configuración.

En este nivel, modifica preferentemente JSON y recursos estáticos. No cambies SQL, RLS ni rutas de servidor.

### Nivel B — Extensión funcional (requiere análisis y aprobación)
Ejemplos:
- Añadir tallas, colores, materiales, sabores, dimensiones o variantes.
- Añadir atributos específicos a una ficha de producto mediante `productAttributes.fields` en `business.config.json`; no crear columnas SQL por cada negocio.
- Cambiar el flujo de carga de imágenes.
- Incorporar nuevos roles o permisos.
- Añadir una función que afecte persistencia o seguridad.

Antes de implementar una extensión:
1. Explica qué cambia para el usuario.
2. Identifica los componentes afectados: configuración, base de datos, RLS, rutas de servidor, panel administrativo y ficha pública.
3. Propón el modelo de datos y una migración SQL si corresponde.
4. Conserva compatibilidad con tiendas que no usen ese atributo.
5. Espera aprobación si la extensión cambia el alcance acordado.

No simules variantes o atributos en el frontend si no se guardan y validan correctamente.

## 4. Arquitectura que se debe preservar

- Aplicación: Nuxt 4 sobre Vue 3 (SSR y rutas de servidor).
- Datos y autenticación: Supabase PostgreSQL + Auth + RLS.
- Runtime: Cloudflare Workers mediante Nitro (`cloudflare_module`).
- Archivos: Cloudflare R2.
- Hosting: Cloudflare Workers (un solo despliegue para SSR, recursos estáticos y API).
- Repositorio y despliegue: GitHub + CI/CD.

Cada tienda es una instalación independiente. No introduzcas un backend central multi-tenant ni compartas recursos entre emprendedores.

No reemplaces tecnologías ni agregues dependencias grandes sin justificar el beneficio y pedir aprobación.

## 5. Límites de seguridad — no modificar a la ligera

- Nunca incluir `service_role`, secretos, contraseñas ni tokens privados en el frontend, JSON público o repositorio.
- No permitir que un usuario se asigne el rol `admin`.
- Mantener RLS habilitado y revisar cada política al cambiar tablas o consultas.
- Las rutas de servidor Nuxt deben autenticar el JWT con Supabase Auth y verificar el rol del usuario antes de cargar o eliminar archivos.
- No confiar en validaciones hechas únicamente en Vue.
- Mantener el bucket R2 privado; las imágenes públicas se sirven mediante la ruta `/media/` del Worker.
- Validar tipo y tamaño de archivo en el servidor.
- No eliminar ni debilitar controles de autorización para facilitar una demostración.

CORS no sustituye autenticación ni autorización. Si se modifica CORS, evalúa también qué solicitudes acepta el Worker en el servidor.

## 6. Reglas de diseño y experiencia

- Mantener un diseño responsive y mobile-first.
- La tienda debe ser clara, rápida y enfocada en descubrir productos y contactar al negocio.
- Mantener el hero configurable, no obligatorio si `hero.enabled` es `false`.
- Mantener las fichas de producto como páginas individuales. Mostrar productos no disponibles con su estado y desactivar consultas/pedidos por WhatsApp.
- Las fichas deben mostrar solo atributos que existan y estén soportados por los datos.
- No añadir carrito ni checkout.
- Optimizar imágenes: preferir WebP, dimensiones adecuadas y carga diferida para imágenes fuera del primer viewport.
- No sacrificar legibilidad, accesibilidad o rendimiento por efectos visuales.

## 7. Forma de trabajar del LLM

Antes de editar:
1. Lee este archivo y el `README.md`.
2. Inspecciona los componentes y servicios relacionados con el cambio.
3. Resume brevemente el cambio propuesto y los archivos que tocará.
4. Evita refactorizaciones no relacionadas.

Al editar:
- Haz cambios pequeños y coherentes.
- Reutiliza componentes y estilos existentes.
- Mantén nombres y convenciones del proyecto.
- No dupliques lógica de negocio.
- No inventes variables de entorno, endpoints, columnas ni políticas.
- Actualiza `config.schema.json` cuando cambie la estructura de `business.config.json`.
- Actualiza el README cuando cambie la configuración o el despliegue.

Después de editar:
- Ejecuta `npm run build` desde la raíz del proyecto si el entorno lo permite.
- Comprueba JSON y sintaxis JavaScript de los archivos modificados.
- Si no puedes ejecutar una prueba, dilo expresamente; no afirmes que pasó.
- Resume archivos modificados, pruebas realizadas y limitaciones pendientes.

## 8. Criterio para aceptar un cambio

Un cambio se acepta si:
- Resuelve la necesidad del negocio sin romper otros rubros.
- No altera la arquitectura sin aprobación.
- No introduce carrito, checkout ni pagos.
- Mantiene seguridad y RLS.
- Funciona en móvil y escritorio.
- La configuración está documentada y validada.
- El build y las pruebas aplicables pasan, o se documenta claramente qué quedó sin probar.

## 9. Reglas de Nuxt y Cloudflare

- Mantener Nuxt 4 y el preset Nitro `cloudflare_module`; no volver a Vue + Vite ni desplegar el frontend en Pages por separado.
- Las páginas públicas del catálogo y producto deben conservar SSR y metadatos específicos.
- Leer el binding R2 desde `event.context.cloudflare.env.IMAGES` dentro de rutas de servidor.
- Las credenciales Supabase del lado servidor se leen de bindings/variables del Worker. La clave anon es pública; nunca usar `service_role`.
- Mantener rutas `/api/upload`, `/media/*`, `/api/catalog` y `/api/products/:slug` coherentes con sus consumidores.
- No recrear un Worker independiente para imágenes salvo que exista una razón operativa demostrable.
- El Cron de actividad Supabase fue retirado; no reintroducirlo como garantía para impedir pausas del plan Free.
