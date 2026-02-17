import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    SafeAreaView,
    ScrollView,
    Alert,
    Platform,
    Switch,
    TextInput,
    Animated,
} from 'react-native';
import { colors, spacing } from '../theme';
import {
    Activity, Droplet, Clock, Save, ChevronLeft, ChevronDown,
    Check, Trash2, Calendar, Plus, Info
} from 'lucide-react-native';
import { addHealthRecord, updateHealthRecord, MealStatus } from '../services/healthService';
import { scheduleInsulinReminders } from '../services/notificationService';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import DateTimePicker from '@react-native-community/datetimepicker';
import Toast, { ToastRef } from '../components/Toast';
import { getSugarLevelInfo } from '../utils/healthUtils';

const AddLogScreen = ({ navigation, route }: any) => {
    const editRecord = route.params?.editRecord;

    // Animation values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
        ]).start();
    }, []);

    const [hasGlucose, setHasGlucose] = useState(editRecord?.glucoseValue !== undefined);
    const [glucoseValue, setGlucoseValue] = useState(editRecord?.glucoseValue?.toString() || '');
    const [mealStatus, setMealStatus] = useState<MealStatus>(editRecord?.mealStatus || 'fasting');

    const [hasInsulin, setHasInsulin] = useState(editRecord?.insulinUnits !== undefined);
    const [insulinUnits, setInsulinUnits] = useState(editRecord?.insulinUnits?.toString() || '');
    const [insulinType, setInsulinType] = useState(editRecord?.insulinType || 'Humulin R');

    const [date, setDate] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const toastRef = useRef<ToastRef>(null);

    // Sync state with route params (crucial for Tab-based navigation)
    useEffect(() => {
        if (editRecord) {
            setHasGlucose(editRecord.glucoseValue !== undefined);
            setGlucoseValue(editRecord.glucoseValue?.toString() || '');
            setMealStatus(editRecord.mealStatus || 'fasting');
            setHasInsulin(editRecord.insulinUnits !== undefined);
            setInsulinUnits(editRecord.insulinUnits?.toString() || '');
            setInsulinType(editRecord.insulinType || 'Humulin R');
            setDate(editRecord.timestamp?.seconds ? new Date(editRecord.timestamp.seconds * 1000) : new Date(editRecord.timestamp));
        } else {
            // Reset to defaults for New Log
            setHasGlucose(true);
            setGlucoseValue('');
            setMealStatus('fasting');
            setHasInsulin(false);
            setInsulinUnits('');
            setInsulinType('Humulin R');
            setDate(new Date());
        }
    }, [editRecord]);

    const [insulinTypes, setInsulinTypes] = useState(['Humulin R', 'Lantus SoloStar']);
    const [isAddingNewInsulin, setIsAddingNewInsulin] = useState(false);
    const [newInsulinName, setNewInsulinName] = useState('');
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [showInsulinHint, setShowInsulinHint] = useState(false);

    const handleSave = async () => {
        if (hasGlucose && !glucoseValue) {
            Alert.alert('Error', 'Please enter glucose reading');
            return;
        }
        if (hasInsulin && !insulinUnits) {
            Alert.alert('Error', 'Please enter insulin units');
            return;
        }
        if (!hasGlucose && !hasInsulin) {
            Alert.alert('Error', 'Please log at least one activity');
            return;
        }

        try {
            const recordData: any = {
                type: 'unified',
                glucoseValue: hasGlucose ? parseFloat(glucoseValue) : null,
                mealStatus: hasGlucose ? mealStatus : null,
                insulinUnits: hasInsulin ? parseFloat(insulinUnits) : null,
                insulinType: hasInsulin ? insulinType : null,
                timestamp: date,
            };

            if (editRecord) {
                await updateHealthRecord(editRecord.id, recordData);
                toastRef.current?.show('Log updated successfully');
            } else {
                await addHealthRecord(recordData);
                toastRef.current?.show('Log saved successfully');
            }

            // Schedule reminders if insulin was added
            if (hasInsulin) {
                await scheduleInsulinReminders(date);
            }

            // Clear params and navigate back or to Dashboard after a short delay
            setTimeout(() => {
                navigation.setParams({ editRecord: undefined });
                if (editRecord) {
                    navigation.goBack();
                } else {
                    navigation.navigate('Dashboard');
                }
            }, 1000);
        } catch (error: any) {
            toastRef.current?.show(error.message, 'error');
        }
    };

    const showPicker = () => {
        if (Platform.OS === 'android') {
            DateTimePickerAndroid.open({
                value: date,
                onChange: (event, selectedDate) => {
                    if (event.type === 'set' && selectedDate) {
                        const pickedDate = selectedDate;
                        DateTimePickerAndroid.open({
                            value: date,
                            onChange: (timeEvent, pickedTime) => {
                                if (timeEvent.type === 'set' && pickedTime) {
                                    const mergedDate = new Date(pickedDate);
                                    mergedDate.setHours(pickedTime.getHours());
                                    mergedDate.setMinutes(pickedTime.getMinutes());
                                    mergedDate.setSeconds(0);
                                    setDate(mergedDate);
                                }
                            },
                            mode: 'time',
                            is24Hour: false,
                        });
                    }
                },
                mode: 'date',
                is24Hour: false,
            });
        } else {
            setShowDatePicker(true);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backBtn}
                    onPress={() => navigation.goBack()}
                >
                    <ChevronLeft size={24} color={colors.text.primary} />
                </TouchableOpacity>
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitle}>{editRecord ? 'Edit Log' : 'New Entry'}</Text>
                    <Text style={styles.headerSubtitle}>Track your daily vitals</Text>
                </View>
            </View>

            <Animated.ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
                style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
            >
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Recording Details</Text>
                </View>

                {/* Date Selection */}
                <TouchableOpacity
                    style={styles.dateSelector}
                    onPress={showPicker}
                    activeOpacity={0.7}
                >
                    <View style={styles.dateIconBox}>
                        <Calendar size={20} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.dateLabel}>Date & Time</Text>
                        <Text style={styles.dateText}>
                            {date.toLocaleString([], {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true
                            })}
                        </Text>
                    </View>
                    <View style={styles.editBadge}>
                        <Text style={styles.editBadgeText}>Change</Text>
                    </View>
                </TouchableOpacity>

                {/* Sugar Section */}
                <View style={[styles.card, hasGlucose && styles.cardActiveGlucose]}>
                    <View style={styles.cardHeader}>
                        <View style={styles.cardTitleRow}>
                            <View style={[styles.sectionIconBox, { backgroundColor: colors.accent.blood + '15' }]}>
                                <Activity color={colors.accent.blood} size={22} />
                            </View>
                            <View>
                                <Text style={styles.cardTitle}>Blood Sugar</Text>
                                <Text style={styles.cardSubtitle}>Glucose Level (mg/dL)</Text>
                            </View>
                        </View>
                        <Switch
                            value={hasGlucose}
                            onValueChange={setHasGlucose}
                            trackColor={{ false: colors.border, true: colors.accent.blood + '40' }}
                            thumbColor={hasGlucose ? colors.accent.blood : '#f4f3f4'}
                        />
                    </View>

                    {hasGlucose && (
                        <View style={styles.cardContent}>
                            <View style={styles.inputSection}>
                                <TextInput
                                    style={[styles.mainInput, { color: colors.accent.blood }]}
                                    placeholder="000"
                                    keyboardType="numeric"
                                    value={glucoseValue}
                                    onChangeText={setGlucoseValue}
                                    placeholderTextColor={colors.text.secondary + '30'}
                                    selectionColor={colors.accent.blood}
                                />
                                <Text style={styles.inputUnit}>mg/dL</Text>
                            </View>

                            {glucoseValue !== '' && !isNaN(parseFloat(glucoseValue)) && (
                                <View style={[styles.statusBadge, { backgroundColor: getSugarLevelInfo(parseFloat(glucoseValue), mealStatus).color + '15' }]}>
                                    <View style={[styles.statusDot, { backgroundColor: getSugarLevelInfo(parseFloat(glucoseValue), mealStatus).color }]} />
                                    <Text style={[styles.statusBadgeText, { color: getSugarLevelInfo(parseFloat(glucoseValue), mealStatus).color }]}>
                                        {getSugarLevelInfo(parseFloat(glucoseValue), mealStatus).status} ({getSugarLevelInfo(parseFloat(glucoseValue), mealStatus).range} mg/dL)
                                    </Text>
                                </View>
                            )}

                            <View style={styles.labelRow}>
                                <Info size={14} color={colors.text.secondary} />
                                <Text style={styles.label}>Meal Status</Text>
                            </View>

                            <View style={styles.optionGrid}>
                                {(['fasting', 'before_meal', 'after_meal', 'general'] as MealStatus[]).map((status) => (
                                    <TouchableOpacity
                                        key={status}
                                        style={[
                                            styles.optionBtn,
                                            mealStatus === status && { backgroundColor: colors.accent.blood, borderColor: colors.accent.blood }
                                        ]}
                                        onPress={() => setMealStatus(status)}
                                        activeOpacity={0.8}
                                    >
                                        <Text style={[styles.optionText, mealStatus === status && styles.optionTextActive]}>
                                            {status === 'fasting' ? 'Fasting' :
                                                status === 'after_meal' ? 'Post-Meal' :
                                                    status === 'before_meal' ? 'Pre-Meal' : 'General'}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}
                </View>

                {/* Insulin Section */}
                <View style={[styles.card, { marginTop: spacing.l }, hasInsulin && styles.cardActiveInsulin]}>
                    <View style={styles.cardHeader}>
                        <View style={styles.cardTitleRow}>
                            <View style={[styles.sectionIconBox, { backgroundColor: colors.accent.insulin + '15' }]}>
                                <Droplet color={colors.accent.insulin} size={22} />
                            </View>
                            <View>
                                <Text style={styles.cardTitle}>Insulin Dose</Text>
                                <Text style={styles.cardSubtitle}>Units (u)</Text>
                            </View>
                        </View>
                        <Switch
                            value={hasInsulin}
                            onValueChange={setHasInsulin}
                            trackColor={{ false: colors.border, true: colors.accent.insulin + '40' }}
                            thumbColor={hasInsulin ? colors.accent.insulin : '#f4f3f4'}
                        />
                    </View>

                    {hasInsulin && (
                        <View style={styles.cardContent}>
                            <View style={styles.inputSection}>
                                <TextInput
                                    style={[styles.mainInput, { color: colors.accent.insulin }]}
                                    placeholder="0"
                                    keyboardType="numeric"
                                    value={insulinUnits}
                                    onChangeText={setInsulinUnits}
                                    placeholderTextColor={colors.text.secondary + '30'}
                                    selectionColor={colors.accent.insulin}
                                />
                                <Text style={styles.inputUnit}>Units</Text>
                            </View>

                            <View style={styles.labelRow}>
                                <TouchableOpacity onPress={() => setShowInsulinHint(!showInsulinHint)} activeOpacity={0.6}>
                                    <Info size={16} color={showInsulinHint ? colors.accent.insulin : colors.text.secondary} />
                                </TouchableOpacity>
                                <Text style={styles.label}>Insulin Type</Text>
                            </View>

                            {showInsulinHint && (
                                <View style={styles.hintContainer}>
                                    <Text style={styles.hintText}>💡 Tip: Long press any insulin name to edit or rename it!</Text>
                                </View>
                            )}

                            <View style={styles.optionGrid}>
                                {insulinTypes.map((type, index) => (
                                    <TouchableOpacity
                                        key={`${type}-${index}`}
                                        style={[
                                            styles.optionBtn,
                                            insulinType === type && { backgroundColor: colors.accent.insulin, borderColor: colors.accent.insulin }
                                        ]}
                                        onPress={() => setInsulinType(type)}
                                        onLongPress={() => {
                                            setEditingIndex(index);
                                            setNewInsulinName(type);
                                            setIsAddingNewInsulin(true);
                                        }}
                                        activeOpacity={0.8}
                                    >
                                        <Text style={[styles.optionText, insulinType === type && styles.optionTextActive]}>{type}</Text>
                                    </TouchableOpacity>
                                ))}
                                {!isAddingNewInsulin ? (
                                    <TouchableOpacity
                                        style={[styles.optionBtn, { borderStyle: 'dashed', borderColor: colors.accent.insulin }]}
                                        onPress={() => {
                                            setEditingIndex(null);
                                            setNewInsulinName('');
                                            setIsAddingNewInsulin(true);
                                        }}
                                    >
                                        <Plus size={16} color={colors.accent.insulin} />
                                    </TouchableOpacity>
                                ) : (
                                    <View style={styles.addNewInline}>
                                        <TextInput
                                            style={styles.inlineInput}
                                            placeholder={editingIndex !== null ? "Edit Name" : "Enter Name"}
                                            value={newInsulinName}
                                            onChangeText={setNewInsulinName}
                                            autoFocus
                                            placeholderTextColor="#999"
                                        />
                                        <TouchableOpacity
                                            onPress={() => {
                                                if (newInsulinName.trim()) {
                                                    const name = newInsulinName.trim();
                                                    if (editingIndex !== null) {
                                                        const updatedTypes = [...insulinTypes];
                                                        updatedTypes[editingIndex] = name;
                                                        setInsulinTypes(updatedTypes);
                                                    } else {
                                                        if (!insulinTypes.includes(name)) {
                                                            setInsulinTypes([...insulinTypes, name]);
                                                        }
                                                    }
                                                    setInsulinType(name);
                                                    setNewInsulinName('');
                                                    setIsAddingNewInsulin(false);
                                                    setEditingIndex(null);
                                                }
                                            }}
                                            style={styles.checkBtn}
                                        >
                                            <Check size={18} color={colors.success} />
                                        </TouchableOpacity>
                                        <TouchableOpacity onPress={() => {
                                            setIsAddingNewInsulin(false);
                                            setEditingIndex(null);
                                            setNewInsulinName('');
                                        }}>
                                            <Text style={{ color: colors.danger, marginLeft: 5 }}>✕</Text>
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>
                        </View>
                    )}
                </View>

                <TouchableOpacity
                    style={[
                        styles.saveButton,
                        (hasGlucose || hasInsulin) ? styles.saveButtonEnabled : styles.saveButtonDisabled
                    ]}
                    onPress={handleSave}
                    activeOpacity={0.8}
                >
                    <Save color="#fff" size={20} />
                    <Text style={styles.saveButtonText}>{editRecord ? 'Update Recording' : 'Complete Health Log'}</Text>
                </TouchableOpacity>
            </Animated.ScrollView>
            {Platform.OS === 'ios' && showDatePicker && (
                <View style={styles.pickerContainer}>
                    <DateTimePicker
                        value={date}
                        mode="datetime"
                        display="spinner"
                        onChange={(event, selectedDate) => {
                            if (selectedDate) setDate(selectedDate);
                        }}
                    />
                    <TouchableOpacity onPress={() => setShowDatePicker(false)} style={styles.doneBtn}>
                        <Text style={styles.doneBtnText}>Done</Text>
                    </TouchableOpacity>
                </View>
            )}
            <Toast ref={toastRef} />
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
        paddingHorizontal: spacing.m,
        paddingVertical: spacing.l,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: colors.borderColor,
    },
    backBtn: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.borderColor,
        marginRight: 16,
    },
    headerTitleContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: colors.text.primary,
        letterSpacing: 0.3,
    },
    headerSubtitle: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text.secondary,
        marginTop: 2,
    },
    scroll: {
        padding: spacing.m,
        paddingBottom: 130, // Account for floating tab bar
    },
    sectionHeader: {
        marginBottom: spacing.m,
        marginTop: spacing.s,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '800',
        color: colors.text.secondary,
        textTransform: 'uppercase',
        letterSpacing: 1.5,
    },
    dateSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: spacing.m,
        borderRadius: 16,
        marginBottom: spacing.l,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    dateIconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: colors.primary + '10',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    dateLabel: {
        fontSize: 12,
        color: colors.text.secondary,
        fontWeight: '600',
        marginBottom: 2,
    },
    dateText: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.text.primary,
    },
    editBadge: {
        backgroundColor: colors.background,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    editBadgeText: {
        fontSize: 12,
        color: colors.primary,
        fontWeight: '600',
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: spacing.m,
        borderWidth: 1,
        borderColor: colors.borderColor,
        marginBottom: spacing.m,
    },
    cardActiveGlucose: {
        borderColor: colors.accent.blood + '20',
        backgroundColor: colors.accent.blood + '03',
    },
    cardActiveInsulin: {
        borderColor: colors.accent.insulin + '20',
        backgroundColor: colors.accent.insulin + '03',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    cardTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    sectionIconBox: {
        width: 44,
        height: 44,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: colors.text.primary,
    },
    cardSubtitle: {
        fontSize: 12,
        color: colors.text.secondary,
        fontWeight: '500',
    },
    cardContent: {
        marginTop: spacing.xl,
        paddingTop: spacing.m,
        borderTopWidth: 1,
        borderTopColor: colors.border + '50',
    },
    inputSection: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'center',
        marginBottom: spacing.xl,
    },
    mainInput: {
        fontSize: 64,
        fontWeight: '900',
        textAlign: 'center',
        minWidth: 120,
        padding: 0,
    },
    inputUnit: {
        fontSize: 18,
        color: colors.text.secondary,
        marginLeft: 8,
        fontWeight: '700',
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: spacing.m,
    },
    label: {
        fontSize: 14,
        color: colors.text.primary,
        fontWeight: '800',
        letterSpacing: 0.3,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        marginBottom: spacing.l,
        gap: 8,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    statusBadgeText: {
        fontSize: 12,
        fontWeight: 'bold',
    },
    optionGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    saveButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.m,
        borderRadius: 16,
        marginTop: spacing.xl,
        gap: 10,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    saveButtonEnabled: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    saveButtonDisabled: {
        backgroundColor: colors.background,
        borderColor: colors.border,
    },
    saveButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
    optionBtn: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 8,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    optionText: {
        color: colors.text.secondary,
        fontSize: 13,
        fontWeight: '600',
    },
    optionTextActive: {
        color: '#fff',
        fontWeight: '700',
    },
    pickerContainer: {
        backgroundColor: '#fff',
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: spacing.m,
    },
    doneBtn: {
        alignItems: 'center',
        padding: spacing.m,
    },
    doneBtnText: {
        color: colors.primary,
        fontSize: 18,
        fontWeight: 'bold',
    },
    addNewInline: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: colors.accent.insulin,
    },
    inlineInput: {
        width: 100,
        fontSize: 13,
        padding: 0,
        color: colors.text.primary,
    },
    checkBtn: {
        marginLeft: 8,
        padding: 4,
    },
    hintContainer: {
        backgroundColor: colors.accent.insulin + '10',
        padding: 10,
        borderRadius: 10,
        marginBottom: 15,
        borderLeftWidth: 3,
        borderLeftColor: colors.accent.insulin,
    },
    hintText: {
        fontSize: 12,
        color: colors.text.primary,
        fontStyle: 'italic',
        lineHeight: 18,
    }
});

export default AddLogScreen;
