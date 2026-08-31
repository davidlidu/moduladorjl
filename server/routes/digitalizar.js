import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { digitalizar, plantilla } from '../controllers/digitalizarController.js';
import { generarRender } from '../controllers/renderController.js';

const UPLOADS_DIR = process.env.UPLOADS_DIR || './uploads';

const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '.jpg').toLowerCase();
    cb(null, `boceto_${uuidv4()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB máx
  fileFilter: (req, file, cb) => {
    if (file.mimetype?.startsWith('image/')) cb(null, true);
    else cb(new Error('Solo se aceptan imágenes'));
  }
});

const router = Router();

// POST /api/digitalizar → sube boceto + interpretación IA
router.post('/digitalizar', upload.single('boceto'), digitalizar);

// POST /api/despiece/plantilla → despiece sin IA
router.post('/despiece/plantilla', plantilla);

// POST /api/render → genera un render fotorrealista del mueble con IA
router.post('/render', generarRender);

export default router;
