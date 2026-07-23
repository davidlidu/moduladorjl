import api from './api';

export const proyectosService = {
  obtenerTodos: async () => {
    const response = await api.get('/proyectos');
    return response.data;
  },

  obtenerPorId: async (id) => {
    const response = await api.get(`/proyectos/${id}`);
    return response.data;
  },

  crear: async (datos) => {
    const response = await api.post('/proyectos', datos);
    return response.data;
  },

  actualizar: async (id, datos) => {
    const response = await api.put(`/proyectos/${id}`, datos);
    return response.data;
  },

  eliminar: async (id) => {
    const response = await api.delete(`/proyectos/${id}`);
    return response.data;
  }
};
