-- RPC atômica para resgate de cupom pelo lojista.
-- Valida em uma única transação:
--   1) o QR existe e está disponível
--   2) o cupom não está expirado
--   3) quem chama é o lojista dono da loja do cupom
-- Evita condições de corrida e confiar em filtros vindos do cliente.

create or replace function public.redeem_user_coupon(p_codigo_qr text)
returns table (
    user_coupon_id uuid,
    coupon_title text,
    customer_name text
)
language plpgsql
security definer
set search_path = public
as $$
declare
    v_uc        public.user_coupons%rowtype;
    v_coupon    public.coupons%rowtype;
    v_store     public.stores%rowtype;
    v_caller    uuid := auth.uid();
begin
    if v_caller is null then
        raise exception 'not_authenticated';
    end if;

    select * into v_uc
    from public.user_coupons
    where codigo_qr = p_codigo_qr
    for update;

    if not found then
        raise exception 'coupon_not_found';
    end if;

    if v_uc.status <> 'disponivel' then
        raise exception 'coupon_already_used';
    end if;

    select * into v_coupon from public.coupons where id = v_uc.id_cupom;
    if not found then
        raise exception 'coupon_not_found';
    end if;

    if v_coupon.data_validade < now() then
        update public.user_coupons set status = 'expirado' where id = v_uc.id;
        raise exception 'coupon_expired';
    end if;

    select * into v_store from public.stores where id = v_coupon.id_loja;
    if not found or v_store.id_lojista <> v_caller then
        raise exception 'not_owner';
    end if;

    update public.user_coupons
       set status = 'resgatado', data_resgate = now()
     where id = v_uc.id;

    return query
    select v_uc.id,
           v_coupon.titulo,
           coalesce((select nome from public.profiles where id = v_uc.id_usuario), '');
end;
$$;

revoke all on function public.redeem_user_coupon(text) from public, anon;
grant execute on function public.redeem_user_coupon(text) to authenticated;
