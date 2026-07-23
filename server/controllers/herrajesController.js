import { pool } from '../config/database.js';

export const obtenerTodos = async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM herrajes WHERE disponible = true ORDER BY tipo, nombre'
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

export const obtenerPorId = async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM herrajes WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Herraje no encontrado' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

// Agregar herraje custom
export const crear = async (req, res, next) => {
  try {
    const { nombre, tipo = 'otro', precio_unitario, unidad = 'unidad', descripcion = '' } = req.body;
    if (!nombre || precio_unitario == null) {
      return res.status(400).json({ error: 'Faltan nombre o precio_unitario' });
    }
    const result = await pool.query(
      `INSERT INTO herrajes (nombre, tipo, precio_unitario, unidad, descripcion)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [nombre, tipo, precio_unitario, unidad, descripcion]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

// Modificar precio u otros datos
export const actualizar = async (req, res, next) => {
  try {
    const { nombre, tipo, precio_unitario, unidad, descripcion, disponible } = req.body;
    const result = await pool.query(
      `UPDATE herrajes SET
       nombre = COALESCE($1, nombre),
       tipo = COALESCE($2, tipo),
       precio_unitario = COALESCE($3, precio_unitario),
       unidad = COALESCE($4, unidad),
       descripcion = COALESCE($5, descripcion),
       disponible = COALESCE($6, disponible)
       WHERE id = $7 RETURNING *`,
      [nombre, tipo, precio_unitario, unidad, descripcion, disponible, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Herraje no encontrado' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

export const eliminar = async (req, res, next) => {
  try {
    const result = await pool.query(
      'UPDATE herrajes SET disponible = false WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Herraje no encontrado' });
    }
    res.json({ mensaje: 'Herraje eliminado', id: result.rows[0].id });
  } catch (error) {
    next(error);
  }
};
