import React from 'react';

const COLORES = ['#93c5fd', '#86efac', '#fca5a5', '#fcd34d', '#c4b5fd', '#f9a8d4', '#a5f3fc', '#fdba74'];

/**
 * Renderiza el plano de corte de una hoja como SVG.
 * hoja: {piezas: [{x, y, w, h, etiqueta, rotada}], desperdicio_pct}
 * lamina: {ancho_mm, alto_mm, marca, nombre}
 */
export function HojaSVG({ hoja, lamina, indice, escala = 0.16 }) {
  const W = lamina.ancho_mm * escala;
  const H = lamina.alto_mm * escala;

  const colorPorEtiqueta = {};
  let ci = 0;
  hoja.piezas.forEach(p => {
    if (!colorPorEtiqueta[p.etiqueta]) {
      colorPorEtiqueta[p.etiqueta] = COLORES[ci % COLORES.length];
      ci++;
    }
  });

  return (
    <div className="inline-block bg-white p-3 rounded-lg border">
      <p className="text-sm font-semibold mb-1">
        Hoja {indice + 1} — {lamina.marca} {lamina.nombre} ({lamina.ancho_mm}×{lamina.alto_mm}mm)
        <span className="text-gray-500 font-normal"> · desperdicio {hoja.desperdicio_pct}%</span>
      </p>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        className="border border-gray-400 bg-gray-100"
      >
        {hoja.piezas.map((p, i) => {
          const x = p.x * escala;
          const y = p.y * escala;
          const w = p.w * escala;
          const h = p.h * escala;
          const fontSize = Math.max(7, Math.min(11, w / 8));
          return (
            <g key={i}>
              <rect
                x={x} y={y} width={w} height={h}
                fill={colorPorEtiqueta[p.etiqueta]}
                stroke="#374151"
                strokeWidth="1"
              />
              {w > 30 && h > 14 && (
                <text
                  x={x + w / 2}
                  y={y + h / 2 - 2}
                  textAnchor="middle"
                  fontSize={fontSize}
                  fill="#1f2937"
                >
                  {p.etiqueta}{p.rotada ? ' ↻' : ''}
                </text>
              )}
              {w > 30 && h > 26 && (
                <text
                  x={x + w / 2}
                  y={y + h / 2 + fontSize}
                  textAnchor="middle"
                  fontSize={fontSize - 1}
                  fill="#4b5563"
                >
                  {p.w}×{p.h}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Plano completo: todas las láminas con sus hojas.
 * plano: resultado de optimizarCorte()
 */
export default function PlanoCorte({ plano }) {
  if (!plano || !plano.laminas?.length) {
    return <p className="text-gray-500">Aún no se ha optimizado el corte.</p>;
  }

  return (
    <div className="space-y-6">
      {plano.errores?.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
          <p className="font-semibold mb-1">Advertencias:</p>
          <ul className="list-disc ml-5">
            {plano.errores.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      )}

      <div className="bg-blue-50 rounded-lg p-4 flex flex-wrap gap-6 text-sm">
        <span><b>{plano.laminas.reduce((s, l) => s + l.cantidad, 0)}</b> lámina(s) en total</span>
        <span>Desperdicio global: <b>{plano.desperdicio_pct}%</b></span>
        <span>Área de piezas: <b>{plano.area_piezas_m2} m²</b></span>
        <span className="text-gray-500">Kerf {plano.kerf_mm}mm · Refilo {plano.refilo_mm}mm</span>
      </div>

      {plano.laminas.map((lam) => (
        <div key={lam.lamina_id}>
          <div className="flex items-center gap-2 mb-3">
            <span
              className="w-5 h-5 rounded border"
              style={{ backgroundColor: lam.color_hex || '#ddd' }}
            />
            <h4 className="font-semibold">
              {lam.marca} {lam.nombre} — {lam.cantidad} lámina(s) × ${lam.precio_lamina?.toLocaleString('es-CO')}
            </h4>
          </div>
          <div className="flex flex-wrap gap-4">
            {lam.hojas.map((hoja, i) => (
              <HojaSVG key={i} hoja={hoja} lamina={lam} indice={i} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
