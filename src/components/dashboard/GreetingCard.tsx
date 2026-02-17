import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, Animated } from 'react-native';
import { Calendar as CalendarIcon, User } from 'lucide-react-native';
import { colors, spacing } from '../../theme';

interface GreetingCardProps {
    userData: any;
}

const GreetingCard: React.FC<GreetingCardProps> = ({ userData }) => {
    const [imageError, setImageError] = useState(false);
    const fadeAnim = React.useRef(new Animated.Value(0)).current;
    const slideAnim = React.useRef(new Animated.Value(-20)).current;

    React.useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 800,
                useNativeDriver: true,
            }),
        ]).start();
    }, []);

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour >= 5 && hour < 12) return 'Good Morning ☀️';
        if (hour >= 12 && hour < 17) return 'Good Afternoon 🌤️';
        if (hour >= 17 && hour < 21) return 'Good Evening 🌙';
        return 'Good Night 😴';
    };

    return (
        <Animated.View style={[styles.headerContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.headerTop}>
                <View style={styles.userInfo}>
                    <View style={styles.avatarContainer}>
                        {userData?.photoURL && !imageError ? (
                            <Image
                                source={{ uri: userData?.photoURL }}
                                style={styles.avatarImage}
                                onError={() => setImageError(true)}
                            />
                        ) : (
                            userData?.displayName ? (
                                <Text style={styles.avatarText}>{userData.displayName.charAt(0).toUpperCase()}</Text>
                            ) : (
                                <User color={colors.primary} size={24} />
                            )
                        )}
                        <View style={styles.statusDot} />
                    </View>
                    <View>
                        <Text style={styles.greetingTitle}>{getGreeting()},</Text>
                        <Text style={styles.userName}>{userData?.displayName || 'User'}</Text>
                    </View>
                </View>
            </View>

            <View style={styles.headerDateRow}>
                <CalendarIcon size={14} color={colors.text.secondary} />
                <Text style={styles.headerDateText}>
                    {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' })}
                </Text>
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    headerContainer: {
        marginTop: spacing.s,
        marginBottom: spacing.xl,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    avatarContainer: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: colors.primary + '15',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.primary + '20',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
        borderRadius: 16,
    },
    avatarText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.primary,
    },
    statusDot: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: colors.success,
        borderWidth: 2,
        borderColor: colors.background,
        zIndex: 10,
        elevation: 10,
    },
    greetingTitle: {
        fontSize: 14,
        color: colors.text.secondary,
        fontWeight: '600',
    },
    userName: {
        fontSize: 22,
        fontWeight: '800',
        color: colors.text.primary,
    },
    headerDateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 12,
        backgroundColor: '#fff',
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    headerDateText: {
        fontSize: 12,
        color: colors.text.secondary,
        fontWeight: '600',
    },
});

export default GreetingCard;
