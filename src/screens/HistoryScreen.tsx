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
} from 'react-native';
import { onSnapshot } from '@react-native-firebase/firestore';
import { colors, spacing } from '../theme';
import Share from 'react-native-share';
import { Calendar } from 'react-native-calendars';
import {
    Share2, Clock, Activity, Droplet, Trash2, Pencil,
    Calendar as CalendarIcon, ChevronUp, ChevronDown, BarChart2, ChevronLeft
} from 'lucide-react-native';
import { getRecentRecordsQuery, HealthRecord, MealStatus, deleteHealthRecord } from '../services/healthService';
import ViewShot, { captureRef } from 'react-native-view-shot';
import ConfirmationModal from '../components/ConfirmationModal';
import Toast, { ToastRef } from '../components/Toast';

interface DayGroup {
    dateTitle: string;
    records: HealthRecord[];
}

const DayCard = ({ day, navigation, onDelete }: { day: DayGroup, navigation: any, onDelete: (id: string) => void }) => {
    const viewShotRef = useRef<any>(null);
    const [isCapturing, setIsCapturing] = useState(false);

    const formatMealStatus = (status?: MealStatus) => {
        switch (status) {
            case 'fasting': return 'Fasting';
            case 'after_meal': return 'Post-Meal';
            case 'before_meal': return 'Pre-Meal';
            case 'general': return 'Normal';
            default: return '-';
        }
    };

    const getSugarLevel = (value: number | undefined, mealStatus?: MealStatus) => {
        if (!value) return { color: colors.text.secondary };
        if (value < 70) return { color: '#8B4513' }; // Brown for Low

        let highLimit = 140;
        if (mealStatus === 'fasting' || mealStatus === 'before_meal') highLimit = 100;

        if (value > highLimit) return { color: colors.danger }; // Red for High
        return { color: colors.success }; // Green for Normal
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
        <View style={styles.dayCardContainer}>
            <View style={styles.cardActionRow}>
                <TouchableOpacity onPress={handleShareImage} style={styles.shareAction}>
                    <Share2 size={14} color={colors.primary} />
                    <Text style={styles.shareActionText}>Share Report Image</Text>
                </TouchableOpacity>
            </View>

            <ViewShot ref={viewShotRef} options={{ format: 'png', quality: 0.9 }}>
                <View style={styles.dayCard}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.dateTitle}>{day.dateTitle}</Text>
                    </View>

                    <View style={styles.table}>
                        <View style={styles.tableHeader}>
                            <View style={[styles.col, { flex: 1.2 }]}><Text style={styles.headerText}>Time</Text></View>
                            <View style={styles.col}><Text style={styles.headerText}>Sugar</Text></View>
                            <View style={styles.col}><Text style={styles.headerText}>Status</Text></View>
                            <View style={styles.col}><Text style={styles.headerText}>Insulin</Text></View>
                            {!isCapturing && (
                                <View style={[styles.col, { flex: 0.6 }]}><Text style={styles.headerText}></Text></View>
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
                                        <Text style={styles.statusText}>{formatMealStatus(record.mealStatus)}</Text>
                                    </View>
                                    <View style={styles.col}>
                                        <Text style={[styles.valueText, { color: colors.accent.insulin }]}>
                                            {record.insulinUnits || (record.type === 'insulin' && record.value) || '-'}
                                        </Text>
                                        {(record.insulinUnits || record.insulinType) && (
                                            <Text style={[styles.statusText, { fontSize: 8 }]}>
                                                {record.insulinType || 'Insulin'}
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
                    <View style={styles.referenceRange}>
                        <View style={styles.refItem}>
                            <View style={[styles.refDot, { backgroundColor: '#8B4513' }]} />
                            <Text style={styles.refText}>Low: &lt;70</Text>
                        </View>
                        <View style={styles.refItem}>
                            <View style={[styles.refDot, { backgroundColor: colors.success }]} />
                            <Text style={styles.refText}>Normal: 70-140</Text>
                        </View>
                        <View style={styles.refItem}>
                            <View style={[styles.refDot, { backgroundColor: colors.danger }]} />
                            <Text style={styles.refText}>High: &gt;140</Text>
                        </View>
                    </View>
                </View>
            </ViewShot>
        </View>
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
                {groupedRecords.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyText}>No records found</Text>
                    </View>
                ) : (
                    groupedRecords.map((day, index) => (
                        <DayCard key={index} day={day} navigation={navigation} onDelete={handleDeletePress} />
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
    },
    reportButtonActive: {
        backgroundColor: colors.primary,
    },
    calendarContainer: {
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: colors.border + '40',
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
    },
    dayCard: {
        backgroundColor: '#fff', // Solid background for image capture
        borderRadius: 20,
        padding: spacing.m,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
        borderWidth: 1,
        borderColor: colors.border + '50',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingBottom: spacing.s,
    },
    dateTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.text.primary,
    },
    table: {
        borderRadius: 12,
        overflow: 'hidden',
    },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: colors.background,
        paddingVertical: 10,
        borderBottomWidth: 2,
        borderBottomColor: colors.border,
    },
    headerText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: colors.text.secondary,
        textAlign: 'center',
        textTransform: 'uppercase',
    },
    row: {
        flexDirection: 'row',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.border + '50',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    col: {
        flex: 1,
        alignItems: 'center',
    },
    timeText: {
        fontSize: 12,
        color: colors.text.primary,
        fontWeight: '600',
    },
    valueText: {
        fontSize: 15,
        fontWeight: 'bold',
    },
    statusText: {
        fontSize: 11,
        color: colors.text.secondary,
        fontWeight: '500',
    },
    referenceRange: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: spacing.m,
        marginTop: spacing.m,
        borderTopWidth: 1,
        borderTopColor: colors.border + '50',
        paddingTop: spacing.s,
    },
    refItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    refDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    refText: {
        fontSize: 10,
        color: colors.text.secondary,
        fontWeight: '600',
    },
    cardActionRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginBottom: spacing.xs,
        paddingHorizontal: spacing.s,
    },
    shareAction: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: colors.primary + '15',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 12,
    },
    shareActionText: {
        fontSize: 12,
        color: colors.primary,
        fontWeight: 'bold',
    },
    emptyState: {
        alignItems: 'center',
        marginTop: spacing.xxl,
    },
    emptyText: {
        color: colors.text.secondary,
        fontSize: 16,
    }
});

export default HistoryScreen;
