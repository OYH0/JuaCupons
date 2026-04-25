-- Add banner_url to coupons
alter table public.coupons
  add column if not exists banner_url text null;

-- Create bucket for coupon banners (reuses same access policies pattern as store-banners)
insert into storage.buckets (id, name, public)
values ('coupon-banners', 'coupon-banners', true)
on conflict (id) do update set public = true;

drop policy if exists "Anyone can view coupon banners" on storage.objects;
create policy "Anyone can view coupon banners" on storage.objects
  for select to public
  using (bucket_id = 'coupon-banners');

drop policy if exists "Lojistas can upload coupon banners" on storage.objects;
create policy "Lojistas can upload coupon banners" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'coupon-banners' and
    (auth.uid() in (select id from profiles where tipo_usuario = 'lojista')
     or auth.uid() in (select id from profiles where tipo_usuario = 'master'))
  );

drop policy if exists "Lojistas can update coupon banners" on storage.objects;
create policy "Lojistas can update coupon banners" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'coupon-banners' and
    (auth.uid() in (select id from profiles where tipo_usuario = 'lojista')
     or auth.uid() in (select id from profiles where tipo_usuario = 'master'))
  );
