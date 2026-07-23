/**
 * Calcula los costos del proyecto v2 a partir del plano de corte optimizado.
 *
 * @param {Object} plano - resultado de optimizarCorte(): {laminas: [{cantidad, precio_lamina}]}
 * @param {Object} herrajesSel - {herraje_id: cantidad}
 * @param {Array} herrajesLista - catálogo [{id, precio_unitario}]
 * @param {number} mano_obra_porcentaje - 0 a 200%
 */
export const calcularCostos = ({
  plano,
  herrajesSel = {},
  herrajesLista = [],
  laminasCatalogo = [],
  mano_obra_porcentaje = 30
}) => {
  // ===== COSTO LÁMINAS =====
  // Si el plano guardado no trae precio, se toma el precio actual del catálogo
  let costo_laminas = 0;
  (plano?.laminas || []).forEach(l => {
    const precio = parseFloat(l.precio_lamina)
      || parseFloat(laminasCatalogo.find(c => c.id === l.lamina_id)?.precio_lamina)
      || 0;
    costo_laminas += precio * (l.cantidad || 0);
  });

  // ===== COSTO HERRAJES =====
  let costo_herrajes = 0;
  Object.entries(herrajesSel).forEach(([id, cantidad]) => {
    const h = herrajesLista.find(x => x.id === parseInt(id));
    if (h && cantidad > 0) {
      costo_herrajes += parseFloat(h.precio_unitario) * cantidad;
    }
  });

  // ===== SUBTOTAL, MANO DE OBRA, TOTAL =====
  const subtotal = costo_laminas + costo_herrajes;
  const pct = Math.min(200, Math.max(0, parseFloat(mano_obra_porcentaje) || 0));
  const mano_obra_valor = subtotal * (pct / 100);
  const total = subtotal + mano_obra_valor;

  return {
    costo_laminas: parseFloat(costo_laminas.toFixed(2)),
    costo_herrajes: parseFloat(costo_herrajes.toFixed(2)),
    subtotal: parseFloat(subtotal.toFixed(2)),
    mano_obra_porcentaje: pct,
    mano_obra_valor: parseFloat(mano_obra_valor.toFixed(2)),
    total: parseFloat(total.toFixed(2)),
    total_laminas: (plano?.laminas || []).reduce((s, l) => s + (l.cantidad || 0), 0)
  };
};
