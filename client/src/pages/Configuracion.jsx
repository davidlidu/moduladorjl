import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { configService } from '../services/configService';
import { laminasService } from '../services/laminasService';
import { herrajesService } from '../services/herrajesService';

const ETIQUETAS = {
  mano_obra_porcentaje: 'Mano de obra por defecto (%) — hasta 200',
  kerf_mm: 'Disco de sierra / kerf (mm)',
  refilo_mm: 'Refilo de bordes de lámina (mm)',
  moneda: 'Moneda',
  nombre_negocio: 'Nombre del negocio (aparece en PDF)'
};

const LAMINA_VACIA = { marca: '', nombre: '', color_hex: '#D4A574', textura: 'madera', ancho_mm: 2140, alto_mm: 2500, espesor_mm: 18, precio_lamina: '' };

export default function Configuracion() {
  const [config, setConfig] = useState([]);
  const [laminas, setLaminas] = useState([]);
  const [herrajes, setHerrajes] = useState([]);
  const [nuevaLamina, setNuevaLamina] = useState(LAMINA_VACIA);
  const [cargando, setCargando] = useState(true);

  useEffect(() => { cargar(); }, []);

  const cargar = async () => {
    setCargando(true);
    try {
      const [c, l, h] = await Promise.all([
        configService.obtener(),
        laminasService.obtenerTodas(),
        herrajesService.obtenerTodos()
      ]);
      setConfig(c.filas);
      setLaminas(l);
      setHerrajes(h);
    } catch {
      toast.error('Error cargando configuración');
    }
    setCargando(false);
  };

  // ===== Config general =====
  const editarConfig = (clave, valor) => {
    setConfig(prev => prev.map(f => f.clave === clave ? { ...f, valor } : f));
  };

  const guardarConfig = async () => {
    try {
      const cambios = Object.fromEntries(config.map(f => [f.clave, f.valor]));
      await configService.actualizar(cambios);
      toast.success('Configuración guardada');
    } catch {
      toast.error('Error guardando configuración');
    }
  };

  // ===== Láminas =====
  const editarLamina = (id, campo, valor) => {
    setLaminas(prev => prev.map(l => l.id === id ? { ...l, [campo]: valor } : l));
  };

  const guardarLamina = async (id) => {
    const l = laminas.find(x => x.id === id);
    try {
      await laminasService.actualizar(id, {
        marca: l.marca, nombre: l.nombre, color_hex: l.color_hex,
        ancho_mm: parseInt(l.ancho_mm), alto_mm: parseInt(l.alto_mm),
        espesor_mm: parseInt(l.espesor_mm), precio_lamina: parseFloat(l.precio_lamina)
      });
      toast.success('Lámina actualizada');
    } catch {
      toast.error('Error guardando lámina');
    }
  };

  const eliminarLamina = async (id) => {
    if (!window.confirm('¿Eliminar esta lámina del catálogo?')) return;
    try {
      await laminasService.eliminar(id);
      setLaminas(prev => prev.filter(l => l.id !== id));
      toast.success('Lámina eliminada');
    } catch {
      toast.error('Error eliminando');
    }
  };

  const agregarLamina = async () => {
    if (!nuevaLamina.marca || !nuevaLamina.nombre || !nuevaLamina.precio_lamina) {
      toast.error('Marca, nombre y precio son requeridos');
      return;
    }
    try {
      const creada = await laminasService.crear({
        ...nuevaLamina,
        ancho_mm: parseInt(nuevaLamina.ancho_mm),
        alto_mm: parseInt(nuevaLamina.alto_mm),
        espesor_mm: parseInt(nuevaLamina.espesor_mm),
        precio_lamina: parseFloat(nuevaLamina.precio_lamina)
      });
      setLaminas(prev => [...prev, creada]);
      setNuevaLamina(LAMINA_VACIA);
      toast.success('Lámina agregada');
    } catch {
      toast.error('Error agregando lámina');
    }
  };

  // ===== Herrajes =====
  const editarHerraje = (id, campo, valor) => {
    setHerrajes(prev => prev.map(h => h.id === id ? { ...h, [campo]: valor } : h));
  };

  const guardarHerraje = async (id) => {
    const h = herrajes.find(x => x.id === id);
    try {
      await herrajesService.actualizar(id, {
        nombre: h.nombre,
        precio_unitario: parseFloat(h.precio_unitario),
        unidad: h.unidad
      });
      toast.success('Herraje actualizado');
    } catch {
      toast.error('Error guardando herraje');
    }
  };

  const eliminarHerraje = async (id) => {
    if (!window.confirm('¿Eliminar este herraje?')) return;
    try {
      await herrajesService.eliminar(id);
      setHerrajes(prev => prev.filter(h => h.id !== id));
      toast.success('Herraje eliminado');
    } catch {
      toast.error('Error eliminando');
    }
  };

  if (cargando) return <div className="p-8">Cargando configuración...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <h1 className="text-3xl font-bold">⚙️ Configuración</h1>

        {/* ===== General ===== */}
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold mb-4">Parámetros generales</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {config.map(f => (
              <div key={f.clave}>
                <label className="block text-sm font-semibold mb-1">
                  {ETIQUETAS[f.clave] || f.clave}
                </label>
                <input
                  type="text"
                  value={f.valor}
                  onChange={(e) => editarConfig(f.clave, e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
                {f.descripcion && <p className="text-xs text-gray-400 mt-1">{f.descripcion}</p>}
              </div>
            ))}
          </div>
          <button
            onClick={guardarConfig}
            className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700"
          >
            Guardar configuración
          </button>
        </section>

        {/* ===== Láminas ===== */}
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold mb-4">Catálogo de láminas</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-600">
                  <th className="py-2 pr-2">Color</th>
                  <th className="py-2 pr-2">Marca</th>
                  <th className="py-2 pr-2">Nombre</th>
                  <th className="py-2 pr-2">Ancho</th>
                  <th className="py-2 pr-2">Alto</th>
                  <th className="py-2 pr-2">Esp.</th>
                  <th className="py-2 pr-2">Precio</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {laminas.map(l => (
                  <tr key={l.id} className="border-b">
                    <td className="py-2 pr-2">
                      <input type="color" value={l.color_hex || '#dddddd'}
                        onChange={(e) => editarLamina(l.id, 'color_hex', e.target.value)}
                        onBlur={() => guardarLamina(l.id)}
                        className="w-9 h-9 rounded cursor-pointer" />
                    </td>
                    <td className="py-2 pr-2">
                      <input type="text" value={l.marca}
                        onChange={(e) => editarLamina(l.id, 'marca', e.target.value)}
                        onBlur={() => guardarLamina(l.id)}
                        className="w-24 border border-gray-300 rounded px-2 py-1" />
                    </td>
                    <td className="py-2 pr-2">
                      <input type="text" value={l.nombre}
                        onChange={(e) => editarLamina(l.id, 'nombre', e.target.value)}
                        onBlur={() => guardarLamina(l.id)}
                        className="w-36 border border-gray-300 rounded px-2 py-1" />
                    </td>
                    <td className="py-2 pr-2">
                      <input type="number" value={l.ancho_mm}
                        onChange={(e) => editarLamina(l.id, 'ancho_mm', e.target.value)}
                        onBlur={() => guardarLamina(l.id)}
                        className="w-20 border border-gray-300 rounded px-2 py-1" />
                    </td>
                    <td className="py-2 pr-2">
                      <input type="number" value={l.alto_mm}
                        onChange={(e) => editarLamina(l.id, 'alto_mm', e.target.value)}
                        onBlur={() => guardarLamina(l.id)}
                        className="w-20 border border-gray-300 rounded px-2 py-1" />
                    </td>
                    <td className="py-2 pr-2">
                      <input type="number" value={l.espesor_mm}
                        onChange={(e) => editarLamina(l.id, 'espesor_mm', e.target.value)}
                        onBlur={() => guardarLamina(l.id)}
                        className="w-14 border border-gray-300 rounded px-2 py-1" />
                    </td>
                    <td className="py-2 pr-2">
                      <input type="number" value={l.precio_lamina}
                        onChange={(e) => editarLamina(l.id, 'precio_lamina', e.target.value)}
                        onBlur={() => guardarLamina(l.id)}
                        className="w-28 border border-gray-300 rounded px-2 py-1 text-right" />
                    </td>
                    <td className="py-2">
                      <button onClick={() => eliminarLamina(l.id)} className="text-red-500 hover:text-red-700">✕</button>
                    </td>
                  </tr>
                ))}
                {/* Fila nueva lámina */}
                <tr className="bg-gray-50">
                  <td className="py-2 pr-2">
                    <input type="color" value={nuevaLamina.color_hex}
                      onChange={(e) => setNuevaLamina(p => ({ ...p, color_hex: e.target.value }))}
                      className="w-9 h-9 rounded cursor-pointer" />
                  </td>
                  <td className="py-2 pr-2">
                    <input type="text" placeholder="Marca" value={nuevaLamina.marca}
                      onChange={(e) => setNuevaLamina(p => ({ ...p, marca: e.target.value }))}
                      className="w-24 border border-gray-300 rounded px-2 py-1" />
                  </td>
                  <td className="py-2 pr-2">
                    <input type="text" placeholder="Nombre" value={nuevaLamina.nombre}
                      onChange={(e) => setNuevaLamina(p => ({ ...p, nombre: e.target.value }))}
                      className="w-36 border border-gray-300 rounded px-2 py-1" />
                  </td>
                  <td className="py-2 pr-2">
                    <input type="number" value={nuevaLamina.ancho_mm}
                      onChange={(e) => setNuevaLamina(p => ({ ...p, ancho_mm: e.target.value }))}
                      className="w-20 border border-gray-300 rounded px-2 py-1" />
                  </td>
                  <td className="py-2 pr-2">
                    <input type="number" value={nuevaLamina.alto_mm}
                      onChange={(e) => setNuevaLamina(p => ({ ...p, alto_mm: e.target.value }))}
                      className="w-20 border border-gray-300 rounded px-2 py-1" />
                  </td>
                  <td className="py-2 pr-2">
                    <input type="number" value={nuevaLamina.espesor_mm}
                      onChange={(e) => setNuevaLamina(p => ({ ...p, espesor_mm: e.target.value }))}
                      className="w-14 border border-gray-300 rounded px-2 py-1" />
                  </td>
                  <td className="py-2 pr-2">
                    <input type="number" placeholder="Precio" value={nuevaLamina.precio_lamina}
                      onChange={(e) => setNuevaLamina(p => ({ ...p, precio_lamina: e.target.value }))}
                      className="w-28 border border-gray-300 rounded px-2 py-1 text-right" />
                  </td>
                  <td className="py-2">
                    <button onClick={agregarLamina} className="bg-blue-600 text-white px-3 py-1 rounded text-xs font-semibold hover:bg-blue-700">
                      + Agregar
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* ===== Herrajes ===== */}
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold mb-4">Catálogo de herrajes</h2>
          <div className="space-y-2">
            {herrajes.map(h => (
              <div key={h.id} className="flex items-center gap-3 border-b py-2">
                <input type="text" value={h.nombre}
                  onChange={(e) => editarHerraje(h.id, 'nombre', e.target.value)}
                  onBlur={() => guardarHerraje(h.id)}
                  className="flex-1 border border-gray-300 rounded px-2 py-1 text-sm" />
                <span className="text-xs text-gray-500">$</span>
                <input type="number" value={h.precio_unitario}
                  onChange={(e) => editarHerraje(h.id, 'precio_unitario', e.target.value)}
                  onBlur={() => guardarHerraje(h.id)}
                  className="w-28 border border-gray-300 rounded px-2 py-1 text-right text-sm" />
                <select value={h.unidad}
                  onChange={(e) => { editarHerraje(h.id, 'unidad', e.target.value); }}
                  onBlur={() => guardarHerraje(h.id)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm">
                  <option value="unidad">unidad</option>
                  <option value="par">par</option>
                  <option value="metro">metro</option>
                  <option value="caja">caja</option>
                </select>
                <button onClick={() => eliminarHerraje(h.id)} className="text-red-500 hover:text-red-700">✕</button>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-3">
            También puedes agregar herrajes personalizados desde el paso 6 del editor de proyectos.
          </p>
        </section>
      </div>
    </div>
  );
}
