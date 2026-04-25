-- Add valor_original (preço do produto sem desconto) to coupons
alter table public.coupons
  add column if not exists valor_original numeric(10, 2) null;

-- Cupons deixam de ter limite de quantidade — só a data de validade importa.
-- Tornar as colunas nullable para não quebrar código legado imediatamente.
alter table public.coupons
  alter column quantidade_total drop not null,
  alter column quantidade_disponivel drop not null;

-- Remover trigger que decrementa disponibilidade a cada resgate.
drop trigger if exists on_coupon_redeemed on public.user_coupons;
drop function if exists public.decrement_coupon_availability();

-- Recria RPC de métricas do admin sem o filtro de quantidade_disponivel.
create or replace function get_admin_metrics()
returns json
language plpgsql
security definer
as $$
declare
    total_users int;
    total_stores int;
    active_coupons int;
    total_redemptions int;
    metrics json;
begin
    if not exists (select 1 from public.profiles where id = auth.uid() and tipo_usuario in ('admin', 'master')) then
        raise exception 'Acesso Negado: Usuário não é administrador.';
    end if;

    select count(*) into total_users from public.profiles;
    select count(*) into total_stores from public.stores;
    select count(*) into active_coupons from public.coupons where data_validade > now();
    select count(*) into total_redemptions from public.user_coupons where status = 'resgatado';

    metrics := json_build_object(
        'total_users', total_users,
        'total_stores', total_stores,
        'active_coupons', active_coupons,
        'total_redemptions', total_redemptions
    );

    return metrics;
end;
$$;
