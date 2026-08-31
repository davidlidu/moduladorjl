import pg from 'pg';

const { Pool } = pg;

// En Docker/Dokploy el host es el nombre del servicio ("db"), no localhost.
// Ej: postgresql://moduladorjl:password@db:5432/moduladorjl
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Migraciones idempotentes que corren en CADA arranque. Necesario porque
// database/schema.sql solo se ejecuta en el primer init del volumen de Postgres,
// así que columnas nuevas no llegan a bases ya existentes (Dokploy/redeploys).
const MIGRACIONES = [
  `ALTER TABLE proyectos ADD COLUMN IF NOT EXISTS render_filename VARCHAR(255)`,
  `ALTER TABLE proyectos ADD COLUMN IF NOT EXISTS renders JSON`,
  `ALTER TABLE proyectos ADD COLUMN IF NOT EXISTS transporte NUMERIC(12, 2) DEFAULT 0`,
  `ALTER TABLE proyectos ADD COLUMN IF NOT EXISTS extras JSON`,
  // Precios de canto por metro lineal (para el cálculo de enchape).
  `INSERT INTO configuracion (clave, valor, descripcion) VALUES
     ('precio_canto_rigido', '0', 'Precio por metro lineal de canto rígido (R)')
   ON CONFLICT (clave) DO NOTHING`,
  `INSERT INTO configuracion (clave, valor, descripcion) VALUES
     ('precio_canto_flexible', '0', 'Precio por metro lineal de canto flexible (F)')
   ON CONFLICT (clave) DO NOTHING`,
  // Datos de marca para los PDF (nombre_negocio ya existe).
  `INSERT INTO configuracion (clave, valor, descripcion) VALUES
     ('marca_direccion', '', 'Dirección del negocio (aparece en PDF)')
   ON CONFLICT (clave) DO NOTHING`,
  `INSERT INTO configuracion (clave, valor, descripcion) VALUES
     ('marca_telefono', '', 'Teléfono del negocio (aparece en PDF)')
   ON CONFLICT (clave) DO NOTHING`,
  `INSERT INTO configuracion (clave, valor, descripcion) VALUES
     ('marca_logo_filename', '', 'Logo del negocio (aparece en PDF)')
   ON CONFLICT (clave) DO NOTHING`
];

export const ejecutarMigraciones = async () => {
  for (const sql of MIGRACIONES) {
    try {
      await pool.query(sql);
    } catch (err) {
      console.error('⚠️  Migración falló:', err.message, '\n   SQL:', sql);
    }
  }
  console.log('✅ Migraciones aplicadas');
};

export const verificarConexion = async () => {
  try {
    await pool.query('SELECT NOW()');
    console.log('✅ Conectado a PostgreSQL');
    await ejecutarMigraciones();
  } catch (err) {
    console.error('❌ Error conectando a BD:', err.message);
  }
};
