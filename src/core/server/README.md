# Backend MVC en el monolito Next.js

Este proyecto mantiene Next.js como monolito fullstack. Para mezclar MVC con la arquitectura por features del frontend, el backend se organiza asi:

- **Model**: `src/models/*` contiene esquemas Mongoose y reglas de persistencia.
- **Controller**: `src/app/api/**/route.ts` actua como controlador HTTP de Next.js.
- **Service**: `src/core/server/services/*` concentra reglas de negocio reutilizables entre endpoints.
- **Repository**: `src/core/server/repositories/*` queda reservado para consultas complejas o compartidas.

Regla: los `route.ts` deben validar entrada/salida y delegar logica de negocio pesada a servicios. Las vistas React no importan modelos de Mongoose ni servicios server-only.

