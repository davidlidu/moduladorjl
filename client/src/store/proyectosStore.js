import { create } from 'zustand';

export const useProyectosStore = create((set) => ({
  // Estado
  proyectos: [],
  proyectoActual: null,
  cargando: false,
  error: null,

  // Acciones
  setProyectos: (proyectos) => set({ proyectos }),
  setProyectoActual: (proyecto) => set({ proyectoActual: proyecto }),
  setCargando: (cargando) => set({ cargando }),
  setError: (error) => set({ error }),

  // Actualizar proyecto en memoria
  actualizarProyecto: (id, datos) => set(state => ({
    proyectos: state.proyectos.map(p => p.id === id ? { ...p, ...datos } : p),
    proyectoActual: state.proyectoActual?.id === id
      ? { ...state.proyectoActual, ...datos }
      : state.proyectoActual
  })),

  // Eliminar proyecto en memoria
  eliminarProyecto: (id) => set(state => ({
    proyectos: state.proyectos.filter(p => p.id !== id),
    proyectoActual: state.proyectoActual?.id === id ? null : state.proyectoActual
  }))
}));
