import api from './api';

export const configService = {
  obtener: async () => {
    const filas = (await api.get('/configuracion')).data;
    // → {clave: valor}
    const obj = {};
    filas.forEach(f => { obj[f.clave] = f.valor; });
    return { filas, valores: obj };
  },
  actualizar: async (cambios) => (await api.put('/configuracion', cambios)).data
};
