-- Tabla products para el MCP Worker (contrato docs/mcp.md).
-- Aplicar con: wrangler d1 execute laburen-mcp-db --remote --file=./migrations/0000_products.sql
-- Para entorno local: wrangler d1 execute laburen-mcp-db --local --file=./migrations/0000_products.sql

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price REAL NOT NULL,
  stock INTEGER NOT NULL
);
