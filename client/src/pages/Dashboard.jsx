import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { proyectosService } from '../services/proyectosService';
import { formatearPeso, formatearFecha } from '../utils/formateo';

export default function Dashboard() {
  const [proyectos, setProyectos] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    cargarProyectos();
  }, []);

  const cargarProyectos = async () => {
    try {
      const data = await proyectosService.obtenerTodos();
      setProyectos(data.slice(0, 5));
    } catch (error) {
      console.error('Error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-2">ModuladorJL</h1>
        <p className="text-gray-500 mb-8">Calculador de presupuestos de muebles</p>

        <div className="grid grid-cols-2 gap-4 mb-12">
          <button
            onClick={() => navigate('/nuevo')}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700"
          >
            + Nuevo Proyecto
          </button>
          <button
            onClick={() => navigate('/proyectos')}
            className="bg-gray-200 text-gray-800 px-6 py-3 rounded-lg font-semibold hover:bg-gray-300"
          >
            Ver Todos los Proyectos
          </button>
        </div>

        <h2 className="text-2xl font-semibold mb-4">Proyectos Recientes</h2>
        <div className="space-y-2">
          {proyectos.length === 0 ? (
            <p className="text-gray-500">No hay proyectos. ¡Crea uno nuevo!</p>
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
                    {formatearFecha(p.fecha_creacion)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-lg">
                    {formatearPeso(p.total)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
