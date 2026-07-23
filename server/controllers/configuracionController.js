import { pool } from '../config/database.js';

// GET /api/configuracion → {clave: valor, ...} + descripciones
export const obtener = async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM configuracion ORDER BY clave');
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

// PUT /api/configuracion → body: {clave: valor, ...}
export const actualizar = async (req, res, next) => {
  try {
    const entradas = Object.entries(req.body || {});
    if (entradas.length === 0) {
      return res.status(400).json({ error: 'Sin cambios' });
    }

    for (const [clave, valor] of entradas) {
      await pool.query(
        `INSERT INTO configuracion (clave, valor) VALUES ($1, $2)
         ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor`,
        [clave, String(valor)]
      );
    }

    const result = await pool.query('SELECT * FROM configuracion ORDER BY clave');
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};
