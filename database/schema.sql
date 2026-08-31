-- ModuladorJL v2 - Schema PostgreSQL
-- Boceto a mano alzada → digitalización IA → despiece → optimización de corte
-- Se ejecuta automáticamente en el primer arranque del contenedor db

-- Usuarios (Fase 1: usuario dummy, sin auth avanzada)
CREATE TABLE usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    contraseña_hash VARCHAR(255),
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN DEFAULT TRUE
);

-- Catálogo de láminas (tableros) por marca/color
CREATE TABLE laminas (
    id SERIAL PRIMARY KEY,
    marca VARCHAR(100) NOT NULL,          -- 'Masisa', 'Madecentro', 'Pizano'...
    nombre VARCHAR(255) NOT NULL,         -- 'Acacia', 'Azul Cobalto'...
    color_hex VARCHAR(7),                 -- Para swatch visual
    textura VARCHAR(50) DEFAULT 'madera', -- 'madera' | 'solido' (para el preview)
    ancho_mm INT NOT NULL DEFAULT 2140,
    alto_mm INT NOT NULL DEFAULT 2500,
    espesor_mm INT NOT NULL DEFAULT 18,
    precio_lamina NUMERIC(12, 2) NOT NULL, -- Precio por lámina completa (COP)
    disponible BOOLEAN DEFAULT TRUE,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Herrajes (los más usados en Colombia; editable y ampliable desde la app)
CREATE TABLE herrajes (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    precio_unitario NUMERIC(10, 2) NOT NULL,
    unidad VARCHAR(20) DEFAULT 'unidad',   -- 'unidad', 'par', 'metro', 'caja'
    descripcion TEXT,
    disponible BOOLEAN DEFAULT TRUE
);

-- Configuración global del sistema (editable desde la sección Configuración)
CREATE TABLE configuracion (
    clave VARCHAR(100) PRIMARY KEY,
    valor TEXT NOT NULL,
    descripcion TEXT
);

-- Proyectos v2: boceto + despiece + plano de corte
CREATE TABLE proyectos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    descripcion TEXT,

    -- Boceto subido (archivo en volumen /app/uploads)
    boceto_filename VARCHAR(255),

    -- Render fotorrealista generado con IA (archivo en volumen /app/uploads)
    -- render_filename: el render definitivo elegido; renders: lista de variantes generadas
    render_filename VARCHAR(255),
    renders JSON,

    -- Interpretación del boceto
    tipo_mueble VARCHAR(100),             -- 'closet', 'cocina', 'escritorio'...
    ancho_cm NUMERIC(8, 2),               -- Dimensiones generales estimadas
    alto_cm NUMERIC(8, 2),
    profundidad_cm NUMERIC(8, 2),

    -- Despiece: [{etiqueta, ancho_mm, alto_mm, espesor_mm, cantidad, lamina_id, veta}]
    -- veta: 'vertical' | 'horizontal' | 'libre'
    piezas JSON,

    -- Resultado de optimización: {laminas: [{lamina_id, planos: [...]}], desperdicio_pct}
    plano JSON,

    -- Herrajes seleccionados: {herraje_id: cantidad}
    herrajes JSON,

    -- Extras (ej. mesón): [{descripcion, valor}] y transporte fijo
    extras JSON,
    transporte NUMERIC(12, 2) DEFAULT 0,

    -- Costos
    costo_laminas NUMERIC(12, 2),
    costo_herrajes NUMERIC(12, 2),
    subtotal NUMERIC(12, 2),
    mano_obra_porcentaje NUMERIC(6, 2) DEFAULT 30,  -- hasta 200%
    mano_obra_valor NUMERIC(12, 2),
    total NUMERIC(12, 2),

    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_exportacion TIMESTAMP
);

-- Índices
CREATE INDEX idx_proyectos_usuario ON proyectos(usuario_id);
CREATE INDEX idx_laminas_marca ON laminas(marca);

-- ===== Migraciones idempotentes (para bases ya existentes) =====
-- Render con IA (agregado en v2.1). Seguro re-ejecutar.
ALTER TABLE proyectos ADD COLUMN IF NOT EXISTS render_filename VARCHAR(255);
