-- One-time landing plans. Local until a remote apply is authorized.
-- Does not rewrite 20261116230000_commercial_ledger.sql.
-- stripe_price_id stays empty until sandbox Price ids are stored.

update public.commercial_offer_versions
set active = false
where id in (
  '11111111-1111-4111-8111-111111111112',
  '22222222-2222-4222-8222-222222222222'
);

update public.commercial_offers
set active = false
where id in (
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222221'
);

insert into public.commercial_offers (id, code, display_name, kind) values
  (
    '44444444-4444-4444-8444-444444444441',
    'single_course',
    'Single course',
    'one_time'
  ),
  (
    '55555555-5555-4555-8555-555555555551',
    'course_pack_3',
    '3-course pack',
    'one_time'
  );

insert into public.commercial_offer_versions (
  id, offer_id, version, credits, currency, amount_cents, stripe_price_id,
  provisional, active
) values
  (
    '44444444-4444-4444-8444-444444444442',
    '44444444-4444-4444-8444-444444444441',
    1, 1, 'usd', 1199, null, true, true
  ),
  (
    '55555555-5555-4555-8555-555555555552',
    '55555555-5555-4555-8555-555555555551',
    1, 3, 'usd', 2999, null, true, true
  );
