export type Intent =
  | "explorar_productos"
  | "crear_carrito"
  | "editar_carrito"
  | "derivar_humano"
  | "otra";

export type ExtractedEntities = {
  searchQuery?: string;
  productId?: string;
  quantity?: number;
};

const NORM = (s: string) => s.toLowerCase().trim().replace(/\s+/g, " ");

const EXPLORAR = [
  "ver productos",
  "qué tienen",
  "listado",
  "catálogo",
  "mostrar",
  "buscar",
  "explorar",
  "qué productos",
  "qué hay",
  "ver catálogo",
  "listar",
  "mostrá",
  "mostrame",
  "quiero ver",
  "mostrarme",
  "productos disponibles",
  "opciones",
  "qué venden",
  "qué ofrecen",
];

const CREAR_CARRITO = [
  "crear carrito",
  "nuevo carrito",
  "empezar carrito",
  "iniciar carrito",
  "hacer carrito",
  "armar carrito",
  "quiero un carrito",
  "carrito nuevo",
  "empezar a comprar",
  "comprar",
  "quiero comprar",
];

const EDITAR = [
  "agregar",
  "sumar",
  "añadir",
  "poner en el carrito",
  "meter",
  "agregá",
  "sumá",
  "quitar",
  "sacar",
  "eliminar",
  "actualizar",
  "cambiar cantidad",
  "modificar",
  "menos",
  "más",
  "actualizá",
  "borrar del carrito",
  "vaciar",
  "ver mi carrito",
  "mi carrito",
  "qué tengo en el carrito",
  "carrito",
];

const DERIVAR = [
  "humano",
  "persona",
  "operador",
  "agente humano",
  "hablar con alguien",
  "que me atienda",
  "atención humana",
  "derivar",
  "pasar con",
  "asistencia",
  "ayuda humana",
  "no entiendo",
  "no me sirve",
  "problema",
  "reclamo",
];

function matchPhrases(text: string, phrases: string[]): boolean {
  const t = NORM(text);
  for (const p of phrases) {
    if (t.includes(p) || t === p) return true;
  }
  return false;
}

const ID_PATTERN = /(?:p\d+|prod[_\-]?\w+)/gi;
const NUM_PATTERN = /\b(\d+)\s*(?:unidades?|u\.?|cantidad)?\b/i;

function extractProductId(text: string): string | undefined {
  const m = NORM(text).match(ID_PATTERN);
  return m ? m[0] : undefined;
}

function extractQuantity(text: string): number | undefined {
  const m = text.match(NUM_PATTERN);
  if (m) return parseInt(m[1], 10);
  if (/\buno\b|\b1\b|una\s+unidad/i.test(text)) return 1;
  if (/\bdos\b|\b2\b/i.test(text)) return 2;
  return undefined;
}

function extractSearchQuery(text: string): string | undefined {
  const t = NORM(text);
  const prefixes = ["buscar", "ver", "mostrar", "mostrá", "productos de", "productos con", "filtrar"];
  for (const pre of prefixes) {
    if (t.startsWith(pre + " ")) {
      const rest = t.slice(pre.length).trim();
      return rest || undefined;
    }
  }
  if (t.includes(" ")) {
    const parts = t.split(/\s+/);
    if (parts.length >= 2 && !ID_PATTERN.test(t)) return parts.slice(-2).join(" ");
  }
  return undefined;
}

export function classifyIntent(
  messageContent: string,
  _context: { hasCart: boolean }
): Intent {
  const text = (messageContent || "").trim();
  if (!text) return "otra";

  if (matchPhrases(text, DERIVAR)) return "derivar_humano";
  if (matchPhrases(text, EXPLORAR)) return "explorar_productos";
  if (matchPhrases(text, CREAR_CARRITO)) return "crear_carrito";
  if (matchPhrases(text, EDITAR)) return "editar_carrito";

  const productId = extractProductId(text);
  const q = extractQuantity(text);
  if (productId && (q !== undefined || text.toLowerCase().includes("agregar") || text.toLowerCase().includes("sumar")))
    return "editar_carrito";
  if (productId) return "explorar_productos";

  return "otra";
}

export function extractEntities(
  messageContent: string,
  intent: Intent
): ExtractedEntities {
  const text = (messageContent || "").trim();
  const out: ExtractedEntities = {};

  if (intent === "explorar_productos") {
    const q = extractSearchQuery(text);
    if (q) out.searchQuery = q;
    const id = extractProductId(text);
    if (id) out.productId = id;
  }
  if (intent === "editar_carrito") {
    const id = extractProductId(text);
    if (id) out.productId = id;
    const remove = /\b(quitar|sacar|eliminar|borrar|remover)\b/i.test(text);
    if (remove && id) {
      out.quantity = 0;
    } else {
      const qty = extractQuantity(text);
      if (qty !== undefined) out.quantity = qty;
    }
  }

  return out;
}
