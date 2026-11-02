"""Carga inicial idempotente: usuarios, categorías y productos.

Uso: python -m app.db.seed
Volver a ejecutarlo no duplica nada: cada registro se busca por su clave natural antes de crearlo.
"""

from sqlmodel import Session, select

from app.core.database import create_all_tables, session_factory
from app.core.security import hash_password
from app.modules.categorias.models import Categoria
from app.modules.productos.models import Producto
from app.modules.usuarios.models import Usuario

USUARIOS = [
    {"username": "admin", "full_name": "Administrador Food Store", "email": "admin@foodstore.com",
     "password": "Admin1234!", "role": "admin"},
    {"username": "cliente", "full_name": "Cliente de Prueba", "email": "cliente@foodstore.com",
     "password": "Cliente1234!", "role": "user"},
]

CATEGORIAS = [
    ("Pizzas", "Pizzas a la piedra, enteras de 8 porciones"),
    ("Empanadas", "Empanadas al horno, por unidad"),
    ("Hamburguesas", "Hamburguesas de carne con papas fritas"),
    ("Bebidas", "Gaseosas, aguas y cervezas"),
    ("Postres", "Postres caseros"),
]


def _img(foto: str) -> str:
    return f"https://images.unsplash.com/{foto}?auto=format&fit=crop&w=600&q=70"


# (categoría, nombre, descripción, precio, stock, disponible, imagen)
PRODUCTOS = [
    ("Pizzas", "Pizza Muzzarella", "Salsa de tomate, muzzarella y aceitunas", 9500.0, 20, True,
     _img("photo-1513104890138-7c749659a591")),
    ("Pizzas", "Pizza Napolitana", "Muzzarella, rodajas de tomate, ajo y albahaca", 11200.0, 15, True,
     _img("photo-1574071318508-1cdbab80d002")),
    ("Pizzas", "Fugazzeta", "Muzzarella y cebolla, rellena", 12500.0, 10, True,
     _img("photo-1565299624946-b28f40a0ae38")),
    ("Empanadas", "Empanada de Carne", "Carne cortada a cuchillo", 1500.0, 60, True,
     _img("photo-1604467715878-83e57e8bc129")),
    ("Empanadas", "Empanada de Jamón y Queso", "Jamón cocido y muzzarella", 1400.0, 60, True,
     _img("photo-1628191010210-a59de33e5941")),
    ("Empanadas", "Empanada de Humita", "Choclo cremoso con salsa blanca", 1400.0, 0, True,
     _img("photo-1601050690597-df0568f70950")),
    ("Hamburguesas", "Hamburguesa Clásica", "Medallón de 180 g, lechuga, tomate y papas", 10800.0, 25, True,
     _img("photo-1568901346375-23c9450c58cd")),
    ("Hamburguesas", "Hamburguesa Doble Cheddar", "Doble medallón, cheddar y panceta, con papas", 13900.0, 18, True,
     _img("photo-1553979459-d2229ba7433b")),
    ("Bebidas", "Gaseosa Cola 1,5 L", "Botella de 1,5 litros", 3200.0, 40, True,
     _img("photo-1622483767028-3f66f32aef97")),
    ("Bebidas", "Agua sin gas 500 ml", "Botella de 500 ml", 1500.0, 50, True,
     _img("photo-1548839140-29a749e1cf4d")),
    ("Bebidas", "Cerveza Rubia 473 ml", "Lata de 473 ml", 2800.0, 30, False,
     _img("photo-1608270586620-248524c67de9")),
    ("Postres", "Flan con Dulce de Leche", "Flan casero con dulce de leche", 4200.0, 12, True,
     _img("photo-1528975604071-b4dc52a2d18c")),
    ("Postres", "Tiramisú", "Porción individual", 5600.0, 8, True,
     _img("photo-1571877227200-a0d98ea607e9")),
]


def _seed_usuarios(session: Session) -> int:
    creados = 0
    for datos in USUARIOS:
        if session.exec(select(Usuario).where(Usuario.username == datos["username"])).first():
            continue
        session.add(Usuario(
            username=datos["username"], full_name=datos["full_name"], email=datos["email"],
            hashed_password=hash_password(datos["password"]), role=datos["role"],
        ))
        creados += 1
    return creados


def _seed_categorias(session: Session) -> tuple[dict[str, Categoria], int]:
    por_nombre: dict[str, Categoria] = {}
    creadas = 0
    for nombre, descripcion in CATEGORIAS:
        categoria = session.exec(select(Categoria).where(Categoria.nombre == nombre)).first()
        if categoria is None:
            categoria = Categoria(nombre=nombre, descripcion=descripcion)
            session.add(categoria)
            session.flush()
            creadas += 1
        por_nombre[nombre] = categoria
    return por_nombre, creadas


def _seed_productos(session: Session, categorias: dict[str, Categoria]) -> int:
    creados = 0
    for cat, nombre, descripcion, precio, stock, disponible, imagen in PRODUCTOS:
        if session.exec(select(Producto).where(Producto.nombre == nombre)).first():
            continue
        session.add(Producto(
            categoria_id=categorias[cat].id, nombre=nombre, descripcion=descripcion, precio_base=precio,
            stock=stock, disponible=disponible, imagen_url=imagen,
        ))
        creados += 1
    return creados


def seed() -> None:
    create_all_tables()
    with session_factory() as session:
        usuarios = _seed_usuarios(session)
        categorias, categorias_nuevas = _seed_categorias(session)
        productos = _seed_productos(session, categorias)
        session.commit()
    print(f"Seed listo: {usuarios} usuarios, {categorias_nuevas} categorías y {productos} productos nuevos.")
    print("Admin: admin / Admin1234!  ·  Cliente: cliente / Cliente1234!")


if __name__ == "__main__":
    seed()
