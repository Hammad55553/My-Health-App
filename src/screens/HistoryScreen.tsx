import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    ScrollView,
    TouchableOpacity,
    Platform,
    Alert,
    RefreshControl,
    Animated,
    Dimensions
} from 'react-native';
import { onSnapshot } from '@react-native-firebase/firestore';
import { colors, spacing } from '../theme';
import Share from 'react-native-share';
import { Calendar } from 'react-native-calendars';
import {
    Share2, Clock, Activity, Droplet, Trash2, Pencil,
    Calendar as CalendarIcon, ChevronUp, ChevronDown, BarChart2, ChevronLeft, MoreVertical
} from 'lucide-react-native';
import { getRecentRecordsQuery, HealthRecord, MealStatus, deleteHealthRecord } from '../services/healthService';
import ViewShot, { captureRef } from 'react-native-view-shot';
import ConfirmationModal from '../components/ConfirmationModal';
import Toast, { ToastRef } from '../components/Toast';
import { getSugarLevelInfo } from '../utils/healthUtils';
import Svg, { Defs, LinearGradient, Stop, Rect, Circle } from 'react-native-svg';

const { width } = Dimensions.get('window');

interface DayGroup {
    dateTitle: string;
    records: HealthRecord[];
}

const DayCard = ({ day, navigation, onDelete, index }: { day: DayGroup, navigation: any, onDelete: (id: string) => void, index: number }) => {
    const slideAnim = useRef(new Animated.Value(50)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 600,
                delay: index * 100,
                useNativeDriver: true,
            }),
            Animated.spring(slideAnim, {
                toValue: 0,
                friction: 6,
                tension: 40,
                delay: index * 100,
                useNativeDriver: true,
            })
        ]).start();
    }, []);

    const viewShotRef = useRef<any>(null);
    const [isCapturing, setIsCapturing] = useState(false);

    const formatMealStatus = (status?: MealStatus | null) => {
        switch (status) {
            case 'fasting': return 'Fasting';
            case 'after_meal': return 'Post-Meal';
            case 'before_meal': return 'Pre-Meal';
            case 'general': return 'Normal';
            default: return '-';
        }
    };

    const getSugarLevel = (value: number | null | undefined, mealStatus?: MealStatus | null) => {
        return getSugarLevelInfo(value ?? undefined, mealStatus ?? undefined);
    };

    const handleShareImage = async () => {
        setIsCapturing(true);
        // Wait for state to apply
        await new Promise(r => setTimeout(r, 100));
        try {
            const uri = await captureRef(viewShotRef, {
                format: 'png',
                quality: 0.9,
            });

            await Share.open({
                url: uri,
                type: 'image/png',
                title: `Health Log - ${day.dateTitle}`,
            });
        } catch (error: any) {
            if (error.message !== 'User did not share') {
                Alert.alert('Error', 'Could not share image');
            }
        } finally {
            setIsCapturing(false);
        }
    };

    const handleDelete = (recordId: string) => {
        onDelete(recordId);
    };

    const handleEdit = (record: HealthRecord) => {
        navigation.navigate('AddLog', { editRecord: record });
    };

    return (
        <Animated.View style={[styles.dayCardContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.cardActionRow}>
                <TouchableOpacity onPress={handleShareImage} style={styles.shareAction}>
                    <Share2 size={14} color={colors.primary} />
                    <Text style={styles.shareActionText}>Share Report</Text>
                </TouchableOpacity>
            </View>

            <ViewShot ref={viewShotRef} options={{ format: 'png', quality: 0.9 }} style={{ backgroundColor: colors.background }}>
                <View style={styles.dayCard}>
                    {/* Decorative Header */}
                    <View style={styles.cardHeaderDecoration}>
                        <Svg height="100%" width="100%">
                            <Defs>
                                <LinearGradient id="headerGrad" x1="0" y1="0" x2="1" y2="0">
                                    <Stop offset="0" stopColor={colors.primary} stopOpacity="0.1" />
                                    <Stop offset="1" stopColor="#fff" stopOpacity="0" />
                                </LinearGradient>
                            </Defs>
                            <Rect x="0" y="0" width="100%" height="100%" fill="url(#headerGrad)" />
                        </Svg>
                    </View>

                    <View style={styles.cardHeader}>
                        <View style={styles.dateBadge}>
                            <CalendarIcon size={14} color={colors.primary} />
                            <Text style={styles.dateTitle}>{day.dateTitle}</Text>
                        </View>
                        {/* <Text style={styles.recordCount}>{day.records.length} Readings</Text> */}
                    </View>

                    <View style={styles.recordList}>
                        <View style={styles.tableHeader}>
                            <Text style={[styles.colHeader, { flex: 1.2 }]}>TIME</Text>
                            <Text style={[styles.colHeader, { flex: 1 }]}>GLUCOSE</Text>
                            <View style={styles.col}><Text style={styles.colHeader}>Status</Text></View>
                            <View style={styles.col}><Text style={styles.colHeader}>Insulin</Text></View>
                            {!isCapturing && (
                                <View style={[styles.col, { flex: 0.6 }]}><Text style={styles.colHeader}></Text></View>
                            )}

                        </View>

                        {day.records.map((record, rIdx) => {
                            const time = new Date(record.timestamp?.seconds * 1000 || record.timestamp)
                                .toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

                            return (
                                <View key={record.id} style={[styles.row, rIdx === day.records.length - 1 && { borderBottomWidth: 0 }]}>
                                    <View style={[styles.col, { flex: 1.2 }]}>
                                        <Text style={styles.timeText}>{time}</Text>
                                    </View>
                                    <View style={styles.col}>
                                        {(() => {
                                            const val = record.glucoseValue ?? (record.type === 'glucose' ? record.value : undefined);
                                            const level = getSugarLevel(val, record.mealStatus);
                                            return (
                                                <Text style={[styles.valueText, { color: level.color }]}>
                                                    {val ?? '-'}
                                                </Text>

                                            );
                                        })()}
                                    </View>
                                    <View style={styles.col}>
                                        {(() => {
                                            const getStatusColor = (s?: MealStatus | null) => {
                                                switch (s) {
                                                    case 'fasting': return '#1565C0';
                                                    case 'after_meal': return '#2E7D32';
                                                    case 'before_meal': return '#EF6C00';
                                                    default: return '#616161';
                                                }
                                            };
                                            const color = getStatusColor(record.mealStatus);
                                            return (
                                                <Text style={[styles.statusText, { color: color, fontWeight: '600' }]}>{formatMealStatus(record.mealStatus)}</Text>
                                            );
                                        })()}
                                    </View>
                                    <View style={styles.col}>
                                        <Text style={[styles.valueText, { color: colors.accent.insulin }]}>
                                            {record.insulinUnits || (record.type === 'insulin' && record.value) || '-'}
                                        </Text>
                                        {(record.insulinUnits || record.insulinType) && (
                                            <Text style={[styles.insulinType, { fontSize: 9 }]}>
                                                {record.insulinType || 'Units'}
                                            </Text>
                                        )}
                                    </View>
                                    {!isCapturing && (
                                        <View style={[styles.col, { flex: 0.6, flexDirection: 'row', gap: 8 }]}>
                                            <TouchableOpacity onPress={() => handleEdit(record)}>
                                                <Pencil size={14} color={colors.primary} />
                                            </TouchableOpacity>
                                            <TouchableOpacity onPress={() => handleDelete(record.id!)}>
                                                <Trash2 size={14} color={colors.danger} />
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                </View>
                            );
                        })}
                    </View>

                    {/* Lab Style Reference Range */}
                    <View style={styles.referenceRangeContainer}>
                        <Text style={styles.referenceHeader}>Glucose Reference Ranges (mg/dL)</Text>
                        <View style={styles.referenceRange}>
                            <View style={styles.refItem}>
                                <View style={[styles.refDot, { backgroundColor: colors.low }]} />
                                <Text style={styles.refText}><Text style={{ fontWeight: '700' }}>Low:</Text> &lt;70</Text>
                            </View>
                            <View style={styles.refItem}>
                                <View style={[styles.refDot, { backgroundColor: colors.success }]} />
                                <Text style={styles.refText}><Text style={{ fontWeight: '700' }}>Normal:</Text> 70-140</Text>
                            </View>
                            <View style={styles.refItem}>
                                <View style={[styles.refDot, { backgroundColor: colors.warning }]} />
                                <Text style={styles.refText}><Text style={{ fontWeight: '700' }}>High:</Text> &gt;140</Text>
                            </View>
                            <View style={styles.refItem}>
                                <View style={[styles.refDot, { backgroundColor: colors.danger }]} />
                                <Text style={styles.refText}><Text style={{ fontWeight: '700' }}>Critical:</Text> &gt;180</Text>
                            </View>
                        </View>
                    </View>
                </View>
            </ViewShot>
        </Animated.View>
    );
};

const HistoryScreen = ({ navigation, route }: any) => {
    const [records, setRecords] = useState<HealthRecord[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);
    const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
    const [showCalendar, setShowCalendar] = useState(false);
    const [selectedFilterDate, setSelectedFilterDate] = useState<string | null>(null);
    const toastRef = useRef<ToastRef>(null);
    const scrollRef = useRef<ScrollView>(null);

    useEffect(() => {
        if (route.params?.openCalendar) {
            setShowCalendar(true);
            navigation.setParams({ openCalendar: undefined }); // Clear it after use
        }
    }, [route.params?.openCalendar]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        setSelectedFilterDate(null);
        setRefreshKey(prev => prev + 1);
        setTimeout(() => setRefreshing(false), 800);
    }, []);

    useEffect(() => {
        const q = getRecentRecordsQuery(100);
        if (!q) return;

        const unsubscribe = onSnapshot(q, querySnapshot => {
            if (querySnapshot) {
                const data: HealthRecord[] = [];
                querySnapshot.forEach((documentSnapshot: any) => {
                    const docData = documentSnapshot.data();
                    if (docData) {
                        data.push({
                            ...docData,
                            id: documentSnapshot.id,
                        } as HealthRecord);
                    }
                });
                setRecords(data);
            }
        }, error => {
            console.error('Error fetching history:', error);
            Alert.alert('History Error', 'Pura record load karne me masla aa raha ha.');
        });

        return () => {
            if (typeof unsubscribe === 'function') {
                unsubscribe();
            }
        };
    }, [refreshKey]);

    const groupedRecords = useMemo(() => {
        const groups: { [key: string]: HealthRecord[] } = {};

        records.forEach(record => {
            if (!record.timestamp) return;

            const dateVal = record.timestamp?.seconds
                ? new Date(record.timestamp.seconds * 1000)
                : new Date(record.timestamp);

            if (isNaN(dateVal.getTime())) return;

            // Show all records accurately
            const dateStr = dateVal.toISOString().split('T')[0];
            if (selectedFilterDate && dateStr !== selectedFilterDate) return;

            const dateKey = dateVal.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
            if (!groups[dateKey]) {
                groups[dateKey] = [];
            }
            groups[dateKey].push(record);
        });

        return Object.keys(groups)
            .sort((a, b) => {
                const dateA = new Date(groups[a][0].timestamp?.seconds * 1000 || groups[a][0].timestamp);
                const dateB = new Date(groups[b][0].timestamp?.seconds * 1000 || groups[b][0].timestamp);
                return dateB.getTime() - dateA.getTime();
            })
            .map(dateTitle => ({
                dateTitle,
                records: groups[dateTitle].sort((a, b) => {
                    const dateA = new Date(a.timestamp?.seconds * 1000 || a.timestamp);
                    const dateB = new Date(b.timestamp?.seconds * 1000 || b.timestamp);
                    return dateA.getTime() - dateB.getTime(); // Ascending: AM to PM
                })
            }));
    }, [records, selectedFilterDate]);

    const stats = useMemo(() => {
        const counts = { high: 0, normal: 0, low: 0 };
        groupedRecords.forEach(day => {
            day.records.forEach(record => {
                const val = record.glucoseValue ?? (record.type === 'glucose' ? record.value : undefined);
                if (val != null) {
                    const info = getSugarLevelInfo(val, record.mealStatus);
                    if (info.status === 'High') counts.high++;
                    else if (info.status === 'Low') counts.low++;
                    else if (info.status === 'Normal') counts.normal++;
                }
            });
        });
        return counts;
    }, [groupedRecords]);

    const markedDates = useMemo(() => {
        const marked: any = {};
        records.forEach(record => {
            if (!record.timestamp) return;
            const d = record.timestamp?.seconds ? new Date(record.timestamp.seconds * 1000) : new Date(record.timestamp);
            const dateStr = d.toISOString().split('T')[0];
            marked[dateStr] = {
                marked: true,
                dotColor: colors.success,
                selected: selectedFilterDate === dateStr,
                selectedColor: colors.primary,
            };
        });
        return marked;
    }, [records, selectedFilterDate]);

    const confirmDelete = async () => {
        if (!selectedRecordId) return;
        try {
            await deleteHealthRecord(selectedRecordId);
            setDeleteModalVisible(false);
            toastRef.current?.show('Record deleted successfully');
        } catch (error: any) {
            toastRef.current?.show(error.message, 'error');
        }
    };

    const handleDeletePress = (id: string) => {
        setSelectedRecordId(id);
        setDeleteModalVisible(true);
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerTitleRow}>
                    <TouchableOpacity
                        style={styles.backBtn}
                        onPress={() => navigation.goBack()}
                    >
                        <ChevronLeft size={24} color={colors.text.primary} />
                    </TouchableOpacity>
                    <View>
                        <Text style={styles.headerTitle}>Medical History</Text>
                        <Text style={styles.headerSubtitle}>{records.length} records logged</Text>
                    </View>
                </View>
                <TouchableOpacity
                    style={[styles.reportButton, showCalendar && styles.reportButtonActive]}
                    onPress={() => setShowCalendar(!showCalendar)}
                >
                    <CalendarIcon size={20} color={showCalendar ? '#fff' : colors.primary} />
                </TouchableOpacity>
            </View>

            {showCalendar && (
                <View style={styles.calendarContainer}>
                    <Calendar
                        theme={{
                            backgroundColor: '#ffffff',
                            calendarBackground: '#ffffff',
                            textSectionTitleColor: '#b6c1cd',
                            selectedDayBackgroundColor: colors.primary,
                            selectedDayTextColor: '#ffffff',
                            todayTextColor: colors.primary,
                            dayTextColor: '#2d4150',
                            textDisabledColor: '#d9e1e8',
                            dotColor: colors.success,
                            selectedDotColor: '#ffffff',
                            arrowColor: colors.primary,
                            monthTextColor: colors.primary,
                            indicatorColor: colors.primary,
                            textDayFontWeight: '300',
                            textMonthFontWeight: 'bold',
                            textDayHeaderFontWeight: '300',
                            textDayFontSize: 14,
                            textMonthFontSize: 16,
                            textDayHeaderFontSize: 14
                        }}
                        markedDates={markedDates}
                        onDayPress={(day: any) => {
                            setSelectedFilterDate(day.dateString);
                            toastRef.current?.show(`Showing records for ${day.dateString}`, 'info');
                        }}
                    />
                </View>
            )}

            {selectedFilterDate && (
                <View style={styles.filterBar}>
                    <Text style={styles.filterText}>Filtering by: {selectedFilterDate}</Text>
                    <TouchableOpacity onPress={() => setSelectedFilterDate(null)}>
                        <Text style={styles.clearFilter}>Clear All</Text>
                    </TouchableOpacity>
                </View>
            )}

            <ScrollView
                ref={scrollRef}
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
                }
            >
                {groupedRecords.length > 0 && (
                    <View style={styles.summaryStats}>
                        <View style={[styles.statBox, { borderColor: colors.danger }]}>
                            <Text style={[styles.statValue, { color: colors.danger }]}>{stats.high}</Text>
                            <Text style={styles.statLabel}>High</Text>
                        </View>
                        <View style={[styles.statBox, { borderColor: colors.success }]}>
                            <Text style={[styles.statValue, { color: colors.success }]}>{stats.normal}</Text>
                            <Text style={styles.statLabel}>Normal</Text>
                        </View>
                        <View style={[styles.statBox, { borderColor: colors.low }]}>
                            <Text style={[styles.statValue, { color: colors.low }]}>{stats.low}</Text>
                            <Text style={styles.statLabel}>Low</Text>
                        </View>
                    </View>
                )}

                {groupedRecords.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyText}>No records found</Text>
                    </View>
                ) : (
                    groupedRecords.map((day, index) => (
                        <DayCard key={index} day={day} navigation={navigation} onDelete={handleDeletePress} index={index} />
                    ))
                )}
            </ScrollView>

            <ConfirmationModal
                visible={deleteModalVisible}
                onClose={() => setDeleteModalVisible(false)}
                onConfirm={confirmDelete}
                title="Delete Log"
                message="Are you sure you want to remove this health record? This action cannot be undone."
            />
            <Toast ref={toastRef} />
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
        paddingBottom: 130,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.m,
        paddingVertical: spacing.l,
        backgroundColor: colors.surface,
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    backBtn: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: colors.text.primary,
    },
    headerSubtitle: {
        fontSize: 12,
        color: colors.text.secondary,
        fontWeight: '600',
    },
    reportButton: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: colors.primary + '10',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    reportButtonActive: {
        backgroundColor: colors.primary,
    },
    calendarContainer: {
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: colors.borderColor,
        paddingBottom: spacing.s,
    },
    filterBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: colors.primary,
        paddingHorizontal: spacing.m,
        paddingVertical: 10,
    },
    filterText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '600',
    },
    clearFilter: {
        color: '#fff',
        fontSize: 13,
        fontWeight: 'bold',
        textDecorationLine: 'underline',
    },
    dayCardContainer: {
        marginBottom: spacing.l,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
    },
    dayCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    cardHeaderDecoration: {
        height: 80,
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: spacing.m,
        paddingBottom: 0,
    },
    dateBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: colors.primary + '10',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    dateTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.primary,
    },
    recordCount: {
        fontSize: 12,
        color: colors.text.secondary,
        fontWeight: '600',
    },
    recordList: {
        marginTop: spacing.m,
    },
    tableHeader: {
        flexDirection: 'row',
        paddingHorizontal: spacing.m,
        marginBottom: 8,
    },
    colHeader: {
        fontSize: 11,
        fontWeight: '700',
        color: colors.text.secondary,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        textAlign: 'center',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: '#F5F5F5',
    },
    col: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    timeText: {
        fontSize: 13,
        color: colors.text.secondary,
        fontWeight: '500',
    },
    valueText: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.text.primary,
    },
    statusText: {
        fontSize: 11,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        overflow: 'hidden',
        textAlign: 'center',
    },
    insulinType: {
        color: colors.text.secondary,
        marginTop: 2,
    },
    cardActionRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        paddingHorizontal: 4,
        marginBottom: 8,
    },
    shareAction: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: colors.primary + '15',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    shareActionText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.primary,
    },
    // Reference range styles...
    referenceRangeContainer: {
        padding: spacing.m,
        backgroundColor: '#F8F9FA',
        // borderTopWidth: 1,
        borderTopColor: colors.borderColor,
    },
    referenceHeader: {
        fontSize: 11,
        fontWeight: '700',
        color: colors.text.secondary,
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    referenceRange: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
    },
    refItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    refDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    refText: {
        fontSize: 11,
        color: colors.text.secondary,
    },
    emptyState: {
        alignItems: 'center',
        marginTop: spacing.xxl,
    },
    emptyText: {
        color: colors.text.secondary,
        fontSize: 16,
    },
    summaryStats: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: spacing.l,
        gap: 12,
    },
    statBox: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderBottomWidth: 2,
        borderColor: colors.borderColor,

    },
    statValue: {
        fontSize: 22,
        fontWeight: '800',
    },
    statLabel: {
        fontSize: 10,
        fontWeight: '700',
        color: colors.text.secondary,
        textTransform: 'uppercase',
        marginTop: 2,
    },
});

export default HistoryScreen;
