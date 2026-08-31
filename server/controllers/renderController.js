import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const GEMINI_IMG_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent';
const UPLOADS_DIR = process.env.UPLOADS_DIR || './uploads';

/**
 * Construye el prompt de render a partir del despiece y el material.
 */
const construirPrompt = ({ tipo_mueble, descripcion, ancho_cm, alto_cm, profundidad_cm, material, piezas, ajustes }) => {
  const dims = (ancho_cm && alto_cm)
    ? `Dimensiones aproximadas: ${ancho_cm} cm de ancho × ${alto_cm} cm de alto × ${profundidad_cm || 60} cm de profundidad.`
    : '';

  const mat = material?.nombre
    ? `Fabricado en melamina "${material.nombre}"${material.color_hex ? ` (color aproximado ${material.color_hex})` : ''}.`
    : 'Fabricado en melamina de color madera neutro.';

  // Resumen de componentes visibles (puertas, cajones, entrepaños, etc.).
  const relevantes = (piezas || [])
    .filter(p => /puerta|caj|frente|entrepa|division|divisi|estante|repisa/i.test(p.etiqueta || ''))
    .map(p => `${p.cantidad}× ${p.etiqueta}`);
  const componentes = relevantes.length
    ? `Elementos visibles: ${[...new Set(relevantes)].slice(0, 10).join(', ')}.`
    : '';

  return [
    'Genera una imagen fotorrealista de un mueble de carpintería en melamina, tipo mueble de exhibición para catálogo.',
    `Tipo de mueble: ${tipo_mueble || 'mueble modular'}.`,
    descripcion ? `Descripción del diseño: ${descripcion}.` : '',
    'Usa el boceto adjunto como referencia fiel de la forma, proporciones y distribución de puertas, cajones y entrepaños.',
    dims,
    mat,
    componentes,
    'Vista frontal en perspectiva de tres cuartos, fondo neutro claro de estudio, iluminación suave y profesional,',
    'herrajes y manijas realistas, acabado limpio. Sin texto, sin cotas, sin marcas de agua, sin personas.',
    ajustes ? `Ajustes solicitados por el cliente (aplícalos con prioridad): ${ajustes}.` : ''
  ].filter(Boolean).join(' ');
};

/**
 * POST /api/render
 * Body JSON: { boceto_filename?, tipo_mueble, descripcion, ancho_cm, alto_cm,
 *              profundidad_cm, material: {nombre, color_hex}, piezas: [...] }
 * → genera un render con IA (Gemini image) y lo guarda en uploads.
 * Respuesta: { render_filename } | { ia:false, mensaje }
 */
export const generarRender = async (req, res, next) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(200).json({
        ia: false,
        mensaje: 'GEMINI_API_KEY no configurada: no se puede generar el render con IA.'
      });
    }

    const prompt = construirPrompt(req.body || {});
    const parts = [{ text: prompt }];

    // Adjuntar el boceto como referencia si existe en el volumen de uploads.
    const { boceto_filename } = req.body || {};
    if (boceto_filename) {
      const bocetoPath = path.join(UPLOADS_DIR, path.basename(boceto_filename));
      if (fs.existsSync(bocetoPath)) {
        const ext = path.extname(bocetoPath).toLowerCase();
        const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
        parts.push({
          inline_data: { mime_type: mime, data: fs.readFileSync(bocetoPath).toString('base64') }
        });
      }
    }

    const response = await fetch(`${GEMINI_IMG_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts }] })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Error Gemini (render):', response.status, errText);
      return res.status(200).json({
        ia: false,
        mensaje: `La IA no pudo generar el render (HTTP ${response.status}).`
      });
    }

    const data = await response.json();
    const partesResp = data.candidates?.[0]?.content?.parts || [];
    const imgPart = partesResp.find(p => p.inline_data?.data || p.inlineData?.data);
    const b64 = imgPart?.inline_data?.data || imgPart?.inlineData?.data;

    if (!b64) {
      return res.status(200).json({
        ia: false,
        mensaje: 'La IA no devolvió ninguna imagen. Intenta de nuevo.'
      });
    }

    const render_filename = `render_${uuidv4()}.png`;
    fs.writeFileSync(path.join(UPLOADS_DIR, render_filename), Buffer.from(b64, 'base64'));

    res.json({ ia: true, render_filename });
  } catch (error) {
    next(error);
  }
};
