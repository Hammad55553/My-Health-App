import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    SafeAreaView,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    Alert,
    Dimensions,
    Animated,
    StatusBar,
} from 'react-native';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from '@react-native-firebase/auth';
import { colors, spacing } from '../theme';
import { HeartPulse, Mail, Lock, Eye, EyeOff, UserPlus, LogIn, ChevronRight } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const LoginScreen = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [isLogin, setIsLogin] = useState(true);
    const [showPassword, setShowPassword] = useState(false);

    // Animations
    const fadeAnim = React.useRef(new Animated.Value(0)).current;
    const slideAnim = React.useRef(new Animated.Value(30)).current;

    React.useEffect(() => {
        fadeAnim.setValue(0);
        slideAnim.setValue(30);
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
        ]).start();
    }, [isLogin]);

    const handleAuth = async () => {
        if (!email || !password) {
            Alert.alert('Error', 'Please enter both email and password');
            return;
        }

        setLoading(true);
        const auth = getAuth();
        try {
            if (isLogin) {
                await signInWithEmailAndPassword(auth, email, password);
            } else {
                await createUserWithEmailAndPassword(auth, email, password);
            }
        } catch (error: any) {
            let msg = error.message;
            if (error.code === 'auth/user-not-found') msg = 'No user found with this email.';
            if (error.code === 'auth/wrong-password') msg = 'Incorrect password.';
            Alert.alert('Authentication Failed', msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
            <View style={styles.topShape} />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.inner}
            >
                <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                    <View style={styles.logoBadge}>
                        <HeartPulse color="#fff" size={50} strokeWidth={2} />
                    </View>
                    <Text style={styles.title}>MyHealth</Text>
                    <Text style={styles.subtitle}>
                        {isLogin ? 'Welcome Back!' : 'Create New Account'}
                    </Text>
                    <Text style={styles.tagline}>Monitor your health levels anywhere, anytime.</Text>
                </Animated.View>

                <Animated.View style={[styles.form, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                    <View style={styles.inputContainer}>
                        <Mail size={20} color={colors.text.secondary} style={styles.inputIcon} />
                        <TextInput
                            style={styles.input}
                            placeholder="Email Address"
                            placeholderTextColor={colors.text.secondary + '80'}
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            keyboardType="email-address"
                        />
                    </View>

                    <View style={styles.inputContainer}>
                        <Lock size={20} color={colors.text.secondary} style={styles.inputIcon} />
                        <TextInput
                            style={styles.input}
                            placeholder="Password"
                            placeholderTextColor={colors.text.secondary + '80'}
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={!showPassword}
                        />
                        <TouchableOpacity
                            onPress={() => setShowPassword(!showPassword)}
                            style={styles.eyeBtn}
                        >
                            {showPassword ? (
                                <EyeOff size={20} color={colors.text.secondary} />
                            ) : (
                                <Eye size={20} color={colors.text.secondary} />
                            )}
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        style={[styles.button, loading && styles.buttonDisabled]}
                        onPress={handleAuth}
                        disabled={loading}
                        activeOpacity={0.8}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <View style={styles.buttonContent}>
                                <Text style={styles.buttonText}>{isLogin ? 'Sign In' : 'Create Account'}</Text>
                                {isLogin ? <LogIn size={20} color="#fff" /> : <UserPlus size={20} color="#fff" />}
                            </View>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => setIsLogin(!isLogin)}
                        style={styles.switchButton}
                    >
                        <Text style={styles.switchTextNormal}>
                            {isLogin ? "Don't have an account? " : 'Already have an account? '}
                            <Text style={styles.switchTextBold}>{isLogin ? 'Sign Up' : 'Log In'}</Text>
                        </Text>
                    </TouchableOpacity>
                </Animated.View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    topShape: {
        position: 'absolute',
        top: -width * 0.4,
        right: -width * 0.2,
        width: width * 1.2,
        height: width * 1.2,
        borderRadius: width * 0.6,
        backgroundColor: colors.primary,
        opacity: 0.1,
    },
    inner: {
        flex: 1,
        justifyContent: 'center',
        padding: spacing.xl,
    },
    header: {
        alignItems: 'center',
        marginBottom: spacing.xxl,
    },
    logoBadge: {
        width: 100,
        height: 100,
        borderRadius: 30,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        transform: [{ rotate: '45deg' }],
        marginBottom: spacing.l,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    title: {
        fontSize: 36,
        fontWeight: '900',
        color: colors.text.primary,
        letterSpacing: -1,
    },
    subtitle: {
        fontSize: 22,
        fontWeight: '700',
        color: colors.primary,
        marginTop: spacing.xs,
    },
    tagline: {
        fontSize: 14,
        color: colors.text.secondary,
        marginTop: spacing.s,
        textAlign: 'center',
        paddingHorizontal: spacing.xl,
    },
    form: {
        width: '100%',
        marginTop: spacing.m,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 16,
        marginBottom: spacing.m,
        paddingHorizontal: spacing.m,
        height: 60,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    inputIcon: {
        marginRight: spacing.s,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: colors.text.primary,
        fontWeight: '500',
    },
    eyeBtn: {
        padding: spacing.s,
    },
    button: {
        backgroundColor: colors.primary,
        height: 60,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: spacing.m,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    buttonDisabled: {
        opacity: 0.7,
    },
    buttonContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '800',
    },
    switchButton: {
        marginTop: spacing.xl,
        alignItems: 'center',
    },
    switchTextNormal: {
        color: colors.text.secondary,
        fontSize: 15,
        fontWeight: '500',
    },
    switchTextBold: {
        color: colors.primary,
        fontWeight: '800',
    },
});

export default LoginScreen;
