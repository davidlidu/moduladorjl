/**
 * Cálculo de costos del proyecto v2.
 *
 * Base de mano de obra: el porcentaje se aplica sobre TODO
 * (láminas + herrajes + enchape + transporte + extras).
 *
 * Enchape: se calcula por los metros lineales de canto de cada pieza
 * (según su tipo de canto R/F y el número de lados canteados) por el
 * precio por metro configurado para canto rígido / flexible.
 */

const round2 = (v) => parseFloat((v || 0).toFixed(2));

/**
 * Metros lineales y valor del enchape (canto) de un conjunto de piezas.
 * Para `lados` senta el canto en los bordes más largos primero
 * (ej. lados=1 → el borde frontal más largo; lados=4 → todo el perímetro).
 */
export const calcularEnchape = (piezas = [], precioR = 0, precioF = 0) => {
  const pr = parseFloat(precioR) || 0;
  const pf = parseFloat(precioF) || 0;
  let metros = 0;
  let valor = 0;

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
 * @param {Object}   plano                - resultado de optimizarCorte(): {laminas: [{cantidad, precio_lamina}]}
 * @param {Array}    piezas               - despiece (para calcular el enchape)
 * @param {Object}   herrajesSel          - {herraje_id: cantidad}
 * @param {Array}    herrajesLista        - catálogo [{id, precio_unitario}]
 * @param {Array}    laminasCatalogo      - catálogo de láminas (fallback de precio)
 * @param {number}   transporte           - valor fijo de transporte
 * @param {Array}    extras               - [{descripcion, valor}]
 * @param {number}   precioCantoRigido    - precio por metro de canto rígido
 * @param {number}   precioCantoFlexible  - precio por metro de canto flexible
 * @param {number}   mano_obra_porcentaje - 0 a 200%
 */
export const calcularCostos = ({
  plano,
  piezas = [],
  herrajesSel = {},
  herrajesLista = [],
  laminasCatalogo = [],
  transporte = 0,
  extras = [],
  precioCantoRigido = 0,
  precioCantoFlexible = 0,
  mano_obra_porcentaje = 30
}) => {
  // ===== LÁMINAS =====
  let costo_laminas = 0;
  (plano?.laminas || []).forEach(l => {
    const precio = parseFloat(l.precio_lamina)
      || parseFloat(laminasCatalogo.find(c => c.id === l.lamina_id)?.precio_lamina)
      || 0;
    costo_laminas += precio * (l.cantidad || 0);
  });

  // ===== HERRAJES =====
  let costo_herrajes = 0;
  Object.entries(herrajesSel).forEach(([id, cantidad]) => {
    const h = herrajesLista.find(x => x.id === parseInt(id));
    if (h && cantidad > 0) costo_herrajes += parseFloat(h.precio_unitario) * cantidad;
  });

  // ===== ENCHAPE (canto) =====
  const { metros: metros_canto, valor: costo_enchape } = calcularEnchape(piezas, precioCantoRigido, precioCantoFlexible);

  // ===== TRANSPORTE + EXTRAS =====
  const costo_transporte = parseFloat(transporte) || 0;
  const costo_extras = (extras || []).reduce((s, e) => s + (parseFloat(e.valor) || 0), 0);

  // ===== BASE, MANO DE OBRA, TOTAL =====
  const costo_materiales = costo_laminas + costo_herrajes + costo_enchape;
  const base = costo_materiales + costo_transporte + costo_extras;
  const pct = Math.min(200, Math.max(0, parseFloat(mano_obra_porcentaje) || 0));
  const mano_obra_valor = base * (pct / 100);
  const total = base + mano_obra_valor;

  return {
    costo_laminas: round2(costo_laminas),
    costo_herrajes: round2(costo_herrajes),
    costo_enchape: round2(costo_enchape),
    costo_transporte: round2(costo_transporte),
    costo_extras: round2(costo_extras),
    costo_materiales: round2(costo_materiales),
    metros_canto,
    subtotal: round2(base),
    mano_obra_porcentaje: pct,
    mano_obra_valor: round2(mano_obra_valor),
    total: round2(total),
    total_laminas: (plano?.laminas || []).reduce((s, l) => s + (l.cantidad || 0), 0)
  };
};
