import pg from 'pg';

const { Pool } = pg;

// En Docker/Dokploy el host es el nombre del servicio ("db"), no localhost.
// Ej: postgresql://moduladorjl:password@db:5432/moduladorjl
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

export const verificarConexion = async () => {
  try {
    await pool.query('SELECT NOW()');
    console.log('✅ Conectado a PostgreSQL');
  } catch (err) {
    console.error('❌ Error conectando a BD:', err.message);
  }
};
