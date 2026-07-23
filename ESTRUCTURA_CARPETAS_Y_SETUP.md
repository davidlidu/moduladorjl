# 🚀 ModuladorJL - Estructura de Carpetas y Setup Rápido

## 📁 Estructura del Proyecto

```
ModuladorJL/
├── client/                          # Frontend React
│   ├── public/
│   │   ├── index.html
│   │   └── favicon.ico
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   ├── FormEspecificaciones.jsx
│   │   │   ├── CalculadorCostos.jsx
│   │   │   ├── DesgloseCostos.jsx
│   │   │   └── Modal.jsx
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Editor.jsx
│   │   │   └── Proyectos.jsx
│   │   ├── store/
│   │   │   ├── proyectosStore.js    # Zustand store
│   │   │   └── materialesStore.js
│   │   ├── services/
│   │   │   ├── api.js               # Axios config
│   │   │   ├── proyectosService.js
│   │   │   ├── materialesService.js
│   │   │   ├── herrariesService.js
│   │   │   └── pdfService.js
│   │   ├── utils/
│   │   │   ├── calculadores.js
│   │   │   ├── formateo.js
│   │   │   ├── constantes.js
│   │   │   └── validaciones.js
│   │   ├── styles/
│   │   │   ├── index.css
│   │   │   ├── globals.css
│   │   │   └── tailwind.config.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   ├── vite.config.js              # Si usan Vite (recomendado)
│   └── README.md
│
├── server/                          # Backend Node.js
│   ├── routes/
│   │   ├── proyectos.js
│   │   ├── materiales.js
│   │   ├── herrajes.js
│   │   └── usuarios.js
│   ├── controllers/
│   │   ├── proyectosController.js
│   │   ├── materialesController.js
│   │   ├── herrariesController.js
│   │   └── usuariosController.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   ├── validacion.js
│   │   └── auth.js                 # Autenticación básica (opcional)
│   ├── models/
│   │   ├── Proyecto.js
│   │   ├── Material.js
│   │   ├── Herraje.js
│   │   └── Usuario.js
│   ├── config/
│   │   ├── database.js
│   │   └── env.example
│   ├── utils/
│   │   ├── calculadores.js
│   │   ├── logger.js
│   │   └── validators.js
│   ├── seeds/
│   │   └── seed.js                 # Datos iniciales
│   ├── server.js                   # Entrada principal
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── README.md
│
├── database/                        # Scripts SQL
│   ├── schema.sql                  # Crear tablas
│   ├── seeds.sql                   # Datos iniciales
│   └── migrations/                 # (Para futuro)
│
├── docs/                           # Documentación
│   ├── API.md                      # Documentación API
│   ├── GUIA_DESARROLLO.md
│   └── NOTAS.md
│
├── .github/
│   └── workflows/                  # CI/CD (opcional)
│
├── PLAN_DESARROLLO_MODULADORJL.md  # Este archivo
├── ESTRUCTURA_CARPETAS_Y_SETUP.md  # Este archivo
├── README.md                        # Principal
└── .gitignore
```

---

## 🛠️ Setup Inicial (Paso a Paso)

### Requisitos Previos

```bash
# Verificar que tengas instalado:
node --version          # v18 o superior
npm --version           # v9 o superior
git --version           # v2.30 o superior
postgres --version      # v14 o superior (opcional si usas nube)
```

### Paso 1: Crear Estructura Base

```bash
# 1. Crear directorio principal
mkdir ModuladorJL
cd ModuladorJL

# 2. Inicializar git
git init
git config user.name "Tu nombre"
git config user.email "tu@email.com"

# 3. Crear carpetas principales
mkdir client server database docs
```

### Paso 2: Setup Backend (Node.js + Express)

```bash
cd server

# 1. Inicializar npm
npm init -y

# 2. Instalar dependencias principales
npm install express cors dotenv pg uuid joi

# 3. Instalar dev dependencies
npm install --save-dev nodemon

# 4. Crear archivo .env
cat > .env << EOF
PORT=5000
DATABASE_URL=postgresql://postgres:password@localhost:5432/moduladorjl
NODE_ENV=development
EOF

# 5. Crear archivo .env.example (para git)
cat > .env.example << EOF
PORT=5000
DATABASE_URL=postgresql://usuario:password@localhost:5432/moduladorjl
NODE_ENV=development
EOF

# 6. Actualizar package.json con scripts
# (Ver sección "package.json" abajo)

cd ..
```

