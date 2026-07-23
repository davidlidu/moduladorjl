import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';

import proyectosRoutes from './routes/proyectos.js';
import laminasRoutes from './routes/laminas.js';
import herrajesRoutes from './routes/herrajes.js';
import configuracionRoutes from './routes/configuracion.js';
import digitalizarRoutes from './routes/digitalizar.js';
import { errorHandler } from './middleware/errorHandler.js';
import { verificarConexion } from './config/database.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const UPLOADS_DIR = process.env.UPLOADS_DIR || './uploads';

// Asegurar carpeta de uploads (volumen en Docker)
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// ===== CORS =====
// En producción con proxy nginx (/api en el mismo dominio) CORS no es necesario.
// Si se exponen dominios separados, definir CORS_ORIGIN en Dokploy.
if (process.env.NODE_ENV === 'production') {
  if (process.env.CORS_ORIGIN) {
    app.use(cors({ origin: process.env.CORS_ORIGIN }));
  }
} else {
  app.use(cors());
}

app.use(express.json({ limit: '2mb' }));

// Verificar conexión a BD al arrancar
verificarConexion();

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', ia: Boolean(process.env.GEMINI_API_KEY) });
});

// Bocetos subidos (servidos como estáticos)
app.use('/api/uploads', express.static(UPLOADS_DIR));

// Rutas
app.use('/api/proyectos', proyectosRoutes);
app.use('/api/laminas', laminasRoutes);
app.use('/api/herrajes', herrajesRoutes);
app.use('/api/configuracion', configuracionRoutes);
app.use('/api', digitalizarRoutes);

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`✅ Servidor escuchando en puerto ${PORT}`);
  console.log(`   IA Gemini: ${process.env.GEMINI_API_KEY ? 'configurada' : 'NO configurada (solo plantillas)'}`);
});
