import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Activity } from 'lucide-react-native';
import { colors, spacing } from '../../theme';
import { HealthRecord } from '../../services/healthService';
import { getSugarLevelInfo } from '../../utils/healthUtils';

interface GlucoseHubProps {
    records: HealthRecord[];
    lastGlucose: HealthRecord | undefined;
    navigation: any;
}

const GlucoseHub: React.FC<GlucoseHubProps> = ({ records, lastGlucose, navigation }) => {
    const value = lastGlucose?.glucoseValue || lastGlucose?.value;
    const status = value ? getSugarLevelInfo(value, lastGlucose?.mealStatus ?? undefined).status : 'No Data';
    const statusColor = value ? getSugarLevelInfo(value, lastGlucose?.mealStatus ?? undefined).color : colors.text.secondary;
    const time = lastGlucose ? new Date(lastGlucose.timestamp?.seconds * 1000 || lastGlucose.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

    return (
        <View style={styles.hubContainer}>
            <View style={styles.hubHeaderRow}>
                <View style={styles.hubTitleRow}>
                    <View style={[styles.hubIcon, { backgroundColor: colors.accent.blood + '15' }]}>
                        <Activity size={20} color={colors.accent.blood} />
                    </View>
                    <Text style={styles.hubTitle}>Glucose</Text>
                </View>
                <TouchableOpacity
                    style={[styles.hubAddBtn, { backgroundColor: colors.accent.blood }]}
                    onPress={() => navigation.navigate('AddLog', { focus: 'glucose' })}
                >
                    <Text style={styles.hubAddBtnText}>+ Add Log</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.hubMainContent}>
                <View>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                        <Text style={[styles.hubValue, { color: value ? colors.text.primary : colors.text.secondary }]}>
                            {value || '--'}
                        </Text>
                        <Text style={styles.hubUnit}>mg/dL</Text>
                    </View>
                    <Text style={[styles.hubStatus, { color: statusColor }]}>
                        {status} {time ? `• ${time}` : ''}
                    </Text>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    hubContainer: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: spacing.m,
        borderWidth: 1,
        borderColor: colors.borderColor,
        marginBottom: spacing.m,
    },
    hubHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.m,
    },
    hubTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    hubIcon: {
        width: 36,
        height: 36,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    hubTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: colors.text.primary,
    },
    hubAddBtn: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 10,
    },
    hubAddBtnText: {
        fontSize: 12,
        color: '#fff',
        fontWeight: '700',
    },
    hubMainContent: {
        marginBottom: spacing.m,
    },
    hubValue: {
        fontSize: 36,
        fontWeight: '900',
        letterSpacing: -1,
    },
    hubUnit: {
        fontSize: 14,
        color: colors.text.secondary,
        fontWeight: '600',
        marginLeft: 6,
        marginBottom: 6,
    },
    hubStatus: {
        fontSize: 14,
        fontWeight: '600',
        marginTop: 4,
    },
    hubChartContainer: {
        marginTop: spacing.s,
    },
});

export default GlucoseHub;
