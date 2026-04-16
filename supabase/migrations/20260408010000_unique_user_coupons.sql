-- Remover cupons duplicados da carteira (mantendo apenas o mais recente resgatado)
DELETE FROM public.user_coupons 
WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER(PARTITION BY id_usuario, id_cupom ORDER BY id DESC) as row_num
    FROM public.user_coupons
  ) t WHERE t.row_num > 1
);

-- Adicionar constraint de unicidade para garantir que o usuário só possa pegar um cupom específico uma única vez
ALTER TABLE public.user_coupons
ADD CONSTRAINT unique_user_coupon UNIQUE (id_usuario, id_cupom);
