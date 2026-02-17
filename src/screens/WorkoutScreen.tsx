import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    SafeAreaView,
    Modal,
    TextInput,
    Animated,
    Dimensions,
    ActivityIndicator,
    Alert
} from 'react-native';
import {
    Dumbbell,
    Flame,
    Timer,
    Plus,
    ChevronLeft,
    Clock,
    TrendingUp,
    Zap,
    X,
    Calendar,
    Activity
} from 'lucide-react-native';
import { colors, spacing } from '../theme';
import { addHealthRecord, HealthRecord, deleteHealthRecord } from '../services/healthService';
import { getAuth } from '@react-native-firebase/auth';
import { onSnapshot, query, collection, where, orderBy, limit, getFirestore } from '@react-native-firebase/firestore';
import Svg, { Circle, G } from 'react-native-svg';

const { width } = Dimensions.get('window');

const WORKOUT_TYPES = [
    { id: 'gym', label: 'Gym / Weights', icon: <Dumbbell size={24} color="#fff" />, color: '#7E57C2' },
    { id: 'running', label: 'Running / Cardio', icon: <Activity size={24} color="#fff" />, color: '#EF5350' },
    { id: 'yoga', label: 'Yoga / Pilates', icon: <Zap size={24} color="#fff" />, color: '#26A69A' },
    { id: 'swimming', label: 'Swimming', icon: <Activity size={24} color="#fff" />, color: '#29B6F6' },
    { id: 'walking', label: 'Walking', icon: <TrendingUp size={24} color="#fff" />, color: '#FFA726' },
    { id: 'other', label: 'Other', icon: <Flame size={24} color="#fff" />, color: '#78909C' },
];

const INTENSITY_METADATA = {
    low: { label: 'Light', color: '#66BB6A' },
    medium: { label: 'Moderate', color: '#FFA726' },
    high: { label: 'Intense', color: '#EF5350' },
};