### Paso 3: Setup Frontend (React + Vite)

```bash
# 1. Crear proyecto React con Vite
npm create vite@latest client -- --template react

cd client

# 2. Instalar dependencias
npm install

# 3. Instalar paquetes específicos
npm install axios zustand react-router-dom tailwindcss postcss autoprefixer jspdf html2canvas react-hot-toast

# 4. Inicializar Tailwind
npx tailwindcss init -p

# 5. Crear archivo .env
cat > .env << EOF
VITE_API_URL=http://localhost:5000/api
EOF

# 6. Crear .env.example
cat > .env.example << EOF
VITE_API_URL=http://localhost:5000/api
EOF

cd ..
```

### Paso 4: Setup Base de Datos

```bash
# 1. Crear base de datos
createdb moduladorjl

# 2. Ejecutar schema
psql -U postgres -d moduladorjl -f database/schema.sql

# 3. Ejecutar seeds
psql -U postgres -d moduladorjl -f database/seeds.sql

# 4. Verificar tablas (opcional)
psql -U postgres -d moduladorjl -c "\dt"
```

**Archivo: `database/schema.sql`**

```sql
-- Crear tabla usuarios
CREATE TABLE usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    contraseña_hash VARCHAR(255),
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN DEFAULT TRUE
);

-- Crear tabla materiales
CREATE TABLE materiales (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    espesor_mm INT NOT NULL,
    color VARCHAR(100) NOT NULL,
    color_hex VARCHAR(7),
    precio_m2 NUMERIC(10, 2) NOT NULL,
    proveedor VARCHAR(100) DEFAULT 'Madecentro',
    disponible BOOLEAN DEFAULT TRUE,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crear tabla herrajes
CREATE TABLE herrajes (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    precio_unitario NUMERIC(10, 2) NOT NULL,
    unidad VARCHAR(20) DEFAULT 'unidad',
    descripcion TEXT,
    disponible BOOLEAN DEFAULT TRUE
);

-- Crear tabla proyectos
CREATE TABLE proyectos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,
    ancho_cm NUMERIC(8, 2) NOT NULL,
    alto_cm NUMERIC(8, 2) NOT NULL,
    profundidad_cm NUMERIC(8, 2) NOT NULL,
    material_id INT NOT NULL REFERENCES materiales(id),
    cantidad_tableros NUMERIC(8, 2),
    usar_fondo BOOLEAN DEFAULT FALSE,
    usar_cantos BOOLEAN DEFAULT FALSE,
    usar_adhesivos BOOLEAN DEFAULT FALSE,
    herrajes JSON,
    costo_material NUMERIC(12, 2),
    costo_herrajes NUMERIC(12, 2),
    subtotal NUMERIC(12, 2),
    margen_porcentaje NUMERIC(5, 2) DEFAULT 30,
    margen_valor NUMERIC(12, 2),
    total NUMERIC(12, 2),
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_exportacion TIMESTAMP
);

-- Crear índices
CREATE INDEX idx_proyectos_usuario ON proyectos(usuario_id);
CREATE INDEX idx_materiales_tipo ON materiales(tipo);
```

**Archivo: `database/seeds.sql`**

