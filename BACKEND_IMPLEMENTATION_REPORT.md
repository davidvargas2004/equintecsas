# Informe de implementación del backend Equintec

## 1. Stack real

- Next.js 15.5.29, React 19.1.1 y TypeScript 5.7.2.
- PostgreSQL 18 en Docker.
- `pg` 8.23.1 para acceso SQL y transacciones.
- `bcryptjs` para hashes de contraseñas.
- `jose` para access y refresh tokens JWT.
- Docker Compose con servicios `db` y `app`.

## 2. Módulos implementados

- Plataforma: configuración por entorno, salud, readiness, request ID, errores tipados y OpenAPI básico.
- Seguridad: usuarios, roles, permisos, auditoría, login, refresh rotativo, logout, usuario actual y cambio de contraseña.
- Clientes: lectura y creación protegida por permiso.
- Proyectos: lectura, creación, cambio de etapa, actividad e auditoría.
- Inventario: lectura y movimientos escritos dentro de transacciones mediante el trigger de PostgreSQL.
- Migraciones y bootstrap seguro del administrador inicial.

## 3. Tablas nuevas y cambios

Conservadas las nueve tablas originales y sus restricciones:

- `users`
- `roles`
- `permissions`
- `user_roles`
- `role_permissions`
- `refresh_tokens`
- `audit_events`
- `schema_migrations`

No se modificaron ni recrearon las tablas originales ni sus triggers de stock e inmutabilidad.

## 4. Migraciones

- `001_platform.sql`: crea y administra `schema_migrations`.
- `002_security.sql`: crea seguridad, roles iniciales y permisos iniciales.

Aplicadas mediante `npm run migrate`.

## 5. Endpoints disponibles

- `GET /api/health`
- `GET /api/ready`
- `GET /api/openapi.json`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `POST /api/auth/change-password`
- `GET /api/projects`
- `POST /api/projects`
- `POST /api/projects/:id/change-stage`
- `GET /api/clients`
- `POST /api/clients`
- `GET /api/inventory`
- `POST /api/inventory/movements`
- `GET /api/activities`

Las operaciones POST requieren un Bearer token y permiso backend.

## 6. Roles y permisos iniciales

Roles: Administrador, Gerencia, Comercial, Ingeniería, Producción, Almacén, Compras, Calidad,
Mantenimiento y Finanzas.

El rol Administrador recibe todos los permisos iniciales. Los demás roles quedan definidos pero
su asignación funcional debe completarse según matriz aprobada.

## 7. Variables de entorno necesarias

- `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`
- `NODE_ENV`, `PORT`, `API_PREFIX`, `APP_URL`
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
- `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD`

## 8. Comandos

```bash
npm install
npm run migrate
npm run bootstrap-admin
npm run dev
npm run typecheck
npm run lint
npm run build
docker compose up -d --build
docker compose down
```

## 9. Pruebas realizadas

- TypeScript: aprobado.
- ESLint: aprobado.
- Build de Next.js: aprobado.
- Migración sobre PostgreSQL real: aprobada.
- Login con administrador local: aprobado.
- `/auth/me`: aprobado.
- Refresh rotativo y logout: aprobados.
- Dos retiros concurrentes sobre una unidad: un movimiento aprobado y el otro rechazado con
  HTTP 409; stock final 0.

No existe todavía una suite Jest/Supertest formal.

## 10. Funcionalidades no implementadas

Pendientes: proveedores, cotizaciones, ingeniería/documentos/BOM, órdenes de producción,
operaciones y tiempos, almacenes, préstamos, reservas, compras y recepciones, calidad,
mantenimiento, finanzas, reportes, archivos externos y notificaciones.

## 11. Riesgos conocidos

- Los secretos JWT reales deben reemplazar los valores locales antes de despliegue.
- Faltan middleware y matriz completa de permisos para proteger todas las consultas.
- Falta la integración formal de la interfaz React con sesiones y CRUD reales.
- Falta valorar inventario por método contable aprobado.
- No se implementaron impuestos, nómina ni facturación electrónica.

## 12. Backup y restauración

Backup:

```bash
docker exec equintecsas-db-1 pg_dump -U equintec -d equintec -Fc > equintec.dump
```

Restauración en una base nueva, sin modificar el volumen existente sin aprobación:

```bash
pg_restore --clean --if-exists --no-owner -d equintec equintec.dump
```

## 13. Primer administrador

Configurar `BOOTSTRAP_ADMIN_EMAIL` y `BOOTSTRAP_ADMIN_PASSWORD` y ejecutar:

```bash
npm run bootstrap-admin
```
