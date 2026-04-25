import { useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export interface UserProfile {
    nome: string;
    pontos_masters: number;
}

export interface UseProfileResult {
    session: Session | null;
    profile: UserProfile | null;
    loading: boolean;
    errorMsg: string | null;
    reload: () => Promise<void>;
}

export function useProfile(): UseProfileResult {
    const [session, setSession] = useState<Session | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    async function loadProfile(userId: string) {
        try {
            setErrorMsg(null);
            const { data, error } = await supabase
                .from('profiles')
                .select('nome, pontos_masters')
                .eq('id', userId)
                .maybeSingle();
            if (error) throw error;
            if (data) setProfile({ nome: data.nome, pontos_masters: data.pontos_masters });
            else setProfile(null);
        } catch (err: any) {
            setErrorMsg(err?.message || 'Erro ao carregar perfil.');
        }
    }

    const reload = async () => {
        if (session?.user) await loadProfile(session.user.id);
    };

    useEffect(() => {
        let cancelled = false;

        supabase.auth.getSession().then(({ data: { session: s } }) => {
            if (cancelled) return;
            setSession(s);
            if (s?.user) loadProfile(s.user.id);
            setLoading(false);
        });

        const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, s) => {
            if (cancelled) return;
            setSession(s);
            if (s?.user) await loadProfile(s.user.id);
            else setProfile(null);
        });

        return () => {
            cancelled = true;
            authListener.subscription.unsubscribe();
        };
    }, []);

    // Realtime: reflete mudanças de nome/pontos_masters vindas do servidor
    // (ex.: pontos concedidos após um resgate validado pelo lojista).
    useEffect(() => {
        const userId = session?.user?.id;
        if (!userId) return;
        const channel = supabase.channel(`profile-${userId}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` },
                () => loadProfile(userId)
            )
            .subscribe();
        return () => { supabase.removeChannel(channel); };
    }, [session?.user?.id]);

    return { session, profile, loading, errorMsg, reload };
}
