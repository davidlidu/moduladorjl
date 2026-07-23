import api from './api';

export const herrajesService = {
  obtenerTodos: async () => (await api.get('/herrajes')).data,
  obtenerPorId: async (id) => (await api.get(`/herrajes/${id}`)).data,
  crear: async (datos) => (await api.post('/herrajes', datos)).data,
  actualizar: async (id, datos) => (await api.put(`/herrajes/${id}`, datos)).data,
  eliminar: async (id) => (await api.delete(`/herrajes/${id}`)).data
};
