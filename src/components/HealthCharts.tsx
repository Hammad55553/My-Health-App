import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView } from 'react-native';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import { colors, spacing } from '../theme';
import { HealthRecord, MealStatus } from '../services/healthService';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface HealthChartsProps {
    records: HealthRecord[];
}

const HealthCharts: React.FC<HealthChartsProps> = ({ records }) => {
    // Process data for charts
    const { lineData, barData, pieData } = useMemo(() => {
        // Filter only glucose records
        const glucoseRecords = records
            .filter(r => (r.glucoseValue !== undefined || (r.type === 'glucose' && r.value !== undefined)))
            .slice(0, 10) // Take last 10 for charts to avoid overcrowding
            .reverse(); // Show oldest to newest

        // 1. Line Chart Data (Trend)
        const lineLabels = glucoseRecords.map(r => {
            const date = new Date(r.timestamp?.seconds * 1000 || r.timestamp);
            return `${date.getDate()}/${date.getMonth() + 1}`;
        });
        const lineValues = glucoseRecords.map(r => r.glucoseValue || r.value || 0);

        // 2. Bar Chart Data (Daily Average - simplified to last few records for now)
        // In a real app, we would group by day. For now, let's just show the values as bars for variety.
        // Or better, let's group by meal status for bars?
        // Let's stick to values for Bar Chart too but maybe different subset.

        // Let's Group by Day for Bar Chart
        const dailyGroups: Record<string, number[]> = {};
        records.forEach(r => {
            if (r.glucoseValue || (r.type === 'glucose' && r.value)) {
                const date = new Date(r.timestamp?.seconds * 1000 || r.timestamp);
                const key = `${date.getDate()}/${date.getMonth() + 1}`;
                if (!dailyGroups[key]) dailyGroups[key] = [];
                dailyGroups[key].push(r.glucoseValue || r.value || 0);
            }
        });

        const barLabels = Object.keys(dailyGroups).slice(0, 6); // Last 6 days
        const barValues = barLabels.map(label => {
            const values = dailyGroups[label];
            const sum = values.reduce((a, b) => a + b, 0);
            return sum / values.length;
        });

        // 3. Pie Chart Data (Meal Status Distribution)
        const mealCounts: Record<string, number> = {};
        records.forEach(r => {
            if (r.mealStatus) {
                mealCounts[r.mealStatus] = (mealCounts[r.mealStatus] || 0) + 1;
            } else if (r.glucoseValue) {
                mealCounts['unknown'] = (mealCounts['unknown'] || 0) + 1;
            }
        });

        const pieChartData = [
            {
                name: 'Fasting',
                population: mealCounts['fasting'] || 0,
                color: '#FF6384',
                legendFontColor: '#7F7F7F',
                legendFontSize: 12,
            },
            {
                name: 'After Meal',
                population: mealCounts['after_meal'] || 0,
                color: '#36A2EB',
                legendFontColor: '#7F7F7F',
                legendFontSize: 12,
            },
            {
                name: 'Before Meal',
                population: mealCounts['before_meal'] || 0,
                color: '#FFCE56',
                legendFontColor: '#7F7F7F',
                legendFontSize: 12,
            },
            {
                name: 'Other',
                population: (mealCounts['general'] || 0) + (mealCounts['unknown'] || 0),
                color: '#4BC0C0',
                legendFontColor: '#7F7F7F',
                legendFontSize: 12,
            },
        ].filter(item => item.population > 0);

        return {
            lineData: {
                labels: lineLabels,
                datasets: [{ data: lineValues }]
            },
            barData: {
                labels: barLabels,
                datasets: [{ data: barValues }]
            },
            pieData: pieChartData
        };
    }, [records]);

    if (records.length === 0) {
        return (
            <View style={styles.chartContainer}>
                <Text style={styles.noDataText}>Add data to see charts</Text>
            </View>
        );
    }

    const chartConfig = {
        backgroundGradientFrom: "#fff",
        backgroundGradientTo: "#fff",
        color: (opacity = 1) => `rgba(255, 99, 132, ${opacity})`, // Primary color
        labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
        strokeWidth: 2,
        barPercentage: 0.5,
        useShadowColorFromDataset: false,
        decimalPlaces: 0,
    };

    return (
        <View style={styles.container}>
            {/* Graph Chart (Line) */}
            <View style={styles.chartCard}>
                <Text style={styles.chartTitle}>Glucose Trend (Graph)</Text>
                {lineData.datasets[0].data.length > 0 ? (
                    <LineChart
                        data={lineData}
                        width={SCREEN_WIDTH - 60}
                        height={220}
                        chartConfig={{
                            ...chartConfig,
                            color: (opacity = 1) => `rgba(134, 65, 244, ${opacity})`,
                        }}
                        bezier
                        style={styles.chart}
                    />
                ) : <Text>No Data</Text>}
            </View>

            {/* Bar Chart */}
            <View style={styles.chartCard}>
                <Text style={styles.chartTitle}>Daily Average (Bar)</Text>
                {barData.datasets[0].data.length > 0 ? (
                    <BarChart
                        data={barData}
                        width={SCREEN_WIDTH - 60}
                        height={220}
                        yAxisLabel=""
                        yAxisSuffix=""
                        chartConfig={{
                            ...chartConfig,
                            color: (opacity = 1) => `rgba(54, 162, 235, ${opacity})`,
                        }}
                        style={styles.chart}
                        showValuesOnTopOfBars
                    />
                ) : <Text>No Data</Text>}
            </View>

            {/* Pie Chart */}
            <View style={styles.chartCard}>
                <Text style={styles.chartTitle}>Meal Distribution (Pie)</Text>
                {pieData.length > 0 ? (
                    <PieChart
                        data={pieData}
                        width={SCREEN_WIDTH - 60}
                        height={220}
                        chartConfig={chartConfig}
                        accessor={"population"}
                        backgroundColor={"transparent"}
                        paddingLeft={"15"}
                        center={[10, 0]}
                        absolute
                    />
                ) : <Text>No Data</Text>}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: spacing.l,
    },
    chartCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: spacing.m,
        marginBottom: spacing.m,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
    },
    chartTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.text.primary,
        marginBottom: spacing.s,
        alignSelf: 'flex-start',
    },
    chart: {
        borderRadius: 16,
        marginVertical: 8,
    },
    noDataText: {
        textAlign: 'center',
        padding: 20,
        color: colors.text.secondary,
    },
    chartContainer: {
        padding: spacing.m,
        alignItems: 'center',
        justifyContent: 'center',
    }
});

export default HealthCharts;
