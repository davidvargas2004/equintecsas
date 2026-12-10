# Esquema de PostgreSQL

Este documento describe el modelo de datos de Equintec definido en [`schema.sql`](./schema.sql).
Debe mantenerse actualizado junto con cada cambio de tablas, columnas, restricciones, índices,
funciones o disparadores.

## Convenciones generales

- Motor objetivo: PostgreSQL.
- Los identificadores de proyectos e inventario son textos controlados (`TEXT`).
- Los identificadores internos de clientes, etapas de proyecto, notas y movimientos son
  `BIGINT GENERATED ALWAYS AS IDENTITY`.
- Los valores monetarios usan `NUMERIC(14, 2)`.
- Las cantidades de inventario usan `NUMERIC(14, 3)`.
- Los textos obligatorios validan que no estén vacíos ni contengan únicamente espacios
  mediante `BTRIM(...) <> ''`.
- Las fechas operativas usan `TIMESTAMPTZ`; las fechas de entrega usan `DATE`.
- Los registros se actualizan con marcas de tiempo administradas por columnas y disparadores.

## Diagrama entidad-relación

```mermaid
erDiagram
    production_stages ||--o{ projects : "etapa actual"
    production_stages ||--o{ project_stage_history : "etapa histórica"
    clients ||--o{ projects : "contrata"
    projects ||--o{ project_stage_history : "tiene historial"
    projects ||--o| assembly_notes : "tiene"
    assembly_notes ||--o{ assembly_note_items : "contiene"
    inventory_items ||--o{ assembly_note_items : "incluye"
    inventory_items ||--o{ inventory_movements : "recibe movimientos"
    projects o|--o{ inventory_movements : "asocia"
    projects o|--o{ activities : "genera"

    production_stages {
        smallint stage_index PK
        text name UK
        timestamptz created_at
    }
    clients {
        bigint id PK
        text name UK
        timestamptz created_at
        timestamptz updated_at
    }
    projects {
        text id PK
        text name
        bigint client_id FK
        smallint current_stage_index FK
        date delivery_date
        text status
        numeric contract_value
        numeric advance_paid
        numeric expected_advance_pct
        numeric budget
        numeric labor_cost
        text assembly_code UK
        timestamptz created_at
        timestamptz updated_at
    }
    project_stage_history {
        bigint id PK
        text project_id FK
        smallint stage_index FK
        timestamptz started_at
        timestamptz completed_at
        text notes
        text recorded_by
    }
    inventory_items {
        text id PK
        text code UK
        text name
        text item_type
        text unit
        numeric stock
        numeric min_stock
        numeric unit_cost
        boolean active
        timestamptz created_at
        timestamptz updated_at
    }
    assembly_notes {
        bigint id PK
        text project_id UK_FK
        text status
        text notes
        timestamptz created_at
        timestamptz updated_at
    }
    assembly_note_items {
        bigint id PK
        bigint assembly_note_id FK
        text inventory_item_id FK
        numeric quantity
        numeric unit_cost
        text notes
        timestamptz created_at
    }
    inventory_movements {
        bigint id PK
        text inventory_item_id FK
        text project_id FK
        text movement_type
        numeric quantity
        numeric unit_cost
        text reference
        text actor
        text recipient
        text notes
        timestamptz created_at
    }
    activities {
        bigint id PK
        text project_id FK
        text actor
        text tag
        text description
        timestamptz created_at
    }
```

## Tablas

### `production_stages`

Catálogo fijo de las etapas del proceso productivo.

| Columna | Tipo | Regla principal |
| --- | --- | --- |
| `stage_index` | `SMALLINT` | Clave primaria; debe estar entre `0` y `5`. |
| `name` | `TEXT` | Obligatorio y único. |
| `created_at` | `TIMESTAMPTZ` | Fecha de creación; valor por defecto actual. |

Valores iniciales:

| Índice | Nombre |
| --- | --- |
| `0` | Diseño e Ingeniería |
| `1` | Corte y Doblez |
| `2` | Soldadura y Estructura |
| `3` | Pintura y Acabados |
| `4` | Montaje Industrial |
| `5` | Pruebas y Entrega |

### `clients`

Clientes asociados a los proyectos.

| Columna | Tipo | Regla principal |
| --- | --- | --- |
| `id` | `BIGINT IDENTITY` | Clave primaria. |
| `name` | `TEXT` | Obligatorio, único y sin espacios vacíos. |
| `created_at` | `TIMESTAMPTZ` | Fecha de creación. |
| `updated_at` | `TIMESTAMPTZ` | Se actualiza automáticamente al modificar el cliente. |

