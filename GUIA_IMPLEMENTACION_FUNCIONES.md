# 💻 Guía de Implementación - Funciones Críticas ModuladorJL

**Enfoque:** Código listo para copiar y pegar, con ejemplos reales

---

## 📊 1. Calculadora de Costos (Función Core)

Esta es la función más importante. Todo lo demás gira alrededor de ella.

### Lógica (Pseudocódigo)

```
FUNCIÓN calcularCostos(especificaciones):
  
  // Paso 1: Validar entrada
  SI especificaciones está vacía:
    RETORNA error
  
  // Paso 2: Calcular m² totales
  frontal_m2 = (ancho × alto) / 10000
  lados_m2 = (profundidad × alto × 2) / 10000
  horizontal_m2 = (ancho × profundidad × 2) / 10000
  total_m2 = frontal_m2 + lados_m2 + horizontal_m2
  
  // Paso 3: Costo de material principal
  costo_material = total_m2 × precio_m2_del_material
  
  // Paso 4: Opcionales (fondo, cantos, adhesivos)
  costo_opcionales = 0
  SI usar_fondo:
    costo_opcionales += precio_fondo_fijo (45000)
  SI usar_cantos:
    costo_opcionales += metros_cantos × precio_canto_por_metro
  SI usar_adhesivos:
    costo_opcionales += precio_adhesivo_fijo (45000)
  
  // Paso 5: Herrajes
  costo_herrajes = 0
  PARA CADA herraje en lista:
    costo_herrajes += (cantidad × precio_unitario)
  
  // Paso 6: Subtotal
  subtotal = costo_material + costo_opcionales + costo_herrajes
  
  // Paso 7: Margen
  valor_margen = (subtotal × porcentaje_margen) / 100
  
  // Paso 8: Total final
  total = subtotal + valor_margen
  
  RETORNA {
    m2_totales,
    costo_material,
    costo_opcionales,
    costo_herrajes,
    subtotal,
    valor_margen,
    total,
    tableros_estimados = total_m2 / 4.5
  }
```

### Implementación JavaScript (Frontend)

**Archivo: `client/src/utils/calculadores.js`**

