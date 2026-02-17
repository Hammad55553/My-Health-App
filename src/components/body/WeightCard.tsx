
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Scale, ArrowUp, ArrowDown } from 'lucide-react-native';
import { colors, spacing } from '../../theme';

interface WeightCardProps {
    weight: number;
    unit: string;
}

const WeightCard: React.FC<WeightCardProps> = ({ weight, unit }) => {
    return (
        <View style={styles.card}>
            <View style={styles.iconContainer}>
                <Scale size={20} color={colors.primary} />
            </View>
            <View style={styles.content}>
                <Text style={styles.title}>Weight</Text>
                <View style={styles.valueRow}>
                    <Text style={styles.value}>{weight}</Text>
                    <Text style={styles.unit}>{unit}</Text>
                </View>
                {/* Trend (example data) */}
                <View style={[styles.trendContainer, { backgroundColor: '#E8F5E9' }]}>
                    <ArrowDown size={12} color="#2E7D32" />
                    <Text style={[styles.trendText, { color: '#2E7D32' }]}>0.5%</Text>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: spacing.m,
        // Premium shadow
        borderWidth: 1,
        borderColor: colors.borderColor,
        minHeight: 140,
        justifyContent: 'space-between',
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: colors.primary + '15',
        justifyContent: 'center',
        alignItems: 'center',
        alignSelf: 'flex-start',
    },
    content: {
        marginTop: 12,
    },
    title: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.secondary,
        marginBottom: 4,
    },
    valueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 4,
    },
    value: {
        fontSize: 28,
        fontWeight: '800',
        color: colors.text.primary,
    },
    unit: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.secondary,
    },
    trendContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        alignSelf: 'flex-start',
        marginTop: 8,
        gap: 4,
    },
    trendText: {
        fontSize: 12,
        fontWeight: '700',
    }
});

export default WeightCard;