### `projects`

Proyectos comerciales e industriales y su estado de producción.

| Columna | Tipo | Regla principal |
| --- | --- | --- |
| `id` | `TEXT` | Clave primaria no vacía. |
| `name` | `TEXT` | Nombre obligatorio no vacío. |
| `client_id` | `BIGINT` | Cliente obligatorio; eliminación restringida. |
| `current_stage_index` | `SMALLINT` | Etapa actual existente en `production_stages`. |
| `delivery_date` | `DATE` | Fecha prometida de entrega; opcional. |
| `status` | `TEXT` | `planned`, `in_progress`, `completed` o `cancelled`; por defecto `in_progress`. |
| `contract_value` | `NUMERIC(14, 2)` | Valor del contrato; no negativo; por defecto `0`. |
| `advance_paid` | `NUMERIC(14, 2)` | Anticipo pagado; no negativo; por defecto `0`. |
| `expected_advance_pct` | `NUMERIC(5, 2)` | Porcentaje esperado de anticipo; entre `0` y `100`. |
| `budget` | `NUMERIC(14, 2)` | Presupuesto; no negativo; por defecto `0`. |
| `labor_cost` | `NUMERIC(14, 2)` | Costos de mano de obra; no negativo; por defecto `0`. |
| `assembly_code` | `TEXT` | Código único y no vacío para montaje. |
| `created_at` | `TIMESTAMPTZ` | Fecha de creación. |
| `updated_at` | `TIMESTAMPTZ` | Se actualiza automáticamente al modificar el proyecto. |

**Relaciones y eliminación:**

- `client_id` referencia `clients.id` con `ON DELETE RESTRICT`.
- `current_stage_index` referencia `production_stages.stage_index`.
- Las relaciones que apuntan a proyectos usan `ON DELETE RESTRICT`, salvo las actividades
  que usan `ON DELETE SET NULL`.

### `project_stage_history`

Historial temporal de las etapas por las que pasa cada proyecto.

| Columna | Tipo | Regla principal |
| --- | --- | --- |
| `id` | `BIGINT IDENTITY` | Clave primaria. |
| `project_id` | `TEXT` | Proyecto obligatorio; eliminación restringida. |
| `stage_index` | `SMALLINT` | Etapa existente en `production_stages`. |
| `started_at` | `TIMESTAMPTZ` | Inicio del registro; por defecto actual. |
| `completed_at` | `TIMESTAMPTZ` | Fin opcional; no puede ser anterior a `started_at`. |
| `notes` | `TEXT` | Observaciones opcionales. |
| `recorded_by` | `TEXT` | Responsable opcional, no vacío cuando se informa. |

### `inventory_items`

Catálogo de materiales y herramientas.

| Columna | Tipo | Regla principal |
| --- | --- | --- |
| `id` | `TEXT` | Clave primaria no vacía. |
| `code` | `TEXT` | Código único y no vacío. |
| `name` | `TEXT` | Nombre obligatorio no vacío. |
| `item_type` | `TEXT` | `material` o `tool`; por defecto `material`. |
| `unit` | `TEXT` | Unidad de medida obligatoria. |
| `stock` | `NUMERIC(14, 3)` | Existencia actual; no negativa. |
| `min_stock` | `NUMERIC(14, 3)` | Stock mínimo; no negativo. |
| `unit_cost` | `NUMERIC(14, 2)` | Costo unitario; no negativo. |
| `active` | `BOOLEAN` | Indica si el artículo está activo; por defecto `TRUE`. |
| `created_at` | `TIMESTAMPTZ` | Fecha de creación. |
| `updated_at` | `TIMESTAMPTZ` | Se actualiza automáticamente al modificar el artículo. |

### `assembly_notes`

Notas de ensamble asociadas a un único proyecto.

| Columna | Tipo | Regla principal |
| --- | --- | --- |
| `id` | `BIGINT IDENTITY` | Clave primaria. |
| `project_id` | `TEXT` | Proyecto obligatorio y único; eliminación restringida. |
| `status` | `TEXT` | `draft`, `active` o `closed`; por defecto `active`. |
| `notes` | `TEXT` | Observaciones generales opcionales. |
| `created_at` | `TIMESTAMPTZ` | Fecha de creación. |
| `updated_at` | `TIMESTAMPTZ` | Se actualiza automáticamente al modificar la nota. |

### `assembly_note_items`

Detalle de materiales o herramientas incluidos en una nota de ensamble.

