import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Heart, Activity } from 'lucide-react-native';
import { colors, spacing } from '../../theme';

interface BloodPressureCardProps {
    systolic: number;
    diastolic: number;
    pulse?: number;
}

const BloodPressureCard: React.FC<BloodPressureCardProps> = ({ systolic, diastolic, pulse }) => {
    // Determine status color based on systolic value
    let statusColor = colors.success;
    let statusText = 'Normal';

    if (systolic >= 140 || diastolic >= 90) {
        statusColor = colors.danger;
        statusText = 'High';
    } else if (systolic >= 120 && systolic < 140) {
        statusColor = '#FF9800'; // Warning/Orange
        statusText = 'Elevated';
    }

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <View style={[styles.iconContainer, { backgroundColor: '#FFEBEE' }]}>
                    <Heart size={20} color={colors.danger} />
                </View>
                <View style={[styles.statusBadge, { backgroundColor: statusColor + '15' }]}>
                    <Text style={[styles.statusText, { color: statusColor }]}>{statusText}</Text>
                </View>
            </View>

            <View style={styles.content}>
                <Text style={styles.label}>Blood Pressure</Text>
                <View style={styles.valueRow}>
                    <Text style={styles.value}>{systolic}/{diastolic}</Text>
                    <Text style={styles.unit}>mmHg</Text>
                </View>
                {pulse && (
                    <View style={styles.pulseContainer}>
                        <Activity size={14} color={colors.text.secondary} />
                        <Text style={styles.pulseText}>{pulse} BPM</Text>
                    </View>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: spacing.m,
        marginBottom: spacing.m,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.s,
    },
    iconContainer: {
        width: 36,
        height: 36,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
    },
    content: {
        marginTop: spacing.xs,
    },
    label: {
        fontSize: 14,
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
        fontWeight: 'bold',
        color: colors.text.primary,
    },
    unit: {
        fontSize: 14,
        color: colors.text.secondary,
        fontWeight: '500',
    },
    pulseContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        gap: 6,
    },
    pulseText: {
        fontSize: 13,
        color: colors.text.secondary,
        fontWeight: '500',
    }
});

export default BloodPressureCard;
