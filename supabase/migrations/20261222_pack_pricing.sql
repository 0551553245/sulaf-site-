-- Packs of 6: the customer mixes flavors within one size. Orders sent with
-- packs=true are priced per pack. Orders without it keep the old per-bottle path,
-- so the live site keeps working until the pack store is published.
alter table public.prices add column if not exists pack_price int check (pack_price > 0);
update public.prices set pack_price = 72 where size = 250;
update public.prices set pack_price = 123 where size = 330;
alter table public.flavors add column if not exists in_packs boolean not null default false;
insert into public.flavors (key, name_ar, name_en) values ('orig', 'النكهة الأصلية', 'Original') on conflict (key) do nothing;
update public.flavors set in_packs = key in ('grape', 'orig', 'pine');

create or replace function public.create_order(p jsonb, p_channel text)
 returns table(ref text, subtotal integer, shipping integer, total integer)
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare
  it jsonb; lines jsonb := '[]'::jsonb; sub int := 0; n int; sz int; fl text; pr numeric; pk int;
  s public.settings; sh int; r text; nm text; ph text; ad text;
  packs boolean := coalesce(p->'packs' = 'true'::jsonb, false);
begin
  if p_channel not in ('online','whatsapp') then raise exception 'bad channel'; end if;
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') = 0 or jsonb_array_length(p->'items') > 20 then
    raise exception 'bad items'; end if;
  for it in select * from jsonb_array_elements(p->'items') loop
    fl := it->>'f'; sz := (it->>'s')::int; n := (it->>'n')::int;
    select case when packs then round(pack_price / 6.0, 2) else price end into pr from public.prices where size = sz;
    if pr is null or n is null or n < 1 or n > 200
      or not exists (select 1 from public.flavors where key = fl and (in_packs or not packs)) then
      raise exception 'bad item'; end if;
    if not packs then sub := sub + (pr * n)::int; end if;
    lines := lines || jsonb_build_object('f', fl, 's', sz, 'n', n, 'price', pr,
      'name', (select name_ar from public.flavors where key = fl));
  end loop;
  if packs then
    -- whole packs per size, and at most 10 packs per order
    if exists (select 1 from jsonb_array_elements(lines) l group by l->>'s' having sum((l->>'n')::int) % 6 <> 0) then
      raise exception 'bad pack'; end if;
    select sum((l->>'n')::int) / 6 into pk from jsonb_array_elements(lines) l;
    if pk > 10 then raise exception 'too many packs'; end if;
    select sum(q.b / 6 * pp.pack_price)::int into sub
      from (select (l->>'s')::int as size, sum((l->>'n')::int) as b from jsonb_array_elements(lines) l group by 1) q
      join public.prices pp on pp.size = q.size;
  end if;
  nm := left(btrim(coalesce(p->>'name','')), 80);
  ph := left(regexp_replace(coalesce(p->>'phone',''), '[^0-9]', '', 'g'), 20);
  ph := regexp_replace(ph, '^966', '0');
  ad := left(btrim(coalesce(p->>'address','')), 250);
  if nm = '' or ad = '' or ph !~ '^05[0-9]{8}$' then raise exception 'bad customer'; end if;
  select * into s from public.settings;
  sh := case when sub >= s.free_shipping_from then 0 else s.shipping_fee end;
  r := 'SL-' || upper(to_hex((extract(epoch from now())*1000)::bigint)) || upper(encode(gen_random_bytes(2),'hex'));
  insert into public.orders (ref, user_id, items, subtotal, shipping, total, name, phone, city, district, address, location, note, lang, channel, payment_status)
  values (r, auth.uid(), lines, sub, sh, sub + sh, nm, ph,
    left(p->>'city',60), left(p->>'district',80), ad, left(p->>'location',120), left(p->>'note',250),
    case when p->>'lang' = 'en' then 'en' else 'ar' end, p_channel,
    case when p_channel = 'whatsapp' then 'not_required' else 'pending' end);
  if auth.uid() is not null then
    insert into public.profiles (id, name, phone, city, district, address, updated_at)
    values (auth.uid(), nm, ph, left(p->>'city',60), left(p->>'district',80), ad, now())
    on conflict (id) do update set name = excluded.name, phone = excluded.phone, city = excluded.city,
      district = excluded.district, address = excluded.address, updated_at = now();
  end if;
  return query select r, sub, sh, sub + sh;
end $function$;
