
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ruler, ArrowUp } from 'lucide-react-native';
import { colors, spacing } from '../../theme';

interface HeightCardProps {
    height: number;
    unit: string;
}


const HeightCard: React.FC<HeightCardProps> = ({ height, unit }) => {
    const totalInches = height * 0.393701;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);

    return (
        <View style={styles.card}>
            <View style={styles.iconContainer}>
                <Ruler size={20} color={colors.primary} />
            </View>
            <View style={styles.content}>
                <Text style={styles.title}>Height</Text>
                <View style={styles.valueRow}>
                    <Text style={styles.value}>{feet}'{inches}"</Text>
                    <Text style={styles.subValue}>({height} {unit})</Text>
                </View>
                {/* Maybe keep empty for now or add "Measuring Date" */}
                <View style={[styles.trendContainer, { backgroundColor: '#F3E5F5' }]}>
                    <Text style={[styles.trendText, { color: '#6A1B9A' }]}>Stable</Text>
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
    subValue: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.secondary,
        marginLeft: 4,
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

export default HeightCard;