```javascript
/**
 * Calcula todos los costos asociados a un proyecto
 * @param {Object} proyecto - Datos del proyecto
 * @returns {Object} Desglose de costos
 */
export const calcularCostos = (proyecto) => {
  // Validar que los datos existan
  if (!proyecto || !proyecto.ancho_cm || !proyecto.alto_cm) {
    return {
      m2_totales: 0,
      costo_material: 0,
      costo_herrajes: 0,
      costo_fondo: 0,
      subtotal: 0,
      margen_valor: 0,
      total: 0,
      tableros_estimados: 0
    };
  }

  const {
    ancho_cm,
    alto_cm,
    profundidad_cm,
    material_id,
    materiales = [],
    usar_fondo = false,
    usar_cantos = false,
    metros_cantos = 0,
    usar_adhesivos = false,
    herrajes = {},
    herrajes_lista = [],
    margen_porcentaje = 30
  } = proyecto;

  // ===== PASO 1: CALCULAR M² TOTALES =====
  // Fórmula: cada cara del mueble
  const frontal_m2 = (ancho_cm * alto_cm) / 10000;        // Puerta frontal
  const lados_m2 = (profundidad_cm * alto_cm * 2) / 10000; // 2 lados
  const horizontal_m2 = (ancho_cm * profundidad_cm * 2) / 10000; // Tapa + base
  const total_m2 = frontal_m2 + lados_m2 + horizontal_m2;

  // ===== PASO 2: COSTO DE MATERIAL PRINCIPAL =====
  const material = materiales.find(m => m.id === parseInt(material_id));
  const precio_m2 = material?.precio_m2 || 0;
  const costo_material = parseFloat((total_m2 * precio_m2).toFixed(2));

  // ===== PASO 3: COSTO DE OPCIONALES =====
  let costo_opcionales = 0;
  
  if (usar_fondo) {
    costo_opcionales += 45000; // Precio fijo del fondo en triplex
  }
  
  if (usar_cantos && metros_cantos > 0) {
    costo_opcionales += parseFloat((metros_cantos * 3500).toFixed(2)); // $3.500/metro
  }
  
  if (usar_adhesivos) {
    costo_opcionales += 45000; // Adhesivo Titebond
  }

  // ===== PASO 4: COSTO DE HERRAJES =====
  let costo_herrajes = 0;
  
  // Si vienen en formato JSON {id: cantidad}
  if (typeof herrajes === 'object' && !Array.isArray(herrajes)) {
    Object.entries(herrajes).forEach(([herraje_id, cantidad]) => {
      const herraje = herrajes_lista.find(h => h.id === parseInt(herraje_id));
      if (herraje && cantidad > 0) {
        costo_herrajes += herraje.precio_unitario * cantidad;
      }
    });
  }
  
  // Si vienen en formato Array
  if (Array.isArray(herrajes)) {
    herrajes.forEach(item => {
      const herraje = herrajes_lista.find(h => h.id === item.id);
      if (herraje && item.cantidad > 0) {
        costo_herrajes += herraje.precio_unitario * item.cantidad;
      }
    });
  }

  costo_herrajes = parseFloat(costo_herrajes.toFixed(2));

  // ===== PASO 5: SUBTOTAL =====
  const subtotal = parseFloat(
    (costo_material + costo_opcionales + costo_herrajes).toFixed(2)
  );

  // ===== PASO 6: MARGEN DE GANANCIA =====
  const margen_valor = parseFloat(
    (subtotal * (margen_porcentaje / 100)).toFixed(2)
  );

  // ===== PASO 7: TOTAL FINAL =====
  const total = parseFloat((subtotal + margen_valor).toFixed(2));

  // ===== PASO 8: TABLEROS ESTIMADOS =====
  const tableros_estimados = (total_m2 / 4.5).toFixed(1); // 1 tablero = 4.5m²

  // ===== RETORNAR RESULTADO =====
  return {
    m2_totales: parseFloat(total_m2.toFixed(2)),
    frontal_m2: parseFloat(frontal_m2.toFixed(2)),
    lados_m2: parseFloat(lados_m2.toFixed(2)),
    horizontal_m2: parseFloat(horizontal_m2.toFixed(2)),
    costo_material,
    costo_opcionales,
    costo_fondo: usar_fondo ? 45000 : 0,
    costo_herrajes,
    subtotal,
    margen_porcentaje,
    margen_valor,
    total,
    tableros_estimados
  };
};

/**
 * Ejemplo de uso:
 * 
 * const proyecto = {
 *   ancho_cm: 240,
 *   alto_cm: 200,
 *   profundidad_cm: 60,
 *   material_id: 1,
 *   materiales: [
 *     { id: 1, nombre: 'Melamina Blanco', precio_m2: 62222 }
 *   ],
 *   usar_fondo: true,
 *   usar_cantos: true,
 *   metros_cantos: 8,
 *   herrajes: { 1: 6, 2: 6 }, // {herraje_id: cantidad}
 *   herrajes_lista: [
 *     { id: 1, nombre: 'Bisagra', precio_unitario: 12000 },
 *     { id: 2, nombre: 'Perilla', precio_unitario: 8000 }
 *   ],
 *   margen_porcentaje: 30
 * };
 * 
 * const resultado = calcularCostos(proyecto);
 * console.log('Total:', resultado.total); // 990.749
 */
```

---

## 🗄️ 2. Servicio API (Axios)

**Archivo: `client/src/services/api.js`**

```javascript
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Crear instancia de axios con configuración base
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 10000
});

// Interceptor para errores
api.interceptors.response.use(
  response => response,
  error => {
    console.error('Error API:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export default api;
```

**Archivo: `client/src/services/proyectosService.js`**

