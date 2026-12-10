# Backend (preparado para una siguiente fase)

Esta capa se mantiene separada de `src/features` para no acoplar la interfaz a la futura implementación de servicios.

- `api/`: contratos HTTP y controladores de entrada.
- `services/`: casos de uso y reglas de negocio.
- `repositories/`: persistencia y acceso a datos.
- `domain/`: entidades y tipos de dominio independientes del framework.

La aplicación actual usa datos demostrativos locales. Al conectar un backend, sustituir el origen de datos desde los adaptadores de `features/erp` sin mover componentes visuales.
