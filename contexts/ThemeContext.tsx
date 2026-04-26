import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TOKENS, FONTS, DEFAULT_ACCENT, resolveTheme, ThemeTokens, ThemeFonts } from '@/constants/designTokens';

type ThemeContextValue = {
    tokens: ThemeTokens;
    fonts: ThemeFonts;
    accent: string;
    dark: boolean;
    palette: ReturnType<typeof resolveTheme>;
    setAccent: (color: string) => void;
    setDark: (dark: boolean) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_ACCENT = 'jua-accent';
const STORAGE_DARK = 'jua-dark';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [accent, setAccentState] = useState<string>(DEFAULT_ACCENT);
    const [dark, setDarkState] = useState<boolean>(false);

    useEffect(() => {
        (async () => {
            try {
                const [a, d] = await Promise.all([
                    AsyncStorage.getItem(STORAGE_ACCENT),
                    AsyncStorage.getItem(STORAGE_DARK),
                ]);
                if (a) setAccentState(a);
                if (d != null) setDarkState(d === 'true');
            } catch {
                // fallback: defaults
            }
        })();
    }, []);

    const setAccent = (color: string) => {
        setAccentState(color);
        AsyncStorage.setItem(STORAGE_ACCENT, color).catch(() => { });
    };

    const setDark = (next: boolean) => {
        setDarkState(next);
        AsyncStorage.setItem(STORAGE_DARK, String(next)).catch(() => { });
    };

    const value = useMemo<ThemeContextValue>(() => ({
        tokens: TOKENS,
        fonts: FONTS,
        accent,
        dark,
        palette: resolveTheme(dark),
        setAccent,
        setDark,
    }), [accent, dark]);

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useDesignTheme() {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error('useDesignTheme must be used inside <ThemeProvider>');
    return ctx;
}