```sql
-- Insertar materiales
INSERT INTO materiales (nombre, tipo, espesor_mm, color, color_hex, precio_m2, proveedor) VALUES
('Melamina Blanco Nevado', 'melamina', 15, 'Blanco Nevado', '#F5F5F5', 62222, 'Madecentro'),
('Melamina Avellana', 'melamina', 15, 'Avellana', '#C7A882', 62222, 'Madecentro'),
('Melamina Cartagena', 'melamina', 15, 'Cartagena', '#8B4513', 62222, 'Madecentro'),
('Melamina Roble', 'melamina', 15, 'Roble', '#D4A574', 62222, 'Madecentro'),
('MDF Blanco', 'mdf', 18, 'Blanco', '#FFFFFF', 55000, 'Madecentro'),
('Contrachapado Okume', 'contrachapado', 9, 'Natural', '#D4A574', 45000, 'Madecentro');

-- Insertar herrajes
INSERT INTO herrajes (nombre, tipo, precio_unitario, unidad, descripcion) VALUES
('Bisagra 35mm', 'bisagra', 12000, 'unidad', 'Bisagra estándar 35mm'),
('Perilla redonda', 'perilla', 8000, 'unidad', 'Perilla metálica redonda'),
('Canto melamina', 'canto', 3500, 'metro', 'Canto melamina 2mm'),
('Adhesivo Titebond', 'adhesivo', 45000, 'unidad', 'Pegante profesional para madera');
```

---

## 📦 package.json

### Backend: `server/package.json`

```json
{
  "name": "moduladorjl-server",
  "version": "1.0.0",
  "description": "Backend para ModuladorJL",
  "main": "server.js",
  "type": "module",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "test": "echo \"Error: no test specified\" && exit 1",
    "db:init": "psql -U postgres -d moduladorjl -f ../database/schema.sql",
    "db:seed": "psql -U postgres -d moduladorjl -f ../database/seeds.sql"
  },
  "keywords": [],
  "author": "",
  "license": "ISC",
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "express": "^4.18.2",
    "joi": "^17.11.0",
    "pg": "^8.11.2",
    "uuid": "^9.0.1"
  },
  "devDependencies": {
    "nodemon": "^3.0.1"
  }
}
```

### Frontend: `client/package.json`

```json
{
  "name": "moduladorjl-client",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext js,jsx --report-unused-disable-directives --max-warnings 0"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.18.0",
    "axios": "^1.6.2",
    "zustand": "^4.4.2",
    "tailwindcss": "^3.3.6",
    "jspdf": "^2.5.1",
    "html2canvas": "^1.4.1",
    "react-hot-toast": "^2.4.1"
  },
  "devDependencies": {
    "@types/react": "^18.2.37",
    "@types/react-dom": "^18.2.15",
    "@vitejs/plugin-react": "^4.2.1",
    "vite": "^5.0.2",
    "postcss": "^8.4.31",
    "autoprefixer": "^10.4.16"
  }
}
```

---

## 🚀 Comandos para Iniciar (Rápido)

### Terminal 1: Backend

```bash
cd ModuladorJL/server
npm install
npm run dev

# Verás:
# Servidor escuchando en puerto 5000
```

### Terminal 2: Frontend

```bash
cd ModuladorJL/client
npm install
npm run dev

# Verás:
# Local: http://localhost:5173/
```

### Terminal 3: Base de Datos (si es local)

```bash
# Solo una vez:
psql -U postgres -d moduladorjl -f ../database/schema.sql
psql -U postgres -d moduladorjl -f ../database/seeds.sql

# Luego solo abrir si necesitas revisar:
psql -U postgres -d moduladorjl
```

---

## 📝 Archivo: server.js

```javascript
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Pool de conexiones
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Verificar conexión
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('Error conectando a BD:', err);
  } else {
    console.log('✅ Conectado a PostgreSQL');
  }
});

// Rutas básicas
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK' });
});

// Rutas de proyectos
app.get('/api/proyectos', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM proyectos ORDER BY fecha_creacion DESC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/proyectos', async (req, res) => {
  const {
    nombre, ancho_cm, alto_cm, profundidad_cm,
    material_id, usar_fondo, usar_cantos, usar_adhesivos,
    herrajes, margen_porcentaje
  } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO proyectos
       (usuario_id, nombre, ancho_cm, alto_cm, profundidad_cm,
        material_id, usar_fondo, usar_cantos, usar_adhesivos,
        herrajes, margen_porcentaje)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        '00000000-0000-0000-0000-000000000000', // Usuario dummy
        nombre, ancho_cm, alto_cm, profundidad_cm,
        material_id, usar_fondo, usar_cantos, usar_adhesivos,
        JSON.stringify(herrajes), margen_porcentaje
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Rutas de materiales
app.get('/api/materiales', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM materiales WHERE disponible = true');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Rutas de herrajes
app.get('/api/herrajes', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM herrajes WHERE disponible = true');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Error handler
app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ error: error.message });
});

app.listen(PORT, () => {
  console.log(`✅ Servidor escuchando en puerto ${PORT}`);
});
```

