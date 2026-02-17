import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, Platform, Alert, ActivityIndicator, KeyboardAvoidingView, ScrollView } from 'react-native';
import { X, Calendar, Save, Trash2, Heart, Activity, Clock } from 'lucide-react-native';
import { colors, spacing } from '../../theme';
import { addHealthRecord, updateHealthRecord, deleteHealthRecord, HealthRecord } from '../../services/healthService';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import DateTimePicker from '@react-native-community/datetimepicker';
import ConfirmationModal from '../ConfirmationModal';

interface AddBloodPressureModalProps {
    visible: boolean;
    onClose: () => void;
    recordToEdit?: HealthRecord | null;
}

const AddBloodPressureModal: React.FC<AddBloodPressureModalProps> = ({ visible, onClose, recordToEdit }) => {
    const [systolic, setSystolic] = useState('');
    const [diastolic, setDiastolic] = useState('');
    const [pulse, setPulse] = useState('');
    const [date, setDate] = useState(new Date());
    const [loading, setLoading] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);
    const [mode, setMode] = useState<'date' | 'time'>('date');
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    useEffect(() => {
        if (recordToEdit) {
            if (recordToEdit.systolic) setSystolic(recordToEdit.systolic.toString());
            if (recordToEdit.diastolic) setDiastolic(recordToEdit.diastolic.toString());
            if (recordToEdit.pulse) setPulse(recordToEdit.pulse.toString());

            if (recordToEdit.timestamp) {
                setDate(recordToEdit.timestamp.seconds ? new Date(recordToEdit.timestamp.seconds * 1000) : new Date(recordToEdit.timestamp));
            }
        } else {
            setSystolic('');
            setDiastolic('');
            setPulse('');
            setDate(new Date());
        }
    }, [recordToEdit, visible]);

    const handleSave = async () => {
        if (!systolic || !diastolic) {
            Alert.alert('Error', 'Please enter both systolic and diastolic values');
            return;
        }

        setLoading(true);
        try {
            const data: any = {
                type: 'bloodPressure',
                timestamp: date,
                systolic: parseFloat(systolic),
                diastolic: parseFloat(diastolic),
                pulse: pulse ? parseFloat(pulse) : undefined,
            };

            if (recordToEdit?.id) {
                await updateHealthRecord(recordToEdit.id, data);
            } else {
                await addHealthRecord(data);
            }
            onClose();
        } catch (error) {
            Alert.alert('Error', 'Failed to save record');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleDeletePress = () => {
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        if (!recordToEdit?.id) return;
        setLoading(true);
        try {
            await deleteHealthRecord(recordToEdit.id);
            setShowDeleteModal(false);
            onClose();
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Failed to delete record');
        } finally {
            setLoading(false);
        }
    };

    const showPicker = (currentMode: 'date' | 'time') => {
        if (Platform.OS === 'android') {
            DateTimePickerAndroid.open({
                value: date,
                onChange: (event, selectedDate) => {
                    if (event.type === 'set' && selectedDate) {
                        setDate(selectedDate);
                    }
                },
                mode: currentMode,
                is24Hour: false,
            });
        } else {
            console.log(`Setting showTimePicker to true for mode: ${currentMode}`);
            setMode(currentMode);
            setShowTimePicker(true);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.overlay}
            >
                <View style={[styles.modalContainer, { maxHeight: '90%' }]}>
                    <View style={styles.header}>
                        <Text style={styles.title}>
                            {recordToEdit ? 'Edit Blood Pressure' : 'Add Blood Pressure'}
                        </Text>
                        <TouchableOpacity onPress={onClose}>
                            <X size={24} color={colors.text.primary} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                        <View style={styles.content}>
                            {/* BP Inputs */}
                            <View style={styles.inputsRow}>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Systolic</Text>
                                    <View style={styles.inputWrapper}>
                                        <Heart size={18} color={colors.danger} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="120"
                                            value={systolic}
                                            onChangeText={setSystolic}
                                            keyboardType="numeric"
                                            placeholderTextColor={colors.text.secondary + '40'}
                                        />
                                    </View>
                                </View>
                                <Text style={styles.divider}>/</Text>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Diastolic</Text>
                                    <View style={styles.inputWrapper}>
                                        <Heart size={18} color={colors.text.secondary} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="80"
                                            value={diastolic}
                                            onChangeText={setDiastolic}
                                            keyboardType="numeric"
                                            placeholderTextColor={colors.text.secondary + '40'}
                                        />
                                    </View>
                                </View>
                            </View>

                            {/* Pulse Input */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Pulse (Optional)</Text>
                                <View style={styles.inputWrapper}>
                                    <Activity size={18} color={colors.primary} />
                                    <TextInput
                                        style={[styles.input, { flex: 1 }]}
                                        placeholder="Heart Rate (BPM)"
                                        value={pulse}
                                        onChangeText={setPulse}
                                        keyboardType="numeric"
                                        placeholderTextColor={colors.text.secondary + '40'}
                                    />
                                </View>
                            </View>


                            {/* Date & Time Pickers */}
                            <View style={{ flexDirection: 'row', gap: 12 }}>
                                <TouchableOpacity style={[styles.dateSelector, { flex: 1 }]} onPress={() => showPicker('date')}>
                                    <Calendar size={20} color={colors.primary} />
                                    <Text style={styles.dateText}>
                                        {date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity style={[styles.dateSelector, { flex: 1 }]} onPress={() => showPicker('time')}>
                                    <Clock size={20} color={colors.primary} />
                                    <Text style={styles.dateText}>
                                        {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            {/* Action Buttons */}
                            <TouchableOpacity
                                style={styles.saveBtn}
                                onPress={handleSave}
                                disabled={loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <>
                                        <Save size={20} color="#fff" />
                                        <Text style={styles.saveBtnText}>{recordToEdit ? 'Update' : 'Save'}</Text>
                                    </>
                                )}
                            </TouchableOpacity>

                            {recordToEdit && (
                                <TouchableOpacity style={styles.deleteBtn} onPress={handleDeletePress}>
                                    <Trash2 size={20} color={colors.danger} />
                                    <Text style={styles.deleteBtnText}>Delete Record</Text>
                                </TouchableOpacity>
                            )}


                            {/* Spacer for bottom padding when keyboard/picker is not shown */}
                            <View style={{ height: 20 }} />
                        </View>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>

            <ConfirmationModal
                visible={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                onConfirm={confirmDelete}
                title="Delete Record"
                message="Are you sure you want to delete this blood pressure record? This action cannot be undone."
            />


            {Platform.OS === 'ios' && showTimePicker && (
                <View style={styles.iosPicker}>
                    <DateTimePicker
                        value={date}
                        mode={mode}
                        display="spinner"
                        onChange={(event, selectedDate) => {
                            if (selectedDate) setDate(selectedDate);
                        }}
                    />
                    <TouchableOpacity onPress={() => setShowTimePicker(false)} style={styles.doneBtn}>
                        <Text style={styles.doneBtnText}>Done</Text>
                    </TouchableOpacity>
                </View>
            )}
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: spacing.m,
        minHeight: 450,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.l,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.text.primary,
    },
    content: {
        gap: spacing.l,
    },
    inputsRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 10,
    },
    inputGroup: {
        flex: 1,
        gap: 8,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.secondary,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.borderColor,
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 56,
        gap: 10,
    },
    input: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.text.primary,
        flex: 1,
    },
    divider: {
        fontSize: 32,
        color: colors.text.secondary,
        marginBottom: 8,
        fontWeight: '300',
    },
    dateSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        padding: spacing.m,
        borderRadius: 12,
        justifyContent: 'center',
        gap: 10,
        borderWidth: 1,
        borderColor: colors.borderColor,
        marginTop: 10, // Added margin top to separate from input above
    },
    dateText: {
        fontSize: 16,
        color: colors.text.primary,
        fontWeight: '500',
    },
    saveBtn: {
        backgroundColor: colors.primary,
        padding: spacing.m,
        borderRadius: 16,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        marginTop: 40, // Added more top margin
    },
    saveBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    deleteBtn: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        padding: spacing.s,
    },
    deleteBtnText: {
        color: colors.danger,
        fontWeight: '600',
    },
    iosPicker: {
        backgroundColor: '#fff',
        position: 'absolute',
        bottom: 0,
        width: '100%',
        zIndex: 10,
    },
    doneBtn: {
        padding: spacing.m,
        alignItems: 'center',
    },
    doneBtnText: {
        color: colors.primary,
        fontWeight: 'bold',
    },
});

export default AddBloodPressureModal;
