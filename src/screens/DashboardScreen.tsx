import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    SafeAreaView,
    TouchableOpacity,
    RefreshControl,
    Animated,
} from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import { onSnapshot } from '@react-native-firebase/firestore';
import { colors, spacing } from '../theme';
import { Activity, Droplet, Clock, ChevronRight, BarChart2, TrendingUp, Calendar as CalendarIcon, User } from 'lucide-react-native';
import { getRecentRecordsQuery, HealthRecord, getUserProfile } from '../services/healthService';

const DashboardScreen = ({ navigation }: any) => {
    const [records, setRecords] = useState<HealthRecord[]>([]);
    const [userData, setUserData] = useState<any>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    // Animation values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        setRefreshKey(prev => prev + 1);
        setTimeout(() => setRefreshing(false), 800);
    }, []);

    const auth = getAuth();

    useEffect(() => {
        const user = auth.currentUser;
        if (!user) return;

        // Fetch User Profile
        const profileUnsubscribe = onSnapshot(getUserProfile(user.uid), doc => {
            if (doc.exists()) {
                setUserData(doc.data());
            }
        });

        const q = getRecentRecordsQuery(10);
        if (!q) return;

        const unsubscribe = onSnapshot(q, querySnapshot => {
            if (querySnapshot) {
                const data: HealthRecord[] = [];
                querySnapshot.forEach((documentSnapshot: any) => {
                    data.push({
                        ...documentSnapshot.data(),
                        id: documentSnapshot.id,
                    } as HealthRecord);
                });
                setRecords(data);

                // Trigger animation when data loads
                Animated.parallel([
                    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
                    Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
                ]).start();
            }
        });

        return () => {
            if (typeof unsubscribe === 'function') {
                unsubscribe();
            }
            if (typeof profileUnsubscribe === 'function') {
                profileUnsubscribe();
            }
        };
    }, [refreshKey]);

    const lastGlucose = records.find(r => r.glucoseValue !== undefined || (r.type === 'glucose' && r.value !== undefined));
    const lastInsulin = records.find(r => r.insulinUnits !== undefined || (r.type === 'insulin' && r.value !== undefined));

    const getSugarColor = (value: number | undefined, mealStatus?: string) => {
        if (!value) return colors.accent.blood;
        if (value < 70) return '#8B4513';

        let highLimit = 140;
        if (mealStatus === 'fasting' || mealStatus === 'before_meal') highLimit = 100;

        if (value > highLimit) return colors.danger;
        return colors.success;
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour >= 5 && hour < 12) return 'Good Morning ☀️';
        if (hour >= 12 && hour < 17) return 'Good Afternoon 🌤️';
        if (hour >= 17 && hour < 21) return 'Good Evening 🌙';
        return 'Good Night 😴';
    };

    const GreetingCard = () => (
        <View style={styles.headerContainer}>
            <View style={styles.headerTop}>
                <View style={styles.userInfo}>
                    <View style={styles.avatarContainer}>
                        {userData?.displayName ? (
                            <Text style={styles.avatarText}>{userData.displayName.charAt(0).toUpperCase()}</Text>
                        ) : (
                            <User color={colors.primary} size={24} />
                        )}
                        <View style={styles.statusDot} />
                    </View>
                    <View>
                        <Text style={styles.greetingTitle}>{getGreeting()},</Text>
                        <Text style={styles.userName}>{userData?.displayName || 'User'}</Text>
                    </View>
                </View>
            </View>

            <View style={styles.headerDateRow}>
                <CalendarIcon size={14} color={colors.text.secondary} />
                <Text style={styles.headerDateText}>
                    {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' })}
                </Text>
            </View>
        </View>
    );

    const StatusCard = ({ title, value, unit, icon: Icon, color, index }: any) => (
        <Animated.View style={[
            styles.statusCard,
            {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
            }
        ]}>
            <View style={[styles.statusHeader, { borderLeftColor: color }]}>
                <View style={[styles.statusIconBox, { backgroundColor: color + '15' }]}>
                    <Icon color={color} size={20} />
                </View>
                <Text style={styles.statusTitle}>{title}</Text>
            </View>
            <View style={styles.statusBody}>
                <Text style={styles.statusValue}>{value}</Text>
                <Text style={styles.statusUnit}>{unit}</Text>
            </View>
            <View style={styles.statusFooter}>
                <TrendingUp size={12} color={colors.success} />
                <Text style={styles.statusTrend}>Updated just now</Text>
            </View>
        </Animated.View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
                }
            >
                <GreetingCard />

                <View style={styles.statsRow}>
                    <StatusCard
                        title="Glucose"
                        value={lastGlucose?.glucoseValue || lastGlucose?.value || '-'}
                        unit="mg/dL"
                        icon={Activity}
                        color={colors.accent.blood}
                        index={0}
                    />
                    <StatusCard
                        title="Insulin"
                        value={lastInsulin?.insulinUnits || lastInsulin?.value || '-'}
                        unit="Units"
                        icon={Droplet}
                        color={colors.accent.insulin}
                        index={1}
                    />
                </View>

                <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
                    <TouchableOpacity
                        style={styles.actionCard}
                        onPress={() => navigation.navigate('History', { openCalendar: true })}
                        activeOpacity={0.9}
                    >
                        <View style={[styles.actionIconBox, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                            <CalendarIcon size={24} color="#fff" />
                        </View>
                        <View style={styles.actionContent}>
                            <Text style={styles.actionTitle}>Medical Calendar</Text>
                            <Text style={styles.actionSubtitle}>Check logs on historical view</Text>
                        </View>
                        <ChevronRight size={20} color="#fff" />
                    </TouchableOpacity>
                </Animated.View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Quick Actions</Text>
                </View>

                <View style={styles.quickActionsGrid}>
                    <TouchableOpacity
                        style={[styles.quickActionBtn, { backgroundColor: colors.accent.blood + '10' }]}
                        onPress={() => navigation.navigate('AddLog', { focus: 'glucose' })}
                    >
                        <Activity color={colors.accent.blood} size={24} />
                        <Text style={[styles.quickActionText, { color: colors.accent.blood }]}>Log Sugar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.quickActionBtn, { backgroundColor: colors.accent.insulin + '10' }]}
                        onPress={() => navigation.navigate('AddLog', { focus: 'insulin' })}
                    >
                        <Droplet color={colors.accent.insulin} size={24} />
                        <Text style={[styles.quickActionText, { color: colors.accent.insulin }]}>Log Insulin</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Recent Logs</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('History')}>
                        <Text style={styles.seeAll}>Full History</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.recordsList}>
                    {records.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyText}>No logs yet. Click '+' to start!</Text>
                        </View>
                    ) : (
                        records.map((item, idx) => (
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
                                        <View style={[styles.recordIconBox, { backgroundColor: (item.glucoseValue || item.type === 'glucose') ? colors.accent.blood + '10' : colors.accent.insulin + '10' }]}>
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
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    scrollContent: {
        padding: spacing.m,
        paddingBottom: 100,
    },
    headerContainer: {
        marginTop: spacing.s,
        marginBottom: spacing.xl,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    avatarContainer: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: colors.primary + '15',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.primary + '20',
    },
    avatarText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.primary,
    },
    statusDot: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: colors.success,
        borderWidth: 2,
        borderColor: colors.background,
    },
    greetingTitle: {
        fontSize: 14,
        color: colors.text.secondary,
        fontWeight: '600',
    },
    userName: {
        fontSize: 22,
        fontWeight: '800',
        color: colors.text.primary,
    },
    headerActionBtn: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    headerDateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 12,
        backgroundColor: '#fff',
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.border,
    },
    headerDateText: {
        fontSize: 12,
        color: colors.text.secondary,
        fontWeight: '600',
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: spacing.l,
    },
    statusCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: spacing.m,
        width: '48%',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 6,
    },
    statusHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.s,
        borderLeftWidth: 3,
        paddingLeft: 8,
    },
    statusIconBox: {
        width: 32,
        height: 32,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    statusTitle: {
        fontSize: 12,
        color: colors.text.secondary,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    statusBody: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginVertical: 4,
    },
    statusValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colors.text.primary,
    },
    statusUnit: {
        fontSize: 12,
        color: colors.text.secondary,
        marginLeft: 4,
        fontWeight: '500',
    },
    statusFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
    },
    statusTrend: {
        fontSize: 10,
        color: colors.success,
        marginLeft: 4,
        fontWeight: '600',
    },
    actionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.primary,
        padding: spacing.m,
        borderRadius: 24,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 8,
        marginBottom: spacing.xl,
    },
    actionIconBox: {
        width: 52,
        height: 52,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.m,
    },
    actionContent: {
        flex: 1,
    },
    actionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
    },
    actionSubtitle: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.7)',
        marginTop: 2,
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
    quickActionsGrid: {
        flexDirection: 'row',
        gap: spacing.m,
        marginBottom: spacing.xl,
    },
    quickActionBtn: {
        flex: 1,
        padding: spacing.m,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    quickActionText: {
        fontSize: 14,
        fontWeight: '700',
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
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
        marginBottom: spacing.s,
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

export default DashboardScreen;
