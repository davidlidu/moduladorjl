import api from './api';

export const digitalizarService = {
  /**
   * Sube el boceto y lo digitaliza con IA.
   * @param {File} archivo - imagen del boceto
   * @returns {boceto_filename, ia, resultado|null, mensaje?}
   */
  digitalizar: async (archivo) => {
    const formData = new FormData();
    formData.append('boceto', archivo);
    const response = await api.post('/digitalizar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000 // la IA puede tardar
    });
    return response.data;
  },

  /**
   * Despiece por plantilla, sin IA.
   */
  plantilla: async ({ tipo_mueble, ancho_cm, alto_cm, profundidad_cm, espesor_mm }) => {
    const response = await api.post('/despiece/plantilla', {
      tipo_mueble, ancho_cm, alto_cm, profundidad_cm, espesor_mm
    });
    return response.data;
  }
};
