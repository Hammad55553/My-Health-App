import React, { useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { colors, spacing } from '../theme';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react-native';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastRef {
    show: (message: string, type?: ToastType) => void;
}

const Toast = forwardRef<ToastRef>((_, ref) => {
    const [visible, setVisible] = useState(false);
    const [message, setMessage] = useState('');
    const [type, setType] = useState<ToastType>('success');
    const opacity = useState(new Animated.Value(0))[0];
    const translateY = useState(new Animated.Value(-50))[0];

    useImperativeHandle(ref, () => ({
        show: (msg: string, t: ToastType = 'success') => {
            setMessage(msg);
            setType(t);
            setVisible(true);
            Animated.parallel([
                Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
                Animated.timing(translateY, { toValue: 0, duration: 300, useNativeDriver: true }),
            ]).start(() => {
                setTimeout(() => {
                    Animated.parallel([
                        Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
                        Animated.timing(translateY, { toValue: -50, duration: 300, useNativeDriver: true }),
                    ]).start(() => setVisible(false));
                }, 2000);
            });
        },
    }));

    if (!visible) return null;

    const getIcon = () => {
        switch (type) {
            case 'success': return <CheckCircle2 size={20} color="#fff" />;
            case 'error': return <AlertCircle size={20} color="#fff" />;
            default: return <Info size={20} color="#fff" />;
        }
    };

    const getBgColor = () => {
        if (type === 'success') return colors.success;
        if (type === 'error') return colors.danger;
        return colors.primary;
    };

    return (
        <Animated.View style={[styles.container, { opacity, transform: [{ translateY }], backgroundColor: getBgColor() }]}>
            {getIcon()}
            <Text style={styles.text}>{message}</Text>
        </Animated.View>
    );
});

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 60,
        left: 20,
        right: 20,
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.m,
        borderRadius: 12,
        gap: 10,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        zIndex: 9999,
    },
    text: {
        color: '#fff',
        fontSize: 14,
        fontWeight: 'bold',
    },
});

export default Toast;
