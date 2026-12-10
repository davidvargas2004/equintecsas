# Integración ERP → Siigo (el ERP manda el inventario)

**Principio de diseño:** el ERP es la fuente de verdad del inventario, Siigo es el libro contable. Ningún documento puede perderse, duplicarse ni enviarse fuera de orden.

> Basado en la documentación pública de Siigo API (developers.siigo.com): introducción, Partner Id, idempotencia, bloqueo de usuarios, manejo de errores y facturación electrónica. Ver la sección final "Lo que falta verificar".

---

## 1. Contexto: ¿qué va a Siigo y qué no?

- La **cotización** es un documento comercial: no mueve inventario ni genera asientos. Se queda en el ERP.
- Cuando el cliente aprueba, el ERP crea la **factura real** en Siigo con `POST /invoices` usando los mismos datos de la cotización.
- En la pantalla de Siigo Nube existe el botón "Facturar" para convertir cotización en factura, pero en la documentación de la API no se encontró un endpoint de conversión. Solo aparece `/quotations` con crear, consultar, actualizar y borrar.

### Flujo de venta

1. Cotización en el ERP, aprobada por el cliente.
2. El ERP envía `POST /invoices` con `Idempotency-Key` = ID del documento del ERP.
3. Siigo responde con ID y número de factura; el ERP los guarda y los enlaza con la cotización.
4. Cobro → recibo de caja (`/vouchers`).
5. Devolución → nota crédito (`/credit-notes`).

---

## 2. Opción B: el ERP controla el inventario, Siigo contabiliza

Siigo igual necesita los movimientos para calcular **costo de ventas** y el saldo de la cuenta de inventarios.

### B1: Siigo como espejo (recomendada)

Los productos en Siigo mantienen control de inventario y el ERP envía todos los movimientos con efecto contable:

- Ventas: `/invoices`
- Compras: `/purchases`
- Devoluciones de venta: `/credit-notes`

Siigo genera solo el costo de ventas y los asientos. El stock operativo (bodega, picking, alertas) sigue siendo el del ERP.

### B2: productos sin control de inventario en Siigo

El ERP tendría que enviar costos y movimientos como comprobantes contables (`/journals`). Más trabajo, más riesgo de errores. No recomendada.

### Reglas para que B1 no se desfase

1. **Orden cronológico:** la compra llega a Siigo antes que la venta de esa mercancía.
2. **Nadie toca el stock directamente en Siigo:** todo movimiento nace en el ERP.
3. **Mismo método de costeo** en ambos lados (ej. costo promedio). Confirmar con el contador.
4. **Mismos códigos** de producto y bodega en ambos sistemas.

### Hueco a vigilar

En los recursos de la API revisados no aparecen **ajustes de inventario ni traslados entre bodegas**. Pueden existir en la referencia detallada. Si no existen, los ajustes por conteo físico, mermas y traslados habría que registrarlos manualmente en Siigo o enviar su efecto como comprobante contable (aprobado por el contador).

---

## 3. Arquitectura

```
ERP (negocio) ──► Outbox ──► Dispatcher ──► Rate limiter ──► Siigo API
                    │            │                              │
                    │            ├─► Preflight (validación)     │
                    │            ├─► Mapeo de catálogos         │
                    ▼            ▼                              ▼
              Estado por doc  Bandeja del contador      Conciliación diaria
```

### 3.1 Outbox transaccional (que nada se pierda)

Al confirmar una venta, compra o devolución, el ERP guarda el documento y su fila en `siigo_outbox` **en la misma transacción de base de datos**. Nunca se llama a Siigo dentro de la transacción del negocio.

### 3.2 Máquina de estados por documento

`PENDIENTE → VALIDADO → ENVIANDO → SINCRONIZADO`

Ramas: `REINTENTO` (fallos temporales) y `REQUIERE_REVISIÓN` (error de datos que solo un humano arregla).

Guardar por documento: ID y número de Siigo, hash del payload, intentos, último error y fechas.

### 3.3 Orden y dependencias

- La **compra** debe estar sincronizada antes de la **venta** de esa mercancía.
- La **nota crédito** requiere su factura sincronizada. Si la factura es electrónica, además debe estar enviada a la DIAN.
- Cliente y productos deben existir en Siigo antes de cualquier documento ("asegurar tercero").

Implementar una cola **ordenada por empresa** y un chequeo de dependencias: un documento no sale hasta que sus prerrequisitos estén en `SINCRONIZADO`.

### 3.4 Idempotencia

- El header `Idempotency-Key` aplica a POST de **facturas, notas crédito, comprobantes contables y recibos de caja**.
- Debe ser alfanumérico, sin espacios ni caracteres especiales. La documentación indica máximo 30 caracteres en una página y 32 en otra: usar **30**.
- Usar una clave determinística derivada del ID del documento del ERP.
- No enviar el header en GET, PUT ni DELETE.
- **Las compras no están en la lista de idempotencia.** Ante un timeout en una compra, primero consultar en Siigo si ya existe y solo reenviar si no está.
- Un timeout deja el documento en estado **desconocido**, no fallido.

### 3.5 Clasificación de errores

Tipo | Ejemplos | Acción

Temporal | `requests_limit`, `request_timeout`, `service_unavailable`, 5xx | Reintento con espera exponencial y jitter

Autenticación | `unauthorized` | Renovar token una vez; si persiste, alerta (puede ser bloqueo)

Datos | `invalid_total_payments`, `invalid_reference`, `blocked_transactions` | **No reintentar.** A la bandeja del contador

**Bloqueo de usuario:** si en 7 días más del 80% de los requests son errores, Siigo bloquea temporalmente el usuario API. Con preflight y sin reintentos ciegos la tasa de error debería estar cerca de 0%. Poner alerta entre 10% y 20%.

