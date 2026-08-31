import jsPDF from 'jspdf';

const COLORES = ['#93c5fd', '#86efac', '#fca5a5', '#fcd34d', '#c4b5fd', '#f9a8d4', '#a5f3fc', '#fdba74'];

const cargarImagen = (url) =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext('2d').drawImage(img, 0, 0);
      resolve({ dataURL: canvas.toDataURL('image/jpeg', 0.85), w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });

const peso = (v) => `$${Math.round(v || 0).toLocaleString('es-CO')}`;

/**
 * Resume las piezas en una lista general de componentes para el cliente
 * (sin medidas ni despiece técnico).
 */
const resumirComponentes = (piezas = []) => {
  const contar = (regex) => piezas
    .filter(p => regex.test((p.etiqueta || '').toLowerCase()))
    .reduce((s, p) => s + (parseInt(p.cantidad) || 0), 0);

  const lista = [];
  const puertas = contar(/puerta/);
  const cajones = contar(/frente.*caj|caj.*frente|frente/);
  const entrepanos = contar(/entrepa|estante|repisa/);
  const divisiones = contar(/divis/);

  if (puertas) lista.push(`${puertas} puerta${puertas > 1 ? 's' : ''}`);
  if (cajones) lista.push(`${cajones} cajón${cajones > 1 ? 'es' : ''}`);
  if (entrepanos) lista.push(`${entrepanos} entrepaño${entrepanos > 1 ? 's' : ''}`);
  if (divisiones) lista.push(`${divisiones} división${divisiones > 1 ? 'es' : ''} interna${divisiones > 1 ? 's' : ''}`);
  return lista;
};

/**
 * Propuesta comercial para el CLIENTE: render + qué incluye + precio general.
 * NO contiene despiece ni plano de corte (información técnica interna).
 */
