# Chaski — documentación (Spec Kit)

Todo está dentro de `.specify/`. La base del proyecto es la [constitución](../../memory/constitution.md).

## De un vistazo

[![Arquitectura general](arquitectura/arquitectura-general.png)](arquitectura/arquitectura.md)

## Flujo de Spec Kit (en este orden)

| Paso | Documento | Qué responde |
|---|---|---|
| 1 | [constitución](../../memory/constitution.md) | Principios que no se rompen |
| 2 | [spec.md](spec.md) | Roles, historias, requisitos funcionales y no funcionales |
| 3 | [plan.md](plan.md) | Contexto técnico, estructura y fases |
| 3 | [research.md](research.md) | Cuotas y decisiones técnicas |
| 3 | [data-model.md](data-model.md) | Tablas, relaciones y reglas |
| 3 | [contracts/api-v1.md](contracts/api-v1.md) | Todas las rutas de la API |
| 3 | [quickstart.md](quickstart.md) | Cómo levantarlo en tu computadora |
| 4 | [tasks.md](tasks.md) | Tareas hechas y pendientes |
| 5 | [checklists/requirements.md](checklists/requirements.md) | Control de calidad |

## Arquitectura

| Documento | Qué responde |
|---|---|
| [arquitectura-general.png](arquitectura/arquitectura-general.png) | Todo el sistema y sus tecnologías en una imagen |
| [arquitectura.md](arquitectura/arquitectura.md) | Diagramas, capas, flujos y seguridad |
| [adr/](arquitectura/adr/) | Decisiones de arquitectura, una por archivo |

## Operación

| Documento | Qué responde |
|---|---|
| [guia-de-uso.md](operacion/guia-de-uso.md) | Cómo se usa, rol por rol |
| [pruebas.md](operacion/pruebas.md) | Qué está probado y qué falta |
| [despliegue.md](operacion/despliegue.md) | Publicación automática y manual |
| [infra-cloudflare.md](operacion/infra-cloudflare.md) | Recursos, variables y secretos |
| [correo/apps-script.gs](operacion/correo/apps-script.gs) | Puente de correo con Gmail |

## Ubicación

Spec Kit guarda las especificaciones en `specs/` en la raíz. Este proyecto las guarda en `.specify/specs/`: se cambió la ruta en `scripts/powershell/create-new-feature.ps1`, en las plantillas y en el comando `speckit-specify`. La especificación activa está en `.specify/feature.json`. Si se reinstala o actualiza Spec Kit, hay que repetir ese cambio.
