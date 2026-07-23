import { Router } from 'express';
import { obtener, actualizar } from '../controllers/configuracionController.js';

const router = Router();

router.get('/', obtener);
router.put('/', actualizar);

export default router;
