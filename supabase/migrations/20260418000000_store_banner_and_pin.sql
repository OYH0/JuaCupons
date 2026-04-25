-- Add banner_url and pin_config to stores
alter table public.stores
  add column if not exists banner_url text null,
  add column if not exists pin_config jsonb null;

-- Create bucket for store banners (reuses same access policies pattern as store-logos)
insert into storage.buckets (id, name, public)
values ('store-banners', 'store-banners', true)
on conflict (id) do update set public = true;

drop policy if exists "Anyone can view banners" on storage.objects;
create policy "Anyone can view banners" on storage.objects
  for select to public
  using (bucket_id = 'store-banners');

drop policy if exists "Lojistas can upload banners" on storage.objects;
create policy "Lojistas can upload banners" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'store-banners' and
    (auth.uid() in (select id from profiles where tipo_usuario = 'lojista')
     or auth.uid() in (select id from profiles where tipo_usuario = 'master'))
  );

drop policy if exists "Lojistas can update banners" on storage.objects;
create policy "Lojistas can update banners" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'store-banners' and
    (auth.uid() in (select id from profiles where tipo_usuario = 'lojista')
     or auth.uid() in (select id from profiles where tipo_usuario = 'master'))
  );