### 3.6 Preflight: validar antes de enviar

Replicar en el ERP las reglas de Siigo:

- Suma de `payments` = total de la factura. Cálculo por ítem, con redondeo a 2 decimales:

- `ValorBase = Redondear(Cantidad * ValorUnitario - Descuento, 2)`
- `IVA = Redondear((ValorBase * %IVA) / 100, 2)`
- `TotalItem = Redondear(ValorBase + IVA, 2)`
- Máximo 500 ítems por factura o nota crédito.
- Máximo 3 impuestos por ítem; no repetir el mismo tipo; no enviar IVA y Ad Valorem juntos; no enviar reteIVA/reteICA en los ítems.
- El tercero debe tener al menos un contacto (máximo 10).
- Comprobantes contables: débitos = créditos y cuentas existentes.
- Facturas y notas crédito electrónicas: no admiten fecha anterior a la actual; ventana de 10 días.
- Período contable abierto (`blocked_transactions`): cachear la fecha de cierre.
- Resolución DIAN vigente en fecha y consecutivo.
- Códigos sin espacios ni comillas simples; identificación, nombre y correo con formatos válidos.
- Si se envía bodega: el producto debe manejar inventario (`product_settings`) y la empresa debe tener bodegas activas (`warehouse_settings`).
- IDs de catálogo activos (`parameter_inactive`, `invalid_reference`).

### 3.7 Rate limiting

- Límite: **100 peticiones por minuto por empresa** en producción; **10 por minuto** en la empresa de pruebas.
- Token bucket por empresa con margen (ej. 80/min).
- Un solo token de autenticación compartido, renovado de forma proactiva, para que el login no consuma cupo.
- Timeout del cliente de **120 segundos o más** (recomendación de Siigo para creación de comprobantes).

### 3.8 Capa de mapeo

Tablas explícitas:

- SKU del ERP ↔ producto de Siigo
- Cliente ↔ tercero
- Impuestos, formas de pago, bodegas, centros de costo, tipos de comprobante, vendedores

Una sincronización nocturna de catálogos detecta elementos desactivados en Siigo antes de que fallen documentos.

### 3.9 Conciliación

- **Diaria:** documentos del ERP vs. Siigo por rango de fechas (conteo y totales).
- **Mensual:** valor del inventario del ERP vs. saldo de la cuenta de inventarios en el balance de prueba de Siigo, con el método de costeo alineado.
- Toda diferencia aparece en un tablero con el documento responsable.

### 3.10 Experiencia del contador

Una pantalla con:

- Documentos por estado
- Errores en español contable (ej. "El período está cerrado, pide al administrador que lo revise")
- Botón de reintentar
- Enlace al documento en Siigo
- Aprobación individual o por lote
- Bitácora de auditoría

**Modo aprobación** al inicio; **modo automático** cuando el contador tenga confianza.

---

## 4. Requisitos de la API

Requisito | Detalle

Header `Partner-Id` | En todos los requests. Nombre de la aplicación, 3 a 100 caracteres alfanuméricos, sin espacios ni caracteres especiales. Mismo valor para todas las empresas. Siigo bloquea a quien no envíe información real.

Header `Idempotency-Key` | Ver 3.4.

Límite de peticiones | 100/min por empresa (producción), 10/min (pruebas).

Timeout recomendado | 120 s o más.

Formato de errores | `{ "Status", "Errors": [ { "Code", "Message", "Params", "Detail" } ] }`

Facturación electrónica | Las facturas pueden enviarse a la DIAN y por correo desde su creación vía API, o enviarse luego manualmente desde Siigo Nube. Decidir con el contador.

---

## 5. Boceto del despachador

```
def dispatch(doc):
    if not deps_synced(doc):            return defer(doc)
    problems = preflight(doc)           # reglas locales
    if problems:                        return to_review(doc, humanize(problems))
    payload = map_to_siigo(doc)         # catálogos
    key = idem_key(doc.id)              # <= 30, alfanumérica
    limiter.acquire(doc.company_id)
    try:
        res = siigo.post(doc.endpoint, payload, headers={
            "Partner-Id": PARTNER_ID, "Idempotency-Key": key}, timeout=120)
        mark_synced(doc, res.id, res.number)
    except Temporary:                   schedule_retry(doc, backoff_jitter())
    except Timeout:                     mark_unknown(doc)  # verificar antes de reenviar
    except DataError as e:              to_review(doc, humanize(e))
```

---

## 6. Puesta en marcha por fases

1. **Modo sombra:** el ERP genera los payloads pero no envía; se comparan con lo que los contadores digitan a mano.
2. **Empresa de pruebas** de Siigo, con pruebas de contrato.
3. **Piloto** con un solo tipo de documento (compras, luego ventas) en modo aprobación.
4. Notas crédito, recibos de caja y conciliación.
5. Modo automático.

Las credenciales de cada empresa van cifradas en un gestor de secretos.

---

## 7. Lo que falta verificar

- **Autenticación:** de memoria, `POST https://api.siigo.com/auth` con `username` y `access_key`, token Bearer de unas 24 horas. Confirmar en la referencia.
- **Campos exactos** de `/invoices`, `/purchases`, `/credit-notes`, `/vouchers`.
- **Ajustes de inventario y traslados entre bodegas:** confirmar con Siigo si existe endpoint.
- **Conversión cotización → factura por API:** no encontrada en la documentación revisada.
- **Método de costeo** de Siigo y su alineación con el del ERP (validar con el contador).

---

## 8. Siguiente paso

Definir lenguaje y base de datos del ERP para escribir la tabla `outbox`, el cliente de Siigo con renovación de token y el limitador de tasa.