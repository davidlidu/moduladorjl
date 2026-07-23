/**
 * Optimizador de corte 2D (guillotina por estantes / shelf packing).
 *
 * Convenciones:
 * - La veta de la lámina corre a lo largo de su ALTO (dimensión larga).
 * - Pieza veta 'vertical': su alto sigue la veta → se coloca (w=ancho, h=alto).
 * - Pieza veta 'horizontal': su ancho sigue la veta → se coloca rotada (w=alto, h=ancho).
 * - Pieza veta 'libre': se prueba en ambas orientaciones.
 * - kerf_mm: disco de sierra descontado entre cortes.
 * - refilo_mm: borde descontado en todo el perímetro de la lámina.
 *
 * Entrada:
 *   piezas: [{etiqueta, ancho_mm, alto_mm, espesor_mm, cantidad, lamina_id, veta}]
 *   laminas: catálogo [{id, marca, nombre, ancho_mm, alto_mm, espesor_mm, precio_lamina}]
 *   opciones: {kerf_mm, refilo_mm}
 *
 * Salida:
 *   {
 *     laminas: [{lamina_id, marca, nombre, color_hex, cantidad, hojas: [{piezas: [{x,y,w,h,etiqueta,rotada}], desperdicio_pct}]}],
 *     desperdicio_pct, area_piezas_m2, errores: [...]
 *   }
 */

const orientaciones = (pieza) => {
  const normal = { w: pieza.ancho_mm, h: pieza.alto_mm, rotada: false };
  const rotado = { w: pieza.alto_mm, h: pieza.ancho_mm, rotada: true };
  if (pieza.veta === 'horizontal') return [rotado];
  if (pieza.veta === 'libre') return [normal, rotado];
  return [normal]; // 'vertical' o sin definir
};

const empacarHojas = (items, sheetW, sheetH, kerf) => {
  // Ordenar por lado mayor descendente (mejora el empaque)
  const pendientes = [...items].sort(
    (a, b) => Math.max(b.ancho_mm, b.alto_mm) - Math.max(a.ancho_mm, a.alto_mm)
  );

  const hojas = [];
  const noCaben = [];

  while (pendientes.length > 0) {
    // Nueva hoja: estantes apilados a lo alto
    const hoja = { piezas: [] };
    let cursorY = 0;

    while (true) {
      // Armar un estante con lo que quepa
      let shelfH = 0;
      let cursorX = 0;
      let colocoAlgo = false;

      for (let i = 0; i < pendientes.length; i++) {
        const pieza = pendientes[i];
        let mejor = null;

        for (const o of orientaciones(pieza)) {
          const cabeAncho = cursorX + o.w <= sheetW;
          const alto = shelfH > 0 ? Math.max(shelfH, o.h) : o.h;
          const cabeAlto = cursorY + alto <= sheetH;
          if (cabeAncho && cabeAlto) {
            // Preferir la orientación que menos crezca el estante
            if (!mejor || o.h < mejor.h) mejor = o;
          }
        }

        if (mejor) {
          hoja.piezas.push({
            x: cursorX,
            y: cursorY,
            w: mejor.w,
            h: mejor.h,
            etiqueta: pieza.etiqueta,
            rotada: mejor.rotada
          });
          cursorX += mejor.w + kerf;
          shelfH = Math.max(shelfH, mejor.h);
          pendientes.splice(i, 1);
          i--;
          colocoAlgo = true;
        }
      }

      if (!colocoAlgo) break;
      cursorY += shelfH + kerf;
      if (cursorY >= sheetH) break;
    }

    if (hoja.piezas.length === 0) {
      // La pieza más grande no cabe en una hoja vacía
      noCaben.push(pendientes.shift());
      continue;
    }

    const areaPiezas = hoja.piezas.reduce((s, p) => s + p.w * p.h, 0);
    hoja.desperdicio_pct = parseFloat(
      (100 * (1 - areaPiezas / (sheetW * sheetH))).toFixed(1)
    );
    hojas.push(hoja);
  }

  return { hojas, noCaben };
};

export const optimizarCorte = (piezas, laminas, opciones = {}) => {
  const kerf = parseFloat(opciones.kerf_mm ?? 3);
  const refilo = parseFloat(opciones.refilo_mm ?? 10);
  const errores = [];

  // Expandir cantidades y agrupar por lámina asignada
  const grupos = {};
  piezas.forEach((pieza, idx) => {
    if (!pieza.lamina_id) {
      errores.push(`Pieza "${pieza.etiqueta || idx + 1}" sin lámina asignada`);
      return;
    }
    const key = String(pieza.lamina_id);
    if (!grupos[key]) grupos[key] = [];
    for (let c = 0; c < (parseInt(pieza.cantidad) || 1); c++) {
      grupos[key].push({ ...pieza, etiqueta: pieza.etiqueta || `Pieza ${idx + 1}` });
    }
  });

  const resultado = { laminas: [], errores };
  let areaTotalPiezas = 0;
  let areaTotalHojas = 0;

  for (const [laminaId, items] of Object.entries(grupos)) {
    const lamina = laminas.find(l => l.id === parseInt(laminaId));
    if (!lamina) {
      errores.push(`Lámina id ${laminaId} no encontrada en el catálogo`);
      continue;
    }

    // Área útil (descontando refilo perimetral)
    const sheetW = lamina.ancho_mm - 2 * refilo;
    const sheetH = lamina.alto_mm - 2 * refilo;

    // Validar piezas imposibles
    items.forEach(p => {
      const cabeNormal = p.ancho_mm <= sheetW && p.alto_mm <= sheetH;
      const cabeRotada = p.alto_mm <= sheetW && p.ancho_mm <= sheetH;
      const puedeRotar = p.veta === 'libre' || p.veta === 'horizontal';
      if (!cabeNormal && !(puedeRotar && cabeRotada)) {
        errores.push(`"${p.etiqueta}" (${p.ancho_mm}×${p.alto_mm}mm) no cabe en la lámina ${lamina.marca} ${lamina.nombre}`);
      }
    });

    const { hojas, noCaben } = empacarHojas(items, sheetW, sheetH, kerf);
    noCaben.forEach(p => {
      if (!errores.some(e => e.includes(p.etiqueta))) {
        errores.push(`"${p.etiqueta}" no cupo en ninguna hoja`);
      }
    });

    const areaPiezas = items.reduce((s, p) => s + p.ancho_mm * p.alto_mm, 0);
    areaTotalPiezas += areaPiezas;
    areaTotalHojas += hojas.length * lamina.ancho_mm * lamina.alto_mm;

    resultado.laminas.push({
      lamina_id: lamina.id,
      marca: lamina.marca,
      nombre: lamina.nombre,
      color_hex: lamina.color_hex,
      ancho_mm: lamina.ancho_mm,
      alto_mm: lamina.alto_mm,
      espesor_mm: lamina.espesor_mm,
      precio_lamina: parseFloat(lamina.precio_lamina),
      cantidad: hojas.length,
      hojas
    });
  }

  resultado.desperdicio_pct = areaTotalHojas > 0
    ? parseFloat((100 * (1 - areaTotalPiezas / areaTotalHojas)).toFixed(1))
    : 0;
  resultado.area_piezas_m2 = parseFloat((areaTotalPiezas / 1e6).toFixed(2));
  resultado.kerf_mm = kerf;
  resultado.refilo_mm = refilo;

  return resultado;
};
