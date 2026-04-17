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
                .single();
            if (error) throw error;
            if (data) setProfile({ nome: data.nome, pontos_masters: data.pontos_masters });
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

    return { session, profile, loading, errorMsg, reload };
}