```javascript
import api from './api';

export const proyectosService = {
  /**
   * Obtener todos los proyectos
   */
  obtenerTodos: async () => {
    try {
      const response = await api.get('/proyectos');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Obtener un proyecto por ID
   */
  obtenerPorId: async (id) => {
    try {
      const response = await api.get(`/proyectos/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Crear nuevo proyecto
   * @param {Object} datos - Datos del proyecto
   */
  crear: async (datos) => {
    try {
      const response = await api.post('/proyectos', datos);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Actualizar proyecto existente
   */
  actualizar: async (id, datos) => {
    try {
      const response = await api.put(`/proyectos/${id}`, datos);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Eliminar proyecto
   */
  eliminar: async (id) => {
    try {
      const response = await api.delete(`/proyectos/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

// Ejemplo de uso:
/*
import { proyectosService } from './services/proyectosService';

// Crear proyecto
const nuevoProyecto = await proyectosService.crear({
  nombre: 'Mi Clóset',
  ancho_cm: 240,
  alto_cm: 200,
  profundidad_cm: 60,
  material_id: 1,
  margen_porcentaje: 30
});

console.log('Proyecto creado:', nuevoProyecto.id);
*/
```

---

## 🎨 3. Componente Formulario Principal

**Archivo: `client/src/components/FormEspecificaciones.jsx`**

```jsx
import React, { useState, useEffect } from 'react';
import { materialesService } from '../services/materialesService';
import { herrariesService } from '../services/herrariesService';
import { calcularCostos } from '../utils/calculadores';
import DesgloseCostos from './DesgloseCostos';

export default function FormEspecificaciones({ onProyectoChange }) {
  // ===== ESTADO =====
  const [proyecto, setProyecto] = useState({
    nombre: '',
    ancho_cm: '',
    alto_cm: '',
    profundidad_cm: '',
    material_id: '',
    usar_fondo: false,
    usar_cantos: false,
    metros_cantos: 0,
    usar_adhesivos: false,
    herrajes: {},
    margen_porcentaje: 30
  });

  const [materiales, setMateriales] = useState([]);
  const [herrajes, setHerrajes] = useState([]);
  const [cargando, setCargando] = useState(false);

  // ===== EFECTOS =====
  useEffect(() => {
    cargarDatos();
  }, []);

  // Cuando el proyecto cambia, recalcular costos
  useEffect(() => {
    if (onProyectoChange) {
      const costos = calcularCostos({
        ...proyecto,
        materiales,
        herrajes_lista: herrajes
      });
      onProyectoChange({ ...proyecto, costos });
    }
  }, [proyecto]);

  // ===== FUNCIONES =====
  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [materialesData, herrariesData] = await Promise.all([
        materialesService.obtenerTodos(),
        herrariesService.obtenerTodos()
      ]);
      setMateriales(materialesData);
      setHerrajes(herrariesData);
    } catch (error) {
      console.error('Error cargando datos:', error);
    }
    setCargando(false);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setProyecto(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : 
              name.includes('_cm') ? parseFloat(value) || 0 : value
    }));
  };

  const handleHerraje = (herraje_id, cantidad) => {
    setProyecto(prev => ({
      ...prev,
      herrajes: {
        ...prev.herrajes,
        [herraje_id]: parseInt(cantidad) || 0
      }
    }));
  };

  // ===== RENDER =====
  if (cargando) return <div className="p-8">Cargando materiales y herrajes...</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Formulario Principal */}
      <div className="lg:col-span-2">
        <form className="bg-white rounded-lg shadow-lg p-6 space-y-8">
          
          {/* Sección: Nombre */}
          <div>
            <label className="block text-sm font-semibold mb-2">
              Nombre del Mueble
            </label>
            <input
              type="text"
              name="nombre"
              value={proyecto.nombre}
              onChange={handleInputChange}
              placeholder="Ej: Clóset Principal"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Sección: Dimensiones */}
          <div>
            <h3 className="text-lg font-semibold mb-4 pb-2 border-b">
              Dimensiones
            </h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Ancho (cm)
                </label>
                <input
                  type="number"
                  name="ancho_cm"
                  value={proyecto.ancho_cm}
                  onChange={handleInputChange}
                  min="10"
                  max="300"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Alto (cm)
                </label>
                <input
                  type="number"
                  name="alto_cm"
                  value={proyecto.alto_cm}
                  onChange={handleInputChange}
                  min="50"
                  max="300"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Profundidad (cm)
                </label>
                <input
                  type="number"
                  name="profundidad_cm"
                  value={proyecto.profundidad_cm}
                  onChange={handleInputChange}
                  min="20"
                  max="100"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2"
                />
              </div>
            </div>
          </div>

          {/* Sección: Material Principal */}
          <div>
            <h3 className="text-lg font-semibold mb-4 pb-2 border-b">
              Material Principal
            </h3>
            <div>
              <label className="block text-sm font-semibold mb-2">
                Seleccionar Material
              </label>
              <select
                name="material_id"
                value={proyecto.material_id}
                onChange={handleInputChange}
                className="w-full border border-gray-300 rounded-lg px-4 py-2"
              >
                <option value="">-- Seleccionar --</option>
                {materiales.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.nombre} ({m.color}) - ${m.precio_m2.toLocaleString('es-CO')}/m²
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sección: Opcionales */}
          <div>
            <h3 className="text-lg font-semibold mb-4 pb-2 border-b">
              Opciones Adicionales
            </h3>
            <div className="space-y-3">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  name="usar_fondo"
                  checked={proyecto.usar_fondo}
                  onChange={handleInputChange}
                  className="w-4 h-4 mr-3"
                />
                <span className="text-sm">Usar fondo en triplex (+$45.000)</span>
              </label>

              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  name="usar_cantos"
                  checked={proyecto.usar_cantos}
                  onChange={handleInputChange}
                  className="w-4 h-4 mr-3"
                />
                <span className="text-sm">Usar cantos en melamina</span>
              </label>

              {proyecto.usar_cantos && (
                <div className="ml-8">
                  <input
                    type="number"
                    name="metros_cantos"
                    value={proyecto.metros_cantos}
                    onChange={handleInputChange}
                    placeholder="Metros lineales"
                    min="0"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm"
                  />
                </div>
              )}

              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  name="usar_adhesivos"
                  checked={proyecto.usar_adhesivos}
                  onChange={handleInputChange}
                  className="w-4 h-4 mr-3"
                />
                <span className="text-sm">Incluir adhesivos (+$45.000)</span>
              </label>
            </div>
          </div>

          {/* Sección: Herrajes */}
          <div>
            <h3 className="text-lg font-semibold mb-4 pb-2 border-b">
              Herrajes
            </h3>
            <div className="space-y-4">
              {herrajes.map(h => (
                <div key={h.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{h.nombre}</p>
                    <p className="text-xs text-gray-500">
                      ${h.precio_unitario.toLocaleString('es-CO')} {h.unidad}
                    </p>
                  </div>
                  <input
                    type="number"
                    min="0"
                    value={proyecto.herrajes[h.id] || 0}
                    onChange={(e) => handleHerraje(h.id, e.target.value)}
                    className="w-20 border border-gray-300 rounded px-2 py-1 text-center"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Sección: Margen */}
          <div>
            <h3 className="text-lg font-semibold mb-4 pb-2 border-b">
              Margen de Ganancia
            </h3>
            <div className="flex items-center gap-4">
              <input
                type="range"
                name="margen_porcentaje"
                min="10"
                max="50"
                value={proyecto.margen_porcentaje}
                onChange={handleInputChange}
                className="flex-1"
              />
              <div className="text-xl font-bold text-blue-600 w-20 text-right">
                {proyecto.margen_porcentaje}%
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Desliza para ajustar el margen de ganancia
            </p>
          </div>

        </form>
      </div>

      {/* Panel de Costos (Lateral) */}
      <div className="lg:col-span-1">
        <DesgloseCostos proyecto={{ ...proyecto, materiales, herrajes }} />
      </div>
    </div>
  );
}
```

---

## 💰 4. Componente Desglose de Costos

**Archivo: `client/src/components/DesgloseCostos.jsx`**

```jsx
import React, { useMemo } from 'react';
import { calcularCostos } from '../utils/calculadores';

export default function DesgloseCostos({ proyecto }) {
  const costos = useMemo(() => {
    return calcularCostos(proyecto);
  }, [proyecto]);

  const formatearPeso = (valor) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(valor);
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 sticky top-8">
      <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">
        Presupuesto
      </h2>

      {/* Desglose Detallado */}
      <div className="space-y-3 mb-6 pb-6 border-b border-gray-200">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">m² totales:</span>
          <span className="font-semibold">
            {costos.m2_totales?.toFixed(2) || '0'} m²
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Tableros aprox:</span>
          <span className="font-semibold">
            {costos.tableros_estimados || '0'}
          </span>
        </div>
      </div>

      <div className="space-y-3 mb-6 pb-6 border-b border-gray-200">
        <div className="flex justify-between">
          <span className="text-gray-700">Material:</span>
          <span className="font-semibold">
            {formatearPeso(costos.costo_material || 0)}
          </span>
        </div>
        {costos.costo_fondo > 0 && (
          <div className="flex justify-between">
            <span className="text-gray-700">Fondo:</span>
            <span className="font-semibold">
              {formatearPeso(costos.costo_fondo)}
            </span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-gray-700">Herrajes:</span>
          <span className="font-semibold">
            {formatearPeso(costos.costo_herrajes || 0)}
          </span>
        </div>
      </div>

      {/* Subtotal */}
      <div className="mb-6 pb-6 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <span className="text-gray-700 font-semibold">Subtotal:</span>
          <span className="text-lg font-bold">
            {formatearPeso(costos.subtotal || 0)}
          </span>
        </div>
      </div>

      {/* Margen */}
      <div className="mb-6 pb-6 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <span className="text-gray-700">Margen {proyecto.margen_porcentaje}%:</span>
          <span className="font-bold text-green-600">
            +{formatearPeso(costos.margen_valor || 0)}
          </span>
        </div>
      </div>

      {/* Total Final */}
      <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg mb-6">
        <div className="flex justify-between items-center">
          <span className="text-lg font-bold text-gray-800">TOTAL:</span>
          <span className="text-4xl font-bold text-blue-600">
            {formatearPeso(costos.total || 0)}
          </span>
        </div>
      </div>

      {/* Botones */}
      <div className="space-y-2">
        <button
          className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition"
        >
          Guardar Proyecto
        </button>
        <button
          className="w-full bg-green-600 text-white font-bold py-3 rounded-lg hover:bg-green-700 transition"
        >
          Descargar PDF
        </button>
      </div>
    </div>
  );
}
```

---

## 📄 5. Generador de PDF

**Archivo: `client/src/services/pdfService.js`**

```javascript
import jsPDF from 'jspdf';
import { calcularCostos } from '../utils/calculadores';

export const generarPDF = (proyecto) => {
  // Crear documento
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  
  let yPosition = 20;
  const lineHeight = 8;
  const margin = 15;
  const maxWidth = pageWidth - 2 * margin;

  // ===== ENCABEZADO =====
  doc.setFontSize(24);
  doc.setFont(undefined, 'bold');
  doc.text('ModuladorJL', margin, yPosition);

  yPosition += 12;
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.text('Presupuesto de Mueble a Medida', margin, yPosition);

  yPosition += 15;

  // ===== DATOS DEL PROYECTO =====
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('Especificaciones del Proyecto', margin, yPosition);
  
  yPosition += 8;
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');

  const especificaciones = [
    ['Nombre del Mueble:', proyecto.nombre],
    ['Ancho:', `${proyecto.ancho_cm} cm`],
    ['Alto:', `${proyecto.alto_cm} cm`],
    ['Profundidad:', `${proyecto.profundidad_cm} cm`],
    ['Material:', proyecto.material_nombre || 'N/A'],
  ];

  especificaciones.forEach(([label, valor]) => {
    doc.text(label, margin, yPosition);
    doc.text(valor, margin + 70, yPosition);
    yPosition += lineHeight;
  });

  yPosition += 5;

  // ===== TABLA DE COSTOS =====
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('Desglose de Costos', margin, yPosition);

  yPosition += 8;
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');

  const costos = calcularCostos(proyecto);

  // Encabezados de tabla
  doc.setFont(undefined, 'bold');
  doc.text('Concepto', margin, yPosition);
  doc.text('Monto', margin + 90, yPosition);
  
  yPosition += 6;
  
  // Línea separadora
  doc.line(margin, yPosition, margin + maxWidth - 20, yPosition);
  
  yPosition += 4;
  doc.setFont(undefined, 'normal');

  // Datos de costos
  const datosTabla = [
    ['m² de material', `${costos.m2_totales} m²`],
    ['Costo de material principal', `$${costos.costo_material.toLocaleString('es-CO')}`],
    ['Costo de herrajes', `$${costos.costo_herrajes.toLocaleString('es-CO')}`],
  ];

  datosTabla.forEach(([concepto, monto]) => {
    doc.text(concepto, margin, yPosition);
    doc.text(monto, margin + 90, yPosition);
    yPosition += lineHeight;
  });

  yPosition += 2;
  
  // Línea separadora
  doc.line(margin, yPosition, margin + maxWidth - 20, yPosition);
  
  yPosition += 4;
  
  // Subtotal
  doc.setFont(undefined, 'bold');
  doc.text('Subtotal:', margin, yPosition);
  doc.text(`$${costos.subtotal.toLocaleString('es-CO')}`, margin + 90, yPosition);
  
  yPosition += lineHeight;

  // Margen
  doc.setFont(undefined, 'normal');
  doc.text(`Margen ${costos.margen_porcentaje}%:`, margin, yPosition);
  doc.text(`$${costos.margen_valor.toLocaleString('es-CO')}`, margin + 90, yPosition);

  yPosition += lineHeight;
  
  // Línea separadora
  doc.line(margin, yPosition, margin + maxWidth - 20, yPosition);
  
  yPosition += 4;

  // TOTAL FINAL
  doc.setFontSize(14);
  doc.setFont(undefined, 'bold');
  doc.text('PRESUPUESTO TOTAL:', margin, yPosition);
  doc.setTextColor(0, 102, 204); // Azul
  doc.text(`$${costos.total.toLocaleString('es-CO')}`, margin + 90, yPosition);
  doc.setTextColor(0, 0, 0); // Negro

  yPosition += 15;

  // ===== FOOTER =====
  doc.setFontSize(9);
  doc.setFont(undefined, 'normal');
  doc.text(`Fecha: ${new Date().toLocaleDateString('es-CO')}`, margin, pageHeight - 10);
  doc.text('ModuladorJL - Calculador de Presupuestos de Muebles', margin, pageHeight - 5);

  // ===== DESCARGAR =====
  const nombreArchivo = `Presupuesto_${proyecto.nombre}_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(nombreArchivo);
};

// Ejemplo de uso:
/*
import { generarPDF } from './services/pdfService';

const proyecto = {
  nombre: 'Clóset Principal',
  ancho_cm: 240,
  alto_cm: 200,
  profundidad_cm: 60,
  material_nombre: 'Melamina Blanco Nevado',
  costo_material: 627115,
  costo_herrajes: 90000,
  subtotal: 762115,
  margen_porcentaje: 30,
  margen_valor: 228634,
  total: 990749
};

generarPDF(proyecto);
*/
```

---

## 🗂️ 6. Store Zustand (Estado Global)

**Archivo: `client/src/store/proyectosStore.js`**

```javascript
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

  // Crear nuevo proyecto
  crearProyecto: async (datos) => {
    set({ cargando: true, error: null });
    try {
      // Aquí iría la llamada a API
      const nuevoProyecto = { id: Date.now(), ...datos };
      set(state => ({
        proyectos: [...state.proyectos, nuevoProyecto],
        proyectoActual: nuevoProyecto,
        cargando: false
      }));
      return nuevoProyecto;
    } catch (error) {
      set({ error: error.message, cargando: false });
    }
  },

  // Actualizar proyecto
  actualizarProyecto: (id, datos) => set(state => ({
    proyectos: state.proyectos.map(p => p.id === id ? { ...p, ...datos } : p),
    proyectoActual: state.proyectoActual?.id === id 
      ? { ...state.proyectoActual, ...datos } 
      : state.proyectoActual
  })),

  // Eliminar proyecto
  eliminarProyecto: (id) => set(state => ({
    proyectos: state.proyectos.filter(p => p.id !== id),
    proyectoActual: state.proyectoActual?.id === id ? null : state.proyectoActual
  }))
}));

// Ejemplo de uso en componente:
/*
import { useProyectosStore } from '../store/proyectosStore';

function MiComponente() {
  const { proyectos, crearProyecto } = useProyectosStore();
  
  const handleCrear = () => {
    crearProyecto({ nombre: 'Mi Clóset' });
  };
  
  return (
    <div>
      <button onClick={handleCrear}>Crear Proyecto</button>
      {proyectos.map(p => <div key={p.id}>{p.nombre}</div>)}
    </div>
  );
}
*/
```

---

## 🔌 7. Controlador Backend (Express)

**Archivo: `server/controllers/proyectosController.js`**

```javascript
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// ===== GET TODOS =====
export const obtenerTodos = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM proyectos 
       ORDER BY fecha_creacion DESC 
       LIMIT 100`
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ===== GET POR ID =====
export const obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT p.*, m.nombre as material_nombre, m.precio_m2 
       FROM proyectos p
       LEFT JOIN materiales m ON p.material_id = m.id
       WHERE p.id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ===== POST (CREAR) =====
export const crear = async (req, res) => {
  try {
    const {
      nombre,
      ancho_cm,
      alto_cm,
      profundidad_cm,
      material_id,
      usar_fondo,
      usar_cantos,
      metros_cantos = 0,
      usar_adhesivos,
      herrajes = {},
      margen_porcentaje = 30
    } = req.body;

    // Validar datos requeridos
    if (!nombre || !ancho_cm || !alto_cm || !profundidad_cm || !material_id) {
      return res.status(400).json({ error: 'Faltan datos requeridos' });
    }

    // Obtener material para calcular precio
    const materialResult = await pool.query(
      'SELECT precio_m2 FROM materiales WHERE id = $1',
      [material_id]
    );

    if (materialResult.rows.length === 0) {
      return res.status(404).json({ error: 'Material no encontrado' });
    }

    const precio_m2 = materialResult.rows[0].precio_m2;

    // Calcular costos (aquí se hace en backend también)
    const frontal_m2 = (ancho_cm * alto_cm) / 10000;
    const lados_m2 = (profundidad_cm * alto_cm * 2) / 10000;
    const horizontal_m2 = (ancho_cm * profundidad_cm * 2) / 10000;
    const total_m2 = frontal_m2 + lados_m2 + horizontal_m2;

    let costo_material = total_m2 * precio_m2;
    let costo_herrajes = 0;

    // Agregar opcionales
    let costo_opcionales = 0;
    if (usar_fondo) costo_opcionales += 45000;
    if (usar_cantos) costo_opcionales += metros_cantos * 3500;
    if (usar_adhesivos) costo_opcionales += 45000;

    costo_material += costo_opcionales;

    // Calcular herrajes (buscar precios en BD)
    if (Object.keys(herrajes).length > 0) {
      const herrajes_ids = Object.keys(herrajes);
      const herrariesResult = await pool.query(
        `SELECT id, precio_unitario FROM herrajes WHERE id = ANY($1)`,
        [herrajes_ids]
      );

      herrariesResult.rows.forEach(h => {
        const cantidad = herrajes[h.id.toString()] || 0;
        costo_herrajes += h.precio_unitario * cantidad;
      });
    }

    const subtotal = costo_material + costo_herrajes;
    const margen_valor = (subtotal * margen_porcentaje) / 100;
    const total = subtotal + margen_valor;

    // Insertar en BD
    const result = await pool.query(
      `INSERT INTO proyectos
       (usuario_id, nombre, ancho_cm, alto_cm, profundidad_cm,
        material_id, usar_fondo, usar_cantos, usar_adhesivos,
        herrajes, margen_porcentaje, costo_material, costo_herrajes,
        subtotal, margen_valor, total)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       RETURNING *`,
      [
        '00000000-0000-0000-0000-000000000000', // Usuario dummy (Fase 1)
        nombre, ancho_cm, alto_cm, profundidad_cm,
        material_id, usar_fondo, usar_cantos, usar_adhesivos,
        JSON.stringify(herrajes), margen_porcentaje,
        costo_material, costo_herrajes,
        subtotal, margen_valor, total
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ===== PUT (ACTUALIZAR) =====
export const actualizar = async (req, res) => {
  try {
    const { id } = req.params;
    const datos = req.body;

    // Aquí simplemente actualizamos sin recalcular
    // En producción deberías recalcular costos
    const result = await pool.query(
      `UPDATE proyectos SET
       nombre = COALESCE($1, nombre),
       ancho_cm = COALESCE($2, ancho_cm),
       alto_cm = COALESCE($3, alto_cm),
       profundidad_cm = COALESCE($4, profundidad_cm),
       material_id = COALESCE($5, material_id),
       margen_porcentaje = COALESCE($6, margen_porcentaje),
       fecha_actualizacion = CURRENT_TIMESTAMP
       WHERE id = $7
       RETURNING *`,
      [
        datos.nombre,
        datos.ancho_cm,
        datos.alto_cm,
        datos.profundidad_cm,
        datos.material_id,
        datos.margen_porcentaje,
        id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ===== DELETE =====
export const eliminar = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM proyectos WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }

    res.json({ mensaje: 'Proyecto eliminado', id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
```

---

## 🎯 Resumen de Prioridades de Implementación

1. **Semana 1:**
   - [ ] Setup base datos y backend
   - [ ] Funciones de cálculo (utils/calculadores.js)
   - [ ] API básica (GET proyectos, POST proyectos)

2. **Semana 2:**
   - [ ] Componentes React (FormEspecificaciones, DesgloseCostos)
   - [ ] Conectar con API
   - [ ] Guardar proyectos en BD

3. **Semana 3:**
   - [ ] Generación PDF
   - [ ] Pulir UI/UX
   - [ ] Testing manual

---

**¡Listo para empezar a implementar!** 💪
