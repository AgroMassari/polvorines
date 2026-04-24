# PolvorinControl

Sistema web para gestionar polvorines (depósitos de explosivos), materiales, movimientos, transportes con seguimiento GPS, alertas y reportes de cumplimiento. Pensado para empresas de minería, petróleo y gas, construcción y voladura.

Desarrollado en español rioplatense (es-AR), con autenticación por roles, exportación a CSV y PDF, e instalable como aplicación móvil (PWA).

---

## Stack técnico

- **Monorepo:** pnpm workspaces (Node.js 20+, TypeScript 5.9)
- **Backend:** Express 5 + Drizzle ORM + PostgreSQL
- **Frontend:** React 18 + Vite + TailwindCSS + Wouter (routing) + TanStack Query
- **Autenticación:** Clerk (email + Google OAuth)
- **PDF / CSV:** pdfkit, csv-stringify
- **Mapas:** react-leaflet
- **PWA:** vite-plugin-pwa

---

## Requisitos previos

1. **Node.js 20 o superior** — https://nodejs.org
2. **pnpm 9 o superior** — `npm install -g pnpm`
3. **PostgreSQL 14+** — local, Docker, o un servicio gestionado (Neon, Supabase, Railway, etc.)
4. **Cuenta gratuita en Clerk** — https://clerk.com (para autenticación)

---

## Configuración inicial (paso a paso)

### 1. Instalar dependencias

```bash
pnpm install
```

### 2. Crear la base de datos

Si tenés PostgreSQL local:

```bash
createdb polvorincontrol
```

O usá un servicio externo gratuito como [Neon](https://neon.tech) o [Supabase](https://supabase.com) y copiá la URL de conexión.

### 3. Configurar variables de entorno

Copiá `.env.example` a `.env` en la raíz del proyecto:

```bash
cp .env.example .env
```

Editá `.env` y completá los valores:

```dotenv
# Base de datos (formato: postgres://usuario:password@host:puerto/nombre_db)
DATABASE_URL=postgres://postgres:postgres@localhost:5432/polvorincontrol

# Clerk - obtenelos en https://dashboard.clerk.com -> tu app -> API Keys
CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...

# Sesión (cualquier cadena aleatoria larga)
SESSION_SECRET=cambiar-por-una-cadena-aleatoria-larga

# Puertos (podés dejar los default)
PORT=8080
WEB_PORT=5173
BASE_PATH=/
VITE_API_URL=http://localhost:8080
```

### 4. Crear las tablas de la base de datos

```bash
pnpm --filter @workspace/db run push
```

### 5. Levantar el sistema en desarrollo

Necesitás dos terminales (o usar un orquestador como `concurrently`):

**Terminal 1 — API:**

```bash
PORT=8080 pnpm --filter @workspace/api-server run dev
```

**Terminal 2 — Frontend:**

```bash
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/polvorines run dev
```

Abrí http://localhost:5173 en el navegador.

### 6. Crear el primer usuario

- Tocá **Regístrese** en la pantalla de inicio.
- Registrate con tu mail o con Google.
- **El primer usuario que entra queda automáticamente promovido a Oficial de Cumplimiento.**
- A partir de ahí podés ir a `/usuarios` y darles rol al resto del equipo.

---

## Comandos útiles

| Comando                                              | Qué hace                                           |
| ---------------------------------------------------- | -------------------------------------------------- |
| `pnpm install`                                       | Instala todas las dependencias                     |
| `pnpm --filter @workspace/db run push`               | Sincroniza el esquema con la base de datos         |
| `pnpm --filter @workspace/api-server run dev`        | Levanta el backend en modo desarrollo              |
| `pnpm --filter @workspace/polvorines run dev`        | Levanta el frontend en modo desarrollo             |
| `pnpm --filter @workspace/api-server run build`      | Compila el backend a `dist/`                       |
| `pnpm --filter @workspace/polvorines run build`      | Compila el frontend a `dist/public/`               |
| `pnpm --filter @workspace/scripts run manual`        | Regenera el manual PDF en `docs/`                  |
| `pnpm run typecheck`                                 | Verifica los tipos en todo el monorepo             |

---

## Build y deploy a producción

### Compilar todo

```bash
pnpm install
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/polvorines run build
```

Resultados:
- Backend bundleado en `artifacts/api-server/dist/index.mjs`
- Frontend estático en `artifacts/polvorines/dist/public/`

### Servir en producción

El backend Express puede servir los archivos estáticos del frontend, o podés deployar cada cosa por separado.

**Opciones recomendadas:**

- **Render.com** (gratis): conectá tu repo de GitHub, te crea el servidor automáticamente.
- **Railway.app** (~5 USD/mes): similar a Render, todo en un mismo proveedor.
- **Vercel** (frontend) + **Render** (backend): frontend gratis, backend tier free.
- **VPS propio** (Hetzner, DigitalOcean, ~5 USD/mes): control total, requiere algo más de configuración.
- **Servidor en oficina:** una PC siempre prendida con el código corriendo, accesible por LAN o por internet con un dominio + reverse proxy (Caddy, Nginx).

Variables de entorno necesarias en producción: las mismas del `.env.example`, más `NODE_ENV=production`.

---

## Estructura del proyecto

```
.
├── artifacts/
│   ├── api-server/        Backend Express (API REST)
│   └── polvorines/        Frontend React + Vite (PWA)
├── lib/
│   ├── api-spec/          Especificación OpenAPI compartida
│   ├── api-client-react/  Hooks generados desde el OpenAPI
│   ├── api-zod/           Validadores Zod generados
│   └── db/                Esquema Drizzle + migraciones
├── scripts/               Scripts utilitarios (generador de manual, etc)
├── docs/                  Manual de usuario en PDF
├── pnpm-workspace.yaml    Configuración del monorepo
└── package.json           Workspace root
```

---

## Cómo abrirlo en VS Code

1. Descomprimí el ZIP del proyecto.
2. Abrí la carpeta en VS Code: `File -> Open Folder`.
3. Instalá las extensiones recomendadas (te lo va a sugerir):
   - **ESLint**
   - **Prettier**
   - **Tailwind CSS IntelliSense**
4. Abrí una terminal integrada (`Ctrl+ñ`) y seguí los pasos de "Configuración inicial".

---

## Manual de usuario

Hay un manual completo en PDF en `docs/PolvorinControl-Manual.pdf`. Cubre todas las pantallas, roles, flujos de trabajo y preguntas frecuentes.

Para regenerarlo:

```bash
pnpm --filter @workspace/scripts run manual
```

---

## Licencia

Uso interno de la empresa propietaria. Todos los derechos reservados.
