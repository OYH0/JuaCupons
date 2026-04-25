-- Adiciona store_favorites e profiles à publicação supabase_realtime.
-- Motivo: a home precisa refletir favoritos instantaneamente e o perfil
-- precisa refletir pontos_masters logo após um resgate/ajuste no servidor.
-- Sem isso, UI só atualiza no próximo reload do app.
--
-- Guard com pg_publication_tables porque ALTER PUBLICATION ADD TABLE
-- não é idempotente (falha com 42710 em re-aplicações).
do $$
begin
    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'store_favorites'
    ) then
        alter publication supabase_realtime add table public.store_favorites;
    end if;

    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'profiles'
    ) then
        alter publication supabase_realtime add table public.profiles;
    end if;
end $$;
