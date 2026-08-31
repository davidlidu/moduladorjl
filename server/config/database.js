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
  `ALTER TABLE proyectos ADD COLUMN IF NOT EXISTS render_filename VARCHAR(255)`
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