| Columna | Tipo | Regla principal |
| --- | --- | --- |
| `id` | `BIGINT IDENTITY` | Clave primaria. |
| `assembly_note_id` | `BIGINT` | Nota obligatoria; eliminación en cascada. |
| `inventory_item_id` | `TEXT` | Artículo existente; eliminación restringida. |
| `quantity` | `NUMERIC(14, 3)` | Cantidad obligatoria mayor que cero. |
| `unit_cost` | `NUMERIC(14, 2)` | Costo unitario no negativo. |
| `notes` | `TEXT` | Observaciones opcionales. |
| `created_at` | `TIMESTAMPTZ` | Fecha de creación. |

### `inventory_movements`

Historial de entradas y salidas del inventario. Los movimientos son append-only:
no pueden modificarse ni eliminarse una vez creados.

| Columna | Tipo | Regla principal |
| --- | --- | --- |
| `id` | `BIGINT IDENTITY` | Clave primaria. |
| `inventory_item_id` | `TEXT` | Artículo obligatorio; eliminación restringida. |
| `project_id` | `TEXT` | Proyecto opcional asociado; eliminación restringida. |
| `movement_type` | `TEXT` | `entry`, `exit`, `loan`, `return`, `adjustment_in` o `adjustment_out`. |
| `quantity` | `NUMERIC(14, 3)` | Cantidad estrictamente mayor que cero. |
| `unit_cost` | `NUMERIC(14, 2)` | Costo unitario no negativo. |
| `reference` | `TEXT` | Referencia documental opcional. |
| `actor` | `TEXT` | Persona o sistema responsable; obligatorio y no vacío. |
| `recipient` | `TEXT` | Responsable del préstamo; obligatorio para `loan` y `return`. |
| `notes` | `TEXT` | Observaciones opcionales. |
| `created_at` | `TIMESTAMPTZ` | Fecha de registro. |

Efecto del movimiento sobre `inventory_items.stock`:

| Tipo | Cambio |
| --- | ---: |
| `entry` | `+ quantity` |
| `return` | `+ quantity` |
| `adjustment_in` | `+ quantity` |
| `exit` | `- quantity` |
| `loan` | `- quantity` |
| `adjustment_out` | `- quantity` |

### `activities`

Bitácora general de acciones o eventos vinculables opcionalmente a un proyecto.

| Columna | Tipo | Regla principal |
| --- | --- | --- |
| `id` | `BIGINT IDENTITY` | Clave primaria. |
| `project_id` | `TEXT` | Proyecto opcional; al eliminarlo queda en `NULL`. |
| `actor` | `TEXT` | Responsable obligatorio y no vacío. |
| `tag` | `TEXT` | Categoría o etiqueta obligatoria no vacía. |
| `description` | `TEXT` | Descripción obligatoria no vacía. |
| `created_at` | `TIMESTAMPTZ` | Fecha de registro. |

## Índices

| Índice | Tabla | Propósito |
| --- | --- | --- |
| `projects_client_id_idx` | `projects(client_id)` | Consultar proyectos por cliente. |
| `projects_stage_status_idx` | `projects(current_stage_index, status)` | Filtrar por etapa y estado. |
| `projects_delivery_date_idx` | `projects(delivery_date)` parcial | Fechas de entrega de proyectos planificados o en progreso. |
| `inventory_items_active_idx` | `inventory_items(code)` parcial | Buscar artículos activos por código. |
| `inventory_movements_item_created_idx` | `inventory_movements(inventory_item_id, created_at DESC)` | Historial de movimientos por artículo. |
| `inventory_movements_project_created_idx` | `inventory_movements(project_id, created_at DESC)` | Historial de movimientos por proyecto. |
| `project_stage_history_project_idx` | `project_stage_history(project_id, started_at DESC)` | Historial de etapas por proyecto. |
| `activities_created_idx` | `activities(created_at DESC)` | Consultar las actividades más recientes. |

## Funciones y disparadores

### `set_updated_at()`

Disparador `BEFORE UPDATE` para actualizar `updated_at` automáticamente en:

- `clients`
- `projects`
- `inventory_items`
- `assembly_notes`

### `apply_inventory_movement()`

Disparador `BEFORE INSERT` de `inventory_movements`.

- Calcula el cambio de stock según el tipo de movimiento.
- Impide que el stock quede negativo.
- Impide movimientos `loan` y `return` sobre artículos que no sean herramientas.
- Rechaza el movimiento si el artículo no existe o no cumple las condiciones.

### `prevent_inventory_movement_changes()`

