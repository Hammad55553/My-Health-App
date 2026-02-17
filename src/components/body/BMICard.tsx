
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing } from '../../theme';

interface BMICardProps {
    weight: number;
    height: number; // in meters
}

const BMICard: React.FC<BMICardProps> = ({ weight, height }) => {

    let bmi = '0.0';
    let bmiValue = 0;

    if (height > 0 && weight > 0) {
        bmi = (weight / (height * height)).toFixed(1);
        bmiValue = parseFloat(bmi);
    }

    let status = 'Normal';
    let statusColor = '#4CAF50';
    let percentage = 50;

    if (bmiValue < 18.5) {
        status = 'Underweight';
        statusColor = '#FFC107';
        percentage = 20;
    } else if (bmiValue >= 18.5 && bmiValue < 25) {
        status = 'Normal';
        statusColor = '#4CAF50';
        percentage = 50;
    } else if (bmiValue >= 25 && bmiValue < 30) {
        status = 'Overweight';
        statusColor = '#FF9800';
        percentage = 80;
    } else {
        status = 'Obese';
        statusColor = '#F44336';
        percentage = 95;
    }

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <Text style={styles.title}>Body Mass Index (BMI)</Text>
                <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
                    <Text style={[styles.statusText, { color: statusColor }]}>{status}</Text>
                </View>
            </View>

            <View style={styles.content}>
                <Text style={styles.bmiValue}>{bmi}</Text>

                {/* Visual Bar */}
                <View style={styles.barContainer}>
                    <View style={[styles.barFill, { width: `${percentage}%`, backgroundColor: statusColor }]} />
                </View>

                <View style={styles.labels}>
                    <Text style={styles.label}>15</Text>
                    <Text style={styles.label}>18.5</Text>
                    <Text style={styles.label}>25</Text>
                    <Text style={styles.label}>30</Text>
                    <Text style={styles.label}>40</Text>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: spacing.m,
        marginBottom: spacing.m,
        // Premium shadow
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.l,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.text.primary,
    },
    statusBadge: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '700',
    },
    content: {
        alignItems: 'center',
    },
    bmiValue: {
        fontSize: 48,
        fontWeight: '900',
        color: colors.text.primary,
        marginBottom: spacing.m,
    },
    barContainer: {
        height: 12,
        width: '100%',
        backgroundColor: '#f0f0f0',
        borderRadius: 6,
        overflow: 'hidden',
        marginBottom: 8,
    },
    barFill: {
        height: '100%',
        borderRadius: 6,
    },
    labels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        paddingHorizontal: 2,
    },
    label: {
        fontSize: 10,
        color: colors.text.secondary,
        fontWeight: '600',
    }
});

export default BMICard;
