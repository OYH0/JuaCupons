-- ================================================================
-- Checkout foundation (Stripe)
--   - profiles.stripe_customer_id
--   - subscriptions (cliente): mensal R$ 7 / anual R$ 84
--   - banner_campaigns (lojista): publicidade no carrossel home
--   - helper has_active_subscription(uid)
--   - trigger que bloqueia claim de cupom sem assinatura ativa
--   - realtime nas novas tabelas
-- ================================================================

-- 1) Customer Stripe no profile
alter table public.profiles
    add column if not exists stripe_customer_id text unique;

-- 2) Subscriptions (cliente)
create type public.subscription_plan as enum ('mensal', 'anual');
create type public.subscription_status as enum (
    'active', 'trialing', 'past_due', 'canceled', 'incomplete', 'incomplete_expired', 'unpaid', 'paused'
);

create table public.subscriptions (
    id uuid primary key default gen_random_uuid(),
    id_usuario uuid not null unique references public.profiles(id) on delete cascade,
    stripe_subscription_id text unique,
    stripe_price_id text,
    plano public.subscription_plan not null,
    status public.subscription_status not null default 'incomplete',
    current_period_end timestamptz,
    cancel_at_period_end boolean not null default false,
    payment_method text, -- 'card' | 'pix'
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;

create policy "Users can view own subscription" on public.subscriptions
    for select using (auth.uid() = id_usuario);

-- Apenas service_role (edge functions) altera. Cliente não insere/edita direto.
create index subscriptions_status_idx on public.subscriptions (id_usuario, status, current_period_end);

-- 3) Banner campaigns (lojista)
create type public.banner_campaign_status as enum ('pendente', 'ativa', 'encerrada', 'cancelada');

create table public.banner_campaigns (
    id uuid primary key default gen_random_uuid(),
    id_loja uuid not null references public.stores(id) on delete cascade,
    id_cupom uuid references public.coupons(id) on delete set null,
    data_inicio timestamptz not null,
    data_fim timestamptz not null,
    semanas integer not null check (semanas > 0),
    valor_pago_centavos integer not null check (valor_pago_centavos >= 0),
    stripe_payment_intent_id text unique,
    status public.banner_campaign_status not null default 'pendente',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    check (data_fim > data_inicio)
);
alter table public.banner_campaigns enable row level security;

create policy "Lojistas view own banner campaigns" on public.banner_campaigns
    for select using (
        exists (
            select 1 from public.stores s
            where s.id = banner_campaigns.id_loja
              and s.id_lojista = auth.uid()
        )
    );

create policy "Banners ativos são públicos" on public.banner_campaigns
    for select using (
        status = 'ativa'
        and now() between data_inicio and data_fim
    );

create index banner_campaigns_active_idx
    on public.banner_campaigns (status, data_inicio, data_fim);

-- 4) Helper para validar assinatura
create or replace function public.has_active_subscription(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select exists (
        select 1 from public.subscriptions
        where id_usuario = p_user
          and status in ('active', 'trialing')
          and (current_period_end is null or current_period_end > now())
    );
$$;

revoke all on function public.has_active_subscription(uuid) from public;
grant execute on function public.has_active_subscription(uuid) to authenticated;

-- 5) Trigger: bloqueia novo claim sem assinatura ativa
create or replace function public.enforce_subscription_on_claim()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if not public.has_active_subscription(new.id_usuario) then
        raise exception 'subscription_required'
            using hint = 'O usuário precisa de uma assinatura ativa para resgatar cupons.';
    end if;
    return new;
end;
$$;

drop trigger if exists enforce_subscription_on_claim on public.user_coupons;
create trigger enforce_subscription_on_claim
    before insert on public.user_coupons
    for each row
    execute function public.enforce_subscription_on_claim();

-- 6) Realtime (guardado; ALTER PUBLICATION ADD TABLE não é idempotente)
do $$
begin
    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'subscriptions'
    ) then
        alter publication supabase_realtime add table public.subscriptions;
    end if;

    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'banner_campaigns'
    ) then
        alter publication supabase_realtime add table public.banner_campaigns;
    end if;
end $$;

-- 7) updated_at automático
create or replace function public.set_updated_at()
returns trigger
language plpgsql as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

create trigger subscriptions_set_updated_at
    before update on public.subscriptions
    for each row execute function public.set_updated_at();

create trigger banner_campaigns_set_updated_at
    before update on public.banner_campaigns
    for each row execute function public.set_updated_at();
