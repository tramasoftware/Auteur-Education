# DATA_MODEL.md

# Auteur Education

**Versión:** 0.1

**Estado:** Modelo de persistencia del generador, del progreso de lectura, de la base comercial y de la narración de lecciones. La migración de audio está en el repositorio y no se aplica al remoto sin autorización. No cubre biblioteca extra, administración ni respuestas de Knowledge Check.

**Ubicación canónica:** `docs/DATA_MODEL.md`

## Propósito

Describir las tablas que sustituyen el `DemoStore` in-memory para el flujo de generación (solicitud → objetivo → propuestas → Blueprint → curso) y para el progreso de lectura de quien estudia ese curso.

El plano de datos para el navegador sigue siendo FastAPI (DEC-012). El frontend no usa PostgREST ni `service_role`.

## Identificadores y tiempo

- Claves: `uuid` PostgreSQL (`gen_random_uuid()`). La API expone el UUID con guiones (DEC-014).
- Tiempos: `timestamptz`. Tablas mutables tienen `updated_at` vía `public.set_updated_at()`.

## Tablas

### `profiles`

1:1 con `auth.users`. Trigger `private.handle_new_user` inserta el perfil y, si el alta trae datos, copia `first_name`, `last_name`, `birth_date` y `gender`. Esos campos quedan vacíos en un visitante anónimo. No autorizan nada: el acceso sigue saliendo del `id` verificado.

`birth_date` es una fecha que, al momento del alta, corresponde a una edad de 13 a 120 años. `gender` es `female`, `male`, `nonbinary` o `undisclosed`. Si el alta llega por Google y el nombre todavía está vacío, el trigger parte `full_name` en `first_name` y `last_name` y guarda `avatar_url` solo cuando es una URL `https`.

El visitante sin cuenta es un usuario anónimo de Supabase. Al crear la cuenta, el mismo `id` se conserva, o FastAPI mueve las filas si entra a una cuenta que ya existía (DEC-011).

`generated_course_count` es el número de filas en `courses` de ese perfil. Un trigger lo mantiene al insertar, borrar o reasignar un curso. El login lee este campo; no lista la tabla de cursos (DEC-018).

`text_size` es la preferencia de lectura del miembro: `small`, `standard`, `large` o `extra_large`. El valor por defecto es `standard`, que conserva el tamaño actual del texto de una lesson. No autoriza nada.

### `learning_requests`

Equivalente a `LearningRequestRecord` sin las versiones de objetivo.

`interpretation`, `compatibility`, `precision`, `proposal_set` y `selected_precision` son JSONB. `blueprint_id` y `course_id` son UUID denormalizados **sin FK cruzada** (evitan ciclos con `blueprints.request_id` y `courses.request_id`).

### `objective_versions`

Una fila por versión. UNIQUE `(learning_request_id, version)`. `confirmed` sostiene `BR-OBJ-010`: el sistema marca la versión al formularla (`DEC-021`). No hay una pantalla de confirmación.

### `blueprints`

UNIQUE `request_id` (un Blueprint activo por solicitud; un reintento reutiliza la fila). `course_id` sin FK cíclica.

### `blueprint_versions`

UNIQUE `(blueprint_id, version)`. `visible` e `internal` son JSONB. `internal` no se sirve en el API público de producto.

### `courses`

El build. UNIQUE `blueprint_id` (BR-GEN-012). Estados = `CourseState`.

`completed_at` es el fin de la generación (`BR-GEN-006`). No es la finalización de aprendizaje.

### `modules` / `lessons`

Filas reales del curso, no el plan del Blueprint. `user_id` y `course_id` denormalizados para RLS y listados. El API público de lección responde si `lessons.state = approved` y el borrador está persistido (`DEC-023`). La síntesis, el Knowledge Check y las fuentes agregadas del módulo solo se sirven si `modules.state = published`. RLS no sustituye esa regla. El `id` de la lección se conserva cuando cambia el texto o el orden. Las fuentes no tienen tabla: viven en `lessons.evidence`.

### `lesson_reads`

Una marca por `(user_id, lesson_id)` (`BR-PRG-001`). `read` con `marked_at` solo mientras está leída. La ausencia de fila es «no leída». Borrar la lección o el curso borra la marca. No guarda un porcentaje.

### `course_learning_progress`

