# TPI Food Store — Decisiones de diseño (sesión de grilling, 2026-11-01)

Todo lo que el enunciado (`TPI_Food_Store.pdf`, 23 págs.) fija se implementa tal cual. Esta lista cubre solo lo que el PDF dejaba abierto.

## Entorno y entrega
1. **Desde cero** (no hay proyecto de seguridad de la materia); auth/usuarios siguen igual la especificación.
2. **PostgreSQL por defecto** en `.env.example` + `docker-compose.yml` solo para la base; SQLite documentado como alternativa de una línea. Se prueba con ambas.
3. **Repo público** `IvanDaniliuk01/food-store` (monorepo `backend/` + `frontend/`) creado con `gh` si hay permisos; si no, zip para subir a mano. Zip sin `node_modules`, `venv`, `.env`.
4. **Verificación**: `api.http` dentro del repo; pytest y E2E Playwright solo para verificar, fuera de la entrega.
5. **Guion del video** (`guion_video.md`, fuera del zip).
6. **Versiones exactas** verificadas: Python 3.12, FastAPI 0.115.x, SQLModel 0.0.22, psycopg2-binary 2.9.x, python-jose 3.5.0, passlib 1.7.4 + bcrypt 4.0.1; React 19, TS 5.9, Vite 7, Tailwind 4, Query 5, Form 1, Table 8, Router 7, Zustand 5, Axios 1. `.python-version` y `engines` Node ≥ 20.19.

## Backend
7. **Nombre de categoría** único sin distinguir mayúsculas, comparado con `strip().casefold()` en el Service, incluso contra inactivas (ADR 0001).
8. **Restitución de stock** al cancelar aunque el producto esté dado de baja.
9. **`/cancelar` solo para el dueño** (admin incluido sobre sus propios pedidos); el admin cancela pedidos ajenos por `/estado`. Ajeno → 403.
10. **Pedidos de hoy** según `TIMEZONE` (default `America/Argentina/Buenos_Aires`), convertido a rango UTC.
11. **PUT producto**: la categoría solo se valida (404 si inactiva) cuando el PUT la cambia.
12. **Límites**: descripcion ≤ 500 (opcional); imagen_url opcional, http(s), ≤ 500; nombre de producto 2–150; notas ≤ 300; full_name 2–100; username 3–50 `[A-Za-z0-9._-]`; montos redondeados a 2 decimales, precio_base con máximo 2 decimales.
13. **`PedidoRead` + `usuario_username`** (campo extra aditivo).
14. **Cookie** `access_token`: HttpOnly, SameSite=Lax, path=/, max_age 30 min, `Secure` según `COOKIE_SECURE`. README: usar `localhost` en ambas URLs.
15. **Tablas** con `create_all_tables()` en el lifespan y en el seed; sin Alembic.
16. `estado`/`forma_pago` como `str` en tabla y `Enum` en schemas; `updated_at` se actualiza en cada cambio; 422 con el formato por defecto de FastAPI; orden: productos y categorías por nombre, pedidos del más nuevo al más viejo; búsqueda con `ilike`.
17. **Seed**: `admin / Admin1234!` + `cliente / Cliente1234!`, sin pedidos; 5 categorías (Pizzas, Empanadas, Hamburguesas, Bebidas, Postres), unos 12 productos con imágenes de Unsplash, uno con `disponible = false` y otro con `stock = 0`. Idempotente.

## Frontend
18. **Catálogo**: muestra todos los activos; los no vendibles, con el botón deshabilitado y la etiqueta "No disponible" / "Sin stock". 12 por página, búsqueda con debounce de 300 ms, filtros y página sincronizados con la URL; al cambiar un filtro vuelve a la página 1. Desplegable solo con categorías activas. Placeholder si la imagen falla.
19. **Carrito**: revalida precio, stock y vendibilidad contra el servidor en `/carrito` y `/checkout`, y avisa de los cambios. Tope de cantidad = stock conocido, mínimo 1. Un 400 al confirmar muestra el `detail` y refresca.
20. **Registro** → inicia sesión automáticamente y vuelve al origen. **Checkout sin sesión** → `/login` y regreso a `/checkout` con el carrito intacto.
21. **Detalle de pedido** en un Modal con `useQuery(['pedidos', id])`, compartido por cliente y admin.
22. **Admin pedidos**: paginación en el servidor (`manualPagination`), filtro por estado, columna de cliente, botones solo para las transiciones válidas (mapa espejo del Service), cancelar con confirmación; invalida `pedidos`, `resumen` y `productos`.
23. **ABM productos**: botón "Stock" → Modal con TanStack Form → `PATCH /stock`.
24. **Baja de categoría** permitida, con aviso de N productos activos que seguirán visibles.
