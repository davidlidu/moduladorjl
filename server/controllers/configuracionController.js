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

// POST /api/configuracion/logo → sube el logo de la marca y guarda su nombre.
export const subirLogo = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se recibió el archivo del logo' });
    }
    const marca_logo_filename = req.file.filename;
    await pool.query(
      `INSERT INTO configuracion (clave, valor) VALUES ('marca_logo_filename', $1)
       ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor`,
      [marca_logo_filename]
    );
    res.json({ marca_logo_filename });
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
