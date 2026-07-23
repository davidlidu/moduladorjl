import { pool } from '../config/database.js';

/**
 * Calcula los costos de un proyecto v2 a partir de:
 * - plano.laminas: [{lamina_id, cantidad}] → resultado de la optimización de corte
 * - herrajes: {herraje_id: cantidad}
 * - mano_obra_porcentaje (0–200%)
 * Precios consultados en BD (fuente de verdad).
 */
export const calcularCostosDB = async ({ plano, herrajes = {}, mano_obra_porcentaje = 30 }) => {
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

  // ===== SUBTOTAL, MANO DE OBRA, TOTAL =====
  const subtotal = costo_laminas + costo_herrajes;
  const pct = Math.min(200, Math.max(0, parseFloat(mano_obra_porcentaje) || 0));
  const mano_obra_valor = (subtotal * pct) / 100;
  const total = subtotal + mano_obra_valor;

  return {
    costo_laminas: parseFloat(costo_laminas.toFixed(2)),
    costo_herrajes: parseFloat(costo_herrajes.toFixed(2)),
    subtotal: parseFloat(subtotal.toFixed(2)),
    mano_obra_valor: parseFloat(mano_obra_valor.toFixed(2)),
    total: parseFloat(total.toFixed(2))
  };
};
