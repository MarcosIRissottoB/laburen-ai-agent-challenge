# Diseño del Agente de IA — Flujo Conversacional de Venta

## 1. Objetivo

Definir el comportamiento de un agente de IA orientado a ventas, responsable de interpretar mensajes del usuario, mantener estado conversacional y decidir acciones de negocio.

## 2. Endpoints de Orquestación Conversacional

Estos endpoints representan la interfaz a través de la cual el agente mantiene y expone su estado conversacional. No ejecutan lógica de negocio.

- **POST /conversaciones**  
  Inicializa una sesión conversacional de ventas, asignando un identificador único y estableciendo el estado inicial del flujo, sin intención dominante ni carrito.

- **POST /conversaciones/{id}/mensajes**  
  Recibe mensajes del usuario, determina la intención dominante (y secundaria si aplica), decide la transición de estado y orquesta las acciones de negocio correspondientes. Persiste y devuelve el estado conversacional resultante.

- **GET /conversaciones/{id}/contexto**  
  Expone el contrato de estado conversacional actual, incluyendo estado del flujo, intenciones activas, carrito, niveles de confianza y marcas de control relevantes para revisión o derivación.

## 3. Flujo de interacción del agente

```mermaid
flowchart LR
    S0[Inicio de Conversación]
    S1[Comprensión de Intención]
    E[Exploración de Productos]
    NC[Carrito No Creado]
    C[Carrito Activo]
    R[Revisión y Confirmación]
    H[Derivación a Humano]
    F[Cierre de Conversación]

    S0 -->|Analiza mensaje inicial| S1

    S1 -->|Intención: explorar productos| E
    S1 -->|Intención: crear carrito| NC
    S1 -->|Intención: gestionar carrito| C
    S1 -->|Intención: finalizar compra| R
    S1 -->|Intención: pedir humano| H

    E -->|Presenta productos relevantes| E
    E -->|Selecciona producto sin carrito| NC
    E -->|Selecciona producto con carrito| C
    E -->|Bloqueo o pedido humano| H
    E -->|Reevaluar intención| S1

    NC -->|Inicializa carrito vacío| C

    C -->|Agrega / elimina / actualiza ítems| C
    C -->|Desea seguir explorando| E
    C -->|Desea revisar compra| R
    C -->|Frustración o pedido humano| H
    C -->|Reevaluar intención| S1

    R -->|Presenta resumen final| R
    R -->|Solicita cambios| C
    R -->|Confirma compra| F
    R -->|Dudas complejas| H

    H -->|Transfiere contexto completo| F

    F -->|Cierra sesión conversacional| F
```

Versión interactiva complementaria del diagrama: [Mermaid Live](https://mermaid.ai/app/projects/b27d6f7c-667d-426a-a5ae-cfda1117bc04/diagrams/72a2ce11-0b96-4b1e-bd00-6f0dbc9299cd).

## 4. Notas de diseño

- **Modelo orientado a estados**: El sistema se comporta como una máquina de estados explícita, donde cada transición es consecuencia de una decisión conversacional basada en intención y contexto actual.
- **Separación decisión / acción**: La detección de intención y la transición de estado se resuelven antes de ejecutar acciones de negocio, garantizando coherencia, trazabilidad y auditabilidad.
- **Carrito persistente**: El carrito forma parte del estado conversacional y persiste durante toda la interacción, permitiendo exploración, edición y revisión sin pérdida de contexto.
- **Reevaluación continua de intención**: Desde múltiples estados el agente puede volver a analizar la intención del usuario, evitando bloqueos conversacionales y flujos rígidos.
- **Derivación a humano con contexto completo**: La derivación se activa ante baja confianza, incoherencias de estado, señales de frustración o solicitud explícita, transfiriendo siempre el contexto conversacional y transaccional.
