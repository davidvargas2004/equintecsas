# Backend

Esta capa se mantiene separada de `src/features` para no acoplar la interfaz a la futura implementación de servicios.

- `api/`: controladores HTTP y manejo de errores.
- `services/`: casos de uso.
- `repositories/`: pool PostgreSQL y consultas parametrizadas.
- `domain/`: tipos de las entidades del ERP.

La conexión usa el pool de `pg` y las variables `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER` y `POSTGRES_PASSWORD`. Al ejecutar Next.js en esta máquina, el host predeterminado es `localhost`; dentro de la red de Compose se puede configurar como `db`.

## Endpoints disponibles

- `GET /api/health`: comprueba la conexión a PostgreSQL.
- `GET /api/projects`: lista proyectos con cliente y etapa.
- `GET /api/inventory`: lista artículos activos de inventario.
- `GET /api/activities`: lista las últimas 50 actividades.
- `GET /api/ready`: readiness de PostgreSQL.
- `GET /api/openapi.json`: contrato OpenAPI básico.
- `POST /api/auth/login`, `/refresh`, `/logout`, `/change-password`: sesiones.
- `GET /api/auth/me`: usuario autenticado.
- `GET/POST /api/clients`: lectura y creación de clientes.
- `GET/POST /api/projects`: lectura y creación de proyectos.
- `POST /api/projects/:id/change-stage`: transición y historial de etapa.
- `POST /api/inventory/movements`: movimiento transaccional de inventario.

Los endpoints devuelven JSON. Los datos demostrativos de la interfaz siguen sin cambios; estos endpoints ya permiten a la interfaz u otros consumidores solicitar datos persistidos.
