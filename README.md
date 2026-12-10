# Equintec ERP

Frontend del ERP operativo de Equintec, construido con Next.js App Router, React y TypeScript.

## Requisitos

- Node.js 20.9 o superior
- npm

## Desarrollo local

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## PostgreSQL local

Se usa la imagen oficial de PostgreSQL 18 sobre Alpine. Docker Compose conserva los datos en un volumen, solo publica el puerto en `localhost` y ejecuta [`data/schema.sql`](./data/schema.sql) al inicializar una base vacía.

```bash
cp .env.example .env
# Cambia POSTGRES_PASSWORD en .env por una contraseña local propia.
docker compose up -d
docker compose ps
```

La base de datos queda disponible en `localhost:5432`. Para detener el contenedor sin borrar los datos:

```bash
docker compose down
```

El script de inicialización se ejecuta automáticamente solo cuando PostgreSQL crea el volumen por primera vez. Si el volumen ya existía, aplica los cambios con `psql -h localhost -U <usuario> -d <base> -f data/schema.sql`. Para eliminar también los datos persistidos y volver a inicializar desde cero, ejecuta `docker compose down -v`.

El backend de Next.js se conecta a PostgreSQL mediante las variables `POSTGRES_*` y expone `GET /api/health`, `/api/projects`, `/api/inventory` y `/api/activities`. Consulta [`src/backend/README.md`](./src/backend/README.md) para ver los módulos y endpoints.

Al abrir la aplicación, el dashboard consulta salud, proyectos, inventario, actividad reciente y clientes a la API. Crear proyectos, registrar movimientos de inventario y avanzar etapas requieren iniciar sesión; el backend valida los permisos. La sesión se conserva en memoria mientras la página está abierta. Ensamble, contabilidad detallada y el asistente siguen siendo vistas demostrativas y no deben usarse como registros operativos.

Para habilitar el backend local, configura en `.env` las variables de [`.env.example`](./.env.example), inicia PostgreSQL con Docker Compose, ejecuta `npm run migrate` y crea el administrador inicial con `npm run bootstrap-admin`. La configuración de JWT requiere secretos locales propios; no uses los valores de ejemplo en despliegues.

## Modelo de datos

Consulta [`data/SCHEMA.md`](./data/SCHEMA.md) para mantener y revisar la documentación del
modelo PostgreSQL: tablas, relaciones, restricciones, índices y disparadores. El origen SQL
se encuentra en [`data/schema.sql`](./data/schema.sql).

## Recursos visuales

- Los iconos de las pestañas de inventario se sirven como SVG desde la API pública de [Iconify](https://iconify.design/docs/api/). Los conjuntos de iconos pueden tener licencias distintas; verifica la del icono que uses.
- El panel principal incluye una animación de maquinaria de [GIPHY](https://giphy.com/gifs/ge-photography-technology-moving-K7KqBtRvLC7du) con crédito al origen, sin requerir una API key. Iconify aporta iconos de automatización y herramientas; revisa la licencia del conjunto que elijas.

## Comandos

```bash
npm run dev        # servidor de desarrollo
npm run typecheck  # validación TypeScript
npm run lint       # ESLint
npm run build      # compilación de producción
```

## Arquitectura

- `src/app`: rutas, layout raíz, metadatos y estilos globales.
- `src/features/erp`: interfaz y lógica de presentación del ERP, organizada en componentes, datos de demostración, utilidades y tipos.
- `src/backend`: controladores API, servicios de aplicación, repositorios PostgreSQL y entidades.
- `data`: esquema SQL y migraciones de base de datos.
