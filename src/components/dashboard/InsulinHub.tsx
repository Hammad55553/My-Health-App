import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Droplet } from 'lucide-react-native';
import { colors, spacing } from '../../theme';
import { HealthRecord } from '../../services/healthService';

interface InsulinHubProps {
    lastInsulin: HealthRecord | undefined;
    navigation: any;
}

const InsulinHub: React.FC<InsulinHubProps> = ({ lastInsulin, navigation }) => {
    const value = lastInsulin?.insulinUnits || lastInsulin?.value;
    const type = lastInsulin?.insulinType || 'Insulin';
    const time = lastInsulin ? new Date(lastInsulin.timestamp?.seconds * 1000 || lastInsulin.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

    return (
        <View style={[styles.hubContainer, { marginTop: spacing.l }]}>
            <View style={styles.hubHeaderRow}>
                <View style={styles.hubTitleRow}>
                    <View style={[styles.hubIcon, { backgroundColor: colors.accent.insulin + '15' }]}>
                        <Droplet size={20} color={colors.accent.insulin} />
                    </View>
                    <Text style={styles.hubTitle}>Insulin</Text>
                </View>
                <TouchableOpacity
                    style={[styles.hubAddBtn, { backgroundColor: colors.accent.insulin }]}
                    onPress={() => navigation.navigate('AddLog', { focus: 'insulin' })}
                >
                    <Text style={styles.hubAddBtnText}>+ Add Dose</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.hubMainContent}>
                <View>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                        <Text style={[styles.hubValue, { color: value ? colors.text.primary : colors.text.secondary }]}>
                            {value || '--'}
                        </Text>
                        <Text style={styles.hubUnit}>Units</Text>
                    </View>
                    <Text style={styles.hubStatus}>
                        {type} {time ? `• ${time}` : ''}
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
});

export default InsulinHub;
