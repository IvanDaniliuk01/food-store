# Food Store — Sistema de pedidos de comida

Trabajo Práctico Integrador de **Programación 4** (Tecnicatura Universitaria en Programación a Distancia, UTN).
Autor: **Ivan Daniliuk**.

Aplicación web para un negocio de comidas. Los clientes se registran, recorren el catálogo, arman un carrito y confirman pedidos con dirección de entrega y forma de pago. El administrador gestiona categorías, productos, stock, pedidos y usuarios desde un panel.

- **Repositorio:** https://github.com/IvanDaniliuk01/food-store
- **Video de demostración:** https://youtu.be/j9F-TqfvAT0

| Parte | Stack |
|---|---|
| `backend/` | Python · FastAPI · SQLModel · PostgreSQL (o SQLite en desarrollo) · JWT en cookie HttpOnly · bcrypt |
| `frontend/` | React 19 · TypeScript (strict) · Vite 7 · Tailwind CSS 4 · TanStack Query, Form y Table · React Router 7 · Zustand · Axios |

---

## Requisitos

| Herramienta | Versión |
|---|---|
| Python | 3.11, 3.12 o 3.13 (no 3.14: SQLModel 0.0.22 no funciona con 3.14) |
| Node.js | 20.19 o superior |
| pnpm | 9 o superior (`npm install -g pnpm`) |
| Base de datos | **Docker** (recomendado, levanta PostgreSQL 16), **o** PostgreSQL 15+ instalado, **o** nada (SQLite) |

> **Importante:** abrí el frontend en `http://localhost:5173` (no en `127.0.0.1`). La cookie de sesión solo viaja si el frontend y la API usan el mismo host.

---

## 1. Base de datos

**Opción A: PostgreSQL con Docker (recomendada).** Desde la raíz del repositorio:

```bash
docker compose up -d
```

Crea la base `foodstore_db` con usuario y contraseña `foodstore`, que es lo que trae `backend/.env.example`.

**Opción B: PostgreSQL ya instalado.** Creá un usuario y una base y ajustá `DATABASE_URL` en `backend/.env`:

```sql
CREATE USER foodstore WITH PASSWORD 'foodstore';
CREATE DATABASE foodstore_db OWNER foodstore;
```

**Opción C: SQLite (sin instalar nada).** En `backend/.env`, comentá la línea de PostgreSQL y descomentá:

```
DATABASE_URL=sqlite:///./foodstore.db
```

---

## 2. Backend

```bash
cd backend

# Entorno virtual
python -m venv .venv
# Windows (PowerShell):
.venv\Scripts\Activate.ps1
# Linux / macOS:
source .venv/bin/activate

pip install -r requirements.txt

# Variables de entorno
# Windows:  copy .env.example .env
# Linux/macOS:
cp .env.example .env

# Tablas + datos iniciales (idempotente: se puede correr varias veces)
python -m app.db.seed

# Servidor
uvicorn app.main:app --reload
```

- API: `http://localhost:8000/api/v1`
- Documentación interactiva: **http://localhost:8000/docs** (Swagger) y **http://localhost:8000/redoc**
- `backend/api.http`: 62 peticiones de prueba en orden (casos de éxito y de error) para la extensión REST Client de VS Code.

### Variables de entorno (`backend/.env`)

| Variable | Descripción | Ejemplo |
|---|---|---|
| `DATABASE_URL` | Conexión a la base | `postgresql://foodstore:foodstore@localhost:5432/foodstore_db` · desarrollo: `sqlite:///./foodstore.db` |
| `SECRET_KEY` | Firma del JWT, **mínimo 32 caracteres** | `cambiar-esta-clave-de-al-menos-32-caracteres` |
| `ALGORITHM` | Algoritmo del JWT | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Vencimiento del token y de la cookie | `30` |
| `FRONTEND_ORIGIN` | Origen permitido por CORS (con credenciales) | `http://localhost:5173` |
| `COOKIE_SECURE` *(opcional)* | `true` solo si se sirve por HTTPS | `false` |
| `TIMEZONE` *(opcional)* | Zona horaria del negocio: define los «pedidos de hoy» del resumen | `America/Argentina/Buenos_Aires` |

### Usuarios del seed

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador | `admin` | `Admin1234!` |
| Cliente de prueba | `cliente` | `Cliente1234!` |

El seed también carga 5 categorías (Pizzas, Empanadas, Hamburguesas, Bebidas, Postres) y 13 productos con stock. Dos están cargados a propósito como no vendibles: «Cerveza Rubia» (no disponible) y «Empanada de Humita» (sin stock).

---

## 3. Frontend

En otra terminal:

```bash
cd frontend
pnpm install

# Windows:  copy .env.example .env
cp .env.example .env

pnpm build   # verifica los tipos (tsc) y compila
pnpm dev     # http://localhost:5173
```

### Variables de entorno (`frontend/.env`)

| Variable | Descripción | Ejemplo |
|---|---|---|
| `VITE_API_URL` | URL base de la API | `http://localhost:8000/api/v1` |

---

## Funcionalidades

