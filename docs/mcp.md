# MCP – Model Context Protocol

## 1. Propósito

Este documento define el **contrato formal del Model Context Protocol (MCP)** para operaciones transaccionales de venta de productos.

El MCP expone un conjunto de **funciones** que pueden ser consumidas por cualquier **agente de IA compatible con MCP**, independientemente de su implementación. El agente decide cuándo y cómo invocar estas funciones en función del contexto conversacional.

⚠️ El MCP **no es un bot**, **no interpreta intención** y **no contiene lógica conversacional**.

---

## 2. Funciones MCP

El MCP expone las siguientes funciones transaccionales:

- **`list_products`**: Lista productos disponibles
- **`get_product`**: Obtiene el detalle de un producto específico
- **`create_cart`**: Crea un carrito de compra vacío y persistente
- **`add_item_to_cart`**: Agrega un producto al carrito
- **`update_cart_item`**: Actualiza la cantidad o elimina un ítem del carrito
- **`get_cart`**: Obtiene el estado actual del carrito
- **`handoff`**: Solicita derivación a un operador humano

**Nota sobre la implementación actual**: Estas funciones están materializadas como endpoints HTTP en la implementación actual. El contrato MCP es estable e independiente de esta implementación específica.

---

## 3. Contrato MCP vs Implementación HTTP

### Contrato MCP

El contrato MCP define:

- Las funciones disponibles y sus garantías
- Los inputs esperados y outputs garantizados
- Los efectos observables y determinísticos
- Los posibles errores y sus significados

El contrato es **estable** y **independiente de la tecnología de transporte**.

### Implementación HTTP

La forma HTTP es una **implementación actual** del contrato MCP, no el core del diseño. El MCP puede ser consumido por cualquier agente MCP-compatible, independientemente de si la implementación utiliza HTTP, gRPC, WebSockets u otro protocolo.

---

## 4. Modelo de Datos

### products

- id (PK)
- name
- description
- price
- stock

### cart

- id
- items[]

### cart_item

- product_id
- quantity

---

## 5. Funciones MCP y Endpoints

### `list_products`

**Función MCP**: `list_products`

**Endpoint HTTP**: `GET /mcp/products`

**Input esperado**:

- Parámetro opcional `q` (query string): término de búsqueda

**Efecto garantizado**:

- Retorna una lista de productos disponibles
- Si se proporciona `q`, filtra productos por término de búsqueda

**Posibles errores**:

- 500: Error interno

---

### `get_product`

**Función MCP**: `get_product`

**Endpoint HTTP**: `GET /mcp/products/{id}`

**Input esperado**:

- `id` (path parameter): identificador del producto

**Efecto garantizado**:

- Retorna el detalle completo del producto especificado

**Posibles errores**:

- 404: Producto inexistente
- 500: Error interno

---

### `create_cart`

**Función MCP**: `create_cart`

**Endpoint HTTP**: `POST /mcp/cart`

**Input esperado**:

- Ninguno

**Efecto garantizado**:

- Crea un carrito de compra vacío y persistente
- Retorna el carrito creado con su identificador

**Posibles errores**:

- 500: Error interno

---

### `add_item_to_cart`

**Función MCP**: `add_item_to_cart`

**Endpoint HTTP**: `POST /mcp/cart/items`

**Input esperado**:

```json
{
  "productId": "string",
  "quantity": number
}
```

**Efecto garantizado**:

- Agrega un ítem al carrito activo
- Valida que el producto exista
- Valida que haya stock disponible
- Retorna el carrito actualizado

**Posibles errores**:

- 400: Request inválido (payload mal formado, cantidad inválida)
- 404: Producto inexistente
- 409: Conflicto de stock (stock insuficiente)
- 500: Error interno

---

### `update_cart_item`

**Función MCP**: `update_cart_item`

**Endpoint HTTP**: `PUT /mcp/cart/items/{productId}`

**Input esperado**:

- `productId` (path parameter): identificador del producto

```json
{
  "quantity": number
}
```

**Efecto garantizado**:

- Actualiza la cantidad del ítem en el carrito
- Si `quantity` es 0, elimina el ítem del carrito
- Valida que el ítem exista en el carrito
- Retorna el carrito actualizado

**Posibles errores**:

- 400: Request inválido (payload mal formado, cantidad inválida)
- 404: Ítem inexistente en el carrito
- 500: Error interno

---

### `get_cart`

**Función MCP**: `get_cart`

**Endpoint HTTP**: `GET /mcp/cart`

**Input esperado**:

- Ninguno

**Efecto garantizado**:

- Retorna el estado actual del carrito activo
- Incluye todos los ítems con sus cantidades y detalles de productos

**Posibles errores**:

- 500: Error interno

---

### `handoff`

**Función MCP**: `handoff`

**Endpoint HTTP**: `POST /mcp/handoff`

**Input esperado**:

- Ninguno (opcionalmente puede incluir contexto conversacional)

**Efecto garantizado**:

- Registra la solicitud de derivación a un operador humano
- Retorna confirmación de la solicitud

**Posibles errores**:

- 500: Error interno

---

## 6. Manejo de Errores

El MCP garantiza los siguientes códigos de error:

- **400**: Request inválido (payload mal formado, validaciones fallidas)
- **404**: Recurso inexistente (producto, ítem de carrito)
- **409**: Conflicto de stock (stock insuficiente para la operación)
- **500**: Error interno del servidor

---

## 7. Estado Actual y Limitaciones

### Limitaciones de la implementación actual

- **No hay base de datos real**: El estado se mantiene en memoria durante la ejecución
- **Productos desde archivo**: Los productos pueden provenir de `products.xlsx` o fuente similar
- **Carrito único activo**: Existe un único carrito activo por instancia del MCP
- **Sin Cloudflare D1**: No hay integración con Cloudflare D1 implementada
- **Sin integración con Chatwoot**: La función `handoff` no está integrada con Chatwoot aún

### Garantías del contrato

A pesar de estas limitaciones de implementación, el contrato MCP garantiza:

- Funciones determinísticas y observables
- Validaciones de negocio básicas
- Efectos transaccionales consistentes

---

## 8. Fuera de Alcance

El MCP **no incluye**:

- **Interpretación de intención**: El agente es responsable de interpretar el lenguaje natural
- **Manejo conversacional**: El agente gestiona el estado conversacional y el flujo
- **UI**: El MCP no expone interfaz de usuario
- **Pagos**: El MCP no procesa pagos ni integra pasarelas de pago
- **Autenticación**: El MCP no gestiona autenticación de usuarios

---

## 9. Principios de Diseño

- Contrato estable e independiente de la implementación
- Stateless a nivel request
- Stateful mediante persistencia
- Sin lógica de intención
- Respuestas determinísticas
- Efectos explícitos y observables
- Consumible por agentes MCP-compatible

---

## 10. Execution Envelope MCP

El Execution Envelope define la forma estándar en la que un agente de IA
invoca una función MCP y recibe su resultado.

Este envelope es independiente del protocolo de transporte y forma parte
del contrato MCP.

---

### Request MCP

```json
{
  "function": "add_item_to_cart",
  "arguments": {
    "productId": "prod_123",
    "quantity": 2
  }
}