Una fila por `(user_id, course_id)`. Última lección abierta, última actividad, `position_revision`, `first_completed_at`, `current_completed_at` y `synthesis_auto_presented_at`. Esos tres tiempos no se reconstruyen solo con las marcas. El porcentaje y el estado `not_started` / `in_progress` / `completed` se calculan al leer: el total es el número de lecciones vigentes y solo cuentan como leídas las lecciones `approved` que el alumno marcó (`BR-PRG-002`, `DEC-023`). El curso de aprendizaje no se completa hasta que el build está `complete`, todos los módulos están `published` y todas las lecciones están marcadas (`BR-PRG-003`).

### `generation_traces`

Una fila por llamada a modelo (`StageTrace`). Sin prompts ni output crudo. DEC-005 sigue ocultando este endpoint en producción.

## Relaciones

```text
auth.users
  └── profiles
        └── learning_requests
              ├── objective_versions
              ├── blueprints
              │     └── blueprint_versions
              ├── courses
              │     ├── modules
              │     │     └── lessons
              │     │           ├── lesson_reads
              │     │           ├── lesson_narrations
              │     │           │     └── lesson_narration_chunks
              │     │           └── lesson_audio_progress
              │     └── course_learning_progress
              └── generation_traces
```

## RLS

RLS está activo en las tablas de dominio, incluidas `lesson_reads` y `course_learning_progress`. `anon` y `authenticated` no tienen grants: el navegador no lee esas tablas. `service_role` escribe después de verificar el JWT. Una policy restrictiva niega el JWT anónimo si esos grants volvieran a existir. Las escrituras de progreso pasan por funciones SQL para que la marca y la finalización se confirmen juntas.

## Fuera de alcance

Biblioteca extra, administración, respuestas de Knowledge Check, TTL de solicitudes anónimas (`BR-ONB-009`). La sesión de Auth sí está en alcance (DEC-011). El progreso de lectura sí está en alcance (DEC-020). La base comercial está descrita abajo. En local, el gate de créditos puede exigir saldo antes de generar (`DEC-026`). La narración de lecciones está en alcance (`DEC-025`); la migración y el bucket privados no se aplican al remoto sin autorización.

## Base comercial

Migraciones locales `supabase/migrations/20261116230000_commercial_ledger.sql` y `supabase/migrations/20261221140000_one_time_course_offers.sql`. FastAPI es el único plano de datos. El navegador no lee estas tablas: `anon` y `authenticated` no tienen grants, y las funciones de saldo solo las ejecuta `service_role`. No se aplican al remoto sin autorización.

Ofertas y tarifas se versionan. Las ofertas activas son pagos únicos: `single_course` a 1199 centavos USD con 1 crédito, y `course_pack_3` a 2999 centavos USD con 3 créditos. La tarifa `course_build` sigue en un crédito. La semilla anterior de 1100 centavos y la suscripción sandbox quedan inactivas. `stripe_price_id` queda vacío. `expires_at` existe y no tiene política de vencimiento. No hay beneficio de bienvenida.

`stripe_events` guarda el comando normalizado. Un evento `processed` no vuelve a acreditar. Un evento `failed` puede reintentarse: la respuesta HTTP es 500 y Stripe reenvía el mismo `event_id`. El grant y el evento se confirman en la misma función SQL. Un reembolso de Stripe marca el pago como `refunded` y no llama a `refund_reservation_for_course`.

Con `COMMERCIAL_GATE_ENABLED` encendido, generar sin saldo responde 409 y confirmar el Blueprint reserva un crédito.

## Narración de lecciones

Migración local `supabase/migrations/20261117200000_lesson_audio.sql`. FastAPI es el único plano de datos. `anon` y `authenticated` no tienen grants.

- `lesson_narrations`: una fila por lección + hash del texto narrado + hash de la configuración TTS. Estados `queued`, `generating`, `ready`, `failed`.
- `lesson_narration_chunks`: fragmentos ordenados, reserva (`leased`, `lease_token`, `lease_expires_at`) y `provider_job_id` por si un adaptador futuro es asíncrono.
- `lesson_audio_progress`: posición y velocidad por usuario y lección. Independiente de `lesson_reads` y de `position_revision`.
- `tts_price_versions`: tarifa opcional por proveedor y modelo. Sin fila activa, el costo estimado queda nulo.

El bucket `lesson-audio` es privado. El objeto se sirve con URL firmada después de autorizar. El audio no consume créditos de curso.
