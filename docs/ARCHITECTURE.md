# Arquitectura Palacio Gamer

Este proyecto adopta el estandar frontend del documento adjunto y lo adapta al monolito fullstack con Next.js App Router, TypeScript, Tailwind CSS, Zustand y MongoDB/Mongoose.

## Capas

- `src/app`: ruteo de Next.js. Las paginas deben ser pegamento fino y renderizar modulos desde `features`.
- `src/features`: dominios frontend. Cada modulo contiene sus componentes, servicios cliente, hooks y stores locales.
- `src/components`: UI global reutilizable, layouts y bloques compartidos.
- `src/core`: infraestructura transversal: API client, constantes, tipos, stores globales y servicios backend.
- `src/models`: modelos Mongoose. Es la capa Model de MVC.
- `src/app/api`: controladores HTTP. Es la capa Controller de MVC.
- `src/core/server/services`: reglas de negocio backend. Es la capa Service de MVC.
- `src/utils`: funciones puras reutilizables, como `cn`.
- `src/assets` y `public`: assets procesados y recursos publicos.

## Regla para nuevas pantallas

1. Crear el dominio en `src/features/[dominio]`.
2. Dejar `src/app/**/page.tsx` como wrapper del componente principal del dominio.
3. Usar `src/core/api/http.ts` para llamadas cliente a API.
4. Poner tipos compartidos en `src/core/types`; tipos exclusivos del dominio pueden vivir dentro del feature.
5. Usar `src/components/ui` para UI base y `src/components/shared` para bloques transversales.
6. Usar `zustand` solo para estado global o de dominio que realmente deba sobrevivir al componente.

## Route groups

Las URLs actuales se conservan porque los route groups de Next.js no forman parte del path publico:

- `(marketing)`: ecommerce publico y flujo cliente. Incluye `/`, `/catalogo`, `/carrito`, `/checkout`, `/login`, `/registro`, `/mis-compras`, `/perfil`, recuperacion de contrasena y paginas informativas.
- `(auth)`: autenticacion publica del sistema gestor. Incluye `/admin/login`.
- `(dashboard)`: rutas privadas del gestor administrativo. Incluye `/admin/dashboard` y el resto de modulos `/admin/*` posteriores al login.

La regla obligatoria es que `app` no concentre logica pesada; esa logica pasa a `features`.

## MVC fullstack

Los endpoints de `src/app/api` son controladores. No deben crecer con logica de negocio compleja. Cuando una operacion sea reutilizable o tenga reglas de negocio, moverla a `src/core/server/services`.

Flujo recomendado:

```txt
React Feature -> core/api/http -> app/api route controller -> core/server/service -> models -> MongoDB
```

## Convenciones

- Componentes en PascalCase.
- Hooks y funciones en camelCase.
- Barriles `index.ts` en cada feature.
- Componentes client solo con `"use client"` cuando usen estado, efectos o eventos.
- Imports por alias `@/*` en lugar de rutas relativas largas.
- Clases condicionales con `cn()` desde `src/utils/cn.ts`.
