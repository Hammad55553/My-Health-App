import React, { useState, useEffect, useRef } from 'react';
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
    Platform,
    RefreshControl,
    Dimensions
} from 'react-native';
import { ChevronLeft, Plus, History as HistoryIcon, ChevronRight, Activity, Heart, TrendingUp } from 'lucide-react-native';
import { colors, spacing } from '../theme';
import AddBloodPressureModal from '../components/bloodPressure/AddBloodPressureModal';
import { getAllRecordsQuery, HealthRecord } from '../services/healthService';
import { onSnapshot } from '@react-native-firebase/firestore';
import Svg, { Defs, LinearGradient, Stop, Rect, Circle, G } from 'react-native-svg';

const { width } = Dimensions.get('window');
const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);

const BloodPressureScreen = ({ navigation }: any) => {
    // Animations
    const scrollY = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const listSlideAnim = useRef(new Animated.Value(50)).current;

    // State
    const [records, setRecords] = useState<HealthRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState<HealthRecord | null>(null);

    useEffect(() => {
        // Entrance Animation
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.spring(listSlideAnim, {
                toValue: 0,
                friction: 6,
                tension: 40,
                useNativeDriver: true,
            })
        ]).start();

        fetchRecords();
    }, []);

    const fetchRecords = () => {
        const q = getAllRecordsQuery();
        if (!q) return;

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data: HealthRecord[] = [];
            snapshot.forEach((doc: any) => {
                data.push({ id: doc.id, ...doc.data() } as HealthRecord);
            });
            // Filter strictly for blood pressure
            const bpData = data.filter(r => r.type === 'bloodPressure');
            setRecords(bpData);
            setLoading(false);
            setRefreshing(false);
        });

        return () => unsubscribe();
    };

    const latestRecord = records.length > 0 ? records[0] : null;

    const onRefresh = () => {
        setRefreshing(true);
        fetchRecords();
    };

    const handleAdd = () => {
        setSelectedRecord(null);
        setModalVisible(true);
    };

    const handleEdit = (record: HealthRecord) => {
        setSelectedRecord(record);
        setModalVisible(true);
    };

    const getBPStatus = (sys: number, dia: number) => {
        if (sys >= 140 || dia >= 90) return { label: 'High', color: '#EF5350' };
        if (sys >= 120) return { label: 'Elevated', color: '#FFA726' };
        return { label: 'Normal', color: '#66BB6A' };
    };

    const renderHeaderItem = () => {
        const status = latestRecord
            ? getBPStatus(latestRecord.systolic!, latestRecord.diastolic!)
            : { label: '--', color: colors.text.secondary };

        return (
            <Animated.View style={[styles.mainCardContainer, { opacity: fadeAnim, transform: [{ translateY: scrollY.interpolate({ inputRange: [-100, 0], outputRange: [50, 0], extrapolate: 'clamp' }) }] }]}>
                <View style={styles.mainCard}>
                    {/* Gradient Background */}
                    <View style={StyleSheet.absoluteFillObject}>
                        <Svg height="100%" width="100%">
                            <Defs>
                                <LinearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                                    <Stop offset="0" stopColor="#EF5350" stopOpacity="1" />
                                    <Stop offset="1" stopColor="#C62828" stopOpacity="1" />
                                </LinearGradient>
                            </Defs>
                            <Rect x="0" y="0" width="100%" height="100%" rx={24} ry={24} fill="url(#grad)" />
                            {/* Decorative Circles */}
                            <Circle cx="90%" cy="10%" r="60" fill="white" opacity="0.1" />
                            <Circle cx="10%" cy="90%" r="80" fill="white" opacity="0.1" />
                        </Svg>
                    </View>

                    <View style={styles.cardHeader}>
                        <View style={styles.iconChip}>
                            <Heart size={20} color="#C62828" />
                            <Text style={styles.iconChipText}>Today's Reading</Text>
                        </View>
                        <View style={[styles.statusTag, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                            <Text style={styles.statusTagText}>{status.label}</Text>
                        </View>
                    </View>

                    <View style={styles.readingsRow}>
                        <View>
                            <Text style={styles.readingLabel}>Blood Pressure</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                                <Text style={styles.readingValue}>
                                    {latestRecord ? `${latestRecord.systolic}/${latestRecord.diastolic}` : '--/--'}
                                </Text>
                                <Text style={styles.readingUnit}> mmHg</Text>
                            </View>
                        </View>
                        <View>
                            <Text style={styles.readingLabel}>Pulse</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                                <Text style={styles.readingValue}>
                                    {latestRecord?.pulse ?? '--'}
                                </Text>
                                <Text style={styles.readingUnit}> BPM</Text>
                            </View>
                        </View>
                    </View>

                    {latestRecord && (
                        <View style={styles.lastUpdate}>
                            <Activity size={12} color="rgba(255,255,255,0.8)" />
                            <Text style={styles.lastUpdateText}>
                                {new Date(latestRecord.timestamp?.seconds * 1000 || latestRecord.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </Text>
                        </View>
                    )}
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>History</Text>
                    <View style={styles.recordCountBadge}>
                        <Text style={styles.recordCountText}>{records.length} Records</Text>
                    </View>
                </View>
            </Animated.View>
        );
    };

    const renderHistoryItem = ({ item, index }: { item: HealthRecord, index: number }) => {
        return (
            <Animated.View
                style={[
                    styles.historyItemContainer,
                    {
                        opacity: fadeAnim,
                        transform: [{ translateY: listSlideAnim }]
                    }
                ]}
            >
                <TouchableOpacity
                    style={styles.historyCard}
                    onPress={() => handleEdit(item)}
                    activeOpacity={0.7}
                >
                    <View style={styles.historyLeft}>
                        <View style={[styles.dateBox, { backgroundColor: '#FFEBEE' }]}>
                            <Text style={styles.dateDay}>
                                {new Date(item.timestamp?.seconds * 1000 || item.timestamp).getDate()}
                            </Text>
                            <Text style={styles.dateMonth}>
                                {new Date(item.timestamp?.seconds * 1000 || item.timestamp).toLocaleDateString([], { month: 'short' })}
                            </Text>
                        </View>
                        <View>
                            <View style={styles.bpRow}>
                                <Text style={styles.bpValue}>{item.systolic}/{item.diastolic}</Text>
                                <Text style={styles.bpUnit}>mmHg</Text>
                            </View>
                            <View style={styles.pulseRow}>
                                <Activity size={12} color={colors.text.secondary} />
                                <Text style={styles.pulseValue}>{item.pulse || '--'} BPM</Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.historyRight}>
                        <View style={[styles.statusDot, { backgroundColor: getBPStatus(item.systolic!, item.diastolic!).color }]} />
                        <ChevronRight size={18} color={colors.text.secondary} />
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
                <Text style={styles.headerTitle}>Blood Pressure</Text>
                <TouchableOpacity onPress={handleAdd} style={styles.addBtn}>
                    <Plus size={24} color={colors.primary} />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <AnimatedFlatList
                    data={records}
                    renderItem={({ item, index }: { item: unknown, index: number }) => renderHistoryItem({ item: item as HealthRecord, index })}
                    keyExtractor={(item: any) => item.id}
                    contentContainerStyle={styles.listContent}
                    ListHeaderComponent={renderHeaderItem}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                        { useNativeDriver: true }
                    )}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Heart size={48} color={colors.text.secondary + '40'} />
                            <Text style={styles.emptyText}>No BP records yet</Text>
                            <TouchableOpacity onPress={handleAdd}>
                                <Text style={styles.emptyAction}>Tap + to log your first reading</Text>
                            </TouchableOpacity>
                        </View>
                    }
                />
            )}

            <AddBloodPressureModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                recordToEdit={selectedRecord}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
        paddingTop: Platform.OS === 'android' ? 36 : 0,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.m,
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
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        paddingHorizontal: spacing.m,
        paddingBottom: 100,
    },
    mainCardContainer: {
        marginBottom: spacing.l,
    },
    mainCard: {
        height: 200,
        borderRadius: 24,
        padding: spacing.l,
        justifyContent: 'space-between',
        marginBottom: spacing.l,
        overflow: 'hidden',
        // Premium Shadow
        shadowColor: "#D32F2F",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    iconChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 12,
        gap: 6,
    },
    iconChipText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#C62828',
    },
    statusTag: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 12,
    },
    statusTagText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
    readingsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.s,
    },
    readingLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 12,
        fontWeight: '600',
        marginBottom: 4,
    },
    readingValue: {
        fontSize: 32,
        fontWeight: '800',
        color: '#fff',
        letterSpacing: -1,
    },
    readingUnit: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.8)',
        fontWeight: '600',
    },
    lastUpdate: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(0,0,0,0.1)',
        alignSelf: 'flex-start',
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 8,
    },
    lastUpdateText: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 11,
        fontWeight: '500',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.m,
        paddingHorizontal: 4,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text.primary,
    },
    recordCountBadge: {
        backgroundColor: colors.text.secondary + '15',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 10,
    },
    recordCountText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.text.secondary,
    },
    historyItemContainer: {
        marginBottom: 12,
    },
    historyCard: {
        backgroundColor: '#fff',
        padding: spacing.m,
        borderRadius: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    historyLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    dateBox: {
        width: 50,
        height: 50,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    dateDay: {
        fontSize: 18,
        fontWeight: '800',
        color: '#C62828',
    },
    dateMonth: {
        fontSize: 10,
        fontWeight: '600',
        color: '#C62828',
        textTransform: 'uppercase',
    },
    bpRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 4,
    },
    bpValue: {
        fontSize: 18,
        fontWeight: '800',
        color: colors.text.primary,
    },
    bpUnit: {
        fontSize: 12,
        fontWeight: '500',
        color: colors.text.secondary,
    },
    pulseRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 2,
    },
    pulseValue: {
        fontSize: 12,
        fontWeight: '500',
        color: colors.text.secondary,
    },
    historyRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    emptyState: {
        alignItems: 'center',
        marginTop: spacing.xl * 2,
        opacity: 0.6,
    },
    emptyText: {
        marginTop: 16,
        fontSize: 18,
        fontWeight: '600',
        color: colors.text.secondary,
    },
    emptyAction: {
        marginTop: 8,
        fontSize: 14,
        color: colors.primary,
        fontWeight: '600',
    }
});

export default BloodPressureScreen;
