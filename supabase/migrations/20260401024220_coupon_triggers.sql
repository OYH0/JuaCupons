-- Criação da função de trigger para decrementar a disponibilidade
create or replace function public.decrement_coupon_availability()
returns trigger as $$
declare
  current_availability integer;
begin
  -- Pega a disponibilidade atual
  select quantidade_disponivel into current_availability
  from public.coupons
  where id = NEW.id_cupom for update;

  if current_availability <= 0 then
    raise exception 'Este cupom não possui mais disponibilidade.';
  end if;

  -- Decrementa a quantidade disponível
  update public.coupons
  set quantidade_disponivel = quantidade_disponivel - 1
  where id = NEW.id_cupom;

  return NEW;
end;
$$ language plpgsql security definer;

-- Trigger para ser acionada ANTES de um novo regaste ir para a carteira (user_coupons)
drop trigger if exists on_coupon_redeemed on public.user_coupons;
create trigger on_coupon_redeemed
  before insert on public.user_coupons
  for each row execute procedure public.decrement_coupon_availability();
