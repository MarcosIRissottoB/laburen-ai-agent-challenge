# 🧠 Laburen AI Sales Agent

Agente de IA conversacional para ventas que opera mediante un **Model Context Protocol (MCP)** y una base de datos real (Cloudflare D1). El agente interpreta lenguaje natural, decide acciones mediante planificación y ejecuta operaciones determinísticas contra el MCP.

⚠️ **No es un bot por menús.** Es un agente con planificación, estado conversacional y ejecución real.

---

## 🚀 Arquitectura General

```mermaid
flowchart LR
    User[Usuario] -->|Chat / WhatsApp| Agent[Agente de IA]
    Agent -->|HTTP Requests| MCP[MCP - Cloudflare Worker]
    MCP --> DB[(Cloudflare D1)]
    Agent -->|Handoff / Etiquetas| Chatwoot[CRM Laburen]
```

### Componentes

| Componente | Rol |
|------------|-----|
| **Agente IA** | Interpreta intención, decide acción (LLM/mock planner) y orquesta |
| **MCP** | API determinista (productos, carrito, handoff) desplegada en Cloudflare Workers |
| **D1** | Base de datos SQLite (productos persistentes, carrito en memoria) |
| **Chatwoot** | Canal de conversación humana y CRM |

---

## 🧠 Capacidades del Agente

- ✅ **Explorar productos** - Buscar y listar productos con filtros
- ✅ **Ver detalle de producto** - Información completa de un producto específico
- ✅ **Crear carrito** - Crear carrito de compras
- ✅ **Agregar productos al carrito** - Añadir ítems con validación de stock
- ✅ **Editar carrito** - Actualizar cantidades o eliminar ítems
- ✅ **Derivar a humano** - Handoff a operador con contexto conversacional

---

## 🧩 MCP – Model Context Protocol

> **Aclaración arquitectónica:** El MCP no contiene lógica conversacional ni toma decisiones.  
> Su único rol es exponer operaciones deterministas (productos, carrito, handoff).  
> Toda la lógica de razonamiento y planificación vive en el agente.  
> Esta separación permite evaluar el razonamiento del agente independientemente de las operaciones de negocio.

### Endpoint Principal

**URL desplegada:** `https://laburen-mcp.marcosrissottob.workers.dev`

**Método:** `POST /`

**Formato:** Execution Envelope MCP

```json
{
  "function": "list_products",
  "arguments": {
    "q": "zapatillas"
  }
}
```

### Acciones Soportadas

| Acción | Descripción | Argumentos |
|--------|-------------|------------|
| `list_products` | Lista productos (con filtro opcional) | `q?: string` |
| `get_product` | Obtiene un producto por ID | `id: string` |
| `create_cart` | Crea carrito vacío | - |
| `add_item_to_cart` | Agrega ítem al carrito | `productId: string`, `quantity: number` |
| `update_cart_item` | Actualiza cantidad o elimina ítem | `productId: string`, `quantity: number` |
| `get_cart` | Obtiene estado del carrito | - |
| `handoff` | Deriva conversación a humano | - |

### Test Rápido

```bash
curl -X POST https://laburen-mcp.marcosrissottob.workers.dev \
  -H "Content-Type: application/json" \
  -d '{
    "function": "list_products",
    "arguments": {}
  }'
```

📄 **Contrato completo:** [`docs/mcp.md`](docs/mcp.md)

---

## 🗄️ Base de Datos (Cloudflare D1)

### Esquema

**Tabla `products`:**
```sql
CREATE TABLE products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price REAL NOT NULL,
  stock INTEGER NOT NULL
);
```

> ⚠️ **Carrito en memoria (in-memory):** El carrito se mantiene en memoria por conversación.  
> Esto es una decisión intencional para el alcance del challenge y evita agregar complejidad de persistencia innecesaria.  
> El objetivo es evaluar el razonamiento del agente y el uso del MCP, no la durabilidad del estado.  
> Si el Worker se reinicia, el carrito se pierde (estado efímero). Este comportamiento es aceptable y esperado dentro del scope del challenge.

### Seed de Productos

Los productos se cargan desde un archivo `products.xlsx`:

1. **Convertir XLSX → SQL:**
   ```bash
   cd workers
   node scripts/seed-from-csv.js seed/products.xlsx > seed.sql
   ```

2. **Cargar en D1 local:**
   ```bash
   npx wrangler d1 execute laburen-mcp-db --local --file=./seed.sql
   ```

3. **Cargar en D1 remota:**
   ```bash
   npx wrangler d1 execute laburen-mcp-db --remote --file=./seed.sql
   ```

