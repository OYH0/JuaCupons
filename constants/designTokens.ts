/**
 * Design tokens — "Jua Vibrante"
 * Paleta vibrante (roxo + esmeralda + âmbar) em base neutra warm.
 * Migrado do handoff bundle do Claude Design.
 */

export const TOKENS = {
    // Primary palette (vibrant)
    purple: '#6B4C93',
    purpleDeep: '#4E3470',
    purpleSoft: '#E7DEF3',
    emerald: '#1F9D6B',
    emeraldDeep: '#157850',
    emeraldSoft: '#CFEEDF',
    amber: '#F5B324',
    amberDeep: '#D89408',
    amberSoft: '#FCE8B6',
    rose: '#E85A7A',
    roseDeep: '#C13F5D',
    roseSoft: '#FBD8E0',
    blue: '#3B6DE0',

    // Neutrals — soft warm off-white
    cream: '#F7F4EE',
    creamDeep: '#EEE9DF',
    paper: '#FFFFFF',
    ink: '#18161F',
    inkSoft: '#3E3A48',
    inkMuted: '#817C8A',
    line: '#E6E1D6',

    // Dark mode — neutral blacks
    darkBg: '#0E0E0E',
    darkCard: '#1A1A1A',
    darkInk: '#F4F1E9',
    darkLine: '#262626',
} as const;

export const FONTS = {
    display: 'BricolageGrotesque_700Bold',
    displayBold: 'BricolageGrotesque_800ExtraBold',
    ui: 'Inter_400Regular',
    uiMedium: 'Inter_500Medium',
    uiSemiBold: 'Inter_600SemiBold',
    uiBold: 'Inter_700Bold',
    mono: 'JetBrainsMono_500Medium',
    monoBold: 'JetBrainsMono_600SemiBold',
} as const;

export const ACCENTS = [
    { id: 'purple', label: 'Púrpura', value: TOKENS.purple },
    { id: 'emerald', label: 'Esmeralda', value: TOKENS.emerald },
    { id: 'amber', label: 'Âmbar', value: TOKENS.amber },
    { id: 'rose', label: 'Rosa', value: TOKENS.rose },
    { id: 'blue', label: 'Azul', value: TOKENS.blue },
] as const;

export const DEFAULT_ACCENT = TOKENS.purple;

export type ThemeTokens = typeof TOKENS;
export type ThemeFonts = typeof FONTS;

/** Get a theme palette resolved for current mode (light/dark). */
export function resolveTheme(dark: boolean) {
    return {
        bg: dark ? TOKENS.darkBg : TOKENS.cream,
        card: dark ? TOKENS.darkCard : TOKENS.paper,
        ink: dark ? TOKENS.darkInk : TOKENS.ink,
        inkMuted: dark ? '#A09AA8' : TOKENS.inkMuted,
        line: dark ? TOKENS.darkLine : TOKENS.line,
    };
}
