import { pool } from '../config/database.js';

const round2 = (v) => parseFloat((v || 0).toFixed(2));

/**
 * Metros lineales y valor del enchape (canto) de las piezas.
 * Cantea los bordes más largos primero según el número de lados.
 */
const calcularEnchape = (piezas = [], precioR = 0, precioF = 0) => {
  const pr = parseFloat(precioR) || 0;
  const pf = parseFloat(precioF) || 0;
  let metros = 0, valor = 0;
  (piezas || []).forEach(p => {
    if (p.canto !== 'R' && p.canto !== 'F') return;
    const lados = Math.max(0, Math.min(4, parseInt(p.canto_lados) || 0));
    if (lados === 0) return;
    const bordes = [p.ancho_mm, p.ancho_mm, p.alto_mm, p.alto_mm].sort((a, b) => b - a);
    const largoMM = bordes.slice(0, lados).reduce((s, e) => s + e, 0) * (parseInt(p.cantidad) || 1);
    const m = largoMM / 1000;
    metros += m;
    valor += m * (p.canto === 'R' ? pr : pf);
  });
  return { metros: round2(metros), valor: round2(valor) };
};

/**
 * Calcula los costos de un proyecto v2. Precios (láminas, herrajes, canto)
 * consultados en BD (fuente de verdad). La mano de obra (%) se aplica sobre
 * TODO: láminas + herrajes + enchape + transporte + extras.
 *
 * @param plano.laminas  [{lamina_id, cantidad}] → optimización de corte
 * @param piezas         despiece (para el enchape)
 * @param herrajes       {herraje_id: cantidad}
 * @param transporte     valor fijo de transporte
 * @param extras         [{descripcion, valor}]
 * @param mano_obra_porcentaje (0–200%)
 */
export const calcularCostosDB = async ({ plano, piezas = [], herrajes = {}, transporte = 0, extras = [], mano_obra_porcentaje = 30 }) => {
  // ===== COSTO LÁMINAS =====
  let costo_laminas = 0;
  const laminasUsadas = plano?.laminas || [];

  if (laminasUsadas.length > 0) {
    const ids = laminasUsadas.map(l => l.lamina_id);
    const result = await pool.query(
      'SELECT id, precio_lamina FROM laminas WHERE id = ANY($1)',
      [ids]
    );
    const precios = Object.fromEntries(result.rows.map(r => [r.id, parseFloat(r.precio_lamina)]));

    laminasUsadas.forEach(l => {
      costo_laminas += (precios[l.lamina_id] || 0) * (l.cantidad || 0);
    });
  }

  // ===== COSTO HERRAJES =====
  let costo_herrajes = 0;
  const herrajesObj = herrajes || {};
  const herrajes_ids = Object.keys(herrajesObj);

  if (herrajes_ids.length > 0) {
    const result = await pool.query(
      'SELECT id, precio_unitario FROM herrajes WHERE id = ANY($1)',
      [herrajes_ids]
    );
    result.rows.forEach(h => {
      const cantidad = parseFloat(herrajesObj[h.id.toString()]) || 0;
      costo_herrajes += parseFloat(h.precio_unitario) * cantidad;
    });
  }

  // ===== ENCHAPE (canto) =====
  const preciosCanto = await pool.query(
    `SELECT clave, valor FROM configuracion WHERE clave IN ('precio_canto_rigido', 'precio_canto_flexible')`
  );
  const pc = Object.fromEntries(preciosCanto.rows.map(r => [r.clave, parseFloat(r.valor) || 0]));
  const { valor: costo_enchape } = calcularEnchape(piezas, pc.precio_canto_rigido, pc.precio_canto_flexible);

  // ===== TRANSPORTE + EXTRAS =====
  const costo_transporte = parseFloat(transporte) || 0;
  const costo_extras = (extras || []).reduce((s, e) => s + (parseFloat(e.valor) || 0), 0);

  // ===== BASE, MANO DE OBRA, TOTAL =====
  const base = costo_laminas + costo_herrajes + costo_enchape + costo_transporte + costo_extras;
  const pct = Math.min(200, Math.max(0, parseFloat(mano_obra_porcentaje) || 0));
  const mano_obra_valor = (base * pct) / 100;
  const total = base + mano_obra_valor;

  return {
    costo_laminas: round2(costo_laminas),
    costo_herrajes: round2(costo_herrajes),
    costo_enchape: round2(costo_enchape),
    costo_transporte: round2(costo_transporte),
    costo_extras: round2(costo_extras),
    subtotal: round2(base),
    mano_obra_valor: round2(mano_obra_valor),
    total: round2(total)
  };
};