El script soporta formatos: **CSV**, **JSON** y **XLSX**.

---

## ⚙️ Despliegue del MCP

### Deploy a Cloudflare Workers

```bash
cd workers
npm install
npx wrangler deploy
```

**Endpoint público:** `https://laburen-mcp.marcosrissottob.workers.dev`

> **Nota sobre estado efímero:** Si el Worker se reinicia (deploy, escalado, etc.), el estado del carrito se pierde.  
> Esto es aceptable y esperado dentro del alcance del challenge.  
> No afecta la evaluación funcional del agente, ya que el objetivo es validar el razonamiento y la integración MCP, no la persistencia distribuida.

### Migración de Base de Datos

```bash
# Crear tabla products
npx wrangler d1 execute laburen-mcp-db --local --file=./migrations/0000_products.sql

# O en remoto
npx wrangler d1 execute laburen-mcp-db --remote --file=./migrations/0000_products.sql
```

---

## 🤖 Agente IA

### Instalación

```bash
git clone <repo>
cd laburen-ai-agent-challenge
npm install
npm run build
```

### Modo Local (sin LLM)

```bash
# Terminal 1: MCP local (opcional, si no usas el Worker desplegado)
npm run start:mcp

# Terminal 2: Agente con mock planner
AGENT_PLANNER_MOCK=true npm run start:agent
```

### Simular Mensaje

```bash
curl -X POST http://localhost:3000/sim/message \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "conv-1",
    "content": "ver productos"
  }'
```

**Respuesta:**
```json
{
  "reply": "Aquí tienes los productos disponibles...",
  "tags": ["productos explorados"],
  "conversationId": "conv-1",
  "flowState": "E"
}
```

### Flujo de Prueba

- `"ver productos"` → Lista productos
- `"buscar zapatillas"` → Filtra productos
- `"crear carrito"` → Carrito creado
- `"agregar prod_1 2"` → Ítem agregado
- `"quitar prod_1"` → Ítem eliminado
- `"hablar con alguien"` → Handoff a humano

---

## 🔁 Flujo del Agente

1. **Usuario escribe mensaje** → Recibido vía webhook Chatwoot o `/sim/message`
2. **Deduplicación** → Verifica si el mensaje ya fue procesado (TTL 45s)
3. **Guard de estados terminales** → Si `flowState === "H"` o `"F"`, no procesa
4. **Detección de intención** → Clasifica intención del mensaje
5. **Planificación** → Planner (LLM o mock) decide la acción MCP
6. **Ejecución MCP** → Llama al MCP con la acción determinada
7. **Actualización de estado** → Actualiza `flowState`, `cartId`, `lastIntent`
8. **Respuesta** → Genera mensaje y etiquetas para Chatwoot
9. **Handoff (si aplica)** → Envía resumen al CRM y deriva a humano

---

## 🔐 Variables de Entorno

| Variable | Uso | Ejemplo |
|----------|-----|---------|
| `AGENT_PORT` / `PORT` | Puerto HTTP del agente | `3000` |
| `MCP_BASE_URL` | URL del MCP (local o desplegado) | `https://laburen-mcp.marcosrissottob.workers.dev` |
| `AGENT_PLANNER_MOCK` | Usar planner mock (sin LLM) | `true` |
| `LLM_API_URL` | URL del API del LLM | `https://api.openai.com/v1/chat/completions` |
| `LLM_API_KEY` | API key del LLM | (secret) |
| `LLM_MODEL` | Modelo LLM | `gpt-4o-mini` |
| `CHATWOOT_URL` | Base URL de Chatwoot | `https://chatwootchallenge.laburen.com/` |
| `CHATWOOT_TOKEN` | Token de Chatwoot | (secret) |
| `CHATWOOT_ACCOUNT_ID` | Account ID de Chatwoot | `1` |

**Nota:** Sin `LLM_API_URL`+`LLM_API_KEY`, o con `AGENT_PLANNER_MOCK=true`, el agente usa el **mock planner** (keywords) y no requiere LLM externo.

---

## 🔗 Integración con Chatwoot

### Webhook

**Endpoint:** `POST /webhook/chatwoot`

El agente:
- Recibe eventos de Chatwoot (`message_created`, etc.)
- Procesa mensajes entrantes (`message_type === "incoming"`)
- Responde con mensajes y etiquetas (`productos explorados`, `carrito creado`, `carrito editado`, `derivación`)
- En handoff: marca conversación como abierta y envía resumen al CRM

### Configuración