export const generarPropuestaCliente = async ({ proyecto, plano, costos, herrajesSel, herrajesLista, nombreNegocio = 'ModuladorJL' }) => {
  const doc = new jsPDF();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;
  let y = 20;

  const salto = (necesario = 20) => {
    if (y + necesario > pageH - 15) { doc.addPage(); y = 20; }
  };

  // ===== ENCABEZADO =====
  doc.setFontSize(22);
  doc.setFont(undefined, 'bold');
  doc.text(nombreNegocio, margin, y);
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.text(`Propuesta comercial — ${new Date().toLocaleDateString('es-CO')}`, pageW - margin, y, { align: 'right' });
  y += 10;
  doc.setDrawColor(180);
  doc.line(margin, y, pageW - margin, y);
  y += 8;

  // ===== MUEBLE =====
  doc.setFontSize(15);
  doc.setFont(undefined, 'bold');
  doc.text(proyecto.nombre || 'Propuesta de mueble', margin, y);
  y += 7;
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  if (proyecto.tipo_mueble) { doc.text(`Tipo: ${proyecto.tipo_mueble}`, margin, y); y += 5; }
  if (proyecto.ancho_cm) {
    doc.text(`Dimensiones: ${proyecto.ancho_cm} × ${proyecto.alto_cm} × ${proyecto.profundidad_cm} cm`, margin, y);
    y += 5;
  }
  const material = (plano?.laminas || []).map(l => `${l.marca} ${l.nombre}`).filter((v, i, a) => a.indexOf(v) === i);
  if (material.length) { doc.text(`Material: ${material.join(', ')}`, margin, y); y += 5; }
  y += 3;

  // ===== RENDER (si existe) =====
  if (proyecto.render_filename) {
    const render = await cargarImagen(`/api/uploads/${proyecto.render_filename}`);
    if (render) {
      const maxW = pageW - 2 * margin;
      const maxH = 105;
      const ratio = Math.min(maxW / render.w, maxH / render.h);
      const w = render.w * ratio;
      const h = render.h * ratio;
      salto(h + 8);
      doc.addImage(render.dataURL, 'JPEG', margin + (maxW - w) / 2, y, w, h);
      y += h + 8;
    }
  }

  // ===== QUÉ INCLUYE =====
  salto(30);
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('Incluye', margin, y);
  y += 7;
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');

  const componentes = resumirComponentes(proyecto.piezas);
  const bullets = [];
  if (componentes.length) bullets.push(`Estructura completa con ${componentes.join(', ')}.`);
  else bullets.push('Estructura completa del mueble a la medida.');

  const herrajesUsados = Object.entries(herrajesSel || {}).filter(([, c]) => c > 0);
  herrajesUsados.forEach(([id, cantidad]) => {
    const h = (herrajesLista || []).find(x => x.id === parseInt(id));
    if (h) bullets.push(`${cantidad} ${h.nombre}`);
  });
  bullets.push('Corte, canteado y armado profesional.');
  bullets.push('Mano de obra e instalación.');

  bullets.forEach(b => {
    salto(7);
    doc.text('•', margin, y);
    const lineas = doc.splitTextToSize(b, pageW - 2 * margin - 6);
    doc.text(lineas, margin + 5, y);
    y += lineas.length * 5 + 1;
  });
  y += 5;

  // ===== INVERSIÓN (precio general) =====
  salto(40);
  doc.setDrawColor(120);
  doc.setFillColor(243, 244, 246);
  const boxH = 26;
  doc.rect(margin, y, pageW - 2 * margin, boxH, 'FD');
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('Inversión total', margin + 6, y + 11);
  doc.setFontSize(18);
  doc.setTextColor(0, 102, 204);
  doc.text(peso(costos.total), pageW - margin - 6, y + 13, { align: 'right' });
  doc.setTextColor(90);
  doc.setFontSize(8);
  doc.setFont(undefined, 'normal');
  doc.text('Incluye materiales, herrajes, mano de obra e instalación.', margin + 6, y + 20);
  doc.setTextColor(0);
  y += boxH + 8;

  // ===== VALIDEZ / NOTA =====
  salto(20);
  doc.setFontSize(9);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(90);
  doc.text('Propuesta válida por 15 días. Los valores pueden variar según cambios en el diseño o el material.', margin, y);
  doc.setTextColor(0);

  // ===== FOOTER =====
  doc.setFontSize(8);
  doc.text(`${nombreNegocio} — ${new Date().toLocaleString('es-CO')}`, margin, pageH - 8);

  const nombreArchivo = `Propuesta_${(proyecto.nombre || 'Mueble').replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(nombreArchivo);
};

/**
 * Exporta el PDF completo: boceto + despiece + plano de corte + presupuesto.
 */
export const generarPDF = async ({ proyecto, plano, costos, herrajesSel, herrajesLista, nombreNegocio = 'ModuladorJL' }) => {
  const doc = new jsPDF();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;
  let y = 20;

  const salto = (necesario = 20) => {
    if (y + necesario > pageH - 15) {
      doc.addPage();
      y = 20;
    }
  };

  // ===== ENCABEZADO =====
  doc.setFontSize(22);
  doc.setFont(undefined, 'bold');
  doc.text(nombreNegocio, margin, y);
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.text(`Presupuesto — ${new Date().toLocaleDateString('es-CO')}`, pageW - margin, y, { align: 'right' });
  y += 10;
  doc.setDrawColor(180);
  doc.line(margin, y, pageW - margin, y);
  y += 8;

  // ===== DATOS DEL PROYECTO =====
  doc.setFontSize(14);
  doc.setFont(undefined, 'bold');
  doc.text(proyecto.nombre || 'Proyecto', margin, y);
  y += 7;
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  if (proyecto.tipo_mueble) { doc.text(`Tipo: ${proyecto.tipo_mueble}`, margin, y); y += 5; }
  if (proyecto.ancho_cm) {
    doc.text(`Dimensiones generales: ${proyecto.ancho_cm} × ${proyecto.alto_cm} × ${proyecto.profundidad_cm} cm`, margin, y);
    y += 5;
  }
  y += 3;

  // ===== BOCETO =====
  if (proyecto.boceto_filename) {
    const img = await cargarImagen(`/api/uploads/${proyecto.boceto_filename}`);
    if (img) {
      const maxW = 80;
      const maxH = 70;
      const ratio = Math.min(maxW / img.w, maxH / img.h);
      const w = img.w * ratio;
      const h = img.h * ratio;
      salto(h + 12);
      doc.setFont(undefined, 'bold');
      doc.text('Diseño original (boceto)', margin, y);
      y += 4;
      doc.addImage(img.dataURL, 'JPEG', margin, y, w, h);
      y += h + 8;
    }
  }

  // ===== RENDER (IA) =====
  if (proyecto.render_filename) {
    const render = await cargarImagen(`/api/uploads/${proyecto.render_filename}`);
    if (render) {
      const maxW = 110;
      const maxH = 90;
      const ratio = Math.min(maxW / render.w, maxH / render.h);
      const w = render.w * ratio;
      const h = render.h * ratio;
      salto(h + 12);
      doc.setFont(undefined, 'bold');
      doc.setFontSize(10);
      doc.text('Diseño propuesto (render)', margin, y);
      y += 4;
      doc.addImage(render.dataURL, 'JPEG', margin, y, w, h);
      y += h + 8;
    }
  }

  // ===== DESPIECE =====
  salto(30);
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('Despiece', margin, y);
  y += 6;
  doc.setFontSize(9);
  doc.setFont(undefined, 'bold');
  doc.text('Pieza', margin, y);
  doc.text('Medidas (mm)', margin + 62, y);
  doc.text('Esp.', margin + 100, y);
  doc.text('Cant.', margin + 116, y);
  doc.text('Veta', margin + 134, y);
  doc.text('Canto', margin + 158, y);
  y += 2;
  doc.line(margin, y, pageW - margin, y);
  y += 4;
  doc.setFont(undefined, 'normal');
  const etiquetaCanto = (p) => {
    if (!p.canto || p.canto === 'sin') return '—';
    const lados = p.canto_lados || 0;
    return `${p.canto}${lados ? ` ×${lados}` : ''}`;
  };
  (proyecto.piezas || []).forEach(p => {
    salto(6);
    doc.text(String(p.etiqueta || ''), margin, y);
    doc.text(`${p.ancho_mm} × ${p.alto_mm}`, margin + 62, y);
    doc.text(`${p.espesor_mm}mm`, margin + 100, y);
    doc.text(String(p.cantidad), margin + 116, y);
    doc.text(String(p.veta || 'vertical'), margin + 134, y);
    doc.text(etiquetaCanto(p), margin + 158, y);
    y += 5;
  });
  y += 4;

  // ===== PLANO DE CORTE =====
  if (plano?.laminas?.length) {
    salto(20);
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text(`Plano de corte — ${costos.total_laminas} lámina(s), desperdicio ${plano.desperdicio_pct}%`, margin, y);
    y += 6;

    for (const lam of plano.laminas) {
      doc.setFontSize(10);
      doc.setFont(undefined, 'bold');
      salto(10);
      doc.text(`${lam.marca} ${lam.nombre} (${lam.ancho_mm}×${lam.alto_mm}×${lam.espesor_mm}mm) — ${lam.cantidad} und`, margin, y);
      y += 5;

      for (let hi = 0; hi < lam.hojas.length; hi++) {
        const hoja = lam.hojas[hi];
        // Escalar hoja para que quepa: máx 85mm de ancho en el PDF
        const esc = Math.min(85 / lam.ancho_mm, 95 / lam.alto_mm);
        const w = lam.ancho_mm * esc;
        const h = lam.alto_mm * esc;
        salto(h + 14);

        doc.setFontSize(8);
        doc.setFont(undefined, 'normal');
        doc.text(`Hoja ${hi + 1} — desperdicio ${hoja.desperdicio_pct}%`, margin, y);
        y += 3;

        // Borde de la lámina
        doc.setDrawColor(60);
        doc.setFillColor(243, 244, 246);
        doc.rect(margin, y, w, h, 'FD');

        // Piezas
        const colorMap = {};
        let ci = 0;
        hoja.piezas.forEach(p => {
          if (!colorMap[p.etiqueta]) { colorMap[p.etiqueta] = COLORES[ci % COLORES.length]; ci++; }
          const hex = colorMap[p.etiqueta];
          doc.setFillColor(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));
          doc.setDrawColor(55);
          doc.rect(margin + p.x * esc, y + p.y * esc, p.w * esc, p.h * esc, 'FD');
          if (p.w * esc > 18 && p.h * esc > 6) {
            doc.setFontSize(5.5);
            doc.setTextColor(30);
            doc.text(
              `${p.etiqueta} ${p.w}×${p.h}`,
              margin + p.x * esc + (p.w * esc) / 2,
              y + p.y * esc + (p.h * esc) / 2 + 1,
              { align: 'center', maxWidth: p.w * esc - 2 }
            );
          }
        });
        doc.setTextColor(0);
        y += h + 6;
      }
    }
  }

  // ===== HERRAJES =====
  const herrajesUsados = Object.entries(herrajesSel || {}).filter(([, c]) => c > 0);
  if (herrajesUsados.length > 0) {
    salto(20);
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('Herrajes', margin, y);
    y += 6;
    doc.setFontSize(9);
    doc.setFont(undefined, 'normal');
    herrajesUsados.forEach(([id, cantidad]) => {
      const h = (herrajesLista || []).find(x => x.id === parseInt(id));
      if (h) {
        salto(6);
        doc.text(`${h.nombre} × ${cantidad}`, margin, y);
        doc.text(peso(parseFloat(h.precio_unitario) * cantidad), pageW - margin, y, { align: 'right' });
        y += 5;
      }
    });
    y += 3;
  }

  // ===== PRESUPUESTO =====
  salto(50);
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('Presupuesto', margin, y);
  y += 7;
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');

  // Nota: el porcentaje de mano de obra NO se muestra en el PDF, solo el valor.
  const filas = [
    [`Láminas (${costos.total_laminas} und)`, peso(costos.costo_laminas)],
    ['Herrajes', peso(costos.costo_herrajes)],
    ['Subtotal materiales', peso(costos.subtotal)],
    ['Mano de obra', peso(costos.mano_obra_valor)]
  ];

  filas.forEach(([label, valor]) => {
    doc.text(label, margin, y);
    doc.text(valor, pageW - margin, y, { align: 'right' });
    y += 6;
  });

  doc.setDrawColor(60);
  doc.line(margin, y, pageW - margin, y);
  y += 7;
  doc.setFontSize(14);
  doc.setFont(undefined, 'bold');
  doc.text('TOTAL:', margin, y);
  doc.setTextColor(0, 102, 204);
  doc.text(peso(costos.total), pageW - margin, y, { align: 'right' });
  doc.setTextColor(0);

  // ===== FOOTER =====
  doc.setFontSize(8);
  doc.setFont(undefined, 'normal');
  doc.text(`${nombreNegocio} — Generado ${new Date().toLocaleString('es-CO')}`, margin, pageH - 8);

  const nombreArchivo = `Presupuesto_${(proyecto.nombre || 'Mueble').replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(nombreArchivo);
};
