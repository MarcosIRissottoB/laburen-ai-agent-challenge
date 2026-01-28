# Arquitectura del Sistema

## Arquitectura de Alto Nivel

El sistema está compuesto por cuatro componentes principales que interactúan para habilitar ventas conversacionales:

```
┌─────────┐
│ Usuario │
└────┬────┘
     │ Mensajes conversacionales
     ▼
┌─────────────────┐
│ Agente de IA    │◄──┐
│                 │   │ Estado conversacional
│ - Interpreta    │   │ y decisiones
│ - Mantiene      │   │
│   estado        │   │
│ - Decide        │   │
│   acciones      │   │
└────┬────────────┘   │
     │ Solicitudes    │
     │ HTTP           │
     ▼                │
┌─────────────────┐   │
│ MCP             │   │
│ (API propia)    │   │
│                 │   │
│ - Operaciones   │   │
│   transaccionales│  │
│ - Validación    │   │
│   de negocio    │   │
└────┬────────────┘   │
     │ Consultas y    │
     │ actualizaciones│
     ▼                │
┌─────────────────┐   │
│ Base de Datos   │   │
│                 │   │
│ - Productos     │   │
│ - Carritos      │   │
│ - Ítems         │   │
└─────────────────┘   │
                      │
┌────────────────────┘
│
│ Derivación con contexto
▼
┌─────────────────┐
│ Sistema CRM     │
│ (Derivación)    │
└─────────────────┘
```

## Responsabilidades por Componente

### Agente de IA

El agente actúa como orquestador conversacional. Sus responsabilidades incluyen:

- **Interpretación de intención**: Analiza mensajes del usuario para identificar intenciones dominantes y secundarias (explorar productos, crear carrito, gestionar carrito, finalizar compra, solicitar asistencia humana).

- **Gestión de estado conversacional**: Mantiene el estado del flujo de conversación, incluyendo el estado actual, intenciones activas, nivel de confianza y referencias al carrito asociado.

- **Transición de estados**: Decide las transiciones entre estados del flujo (exploración, carrito no creado, carrito activo, revisión, derivación) basándose en intención y contexto.

- **Orquestación de acciones**: Invoca operaciones del MCP cuando corresponde, coordinando múltiples llamadas si es necesario para cumplir la intención del usuario.

- **Derivación inteligente**: Detecta situaciones que requieren intervención humana (baja confianza, frustración, solicitudes complejas) y transfiere el contexto completo de la conversación.

### MCP (Model Context Protocol)

El MCP es una capa de ejecución de negocio que expone operaciones transaccionales deterministas:

- **Exposición de operaciones**: Proporciona una interfaz HTTP estable para consultar productos, crear carritos y gestionar ítems.

- **Validación de reglas de negocio**: Aplica validaciones básicas como disponibilidad de stock, existencia de productos y coherencia de cantidades.

- **Persistencia transaccional**: Garantiza que las operaciones se reflejen de forma consistente en la base de datos.

- **Efectos determinísticos**: Cada operación produce resultados predecibles y observables, sin lógica conversacional ni interpretación de intención.

### Base de Datos

Almacena el estado persistente del dominio de negocio:

- **Catálogo de productos**: Información de productos disponibles (identificador, nombre, descripción, precio, stock).

- **Carritos de compra**: Carritos activos asociados a conversaciones, con sus identificadores únicos.

- **Ítems de carrito**: Relación entre productos y carritos, incluyendo cantidades solicitadas.

## Contrato del MCP (Resumen)

El MCP expone las siguientes capacidades:

- **Exploración de productos**: Listar todos los productos disponibles y obtener el detalle de un producto específico.

- **Gestión de carrito**: Crear un carrito vacío, agregar productos al carrito, consultar el estado actual del carrito y actualizar o eliminar ítems del carrito.

Todas las operaciones son idempotentes y deterministas, retornando estados consistentes y validando reglas de negocio básicas antes de aplicar cambios.

## Decisiones de Diseño Relevantes

### Separación de responsabilidades

El agente y el MCP están completamente desacoplados. El agente maneja toda la lógica conversacional e interpretativa, mientras que el MCP se limita a ejecutar operaciones transaccionales. Esta separación permite que el agente evolucione independientemente sin afectar la estabilidad del MCP.

### Estado conversacional persistente

El agente mantiene un estado conversacional explícito que incluye el estado del flujo, intenciones detectadas y referencias al carrito. Este estado persiste entre mensajes, permitiendo coherencia conversacional y recuperación de contexto.

### Carrito como parte del estado conversacional

El carrito no es solo una entidad transaccional, sino parte integral del estado conversacional. Esto permite que el usuario explore productos, edite el carrito y revise su compra sin perder contexto, manteniendo una experiencia fluida.

### Máquina de estados con reevaluación

El sistema opera como una máquina de estados explícita, pero permite reevaluación de intención desde múltiples estados. Esto evita flujos rígidos y bloqueos conversacionales, manteniendo flexibilidad sin perder estructura.

### Derivación con contexto completo

Cuando se deriva a un humano, se transfiere todo el contexto conversacional y transaccional relevante, incluyendo intenciones detectadas, estado del carrito y nivel de confianza. Esto permite una transición fluida sin pérdida de información.
