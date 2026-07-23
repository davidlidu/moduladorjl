import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { proyectosService } from '../services/proyectosService';
import { formatearPeso, formatearFecha } from '../utils/formateo';

export default function Proyectos() {
  const [proyectos, setProyectos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    cargarProyectos();
  }, []);

  const cargarProyectos = async () => {
    setCargando(true);
    try {
      const data = await proyectosService.obtenerTodos();
      setProyectos(data);
    } catch (error) {
      toast.error('Error cargando proyectos');
    }
    setCargando(false);
  };

  const handleEliminar = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('¿Eliminar este proyecto?')) return;
    try {
      await proyectosService.eliminar(id);
      setProyectos(prev => prev.filter(p => p.id !== id));
      toast.success('Proyecto eliminado');
    } catch (error) {
      toast.error('Error eliminando proyecto');
    }
  };

  if (cargando) return <div className="p-8">Cargando proyectos...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Todos los Proyectos</h1>
          <button
            onClick={() => navigate('/nuevo')}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700"
          >
            + Nuevo Proyecto
          </button>
        </div>

        <div className="space-y-2">
          {proyectos.length === 0 ? (
            <p className="text-gray-500">No hay proyectos guardados.</p>
          ) : (
            proyectos.map(p => (
              <div
                key={p.id}
                className="flex justify-between items-center bg-white p-4 rounded-lg shadow hover:shadow-md cursor-pointer"
                onClick={() => navigate(`/proyecto/${p.id}`)}
              >
                <div>
                  <h3 className="font-semibold">{p.nombre}</h3>
                  <p className="text-gray-500 text-sm">
                    {p.tipo_mueble || 'mueble'} · {formatearFecha(p.fecha_creacion)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <p className="font-bold text-lg">
                    {formatearPeso(p.total)}
                  </p>
                  <button
                    onClick={(e) => handleEliminar(e, p.id)}
                    className="text-red-500 hover:text-red-700 text-sm font-semibold"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
