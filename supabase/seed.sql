-- Seed para preenchimento automático durante inicialização do 'npx supabase start'

-- 1. Criar perfil cliente de teste
INSERT INTO auth.users (id, instance_id, role, aud, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change_token_current, email_change, reauthentication_token)
VALUES
('d5523aed-9c3f-42ee-8e8a-8d132ebd1db0', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cliente@juacupons.com', crypt('dummy123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"nome":"Breno Cliente","tipo_usuario":"cliente"}', now(), now(), '', '', '', '', '', '');

-- 2. Criar lojistas de teste
INSERT INTO auth.users (id, instance_id, role, aud, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change_token_current, email_change, reauthentication_token)
VALUES
('6018afaa-e818-4796-a8fa-7c70f07df520', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lojista1@juacupons.com', crypt('dummy123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"nome":"João Lojista","tipo_usuario":"lojista"}', now(), now(), '', '', '', '', '', ''),
('7029bfbb-f929-5897-b9fb-8d81e18ef631', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lojista2@juacupons.com', crypt('dummy123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"nome":"Maria Lojista","tipo_usuario":"lojista"}', now(), now(), '', '', '', '', '', ''),
('8030cfcc-aa30-4908-bafe-9e92f29ef742', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lojista3@juacupons.com', crypt('dummy123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"nome":"Carlos Lojista","tipo_usuario":"lojista"}', now(), now(), '', '', '', '', '', '');

-- Garantir que o trigger já criou os perfis e apenas atualize tipo_usuario
UPDATE public.profiles SET tipo_usuario = 'lojista' WHERE id IN ('6018afaa-e818-4796-a8fa-7c70f07df520', '7029bfbb-f929-5897-b9fb-8d81e18ef631', '8030cfcc-aa30-4908-bafe-9e92f29ef742');

-- 3. Criar Lojas (1 por lojista - respeitando constraint UNIQUE id_lojista)
INSERT INTO public.stores (id, id_lojista, nome, categoria, status_verificacao) VALUES
('f996c9ca-4db4-4ea0-ac92-421712a20ca8', '6018afaa-e818-4796-a8fa-7c70f07df520', 'Nino Moto Peças', 'Automotivo', 'aprovada'),
('eeefffff-ffff-ffff-ffff-ffffffffffff', '7029bfbb-f929-5897-b9fb-8d81e18ef631', 'Atacadão', 'Mercado e Conveniência', 'aprovada'),
('beefffff-ffff-ffff-ffff-ffffffffffff', '8030cfcc-aa30-4908-bafe-9e92f29ef742', 'Panificadora Pão Nobre', 'Alimentação', 'aprovada');


-- 4. Criar Ofertas Ativas
INSERT INTO public.coupons (id, id_loja, titulo, descricao_regras, desconto_percentual, quantidade_total, quantidade_disponivel, data_validade, is_premium) VALUES
('c111ffff-ffff-ffff-ffff-ffffffffffff', 'eeefffff-ffff-ffff-ffff-ffffffffffff', 'R$ 50 OFF', 'Desconto aplicável no atacarejo', 50, 100, 100, now() + interval '10 days', false),
('c222ffff-ffff-ffff-ffff-ffffffffffff', 'f996c9ca-4db4-4ea0-ac92-421712a20ca8', '20% OFF', 'Compre o óleo e a troca é grátis', 20, 50, 48, now() + interval '5 days', false),
('c333ffff-ffff-ffff-ffff-ffffffffffff', 'beefffff-ffff-ffff-ffff-ffffffffffff', 'Leve 2 Pague 1', 'Somente em pães de sal', 50, 200, 150, now() + interval '2 days', false);

-- 5. Depositar cupons na 'Carteira' do usuário "Breno Cliente"
INSERT INTO public.user_coupons (id_usuario, id_cupom, codigo_qr, status) VALUES
('d5523aed-9c3f-42ee-8e8a-8d132ebd1db0', 'c222ffff-ffff-ffff-ffff-ffffffffffff', '12345-NINO-QR', 'disponivel'),
('d5523aed-9c3f-42ee-8e8a-8d132ebd1db0', 'c333ffff-ffff-ffff-ffff-ffffffffffff', '99999-NINO-QR', 'resgatado');
