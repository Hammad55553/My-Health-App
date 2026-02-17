import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    StatusBar,
    Animated,
    FlatList,
    ActivityIndicator,
    SafeAreaView,
    Dimensions,
    Platform
} from 'react-native';
import { ChevronLeft, Plus, History as HistoryIcon, Edit2, ChevronRight, Activity, TrendingUp, Scale, Ruler } from 'lucide-react-native';
import { colors, spacing } from '../theme';
import WeightCard from '../components/body/WeightCard';
import HeightCard from '../components/body/HeightCard';
import BMICard from '../components/body/BMICard';
import AddBodyMetricModal from '../components/body/AddBodyMetricModal';
import { getAllRecordsQuery, HealthRecord } from '../services/healthService';
import { onSnapshot } from '@react-native-firebase/firestore';
import Svg, { Defs, LinearGradient, Stop, Rect, Circle } from 'react-native-svg';

const { width } = Dimensions.get('window');

const BodyMetricsScreen = ({ navigation }: any) => {
    // Animations
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;

    // State
    const [records, setRecords] = useState<HealthRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [modalType, setModalType] = useState<'weight' | 'height'>('weight');
    const [selectedRecord, setSelectedRecord] = useState<HealthRecord | null>(null);
    const [activeTab, setActiveTab] = useState<'weight' | 'height'>('weight');

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.spring(slideAnim, {
                toValue: 0,
                friction: 6,
                tension: 40,
                useNativeDriver: true,
            })
        ]).start();

        const q = getAllRecordsQuery();
        if (!q) return;

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data: HealthRecord[] = [];
            snapshot.forEach((doc: any) => {
                data.push({ id: doc.id, ...doc.data() } as HealthRecord);
            });
            // Filter strictly for body metrics
            const bodyData = data.filter(r => r.type === 'weight' || r.type === 'height');
            setRecords(bodyData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    // Derived Data
    const weightRecords = useMemo(() => records.filter(r => r.type === 'weight'), [records]);
    const heightRecords = useMemo(() => records.filter(r => r.type === 'height'), [records]);

    const latestWeight = weightRecords.length > 0 ? weightRecords[0] : null;
    const latestHeight = heightRecords.length > 0 ? heightRecords[0] : null;

    const currentWeight = latestWeight?.weight || 0;
    const currentHeight = latestHeight?.height || 0;

    const handleAdd = (type: 'weight' | 'height') => {
        setModalType(type);
        setSelectedRecord(null);
        setModalVisible(true);
    };

    const handleEdit = (record: HealthRecord) => {
        setModalType(record.type as 'weight' | 'height');
        setSelectedRecord(record);
        setModalVisible(true);
    };


    const renderHistoryItem = ({ item, index }: { item: HealthRecord, index: number }) => {
        let valueDisplay = '';
        if (item.type === 'weight') {
            valueDisplay = `${item.weight} kg`;
        } else if (item.type === 'height') {
            const height = item.height || 0;
            const totalInches = height * 0.393701;
            const feet = Math.floor(totalInches / 12);
            const inches = Math.round(totalInches % 12);
            valueDisplay = `${feet}'${inches}" (${height} cm)`;
        }

        return (
            <Animated.View
                style={{
                    opacity: fadeAnim,
                    transform: [{
                        translateY: fadeAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [50 * (index + 1), 0]
                        })
                    }]
                }}
            >
                <TouchableOpacity style={styles.historyItem} onPress={() => handleEdit(item)}>
                    <View style={styles.historyLeft}>
                        <View style={[styles.iconBox, { backgroundColor: item.type === 'weight' ? '#E3F2FD' : '#E8F5E9' }]}>
                            {item.type === 'weight' ? (
                                <Scale size={18} color={colors.primary} />
                            ) : (
                                <Ruler size={18} color={colors.success} />
                            )}
                        </View>
                        <View>
                            <Text style={styles.historyDate}>
                                {new Date(item.timestamp?.seconds ? item.timestamp.seconds * 1000 : item.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </Text>
                            <Text style={styles.historyTime}>
                                {new Date(item.timestamp?.seconds ? item.timestamp.seconds * 1000 : item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.historyValueRow}>
                        <Text style={styles.historyValue}>{valueDisplay}</Text>
                        <ChevronRight size={16} color={colors.text.secondary} />
                    </View>
                </TouchableOpacity>
            </Animated.View>
        );
    };


    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <ChevronLeft size={24} color={colors.text.primary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Body Metrics</Text>
                <TouchableOpacity onPress={() => handleAdd(activeTab)} style={styles.addBtn}>
                    <Plus size={24} color={colors.primary} />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={activeTab === 'weight' ? weightRecords : heightRecords}
                    renderItem={renderHistoryItem}
                    keyExtractor={item => item.id!}
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                    ListHeaderComponent={
                        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
                            <Text style={styles.sectionTitle}>Overview</Text>

                            <View style={styles.cardsRow}>
                                <TouchableOpacity style={{ flex: 1 }} onPress={() => handleAdd('weight')}>
                                    <View style={styles.metricCard}>
                                        <View style={[styles.metricIcon, { backgroundColor: '#E3F2FD' }]}>
                                            <Scale size={20} color={colors.primary} />
                                        </View>
                                        <Text style={styles.metricLabel}>Weight</Text>
                                        <Text style={styles.metricValue}>{currentWeight} <Text style={styles.metricUnit}>kg</Text></Text>
                                    </View>
                                </TouchableOpacity>
                                <TouchableOpacity style={{ flex: 1 }} onPress={() => handleAdd('height')}>
                                    <View style={styles.metricCard}>
                                        <View style={[styles.metricIcon, { backgroundColor: '#E8F5E9' }]}>
                                            <Ruler size={20} color={colors.success} />
                                        </View>
                                        <Text style={styles.metricLabel}>Height</Text>
                                        <Text style={styles.metricValue}>{currentHeight} <Text style={styles.metricUnit}>cm</Text></Text>
                                    </View>
                                </TouchableOpacity>
                            </View>

                            {currentWeight > 0 && currentHeight > 0 && (
                                <View style={styles.bmiContainer}>
                                    <Svg height="100%" width="100%" style={StyleSheet.absoluteFillObject}>
                                        <Defs>
                                            <LinearGradient id="bmiGrad" x1="0" y1="0" x2="1" y2="1">
                                                <Stop offset="0" stopColor="#66BB6A" stopOpacity="1" />
                                                <Stop offset="1" stopColor="#43A047" stopOpacity="1" />
                                            </LinearGradient>
                                        </Defs>
                                        <Rect x="0" y="0" width="100%" height="100%" rx={20} ry={20} fill="url(#bmiGrad)" />
                                        <Circle cx="90%" cy="10%" r="60" fill="white" opacity="0.1" />
                                        <Circle cx="10%" cy="90%" r="50" fill="white" opacity="0.1" />
                                    </Svg>

                                    <View style={styles.bmiContent}>
                                        <View style={styles.bmiHeader}>
                                            <Text style={styles.bmiTitle}>BMI</Text>
                                            <View style={styles.bmiBadge}>
                                                <Text style={styles.bmiBadgeText}>Healthy</Text>
                                            </View>
                                        </View>
                                        <Text style={styles.bmiValue}>
                                            {(currentWeight / ((currentHeight / 100) * (currentHeight / 100))).toFixed(1)}
                                        </Text>
                                        <Text style={styles.bmiSubtitle}>Body Mass Index</Text>
                                    </View>
                                </View>
                            )}

                            <View style={styles.historyContainer}>
                                <View style={styles.tabs}>
                                    <TouchableOpacity
                                        style={[styles.tab, activeTab === 'weight' && styles.activeTab]}
                                        onPress={() => setActiveTab('weight')}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={[styles.tabText, activeTab === 'weight' && styles.activeTabText]}>Weight History</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.tab, activeTab === 'height' && styles.activeTab]}
                                        onPress={() => setActiveTab('height')}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={[styles.tabText, activeTab === 'height' && styles.activeTabText]}>Height History</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </Animated.View>
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <HistoryIcon size={40} color={colors.text.secondary + '50'} />
                            <Text style={styles.emptyText}>No {activeTab} records yet</Text>
                            <TouchableOpacity onPress={() => handleAdd(activeTab)} style={styles.emptyBtn}>
                                <Text style={styles.emptyBtnText}>Add First Record</Text>
                            </TouchableOpacity>
                        </View>
                    }
                />
            )}

            <AddBodyMetricModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                type={modalType}
                recordToEdit={selectedRecord}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.m,
        paddingTop: Platform.OS === 'android' ? 25 : 10,
        paddingBottom: spacing.m,
        backgroundColor: colors.background,
        zIndex: 10,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: colors.text.primary,
    },
    addBtn: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: colors.primary + '15',
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        paddingHorizontal: spacing.m,
        paddingBottom: 100,
        paddingTop: spacing.m,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text.primary,
        marginBottom: spacing.m,
    },
    cardsRow: {
        flexDirection: 'row',
        gap: spacing.m,
        marginBottom: spacing.m,
    },
    metricCard: {
        backgroundColor: '#fff',
        padding: spacing.m,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colors.borderColor,
        alignItems: 'flex-start',
    },
    metricIcon: {
        padding: 8,
        borderRadius: 10,
        marginBottom: 12,
    },
    metricLabel: {
        fontSize: 14,
        color: colors.text.secondary,
        fontWeight: '600',
        marginBottom: 4,
    },
    metricValue: {
        fontSize: 24,
        fontWeight: '800',
        color: colors.text.primary,
    },
    metricUnit: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.secondary,
    },
    bmiContainer: {
        height: 140,
        borderRadius: 24,
        marginBottom: spacing.l,
        overflow: 'hidden',
        position: 'relative',
    },
    bmiContent: {
        padding: spacing.l,
        justifyContent: 'center',
        height: '100%',
    },
    bmiHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    bmiTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: 'rgba(255,255,255,0.9)',
    },
    bmiBadge: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    bmiBadgeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
    bmiValue: {
        fontSize: 36,
        fontWeight: '800',
        color: '#fff',
    },
    bmiSubtitle: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.8)',
        fontWeight: '500',
    },
    historyContainer: {
        marginBottom: spacing.m,
    },
    tabs: {
        flexDirection: 'row',
        backgroundColor: '#F5F5F5',
        padding: 4,
        borderRadius: 14,
        marginBottom: spacing.m,
    },
    tab: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 12,
    },
    activeTab: {
        backgroundColor: '#fff',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.secondary,
    },
    activeTabText: {
        color: colors.text.primary,
        fontWeight: '700',
    },
    historyItem: {
        backgroundColor: '#fff',
        padding: spacing.m,
        borderRadius: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    historyLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    historyDate: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.text.primary,
    },
    historyTime: {
        fontSize: 12,
        color: colors.text.secondary,
        marginTop: 2,
    },
    historyValueRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    historyValue: {
        fontSize: 16,
        fontWeight: '800',
        color: colors.text.primary,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: spacing.xl,
        gap: spacing.m,
        opacity: 0.6,
    },
    emptyText: {
        fontSize: 16,
        color: colors.text.secondary,
        fontWeight: '600',
    },
    emptyBtn: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        backgroundColor: colors.primary + '15',
        borderRadius: 12,
    },
    emptyBtnText: {
        color: colors.primary,
        fontWeight: '700',
    }
});

export default BodyMetricsScreen;
