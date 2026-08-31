import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import PlanoCorte from '../components/PlanoCorte';
import { proyectosService } from '../services/proyectosService';
import { laminasService } from '../services/laminasService';
import { herrajesService } from '../services/herrajesService';
import { configService } from '../services/configService';
import { digitalizarService } from '../services/digitalizarService';
import { generarPDF, generarPropuestaCliente } from '../services/pdfService';
import { optimizarCorte } from '../utils/optimizador';
import { calcularCostos } from '../utils/calculadores';
import { formatearPeso } from '../utils/formateo';

const PASOS = ['Boceto', 'Colores', 'Precios', 'Piezas', 'Plano', 'Herrajes', 'Resumen'];

const PROYECTO_VACIO = {
  nombre: '',
  descripcion: '',
  boceto_filename: null,
  render_filename: null,
  renders: [],
  tipo_mueble: 'closet',
  ancho_cm: '',
  alto_cm: '',
  profundidad_cm: 60,
  piezas: [],
  laminas_sel: [],
  plano: null,
  herrajes: {},
  transporte: 0,
  extras: [],
  mano_obra_porcentaje: 30
};

export default function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [paso, setPaso] = useState(0);
  const [maxPaso, setMaxPaso] = useState(0); // último paso desbloqueado
  const [proyecto, setProyecto] = useState(PROYECTO_VACIO);
  const [laminas, setLaminas] = useState([]);
  const [herrajesLista, setHerrajesLista] = useState([]);
  const [config, setConfig] = useState({});
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [generandoRender, setGenerandoRender] = useState(false);
  const [ajustesRender, setAjustesRender] = useState('');

  useEffect(() => { cargarDatos(); }, [id]);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const [laminasData, herrajesData, configData] = await Promise.all([
        laminasService.obtenerTodas(),
        herrajesService.obtenerTodos(),
        configService.obtener()
      ]);
      setLaminas(laminasData);
      setHerrajesLista(herrajesData);
      setConfig(configData.valores);

      if (id) {
        const data = await proyectosService.obtenerPorId(id);
        const piezas = typeof data.piezas === 'string' ? JSON.parse(data.piezas) : (data.piezas || []);
        const plano = typeof data.plano === 'string' ? JSON.parse(data.plano) : data.plano;
        const herrajes = typeof data.herrajes === 'string' ? JSON.parse(data.herrajes) : (data.herrajes || {});
        const extras = typeof data.extras === 'string' ? JSON.parse(data.extras) : (data.extras || []);
        const renders = typeof data.renders === 'string' ? JSON.parse(data.renders) : (data.renders || []);
        setProyecto({
          ...PROYECTO_VACIO,
          ...data,
          piezas,
          plano,
          herrajes,
          extras: extras || [],
          renders: renders || [],
          transporte: parseFloat(data.transporte) || 0,
          laminas_sel: [...new Set(piezas.map(p => p.lamina_id).filter(Boolean))],
          mano_obra_porcentaje: parseInt(data.mano_obra_porcentaje) || parseInt(configData.valores.mano_obra_porcentaje) || 30
        });
        // Proyecto guardado: todos los pasos quedan desbloqueados para ajustar
        setMaxPaso(PASOS.length - 1);
        setPaso(PASOS.length - 1);
      } else {
        setProyecto({
          ...PROYECTO_VACIO,
          mano_obra_porcentaje: parseInt(configData.valores.mano_obra_porcentaje) || 30
        });
        setPaso(0);
        setMaxPaso(0);
      }
    } catch {
      toast.error('Error cargando datos');
    }
    setCargando(false);
  };

  const set = (campo, valor) => setProyecto(prev => ({ ...prev, [campo]: valor }));

  /**
   * Empareja los herrajes que la IA leyó en la imagen con el catálogo.
   * Los que no existan se crean con precio 0 (el usuario define el precio en el paso 6).
   */
  const procesarHerrajesIA = async (herrajesIA, catalogo) => {
    if (!herrajesIA?.length) return { seleccion: {}, creados: 0, emparejados: 0 };

    const norm = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const seleccion = {};
    let creados = 0, emparejados = 0;
    let lista = catalogo;

    for (const item of herrajesIA) {
      const palabras = norm(item.nombre).split(/\s+/).filter(w => w.length > 2);
      // Mejor coincidencia: el herraje del catálogo que comparta más palabras
      let mejor = null, mejorScore = 0;
      for (const h of lista) {
        const nh = norm(h.nombre);
        const score = palabras.filter(w => nh.includes(w)).length;
        if (score > mejorScore) { mejor = h; mejorScore = score; }
      }

      if (mejor && mejorScore > 0) {
        seleccion[mejor.id] = (seleccion[mejor.id] || 0) + (parseInt(item.cantidad) || 1);
        emparejados++;
      } else {
        try {
          const creado = await herrajesService.crear({
            nombre: item.nombre,
            tipo: 'otro',
            precio_unitario: 0,
            unidad: 'unidad',
            descripcion: 'Agregado por IA desde el boceto — definir precio'
          });
          lista = [...lista, creado];
          seleccion[creado.id] = parseInt(item.cantidad) || 1;
          creados++;
        } catch { /* si falla, se omite */ }
      }
    }

    setHerrajesLista(lista);
    return { seleccion, creados, emparejados };
  };

  // ============ PASO 1: BOCETO ============
  const handleArchivoBoceto = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    if (!proyecto.nombre) {
      toast.error('Primero dale un nombre al mueble');
      e.target.value = '';
      return;
    }

    setProcesando(true);
    const toastId = toast.loading('Digitalizando boceto con IA...');
    try {
      const data = await digitalizarService.digitalizar(archivo);
      set('boceto_filename', data.boceto_filename);

      if (data.ia && data.resultado) {
        const r = data.resultado;

        // Herrajes leídos en la imagen → emparejar con catálogo / crear nuevos
        const { seleccion, creados, emparejados } = await procesarHerrajesIA(r.herrajes, herrajesLista);

        setProyecto(prev => ({
          ...prev,
          boceto_filename: data.boceto_filename,
          tipo_mueble: r.tipo_mueble || prev.tipo_mueble,
          descripcion: r.descripcion || '',
          ancho_cm: r.ancho_cm || prev.ancho_cm,
          alto_cm: r.alto_cm || prev.alto_cm,
          profundidad_cm: r.profundidad_cm || prev.profundidad_cm,
          piezas: (r.piezas || []).map(p => ({ ...p, lamina_id: null })),
          herrajes: Object.keys(seleccion).length > 0 ? { ...prev.herrajes, ...seleccion } : prev.herrajes
        }));

        let msg = `Boceto digitalizado: ${r.tipo_mueble} con ${r.piezas?.length || 0} piezas`;
        if (emparejados + creados > 0) {
          msg += ` y ${emparejados + creados} herraje(s)`;
          if (creados > 0) msg += ` (${creados} nuevo(s) — define su precio en el paso 6)`;
        }
        toast.success(msg, { id: toastId, duration: 6000 });
      } else {
        toast(data.mensaje || 'IA no disponible: usa la plantilla con las dimensiones', { id: toastId, icon: 'ℹ️' });
      }
    } catch {
      toast.error('Error digitalizando el boceto', { id: toastId });
    }
    setProcesando(false);
  };

  const handlePlantilla = async () => {
    if (!proyecto.ancho_cm || !proyecto.alto_cm || !proyecto.profundidad_cm) {
      toast.error('Ingresa las dimensiones del mueble');
      return;
    }
    setProcesando(true);
    try {
      const data = await digitalizarService.plantilla(proyecto);
      set('piezas', data.piezas.map(p => ({ ...p, lamina_id: null })));
      toast.success(`Despiece generado: ${data.piezas.length} piezas`);
    } catch {
      toast.error('Error generando despiece');
    }
    setProcesando(false);
  };

  // ============ PASO 2: COLORES ============
  const toggleLamina = (laminaId) => {
    setProyecto(prev => {
      const sel = prev.laminas_sel.includes(laminaId)
        ? prev.laminas_sel.filter(x => x !== laminaId)
        : [...prev.laminas_sel, laminaId];
      return { ...prev, laminas_sel: sel };
    });
  };

  const asignarLaminasAPiezas = () => {
    // Asigna automáticamente: piezas delgadas (fondo) → lámina delgada si existe;
    // el resto → lámina principal. El espesor de cada pieza SIGUE al de su lámina,
    // así que al elegir una lámina de 15mm las piezas quedan en 15mm (no 18mm).
    const seleccionadas = laminas.filter(l => proyecto.laminas_sel.includes(l.id));
    const principal = seleccionadas.find(l => l.espesor_mm >= 12) || seleccionadas[0];
    const delgada = seleccionadas.find(l => l.espesor_mm < 12);

    setProyecto(prev => ({
      ...prev,
      piezas: prev.piezas.map(p => {
        // Conservar la lámina si ya estaba asignada y sigue seleccionada.
        const laminaId = p.lamina_id && prev.laminas_sel.includes(p.lamina_id)
          ? p.lamina_id
          : (p.espesor_mm < 12 && delgada ? delgada.id : (principal?.id ?? null));
        const lam = seleccionadas.find(l => l.id === laminaId);
        return {
          ...p,
          lamina_id: laminaId ?? null,
          // El espesor de la pieza adopta el de su lámina. Si no hay lámina de 4mm
          // seleccionada, el fondo también toma el espesor de la lámina principal.
          espesor_mm: lam ? lam.espesor_mm : p.espesor_mm
        };
      })
    }));
  };

  // ============ PASO 3: PRECIOS ============
  const handlePrecioLamina = async (laminaId, precio) => {
    setLaminas(prev => prev.map(l => l.id === laminaId ? { ...l, precio_lamina: precio } : l));
  };

  const guardarPrecioLamina = async (laminaId) => {
    const lam = laminas.find(l => l.id === laminaId);
    try {
      await laminasService.actualizar(laminaId, { precio_lamina: parseFloat(lam.precio_lamina) || 0 });
      toast.success('Precio actualizado');
    } catch {
      toast.error('Error guardando precio');
    }
  };

  // ============ PASO 4: PIEZAS ============
  const editarPieza = (idx, campo, valor) => {
    setProyecto(prev => ({
      ...prev,
      piezas: prev.piezas.map((p, i) => i === idx ? { ...p, [campo]: valor } : p)
    }));
  };

  const agregarPieza = () => {
    setProyecto(prev => {
      const laminaId = prev.laminas_sel[0] || null;
      const lam = laminas.find(l => l.id === laminaId);
      return {
        ...prev,
        piezas: [...prev.piezas, {
          etiqueta: `Pieza ${prev.piezas.length + 1}`,
          ancho_mm: 400, alto_mm: 600,
          espesor_mm: lam ? lam.espesor_mm : 15,
          cantidad: 1,
          veta: 'libre',
          canto: 'sin',
          canto_lados: 0,
          lamina_id: laminaId
        }]
      };
    });
  };

  const eliminarPieza = (idx) => {
    setProyecto(prev => ({ ...prev, piezas: prev.piezas.filter((_, i) => i !== idx) }));
  };

  // Marca TODAS las piezas como veta "libre" (sin obligarlas a una orientación fija).
  const marcarTodasLibres = () => {
    if (proyecto.piezas.length === 0) return;
    setProyecto(prev => ({
      ...prev,
      piezas: prev.piezas.map(p => ({ ...p, veta: 'libre' }))
    }));
    toast.success('Todas las piezas quedaron libres de veta');
  };

  // ============ PASO 5: OPTIMIZAR ============
  const handleOptimizar = () => {
    const sinLamina = proyecto.piezas.filter(p => !p.lamina_id);
    if (sinLamina.length > 0) {
      toast.error(`${sinLamina.length} pieza(s) sin lámina asignada`);
      return;
    }
    const plano = optimizarCorte(proyecto.piezas, laminas, {
      kerf_mm: config.kerf_mm,
      refilo_mm: config.refilo_mm
    });
    set('plano', plano);
    if (plano.errores.length > 0) {
      toast.error(`Optimizado con ${plano.errores.length} advertencia(s)`);
    } else {
      toast.success(`${plano.laminas.reduce((s, l) => s + l.cantidad, 0)} lámina(s), desperdicio ${plano.desperdicio_pct}%`);
    }
  };

  // ============ PASO 6: HERRAJES ============
  const handleHerraje = (herrajeId, cantidad) => {
    setProyecto(prev => ({
      ...prev,
      herrajes: { ...prev.herrajes, [herrajeId]: parseInt(cantidad) || 0 }
    }));
  };

  // ===== EXTRAS (mesón, etc.) =====
  const agregarExtra = () => {
    setProyecto(prev => ({ ...prev, extras: [...(prev.extras || []), { descripcion: '', valor: '' }] }));
  };
  const editarExtra = (idx, campo, valor) => {
    setProyecto(prev => ({ ...prev, extras: prev.extras.map((e, i) => i === idx ? { ...e, [campo]: valor } : e) }));
  };
  const eliminarExtra = (idx) => {
    setProyecto(prev => ({ ...prev, extras: prev.extras.filter((_, i) => i !== idx) }));
  };

  const [nuevoHerraje, setNuevoHerraje] = useState({ nombre: '', precio_unitario: '', unidad: 'unidad' });
  const agregarHerrajeCustom = async () => {
    if (!nuevoHerraje.nombre || !nuevoHerraje.precio_unitario) {
      toast.error('Nombre y precio requeridos');
      return;
    }
    try {
      const creado = await herrajesService.crear(nuevoHerraje);
      setHerrajesLista(prev => [...prev, creado]);
      setNuevoHerraje({ nombre: '', precio_unitario: '', unidad: 'unidad' });
      toast.success('Herraje agregado');
    } catch {
      toast.error('Error agregando herraje');
    }
  };

  const editarPrecioHerraje = async (herrajeId, precio) => {
    setHerrajesLista(prev => prev.map(h => h.id === herrajeId ? { ...h, precio_unitario: precio } : h));
  };

  const guardarPrecioHerraje = async (herrajeId) => {
    const h = herrajesLista.find(x => x.id === herrajeId);
    try {
      await herrajesService.actualizar(herrajeId, { precio_unitario: parseFloat(h.precio_unitario) || 0 });
      toast.success('Precio actualizado');
    } catch {
      toast.error('Error guardando precio');
    }
  };

  // ============ COSTOS + GUARDAR + PDF ============
  const costos = calcularCostos({
    plano: proyecto.plano,
    piezas: proyecto.piezas,
    herrajesSel: proyecto.herrajes,
    herrajesLista,
    laminasCatalogo: laminas,
    transporte: proyecto.transporte,
    extras: proyecto.extras,
    precioCantoRigido: config.precio_canto_rigido,
    precioCantoFlexible: config.precio_canto_flexible,
    mano_obra_porcentaje: parseFloat(proyecto.mano_obra_porcentaje) || 0
  });

  const handleGuardar = async () => {
    if (!proyecto.nombre) { toast.error('El proyecto necesita un nombre'); return; }
    setGuardando(true);
    try {
      const payload = { ...proyecto };
      if (proyecto.id) {
        await proyectosService.actualizar(proyecto.id, payload);
        toast.success('Proyecto actualizado');
      } else {
        const nuevo = await proyectosService.crear(payload);
        set('id', nuevo.id);
        toast.success('Proyecto guardado');
        navigate(`/proyecto/${nuevo.id}`, { replace: true });
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Error al guardar');
    }
    setGuardando(false);
  };

  const MAX_RENDERS = 3; // 1 generación inicial + 2 regeneraciones

  const handleRender = async () => {
    const yaHechos = (proyecto.renders || []).length;
    if (yaHechos >= MAX_RENDERS) {
      toast('Alcanzaste el máximo: 1 generación inicial + 2 regeneraciones', { icon: 'ℹ️' });
      return;
    }
    const esRegeneracion = yaHechos > 0;
    const laminaPrincipal = laminasSeleccionadas.find(l => l.espesor_mm >= 12) || laminasSeleccionadas[0];
    const toastId = toast.loading(`${esRegeneracion ? 'Regenerando' : 'Generando'} render con IA (puede tardar ~20s)...`);
    setGenerandoRender(true);
    try {
      const data = await digitalizarService.render({
        boceto_filename: proyecto.boceto_filename,
        tipo_mueble: proyecto.tipo_mueble,
        descripcion: proyecto.descripcion,
        ancho_cm: proyecto.ancho_cm,
        alto_cm: proyecto.alto_cm,
        profundidad_cm: proyecto.profundidad_cm,
        material: laminaPrincipal
          ? { nombre: `${laminaPrincipal.marca} ${laminaPrincipal.nombre}`, color_hex: laminaPrincipal.color_hex }
          : null,
        piezas: proyecto.piezas,
        ajustes: esRegeneracion ? ajustesRender : ''
      });
      if (data.ia && data.render_filename) {
        setProyecto(prev => ({
          ...prev,
          renders: [...(prev.renders || []), data.render_filename],
          render_filename: data.render_filename // la más reciente queda seleccionada por defecto
        }));
        setAjustesRender('');
        toast.success(esRegeneracion ? 'Nueva versión generada' : 'Render generado', { id: toastId });
      } else {
        toast(data.mensaje || 'No se pudo generar el render', { id: toastId, icon: 'ℹ️' });
      }
    } catch {
      toast.error('Error generando el render', { id: toastId });
    }
    setGenerandoRender(false);
  };

  const seleccionarRender = (filename) => set('render_filename', filename);

  const marcaConfig = () => ({
    nombre: config.nombre_negocio || 'ModuladorJL',
    direccion: config.marca_direccion || '',
    telefono: config.marca_telefono || '',
    logo_filename: config.marca_logo_filename || ''
  });

  const handlePropuestaCliente = async () => {
    const toastId = toast.loading('Generando propuesta...');
    try {
      await generarPropuestaCliente({
        proyecto,
        plano: proyecto.plano,
        costos,
        herrajesSel: proyecto.herrajes,
        herrajesLista,
        marca: marcaConfig()
      });
      toast.success('Propuesta descargada', { id: toastId });
    } catch {
      toast.error('Error generando la propuesta', { id: toastId });
    }
  };

  const handlePDF = async () => {
    if (!proyecto.plano) { toast.error('Primero optimiza el corte (paso 5)'); return; }
    const toastId = toast.loading('Generando PDF...');
    try {
      await generarPDF({
        proyecto,
        plano: proyecto.plano,
        costos,
        herrajesSel: proyecto.herrajes,
        herrajesLista,
        marca: marcaConfig()
      });
      toast.success('PDF descargado', { id: toastId });
    } catch {
      toast.error('Error generando PDF', { id: toastId });
    }
  };

  // Validación para avanzar de paso
  const puedeAvanzar = () => {
    switch (paso) {
      case 0: return proyecto.nombre && proyecto.piezas.length > 0;
      case 1: return proyecto.laminas_sel.length > 0;
      case 3: return proyecto.piezas.length > 0 && proyecto.piezas.every(p => p.lamina_id);
      case 4: return Boolean(proyecto.plano);
      default: return true;
    }
  };

  const avanzar = () => {
    if (paso === 1) asignarLaminasAPiezas();
    setPaso(p => {
      const siguiente = Math.min(p + 1, PASOS.length - 1);
      setMaxPaso(m => Math.max(m, siguiente));
      return siguiente;
    });
  };

  if (cargando) return <div className="p-8">Cargando...</div>;

  const laminasSeleccionadas = laminas.filter(l => proyecto.laminas_sel.includes(l.id));

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Barra de pasos */}
        <div className="flex flex-wrap items-center gap-1 mb-8">
          {PASOS.map((nombre, i) => (
            <button
              key={i}
              onClick={() => i <= maxPaso && setPaso(i)}
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                i === paso ? 'bg-blue-600 text-white' :
                i <= maxPaso ? 'bg-blue-100 text-blue-700 cursor-pointer' :
                'bg-gray-200 text-gray-400'
              }`}
            >
              {i + 1}. {nombre}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">

          {/* ============ PASO 1: BOCETO ============ */}
          {paso === 0 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold">1. Nombra el mueble y sube tu boceto</h2>
              <div>
                <label className="block text-sm font-semibold mb-2">Nombre del Mueble</label>
                <input
                  type="text"
                  value={proyecto.nombre}
                  onChange={(e) => set('nombre', e.target.value)}
                  placeholder="Ej: Clóset Habitación Principal"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {/* Subir foto */}
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <p className="font-semibold mb-2">📷 Boceto a mano alzada</p>
                  <p className="text-sm text-gray-500 mb-4">
                    Sube una foto o toma una con la cámara. La IA lo digitaliza y genera el despiece.
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleArchivoBoceto}
                    disabled={procesando}
                    className="block mx-auto text-sm"
                  />
                  {proyecto.boceto_filename && (
                    <img
                      src={`/api/uploads/${proyecto.boceto_filename}`}
                      alt="Boceto"
                      className="mt-4 max-h-48 mx-auto rounded-lg border"
                    />
                  )}
                </div>

                {/* Plantilla manual */}
                <div className="border rounded-lg p-6">
                  <p className="font-semibold mb-2">📐 O genera con plantilla</p>
                  <p className="text-sm text-gray-500 mb-4">
                    Sin foto: elige el tipo de mueble y sus dimensiones generales.
                  </p>
                  <div className="space-y-3">
                    <select
                      value={proyecto.tipo_mueble}
                      onChange={(e) => set('tipo_mueble', e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    >
                      <option value="closet">Clóset / Armario</option>
                      <option value="cocina">Módulo de cocina / Alacena</option>
                      <option value="escritorio">Escritorio / Mesa</option>
                      <option value="biblioteca">Biblioteca / Estantería</option>
                      <option value="cajonera">Cajonera</option>
                      <option value="otro">Otro (módulo genérico)</option>
                    </select>
                    <div className="grid grid-cols-3 gap-2">
                      <input type="number" placeholder="Ancho cm" value={proyecto.ancho_cm}
                        onChange={(e) => set('ancho_cm', parseFloat(e.target.value) || '')}
                        className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                      <input type="number" placeholder="Alto cm" value={proyecto.alto_cm}
                        onChange={(e) => set('alto_cm', parseFloat(e.target.value) || '')}
                        className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                      <input type="number" placeholder="Prof. cm" value={proyecto.profundidad_cm}
                        onChange={(e) => set('profundidad_cm', parseFloat(e.target.value) || '')}
                        className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                    </div>
                    <button
                      onClick={handlePlantilla}
                      disabled={procesando}
                      className="w-full bg-gray-800 text-white py-2 rounded-lg font-semibold hover:bg-gray-700 disabled:opacity-50"
                    >
                      Generar despiece
                    </button>
                  </div>
                </div>
              </div>

              {proyecto.piezas.length > 0 && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-sm text-green-800">
                  ✅ Despiece listo: <b>{proyecto.piezas.length} tipos de pieza</b>
                  {proyecto.tipo_mueble && <> · Tipo: <b>{proyecto.tipo_mueble}</b></>}
                  {proyecto.descripcion && <> · {proyecto.descripcion}</>}
                </div>
              )}
            </div>
          )}

          {/* ============ PASO 2: COLORES ============ */}
          {paso === 1 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold">2. Elige los colores de lámina</h2>
              <p className="text-sm text-gray-500">
                Selecciona una o dos láminas (ej: color principal + color puertas). Incluye una de 4mm si el mueble lleva fondo.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {laminas.map(l => (
                  <button
                    key={l.id}
                    onClick={() => toggleLamina(l.id)}
                    className={`text-left rounded-lg border-2 overflow-hidden transition ${
                      proyecto.laminas_sel.includes(l.id) ? 'border-blue-600 ring-2 ring-blue-200' : 'border-gray-200 hover:border-gray-400'
                    }`}
                  >
                    <div
                      className="h-20 w-full"
                      style={{
                        backgroundColor: l.color_hex || '#ddd',
                        backgroundImage: l.textura === 'madera'
                          ? 'repeating-linear-gradient(90deg, rgba(0,0,0,0.06) 0 2px, transparent 2px 9px)'
                          : 'none'
                      }}
                    />
                    <div className="p-2">
                      <p className="font-semibold text-sm">{l.marca} {l.nombre}</p>
                      <p className="text-xs text-gray-500">
                        {l.ancho_mm}×{l.alto_mm}mm · {l.espesor_mm}mm
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ============ PASO 3: PRECIOS ============ */}
          {paso === 2 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold">3. Confirma marca y precios de las láminas</h2>
              <p className="text-sm text-gray-500">
                Estos precios se guardan en el catálogo y quedan como base para próximos proyectos.
              </p>
              <div className="space-y-3">
                {laminasSeleccionadas.map(l => (
                  <div key={l.id} className="flex items-center gap-4 border rounded-lg p-4">
                    <span className="w-10 h-10 rounded border" style={{ backgroundColor: l.color_hex || '#ddd' }} />
                    <div className="flex-1">
                      <p className="font-semibold">{l.marca} {l.nombre}</p>
                      <p className="text-xs text-gray-500">{l.ancho_mm}×{l.alto_mm}×{l.espesor_mm}mm</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600">$</span>
                      <input
                        type="number"
                        value={l.precio_lamina}
                        onChange={(e) => handlePrecioLamina(l.id, e.target.value)}
                        onBlur={() => guardarPrecioLamina(l.id)}
                        className="w-32 border border-gray-300 rounded-lg px-3 py-2 text-right"
                      />
                      <span className="text-sm text-gray-500">/lámina</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============ PASO 4: PIEZAS ============ */}
          {paso === 3 && (
            <div className="space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h2 className="text-2xl font-bold">4. Revisa y ajusta las piezas</h2>
                <div className="flex flex-wrap gap-2">
                  <button onClick={marcarTodasLibres} className="bg-amber-500 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-amber-600">
                    ⟳ Todas libres de veta
                  </button>
                  <button onClick={agregarPieza} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700">
                    + Agregar pieza
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-gray-600">
                      <th className="py-2 pr-2">Etiqueta</th>
                      <th className="py-2 pr-2">Ancho mm</th>
                      <th className="py-2 pr-2">Alto mm</th>
                      <th className="py-2 pr-2">Grosor</th>
                      <th className="py-2 pr-2">Cant.</th>
                      <th className="py-2 pr-2">Veta</th>
                      <th className="py-2 pr-2">Canto</th>
                      <th className="py-2 pr-2">Lados</th>
                      <th className="py-2 pr-2">Notas canto</th>
                      <th className="py-2 pr-2">Lámina</th>
                      <th className="py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {proyecto.piezas.map((p, idx) => (
                      <tr key={idx} className="border-b">
                        <td className="py-2 pr-2">
                          <input type="text" value={p.etiqueta}
                            onChange={(e) => editarPieza(idx, 'etiqueta', e.target.value)}
                            className="w-32 border border-gray-300 rounded px-2 py-1" />
                        </td>
                        <td className="py-2 pr-2">
                          <input type="number" value={p.ancho_mm}
                            onChange={(e) => editarPieza(idx, 'ancho_mm', parseInt(e.target.value) || 0)}
                            className="w-20 border border-gray-300 rounded px-2 py-1" />
                        </td>
                        <td className="py-2 pr-2">
                          <input type="number" value={p.alto_mm}
                            onChange={(e) => editarPieza(idx, 'alto_mm', parseInt(e.target.value) || 0)}
                            className="w-20 border border-gray-300 rounded px-2 py-1" />
                        </td>
                        <td className="py-2 pr-2">
                          <select value={p.espesor_mm}
                            onChange={(e) => editarPieza(idx, 'espesor_mm', parseInt(e.target.value))}
                            className="border border-gray-300 rounded px-2 py-1">
                            {[...new Set([4, 9, 15, 18, 25, p.espesor_mm])]
                              .filter(Boolean)
                              .sort((a, b) => a - b)
                              .map(e => <option key={e} value={e}>{e}mm</option>)}
                          </select>
                        </td>
                        <td className="py-2 pr-2">
                          <input type="number" min="1" value={p.cantidad}
                            onChange={(e) => editarPieza(idx, 'cantidad', parseInt(e.target.value) || 1)}
                            className="w-16 border border-gray-300 rounded px-2 py-1" />
                        </td>
                        <td className="py-2 pr-2">
                          <select value={p.veta}
                            onChange={(e) => editarPieza(idx, 'veta', e.target.value)}
                            className="border border-gray-300 rounded px-2 py-1">
                            <option value="vertical">Vertical ↕</option>
                            <option value="horizontal">Horizontal ↔</option>
                            <option value="libre">Libre ⟳</option>
                          </select>
                        </td>
                        <td className="py-2 pr-2">
                          <select value={p.canto || 'sin'}
                            onChange={(e) => {
                              const canto = e.target.value;
                              editarPieza(idx, 'canto', canto);
                              // Al pasar a "sin canto" los lados quedan en 0;
                              // al activar un canto sin lados, sugerir 1.
                              if (canto === 'sin') editarPieza(idx, 'canto_lados', 0);
                              else if (!p.canto_lados) editarPieza(idx, 'canto_lados', 1);
                            }}
                            className="border border-gray-300 rounded px-2 py-1">
                            <option value="sin">Sin canto</option>
                            <option value="R">R - Rígido</option>
                            <option value="F">F - Flexible</option>
                          </select>
                        </td>
                        <td className="py-2 pr-2">
                          <input type="number" min="0" max="4"
                            value={p.canto === 'sin' || !p.canto ? 0 : (p.canto_lados ?? 0)}
                            disabled={!p.canto || p.canto === 'sin'}
                            onChange={(e) => editarPieza(idx, 'canto_lados', Math.max(0, Math.min(4, parseInt(e.target.value) || 0)))}
                            className="w-14 border border-gray-300 rounded px-2 py-1 disabled:bg-gray-100 disabled:text-gray-400" />
                        </td>
                        <td className="py-2 pr-2">
                          {(p.canto === 'R' || p.canto === 'F') ? (
                            <input type="text" value={p.canto_notas || ''}
                              placeholder="Ej: lado visible"
                              onChange={(e) => editarPieza(idx, 'canto_notas', e.target.value)}
                              className="w-32 border border-gray-300 rounded px-2 py-1" />
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                        <td className="py-2 pr-2">
                          <select value={p.lamina_id || ''}
                            onChange={(e) => editarPieza(idx, 'lamina_id', parseInt(e.target.value) || null)}
                            className={`border rounded px-2 py-1 ${!p.lamina_id ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}>
                            <option value="">-- Asignar --</option>
                            {laminasSeleccionadas.map(l => (
                              <option key={l.id} value={l.id}>{l.marca} {l.nombre} ({l.espesor_mm}mm)</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2">
                          <button onClick={() => eliminarPieza(idx)} className="text-red-500 hover:text-red-700">✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-gray-500">
                Veta: dirección del grano de la madera en la pieza. "Libre" permite rotar la pieza para aprovechar mejor la lámina (ideal en fondos y colores sólidos).
              </p>
            </div>
          )}

          {/* ============ PASO 5: PLANO ============ */}
          {paso === 4 && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">5. Plano de corte optimizado</h2>
                <button
                  onClick={handleOptimizar}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700"
                >
                  {proyecto.plano ? 'Re-optimizar' : 'Optimizar'}
                </button>
              </div>
              <PlanoCorte plano={proyecto.plano} />
            </div>
          )}

          {/* ============ PASO 6: HERRAJES ============ */}
          {paso === 5 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold">6. Herrajes y extras</h2>
              <h3 className="font-semibold text-gray-700">Herrajes</h3>
              <div className="space-y-2">
                {herrajesLista.map(h => (
                  <div key={h.id} className="flex items-center gap-3 border-b py-2">
                    <div className="flex-1">
                      <p className="font-medium text-sm">{h.nombre}</p>
                      <p className="text-xs text-gray-500">{h.descripcion}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-gray-500">$</span>
                      <input
                        type="number"
                        value={h.precio_unitario}
                        onChange={(e) => editarPrecioHerraje(h.id, e.target.value)}
                        onBlur={() => guardarPrecioHerraje(h.id)}
                        className="w-24 border border-gray-300 rounded px-2 py-1 text-right text-sm"
                      />
                      <span className="text-xs text-gray-500 w-12">/{h.unidad}</span>
                    </div>
                    <input
                      type="number"
                      min="0"
                      value={proyecto.herrajes[h.id] || 0}
                      onChange={(e) => handleHerraje(h.id, e.target.value)}
                      className="w-16 border border-gray-300 rounded px-2 py-1 text-center"
                    />
                  </div>
                ))}
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="font-semibold text-sm mb-3">+ Agregar herraje personalizado</p>
                <div className="flex flex-wrap gap-2">
                  <input type="text" placeholder="Nombre" value={nuevoHerraje.nombre}
                    onChange={(e) => setNuevoHerraje(prev => ({ ...prev, nombre: e.target.value }))}
                    className="flex-1 min-w-40 border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  <input type="number" placeholder="Precio" value={nuevoHerraje.precio_unitario}
                    onChange={(e) => setNuevoHerraje(prev => ({ ...prev, precio_unitario: e.target.value }))}
                    className="w-28 border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                  <select value={nuevoHerraje.unidad}
                    onChange={(e) => setNuevoHerraje(prev => ({ ...prev, unidad: e.target.value }))}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    <option value="unidad">unidad</option>
                    <option value="par">par</option>
                    <option value="metro">metro</option>
                    <option value="caja">caja</option>
                  </select>
                  <button onClick={agregarHerrajeCustom}
                    className="bg-gray-800 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-gray-700">
                    Agregar
                  </button>
                </div>
              </div>

              {/* ===== Extras (mesón, etc.) ===== */}
              <div className="pt-4 border-t">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-gray-700">Extras</h3>
                  <button onClick={agregarExtra}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700">
                    + Agregar extra
                  </button>
                </div>
                <p className="text-xs text-gray-500 mb-3">
                  Ítems adicionales con descripción y valor (ej. en cocinas, el mesón). Se suman al presupuesto.
                </p>
                {(proyecto.extras || []).length === 0 ? (
                  <p className="text-sm text-gray-400">Sin extras.</p>
                ) : (
                  <div className="space-y-2">
                    {proyecto.extras.map((ex, idx) => (
                      <div key={idx} className="flex flex-wrap items-center gap-2">
                        <input type="text" placeholder="Descripción (ej. Mesón en granito, 2.4m)"
                          value={ex.descripcion}
                          onChange={(e) => editarExtra(idx, 'descripcion', e.target.value)}
                          className="flex-1 min-w-48 border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                        <span className="text-xs text-gray-500">$</span>
                        <input type="number" placeholder="Valor" value={ex.valor}
                          onChange={(e) => editarExtra(idx, 'valor', e.target.value)}
                          className="w-32 border border-gray-300 rounded-lg px-3 py-2 text-right text-sm" />
                        <button onClick={() => eliminarExtra(idx)} className="text-red-500 hover:text-red-700 px-2">✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============ PASO 7: RESUMEN ============ */}
          {paso === 6 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold">7. Resumen y exportar</h2>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  {proyecto.boceto_filename && (
                    <img
                      src={`/api/uploads/${proyecto.boceto_filename}`}
                      alt="Boceto"
                      className="max-h-56 rounded-lg border"
                    />
                  )}

                  {/* Render fotorrealista con IA */}
                  <div className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm">🎨 Render del mueble (IA)</p>
                      {(proyecto.renders || []).length > 0 && (
                        <span className="text-xs text-gray-400">
                          {proyecto.renders.length}/{MAX_RENDERS} generaciones
                        </span>
                      )}
                    </div>

                    {(proyecto.renders || []).length === 0 ? (
                      <>
                        <p className="text-xs text-gray-500">
                          Genera una imagen del mueble terminado a partir del boceto, las piezas y el material seleccionado. Se adjunta al PDF de la propuesta.
                        </p>
                        <button
                          onClick={handleRender}
                          disabled={generandoRender}
                          className="w-full bg-purple-600 text-white px-3 py-2 rounded-lg text-sm font-semibold hover:bg-purple-700 disabled:opacity-50"
                        >
                          {generandoRender ? 'Generando...' : 'Generar imagen'}
                        </button>
                      </>
                    ) : (
                      <>
                        {/* Galería: elegir la versión definitiva */}
                        <p className="text-xs text-gray-500">Toca una versión para elegir la definitiva (marco morado):</p>
                        <div className="grid grid-cols-3 gap-2">
                          {proyecto.renders.map((rf, i) => (
                            <button
                              key={rf}
                              onClick={() => seleccionarRender(rf)}
                              className={`relative rounded-lg overflow-hidden border-2 transition ${
                                proyecto.render_filename === rf ? 'border-purple-600 ring-2 ring-purple-200' : 'border-gray-200 hover:border-gray-400'
                              }`}
                            >
                              <img src={`/api/uploads/${rf}`} alt={`Versión ${i + 1}`} className="w-full h-24 object-cover" />
                              <span className="absolute top-1 left-1 bg-black/60 text-white text-[10px] px-1.5 rounded">
                                {i === 0 ? 'Inicial' : `Regen ${i}`}
                              </span>
                              {proyecto.render_filename === rf && (
                                <span className="absolute bottom-1 right-1 bg-purple-600 text-white text-[10px] px-1.5 rounded">✓ Definitiva</span>
                              )}
                            </button>
                          ))}
                        </div>

                        {/* Regeneración con ajustes */}
                        {proyecto.renders.length < MAX_RENDERS ? (
                          <div className="space-y-2 pt-1">
                            <textarea
                              value={ajustesRender}
                              onChange={(e) => setAjustesRender(e.target.value)}
                              placeholder="¿Qué ajustar en la nueva versión? Ej: puertas en color más claro, manijas horizontales, sin zócalo..."
                              rows={2}
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                            />
                            <button
                              onClick={handleRender}
                              disabled={generandoRender}
                              className="w-full bg-purple-600 text-white px-3 py-2 rounded-lg text-sm font-semibold hover:bg-purple-700 disabled:opacity-50"
                            >
                              {generandoRender ? 'Generando...' : `Regenerar con ajustes (${MAX_RENDERS - proyecto.renders.length} restante${MAX_RENDERS - proyecto.renders.length > 1 ? 's' : ''})`}
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs text-gray-400 pt-1">
                            Máximo alcanzado (1 inicial + 2 regeneraciones). Elige arriba la versión definitiva.
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-6 space-y-3">
                  <div className="text-sm space-y-1 pb-3 border-b">
                    <p><b>{proyecto.nombre}</b> — {proyecto.tipo_mueble}</p>
                    <p className="text-gray-500">{proyecto.piezas.length} tipos de pieza · {costos.total_laminas} lámina(s)</p>
                    {proyecto.plano && <p className="text-gray-500">Desperdicio: {proyecto.plano.desperdicio_pct}%</p>}
                  </div>

                  <div className="pb-2">
                    <label className="block text-sm font-semibold mb-2">
                      Mano de obra: {proyecto.mano_obra_porcentaje}%
                    </label>
                    <input
                      type="range" min="0" max="200" step="5"
                      value={proyecto.mano_obra_porcentaje}
                      onChange={(e) => set('mano_obra_porcentaje', parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>

                  <div className="flex justify-between text-sm">
                    <span>Láminas ({costos.total_laminas} und):</span>
                    <span className="font-semibold">{formatearPeso(costos.costo_laminas)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Herrajes:</span>
                    <span className="font-semibold">{formatearPeso(costos.costo_herrajes)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Enchape{costos.metros_canto > 0 ? ` (${costos.metros_canto} m)` : ''}:</span>
                    <span className="font-semibold">{formatearPeso(costos.costo_enchape)}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span>Transporte:</span>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-gray-500">$</span>
                      <input
                        type="number" min="0"
                        value={proyecto.transporte || 0}
                        onChange={(e) => set('transporte', parseFloat(e.target.value) || 0)}
                        className="w-28 border border-gray-300 rounded px-2 py-1 text-right"
                      />
                    </div>
                  </div>
                  {costos.costo_extras > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>Extras ({(proyecto.extras || []).filter(e => parseFloat(e.valor) > 0).length}):</span>
                      <span className="font-semibold">{formatearPeso(costos.costo_extras)}</span>
                    </div>
                  )}

                  <div className="flex justify-between border-t pt-3">
                    <span className="font-semibold">Subtotal:</span>
                    <span className="font-bold">{formatearPeso(costos.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Mano de obra {proyecto.mano_obra_porcentaje}%:</span>
                    <span className="font-semibold text-green-600">+{formatearPeso(costos.mano_obra_valor)}</span>
                  </div>
                  <div className="flex justify-between items-center bg-blue-100 rounded-lg p-3 mt-2">
                    <span className="font-bold">TOTAL:</span>
                    <span className="text-2xl font-bold text-blue-700">{formatearPeso(costos.total)}</span>
                  </div>

                  <div className="pt-3 space-y-2">
                    <button
                      onClick={handleGuardar}
                      disabled={guardando}
                      className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {guardando ? 'Guardando...' : 'Guardar Proyecto'}
                    </button>
                    <button
                      onClick={handlePropuestaCliente}
                      className="w-full bg-purple-600 text-white font-bold py-3 rounded-lg hover:bg-purple-700"
                    >
                      🧾 Propuesta para cliente (sin despiece)
                    </button>
                    <button
                      onClick={handlePDF}
                      className="w-full bg-green-600 text-white font-bold py-3 rounded-lg hover:bg-green-700"
                    >
                      📄 Ficha técnica (boceto + plano + despiece)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navegación */}
          <div className="flex justify-between mt-8 pt-6 border-t">
            <button
              onClick={() => setPaso(p => Math.max(0, p - 1))}
              disabled={paso === 0}
              className="px-6 py-2 rounded-lg font-semibold bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-40"
            >
              ← Anterior
            </button>
            {paso < PASOS.length - 1 && (
              <button
                onClick={avanzar}
                disabled={!puedeAvanzar()}
                className="px-6 py-2 rounded-lg font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40"
              >
                Siguiente →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