---

## ⚙️ Configuración Tailwind CSS

**Archivo: `client/tailwind.config.js`**

```javascript
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#3b82f6',
        success: '#10b981',
        warning: '#f59e0b',
        danger: '#ef4444',
      }
    },
  },
  plugins: [],
}
```

**Archivo: `client/src/styles/index.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

/* Estilos globales */
body {
  @apply bg-gray-50 text-gray-900;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
}

/* Estilos de formulario */
input, select, textarea {
  @apply px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500;
}

button {
  @apply px-4 py-2 rounded-lg font-semibold transition;
}
```

---

## 🐙 Configuración Git

**Archivo: `.gitignore`** (en raíz del proyecto)

```
# Dependencies
node_modules/
.pnp
.pnp.js

# Production
build/
dist/
out/

# Misc
.DS_Store
*.log
npm-debug.log*
yarn-debug.log*

# Environment variables
.env
.env.local
.env.*.local

# IDE
.vscode/
.idea/
*.swp
*.swo
```

---

## 📋 Checklist de Configuración

- [ ] Node.js v18+ instalado
- [ ] PostgreSQL instalado (o cuenta en nube)
- [ ] Directorio `ModuladorJL` creado
- [ ] Backend inicializado con Express
- [ ] Frontend inicializado con Vite + React
- [ ] Base de datos creada
- [ ] Schema.sql ejecutado
- [ ] Seeds.sql ejecutado
- [ ] `.env` configurados en backend y frontend
- [ ] `npm install` ejecutado en ambas carpetas
- [ ] Backend corre sin errores (`npm run dev`)
- [ ] Frontend corre sin errores (`npm run dev`)
- [ ] API responde en `http://localhost:5000/api/health`
- [ ] Frontend accesible en `http://localhost:5173`

---

## 🆘 Troubleshooting Común

### Error: "Cannot connect to database"

```bash
# Verificar que PostgreSQL está corriendo
psql -U postgres -c "SELECT 1"

# Si no, iniciar PostgreSQL (en Mac)
brew services start postgresql

# En Linux
sudo service postgresql start
```

### Error: "Module not found"

```bash
# Reinstalar dependencias
rm -rf node_modules package-lock.json
npm install
```

### Puerto 5000 o 5173 en uso

```bash
# Cambiar puerto en backend (.env)
PORT=5001

# O matar proceso
# Mac/Linux:
lsof -i :5000
kill -9 <PID>

# Windows:
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### CORS error

```
Asegurar que en server.js está:
app.use(cors());

Y que VITE_API_URL en .env del frontend es correcto.
```

---

## 📚 Próximos Pasos Después del Setup

1. **Crear primeros componentes React**
   - Dashboard.jsx básico
   - FormEspecificaciones.jsx con inputs simples

2. **Implementar primeras rutas backend**
   - GET /api/materiales
   - POST /api/proyectos
   - GET /api/proyectos

3. **Conectar frontend con backend**
   - Crear service con Axios
   - Hacer primera llamada GET a /api/materiales
   - Llenar selector de materiales

4. **Implementar cálculo de costos**
   - Función pura en utils/calculadores.js
   - Mostrar en DesgloseCostos.jsx

5. **Agregar persistencia de proyectos**
   - Guardar proyecto en BD
   - Listar proyectos en Dashboard

---

## 🎯 Tiempo Estimado por Componente

| Componente | Horas |
|-----------|-------|
| Setup inicial | 1-2h |
| Backend básico (3 rutas) | 2-3h |
| Frontend componentes | 3-4h |
| Cálculos y lógica | 2-3h |
| Integración FE-BE | 2-3h |
| Generación PDF | 1-2h |
| Testing y bugs | 2-3h |
| **TOTAL** | **15-20 horas** |

---

**¡Listo para empezar a desarrollar!** 🚀
