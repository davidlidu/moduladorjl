import { pool } from '../config/database.js';
import { calcularCostosDB } from '../utils/calculadores.js';

// Usuario dummy (Fase 1 - sin auth avanzada)
const USUARIO_DUMMY = '00000000-0000-0000-0000-000000000000';

// ===== GET TODOS =====
export const obtenerTodos = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, nombre, tipo_mueble, boceto_filename, total, fecha_creacion, fecha_actualizacion
       FROM proyectos
       ORDER BY fecha_creacion DESC
       LIMIT 100`
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

// ===== GET POR ID =====
export const obtenerPorId = async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM proyectos WHERE id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

// ===== POST (CREAR) =====
export const crear = async (req, res, next) => {
  try {
    const {
      nombre,
      descripcion = '',
      boceto_filename = null,
      render_filename = null,
      renders = [],
      tipo_mueble = null,
      ancho_cm = null,
      alto_cm = null,
      profundidad_cm = null,
      piezas = [],
      plano = null,
      herrajes = {},
      transporte = 0,
      extras = [],
      mano_obra_porcentaje = 30
    } = req.body;

    if (!nombre) {
      return res.status(400).json({ error: 'Falta el nombre del proyecto' });
    }

    const costos = await calcularCostosDB({ plano, piezas, herrajes, transporte, extras, mano_obra_porcentaje });

    const result = await pool.query(
      `INSERT INTO proyectos
       (usuario_id, nombre, descripcion, boceto_filename, render_filename, renders, tipo_mueble,
        ancho_cm, alto_cm, profundidad_cm, piezas, plano, herrajes, transporte, extras,
        costo_laminas, costo_herrajes, subtotal, mano_obra_porcentaje, mano_obra_valor, total)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
       RETURNING *`,
      [
        USUARIO_DUMMY, nombre, descripcion, boceto_filename, render_filename, JSON.stringify(renders), tipo_mueble,
        ancho_cm, alto_cm, profundidad_cm,
        JSON.stringify(piezas), plano ? JSON.stringify(plano) : null, JSON.stringify(herrajes),
        transporte, JSON.stringify(extras),
        costos.costo_laminas, costos.costo_herrajes, costos.subtotal,
        mano_obra_porcentaje, costos.mano_obra_valor, costos.total
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

// ===== PUT (ACTUALIZAR) =====
export const actualizar = async (req, res, next) => {
  try {
    const {
      nombre,
      descripcion = '',
      boceto_filename = null,
      render_filename = null,
      renders = [],
      tipo_mueble = null,
      ancho_cm = null,
      alto_cm = null,
      profundidad_cm = null,
      piezas = [],
      plano = null,
      herrajes = {},
      transporte = 0,
      extras = [],
      mano_obra_porcentaje = 30
    } = req.body;

    if (!nombre) {
      return res.status(400).json({ error: 'Falta el nombre del proyecto' });
    }

    const costos = await calcularCostosDB({ plano, piezas, herrajes, transporte, extras, mano_obra_porcentaje });

    const result = await pool.query(
      `UPDATE proyectos SET
       nombre = $1, descripcion = $2, boceto_filename = COALESCE($3, boceto_filename),
       render_filename = $4, renders = $5,
       tipo_mueble = $6, ancho_cm = $7, alto_cm = $8, profundidad_cm = $9,
       piezas = $10, plano = $11, herrajes = $12, transporte = $13, extras = $14,
       costo_laminas = $15, costo_herrajes = $16, subtotal = $17,
       mano_obra_porcentaje = $18, mano_obra_valor = $19, total = $20,
       fecha_actualizacion = CURRENT_TIMESTAMP
       WHERE id = $21
       RETURNING *`,
      [
        nombre, descripcion, boceto_filename, render_filename, JSON.stringify(renders),
        tipo_mueble, ancho_cm, alto_cm, profundidad_cm,
        JSON.stringify(piezas), plano ? JSON.stringify(plano) : null, JSON.stringify(herrajes),
        transporte, JSON.stringify(extras),
        costos.costo_laminas, costos.costo_herrajes, costos.subtotal,
        mano_obra_porcentaje, costos.mano_obra_valor, costos.total,
        req.params.id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

// ===== DELETE =====
export const eliminar = async (req, res, next) => {
  try {
    const result = await pool.query(
      'DELETE FROM proyectos WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }
    res.json({ mensaje: 'Proyecto eliminado', id: result.rows[0].id });
  } catch (error) {
    next(error);
  }
};
