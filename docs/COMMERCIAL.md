# Base comercial

Stripe y los créditos viven en FastAPI y en Postgres. El navegador solo llama a `/api/v1/billing/*`. No hay fallback a `DemoStore`. Si Supabase o Stripe no están configurados, esas rutas responden 503.

La landing y el pedido de esta etapa usan dos pagos únicos: un curso a US$11.99 y un pack de 3 a US$29.99, IVA incluido, sin suscripción. Eso se aparta de `BR-SUB-001`, `BR-SUB-003` y `BR-CRD-002`. Queda registrado como `DEC-026`.

`COMMERCIAL_GATE_ENABLED` se enciende en local cuando la migración y Stripe de sandbox están listos. Sin saldo, elegir una learning path lleva a `/checkout` antes de generar. El hold de 1 crédito sigue en `approve_blueprint`. El retorno del navegador no acredita.

## Variables

Nombres solamente. Los valores van en el entorno, nunca en el chat.

API (`apps/api/.env`):

- `STRIPE_SECRET_KEY`: clave secreta de sandbox (`sk_test_`).
- `STRIPE_WEBHOOK_SECRET`: secreto del endpoint de webhooks (`whsec_`).
- `COMMERCIAL_GATE_ENABLED`: `true` en local para exigir saldo antes de generar.
- `PUBLIC_SITE_URL`: origen al que Stripe devuelve al usuario, sin barra final. En local, `http://localhost:3000`.
- `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`: ya usadas por el API. La service role no sale del servidor.

Web (`apps/web/.env.local`):

- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: clave publicable de sandbox (`pk_test_`). Es el único valor de Stripe que puede vivir en el navegador.

## Datos

Migraciones locales:

- `supabase/migrations/20261116230000_commercial_ledger.sql`
- `supabase/migrations/20261221140000_one_time_course_offers.sql`

No se aplican al proyecto remoto sin autorización explícita.

Ofertas activas:

- `single_course`, 1199 centavos USD, 1 crédito, versión `44444444-4444-4444-8444-444444444442`
- `course_pack_3`, 2999 centavos USD, 3 créditos, versión `55555555-5555-4555-8555-555555555552`
- tarifa `course_build`, 1 crédito

La suscripción sandbox y el pago único de 1100 centavos quedan inactivos. `stripe_price_id` queda vacío. Checkout responde 409 hasta que una versión activa tenga un price id de sandbox.

Para cambiar un precio o una cantidad, se inserta una versión nueva y se desactiva la anterior. No se reescribe la fila que ya usaron pagos o grants. No hay job de vencimiento ni crédito de bienvenida. `expires_at` queda nulo.

Las funciones `grant_credits`, `reserve_credits`, `confirm_reservation`, `release_reservation`, `refund_reservation_for_course` y `apply_commercial_event` tienen `search_path` fijo. `EXECUTE` está revocado para `PUBLIC`, `anon` y `authenticated`. Solo `service_role` ejecuta las que el API necesita. `grant_credits` no se otorga a `service_role`: la llama la función del evento.

Un evento ya `processed` responde 200 y no vuelve a acreditar. Si el procesamiento falla, la fila queda `failed`, la respuesta es 500 y Stripe reintenta el mismo evento. El grant usa la clave `(source_type, source_id)`. El pack suma 3 créditos. Cada generación confirmada reserva y consume 1. Un fallo técnico definitivo restituye 1 (`BR-CRD-007`).

Un `charge.refunded` marca el pago como `refunded`. No devuelve créditos.

## Checkout embebido

`POST /api/v1/billing/checkout` crea una Checkout Session con `ui_mode=embedded_page`, `mode=payment` y `return_url` hacia `/checkout/return`. No envía `payment_method_types`: Stripe muestra los métodos habilitados en el Dashboard. La respuesta es `client_secret`, no una URL de redirección.

`GET /api/v1/billing/checkout/session` informa el estado de la sesión. No acredita.

Pantallas: `/checkout`, `/checkout/declined`, `/plans`. `/account` sigue mostrando saldo y pagos.

## Sandbox

1. Cuenta Stripe en modo test. No usar claves live.
2. Crear dos Products/Prices one-time en USD: 11.99 y 29.99.
3. Guardar los price id en las versiones activas, por SQL, después de aplicar la migración cuando esté autorizado:

```sql
update public.commercial_offer_versions
set stripe_price_id = 'price_...'
where id = '44444444-4444-4444-8444-444444444442';

update public.commercial_offer_versions
set stripe_price_id = 'price_...'
where id = '55555555-5555-4555-8555-555555555552';
```

4. Dashboard → Payment methods: activar los métodos que se quieran ofrecer. Stripe mostrará los elegibles según moneda y dispositivo.
5. En el API, completar `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` y `PUBLIC_SITE_URL`. En la web, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.
6. Reenviar los eventos al API:

```text
stripe listen --forward-to localhost:8000/api/v1/billing/webhook
```

El secreto que imprime ese comando es `STRIPE_WEBHOOK_SECRET`. En el deploy, el endpoint es el origen público más `/api/v1/billing/webhook`.

7. Con una cuenta permanente, elegir una learning path. Si el saldo es 0, Auteur abre `/checkout`. Completar el pago de prueba `4242 4242 4242 4242`. La tarjeta `4000 0000 0000 0002` rechaza el cobro.
8. El saldo cambia cuando el webhook quedó `processed`, no porque el navegador volvió de Stripe.
9. Reenviar un evento fallido con `stripe events resend evt_...`. Un evento ya procesado no acredita de nuevo.

## Pendiente

- Aplicar las migraciones comerciales en el Postgres local autorizado y, más adelante, en el remoto.
- Completar claves, Price IDs y webhook de sandbox.
- Cobros live.
- Vencimiento, acumulación y beneficio de bienvenida.
- Si el modelo de suscripción del MVP reemplaza estos pagos únicos.
