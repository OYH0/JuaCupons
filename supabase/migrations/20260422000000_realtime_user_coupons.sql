-- Habilita eventos em tempo real para user_coupons.
-- Sem isso, o canal "user-wallet-changes" em wallet.tsx nunca recebe
-- payloads: a publicação supabase_realtime existe, mas nasceu vazia,
-- então nenhum INSERT/UPDATE na tabela é propagado. Consequência:
-- ao resgatar um cupom no caixa, o QR modal fica aberto e o cupom
-- continua como 'disponivel' até o app ser reaberto.
--
-- ALTER PUBLICATION ... ADD TABLE não é idempotente, então guardamos
-- com pg_publication_tables para o migration poder re-rodar sem 42710.
do $$
begin
    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'user_coupons'
    ) then
        alter publication supabase_realtime add table public.user_coupons;
    end if;
end $$;