Disparador `BEFORE UPDATE OR DELETE` de `inventory_movements`.
Impide modificar o borrar movimientos existentes. Las correcciones deben registrarse como
nuevos movimientos.

## Reglas para cambios futuros

1. Actualizar primero este documento y `data/schema.sql`.
2. Usar nombres explícitos para restricciones e índices cuando sean necesarios para operaciones futuras.
3. Mantener eliminaciones restringidas en relaciones operativas importantes; documentar cualquier cascada.
4. Registrar movimientos de inventario para producir cambios de stock auditables.
5. Agregar migraciones versionadas antes de modificar una base existente en producción.
6. No usar borrado físico en `inventory_movements`; crear movimientos correctivos.

## Evolución hacia ERP industrial

**Estado:** planificación aprobada para una empresa individual. Las entidades y módulos descritos en
esta sección son propuestas hasta que existan en `schema.sql` y en una migración versionada.

### Principios de evolución

- Mantener PostgreSQL como fuente única de verdad y evolucionar mediante cambios aditivos.
- No introducir multiempresa ni columnas `company_id` en las tablas existentes.
- Mantener `TEXT` para proyectos e inventario y `BIGINT GENERATED ALWAYS AS IDENTITY` para
  identificadores internos existentes.
- Conservar los valores de `production_stages` del `0` al `5`; no reemplazarlos por operaciones
  detalladas de fabricación.
- Conservar `projects` como eje comercial y industrial del proyecto.
- Mantener `inventory_movements` como libro append-only y preservar su disparador. Las correcciones
  deben ser movimientos nuevos.
- Conservar `NUMERIC(14, 2)` para importes y `NUMERIC(14, 3)` para cantidades de inventario.
- Integrar toda nueva funcionalidad con las tablas vigentes; no crear una segunda fuente de verdad
  para proyectos, existencias o historial de etapas.
- Aplicar migraciones pequeñas, reversibles cuando sea posible, con pruebas y actualización
  simultánea de `schema.sql` y este documento.

### Arquitectura objetivo

Se recomienda un monolito modular con NestJS y Fastify, PostgreSQL como base de datos, Redis y
BullMQ para procesos asíncronos, almacenamiento compatible con S3/MinIO y API REST documentada
con OpenAPI. El stack recomendado no modifica por sí mismo el repositorio actual y debe validarse
contra las tecnologías ya instaladas.

Los módulos lógicos serán:

- Core y seguridad: usuarios, roles, permisos, sesiones, parámetros y auditoría.
- Comercial y compras: clientes, contactos, cotizaciones, proveedores y órdenes de compra.
- Proyectos e ingeniería: contratos, cotizaciones, documentos técnicos, planos y revisiones.
- Producción: órdenes, operaciones, centros de trabajo, programación y tiempos.
- Inventario: artículos, existencias, movimientos, reservas y préstamos.
- Calidad y mantenimiento: inspecciones, hallazgos, equipos, planes y órdenes.
- Finanzas y reportes: pagos, cuentas pendientes, costos, margen, caja y indicadores.

La contabilidad legal/fiscal completa se debe validar contra las obligaciones aplicables y no debe
presentarse como incluida hasta que se defina su alcance.

### Extensiones propuestas

Los nombres siguientes son propuestas de diseño y no representan tablas existentes:

- **Seguridad y auditoría:** `users`, `roles`, `permissions`, `user_roles`, `role_permissions`
  y `audit_events`.
- **Comercial y compras:** `client_contacts`, `suppliers`, `supplier_contacts`, `quotes`,
  `quote_items`, `purchase_orders`, `purchase_order_items`, `goods_receipts` y
  `goods_receipt_items`.
- **Ingeniería y producción:** `bill_of_materials`, `bill_of_material_items`,
  `production_orders`, `work_centers`, `operation_definitions`, `production_order_operations`,
  `operation_assignments`, `labor_time_entries`, `material_reservations`,
  `quality_inspections` y `quality_findings`.
- **Inventario:** `warehouses`, `inventory_locations`, `inventory_balances`, `tool_loans`
  y `tool_loan_items`.
- **Finanzas:** `payment_accounts`, `payments`, `receivables`, `payables`,
  `project_cost_entries` y `cost_categories`.

Los campos históricos de texto `actor` y `recorded_by` deben mantenerse. Cuando se agreguen usuarios,
puede añadirse una referencia opcional a `users`, sin convertir datos antiguos a usuarios ficticios.

### Relaciones operativas objetivo

