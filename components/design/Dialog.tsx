import React, { createContext, useCallback, useContext, useState } from 'react';
import { Modal, View, Text, Pressable } from 'react-native';
import { useDesignTheme } from '@/contexts/ThemeContext';

export type DialogButton = {
    text: string;
    style?: 'default' | 'cancel' | 'destructive';
    onPress?: () => unknown;
};

export type DialogOptions = {
    title: string;
    message?: string;
    buttons?: DialogButton[];
};

type DialogContextValue = {
    /** Drop-in para Alert.alert. Mesma assinatura. */
    show: (title: string, message?: string, buttons?: DialogButton[]) => void;
    hide: () => void;
};

const DialogContext = createContext<DialogContextValue | null>(null);

export function useDialog(): DialogContextValue {
    const ctx = useContext(DialogContext);
    if (!ctx) throw new Error('useDialog deve ser usado dentro de <DialogProvider>');
    return ctx;
}

export function DialogProvider({ children }: { children: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    const [opts, setOpts] = useState<DialogOptions | null>(null);
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();

    const show = useCallback((title: string, message?: string, buttons?: DialogButton[]) => {
        setOpts({ title, message, buttons });
        setOpen(true);
    }, []);

    const hide = useCallback(() => setOpen(false), []);

    const buttons: DialogButton[] = opts?.buttons?.length
        ? opts.buttons
        : [{ text: 'OK', style: 'default' }];

    const handlePress = async (b: DialogButton) => {
        setOpen(false);
        if (b.onPress) await b.onPress();
    };

    return (
        <DialogContext.Provider value={{ show, hide }}>
            {children}
            <Modal
                visible={open}
                transparent
                animationType="fade"
                onRequestClose={hide}
                statusBarTranslucent
            >
                <Pressable
                    onPress={hide}
                    style={{
                        flex: 1,
                        backgroundColor: 'rgba(0,0,0,0.55)',
                        justifyContent: 'center',
                        alignItems: 'center',
                        paddingHorizontal: 28,
                    }}
                >
                    <Pressable
                        onPress={(e) => e.stopPropagation()}
                        style={{
                            width: '100%', maxWidth: 360,
                            backgroundColor: palette.card,
                            borderRadius: 22,
                            borderWidth: 1, borderColor: palette.line,
                            padding: 22,
                            shadowColor: '#000', shadowOpacity: 0.25,
                            shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 14,
                        }}
                    >
                        <Text style={{
                            fontFamily: fonts.display, fontSize: 20,
                            color: palette.ink, letterSpacing: -0.4, marginBottom: opts?.message ? 8 : 16,
                        }}>{opts?.title}</Text>
                        {opts?.message ? (
                            <Text style={{
                                fontFamily: fonts.ui, fontSize: 14, color: palette.inkMuted,
                                lineHeight: 20, marginBottom: 18,
                            }}>{opts.message}</Text>
                        ) : null}

                        <View style={{
                            flexDirection: buttons.length > 2 ? 'column' : 'row',
                            gap: 10,
                            marginTop: 4,
                        }}>
                            {buttons.map((b, i) => {
                                const isDestructive = b.style === 'destructive';
                                const isCancel = b.style === 'cancel';
                                const bg = isDestructive
                                    ? tokens.rose
                                    : isCancel
                                        ? (dark ? 'rgba(255,255,255,0.06)' : tokens.cream)
                                        : accent;
                                const fg = isCancel
                                    ? palette.ink
                                    : '#fff';
                                const border = isCancel ? palette.line : 'transparent';
                                return (
                                    <Pressable
                                        key={i}
                                        onPress={() => handlePress(b)}
                                        style={({ pressed }) => ({
                                            flex: buttons.length > 2 ? undefined : 1,
                                            paddingVertical: 13, paddingHorizontal: 18,
                                            borderRadius: 14,
                                            backgroundColor: bg,
                                            borderWidth: 1, borderColor: border,
                                            alignItems: 'center', justifyContent: 'center',
                                            opacity: pressed ? 0.85 : 1,
                                        })}
                                    >
                                        <Text style={{
                                            fontFamily: fonts.uiBold, fontSize: 14,
                                            color: fg, letterSpacing: 0.2,
                                        }}>{b.text}</Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>
        </DialogContext.Provider>
    );
}
