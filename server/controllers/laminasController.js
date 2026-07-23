import { pool } from '../config/database.js';

export const obtenerTodas = async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM laminas WHERE disponible = true ORDER BY marca, nombre'
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

export const obtenerPorId = async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM laminas WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Lámina no encontrada' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

export const crear = async (req, res, next) => {
  try {
    const { marca, nombre, color_hex, textura = 'madera', ancho_mm, alto_mm, espesor_mm, precio_lamina } = req.body;
    if (!marca || !nombre || !ancho_mm || !alto_mm || !espesor_mm || precio_lamina == null) {
      return res.status(400).json({ error: 'Faltan datos requeridos' });
    }
    const result = await pool.query(
      `INSERT INTO laminas (marca, nombre, color_hex, textura, ancho_mm, alto_mm, espesor_mm, precio_lamina)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [marca, nombre, color_hex, textura, ancho_mm, alto_mm, espesor_mm, precio_lamina]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

export const actualizar = async (req, res, next) => {
  try {
    const { marca, nombre, color_hex, textura, ancho_mm, alto_mm, espesor_mm, precio_lamina, disponible } = req.body;
    const result = await pool.query(
      `UPDATE laminas SET
       marca = COALESCE($1, marca),
       nombre = COALESCE($2, nombre),
       color_hex = COALESCE($3, color_hex),
       textura = COALESCE($4, textura),
       ancho_mm = COALESCE($5, ancho_mm),
       alto_mm = COALESCE($6, alto_mm),
       espesor_mm = COALESCE($7, espesor_mm),
       precio_lamina = COALESCE($8, precio_lamina),
       disponible = COALESCE($9, disponible),
       fecha_actualizacion = CURRENT_TIMESTAMP
       WHERE id = $10 RETURNING *`,
      [marca, nombre, color_hex, textura, ancho_mm, alto_mm, espesor_mm, precio_lamina, disponible, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Lámina no encontrada' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

export const eliminar = async (req, res, next) => {
  try {
    // Soft delete: no romper proyectos existentes que la referencien
    const result = await pool.query(
      'UPDATE laminas SET disponible = false WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Lámina no encontrada' });
    }
    res.json({ mensaje: 'Lámina eliminada', id: result.rows[0].id });
  } catch (error) {
    next(error);
  }
};
