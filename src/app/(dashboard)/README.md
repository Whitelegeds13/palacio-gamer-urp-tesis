Rutas privadas del sistema gestor administrativo.

Este grupo contiene el namespace `/admin/*` despues del login, por ejemplo:

- `/admin/dashboard`
- `/admin/products`
- `/admin/sales`
- `/admin/system/*`

Las paginas deben ser wrappers delgados y renderizar modulos desde `src/features`.
