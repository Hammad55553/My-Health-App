import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Dimensions,
    StatusBar,
    ImageBackground
} from 'react-native';
import { colors } from '../theme';
import { HeartPulse } from 'lucide-react-native';

const { width, height } = Dimensions.get('window');

const SplashScreen = ({ navigation }: any) => {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;
    const textAnim = useRef(new Animated.Value(20)).current;

    useEffect(() => {
        // Start Animations
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 1000,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                friction: 4,
                useNativeDriver: true,
            }),
            Animated.timing(textAnim, {
                toValue: 0,
                duration: 800,
                useNativeDriver: true,
            })
        ]).start();

        // Navigate after 2.5 seconds
        // Note: AppNavigator handles the actual screen based on auth
        // This is just a visual delay for the splash effect
    }, []);

    return (
        <View style={styles.container}>
            <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

            {/* Background Gradient Effect */}
            <View style={styles.background}>
                <View style={[styles.circle, { top: -100, left: -50, backgroundColor: colors.primary + '30' }]} />
                <View style={[styles.circle, { bottom: -150, right: -50, backgroundColor: colors.accent.blood + '20', width: 300, height: 300 }]} />
            </View>

            <Animated.View style={[
                styles.content,
                {
                    opacity: fadeAnim,
                    transform: [{ scale: scaleAnim }]
                }
            ]}>
                <View style={styles.logoContainer}>
                    <View style={styles.iconCircle}>
                        <HeartPulse size={60} color="#fff" strokeWidth={2.5} />
                    </View>

                    <Animated.View style={{ transform: [{ translateY: textAnim }] }}>
                        <Text style={styles.logoText}>MyHealth</Text>
                        <Text style={styles.tagline}>Your Wellness Partner</Text>
                    </Animated.View>
                </View>
            </Animated.View>

            <View style={styles.footer}>
                <Text style={styles.versionText}>Version 1.0.0</Text>
                <Text style={styles.devByText}>By Asper InfoTech</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#1E1E2E', // Deep charcoal/blue for premium look
        justifyContent: 'center',
        alignItems: 'center',
    },
    background: {
        ...StyleSheet.absoluteFillObject,
        overflow: 'hidden',
    },
    circle: {
        position: 'absolute',
        width: 250,
        height: 250,
        borderRadius: 125,
    },
    content: {
        alignItems: 'center',
        zIndex: 10,
    },
    logoContainer: {
        alignItems: 'center',
    },
    iconCircle: {
        width: 120,
        height: 120,
        backgroundColor: colors.primary,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 25,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 15 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
        elevation: 10,
    },
    logoText: {
        fontSize: 42,
        fontWeight: '900',
        color: '#FFFFFF',
        letterSpacing: 1,
        textAlign: 'center',
    },
    tagline: {
        fontSize: 14,
        color: '#A0A0B0',
        marginTop: 5,
        letterSpacing: 3,
        textTransform: 'uppercase',
        textAlign: 'center',
    },
    footer: {
        position: 'absolute',
        bottom: 50,
    },
    devByText: {
        color: colors.primary + '80',
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 2,
        textTransform: 'uppercase',
        marginTop: 4,
        textAlign: 'center',
    },
    versionText: {
        color: '#505060',
        fontSize: 12,
        fontWeight: '600',
        letterSpacing: 1,
    }
});

export default SplashScreen;
