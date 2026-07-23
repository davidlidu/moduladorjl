import fs from 'fs';
import path from 'path';
import { generarDespiece } from '../utils/plantillas.js';

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const PROMPT = `Eres un maestro carpintero experto en muebles de melamina. Analiza esta imagen: puede ser un boceto a mano alzada de un mueble, y puede incluir además un despiece escrito (lista de piezas con medidas) y/o una lista de herrajes anotada.

Responde SOLO con JSON válido con esta estructura exacta:
{
  "tipo_mueble": "closet|cocina|escritorio|biblioteca|cajonera|otro",
  "descripcion": "descripción breve de lo que ves",
  "ancho_cm": <número, ancho total estimado en cm>,
  "alto_cm": <número, alto total estimado en cm>,
  "profundidad_cm": <número, profundidad estimada en cm (60 si no se ve)>,
  "piezas": [
    {"etiqueta": "nombre de la pieza", "ancho_mm": <número>, "alto_mm": <número>, "espesor_mm": 18, "cantidad": <número>, "veta": "vertical|horizontal|libre"}
  ],
  "herrajes": [
    {"nombre": "nombre del herraje tal como está escrito", "cantidad": <número>}
  ]
}

Reglas:
- PRIORIDAD 1: si la imagen incluye un despiece escrito (lista de piezas con medidas), transcríbelo fielmente en "piezas" — esas medidas mandan sobre cualquier estimación.
- PRIORIDAD 2: si solo hay dibujo, genera el despiece completo tú: laterales, tapa, base, entrepaños, divisiones, puertas, frentes de cajón, fondo.
- Si hay herrajes anotados (bisagras, correderas, manijas, tornillos, etc.), lístalos en "herrajes" con su cantidad. Si no hay, devuelve "herrajes": [].
- Si el boceto tiene cotas/medidas escritas, úsalas. Si las medidas escritas están en cm, conviértelas a mm en "piezas".
- El fondo va en espesor_mm 4 (triplex). El resto en 18mm salvo que se indique otra cosa.
- Al generar despiece propio: descuenta espesores en piezas internas (tapa/base van entre laterales: ancho - 36mm) y deja 3mm de holgura por lado en puertas. Si transcribes un despiece escrito, NO modifiques sus medidas.
- veta "vertical" = la veta corre a lo largo del alto de la pieza (puertas y laterales), "horizontal" = a lo largo del ancho (tapas, entrepaños), "libre" = puede rotarse (fondos).`;

/**
 * POST /api/digitalizar
 * Recibe imagen (multipart "boceto") → Gemini Vision → despiece editable.
 * Si Gemini no está configurado o falla, cae a plantilla estándar.
 */
export const digitalizar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se recibió la imagen del boceto' });
    }

    const boceto_filename = req.file.filename;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(200).json({
        boceto_filename,
        ia: false,
        mensaje: 'GEMINI_API_KEY no configurada: usa la plantilla manual (tipo de mueble + dimensiones)',
        resultado: null
      });
    }

    const imagePath = path.join(req.file.destination, req.file.filename);
    const imageBase64 = fs.readFileSync(imagePath).toString('base64');
    const mimeType = req.file.mimetype || 'image/jpeg';

    const body = {
      contents: [{
        parts: [
          { text: PROMPT },
          { inline_data: { mime_type: mimeType, data: imageBase64 } }
        ]
      }],
      generationConfig: {
        response_mime_type: 'application/json',
        temperature: 0.2
      }
    };

    const response = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Error Gemini:', response.status, errText);
      return res.status(200).json({
        boceto_filename,
        ia: false,
        mensaje: `La IA no pudo procesar el boceto (HTTP ${response.status}). Usa la plantilla manual.`,
        resultado: null
      });
    }

    const data = await response.json();
    const texto = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

    let resultado;
    try {
      resultado = JSON.parse(texto);
    } catch {
      resultado = null;
    }

    if (!resultado || !Array.isArray(resultado.piezas) || resultado.piezas.length === 0) {
      // La IA identificó algo pero sin despiece útil → completar con plantilla
      if (resultado?.tipo_mueble && resultado?.ancho_cm) {
        resultado.piezas = generarDespiece(
          resultado.tipo_mueble,
          resultado.ancho_cm * 10,
          resultado.alto_cm * 10,
          (resultado.profundidad_cm || 60) * 10
        );
      } else {
        return res.status(200).json({
          boceto_filename,
          ia: false,
          mensaje: 'La IA no logró interpretar el boceto. Usa la plantilla manual.',
          resultado: null
        });
      }
    }

    res.json({ boceto_filename, ia: true, resultado });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/despiece/plantilla
 * Genera despiece SIN IA a partir de tipo de mueble + dimensiones.
 * Body: {tipo_mueble, ancho_cm, alto_cm, profundidad_cm, espesor_mm}
 */
export const plantilla = (req, res) => {
  const { tipo_mueble, ancho_cm, alto_cm, profundidad_cm, espesor_mm = 18 } = req.body;

  if (!ancho_cm || !alto_cm || !profundidad_cm) {
    return res.status(400).json({ error: 'Faltan dimensiones (ancho_cm, alto_cm, profundidad_cm)' });
  }

  const piezas = generarDespiece(
    tipo_mueble || 'otro',
    ancho_cm * 10,
    alto_cm * 10,
    profundidad_cm * 10,
    espesor_mm
  );

  res.json({ tipo_mueble: tipo_mueble || 'otro', piezas });
};
