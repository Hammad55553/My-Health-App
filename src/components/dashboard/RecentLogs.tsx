import React from 'react';
import { View, Text, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { Activity, Droplet, Clock } from 'lucide-react-native';
import { colors, spacing } from '../../theme';
import { HealthRecord, MealStatus } from '../../services/healthService';
import { getSugarLevelInfo } from '../../utils/healthUtils';

interface RecentLogsProps {
    records: HealthRecord[];
    navigation: any;
    fadeAnim: Animated.Value;
    slideAnim: Animated.Value;
}

const RecentLogs: React.FC<RecentLogsProps> = ({ records, navigation, fadeAnim, slideAnim }) => {

    const getSugarColor = (value: number | undefined | null, mealStatus?: MealStatus | null) => {
        return getSugarLevelInfo(value, mealStatus).color;
    };

    const validRecords = records.filter(item => {
        const glucoseVal = item.glucoseValue ?? (item.type === 'glucose' ? item.value : undefined);
        const hasGlucose = glucoseVal !== undefined && glucoseVal !== null && Number(glucoseVal) > 0;

        const insulinVal: any = item.insulinUnits ?? (item.type === 'insulin' ? item.value : undefined);
        const hasInsulin = insulinVal !== undefined && insulinVal !== null && (typeof insulinVal === 'string' ? insulinVal.trim() !== '' : Number(insulinVal) > 0);

        return hasGlucose || hasInsulin;
    });

    return (
        <View style={styles.container}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recent Logs</Text>
                <TouchableOpacity onPress={() => navigation.navigate('History')}>
                    <Text style={styles.seeAll}>Full History</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.recordsList}>
                {validRecords.slice(0, 5).length === 0 ? (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyText}>No logs yet. Click '+' to start!</Text>
                    </View>
                ) : (
                    validRecords.slice(0, 5).map((item, idx) => (
                        <Animated.View
                            key={item.id}
                            style={{
                                opacity: fadeAnim,
                                transform: [{ translateY: slideAnim }]
                            }}
                        >
                            <TouchableOpacity
                                style={styles.recordCard}
                                onPress={() => navigation.navigate('History')}
                                activeOpacity={0.7}
                            >
                                <View style={styles.recordLeft}>
                                    <View style={[styles.recordIconBox, { backgroundColor: (item.glucoseValue || item.type === 'glucose') ? colors.accent.blood + '15' : colors.accent.insulin + '15' }]}>
                                        {(item.glucoseValue || item.type === 'glucose') ? (
                                            <Activity size={20} color={colors.accent.blood} />
                                        ) : (
                                            <Droplet size={20} color={colors.accent.insulin} />
                                        )}
                                    </View>
                                    <View style={styles.recordInfo}>
                                        <Text style={styles.recordTitle}>
                                            {item.glucoseValue && item.insulinUnits ? 'Combined Log' :
                                                item.glucoseValue || item.type === 'glucose' ? 'Blood Sugar' : 'Insulin Dose'}
                                        </Text>
                                        <View style={styles.recordTimeRow}>
                                            <Clock size={12} color={colors.text.secondary} />
                                            <Text style={styles.recordTime}>
                                                {new Date(item.timestamp?.seconds * 1000 || item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
                                            </Text>
                                        </View>
                                    </View>
                                </View>

                                <View style={styles.recordRight}>
                                    {item.glucoseValue !== undefined && (
                                        <Text style={[styles.recordValSugar, { color: getSugarColor(item.glucoseValue, item.mealStatus) }]}>
                                            {item.glucoseValue} <Text style={styles.miniUnit}>mg</Text>
                                        </Text>
                                    )}
                                    {item.insulinUnits !== undefined && (
                                        <Text style={styles.recordValInsulin}>
                                            {item.insulinUnits} <Text style={styles.miniUnit}>u</Text>
                                        </Text>
                                    )}
                                </View>
                            </TouchableOpacity>
                        </Animated.View>
                    ))
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: spacing.xxl,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.m,
    },
    sectionTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: colors.text.primary,
    },
    seeAll: {
        color: colors.primary,
        fontWeight: '700',
        fontSize: 14,
    },
    recordsList: {
        gap: spacing.s,
    },
    recordCard: {
        backgroundColor: '#fff',
        padding: spacing.m,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    recordLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    recordIconBox: {
        width: 44,
        height: 44,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.m,
    },
    recordInfo: {
        justifyContent: 'center',
    },
    recordTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text.primary,
    },
    recordTimeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
        gap: 4,
    },
    recordTime: {
        fontSize: 12,
        color: colors.text.secondary,
        fontWeight: '500',
    },
    recordRight: {
        alignItems: 'flex-end',
    },
    recordValSugar: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    recordValInsulin: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.accent.insulin,
    },
    miniUnit: {
        fontSize: 10,
        fontWeight: '600',
        color: colors.text.secondary,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: spacing.xxl,
    },
    emptyText: {
        color: colors.text.secondary,
        fontSize: 16,
        fontWeight: '500',
    }
});

export default RecentLogs;
