-- Criar enum para tipo de usuario
create type user_role as enum ('cliente', 'lojista');

-- Criar enum para status do cupom de usuario
create type user_coupon_status as enum ('disponivel', 'resgatado', 'expirado');

-- PROFILES
create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  nome text null,
  tipo_usuario user_role not null default 'cliente',
  pontos_masters integer default 0
);
alter table public.profiles enable row level security;
create policy "Public profiles are viewable by everyone." on profiles for select using (true);
create policy "Users can insert their own profile." on profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile." on profiles for update using (auth.uid() = id);

-- STORES
create table public.stores (
  id uuid not null default gen_random_uuid() primary key,
  id_lojista uuid not null references public.profiles(id) on delete cascade,
  nome text not null,
  categoria text null,
  latitude double precision null,
  longitude double precision null,
  endereco text null,
  logo_url text null
);
alter table public.stores enable row level security;
create policy "Stores viewable by everyone." on stores for select using (true);
create policy "Lojistas can insert own store." on stores for insert with check (auth.uid() = id_lojista and exists (select 1 from profiles where id = auth.uid() and tipo_usuario = 'lojista'));
create policy "Lojistas can update own store." on stores for update using (auth.uid() = id_lojista);

-- COUPONS
create table public.coupons (
  id uuid not null default gen_random_uuid() primary key,
  id_loja uuid not null references public.stores(id) on delete cascade,
  titulo text not null,
  descricao_regras text null,
  desconto_percentual integer not null,
  quantidade_total integer not null,
  quantidade_disponivel integer not null,
  data_validade timestamp with time zone not null,
  is_premium boolean default false
);
alter table public.coupons enable row level security;
create policy "Coupons viewable by everyone." on coupons for select using (true);
create policy "Lojistas can insert coupons to their stores" on coupons for insert with check (
  exists (
    select 1 from public.stores 
    where id = coupons.id_loja 
    and id_lojista = auth.uid()
  )
);
create policy "Lojistas can update coupons" on coupons for update using (
  exists (
    select 1 from public.stores 
    where id = coupons.id_loja 
    and id_lojista = auth.uid()
  )
);

-- USER_COUPONS (Carteira)
create table public.user_coupons (
  id uuid not null default gen_random_uuid() primary key,
  id_usuario uuid not null references public.profiles(id) on delete cascade,
  id_cupom uuid not null references public.coupons(id) on delete cascade,
  codigo_qr text not null unique default gen_random_uuid()::text,
  status user_coupon_status not null default 'disponivel',
  data_resgate timestamp with time zone null
);
alter table public.user_coupons enable row level security;

-- Cliente lendo e criando
create policy "Users can view their own coupons" on user_coupons for select using (auth.uid() = id_usuario);
create policy "Users can insert their own coupons" on user_coupons for insert with check (auth.uid() = id_usuario);

-- Lojista atualizando os cupons resgatados (quando ler QRCode)
create policy "Lojistas can update user coupons specific to their stores" on user_coupons for update using (
  exists (
    select 1 from public.coupons c
    join public.stores s on s.id = c.id_loja
    where c.id = user_coupons.id_cupom
    and s.id_lojista = auth.uid()
  )
);
create policy "Lojistas can select user coupons specific to their stores" on user_coupons for select using (
  exists (
    select 1 from public.coupons c
    join public.stores s on s.id = c.id_loja
    where c.id = user_coupons.id_cupom
    and s.id_lojista = auth.uid()
  )
);

-- Trigger after insert in auth.users
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, nome, tipo_usuario)
  values (new.id, new.raw_user_meta_data->>'nome', 'cliente');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
