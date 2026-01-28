# Modelo de Datos Conceptual

Este documento describe el modelo de datos conceptual del MCP. Es un modelo intencionalmente simple que soporta el flujo actual de ventas conversacionales.

## Entidades

### Product

Representa un producto disponible en el catálogo.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | string | Identificador único del producto |
| `name` | string | Nombre del producto |
| `price` | number | Precio del producto en unidades monetarias |

### Cart

Representa un carrito de compra activo asociado a una conversación.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | string | Identificador único del carrito |
| `items` | CartItem[] | Lista de ítems en el carrito |

### CartItem

Representa un producto agregado al carrito con su cantidad.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `productId` | string | Referencia al identificador del producto |
| `quantity` | number | Cantidad del producto en el carrito (entero positivo) |

### Conversation / Handoff

Concepto transaccional que representa la derivación de una conversación a un operador humano. **No se persiste en la base de datos**; es parte del estado conversacional del agente de IA.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `status` | string | Estado de la derivación (ej: "handoff_requested") |

## Relaciones

- **Cart → CartItem**: Un carrito contiene múltiples ítems (relación uno-a-muchos mediante el array `items`).
- **CartItem → Product**: Cada ítem referencia un producto mediante `productId` (relación implícita por identificador).
- **Conversation → Cart**: El estado conversacional mantiene una referencia al carrito activo (relación conceptual, no persistida).

Las relaciones se implementan mediante referencias por identificador (`productId`), manteniendo el modelo desnormalizado y simple.

## Decisiones de Diseño

### Qué NO se modela todavía

- **Usuarios**: No hay identificación de usuarios ni autenticación. El sistema opera con un carrito único activo.
- **Pagos**: No se modela información de pago, métodos de pago ni transacciones financieras.
- **Historial**: No se persiste historial de compras, carritos anteriores ni actividad del usuario.
- **Stock/Inventario**: Aunque los productos existen, no se valida disponibilidad de stock en el modelo actual.
- **Múltiples carritos**: Solo existe un carrito activo por instancia del sistema.

### Por qué el modelo es simple

El modelo actual está diseñado para soportar únicamente el flujo conversacional básico: explorar productos, crear un carrito, agregar/editar ítems y derivar a un humano. Esta simplicidad permite:

- Implementación rápida y mantenible
- Enfoque en la lógica conversacional del agente
- Evolución incremental sin sobre-ingeniería inicial

### Qué partes están pensadas para evolucionar

- **Múltiples carritos por usuario**: Cuando se agregue autenticación, cada usuario podrá tener múltiples carritos.
- **Persistencia de conversaciones**: Las conversaciones y derivaciones podrán almacenarse para análisis y continuidad.
- **Gestión de stock**: Validación y reserva de inventario al agregar productos al carrito.
- **Estados de carrito**: Transiciones de carrito activo → en revisión → completado → archivado.
- **Métadatos de productos**: Descripciones, imágenes, categorías y atributos adicionales.

## Alcance

Este modelo conceptual:

- ✅ Soporta el flujo actual del MCP (exploración, gestión de carrito, derivación)
- ✅ Está alineado con `architecture.md` y el código existente
- ✅ Es suficiente para la implementación inicial en Cloudflare
- ❌ No pretende ser un esquema final de producción
- ❌ No incluye optimizaciones de rendimiento ni índices
- ❌ No define constraints de integridad referencial explícitos

El modelo evolucionará según las necesidades del negocio, manteniendo la simplicidad mientras se agregan capacidades incrementales.
