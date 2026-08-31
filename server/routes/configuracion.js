import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { obtener, actualizar, subirLogo } from '../controllers/configuracionController.js';

const UPLOADS_DIR = process.env.UPLOADS_DIR || './uploads';

const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '.png').toLowerCase();
    cb(null, `logo_${uuidv4()}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype?.startsWith('image/')) cb(null, true);
    else cb(new Error('Solo se aceptan imágenes'));
  }
});

const router = Router();

router.get('/', obtener);
router.put('/', actualizar);
router.post('/logo', upload.single('logo'), subirLogo);

export default router;
