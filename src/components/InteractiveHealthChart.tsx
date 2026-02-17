import React, { useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, ScrollView } from 'react-native';
import { colors, spacing } from '../theme';
import { HealthRecord } from '../services/healthService';
import HighchartsWrapper from './HighchartsWrapper';

interface HealthChartsHighchartsProps {
    records: HealthRecord[];
    height?: number;
    hideTitle?: boolean;
}

type Granularity = 'LastDay' | 'LastWeek' | 'LastMonth' | 'Last2Months' | 'Last3Months';

const HealthChartsHighcharts: React.FC<HealthChartsHighchartsProps> = ({ records, height = 320, hideTitle = false }) => {
    const [granularity, setGranularity] = useState<Granularity>('LastWeek');

    const chartData = useMemo(() => {
        // Filter records based on time
        const now = new Date();
        let cutoffDate = new Date();

        switch (granularity) {
            case 'LastDay':
                cutoffDate.setDate(now.getDate() - 1);
                break;
            case 'LastWeek':
                cutoffDate.setDate(now.getDate() - 7);
                break;
            case 'LastMonth':
                cutoffDate.setMonth(now.getMonth() - 1);
                break;
            case 'Last2Months':
                cutoffDate.setMonth(now.getMonth() - 2);
                break;
            case 'Last3Months':
                cutoffDate.setMonth(now.getMonth() - 3);
                break;
        }

        const filteredRecords = records.filter(r => {
            const date = new Date(r.timestamp?.seconds * 1000 || r.timestamp);
            return date >= cutoffDate;
        }).sort((a, b) => {
            const dateA = new Date(a.timestamp?.seconds * 1000 || a.timestamp);
            const dateB = new Date(b.timestamp?.seconds * 1000 || b.timestamp);
            return dateA.getTime() - dateB.getTime();
        });

        const glucoseData: any[] = [];
        const insulinData: any[] = [];
        const categories: string[] = [];

        filteredRecords.forEach(r => {
            const date = new Date(r.timestamp?.seconds * 1000 || r.timestamp);
            const label = `${date.getDate()}/${date.getMonth() + 1} ${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;

            categories.push(label);

            let gVal = null;
            let iVal = null;

            // Resolve Glucose Value
            if (r.glucoseValue !== undefined) {
                gVal = r.glucoseValue;
            } else if (r.type === 'glucose' && r.value !== undefined) {
                gVal = r.value;
            }

            // Resolve Insulin Value
            if (r.insulinUnits !== undefined) {
                iVal = r.insulinUnits;
            } else if (r.type === 'insulin' && r.value !== undefined) {
                iVal = r.value;
            }

            glucoseData.push(gVal);
            insulinData.push(iVal);
        });

        return {
            categories,
            series: {
                glucose: glucoseData,
                insulin: insulinData
            }
        };

    }, [records, granularity]);

    const options = useMemo(() => {
        return {
            title: {
                text: hideTitle ? null : `Health Trends (${granularity.replace('Last', '')})`,
                style: { fontSize: '16px' }
            },
            subtitle: {
                text: hideTitle ? null : 'Glucose and Insulin Levels'
            },
            xAxis: {
                categories: chartData.categories,
                title: { text: null }
            },
            yAxis: [{ // Primary yAxis
                labels: {
                    format: '{value} mg',
                    style: { color: colors.accent.blood }
                },
                title: {
                    text: 'Glucose',
                    style: { color: colors.accent.blood }
                }
            }, { // Secondary yAxis
                title: {
                    text: 'Insulin',
                    style: { color: colors.accent.insulin }
                },
                labels: {
                    format: '{value} u',
                    style: { color: colors.accent.insulin }
                },
                opposite: true
            }],
            series: [{
                name: 'Glucose',
                type: 'spline',
                yAxis: 0,
                data: chartData.series.glucose,
                lineWidth: 3,
                zones: [{
                    value: 70,
                    color: '#8B4513' // Brown for Low/Hypo
                }, {
                    value: 140,
                    color: '#32D74B' // Green for Normal
                }, {
                    color: '#FF453A' // Red for High/Hyper
                }],
                tooltip: { valueSuffix: ' mg/dL' }
            }, {
                name: 'Insulin',
                type: 'spline',
                yAxis: 1,
                data: chartData.series.insulin,
                color: colors.accent.insulin,
                tooltip: { valueSuffix: ' units' }
            }],
            credits: { enabled: false },
            plotOptions: {
                series: {
                    connectNulls: true // Connect lines over null values for Glucose
                }
            }
        };
    }, [chartData, granularity, hideTitle]);

    return (
        <View style={[styles.container, hideTitle && { borderWidth: 0, padding: 0, marginHorizontal: 0 }]}>
            {!hideTitle && (
                <View style={styles.header}>
                    <Text style={styles.title}>History Analysis</Text>
                </View>
            )}

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.toggleRow}
                style={styles.toggleContainer}
            >
                {(['LastDay', 'LastWeek', 'LastMonth', 'Last2Months', 'Last3Months'] as Granularity[]).map((period) => (
                    <TouchableOpacity
                        key={period}
                        style={[styles.toggleBtn, granularity === period && styles.toggleBtnActive]}
                        onPress={() => setGranularity(period)}
                    >
                        <Text style={[styles.toggleText, granularity === period && styles.toggleTextActive]}>
                            {period.replace('Last', '')}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            <View style={[styles.chartWrapper, { height: height }]}>
                <HighchartsWrapper options={options} height={height} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: spacing.l,
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 8, // Increased padding
        // marginHorizontal: spacing.s,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    header: {
        marginBottom: spacing.s, // Adjusted margin
        paddingHorizontal: spacing.s,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text.primary,
    },
    toggleContainer: {
        marginBottom: spacing.m,
        maxHeight: 40,
    },
    toggleRow: {
        gap: spacing.s,
        paddingHorizontal: spacing.s, // Adjusted
    },
    toggleBtn: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.border,
    },
    toggleBtnActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    toggleText: {
        fontSize: 12,
        color: colors.text.secondary,
        fontWeight: '600',
    },
    toggleTextActive: {
        color: '#fff',
    },
    chartWrapper: {
        height: 320,
        overflow: 'hidden',
        borderRadius: 16,
    }
});

export default HealthChartsHighcharts;
