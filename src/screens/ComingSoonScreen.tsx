import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Platform } from 'react-native';
import { ChevronLeft, Construction, Clock } from 'lucide-react-native';
import { colors, spacing } from '../theme';

interface ComingSoonScreenProps {
    navigation: any;
    route: any;
}

const ComingSoonScreen: React.FC<ComingSoonScreenProps> = ({ navigation, route }) => {
    const { featureName = 'Feature' } = route.params || {};

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <ChevronLeft size={24} color={colors.text.primary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{featureName}</Text>
                <View style={{ width: 40 }} />
            </View>

            <View style={styles.content}>
                <View style={styles.iconContainer}>
                    <Construction size={64} color={colors.primary} />
                </View>
                <Text style={styles.title}>Coming Soon!</Text>
                <Text style={styles.subtitle}>
                    We are currently building the <Text style={{ fontWeight: 'bold' }}>{featureName}</Text> module to help you track your health better.
                </Text>

                <View style={styles.badge}>
                    <Clock size={16} color={colors.text.secondary} />
                    <Text style={styles.badgeText}>Under Construction</Text>
                </View>

                <TouchableOpacity style={styles.homeBtn} onPress={() => navigation.navigate('Home')}>
                    <Text style={styles.homeBtnText}>Back to Dashboard</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
        paddingTop: Platform.OS === 'android' ? 30 : 0,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.l,
        paddingBottom: spacing.m,
        backgroundColor: colors.background,
        // Flat design, no border or shadow for now as per preference, or subtle border
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text.primary,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    iconContainer: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: colors.primary + '10',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.l,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
        color: colors.text.primary,
        marginBottom: spacing.s,
    },
    subtitle: {
        fontSize: 16,
        color: colors.text.secondary,
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: spacing.xl,
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: colors.surface,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colors.borderColor,
        marginBottom: 40,
    },
    badgeText: {
        fontSize: 14,
        color: colors.text.secondary,
        fontWeight: '600',
    },
    homeBtn: {
        backgroundColor: colors.primary,
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 16,
        width: '100%',
        alignItems: 'center',
    },
    homeBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default ComingSoonScreen;
