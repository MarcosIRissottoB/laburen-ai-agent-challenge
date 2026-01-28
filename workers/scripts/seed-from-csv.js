#!/usr/bin/env node
/**
 * Genera SQL INSERT para products desde CSV, JSON o XLSX
 * CSV: columnas id,name,description,price,stock (header en primera línea).
 * JSON: array de { id, name, description?, price, stock }.
 * XLSX: primera hoja con columnas id,name,description,price,stock.
 * Uso: node workers/scripts/seed-from-csv.js [ruta.csv|ruta.json|ruta.xlsx]
 *      Salida a stdout. Redirigir y luego:
 *      wrangler d1 execute laburen-mcp-db --local --file=./seed.sql
 */
const fs = require("fs");
const path = require("path");
const XLSX = require("xlsx");

const file = process.argv[2] || path.join(__dirname, "../seed/products.csv");

function escape(s) {
  if (s == null || s === "") return "NULL";
  return `'${String(s).replace(/'/g, "''")}'`;
}

function toInsert(id, name, desc, price, stock) {
  if (!id) return null;
  const priceNum = Number(price);
  const stockNum = Number(stock);
  if (Number.isNaN(priceNum) || Number.isNaN(stockNum)) return null;

  return `INSERT OR REPLACE INTO products 
(id, name, description, price, stock)
VALUES (${escape(id)}, ${escape(name)}, ${escape(desc)}, ${priceNum}, ${stockNum});`;
}

if (!fs.existsSync(file)) {
  console.error("Archivo no encontrado:", file);
  process.exit(1);
}

let rows = [];

if (file.endsWith(".xlsx")) {
  const wb = XLSX.readFile(file);
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json(sheet);
  
  // Mapeo de columnas del Excel a las esperadas por el esquema SQL
  const columnMapping = {
    id: "ID",
    name: "TIPO_PRENDA",
    description: "DESCRIPCIÓN",
    price: "PRECIO_50_U",
    stock: "CANTIDAD_DISPONIBLE",
  };
  
  // Normalizar filas aplicando el mapeo
  rows = rawRows.map((r) => ({
    id: r[columnMapping.id],
    name: r[columnMapping.name],
    description: r[columnMapping.description],
    price: r[columnMapping.price],
    stock: r[columnMapping.stock],
  }));
} else if (file.endsWith(".json")) {
  rows = JSON.parse(fs.readFileSync(file, "utf8"));
} else {
  const content = fs.readFileSync(file, "utf8");
  const lines = content.split(/\r?\n/).filter(Boolean);
  const data = lines.slice(1);

  rows = data.map((l) => {
    const [id, name, description, price, stock] = l.split(",");
    return { id, name, description, price, stock };
  });
}

for (const r of rows) {
  const sql = toInsert(r.id, r.name, r.description, r.price, r.stock);
  if (sql) console.log(sql);
}
