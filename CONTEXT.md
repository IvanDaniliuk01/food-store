# Food Store

Sistema de pedidos de comida de un negocio: los clientes compran desde un catálogo y el negocio administra catálogo, stock, pedidos y usuarios.

## Lenguaje

### Personas

**Cliente**:
Usuario registrado con rol `user` que compra y consulta sus propios pedidos.
_Evitar_: comprador, customer

**Administrador**:
Usuario con rol `admin` que gestiona el catálogo, los pedidos de todos y los usuarios. También puede comprar como un cliente.
_Evitar_: dueño (reservado para el dueño de un pedido), operador

**Dueño del pedido**:
El usuario que creó un pedido; el único cliente que puede verlo y cancelarlo.

**Usuario desactivado**:
Usuario con `disabled = true`; no puede iniciar sesión ni usar endpoints con sesión.
_Evitar_: usuario borrado, usuario eliminado

### Catálogo

**Categoría**:
Agrupación de productos; cada producto pertenece a exactamente una.

**Producto**:
Artículo del catálogo con precio base y stock propio.

**Producto vendible**:
Producto activo, disponible y con stock suficiente para la cantidad pedida.

**Disponible**:
Marca que el administrador prende o apaga para permitir o impedir la venta de un producto activo, independiente del stock.
_Evitar_: activo (es otra cosa)

**Baja lógica**:
Retiro de un registro sin borrarlo (`activo = false` en catálogo, `disabled = true` en usuarios). Un registro dado de baja se trata como inexistente.
_Evitar_: borrar, eliminar

### Pedidos

**Carrito**:
Selección de productos y cantidades que el cliente arma en el navegador antes de confirmar; no existe en el servidor.

**Pedido**:
Compra confirmada de un usuario, con dirección de entrega y forma de pago. Nunca se borra: se cancela.
_Evitar_: orden, compra

**Línea de pedido** (`DetallePedido`):
Un producto dentro de un pedido, con copia inmutable de su nombre y precio al momento de comprar.
_Evitar_: ítem (salvo en el carrito), renglón

**Estado del pedido**:
Uno de `PENDIENTE`, `EN_PREPARACION`, `ENTREGADO`, `CANCELADO`; los dos últimos son terminales.

**Avanzar**:
Mover un pedido al siguiente estado no terminal o a `ENTREGADO`; solo lo hace el administrador.

**Cancelar**:
Llevar un pedido a `CANCELADO` restituyendo el stock de sus líneas.

**Resumen**:
Indicadores del negocio para el panel: conteos por estado, pedidos de hoy e ingresos de pedidos entregados.

**Pedidos de hoy**:
Pedidos creados en el día calendario actual según la zona horaria del negocio (Argentina), no según UTC.