const WorkoutScreen = ({ navigation }: any) => {
    const [workouts, setWorkouts] = useState<HealthRecord[]>([]);
    const [loading, setLoading] = useState(true);

    // Stats for Today
    const [todayDuration, setTodayDuration] = useState(0);
    const [todayCalories, setTodayCalories] = useState(0);

    // Modal State
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedType, setSelectedType] = useState(WORKOUT_TYPES[0]);
    const [duration, setDuration] = useState('');
    const [calories, setCalories] = useState('');
    const [intensity, setIntensity] = useState<'low' | 'medium' | 'high'>('medium');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Animations
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
        }).start();

        const db = getFirestore();
        const auth = getAuth();
        const user = auth.currentUser;

        if (!user) return;

        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const q = query(
            collection(db, 'records'),
            where('userId', '==', user.uid),
            where('type', '==', 'workout'),
            orderBy('timestamp', 'desc'),
            limit(50)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            if (snapshot) {
                const data: HealthRecord[] = [];
                let tDuration = 0;
                let tCalories = 0;

                snapshot.forEach((doc: any) => {
                    const record = { id: doc.id, ...doc.data() } as HealthRecord;
                    data.push(record);

                    // Calculate today's stats
                    const recordDate = new Date(record.timestamp?.seconds * 1000 || record.timestamp);
                    if (recordDate >= startOfDay) {
                        tDuration += record.durationMinutes || 0;
                        tCalories += record.caloriesBurned || 0;
                    }
                });

                setWorkouts(data);
                setTodayDuration(tDuration);
                setTodayCalories(tCalories);
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    const handleAddWorkout = async () => {
        if (!duration) {
            Alert.alert('Missing Info', 'Please enter duration.');
            return;
        }

        setIsSubmitting(true);
        try {
            await addHealthRecord({
                type: 'workout',
                timestamp: new Date(),
                workoutType: selectedType.label,
                durationMinutes: parseInt(duration),
                caloriesBurned: calories ? parseInt(calories) : undefined,
                intensity: intensity,
            });
            setModalVisible(false);
            setDuration('');
            setCalories('');
            setIntensity('medium');
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = (id: string) => {
        Alert.alert(
            "Delete Workout",
            "Remove this session?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => await deleteHealthRecord(id)
                }
            ]
        );
    };

    const CircularProgress = ({ value, max, color, label, subLabel }: any) => {
        const radius = 35;
        const circumference = 2 * Math.PI * radius;
        const progress = Math.min(value / max, 1);
        const dashoffset = circumference - progress * circumference;

        return (
            <View style={styles.statCircleContainer}>
                <Svg width="80" height="80" viewBox="0 0 80 80">
                    <G rotation="-90" origin="40, 40">
                        <Circle
                            cx="40"
                            cy="40"
                            r={radius}
                            stroke={color + '20'}
                            strokeWidth="8"
                            fill="transparent"
                        />
                        <Circle
                            cx="40"
                            cy="40"
                            r={radius}
                            stroke={color}
                            strokeWidth="8"
                            fill="transparent"
                            strokeDasharray={circumference}
                            strokeDashoffset={dashoffset}
                            strokeLinecap="round"
                        />
                    </G>
                </Svg>
                <View style={styles.statCircleText}>
                    <Text style={[styles.statValue, { color }]}>{value}</Text>
                    <Text style={[styles.statLabel, { color }]}>{subLabel}</Text>
                </View>
                <Text style={styles.statTitle}>{label}</Text>
            </View>
        );
    };

    const renderWorkoutItem = (item: HealthRecord, index: number) => {
        const typeInfo = WORKOUT_TYPES.find(t => item.workoutType?.includes(t.label.split(' ')[0])) || WORKOUT_TYPES[5];
        const date = new Date(item.timestamp?.seconds * 1000 || item.timestamp);

        return (
            <Animated.View
                key={item.id}
                style={[
                    styles.workoutCard,
                    {
                        opacity: fadeAnim,
                        transform: [{
                            translateY: fadeAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [50 * (index + 1), 0]
                            })
                        }]
                    }
                ]}
            >
                <View style={[styles.workoutIconBox, { backgroundColor: typeInfo.color }]}>
                    {typeInfo.icon}
                </View>

                <View style={styles.workoutInfo}>
                    <Text style={styles.workoutType}>{item.workoutType}</Text>
                    <View style={styles.workoutMetaRow}>
                        <Clock size={12} color={colors.text.secondary} />
                        <Text style={styles.workoutMetaText}>
                            {date.toLocaleDateString([], { weekday: 'short', day: 'numeric' })} • {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                    </View>
                </View>

                <View style={styles.workoutStats}>
                    <View style={styles.statRow}>
                        <Timer size={14} color={colors.primary} />
                        <Text style={styles.statText}>{item.durationMinutes} min</Text>
                    </View>
                    {item.caloriesBurned && (
                        <View style={styles.statRow}>
                            <Flame size={14} color="#FF7043" />
                            <Text style={[styles.statText, { color: '#FF7043' }]}>{item.caloriesBurned} cal</Text>
                        </View>
                    )}
                    {item.intensity && (
                        <View style={[styles.intensityBadge, { backgroundColor: INTENSITY_METADATA[item.intensity].color + '20' }]}>
                            <Text style={[styles.intensityText, { color: INTENSITY_METADATA[item.intensity].color }]}>
                                {INTENSITY_METADATA[item.intensity].label}
                            </Text>
                        </View>
                    )}
                </View>

                <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDelete(item.id!)}
                >
                    <X size={16} color={colors.text.secondary} />
                </TouchableOpacity>
            </Animated.View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <ChevronLeft size={24} color={colors.text.primary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Workout Status</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>

                {/* Today's Summary */}
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryTitle}>Today's Activity</Text>
                    <View style={styles.ringsContainer}>
                        <CircularProgress
                            value={todayDuration}
                            max={60}
                            color={colors.primary}
                            label="Duration"
                            subLabel="min"
                        />
                        <CircularProgress
                            value={todayCalories}
                            max={500}
                            color="#FF7043"
                            label="Calories"
                            subLabel="kcal"
                        />
                    </View>

                    <View style={styles.summaryFooter}>
                        {todayDuration > 0 ? (
                            <Text style={styles.encouragement}>Great job! Keep moving! 🔥</Text>
                        ) : (
                            <Text style={styles.encouragement}>Let's get moving today! 💪</Text>
                        )}
                    </View>
                </View>

                {/* Workout List */}
                <View style={styles.listHeader}>
                    <Text style={styles.listTitle}>Recent Sessions</Text>
                </View>

                {loading ? (
                    <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
                ) : workouts.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Dumbbell size={48} color={colors.text.secondary + '40'} />
                        <Text style={styles.emptyText}>No workouts logged yet</Text>
                        <Text style={styles.emptySubText}>Tap + to add your first session</Text>
                    </View>
                ) : (
                    workouts.map((item, index) => renderWorkoutItem(item, index))
                )}

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Floating Add Button */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => setModalVisible(true)}
                activeOpacity={0.8}
            >
                <Plus size={24} color="#fff" />
                <Text style={styles.fabText}>Log Workout</Text>
            </TouchableOpacity>

            {/* Add Workout Modal */}
            <Modal
                visible={modalVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Log Activity</Text>
                        <TouchableOpacity onPress={() => setModalVisible(false)}>
                            <X size={24} color={colors.text.primary} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.modalForm}>
                        <Text style={styles.inputLabel}>I did some...</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeSelector}>
                            {WORKOUT_TYPES.map((type) => (
                                <TouchableOpacity
                                    key={type.id}
                                    style={[
                                        styles.typeOption,
                                        selectedType.id === type.id && { backgroundColor: type.color, borderColor: type.color }
                                    ]}
                                    onPress={() => setSelectedType(type)}
                                >
                                    {React.cloneElement(type.icon as any, {
                                        color: selectedType.id === type.id ? '#fff' : type.color,
                                        size: 20
                                    })}
                                    <Text style={[
                                        styles.typeLabel,
                                        selectedType.id === type.id && { color: '#fff' }
                                    ]}>{type.label.split(' / ')[0]}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>

                        <Text style={styles.inputLabel}>For how long?</Text>
                        <View style={styles.inputRow}>
                            <TextInput
                                style={styles.inputLarge}
                                value={duration}
                                onChangeText={setDuration}
                                keyboardType="numeric"
                                placeholder="0"
                            />
                            <Text style={styles.unitText}>minutes</Text>
                        </View>

                        <Text style={styles.inputLabel}>Calories Burned (Estimated)</Text>
                        <View style={styles.inputRow}>
                            <TextInput
                                style={styles.inputLarge}
                                value={calories}
                                onChangeText={setCalories}
                                keyboardType="numeric"
                                placeholder="0"
                            />
                            <Text style={styles.unitText}>kcal</Text>
                        </View>

                        <Text style={styles.inputLabel}>Intensity</Text>
                        <View style={styles.intensitySelector}>
                            {(['low', 'medium', 'high'] as const).map((level) => (
                                <TouchableOpacity
                                    key={level}
                                    style={[
                                        styles.intensityOption,
                                        intensity === level && { backgroundColor: INTENSITY_METADATA[level].color }
                                    ]}
                                    onPress={() => setIntensity(level)}
                                >
                                    <Text style={[
                                        styles.intensityOptionText,
                                        intensity === level && { color: '#fff' }
                                    ]}>{INTENSITY_METADATA[level].label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <View style={{ height: 50 }} />
                    </ScrollView>

                    <View style={styles.modalFooter}>
                        <TouchableOpacity
                            style={[styles.submitBtn, { backgroundColor: selectedType.color }]}
                            onPress={handleAddWorkout}
                            disabled={isSubmitting}
                        >
                            <Text style={styles.submitBtnText}>{isSubmitting ? 'Saving...' : 'Save Workout'}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    content: {
        padding: spacing.m,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.m,
        paddingVertical: spacing.m,
        justifyContent: 'space-between',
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
    summaryCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: spacing.l,
        marginBottom: spacing.l,
        borderWidth: 1,
        borderColor: colors.borderColor,
        // Premium Shadow
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    summaryTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text.secondary,
        marginBottom: spacing.m,
        textAlign: 'center',
    },
    ringsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: spacing.m,
    },
    statCircleContainer: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    statCircleText: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
    },
    statValue: {
        fontSize: 18,
        fontWeight: '800',
    },
    statLabel: {
        fontSize: 10,
        fontWeight: '600',
    },
    statTitle: {
        marginTop: 8,
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.primary,
    },
    summaryFooter: {
        alignItems: 'center',
        marginTop: spacing.s,
        paddingTop: spacing.m,
        borderTopWidth: 1,
        borderTopColor: colors.borderColor,
    },
    encouragement: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.text.primary,
        fontStyle: 'italic',
    },
    listHeader: {
        marginBottom: spacing.m,
    },
    listTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text.primary,
    },
    workoutCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: spacing.m,
        marginBottom: spacing.m,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    workoutIconBox: {
        width: 50,
        height: 50,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.m,
    },
    workoutInfo: {
        flex: 1,
    },
    workoutType: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text.primary,
        marginBottom: 4,
    },
    workoutMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    workoutMetaText: {
        fontSize: 12,
        color: colors.text.secondary,
        fontWeight: '500',
    },
    workoutStats: {
        alignItems: 'flex-end',
        gap: 4,
    },
    statRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    statText: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text.primary,
    },
    intensityBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
        marginTop: 4,
    },
    intensityText: {
        fontSize: 10,
        fontWeight: '700',
    },
    deleteBtn: {
        position: 'absolute',
        top: 10,
        right: 10,
        padding: 4,
    },
    fab: {
        position: 'absolute',
        bottom: 30,
        right: 20,
        backgroundColor: '#7E57C2',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 30,
        shadowColor: "#7E57C2",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4.65,
        elevation: 8,
        gap: 8,
    },
    fabText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    emptyState: {
        alignItems: 'center',
        marginTop: spacing.xxl,
        opacity: 0.7,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.text.secondary,
        marginTop: 16,
    },
    emptySubText: {
        fontSize: 14,
        color: colors.text.secondary,
        marginTop: 4,
    },
    // Modal
    modalContainer: {
        flex: 1,
        backgroundColor: '#fff',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderColor,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: colors.text.primary,
    },
    modalForm: {
        padding: spacing.m,
    },
    inputLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.text.primary,
        marginBottom: 12,
        marginTop: 16,
    },
    typeSelector: {
        flexDirection: 'row',
        marginBottom: 8,
    },
    typeOption: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.borderColor,
        marginRight: 10,
        gap: 8,
        backgroundColor: '#fff',
    },
    typeLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.primary,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 12,
    },
    inputLarge: {
        fontSize: 32,
        fontWeight: '800',
        color: colors.text.primary,
        borderBottomWidth: 2,
        borderBottomColor: colors.borderColor,
        paddingVertical: 8,
        width: 100,
        textAlign: 'center',
    },
    unitText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text.secondary,
        marginBottom: 12,
    },
    intensitySelector: {
        flexDirection: 'row',
        gap: 12,
    },
    intensityOption: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: '#F5F5F5',
        alignItems: 'center',
    },
    intensityOptionText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.secondary,
    },
    modalFooter: {
        padding: spacing.m,
        borderTopWidth: 1,
        borderTopColor: colors.borderColor,
    },
    submitBtn: {
        padding: 16,
        borderRadius: 16,
        alignItems: 'center',
    },
    submitBtnText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
});

export default WorkoutScreen;