**Cliente**
- Registro (con inicio de sesión automático) y login con TanStack Form y validación en el cliente.
- Catálogo paginado en el servidor (12 por página), con búsqueda con debounce, filtro por categoría, skeleton de carga y estado vacío. La búsqueda, el filtro y la página quedan en la URL. Los productos no disponibles o sin stock se muestran con el botón deshabilitado.
- Carrito persistido en el navegador, con tope de cantidad según el stock. Antes de confirmar se **revalida contra el servidor**: si cambió el precio, avisa; si un producto se quedó sin stock o dejó de venderse, bloquea la compra y ofrece «Ajustar carrito».
- Checkout con dirección, forma de pago (efectivo o transferencia) y notas. Al confirmar vacía el carrito y lleva a «Mis pedidos». Si se entra sin sesión, pasa por el login y vuelve al checkout con el carrito intacto.
- «Mis pedidos»: listado con filtro por estado, detalle en un modal y cancelación (solo en `PENDIENTE`).

**Administrador** (`/admin`)
- Resumen: tarjetas con pendientes, en preparación, entregados, cancelados, pedidos de hoy e ingresos de los pedidos entregados.
- Pedidos: tabla con paginación en el servidor y filtro por estado. Muestra solo los botones de las transiciones válidas; cancelar pide confirmación y restituye el stock.
- Productos y categorías: ABM con TanStack Table (orden por columna, paginación en el cliente) y TanStack Form. Los productos tienen un botón «Stock» para cambiar stock y disponibilidad.
- Usuarios: activar y desactivar. El botón «Desactivar» no aparece en la fila del propio administrador.

---

## Arquitectura

### Backend: módulos por dominio y capas

```
backend/app/
├── main.py                 FastAPI, CORS con credenciales, routers bajo /api/v1
├── core/                   config, database, security, deps, unit_of_work, base_repository, tiempo
├── modules/
│   ├── auth/               router · service · schemas (usa el modelo Usuario)
│   ├── usuarios/           models · schemas · repository · unit_of_work · service · router
│   ├── categorias/         ídem
│   ├── productos/          ídem
│   └── pedidos/            ídem (su Unit of Work expone pedidos y productos)
└── db/seed.py              carga idempotente
```

`Router → Service → Unit of Work → Repository → Model`. El Router obtiene el Service con `Depends(get_<modulo>_service)` y traduce las excepciones de dominio a `HTTPException`. El Service abre `with self.uow as uow:`, aplica las reglas y devuelve el schema de salida dentro del bloque. El **único `commit()`** está en `UnitOfWork.__exit__`, que hace rollback si hubo una excepción.

**Pedidos (RN-01 a RN-06).** El pedido se crea en una sola transacción: por cada ítem se verifica, se descuenta el stock y se crea la línea copiando nombre y precio. Si cualquier ítem falla, no se persiste nada, tampoco el stock ya descontado. En PostgreSQL la fila del producto se bloquea con `SELECT … FOR UPDATE` para que dos pedidos simultáneos no vendan el mismo stock. El mapa de transiciones vive en el Service como diccionario. Al cancelar, el stock se restituye en la misma transacción, aunque el producto ya esté dado de baja.

### Frontend: organización por features

```
frontend/src/
├── shared/   api (axiosInstance, handleApiError, queryClient) · ui · components · layout · utils
├── features/ auth · categorias · productos · usuarios · pedidos   (pages, components, hooks, api, types)
├── store/    authStore · cartStore (Zustand + persist)
└── routes/   AppRouter · ProtectedRoute
```

- **Estado del servidor:** TanStack Query (`useQuery`/`useMutation` con `invalidateQueries`). **Estado del cliente:** Zustand (`authStore` persiste solo el usuario, nunca el token; `cartStore` persiste los ítems).
- **Axios:** `withCredentials: true` e interceptor. Ante un 401 (fuera de `/auth/token` y `/auth/me`) o una «Cuenta de usuario desactivada», limpia la sesión y `ProtectedRoute` redirige a `/login`.
- El único `useEffect` de la app es `checkSession` al montar.

---

## Decisiones de diseño

Las decisiones que el enunciado dejaba abiertas están documentadas en [`docs/decisiones-de-diseno.md`](docs/decisiones-de-diseno.md) y [`docs/adr/`](docs/adr/). El glosario del dominio está en [`CONTEXT.md`](CONTEXT.md). Las principales:

- **Nombre de categoría único sin distinguir mayúsculas** («Pizzas» = «PIZZAS» = «pizzas»), también contra categorías dadas de baja.
- **`/pedidos/{id}/cancelar` es solo del dueño del pedido**, aunque sea admin. El admin cancela pedidos ajenos con `/pedidos/{id}/estado`.
- **«Pedidos de hoy»** se calcula con la zona horaria del negocio (`TIMEZONE`), no en UTC.
- **`PedidoRead` incluye `usuario_username`**, un campo extra que el panel usa para mostrar el cliente.
- **PUT de producto:** la categoría solo se valida cuando el PUT la cambia. Se puede editar el precio de un producto cuya categoría se dio de baja.
- **Búsqueda** con `ILIKE`: en PostgreSQL respeta tildes y eñes; en SQLite solo distingue mayúsculas en letras ASCII.
- **Imágenes:** si una URL no carga, la tarjeta muestra un placeholder con la inicial del producto.
