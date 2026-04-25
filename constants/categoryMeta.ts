import FontAwesome from '@expo/vector-icons/FontAwesome';
import React from 'react';

export interface CategoryMeta {
    icon: React.ComponentProps<typeof FontAwesome>['name'];
    color: string;
    softBg: string;
    gradient: readonly [string, string];
}

const META: Record<string, CategoryMeta> = {
    'Supermercado': { icon: 'shopping-cart', color: '#ea580c', softBg: '#ffedd5', gradient: ['#fff7ed', '#fed7aa'] as const },
    'Saúde': { icon: 'heartbeat', color: '#0d9488', softBg: '#ccfbf1', gradient: ['#f0fdfa', '#99f6e4'] as const },
    'Automotivo': { icon: 'car', color: '#7c3aed', softBg: '#ede9fe', gradient: ['#faf5ff', '#e9d5ff'] as const },
    'Padarias': { icon: 'coffee', color: '#ca8a04', softBg: '#fef3c7', gradient: ['#fefce8', '#fde68a'] as const },
    'Mercado e Conveniência': { icon: 'shopping-basket', color: '#8b5cf6', softBg: '#ede9fe', gradient: ['#f5f3ff', '#ddd6fe'] as const },
    'Alimentação': { icon: 'cutlery', color: '#ef4444', softBg: '#fee2e2', gradient: ['#fef2f2', '#fecaca'] as const },
    'Farmácia': { icon: 'medkit', color: '#16a34a', softBg: '#dcfce7', gradient: ['#f0fdf4', '#bbf7d0'] as const },
    'Vestuário': { icon: 'shopping-bag', color: '#db2777', softBg: '#fce7f3', gradient: ['#fdf2f8', '#fbcfe8'] as const },
    'Beleza': { icon: 'diamond', color: '#e11d48', softBg: '#ffe4e6', gradient: ['#fff1f2', '#fecdd3'] as const },
    'Tecnologia': { icon: 'laptop', color: '#2563eb', softBg: '#dbeafe', gradient: ['#eff6ff', '#bfdbfe'] as const },
    'Pet Shop': { icon: 'paw', color: '#f59e0b', softBg: '#fef3c7', gradient: ['#fffbeb', '#fde68a'] as const },
    'Restaurante': { icon: 'cutlery', color: '#dc2626', softBg: '#fee2e2', gradient: ['#fef2f2', '#fecaca'] as const },
    'Lanchonete': { icon: 'coffee', color: '#d97706', softBg: '#fef3c7', gradient: ['#fffbeb', '#fde68a'] as const },
    'Academia': { icon: 'heartbeat', color: '#059669', softBg: '#d1fae5', gradient: ['#ecfdf5', '#a7f3d0'] as const },
    'Serviços': { icon: 'wrench', color: '#475569', softBg: '#e2e8f0', gradient: ['#f1f5f9', '#cbd5e1'] as const },
    'Lazer': { icon: 'gamepad', color: '#0891b2', softBg: '#cffafe', gradient: ['#ecfeff', '#a5f3fc'] as const },
};

const FALLBACK_PALETTE: CategoryMeta[] = [
    { icon: 'tag', color: '#0ea5e9', softBg: '#e0f2fe', gradient: ['#f0f9ff', '#bae6fd'] as const },
    { icon: 'bookmark', color: '#f97316', softBg: '#ffedd5', gradient: ['#fff7ed', '#fed7aa'] as const },
    { icon: 'gift', color: '#14b8a6', softBg: '#ccfbf1', gradient: ['#f0fdfa', '#99f6e4'] as const },
    { icon: 'star', color: '#eab308', softBg: '#fef3c7', gradient: ['#fefce8', '#fde68a'] as const },
    { icon: 'th', color: '#ec4899', softBg: '#fce7f3', gradient: ['#fdf2f8', '#fbcfe8'] as const },
    { icon: 'cube', color: '#6366f1', softBg: '#e0e7ff', gradient: ['#eef2ff', '#c7d2fe'] as const },
];

const DEFAULT_META: CategoryMeta = {
    icon: 'tag',
    color: '#64748b',
    softBg: '#f1f5f9',
    gradient: ['#f8fafc', '#e2e8f0'] as const,
};

function hashString(s: string): number {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i);
    return Math.abs(h);
}

export function getCategoryMeta(name: string | null | undefined): CategoryMeta {
    if (!name) return DEFAULT_META;

    if (META[name]) return META[name];

    const lower = name.toLowerCase();
    for (const [key, val] of Object.entries(META)) {
        if (key.toLowerCase() === lower) return val;
    }
    for (const [key, val] of Object.entries(META)) {
        if (lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)) return val;
    }

    return FALLBACK_PALETTE[hashString(name) % FALLBACK_PALETTE.length];
}
