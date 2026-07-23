/**
 * Plantillas de despiece estándar de carpintería por tipo de mueble.
 * Todas las medidas en mm. El usuario edita el resultado después.
 *
 * Convenciones:
 * - Los laterales cargan la tapa y la base (tapa/base van entre laterales).
 * - Entrepaños descuentan 20mm de profundidad para el fondo.
 * - Puertas descuentan 3mm de holgura por lado.
 * - veta: 'vertical' sigue el alto de la pieza, 'horizontal' el ancho, 'libre' rota.
 */

const redondear = (v) => Math.round(v);

export const generarDespiece = (tipo_mueble, ancho_mm, alto_mm, prof_mm, espesor_mm = 18) => {
  const e = espesor_mm;
  const piezas = [];

  const add = (etiqueta, ancho, alto, cantidad, veta = 'vertical', espesor = e) => {
    if (ancho > 0 && alto > 0 && cantidad > 0) {
      piezas.push({
        etiqueta,
        ancho_mm: redondear(ancho),
        alto_mm: redondear(alto),
        espesor_mm: espesor,
        cantidad,
        veta
      });
    }
  };

  const tipo = (tipo_mueble || '').toLowerCase();

  if (tipo.includes('closet') || tipo.includes('clóset') || tipo.includes('armario') || tipo.includes('ropero')) {
    const numModulos = ancho_mm > 1200 ? 2 : 1;
    const anchoInterno = ancho_mm - 2 * e - (numModulos - 1) * e;
    const anchoModulo = anchoInterno / numModulos;

    add('Lateral', prof_mm, alto_mm, 2);
    if (numModulos > 1) add('Divisor central', prof_mm, alto_mm - 2 * e, numModulos - 1);
    add('Tapa', ancho_mm - 2 * e, prof_mm, 1, 'horizontal');
    add('Base', ancho_mm - 2 * e, prof_mm, 1, 'horizontal');
    add('Entrepaño', anchoModulo, prof_mm - 20, 3 * numModulos, 'horizontal');
    add('Puerta', ancho_mm / (numModulos * 2) - 3, alto_mm - 6, numModulos * 2);
    add('Fondo (4mm)', ancho_mm - 10, alto_mm - 10, 1, 'libre', 4);
  } else if (tipo.includes('cocina') || tipo.includes('alacena') || tipo.includes('aereo') || tipo.includes('aéreo')) {
    add('Lateral', prof_mm, alto_mm, 2);
    add('Tapa', ancho_mm - 2 * e, prof_mm, 1, 'horizontal');
    add('Base', ancho_mm - 2 * e, prof_mm, 1, 'horizontal');
    add('Entrepaño', ancho_mm - 2 * e, prof_mm - 20, 1, 'horizontal');
    add('Puerta', ancho_mm / 2 - 3, alto_mm - 6, 2);
    add('Fondo (4mm)', ancho_mm - 10, alto_mm - 10, 1, 'libre', 4);
  } else if (tipo.includes('escritorio') || tipo.includes('mesa')) {
    add('Superficie', ancho_mm, prof_mm, 1, 'horizontal');
    add('Lateral', prof_mm, alto_mm - e, 2);
    add('Faldón trasero', ancho_mm - 2 * e, 300, 1, 'horizontal');
  } else if (tipo.includes('cajon') || tipo.includes('cajón') || tipo.includes('gavet')) {
    const altoCajon = 150;
    add('Frente cajón', ancho_mm - 6, altoCajon + 30, 1, 'horizontal');
    add('Lateral cajón', prof_mm - 50, altoCajon, 2, 'horizontal');
    add('Trasera cajón', ancho_mm - 2 * e - 26, altoCajon, 1, 'horizontal');
    add('Fondo cajón (4mm)', ancho_mm - 2 * e - 26, prof_mm - 50, 1, 'libre', 4);
  } else if (tipo.includes('biblioteca') || tipo.includes('estante') || tipo.includes('repisa')) {
    add('Lateral', prof_mm, alto_mm, 2);
    add('Tapa', ancho_mm - 2 * e, prof_mm, 1, 'horizontal');
    add('Base', ancho_mm - 2 * e, prof_mm, 1, 'horizontal');
    add('Entrepaño', ancho_mm - 2 * e, prof_mm - 20, 4, 'horizontal');
    add('Fondo (4mm)', ancho_mm - 10, alto_mm - 10, 1, 'libre', 4);
  } else {
    // Módulo genérico: caja con puertas y un entrepaño
    add('Lateral', prof_mm, alto_mm, 2);
    add('Tapa', ancho_mm - 2 * e, prof_mm, 1, 'horizontal');
    add('Base', ancho_mm - 2 * e, prof_mm, 1, 'horizontal');
    add('Entrepaño', ancho_mm - 2 * e, prof_mm - 20, 2, 'horizontal');
    add('Puerta', ancho_mm / 2 - 3, alto_mm - 6, 2);
    add('Fondo (4mm)', ancho_mm - 10, alto_mm - 10, 1, 'libre', 4);
  }

  return piezas;
};
