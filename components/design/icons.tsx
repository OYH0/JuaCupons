/**
 * Icon set portado do design Jua Vibrante.
 * Stroke-based, default 22px. Use prop `size`, `color`, `filled`.
 */
import React from 'react';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';

type IconProps = {
    size?: number;
    color?: string;
    filled?: boolean;
};

type ChevronDir = 'right' | 'left' | 'up' | 'down';

const make = (children: React.ReactNode, fillable = false) =>
    function Icon({ size = 22, color = '#18161F', filled = false }: IconProps) {
        return (
            <Svg width={size} height={size} viewBox="0 0 24 24"
                fill={fillable && filled ? color : 'none'}
                stroke={color} strokeWidth={1.8}
                strokeLinecap="round" strokeLinejoin="round">
                {children}
            </Svg>
        );
    };

export const Ic = {
    Home: make(<Path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9.5z" />, true),
    Grid: make(<>
        <Rect x="3" y="3" width="7" height="7" rx="1.5" />
        <Rect x="14" y="3" width="7" height="7" rx="1.5" />
        <Rect x="3" y="14" width="7" height="7" rx="1.5" />
        <Rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>, true),
    Store: make(<G>
        <Path d="M3 9l1.5-5h15L21 9" />
        <Path d="M3 9v11h18V9" />
        <Path d="M3 9c0 1.5 1 3 3 3s3-1.5 3-3M9 9c0 1.5 1 3 3 3s3-1.5 3-3M15 9c0 1.5 1 3 3 3s3-1.5 3-3" />
    </G>, true),
    Ticket: make(<G>
        <Path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8z" />
        <Path d="M13 6v2M13 11v2M13 16v2" />
    </G>, true),
    User: make(<G>
        <Circle cx="12" cy="8" r="4" />
        <Path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
    </G>, true),
    Bell: make(<G>
        <Path d="M6 10a6 6 0 1 1 12 0v4l2 3H4l2-3v-4z" />
        <Path d="M10 20a2 2 0 0 0 4 0" />
    </G>, true),
    Pin: make(<G>
        <Path d="M12 22s7-7.5 7-13a7 7 0 0 0-14 0c0 5.5 7 13 7 13z" />
        <Circle cx="12" cy="9" r="2.5" />
    </G>, true),
    Heart: make(<Path d="M12 21s-7-4.5-9-9.5C1.5 7 5 3.5 8.5 4.5 10.5 5 12 7 12 7s1.5-2 3.5-2.5C19 3.5 22.5 7 21 11.5 19 16.5 12 21 12 21z" />, true),
    Search: make(<G>
        <Circle cx="11" cy="11" r="7" />
        <Path d="M21 21l-4.3-4.3" />
    </G>),
    Close: make(<Path d="M6 6l12 12M6 18l12-12" />),
    Check: make(<Path d="M4 12l6 6L20 6" />),
    Star: make(<Path d="M12 2l3 6.5 7 1-5 5 1.3 7L12 18l-6.3 3.5L7 14.5l-5-5 7-1L12 2z" />, true),
    Fork: make(<Path d="M8 2v7a2 2 0 0 0 4 0V2M10 11v11M16 2s-2 4-2 7 2 4 2 4v9" />),
    Cart: make(<G>
        <Path d="M3 4h2l2.5 12h11L21 7H6" />
        <Circle cx="9" cy="20" r="1.5" />
        <Circle cx="17" cy="20" r="1.5" />
    </G>),
    Coffee: make(<Path d="M3 8h15v7a5 5 0 0 1-10 0V8M18 10h2a2 2 0 0 1 0 4h-2M5 2c0 1 1 1 1 2s-1 1-1 2M9 2c0 1 1 1 1 2s-1 1-1 2M13 2c0 1 1 1 1 2s-1 1-1 2" />),
    Shirt: make(<Path d="M8 2l4 3 4-3 5 3-2 5-3-1v12H6V9L3 10 1 5l7-3z" />),
    Spa: make(<Path d="M12 22c0-6 4-10 10-10-1 5-4 10-10 10zM12 22c0-6-4-10-10-10 1 5 4 10 10 10zM12 22c0-8 4-14 4-14s4 6 4 14" />),
    Book: make(<Path d="M4 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H4V4zM20 4h-7a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h8V4z" />),
    Gift: make(<G>
        <Rect x="3" y="8" width="18" height="4" rx="1" />
        <Path d="M5 12v9h14v-9M12 8v13" />
        <Path d="M12 8s-2-4-4-4a2 2 0 0 0 0 4h4zM12 8s2-4 4-4a2 2 0 0 1 0 4h-4z" />
    </G>),
    QR: make(<G>
        <Rect x="3" y="3" width="7" height="7" rx="1" />
        <Rect x="14" y="3" width="7" height="7" rx="1" />
        <Rect x="3" y="14" width="7" height="7" rx="1" />
        <Path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20v1" />
    </G>),
    Settings: make(<G>
        <Circle cx="12" cy="12" r="3" />
        <Path d="M12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
    </G>),
    Help: make(<G>
        <Circle cx="12" cy="12" r="9" />
        <Path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4" />
        <Circle cx="12" cy="17" r="0.5" />
    </G>),
    Logout: make(<Path d="M14 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9M16 8l4 4-4 4M20 12H9" />),
    Share: make(<G>
        <Circle cx="6" cy="12" r="2.5" />
        <Circle cx="18" cy="6" r="2.5" />
        <Circle cx="18" cy="18" r="2.5" />
        <Path d="M8 11l8-4M8 13l8 4" />
    </G>),
    Flame: make(<Path d="M12 2s5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 1-3s-1-3 1-5c1 2 3 0 3-2z" />, true),
    Droplet: make(<Path d="M12 2.5C12 2.5 5 10 5 14.5a7 7 0 0 0 14 0C19 10 12 2.5 12 2.5z" />, true),
    Sparkle: make(<Path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5zM19 14l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z" />),
    Tag: make(<G>
        <Path d="M20 12l-8 8-9-9V3h8l9 9z" />
        <Circle cx="7.5" cy="7.5" r="1.5" />
    </G>),
    Camera: make(<G>
        <Path d="M4 8h3l2-3h6l2 3h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z" />
        <Circle cx="12" cy="13" r="4" />
    </G>),
    Plus: make(<Path d="M12 5v14M5 12h14" />),
    Edit: make(<Path d="M16 3l5 5L8 21H3v-5L16 3z" />),
    Trash: make(<Path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" />),
    Megaphone: make(<G>
        <Path d="M3 11v2a2 2 0 0 0 2 2h2l8 5V4l-8 5H5a2 2 0 0 0-2 2z" />
        <Path d="M18 8a4 4 0 0 1 0 8" />
    </G>),
    Shield: make(<Path d="M12 2l9 4v6c0 5-4 9-9 10-5-1-9-5-9-10V6l9-4z" />),
    Chart: make(<Path d="M3 21h18M6 17V11M11 17V7M16 17v-4M21 17V9" />),
    Calendar: make(<G>
        <Rect x="3" y="5" width="18" height="16" rx="2" />
        <Path d="M3 10h18M8 3v4M16 3v4" />
    </G>),
    Eye: make(<G>
        <Path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
        <Circle cx="12" cy="12" r="3" />
    </G>),
    Trend: make(<G>
        <Path d="M3 17l6-6 4 4 8-8" />
        <Path d="M14 7h7v7" />
    </G>),
};

export function Chevron({ size = 22, color = '#18161F', dir = 'right' }: IconProps & { dir?: ChevronDir }) {
    const rotate = dir === 'down' ? '90deg' : dir === 'left' ? '180deg' : dir === 'up' ? '-90deg' : '0deg';
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24"
            fill="none" stroke={color} strokeWidth={2}
            strokeLinecap="round" strokeLinejoin="round"
            style={{ transform: [{ rotate }] }}>
            <Path d="M9 6l6 6-6 6" />
        </Svg>
    );
}

export const CategoryIcon = ({ name, size = 22, color = '#18161F' }: { name: string; size?: number; color?: string }) => {
    const map: Record<string, (p: IconProps) => React.JSX.Element> = {
        fork: Ic.Fork, coffee: Ic.Coffee, shirt: Ic.Shirt,
        spa: Ic.Spa, book: Ic.Book, cart: Ic.Cart,
    };
    const Cmp = map[name] ?? Ic.Tag;
    return <Cmp size={size} color={color} />;
};
