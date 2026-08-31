/**
 * Optimizador de corte 2D — MaxRects (Best Short Side Fit) multi-hoja.
 *
 * Mejora clave frente al empaque por estantes: todas las piezas de una misma
 * lámina se empacan en un pool común de hojas. Cada pieza busca el mejor hueco
 * disponible en CUALQUIER hoja ya abierta antes de abrir una nueva. Así las
 * piezas pequeñas o "libres" rellenan los espacios que dejan las piezas grandes
 * (p. ej. una puerta enorme deja franjas laterales que ahora se aprovechan),
 * reduciendo el desperdicio global.
 *
 * Convenciones:
 * - La veta de la lámina corre a lo largo de su ALTO (dimensión larga).
 * - Pieza veta 'vertical': se coloca (w=ancho, h=alto) — su alto sigue la veta.
 * - Pieza veta 'horizontal': se coloca rotada (w=alto, h=ancho).
 * - Pieza veta 'libre': se prueba en ambas orientaciones.
 * - kerf_mm: disco de sierra descontado entre cortes.
 * - refilo_mm: borde descontado en todo el perímetro de la lámina.
 *
 * Salida:
 *   {
 *     laminas: [{lamina_id, marca, nombre, color_hex, cantidad,
 *                hojas: [{piezas: [{x,y,w,h,etiqueta,rotada}], desperdicio_pct}]}],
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

const EPS = 0.01;

// ¿El rect `a` está contenido dentro de `b`?
const contenido = (a, b) =>
  a.x >= b.x - EPS && a.y >= b.y - EPS &&
  a.x + a.w <= b.x + b.w + EPS && a.y + a.h <= b.y + b.h + EPS;

// Divide un rectángulo libre `fr` restándole el área ocupada `used` (estilo MaxRects).
const dividirLibre = (fr, used) => {
  // Sin solape → el rectángulo libre queda intacto.
  if (used.x >= fr.x + fr.w - EPS || used.x + used.w <= fr.x + EPS ||
      used.y >= fr.y + fr.h - EPS || used.y + used.h <= fr.y + EPS) {
    return [fr];
  }
  const res = [];
  if (used.x > fr.x + EPS) res.push({ x: fr.x, y: fr.y, w: used.x - fr.x, h: fr.h });
  if (used.x + used.w < fr.x + fr.w - EPS) res.push({ x: used.x + used.w, y: fr.y, w: fr.x + fr.w - (used.x + used.w), h: fr.h });
  if (used.y > fr.y + EPS) res.push({ x: fr.x, y: fr.y, w: fr.w, h: used.y - fr.y });
  if (used.y + used.h < fr.y + fr.h - EPS) res.push({ x: fr.x, y: used.y + used.h, w: fr.w, h: fr.y + fr.h - (used.y + used.h) });
  return res;
};

// Elimina rectángulos libres degenerados o contenidos en otro.
const podarLibres = (rects) => {
  const limpios = rects.filter(r => r.w > EPS && r.h > EPS);
  const res = [];
  for (let i = 0; i < limpios.length; i++) {
    let dentro = false;
    for (let j = 0; j < limpios.length; j++) {
      if (i !== j && contenido(limpios[i], limpios[j])) {
        // Si son idénticos, conservar solo el de índice menor.
        const igual = Math.abs(limpios[i].w - limpios[j].w) < EPS &&
                      Math.abs(limpios[i].h - limpios[j].h) < EPS &&
                      Math.abs(limpios[i].x - limpios[j].x) < EPS &&
                      Math.abs(limpios[i].y - limpios[j].y) < EPS;
        if (!igual || j < i) { dentro = true; break; }
      }
    }
    if (!dentro) res.push(limpios[i]);
  }
  return res;
};

// Mejor hueco para una pieza dentro de una hoja (Best Short Side Fit).
const mejorHueco = (hoja, pieza) => {
  let mejor = null;
  for (const fr of hoja.libres) {
    for (const o of orientaciones(pieza)) {
      if (o.w <= fr.w + EPS && o.h <= fr.h + EPS) {
        const sobraX = fr.w - o.w;
        const sobraY = fr.h - o.h;
        const ladoCorto = Math.min(sobraX, sobraY);
        const ladoLargo = Math.max(sobraX, sobraY);
        if (!mejor || ladoCorto < mejor.ladoCorto - EPS ||
            (Math.abs(ladoCorto - mejor.ladoCorto) < EPS && ladoLargo < mejor.ladoLargo)) {
          mejor = { x: fr.x, y: fr.y, w: o.w, h: o.h, rotada: o.rotada, ladoCorto, ladoLargo };
        }
      }
    }
  }
  return mejor;
};

// Coloca la pieza en la hoja y actualiza sus rectángulos libres.
const colocar = (hoja, pieza, p, kerf, refilo, sheetW, sheetH) => {
  hoja.piezas.push({
    x: p.x + refilo,
    y: p.y + refilo,
    w: p.w,
    h: p.h,
    etiqueta: pieza.etiqueta,
    rotada: p.rotada
  });
  // Reservar el kerf (ancho del disco) a la derecha y abajo, sin salir de la hoja.
  const used = {
    x: p.x,
    y: p.y,
    w: Math.min(p.w + kerf, sheetW - p.x),
    h: Math.min(p.h + kerf, sheetH - p.y)
  };
  const nuevas = [];
  for (const fr of hoja.libres) nuevas.push(...dividirLibre(fr, used));
  hoja.libres = podarLibres(nuevas);
};

const nuevaHoja = (sheetW, sheetH) => ({
  libres: [{ x: 0, y: 0, w: sheetW, h: sheetH }],
  piezas: []
});

/**
 * Empaca un conjunto de items (piezas ya expandidas por cantidad) en el mínimo
 * número de hojas, rellenando huecos entre hojas abiertas.
 */
