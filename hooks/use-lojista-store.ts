import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export interface LojistaStore {
    id: string;
    nome: string;
    categoria: string | null;
    endereco: string | null;
    logo_url: string | null;
    banner_url: string | null;
    status_verificacao: string | null;
}

export function useLojistaStore() {
    const [store, setStore] = useState<LojistaStore | null>(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session?.user) { setStore(null); return; }
            const { data, error } = await supabase
                .from('stores')
                .select('id, nome, categoria, endereco, logo_url, banner_url, status_verificacao')
                .eq('id_lojista', session.user.id)
                .limit(1)
                .maybeSingle();
            if (error) throw error;
            setStore(data || null);
        } catch (err: any) {
            setErrorMsg(err?.message || 'Erro ao carregar loja');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    return { store, loading, errorMsg, reload: load };
}
