import React from 'react';
import { View, Text, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { Activity, Droplet, Clock, Scale, Heart, Dumbbell, Eye } from 'lucide-react-native';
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
        // Show all recent activities for this user
        return true;
    });

    const getRecordTitle = (item: HealthRecord) => {
        switch (item.type) {
            case 'glucose':
                return 'Blood Sugar';
            case 'insulin':
                return 'Insulin Dose';
            case 'bloodPressure':
                return 'Blood Pressure';
            case 'weight':
                return 'Weight';
            case 'height':
                return 'Height';
            case 'workout':
                return 'Workout';
            case 'eyeCare':
                return 'Eye Care';
            default:
                if (item.type === 'unified') {
                    if (item.glucoseValue && item.insulinUnits) return 'Sugar & Insulin';
                    if (item.insulinUnits) return 'Insulin Dose';
                    return 'Blood Sugar';
                }
                return 'Health Log';
        }
    };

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
                                    <View style={[styles.recordIconBox, { 
                                        backgroundColor: 
                                            (item.type === 'glucose' || item.type === 'bloodPressure') ? colors.accent.blood + '15' : 
                                            (item.type === 'insulin' || item.type === 'unified') ? colors.accent.insulin + '15' : 
                                            (item.type === 'weight' || item.type === 'height') ? colors.success + '15' : 
                                            item.type === 'workout' ? colors.primary + '15' : 
                                            item.type === 'eyeCare' ? colors.secondary + '15' : 
                                            colors.primary + '15' 
                                    }]}>
                                        {item.type === 'insulin' || (item.type === 'unified' && !item.glucoseValue) ? <Droplet size={20} color={colors.accent.insulin} /> :
                                         item.type === 'bloodPressure' ? <Heart size={20} color={colors.accent.blood} /> :
                                         (item.type === 'weight' || item.type === 'height') ? <Scale size={20} color={colors.success} /> :
                                         item.type === 'workout' ? <Dumbbell size={20} color={colors.primary} /> :
                                         item.type === 'eyeCare' ? <Eye size={20} color={colors.secondary} /> :
                                         (item.type === 'glucose' || item.type === 'unified') ? <Activity size={20} color={colors.accent.blood} /> :
                                         <Activity size={20} color={colors.primary} />}
                                    </View>
                                    <View style={styles.recordInfo}>
                                        <Text style={styles.recordTitle}>
                                            {getRecordTitle(item)}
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
                                    {/* Glucose Value */}
                                    {(item.glucoseValue !== undefined && item.glucoseValue !== null) && (
                                        <Text style={[styles.recordValSugar, { color: getSugarColor(item.glucoseValue, item.mealStatus) }]}>
                                            {item.glucoseValue} <Text style={styles.miniUnit}>mg</Text>
                                        </Text>
                                    )}
                                    {/* Insulin Value */}
                                    {item.insulinUnits !== undefined && item.insulinUnits !== null && (
                                        <Text style={styles.recordValInsulin}>
                                            {item.insulinUnits} <Text style={styles.miniUnit}>u</Text>
                                        </Text>
                                    )}
                                    {/* Blood Pressure */}
                                    {item.type === 'bloodPressure' && (
                                        <Text style={[styles.recordValSugar, { color: colors.accent.blood }]}>
                                            {item.systolic}/{item.diastolic} <Text style={styles.miniUnit}>mmHg</Text>
                                        </Text>
                                    )}
                                    {/* Weight / Height */}
                                    {item.type === 'weight' && (
                                        <Text style={[styles.recordValSugar, { color: colors.success }]}>
                                            {item.weight} <Text style={styles.miniUnit}>kg</Text>
                                        </Text>
                                    )}
                                    {item.type === 'height' && (
                                        <Text style={[styles.recordValSugar, { color: colors.success }]}>
                                            {item.height} <Text style={styles.miniUnit}>cm</Text>
                                        </Text>
                                    )}
                                    {/* Workout */}
                                    {item.type === 'workout' && (
                                        <Text style={[styles.recordValSugar, { color: colors.primary }]}>
                                            {item.durationMinutes} <Text style={styles.miniUnit}>min</Text>
                                        </Text>
                                    )}
                                    {/* Eye Care */}
                                    {item.type === 'eyeCare' && (
                                        <Text style={[styles.recordValSugar, { color: colors.secondary }]}>
                                            Checked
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
