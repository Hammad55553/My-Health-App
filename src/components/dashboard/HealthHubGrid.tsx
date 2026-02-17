
import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Scale, Heart, Footprints, Eye, Dumbbell, ChevronRight, Activity, Droplet } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { colors, spacing } from '../../theme';
import { HealthRecord } from '../../services/healthService';
import { getSugarLevelInfo } from '../../utils/healthUtils';

interface HealthHubGridProps {
    lastGlucose: HealthRecord | undefined;
    lastInsulin: HealthRecord | undefined;
    lastWeight?: HealthRecord;
    lastBloodPressure?: HealthRecord;
    navigation: any;
}

const HealthHubGrid: React.FC<HealthHubGridProps> = ({ lastGlucose, lastInsulin, lastWeight, lastBloodPressure, navigation }) => {
    // Animations
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;

    useEffect(() => {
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

    // Helper for Glucose
    const glucoseValue = lastGlucose?.glucoseValue || lastGlucose?.value;
    // Helper for Insulin
    const insulinValue = lastInsulin?.insulinUnits || lastInsulin?.value;

    return (
        <Animated.View style={[styles.gridContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            {/* Diabetes Care Card (Combined with Gradient) */}
            <TouchableOpacity
                style={[styles.gridCard, styles.diabetesCard, { width: '100%' }]}
                activeOpacity={0.9}
                onPress={() => navigation.navigate('AddLog', { focus: 'glucose' })}
            >
                {/* Gradient Background */}
                <View style={StyleSheet.absoluteFillObject}>
                    <Svg height="100%" width="100%">
                        <Defs>
                            <LinearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                                <Stop offset="0" stopColor={colors.accent.blood} stopOpacity="1" />
                                <Stop offset="1" stopColor="#D32F2F" stopOpacity="1" />
                            </LinearGradient>
                        </Defs>
                        <Rect x="0" y="0" width="100%" height="100%" rx={24} ry={24} fill="url(#grad)" />
                    </Svg>
                    {/* Decorative Circles Removed */}
                    <Svg height="100%" width="100%" style={StyleSheet.absoluteFillObject}>
                        <Definitions />
                        {/* <Rect x="-20" y="-20" width="100" height="100" rx={50} fill="white" opacity="0.1" />
                        <Rect x="280" y="40" width="120" height="120" rx={60} fill="white" opacity="0.1" /> */}
                    </Svg>
                </View>

                <View style={[styles.cardContentRow, { paddingVertical: 8 }]}>
                    <View style={styles.cardHeader}>
                        <View style={[styles.iconContainer, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                            <Activity size={24} color="#fff" />
                        </View>
                        <View>
                            <Text style={[styles.cardTitle, { color: 'rgba(255,255,255,0.9)' }]}>Diabetes Monitor</Text>
                            <Text style={[styles.cardSubtitle, { color: 'rgba(255,255,255,0.7)' }]}>Track your levels</Text>
                        </View>
                    </View>

                    <View style={styles.diabetesValues}>
                        <View style={styles.valueGroup}>
                            <Text style={[styles.valueLabel, { color: 'rgba(255,255,255,0.7)' }]}>Glucose</Text>
                            <Text style={[styles.mainValue, { color: '#fff' }]}>
                                {glucoseValue ? glucoseValue : '--'} <Text style={{ fontSize: 14, fontWeight: '500' }}>mg/dL</Text>
                            </Text>
                        </View>
                        <View style={[styles.divider, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />
                        <View style={styles.valueGroup}>
                            <Text style={[styles.valueLabel, { color: 'rgba(255,255,255,0.7)' }]}>Insulin</Text>
                            <Text style={[styles.mainValue, { color: '#fff' }]}>
                                {insulinValue ? insulinValue : '--'} <Text style={{ fontSize: 14, fontWeight: '500' }}>u</Text>
                            </Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>

            {/* Other Cards Grid */}
            <View style={styles.row}>
                {/* Body Metrics */}
                <TouchableOpacity
                    style={styles.gridCard}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('BodyMetrics')}
                >
                    <View style={[styles.iconBox, { backgroundColor: '#E8F5E9' }]}>
                        <Scale size={22} color="#2E7D32" />
                    </View>
                    <View>
                        <Text style={styles.cardLabel}>Body Metrics</Text>
                        <Text style={styles.cardValue}>
                            {lastWeight ? `${lastWeight.weight ?? '--'} kg` : '--'}
                        </Text>
                    </View>
                </TouchableOpacity>

                {/* Blood Pressure */}
                <TouchableOpacity
                    style={styles.gridCard}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('BloodPressure')}
                >
                    <View style={[styles.iconBox, { backgroundColor: '#FFEBEE' }]}>
                        <Heart size={22} color="#C62828" />
                    </View>
                    <View>
                        <Text style={styles.cardLabel}>Blood Pressure</Text>
                        <Text style={styles.cardValue}>
                            {lastBloodPressure ? `${lastBloodPressure.systolic}/${lastBloodPressure.diastolic}` : '--/--'}
                        </Text>
                    </View>
                </TouchableOpacity>
            </View>

            <View style={styles.row}>
                {/* Steps */}
                <TouchableOpacity
                    style={styles.gridCard}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('ComingSoon', { featureName: 'Daily Steps' })}
                >
                    <View style={[styles.iconBox, { backgroundColor: '#E3F2FD' }]}>
                        <Footprints size={22} color="#1565C0" />
                    </View>
                    <View>
                        <Text style={styles.cardLabel}>Daily Steps</Text>
                        <Text style={styles.cardValue}>--</Text>
                    </View>
                </TouchableOpacity>

                {/* Eye Care */}
                <TouchableOpacity
                    style={styles.gridCard}
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate('EyeCare')}
                >
                    <View style={[styles.iconBox, { backgroundColor: '#FFF3E0' }]}>
                        <Eye size={22} color="#EF6C00" />
                    </View>
                    <View>
                        <Text style={styles.cardLabel}>Eye Care</Text>
                        <Text style={styles.cardValue}>View</Text>
                    </View>
                </TouchableOpacity>
            </View>

            {/* Workout Status (Full Width) */}
            <TouchableOpacity
                style={[styles.gridCard, { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 }]}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('Workout')}
            >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                    <View style={[styles.iconBox, { backgroundColor: '#F3E5F5', width: 44, height: 44 }]}>
                        <Dumbbell size={24} color="#6A1B9A" />
                    </View>
                    <View>
                        <Text style={styles.cardLabel}>Workout Status</Text>
                        <Text style={styles.cardValue}>View Activity</Text>
                    </View>
                </View>
                <ChevronRight size={20} color={colors.text.secondary} />
            </TouchableOpacity>

        </Animated.View>
    );
};

// SVG Definitions Helper for Reusability (Mock)
const Definitions = () => (
    <Defs />
);

const styles = StyleSheet.create({
    gridContainer: {
        marginBottom: spacing.l,
        gap: 12,
    },
    row: {
        flexDirection: 'row',
        gap: 12,
        justifyContent: 'space-between',
    },
    gridCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 16,
        width: '48%',
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    diabetesCard: {
        borderWidth: 0,
        padding: 20,
        overflow: 'hidden',
        minHeight: 140, // Ensure height for gradient
        justifyContent: 'center',
    },
    cardContentRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    cardHeader: {
        gap: 4
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '700',
    },
    cardSubtitle: {
        fontSize: 12,
        fontWeight: '500',
    },
    diabetesValues: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        backgroundColor: 'rgba(0,0,0,0.1)',
        padding: 12,
        borderRadius: 16,
    },
    valueGroup: {
        alignItems: 'center',
    },
    valueLabel: {
        fontSize: 11,
        fontWeight: '600',
        marginBottom: 2,
    },
    mainValue: {
        fontSize: 18,
        fontWeight: '800',
    },
    divider: {
        width: 1,
        height: 24,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    cardLabel: {
        fontSize: 13,
        color: colors.text.secondary,
        fontWeight: '600',
        marginBottom: 4,
    },
    cardValue: {
        fontSize: 17,
        fontWeight: '700',
        color: colors.text.primary,
    }
});

export default HealthHubGrid;
