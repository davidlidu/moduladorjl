-- ModuladorJL v2 - Datos iniciales

-- Usuario dummy Fase 1
INSERT INTO usuarios (id, email, nombre) VALUES
('00000000-0000-0000-0000-000000000000', 'admin@moduladorjl.local', 'Usuario ModuladorJL');

-- Láminas (formato Masisa 2140×2500×18mm como referencia; precios editables en Configuración)
INSERT INTO laminas (marca, nombre, color_hex, textura, ancho_mm, alto_mm, espesor_mm, precio_lamina) VALUES
('Masisa', 'Acacia',        '#B07845', 'madera', 2140, 2500, 18, 285000),
('Masisa', 'Acacia Arena',  '#D9CDB8', 'madera', 2140, 2500, 18, 285000),
('Masisa', 'Azul Cobalto',  '#4472B8', 'solido', 2140, 2500, 18, 295000),
('Masisa', 'Cava',          '#A89B8C', 'madera', 2140, 2500, 18, 285000),
('Masisa', 'Roble Claro',   '#D4A574', 'madera', 2140, 2500, 18, 285000),
('Masisa', 'Grafito',       '#5A5550', 'madera', 2140, 2500, 18, 295000),
('Madecentro', 'Blanco Nevado', '#F5F5F5', 'solido', 2440, 1830, 15, 175000),
('Madecentro', 'Avellana',      '#C7A882', 'madera', 2440, 1830, 15, 195000),
('Madecentro', 'Cartagena',     '#8B4513', 'madera', 2440, 1830, 15, 195000),
('Madecentro', 'Triplex 4mm (fondos)', '#E8D5B0', 'madera', 2440, 1220, 4, 45000);

-- Herrajes más usados en carpintería de melamina en Colombia
-- (precios de referencia COP, editables desde la app)
INSERT INTO herrajes (nombre, tipo, precio_unitario, unidad, descripcion) VALUES
('Bisagra cierre suave 35mm',       'bisagra',   9500,  'unidad', 'Bisagra de cazoleta 35mm con cierre lento (soft-close)'),
('Bisagra estándar 35mm',           'bisagra',   4500,  'unidad', 'Bisagra de cazoleta 35mm apertura 110°'),
('Corredera telescópica 45cm',      'corredera', 18000, 'par',    'Riel de extensión total para cajones, capacidad 35kg'),
('Corredera telescópica 35cm',      'corredera', 15000, 'par',    'Riel de extensión total para cajones'),
('Manija tipo barra 128mm',         'manija',    8500,  'unidad', 'Manija metálica acabado satinado'),
('Perilla redonda',                 'manija',    5000,  'unidad', 'Perilla metálica redonda'),
('Tirador oculto tipo J',           'manija',    12000, 'metro',  'Perfil aluminio tipo J para puertas sin manija'),
('Pata niveladora',                 'pata',      3500,  'unidad', 'Pata plástica regulable para módulos de piso'),
('Pistón a gas puerta abatible',    'piston',    14000, 'unidad', 'Brazo hidráulico para puertas elevables'),
('Minifix 15mm + tarugo',           'ensamble',  1200,  'unidad', 'Conector excéntrico con espigo para ensamble'),
('Tornillo aglomerado 4x50 (x100)', 'tornillo',  16000, 'caja',   'Caja x100 tornillos para aglomerado/melamina'),
('Canto rígido 22mm (PVC)',         'canto',     3500,  'metro',  'Canto PVC 22mm x 0.45mm pegado'),
('Chazo + tornillo pared (x10)',    'fijacion',  8000,  'caja',   'Kit fijación a muro para módulos aéreos'),
('Riel colgante closet (tubo oval)','closet',    9000,  'metro',  'Tubo ovalado + soportes para colgar ropa'),
('Adhesivo Titebond',               'adhesivo',  45000, 'unidad', 'Pegante profesional para madera');

-- Configuración base del sistema (editable desde la sección Configuración)
INSERT INTO configuracion (clave, valor, descripcion) VALUES
('mano_obra_porcentaje', '30', 'Mano de obra por defecto (%) — se puede ajustar por proyecto hasta 200%'),
('kerf_mm', '3', 'Ancho del disco de sierra descontado entre cortes (mm)'),
('refilo_mm', '10', 'Refilo descontado en los bordes de cada lámina (mm)'),
('moneda', 'COP', 'Moneda para mostrar precios'),
('nombre_negocio', 'ModuladorJL', 'Nombre que aparece en los PDF exportados'),
('precio_canto_rigido', '0', 'Precio por metro lineal de canto rígido (R)'),
('precio_canto_flexible', '0', 'Precio por metro lineal de canto flexible (F)'),
('marca_direccion', '', 'Dirección del negocio (aparece en PDF)'),
('marca_telefono', '', 'Teléfono del negocio (aparece en PDF)'),
('marca_logo_filename', '', 'Logo del negocio (aparece en PDF)');
