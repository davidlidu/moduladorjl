# 📋 Plan de Desarrollo - ModuladorJL
## Web App para Diseño y Presupuesto de Muebles

**Última actualización:** Julio 2026  
**Versión:** MVP Fase 1  
**Tiempo estimado:** 2-3 semanas  
**Stack:** React + Node.js + PostgreSQL

---

## 📑 Tabla de Contenidos

1. [Visión General](#visión-general)
2. [Arquitectura del Sistema](#arquitectura-del-sistema)
3. [Fase 1 - MVP Simplificado](#fase-1---mvp-simplificado)
4. [Especificaciones Técnicas](#especificaciones-técnicas)
5. [Base de Datos](#base-de-datos)
6. [Componentes Frontend](#componentes-frontend)
7. [API Backend](#api-backend)
8. [Guía de Desarrollo](#guía-de-desarrollo)
9. [Checklist de Lanzamiento](#checklist-de-lanzamiento)

---

## 🎯 Visión General

### ¿Qué es ModuladorJL?

Una herramienta web simplificada para diseñar muebles de forma rápida y calcular presupuestos automáticos basados en:
- Dimensiones del mueble (largo × ancho × alto)
- Materiales disponibles (catálogo Madecentro)
- Herrajes estándar
- Margen de ganancia personalizado

### Objetivo Fase 1

**Lanzar lo más rápido posible** una versión funcional SIN:
- ~~Editor 3D visual~~ ✂️
- ~~Renders con IA~~ ✂️
- ~~Autenticación compleja~~ ✂️
- ~~Sistema de usuarios avanzado~~ ✂️

**CON:**
- ✅ Interfaz limpia y rápida
- ✅ Formulario de especificaciones
- ✅ Cálculo automático de costos
- ✅ Descarga PDF del presupuesto
- ✅ Guardar proyectos simple

---

## 🏗️ Arquitectura del Sistema

```
┌─────────────────────────────────────────────────────────┐
│                   ModuladorJL Web App                   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────────┐          ┌────────────────────┐  │
│  │   FRONTEND       │          │   BACKEND          │  │
│  │  (React)         │◄────────►│  (Node.js/Express) │  │
│  │                  │  REST API│                    │  │
│  │ • Formularios    │          │ • Rutas API        │  │
│  │ • Cálculo costos │          │ • Lógica negocio   │  │
│  │ • PDF generator  │          │ • BD integración   │  │
│  │ • UI responsiva  │          │                    │  │
│  └──────────────────┘          └────────────────────┘  │
│                                                         │
│                  ┌──────────────────────┐              │
│                  │  PostgreSQL Database │              │
│                  │                      │              │
│                  │ • Proyectos          │              │
│                  │ • Materiales         │              │
│                  │ • Herrajes           │              │
│                  │ • Usuarios           │              │
│                  └──────────────────────┘              │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## ⚡ Fase 1 - MVP Simplificado

### Funcionalidades Mínimas Viables

#### 1. **Crear Nuevo Proyecto**
```
Entrada del usuario:
├─ Nombre del mueble (ej: "Clóset Principal")
├─ Dimensiones
│  ├─ Ancho (cm): 240
│  ├─ Alto (cm): 200
│  └─ Profundidad (cm): 60
├─ Material principal
│  ├─ Selector: Melamina / MDF / Contrachapado
│  └─ Color: [Dropdown de colores Madecentro]
├─ Material del fondo
│  ├─ Triple (checkbox: usar o no)
│  └─ Precio: $45.000 por unidad
└─ Herrajes
   ├─ Número bisagras: [número]
   ├─ Número perillas: [número]
   ├─ Canto: [metros lineales]
   └─ Adhesivos: [checkbox]

Cálculo automático:
├─ m² frontal: (240 × 200) / 10.000 = 4.8m²
├─ m² lados: (60 × 200 × 2) / 10.000 = 2.4m²
├─ m² superior/inferior: (240 × 60 × 2) / 10.000 = 2.88m²
├─ Total m² = 10.08m²
│
├─ Costo material principal: 10.08m² × $62.222/m² = $627.115
├─ Costo fondo (si aplica): tableros × $45.000 = $45.000
├─ Costo herrajes: (bisagras × $12.000) + (perillas × $8.000) + (canto × $3.500/metro) = $90.000
├─ Subtotal: $762.115
├─ Margen de ganancia (slider 10-50%): 30% = $228.634
└─ PRESUPUESTO TOTAL: $990.749
```

#### 2. **Interfaz Principal**

```
Pantalla 1: Dashboard
┌─────────────────────────────────────────────────────┐
│  ModuladorJL - Calculador de Muebles                │
├─────────────────────────────────────────────────────┤
│                                                     │
│  [ + Nuevo Proyecto ]  [ Abrir Proyecto ]           │
│                                                     │
│  Proyectos Recientes                                │
│  ┌─────────────────────────────────────────────┐    │
│  │ Clóset Habitación 1  │ $990.749   | 23 jul  │    │
│  │ Cocina Nueva         │ $1.500.000 | 20 jul  │    │
│  │ Escritorio Oficina   │ $350.000   | 15 jul  │    │
│  └─────────────────────────────────────────────┘    │
│                                                     │
└─────────────────────────────────────────────────────┘

Pantalla 2: Nuevo Proyecto / Editar
┌─────────────────────────────────────────────────────┐
│  Nuevo Proyecto - ModuladorJL                       │
├─────────────────────────────────────────────────────┤
│                                                     │
│  Nombre del Mueble: [________________________]      │
│                                                     │
│  ┌─ DIMENSIONES ────────────────────────────────┐  │
│  │ Ancho (cm):      [240    ]                   │  │
│  │ Alto (cm):       [200    ]                   │  │
│  │ Profundidad (cm):[60     ]                   │  │
│  └─────────────────────────────────────────────┘  │
│                                                     │
│  ┌─ MATERIALES PRINCIPALES ──────────────────────┐ │
│  │ Tipo: [ Melamina ▼ ]                          │ │
│  │ Color: [ Blanco Nevado ▼ ]                   │ │
│  │ Espesor: [ 15mm ▼ ]                          │ │
│  │ Cantidad tableros: 2.5 (Auto)                │ │
│  │ Precio/m²: $62.222 (Madecentro)              │ │
│  └─────────────────────────────────────────────┘  │
│                                                     │
│  ☐ Usar fondo en triplex  $45.000                  │
│  ☐ Usar cantos en melamina                         │
│  ☐ Incluir adhesivos                               │
│                                                     │
│  ┌─ HERRAJES ────────────────────────────────────┐ │
│  │ Bisagras (cantidad): [6  ]  × $12.000 c/u   │ │
│  │ Perillas (cantidad): [6  ]  × $8.000 c/u    │ │
│  │ Metros canto:        [8  ]  × $3.500/metro  │ │
│  └─────────────────────────────────────────────┘  │
│                                                     │
│  ┌─ MARGEN DE GANANCIA ───────────────────────────┐ │
│  │ Porcentaje: [ 30% ] ◄──────────────────────► │ │
│  │            10%                        50%    │ │
│  └─────────────────────────────────────────────┘  │
│                                                     │
│  ═════════════════════════════════════════════════ │
│  Costo Material: $672.115                          │
│  Costo Herrajes: $90.000                           │
│  Subtotal: $762.115                                │
│  Margen 30%: $228.634                              │
│  ═════════════════════════════════════════════════ │
│  PRESUPUESTO TOTAL: $990.749                       │
│  ═════════════════════════════════════════════════ │
│                                                     │
│  [Descargar PDF]  [Guardar Proyecto]  [Nuevo]     │
│                                                     │
└─────────────────────────────────────────────────────┘
```

#### 3. **Descarga PDF**

```
PDF generado contiene:
- Logo/nombre "ModuladorJL"
- Datos del proyecto
- Especificaciones técnicas
- Desglose de costos
- Presupuesto final
- Fecha de generación
- Código QR para abrir proyecto (opcional Fase 2)
```

---

## 🔧 Especificaciones Técnicas

### Frontend

**Stack:**
```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-router-dom": "^6.x",
    "axios": "^1.6.0",
    "zustand": "^4.x",
    "tailwindcss": "^3.x",
    "jspdf": "^2.5.1",
    "html2canvas": "^1.4.1",
    "react-hot-toast": "^2.4.1"
  }
}
```

**Carpeta estructura:**
```
src/
├── components/
│   ├── Dashboard.jsx
│   ├── NuevoProyecto.jsx
│   ├── FormEspecificaciones.jsx
│   ├── CalculadorCostos.jsx
│   ├── DesgloseCostos.jsx
│   └── NavBar.jsx
├── pages/
│   ├── Home.jsx
│   ├── Editor.jsx
│   └── Proyectos.jsx
├── store/
│   ├── proyectosStore.js (Zustand)
│   └── materialesStore.js
├── services/
│   ├── api.js (Axios config)
│   ├── proyectosService.js
│   └── pdfService.js
├── utils/
│   ├── calculadores.js
│   ├── formateo.js
│   └── constantes.js
├── styles/
│   ├── globals.css
│   └── tailwind.config.js
└── App.jsx
```

### Backend

**Stack:**
```json
{
  "dependencies": {
    "express": "^4.18.0",
    "pg": "^8.x",
    "dotenv": "^16.x",
    "cors": "^2.8.5",
    "uuid": "^9.x",
    "joi": "^17.x"
  }
}
```

**Carpeta estructura:**
```
server/
├── routes/
│   ├── proyectos.js
│   ├── materiales.js
│   ├── herrajes.js
│   └── usuarios.js (básico)
├── controllers/
│   ├── proyectosController.js
│   ├── materialesController.js
│   └── herrariesController.js
├── middleware/
│   ├── validacion.js
│   └── errorHandler.js
├── models/
│   ├── Proyecto.js
│   ├── Material.js
│   └── Herraje.js
├── config/
│   ├── database.js
│   └── env.example
├── utils/
│   ├── calculadores.js
│   └── logger.js
├── server.js
└── .env
```

---

## 💾 Base de Datos

### Esquema PostgreSQL

```sql
-- Tabla de Usuarios (simplificado)
CREATE TABLE usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    contraseña_hash VARCHAR(255) NOT NULL,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN DEFAULT TRUE
);

-- Tabla de Materiales
CREATE TABLE materiales (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    tipo VARCHAR(50) NOT NULL, -- 'melamina', 'mdf', 'contrachapado'
    espesor_mm INT NOT NULL,
    color VARCHAR(100) NOT NULL,
    color_hex VARCHAR(7), -- Para preview visual
    precio_m2 NUMERIC(10, 2) NOT NULL, -- Precio en COP
    proveedor VARCHAR(100) DEFAULT 'Madecentro',
    disponible BOOLEAN DEFAULT TRUE,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de Herrajes
CREATE TABLE herrajes (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL, -- 'Bisagra', 'Perilla', 'Canto', 'Adhesivo'
    tipo VARCHAR(50) NOT NULL,
    precio_unitario NUMERIC(10, 2) NOT NULL, -- Precio unitario o por metro
    unidad VARCHAR(20) DEFAULT 'unidad', -- 'unidad' o 'metro'
    descripcion TEXT,
    disponible BOOLEAN DEFAULT TRUE
);

-- Tabla de Proyectos
CREATE TABLE proyectos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,
    
    -- Especificaciones
    ancho_cm NUMERIC(8, 2) NOT NULL,
    alto_cm NUMERIC(8, 2) NOT NULL,
    profundidad_cm NUMERIC(8, 2) NOT NULL,
    
    -- Material principal
    material_id INT NOT NULL REFERENCES materiales(id),
    cantidad_tableros NUMERIC(8, 2),
    
    -- Opcionales
    usar_fondo BOOLEAN DEFAULT FALSE,
    usar_cantos BOOLEAN DEFAULT FALSE,
    usar_adhesivos BOOLEAN DEFAULT FALSE,
    
    -- Herrajes
    herrajes JSON, -- [{id: 1, cantidad: 6}, {id: 2, cantidad: 6}...]
    
    -- Costos
    costo_material NUMERIC(12, 2),
    costo_herrajes NUMERIC(12, 2),
    subtotal NUMERIC(12, 2),
    margen_porcentaje NUMERIC(5, 2) DEFAULT 30,
    margen_valor NUMERIC(12, 2),
    total NUMERIC(12, 2),
    
    -- Metadata
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_exportacion TIMESTAMP
);

-- Índices
CREATE INDEX idx_proyectos_usuario ON proyectos(usuario_id);
CREATE INDEX idx_materiales_tipo ON materiales(tipo);
```

### Datos Iniciales (Seeds)

```sql
-- Materiales Madecentro (Fase 1 simplificado)
INSERT INTO materiales (nombre, tipo, espesor_mm, color, color_hex, precio_m2, proveedor) VALUES
('Melamina Blanco Nevado', 'melamina', 15, 'Blanco Nevado', '#F5F5F5', 62222, 'Madecentro'),
('Melamina Avellana', 'melamina', 15, 'Avellana', '#C7A882', 62222, 'Madecentro'),
('Melamina Cartagena', 'melamina', 15, 'Cartagena', '#8B4513', 62222, 'Madecentro'),
('Melamina Roble', 'melamina', 15, 'Roble', '#D4A574', 62222, 'Madecentro'),
('MDF Blanco', 'mdf', 18, 'Blanco', '#FFFFFF', 55000, 'Madecentro'),
('Contrachapado Okume', 'contrachapado', 9, 'Natural', '#D4A574', 45000, 'Madecentro');

-- Herrajes Estándar
INSERT INTO herrajes (nombre, tipo, precio_unitario, unidad, descripcion) VALUES
('Bisagra 35mm', 'bisagra', 12000, 'unidad', 'Bisagra estándar 35mm'),
('Perilla redonda', 'perilla', 8000, 'unidad', 'Perilla metálica redonda'),
('Canto melamina', 'canto', 3500, 'metro', 'Canto melamina 2mm'),
('Adhesivo Titebond', 'adhesivo', 45000, 'unidad', 'Pegante profesional para madera');
```

---

## 🎨 Componentes Frontend

### 1. **App.jsx** - Enrutador Principal

```jsx
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Editor from './pages/Editor';
import Proyectos from './pages/Proyectos';
import NavBar from './components/NavBar';

function App() {
  return (
    <BrowserRouter>
      <NavBar />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/nuevo" element={<Editor />} />
        <Route path="/proyectos" element={<Proyectos />} />
        <Route path="/proyecto/:id" element={<Editor />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
```

### 2. **Dashboard.jsx** - Pantalla Principal

```jsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { proyectosService } from '../services/proyectosService';

export default function Dashboard() {
  const [proyectos, setProyectos] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    cargarProyectos();
  }, []);

  const cargarProyectos = async () => {
    try {
      const data = await proyectosService.obtenerTodos();
      setProyectos(data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">ModuladorJL</h1>
        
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
                    {new Date(p.fecha_creacion).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-lg">
                    ${p.total?.toLocaleString('es-CO')}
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
```

### 3. **Editor.jsx** - Pantalla de Edición

```jsx
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import FormEspecificaciones from '../components/FormEspecificaciones';
import DesgloseCostos from '../components/DesgloseCostos';
import { proyectosService } from '../services/proyectosService';
import { generarPDF } from '../services/pdfService';

export default function Editor() {
  const { id } = useParams();
  const [proyecto, setProyecto] = useState(null);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    if (id) cargarProyecto();
  }, [id]);

  const cargarProyecto = async () => {
    setCargando(true);
    try {
      const data = await proyectosService.obtenerPorId(id);
      setProyecto(data);
    } catch (error) {
      console.error('Error:', error);
    }
    setCargando(false);
  };

  const handleGuardar = async (datosFormulario) => {
    try {
      if (proyecto?.id) {
        await proyectosService.actualizar(proyecto.id, datosFormulario);
      } else {
        await proyectosService.crear(datosFormulario);
      }
      alert('Proyecto guardado exitosamente');
    } catch (error) {
      console.error('Error al guardar:', error);
    }
  };

  const handleDescargarPDF = async () => {
    if (proyecto) {
      await generarPDF(proyecto);
    }
  };

  if (cargando) return <div className="p-8">Cargando...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto grid grid-cols-3 gap-8">
        <div className="col-span-2">
          <FormEspecificaciones
            proyecto={proyecto}
            onGuardar={handleGuardar}
          />
        </div>
        <div>
          {proyecto && (
            <>
              <DesgloseCostos proyecto={proyecto} />
              <button
                onClick={handleDescargarPDF}
                className="w-full mt-4 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
              >
                Descargar PDF
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
```

### 4. **FormEspecificaciones.jsx**

```jsx
import React, { useState } from 'react';
import { materialesService } from '../services/materialesService';
import { herrariesService } from '../services/herrariesService';
import { calcularCostos } from '../utils/calculadores';

export default function FormEspecificaciones({ proyecto, onGuardar }) {
  const [datos, setDatos] = useState(proyecto || {
    nombre: '',
    ancho_cm: '',
    alto_cm: '',
    profundidad_cm: '',
    material_id: '',
    usar_fondo: false,
    usar_cantos: false,
    usar_adhesivos: false,
    herrajes: {},
    margen_porcentaje: 30
  });

  const [materiales, setMateriales] = useState([]);
  const [herrajes, setHerrajes] = useState([]);

  React.useEffect(() => {
    cargarMateriales();
    cargarHerrajes();
  }, []);

  const cargarMateriales = async () => {
    const data = await materialesService.obtenerTodos();
    setMateriales(data);
  };

  const cargarHerrajes = async () => {
    const data = await herrariesService.obtenerTodos();
    setHerrajes(data);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setDatos(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleChangeCantidadHerraje = (herraje_id, cantidad) => {
    setDatos(prev => ({
      ...prev,
      herrajes: {
        ...prev.herrajes,
        [herraje_id]: parseInt(cantidad) || 0
      }
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onGuardar(datos);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-lg p-6 space-y-6">
      <div>
        <label className="block text-sm font-semibold mb-2">Nombre del Mueble</label>
        <input
          type="text"
          name="nombre"
          value={datos.nombre}
          onChange={handleChange}
          placeholder="Ej: Clóset Principal"
          className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold mb-4">Dimensiones</h3>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold mb-2">Ancho (cm)</label>
            <input
              type="number"
              name="ancho_cm"
              value={datos.ancho_cm}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-2">Alto (cm)</label>
            <input
              type="number"
              name="alto_cm"
              value={datos.alto_cm}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-2">Profundidad (cm)</label>
            <input
              type="number"
              name="profundidad_cm"
              value={datos.profundidad_cm}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg px-4 py-2"
            />
          </div>
        </div>
      </div>

      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold mb-4">Material Principal</h3>
        <div>
          <label className="block text-sm font-semibold mb-2">Tipo de Material</label>
          <select
            name="material_id"
            value={datos.material_id}
            onChange={handleChange}
            className="w-full border border-gray-300 rounded-lg px-4 py-2"
          >
            <option value="">Seleccionar material</option>
            {materiales.map(m => (
              <option key={m.id} value={m.id}>
                {m.nombre} ({m.color}) - ${m.precio_m2.toLocaleString('es-CO')}/m²
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold mb-4">Opciones Adicionales</h3>
        <div className="space-y-3">
          <label className="flex items-center">
            <input
              type="checkbox"
              name="usar_fondo"
              checked={datos.usar_fondo}
              onChange={handleChange}
              className="mr-3"
            />
            <span>Usar fondo en triplex (+$45.000)</span>
          </label>
          <label className="flex items-center">
            <input
              type="checkbox"
              name="usar_cantos"
              checked={datos.usar_cantos}
              onChange={handleChange}
              className="mr-3"
            />
            <span>Usar cantos en melamina</span>
          </label>
          <label className="flex items-center">
            <input
              type="checkbox"
              name="usar_adhesivos"
              checked={datos.usar_adhesivos}
              onChange={handleChange}
              className="mr-3"
            />
            <span>Incluir adhesivos</span>
          </label>
        </div>
      </div>

      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold mb-4">Herrajes</h3>
        <div className="space-y-3">
          {herrajes.map(h => (
            <div key={h.id} className="flex items-center">
              <label className="text-sm font-medium flex-1">{h.nombre}</label>
              <input
                type="number"
                min="0"
                value={datos.herrajes[h.id] || 0}
                onChange={(e) => handleChangeCantidadHerraje(h.id, e.target.value)}
                className="w-20 border border-gray-300 rounded px-2 py-1 text-center"
              />
              <span className="ml-2 text-sm text-gray-600">× ${h.precio_unitario.toLocaleString('es-CO')}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold mb-4">Margen de Ganancia</h3>
        <div className="flex items-center gap-4">
          <input
            type="range"
            name="margen_porcentaje"
            min="10"
            max="50"
            value={datos.margen_porcentaje}
            onChange={handleChange}
            className="flex-1"
          />
          <span className="text-lg font-bold w-16 text-right">{datos.margen_porcentaje}%</span>
        </div>
      </div>

      <button
        type="submit"
        className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition"
      >
        Guardar Proyecto
      </button>
    </form>
  );
}
```

### 5. **DesgloseCostos.jsx**

```jsx
import React, { useMemo } from 'react';
import { calcularCostos } from '../utils/calculadores';

export default function DesgloseCostos({ proyecto }) {
  const costos = useMemo(() => {
    return calcularCostos(proyecto);
  }, [proyecto]);

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 sticky top-8">
      <h3 className="text-2xl font-bold mb-6 text-center">Presupuesto</h3>
      
      <div className="space-y-4 border-b pb-4 mb-4">
        <div className="flex justify-between">
          <span className="text-gray-700">Costo Material:</span>
          <span className="font-semibold">
            ${costos.costo_material?.toLocaleString('es-CO') || '0'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-700">Costo Herrajes:</span>
          <span className="font-semibold">
            ${costos.costo_herrajes?.toLocaleString('es-CO') || '0'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-700">Subtotal:</span>
          <span className="font-semibold">
            ${costos.subtotal?.toLocaleString('es-CO') || '0'}
          </span>
        </div>
      </div>

      <div className="space-y-4 border-b pb-4 mb-4">
        <div className="flex justify-between items-center">
          <span className="text-gray-700">Margen {proyecto.margen_porcentaje}%:</span>
          <span className="font-semibold text-green-600">
            +${costos.margen_valor?.toLocaleString('es-CO') || '0'}
          </span>
        </div>
      </div>

      <div className="bg-blue-50 p-4 rounded-lg">
        <div className="flex justify-between items-center">
          <span className="text-lg font-bold">TOTAL:</span>
          <span className="text-3xl font-bold text-blue-600">
            ${costos.total?.toLocaleString('es-CO') || '0'}
          </span>
        </div>
      </div>

      <div className="mt-4 text-xs text-gray-500">
        <p>m² totales: {costos.m2_totales?.toFixed(2)}</p>
        <p>Tableros aprox: {costos.tableros_estimados?.toFixed(1)}</p>
      </div>
    </div>
  );
}
```

---

## 🔌 API Backend

### Rutas Principales

```javascript
// routes/proyectos.js

GET    /api/proyectos           - Listar todos los proyectos del usuario
GET    /api/proyectos/:id       - Obtener proyecto específico
POST   /api/proyectos           - Crear nuevo proyecto
PUT    /api/proyectos/:id       - Actualizar proyecto
DELETE /api/proyectos/:id       - Eliminar proyecto

// routes/materiales.js

GET    /api/materiales          - Listar todos los materiales
GET    /api/materiales/:id      - Obtener material específico
POST   /api/materiales          - Crear nuevo material (admin)
PUT    /api/materiales/:id      - Actualizar material (admin)

// routes/herrajes.js

GET    /api/herrajes            - Listar todos los herrajes
GET    /api/herrajes/:id        - Obtener herraje específico
```

### Ejemplo: Controlador de Proyectos

```javascript
// controllers/proyectosController.js

const { Pool } = require('pg');
const pool = new Pool();

exports.obtenerTodos = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM proyectos 
       WHERE usuario_id = $1 
       ORDER BY fecha_creacion DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.obtenerPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT * FROM proyectos WHERE id = $1 AND usuario_id = $2`,
      [id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.crear = async (req, res) => {
  try {
    const {
      nombre, ancho_cm, alto_cm, profundidad_cm,
      material_id, usar_fondo, usar_cantos, usar_adhesivos,
      herrajes, margen_porcentaje
    } = req.body;

    // Calcular costos
    const costos = await calcularCostosDB({
      ancho_cm, alto_cm, profundidad_cm,
      material_id, usar_fondo, usar_cantos, usar_adhesivos,
      herrajes, margen_porcentaje
    });

    const result = await pool.query(
      `INSERT INTO proyectos
       (usuario_id, nombre, ancho_cm, alto_cm, profundidad_cm,
        material_id, usar_fondo, usar_cantos, usar_adhesivos,
        herrajes, margen_porcentaje, costo_material, costo_herrajes,
        subtotal, margen_valor, total)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       RETURNING *`,
      [
        req.user.id, nombre, ancho_cm, alto_cm, profundidad_cm,
        material_id, usar_fondo, usar_cantos, usar_adhesivos,
        JSON.stringify(herrajes), margen_porcentaje,
        costos.costo_material, costos.costo_herrajes,
        costos.subtotal, costos.margen_valor, costos.total
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.actualizar = async (req, res) => {
  try {
    const { id } = req.params;
    const { ...datos } = req.body;

    // Recalcular costos si es necesario
    const costos = await calcularCostosDB(datos);

    const result = await pool.query(
      `UPDATE proyectos SET
       nombre = $1, ancho_cm = $2, alto_cm = $3, profundidad_cm = $4,
       material_id = $5, usar_fondo = $6, usar_cantos = $7, usar_adhesivos = $8,
       herrajes = $9, margen_porcentaje = $10, costo_material = $11,
       costo_herrajes = $12, subtotal = $13, margen_valor = $14, total = $15,
       fecha_actualizacion = CURRENT_TIMESTAMP
       WHERE id = $16 AND usuario_id = $17
       RETURNING *`,
      [
        datos.nombre, datos.ancho_cm, datos.alto_cm, datos.profundidad_cm,
        datos.material_id, datos.usar_fondo, datos.usar_cantos, datos.usar_adhesivos,
        JSON.stringify(datos.herrajes), datos.margen_porcentaje,
        costos.costo_material, costos.costo_herrajes,
        costos.subtotal, costos.margen_valor, costos.total,
        id, req.user.id
      ]
    );

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.eliminar = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query(
      `DELETE FROM proyectos WHERE id = $1 AND usuario_id = $2`,
      [id, req.user.id]
    );
    res.json({ mensaje: 'Proyecto eliminado' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
```

### Servidor Express

```javascript
// server.js

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Rutas
app.use('/api', require('./routes/proyectos'));
app.use('/api', require('./routes/materiales'));
app.use('/api', require('./routes/herrajes'));

// Error handler
app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ error: error.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Servidor escuchando en puerto ${PORT}`);
});
```

---

## 📊 Utilidades de Cálculo

```javascript
// utils/calculadores.js

export const calcularCostos = (proyecto) => {
  if (!proyecto) return {};

  const {
    ancho_cm, alto_cm, profundidad_cm,
    material_id, materiales,
    usar_fondo, usar_cantos, usar_adhesivos,
    herrajes, margen_porcentaje
  } = proyecto;

  // Cálculo de m² (aproximado)
  const frontal = (ancho_cm * alto_cm) / 10000;
  const lados = (profundidad_cm * alto_cm * 2) / 10000;
  const tapa_base = (ancho_cm * profundidad_cm * 2) / 10000;
  const m2_totales = frontal + lados + tapa_base;

  // Material
  const material = materiales?.find(m => m.id == material_id);
  const costo_material = m2_totales * (material?.precio_m2 || 0);

  // Fondo
  const costo_fondo = usar_fondo ? 45000 : 0;

  // Herrajes
  let costo_herrajes = 0;
  Object.entries(herrajes || {}).forEach(([herraje_id, cantidad]) => {
    const herraje = project?.herrajes?.find(h => h.id == herraje_id);
    if (herraje) {
      costo_herrajes += herraje.precio_unitario * cantidad;
    }
  });

  // Subtotal
  const subtotal = costo_material + costo_fondo + costo_herrajes;

  // Margen
  const margen_valor = (subtotal * (margen_porcentaje / 100));
  const total = subtotal + margen_valor;

  // Tableros estimados
  const tableros_estimados = m2_totales / 4.5;

  return {
    m2_totales: m2_totales.toFixed(2),
    costo_material: costo_material.toFixed(2),
    costo_fondo,
    costo_herrajes: costo_herrajes.toFixed(2),
    subtotal: subtotal.toFixed(2),
    margen_valor: margen_valor.toFixed(2),
    total: total.toFixed(2),
    tableros_estimados: tableros_estimados.toFixed(1)
  };
};
```

---

## 🎯 Guía de Desarrollo

### Instalación y Setup

```bash
# 1. Clonar repo
git clone https://github.com/tuusuario/ModuladorJL.git
cd ModuladorJL

# 2. Setup Backend
cd server
npm install
cp .env.example .env
# Llenar variables de entorno (DB_URL, etc.)
npm run dev

# 3. Setup Frontend (en otra terminal)
cd ../client
npm install
npm start

# 4. Base de datos
# Ejecutar script SQL en PostgreSQL
psql -U postgres -d moduladorjl -f ../database.sql
```

### Variables de Entorno

```bash
# server/.env

PORT=5000
DATABASE_URL=postgresql://user:password@localhost:5432/moduladorjl
NODE_ENV=development
JWT_SECRET=tu_secret_key_aqui
```

### Scripts NPM

```json
{
  "scripts": {
    "dev": "nodemon server.js",
    "start": "node server.js",
    "test": "jest",
    "db:init": "psql -U postgres -d moduladorjl -f database.sql",
    "db:seed": "node seeds/seed.js"
  }
}
```

---

## ✅ Checklist de Lanzamiento

### Antes del Lanzamiento

- [ ] **Base de datos**
  - [ ] PostgreSQL instalado y funcionando
  - [ ] Tablas creadas
  - [ ] Datos iniciales (materiales, herrajes)
  - [ ] Índices creados

- [ ] **Backend**
  - [ ] Todas las rutas probadas con Postman
  - [ ] Validaciones de entrada implementadas
  - [ ] Manejo de errores funcionando
  - [ ] Variables de entorno configuradas
  - [ ] Servidor corriendo sin errores

- [ ] **Frontend**
  - [ ] Formulario funciona correctamente
  - [ ] Cálculos de costos verificados manualmente
  - [ ] Diseño responsive probado en mobile
  - [ ] Generación de PDF funciona
  - [ ] No hay errores en consola

- [ ] **Documentación**
  - [ ] README completo
  - [ ] Instrucciones de instalación claras
  - [ ] Ejemplos de uso

### Deployment (Fase 2)

- [ ] Hosting Frontend: Vercel
- [ ] Hosting Backend: Render o Railway
- [ ] BD: PostgreSQL en la nube
- [ ] Dominio: moduladorjl.com (opcional)
- [ ] SSL/TLS configurado

---

## 📈 Roadmap Futuro

### Fase 2 (Después de MVP)
- [ ] Integración Gemini API para renders
- [ ] Sistema de autenticación mejorado
- [ ] Historial de cambios en proyectos
- [ ] Compartir proyectos por link

### Fase 3
- [ ] Integración con catálogo Madecentro en tiempo real
- [ ] Mobile app (React Native)
- [ ] Sistema de plantillas

### Fase 4+
- [ ] Editor 3D visual
- [ ] Renders 3D fotorrealistas
- [ ] CRM integrado
- [ ] Exportación a máquinas CNC

---

## 📞 Soporte y Contacto

Para preguntas o problemas:
- Email: soporte@moduladorjl.com
- Issues: GitHub Issues
- Documentación: /docs

---

**Versión:** 1.0.0  
**Última actualización:** Julio 2026  
**Autor:** Tu nombre  
**Licencia:** MIT
