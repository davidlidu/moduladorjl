import api from './api';

export const laminasService = {
  obtenerTodas: async () => (await api.get('/laminas')).data,
  obtenerPorId: async (id) => (await api.get(`/laminas/${id}`)).data,
  crear: async (datos) => (await api.post('/laminas', datos)).data,
  actualizar: async (id, datos) => (await api.put(`/laminas/${id}`, datos)).data,
  eliminar: async (id) => (await api.delete(`/laminas/${id}`)).data
};
