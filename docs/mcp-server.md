# MCP Server – Implementación en Cloudflare Worker

## Visión General

Este documento describe la **implementación concreta** del MCP
(Model Context Protocol) utilizando un Cloudflare Worker.

El contrato lógico del MCP está definido en [`mcp.md`](./mcp.md).
Este documento se enfoca exclusivamente en **cómo ese contrato se materializa**
en este repositorio.

---

## Rol del MCP Server

El MCP Server actúa como una **capa de ejecución** para las funciones MCP.

Sus responsabilidades son:

- Exponer funciones MCP vía HTTP
- Ejecutar operaciones de negocio determinísticas
- Retornar respuestas estructuradas al agente de IA

El MCP Server **no**:

- Interpreta lenguaje natural
- Toma decisiones
- Gestiona estado conversacional

---

## Capa de Transporte

La implementación actual del MCP utiliza **HTTP** como capa de transporte.

Cada función MCP se expone como un endpoint HTTP de estilo REST.
Esto es un **detalle de implementación** y no afecta al contrato MCP.

---

## Entorno de Ejecución

- Plataforma: Cloudflare Workers
- Modelo de ejecución: Stateless por request
- Desarrollo local: Wrangler
- Entry point: `workers/src/index.ts`

Cloudflare Workers fueron elegidos por:

- Arranques en frío rápidos
- Simplicidad de despliegue
- Separación clara entre el agente y la capa de ejecución

---

## Modelo de Manejo de Requests

1. El agente de IA decide invocar una función MCP
2. El agente realiza un request HTTP al MCP Server
3. El worker enruta el request al handler correspondiente
4. El handler ejecuta la operación
5. Se retorna una respuesta determinística

---

## Manejo de Estado

- La implementación no utiliza una base de datos real
- Los productos son estáticos o provienen de archivos
- El estado del carrito se mantiene en memoria para el propósito del challenge

Estas restricciones son intencionales y están alineadas con el alcance del desafío.

---

## Mapeo de Errores

Los códigos de estado HTTP representan los resultados de ejecución del MCP:

- 400 → Input MCP inválido
- 404 → Recurso MCP inexistente
- 409 → Violación de una restricción de negocio
- 500 → Error interno de ejecución

El mapeo sigue las garantías definidas en el contrato MCP.

---

## Fuera de Alcance

La implementación del MCP Server **excluye intencionalmente**:

- Autenticación
- Autorización
- Pagos
- Integraciones externas
- Persistencia de datos

Esto mantiene la implementación enfocada en la semántica del MCP y la interacción con el agente.
