import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    SafeAreaView,
    TextInput,
    Alert,
    Platform,
    Modal,
    Animated,
    Dimensions,
    ActivityIndicator
} from 'react-native';
import {
    Eye,
    Calendar,
    Pill,
    Plus,
    ChevronLeft,
    Clock,
    Trash2,
    CheckCircle2,
    X,
    FileText,
    Pencil,
    MoreVertical
} from 'lucide-react-native';
import { colors, spacing } from '../theme';
import { addHealthRecord, getRecentRecordsQuery, HealthRecord, updateHealthRecord, deleteHealthRecord } from '../services/healthService';
import { getAuth } from '@react-native-firebase/auth';
import { onSnapshot, query, collection, where, orderBy, getFirestore } from '@react-native-firebase/firestore';
import DateTimePicker from '@react-native-community/datetimepicker';
import Svg, { Defs, LinearGradient, Stop, Rect, Circle } from 'react-native-svg';

const { width } = Dimensions.get('window');

// Types
interface Medicine {
    name: string;
    frequency: string;
}

const EyeCareScreen = ({ navigation }: any) => {
    // Animations
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;

    const [logs, setLogs] = useState<HealthRecord[]>([]);
    const [nextCheckup, setNextCheckup] = useState<Date | null>(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingRecord, setEditingRecord] = useState<HealthRecord | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [loading, setLoading] = useState(true);

    const handleDelete = (id: string) => {
        Alert.alert(
            "Delete Record",
            "Are you sure you want to delete this log?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        setIsDeleting(true);
                        try {
                            await deleteHealthRecord(id);
                        } catch (error: any) {
                            Alert.alert("Error deleting", error.message);
                        } finally {
                            setIsDeleting(false);
                        }
                    }
                }
            ]
        );
    };

    const handleEdit = (record: HealthRecord) => {
        setEditingRecord(record);
        setVisitDate(new Date(record.timestamp.seconds * 1000 || record.timestamp));
        setNotes(record.eyeNotes || '');
        setMedicines(record.medications || []);

        if (record.nextCheckupDate) {
            setNextDate(new Date(record.nextCheckupDate.seconds * 1000 || record.nextCheckupDate));
        } else {
            setNextDate(null);
        }

        setModalVisible(true);
    };

    // Form State
    const [visitDate, setVisitDate] = useState(new Date());
    const [nextDate, setNextDate] = useState<Date | null>(null);
    const [notes, setNotes] = useState('');
    const [medicines, setMedicines] = useState<Medicine[]>([]);
    const [showVisitPicker, setShowVisitPicker] = useState(false);
    const [showNextPicker, setShowNextPicker] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch Data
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

        const db = getFirestore();
        const auth = getAuth();
        const user = auth.currentUser;

        if (!user) return;

        const q = query(
            collection(db, 'records'),
            where('userId', '==', user.uid),
            where('type', '==', 'eyeCare'),
            orderBy('timestamp', 'desc')
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            if (snapshot) {
                const data: HealthRecord[] = [];
                let latestNextDate: Date | null = null;

                snapshot.forEach((doc: any) => {
                    const record = { id: doc.id, ...doc.data() } as HealthRecord;
                    data.push(record);

                    // Find the latest "Next Checkup" that is in the future
                    if (record.nextCheckupDate) {
                        const nd = new Date(record.nextCheckupDate.seconds * 1000);
                        if (nd > new Date() && (!latestNextDate || nd < latestNextDate)) {
                            latestNextDate = nd;
                        }
                    }
                });

                setLogs(data);
                setNextCheckup(latestNextDate);
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    const handleAddMedicine = () => {
        setMedicines([...medicines, { name: '', frequency: '' }]);
    };

    const updateMedicine = (index: number, field: keyof Medicine, value: string) => {
        const updated = [...medicines];
        updated[index][field] = value;
        setMedicines(updated);
    };

    const removeMedicine = (index: number) => {
        const updated = [...medicines];
        updated.splice(index, 1);
        setMedicines(updated);
    };

    const handleSubmit = async () => {
        if (medicines.some(m => !m.name || !m.frequency)) {
            Alert.alert('Incomplete', 'Please fill in all medicine details or remove empty rows.');
            return;
        }

        setIsSubmitting(true);
        try {
            const recordData = {
                type: 'eyeCare' as const,
                timestamp: visitDate,
                eyeNotes: notes,
                nextCheckupDate: nextDate,
                medications: medicines.filter(m => m.name.trim() !== '')
            };

            if (editingRecord && editingRecord.id) {
                await updateHealthRecord(editingRecord.id, recordData);
            } else {
                await addHealthRecord(recordData);
            }

            setModalVisible(false);
            resetForm();
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const resetForm = () => {
        setVisitDate(new Date());
        setNextDate(null);
        setNotes('');
        setMedicines([]);
        setEditingRecord(null);
    };

    const renderHeader = () => (
        <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                <ChevronLeft size={24} color={colors.text.primary} />
            </TouchableOpacity>
            <View>
                <Text style={styles.headerTitle}>Eye Care Hub</Text>
                <Text style={styles.headerSubtitle}>Monitor vision & prescriptions</Text>
            </View>
        </View>
    );

    const renderNextAppointment = () => (
        <Animated.View style={[styles.appointmentCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            {/* Gradient Background */}
            <View style={StyleSheet.absoluteFillObject}>
                <Svg height="100%" width="100%">
                    <Defs>
                        <LinearGradient id="eyeGrad" x1="0" y1="0" x2="1" y2="1">
                            <Stop offset="0" stopColor="#f0ccafff" stopOpacity="1" />
                            <Stop offset="1" stopColor="#e27b44ff" stopOpacity="1" />
                        </LinearGradient>
                    </Defs>
                    <Rect x="0" y="0" width="100%" height="100%" rx={20} ry={20} fill="url(#eyeGrad)" />
                    <Circle cx="90%" cy="10%" r="50" fill="white" opacity="0.1" />
                    <Circle cx="10%" cy="90%" r="40" fill="white" opacity="0.1" />
                </Svg>
            </View>

            <View style={styles.apptIcon}>
                <Calendar size={28} color="#EF6C00" />
            </View>
            <View style={{ flex: 1 }}>
                <Text style={styles.apptLabel}>Next Checkup</Text>
                <Text style={styles.apptDate}>
                    {nextCheckup
                        ? nextCheckup.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
                        : 'No upcoming checkup scheduled'}
                </Text>
                {nextCheckup && (
                    <Text style={styles.apptTimeLeft}>
                        {Math.ceil((nextCheckup.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} days left
                    </Text>
                )}
            </View>
        </Animated.View>
    );

    const renderLogItem = (item: HealthRecord, index: number) => {
        const visit = new Date(item.timestamp?.seconds * 1000 || item.timestamp);
        return (
            <Animated.View
                key={item.id}
                style={[
                    styles.logCard,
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
                <View style={[styles.logHeader, { justifyContent: 'space-between' }]}>
                    <View style={styles.logDateRow}>
                        <Clock size={16} color={colors.text.secondary} />
                        <View style={{ gap: 2 }}>
                            <Text style={styles.logDate}>
                                {visit.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                            </Text>
                            <Text style={{ fontSize: 12, color: colors.text.secondary }}>
                                {visit.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.actionsRow}>
                        <TouchableOpacity onPress={() => handleEdit(item)} style={styles.actionBtn}>
                            <Pencil size={18} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => handleDelete(item.id!)} style={styles.actionBtn}>
                            <Trash2 size={18} color={colors.danger} />
                        </TouchableOpacity>
                    </View>
                </View>

                {item.nextCheckupDate && (
                    <View style={styles.nextTagWrapper}>
                        <View style={styles.nextTag}>
                            <Calendar size={12} color={colors.primary} />
                            <Text style={styles.nextTagText}>
                                Next: {new Date(item.nextCheckupDate.seconds * 1000 || item.nextCheckupDate).toLocaleDateString()}
                            </Text>
                        </View>
                    </View>
                )}

                {item.eyeNotes ? (
                    <Text style={styles.notesText}>{item.eyeNotes}</Text>
                ) : null}

                {item.medications && item.medications.length > 0 && (
                    <View style={styles.medsContainer}>
                        <Text style={styles.medsTitle}>Prescriptions:</Text>
                        {item.medications.map((med, idx) => (
                            <View key={idx} style={styles.medRow}>
                                <View style={styles.bullet} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.medName}>{med.name}</Text>
                                    <Text style={styles.medFreq}>{med.frequency}</Text>
                                </View>
                            </View>
                        ))}
                    </View>
                )}
            </Animated.View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            {renderHeader()}

            {loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <ScrollView contentContainerStyle={styles.content}>
                    {renderNextAppointment()}

                    <Text style={styles.sectionTitle}>History</Text>
                    {logs.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Eye size={48} color={colors.text.secondary + '40'} />
                            <Text style={styles.emptyText}>No eye logs yet.</Text>
                            <Text style={styles.emptySubText}>Add your first checkup or prescription.</Text>
                        </View>
                    ) : (
                        logs.map(renderLogItem)
                    )}
                </ScrollView>
            )}

            <TouchableOpacity
                style={styles.fab}
                onPress={() => setModalVisible(true)}
                activeOpacity={0.8}
            >
                <Plus size={24} color="#fff" />
                <Text style={styles.fabText}>Add Log</Text>
            </TouchableOpacity>

            {/* ADD MODAL */}
            <Modal
                visible={modalVisible}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>{editingRecord ? 'Edit Eye Log' : 'New Eye Request'}</Text>
                        <TouchableOpacity onPress={() => setModalVisible(false)}>
                            <X size={24} color={colors.text.primary} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.modalForm}>
                        <Text style={styles.inputLabel}>Checkup Date</Text>
                        <TouchableOpacity
                            style={styles.dateInput}
                            onPress={() => setShowVisitPicker(true)}
                        >
                            <Calendar size={20} color={colors.text.secondary} />
                            <Text style={styles.dateText}>{visitDate.toDateString()}</Text>
                        </TouchableOpacity>
                        {showVisitPicker && (
                            <DateTimePicker
                                value={visitDate}
                                mode="date"
                                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                onChange={(e, d) => {
                                    setShowVisitPicker(Platform.OS === 'ios');
                                    if (d) setVisitDate(d);
                                }}
                            />
                        )}

                        <Text style={styles.inputLabel}>Description / Notes</Text>
                        <TextInput
                            style={styles.textArea}
                            multiline
                            placeholder="Doctor said vision is stable..."
                            value={notes}
                            onChangeText={setNotes}
                            placeholderTextColor={colors.text.secondary + '80'}
                        />

                        <Text style={styles.inputLabel}>Next Checkup (Optional)</Text>
                        <TouchableOpacity
                            style={styles.dateInput}
                            onPress={() => setShowNextPicker(true)}
                        >
                            <Calendar size={20} color={colors.text.secondary} />
                            <Text style={styles.dateText}>
                                {nextDate ? nextDate.toDateString() : 'Not Scheduled'}
                            </Text>
                            {nextDate && (
                                <TouchableOpacity onPress={() => setNextDate(null)}>
                                    <X size={16} color={colors.text.secondary} />
                                </TouchableOpacity>
                            )}
                        </TouchableOpacity>
                        {showNextPicker && (
                            <DateTimePicker
                                value={nextDate || new Date()}
                                mode="date"
                                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                onChange={(e, d) => {
                                    setShowNextPicker(Platform.OS === 'ios');
                                    if (d) setNextDate(d);
                                }}
                            />
                        )}

                        <View style={styles.medsHeaderRow}>
                            <Text style={styles.inputLabel}>Medications / Drops</Text>
                            <TouchableOpacity onPress={handleAddMedicine} style={styles.addMedBtn}>
                                <Plus size={16} color={colors.primary} />
                                <Text style={styles.addMedText}>Add</Text>
                            </TouchableOpacity>
                        </View>

                        {medicines.map((med, index) => (
                            <View key={index} style={styles.medInputRow}>
                                <View style={{ flex: 1, gap: 8 }}>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Medicine Name (e.g. Tobradex)"
                                        value={med.name}
                                        onChangeText={(t) => updateMedicine(index, 'name', t)}
                                    />
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Frequency (e.g. 2x Daily)"
                                        value={med.frequency}
                                        onChangeText={(t) => updateMedicine(index, 'frequency', t)}
                                    />
                                </View>
                                <TouchableOpacity
                                    onPress={() => removeMedicine(index)}
                                    style={styles.removeBtn}
                                >
                                    <Trash2 size={20} color={colors.danger} />
                                </TouchableOpacity>
                            </View>
                        ))}

                        <View style={{ height: 100 }} />
                    </ScrollView>

                    <View style={styles.modalFooter}>
                        <TouchableOpacity
                            style={styles.submitBtn}
                            onPress={handleSubmit}
                            disabled={isSubmitting}
                        >
                            <Text style={styles.submitBtnText}>
                                {isSubmitting ? 'Saving...' : (editingRecord ? 'Update Record' : 'Save Record')}
                            </Text>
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
        paddingBottom: 100,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.m,
        paddingVertical: spacing.l,
        gap: 12,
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
    headerSubtitle: {
        fontSize: 14,
        color: colors.text.secondary,
    },
    appointmentCard: {
        backgroundColor: '#FFF3E0',
        borderRadius: 20,
        padding: spacing.m,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginBottom: spacing.l,
        borderWidth: 1,
        borderColor: '#FFE0B2',
    },
    apptIcon: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    apptLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: '#EF6C00',
        marginBottom: 4,
        textTransform: 'uppercase',
    },
    apptDate: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#E65100',
    },
    apptTimeLeft: {
        fontSize: 12,
        fontWeight: '600',
        color: '#EF6C00',
        marginTop: 4,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text.primary,
        marginBottom: spacing.m,
    },
    logCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: spacing.m,
        marginBottom: spacing.m,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    logHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    logDateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    logDate: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.secondary,
    },
    actionsRow: {
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
    },
    actionBtn: {
        padding: 4,
    },
    nextTagWrapper: {
        flexDirection: 'row',
        marginBottom: 8,
    },
    nextTag: {
        backgroundColor: colors.primary + '15',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    nextTagText: {
        fontSize: 10,
        fontWeight: '600',
        color: colors.primary,
    },
    notesText: {
        fontSize: 14,
        color: colors.text.primary,
        lineHeight: 20,
        marginBottom: 12,
    },
    medsContainer: {
        backgroundColor: '#F5F5F5',
        borderRadius: 12,
        padding: 12,
    },
    medsTitle: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.text.secondary,
        marginBottom: 8,
        textTransform: 'uppercase',
    },
    medRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        marginBottom: 6,
    },
    bullet: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: colors.primary,
        marginTop: 6,
    },
    medName: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.primary,
    },
    medFreq: {
        fontSize: 12,
        color: colors.text.secondary,
    },
    fab: {
        position: 'absolute',
        bottom: 30,
        right: 20,
        backgroundColor: '#EF6C00', // Eye Care Orange
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 30,
        shadowColor: "#EF6C00",
        shadowOffset: {
            width: 0,
            height: 4,
        },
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
        padding: spacing.xl,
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
    // Modal Styles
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
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text.primary,
    },
    modalForm: {
        padding: spacing.m,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.secondary,
        marginBottom: 8,
        marginTop: 16,
    },
    dateInput: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F5F5F5',
        padding: 16,
        borderRadius: 12,
        gap: 10,
    },
    dateText: {
        fontSize: 16,
        color: '#000000', // Explicit black color
        flex: 1,
    },
    textArea: {
        backgroundColor: '#F5F5F5',
        padding: 16,
        borderRadius: 12,
        minHeight: 100,
        textAlignVertical: 'top',
        fontSize: 16,
        color: '#000000', // Explicit black color
    },
    medsHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 8,
    },
    addMedBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        padding: 4,
    },
    addMedText: {
        color: colors.primary,
        fontWeight: 'bold',
    },
    medInputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 12,
        backgroundColor: '#FAFAFA',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#EEEEEE',
    },
    input: {
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.borderColor,
        fontSize: 14,
        color: '#000000', // Explicit black color
    },
    removeBtn: {
        padding: 8,
    },
    modalFooter: {
        padding: spacing.m,
        borderTopWidth: 1,
        borderTopColor: colors.borderColor,
        backgroundColor: '#fff',
    },
    submitBtn: {
        backgroundColor: colors.primary,
        padding: 16,
        borderRadius: 16,
        alignItems: 'center',
    },
    submitBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    }
});

export default EyeCareScreen;
