# ModuladorJL v2

Digitaliza bocetos a mano alzada de muebles, genera el despiece, optimiza el corte de láminas y calcula cuántas láminas se lleva el cliente — con presupuesto y PDF exportable.

**Flujo (7 pasos):**
1. **Boceto** — nombra el mueble y sube/toma foto del boceto → **Gemini Vision** lo digitaliza y genera el despiece (o plantilla manual por tipo de mueble + dimensiones, sin IA)
2. **Colores** — elige lámina(s) del catálogo con swatches (Masisa, Madecentro… editable)
3. **Precios** — confirma marca y precio base por lámina (se guarda en el catálogo)
4. **Piezas** — edita etiquetas, medidas, grosor, cantidad y **veta** de cada pieza
5. **Plano** — optimización de corte (guillotina, con kerf y refilo configurables) → plano visual + nº de láminas + % desperdicio
6. **Herrajes** — catálogo de los más usados en Colombia, precios editables + herrajes custom
7. **Resumen** — margen de ganancia, total, guardar y **exportar PDF** (boceto + despiece + plano de corte + valor)

**Configuración** (⚙️): margen por defecto, kerf, refilo, mano de obra, catálogo completo de láminas y herrajes — todo editable.

**Stack:** React 18 + Vite + Tailwind + jsPDF · Node.js + Express + pg + Multer · PostgreSQL · Gemini API
**Deploy:** Docker + Dokploy (self-hosted, Traefik + Let's Encrypt)

---

## Estructura

```
ModuladorJL/
├── docker-compose.yml          ← Dokploy despliega esto (web + api + db)
├── docker-compose.local.yml    ← Override para pruebas locales (puerto 8080)
├── client/                     ← Frontend React+Vite, servido por nginx
│   ├── Dockerfile              ← Multi-stage: build Vite → nginx
│   ├── nginx.conf              ← SPA fallback + proxy /api → api:5000
│   └── src/
│       ├── pages/Editor.jsx    ← Wizard de 7 pasos
│       ├── pages/Configuracion.jsx
│       ├── utils/optimizador.js← Algoritmo de corte (guillotina/estantes)
│       └── components/PlanoCorte.jsx ← Plano SVG
├── server/                     ← API Express
│   ├── Dockerfile              ← node:20-alpine, no-root
│   ├── controllers/digitalizarController.js ← Gemini Vision
│   └── utils/plantillas.js     ← Despiece estándar por tipo de mueble
└── database/
    ├── schema.sql              ← Se auto-ejecuta en el 1er arranque de db
    └── seeds.sql               ← Láminas + herrajes Colombia + config base
```

Un solo dominio: nginx sirve el frontend y proxya `/api` al backend por la red interna Docker. Los bocetos subidos persisten en el volumen `uploads`.

---

## Desarrollo local (sin Docker)

Requisitos: Node 18+, PostgreSQL 14+.

```bash
# Base de datos
createdb moduladorjl
psql -d moduladorjl -f database/schema.sql
psql -d moduladorjl -f database/seeds.sql

# Backend (terminal 1)
cd server
cp .env.example .env      # poner GEMINI_API_KEY para la digitalización IA
npm install
npm run dev               # → http://localhost:5000/api/health

# Frontend (terminal 2)
cd client
npm install
npm run dev               # → http://localhost:5173 (proxy /api → :5000)
```

## Pruebas locales con Docker (igual que producción)

```bash
GEMINI_API_KEY=tu_api_key docker compose -f docker-compose.yml -f docker-compose.local.yml up --build
# → http://localhost:8080
```

Sin `GEMINI_API_KEY` el sistema funciona igual, usando plantillas manuales en vez de IA.
La BD se inicializa sola en el primer arranque. Para resetearla: `docker compose down -v`.

---

## Deployment en Dokploy (paso a paso)

### 1. Repo en Git
Subir el proyecto a GitHub con `docker-compose.yml` en la raíz, rama `main`. **Nunca commitear `.env`** (el `.gitignore` ya lo excluye).

### 2. Crear el Compose Service
1. Dokploy → **Create Project** → `ModuladorJL`
2. **Create Service → Compose** → conectar repo → rama `main` → compose path `./docker-compose.yml`

### 3. Variables de entorno (pestaña Environment, NO en el repo)
```
POSTGRES_USER=moduladorjl
POSTGRES_PASSWORD=<password fuerte>
POSTGRES_DB=moduladorjl
NODE_ENV=production
GEMINI_API_KEY=<tu api key de Google AI Studio>
```

### 4. Dominio + SSL (pestaña Domains)
- **Add Domain** → servicio `web`, puerto contenedor `80`
- Dominio: ej. `modulador.mi-dominio.com` + **HTTPS/Let's Encrypt**
- DNS: registro `A` del subdominio → IP pública del servidor, puertos 80/443 abiertos. Si es solo red interna: Cloudflare Tunnel o IP local sin SSL.

### 5. Primer deploy
Deploy manual → revisar logs: `db` ready + seeds, `api` con `✅ Conectado a PostgreSQL` e `IA Gemini: configurada`. Probar el dominio y `/api/health` (debe responder `{"status":"OK","ia":true}`).

### 6. Auto-deploy on push
Activar **Auto Deploy** en el servicio (webhook de GitHub). Cada push a `main` redeploya.

### 7. Backups
Los datos viven en dos volúmenes: `pgdata` (BD) y `uploads` (bocetos).
```bash
docker exec $(docker ps -qf name=db) pg_dump -U moduladorjl moduladorjl > backup_$(date +%F).sql
```
Para producción real: migrar la BD al template **Database → PostgreSQL** de Dokploy (backups programados a S3/local).

---

## API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Health check (+ estado de IA) |
| POST | `/api/digitalizar` | Sube boceto (multipart) → Gemini → despiece |
| POST | `/api/despiece/plantilla` | Despiece sin IA (tipo + dimensiones) |
| GET/POST/PUT/DELETE | `/api/laminas[/:id]` | Catálogo de láminas |
| GET/POST/PUT/DELETE | `/api/herrajes[/:id]` | Catálogo de herrajes |
| GET/PUT | `/api/configuracion` | Config global (margen, kerf, refilo…) |
| GET/POST/PUT/DELETE | `/api/proyectos[/:id]` | Proyectos (backend recalcula costos) |
| GET | `/api/uploads/:archivo` | Bocetos subidos |

## Cálculo de costos

```
optimización → nº láminas por color (guillotina, kerf y refilo de Configuración,
               respetando la veta de cada pieza)
costo_laminas  = Σ (nº láminas × precio_lamina)
costo_herrajes = Σ (cantidad × precio_unitario)
subtotal = (láminas + herrajes) × (1 + mano_obra/100)
total    = subtotal × (1 + margen/100)
```

---

## Checklist de infraestructura

- [ ] `docker compose -f docker-compose.yml -f docker-compose.local.yml up --build` funciona localmente
- [ ] Rutas de React Router no dan 404 al refrescar (SPA fallback nginx)
- [ ] Variables NO commiteadas — solo `.env.example`
- [ ] `DATABASE_URL` usa host `db` (nombre de servicio Docker)
- [ ] Volúmenes `pgdata` y `uploads` persisten tras redeploy
- [ ] `GEMINI_API_KEY` configurada en Dokploy (Environment)
- [ ] Proyecto conectado a Dokploy vía Git, dominio con SSL, auto-deploy activo
- [ ] Estrategia de backup definida
- [ ] Probado end-to-end en el dominio de producción (incluida la subida de boceto desde el celular)