1. En Chatwoot: Configurar webhook apuntando a la URL del agente
2. En el agente: Configurar variables `CHATWOOT_*`

---

## 🧠 Características del Agente

### Deduplicación de Mensajes

Los mensajes se deduplican en memoria para evitar procesar el mismo mensaje dos veces (p. ej. por reintentos del webhook). La clave es `conversationId` + `content` con TTL de 45 segundos.

### Contexto Normalizado al Planner

El planner recibe **solo** un contexto normalizado (`buildPlannerContext`), no el estado crudo:

- `hasCart`: Si la conversación tiene carrito asociado
- `flowState`: Estado actual del flujo (S1, E, C, R, H, F)
- `lastIntent`: Última intención detectada (ej. "explorar productos", "gestionar carrito")

### Estados Terminales

Los estados `"H"` (handoff) y `"F"` (final) bloquean nuevas orquestaciones. El agente responde inmediatamente sin procesar.

### Handoff con Contexto

Antes de derivar, el agente envía al CRM un mensaje resumen para el operador:
- Última intención detectada
- Si el usuario tiene carrito
- Cantidad de ítems en el carrito (si aplica)

---

## 🧪 Validación para Evaluadores

📄 **[docs/EVALUADOR.md](docs/EVALUADOR.md)** incluye:

- Cómo correr el MCP Worker localmente
- Cómo aplicar migraciones D1
- Cómo seedear productos desde XLSX/CSV/JSON
- Cómo probar cada endpoint MCP
- Ejemplos de requests y respuestas esperadas

---

## 📚 Documentación en `docs/`

- [`docs/agent-design.md`](docs/agent-design.md) – Flujo conversacional y estados
- [`docs/mcp.md`](docs/mcp.md) – Contrato MCP, funciones y errores
- [`docs/architecture.md`](docs/architecture.md) – Responsabilidades y decisiones de diseño
- [`docs/EVALUADOR.md`](docs/EVALUADOR.md) – Guía para el evaluador técnico
- [`docs/EVALUACION_MCP.md`](docs/EVALUACION_MCP.md) – Evaluación técnica del MCP

---

## 🧠 Decisiones de Diseño

- ✅ **MCP desacoplado** - El agente y el MCP son independientes
- ✅ **Base de datos real** - Cloudflare D1 para productos (persistencia de catálogo)
- ✅ **Carrito en memoria** - Estado efímero por conversación (decisión intencional para el challenge)
- ✅ **Planner intercambiable** - LLM real o mock según configuración
- ✅ **Sin estado persistente del agente** - Estado conversacional en memoria
- ✅ **Pensado para producción** - Manejo de errores, validaciones, guards
- ✅ **Contrato estable** - MCP independiente de implementación HTTP
- ✅ **Separación de responsabilidades** - MCP solo expone operaciones deterministas; toda la lógica conversacional vive en el agente

---

## 🚧 Fuera de Alcance

- **Autenticación Chatwoot** - Firmas/tokens no implementados
- **Persistencia distribuida** - Estado conversacional en memoria
- **Métricas y alertas** - Dashboards, Prometheus, etc.
- **Fine-tuning de LLM** - El planner consume API configurable

---

## 📦 Entregables

| Ítem | Estado |
|------|--------|
| MCP funcional | ✅ Desplegado en Cloudflare Workers |
| Base D1 | ✅ Migraciones y seed implementados |
| Seed productos | ✅ Soporta CSV, JSON y XLSX |
| Agente completo | ✅ Planner, orquestador, webhook Chatwoot |
| Documentación | ✅ Contrato, diseño, guías de evaluación |
| Deploy real | ✅ MCP en `https://laburen-mcp.marcosrissottob.workers.dev` |

---

## 🧠 Conclusión

Este proyecto implementa un agente de ventas real con:

- ✅ Arquitectura limpia y desacoplada
- ✅ MCP desplegado en Cloudflare Workers
- ✅ Base de datos funcional (D1)
- ✅ Integración lista para Chatwoot
- ✅ Foco en razonamiento y no en flujos rígidos
- ✅ Listo para evaluación técnica y demo en vivo

---

## 🔗 URLs de Despliegue

| Servicio | URL |
|----------|-----|
| **MCP** | `https://laburen-mcp.marcosrissottob.workers.dev` |
| **Agente IA** | Configurar según entorno de despliegue |
| **Chatwoot** | `https://chatwootchallenge.laburen.com/` |

---

## 📝 Licencia

Este proyecto es parte del desafío técnico de Laburen.com para AI Engineer.
