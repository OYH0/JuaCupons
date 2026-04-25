import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getCategoryMeta, CategoryMeta } from '@/constants/categoryMeta';

export interface Category extends CategoryMeta {
    name: string;
    count: number;
}

export function useCategories() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            const { data } = await supabase.from('stores').select('categoria');
            if (cancelled) return;

            const counts: Record<string, number> = {};
            (data || []).forEach((row: any) => {
                const cat = (row?.categoria || '').trim();
                if (!cat) return;
                counts[cat] = (counts[cat] || 0) + 1;
            });

            const list: Category[] = Object.entries(counts)
                .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
                .map(([name, count]) => ({ name, count, ...getCategoryMeta(name) }));

            setCategories(list);
            setLoading(false);
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    return { categories, loading };
}