const empacarHojas = (items, sheetW, sheetH, kerf, refilo, fullW, fullH) => {
  // Ordenar por área descendente (y lado mayor como desempate): primero las
  // piezas grandes; las pequeñas rellenan después los huecos que dejan.
  const pendientes = [...items].sort((a, b) => {
    const areaA = a.ancho_mm * a.alto_mm;
    const areaB = b.ancho_mm * b.alto_mm;
    if (Math.abs(areaB - areaA) > EPS) return areaB - areaA;
    return Math.max(b.ancho_mm, b.alto_mm) - Math.max(a.ancho_mm, a.alto_mm);
  });

  const hojas = [];
  const noCaben = [];

  for (const pieza of pendientes) {
    // Buscar el mejor hueco en TODAS las hojas ya abiertas.
    let hojaDestino = null;
    let colocacion = null;
    for (const hoja of hojas) {
      const p = mejorHueco(hoja, pieza);
      if (p && (!colocacion ||
          p.ladoCorto < colocacion.ladoCorto - EPS ||
          (Math.abs(p.ladoCorto - colocacion.ladoCorto) < EPS && p.ladoLargo < colocacion.ladoLargo))) {
        colocacion = p;
        hojaDestino = hoja;
      }
    }

    if (hojaDestino) {
      colocar(hojaDestino, pieza, colocacion, kerf, refilo, sheetW, sheetH);
      continue;
    }

    // No cabe en ninguna hoja abierta → abrir una nueva.
    const hoja = nuevaHoja(sheetW, sheetH);
    const p = mejorHueco(hoja, pieza);
    if (!p) { noCaben.push(pieza); continue; }
    colocar(hoja, pieza, p, kerf, refilo, sheetW, sheetH);
    hojas.push(hoja);
  }

  // Desperdicio por hoja calculado sobre el área REAL de la lámina.
  hojas.forEach(hoja => {
    const areaPiezas = hoja.piezas.reduce((s, p) => s + p.w * p.h, 0);
    hoja.desperdicio_pct = parseFloat((100 * (1 - areaPiezas / (fullW * fullH))).toFixed(1));
  });

  return { hojas, noCaben };
};

export const optimizarCorte = (piezas, laminas, opciones = {}) => {
  const kerf = parseFloat(opciones.kerf_mm ?? 3);
  const refilo = parseFloat(opciones.refilo_mm ?? 10);
  const errores = [];

  // Expandir cantidades y agrupar por lámina asignada.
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

    const fullW = lamina.ancho_mm;
    const fullH = lamina.alto_mm;
    // Área útil (descontando refilo perimetral).
    const sheetW = fullW - 2 * refilo;
    const sheetH = fullH - 2 * refilo;

    // Validar piezas imposibles.
    items.forEach(p => {
      const cabeNormal = p.ancho_mm <= sheetW && p.alto_mm <= sheetH;
      const cabeRotada = p.alto_mm <= sheetW && p.ancho_mm <= sheetH;
      const puedeRotar = p.veta === 'libre' || p.veta === 'horizontal';
      if (!cabeNormal && !(puedeRotar && cabeRotada)) {
        errores.push(`"${p.etiqueta}" (${p.ancho_mm}×${p.alto_mm}mm) no cabe en la lámina ${lamina.marca} ${lamina.nombre}`);
      }
    });

    const { hojas, noCaben } = empacarHojas(items, sheetW, sheetH, kerf, refilo, fullW, fullH);
    noCaben.forEach(p => {
      if (!errores.some(e => e.includes(p.etiqueta))) {
        errores.push(`"${p.etiqueta}" no cupo en ninguna hoja`);
      }
    });

    const areaPiezas = items.reduce((s, p) => s + p.ancho_mm * p.alto_mm, 0);
    areaTotalPiezas += areaPiezas;
    areaTotalHojas += hojas.length * fullW * fullH;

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
