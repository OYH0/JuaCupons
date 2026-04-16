CREATE TABLE public.store_favorites (
    id_usuario UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    id_loja UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    PRIMARY KEY (id_usuario, id_loja)
);

ALTER TABLE public.store_favorites ENABLE ROW LEVEL SECURITY;

-- Usuário pode visualizar seus próprios favoritos
CREATE POLICY "Users can view their own favorites" ON public.store_favorites 
    FOR SELECT USING (auth.uid() = id_usuario);

-- Usuário pode favoritar
CREATE POLICY "Users can insert their own favorites" ON public.store_favorites 
    FOR INSERT WITH CHECK (auth.uid() = id_usuario);

-- Usuário pode desfavoritar
CREATE POLICY "Users can delete their own favorites" ON public.store_favorites 
    FOR DELETE USING (auth.uid() = id_usuario);
