import api from './api';

export const configService = {
  obtener: async () => {
    const filas = (await api.get('/configuracion')).data;
    // → {clave: valor}
    const obj = {};
    filas.forEach(f => { obj[f.clave] = f.valor; });
    return { filas, valores: obj };
  },
  actualizar: async (cambios) => (await api.put('/configuracion', cambios)).data,
  subirLogo: async (archivo) => {
    const formData = new FormData();
    formData.append('logo', archivo);
    const { data } = await api.post('/configuracion/logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return data; // { marca_logo_filename }
  }
};
