/**
 * Formatea un valor numérico como pesos colombianos
 */
export const formatearPeso = (valor) => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(valor || 0);
};

/**
 * Formatea una fecha en formato local colombiano
 */
export const formatearFecha = (fecha) => {
  if (!fecha) return '';
  return new Date(fecha).toLocaleDateString('es-CO');
};