- Una recepción aprobada debe crear el movimiento `entry` correspondiente a través de una sola
  transacción.
- Las listas de materiales son previsiones, no movimientos de existencias.
- Las reservas separan disponibilidad sin reducir existencias físicas si esa es la política elegida.
- El consumo real debe producir un movimiento `exit` asociado al proyecto y la orden de producción.
- Las devoluciones y correcciones deben crear movimientos nuevos.
- Los préstamos deben relacionar herramientas prestadas y devueltas con el préstamo original y
  sus movimientos existentes. No deben duplicar ni neutralizar el efecto del disparador de stock.
- El costo unitario aplicado debe conservarse en cada movimiento o documento; los datos históricos
  no se recalculan al cambiar el costo actual del artículo.

### Transacciones críticas

Registrar un movimiento de inventario debe ser una transacción PostgreSQL única: insertar el movimiento
permite que el disparador aplique el cambio de stock y cualquier validación fallida revierte toda la
operación. El servicio no debe actualizar `inventory_items.stock` directamente.

Antes de producción se deben probar retiros concurrentes, stock negativo, restricciones por
herramientas y la inmunidad de `inventory_movements` a cambios y eliminaciones. También debe
comprobarse que el bloqueo o actualización atómica del disparador sea seguro bajo concurrencia.

### Flujo industrial objetivo

1. Comercial registra cliente, cotización, alcance y condiciones.
2. Una cotización aprobada se convierte en proyecto o contrato conservando su identidad.
3. Ingeniería adjunta planos y aprobaciones y prepara la lista de materiales.
4. Planeación crea órdenes de producción y operaciones por centro de trabajo.
5. Almacén reserva disponibilidad y activa compras de faltantes.
6. Compras registra la recepción y genera el movimiento de entrada.
7. Producción registra tiempos, consumos reales e inicio y fin de operaciones.
8. Calidad inspecciona y registra no conformidades o liberaciones.
9. Entrega actualiza el estado macro del proyecto y documenta la entrega.
10. Finanzas consolida anticipos, pagos, compras y costos para calcular margen.

### Plan de implementación

- **Fase 0 — Base actual:** respaldar, revisar el SQL real, probar integridad y concurrencia, y
  preparar migraciones versionadas con rollback donde sea viable.
- **Fase 1 — Núcleo:** usuarios, roles, permisos, autenticación, auditoría y documentos.
- **Fase 2 — Compras y almacén:** proveedores, compras, recepciones, almacenes opcionales,
  préstamos y alertas de stock.
- **Fase 3 — Ingeniería y producción:** listas de materiales, órdenes, operaciones, tiempos y
  consumos integrados con las seis etapas macro.
- **Fase 4 — Calidad y mantenimiento:** inspecciones, hallazgos, equipos y mantenimientos.
- **Fase 5 — Finanzas:** pagos, cuentas pendientes, costos reales y rentabilidad por proyecto.
- **Fase 6 — Indicadores:** carga de planta, compras pendientes, rotación, desviaciones y exportaciones.

Cada fase debe desplegarse independientemente y incluir migración, pruebas automatizadas,
validaciones de permisos en backend y actualización documental.

### Pruebas obligatorias antes de expandir el ERP

- Migrar una copia real y validar conteos, relaciones y datos.
- Mantener los seis valores de `production_stages`.
- Probar todos los tipos de `inventory_movements`.
- Mantener bloqueados `UPDATE` y `DELETE` de movimientos.
- Impedir stock negativo con solicitudes simultáneas.
- Permitir `loan` y `return` únicamente sobre herramientas.
- Validar las eliminaciones `RESTRICT`, `CASCADE` y `SET NULL`.
- Comprobar permisos en backend, no solo en el frontend.
- Recuperar el entorno desde un respaldo.
- Conciliar reportes financieros con documentos y movimientos de origen.

### Decisiones pendientes

Antes de diseñar nuevas tablas deben confirmarse:

1. Si existen uno o varios almacenes físicos.
2. Qué método valora el inventario: promedio ponderado, FIFO u otro.
3. Si las órdenes de producción se generan por proyecto, por producto o ambos.
4. Si se requiere control de lotes, series o trazabilidad.
5. Qué áreas y cargos tendrán usuarios y aprobaciones.
6. Si el ERP llevará facturación o contabilidad o se integrará con un sistema externo.
7. Qué moneda, impuestos y reglas de nómina aplican.
8. Qué equipos requieren mantenimiento preventivo.

Estas decisiones no deben codificarse como supuestos en constraints o migraciones.
