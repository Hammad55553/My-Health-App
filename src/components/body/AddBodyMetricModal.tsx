
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, Platform, Alert, ActivityIndicator, KeyboardAvoidingView } from 'react-native';
import { X, Calendar, Save, Trash2 } from 'lucide-react-native';
import { colors, spacing } from '../../theme';
import { addHealthRecord, updateHealthRecord, deleteHealthRecord, HealthRecord } from '../../services/healthService';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import DateTimePicker from '@react-native-community/datetimepicker';


import ConfirmationModal from '../ConfirmationModal';

interface AddBodyMetricModalProps {
    visible: boolean;
    onClose: () => void;
    recordToEdit?: HealthRecord | null;
    type: 'weight' | 'height';
}

const AddBodyMetricModal: React.FC<AddBodyMetricModalProps> = ({ visible, onClose, recordToEdit, type }) => {
    const [value, setValue] = useState('');
    const [date, setDate] = useState(new Date());
    const [loading, setLoading] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    // Height specific state
    const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm');
    const [feet, setFeet] = useState('');
    const [inches, setInches] = useState('');

    useEffect(() => {
        if (recordToEdit) {
            if (type === 'weight' && recordToEdit.weight) setValue(recordToEdit.weight.toString());
            if (type === 'height' && recordToEdit.height) {
                setValue(recordToEdit.height.toString());
                const totalInches = recordToEdit.height * 0.393701;
                setFeet(Math.floor(totalInches / 12).toString());
                setInches(Math.round(totalInches % 12).toString());
            }

            if (recordToEdit.timestamp) {
                setDate(recordToEdit.timestamp.seconds ? new Date(recordToEdit.timestamp.seconds * 1000) : new Date(recordToEdit.timestamp));
            }
        } else {
            setValue('');
            setFeet('');
            setInches('');
            setDate(new Date());
        }
    }, [recordToEdit, visible, type]);


    const handleSave = async () => {
        if (type === 'weight' && !value) {
            Alert.alert('Error', 'Please enter weight');
            return;
        }
        if (type === 'height') {
            if (heightUnit === 'cm' && !value) {
                Alert.alert('Error', 'Please enter height in cm');
                return;
            }
            if (heightUnit === 'ft' && (!feet && !inches)) {
                Alert.alert('Error', 'Please enter height in ft and in');
                return;
            }
        }

        setLoading(true);
        try {
            const data: any = {
                type: type,
                timestamp: date,
            };

            if (type === 'weight') {
                data.weight = parseFloat(value);
            }
            if (type === 'height') {
                if (heightUnit === 'cm') {
                    data.height = parseFloat(value);
                } else {
                    const f = parseFloat(feet) || 0;
                    const i = parseFloat(inches) || 0;
                    data.height = (f * 30.48) + (i * 2.54);
                }
            }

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

    const showPicker = () => {
        if (Platform.OS === 'android') {
            DateTimePickerAndroid.open({
                value: date,
                onChange: (event, selectedDate) => {
                    if (event.type === 'set' && selectedDate) {
                        setDate(selectedDate);
                    }
                },
                mode: 'date',
            });
        } else {
            setShowDatePicker(true);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.overlay}
            >
                <View style={styles.modalContainer}>
                    <View style={styles.header}>
                        <Text style={styles.title}>
                            {recordToEdit ? `Edit ${type === 'weight' ? 'Weight' : 'Height'}` : `Add ${type === 'weight' ? 'Weight' : 'Height'}`}
                        </Text>
                        <TouchableOpacity onPress={onClose}>
                            <X size={24} color={colors.text.primary} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.content}>
                        {/* Toggle for Height */}
                        {type === 'height' && (
                            <View style={{ alignItems: 'center' }}>
                                <View style={styles.toggleContainer}>
                                    <TouchableOpacity
                                        style={[styles.toggleBtn, heightUnit === 'cm' && styles.toggleBtnActive]}
                                        onPress={() => setHeightUnit('cm')}>
                                        <Text style={[styles.toggleText, heightUnit === 'cm' && styles.toggleTextActive]}>CM</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.toggleBtn, heightUnit === 'ft' && styles.toggleBtnActive]}
                                        onPress={() => setHeightUnit('ft')}>
                                        <Text style={[styles.toggleText, heightUnit === 'ft' && styles.toggleTextActive]}>FT / IN</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        {/* Input */}
                        <View style={styles.inputContainer}>
                            {type === 'weight' ? (
                                <View style={styles.rowCenter}>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="0"
                                        value={value}
                                        onChangeText={setValue}
                                        keyboardType="numeric"
                                        autoFocus
                                    />
                                    <Text style={styles.unit}>kg</Text>
                                </View>
                            ) : (
                                heightUnit === 'cm' ? (
                                    <View style={styles.rowCenter}>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="0"
                                            value={value}
                                            onChangeText={setValue}
                                            keyboardType="numeric"
                                            autoFocus
                                            placeholderTextColor={colors.text.secondary + '40'}
                                        />
                                        <Text style={styles.unit}>cm</Text>
                                    </View>
                                ) : (
                                    <View style={styles.rowCenter}>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="0"
                                            value={feet}
                                            onChangeText={setFeet}
                                            keyboardType="numeric"
                                            placeholderTextColor={colors.text.secondary + '40'}
                                        />
                                        <Text style={[styles.unit, { marginRight: 16, fontSize: 24, fontWeight: '400' }]}>'</Text>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="0"
                                            value={inches}
                                            onChangeText={setInches}
                                            keyboardType="numeric"
                                            placeholderTextColor={colors.text.secondary + '40'}
                                        />
                                        <Text style={[styles.unit, { fontSize: 24, fontWeight: '400' }]}>"</Text>
                                    </View>
                                )
                            )}
                        </View>

                        {/* Date Picker */}
                        <TouchableOpacity style={styles.dateSelector} onPress={showPicker}>
                            <Calendar size={20} color={colors.primary} />
                            <Text style={styles.dateText}>
                                {date.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                            </Text>
                        </TouchableOpacity>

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
                    </View>
                </View>
            </KeyboardAvoidingView>

            <ConfirmationModal
                visible={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                onConfirm={confirmDelete}
                title="Delete Record"
                message={`Are you sure you want to delete this ${type} record? This action cannot be undone.`}
            />

            {Platform.OS === 'ios' && showDatePicker && (
                <View style={styles.iosPicker}>
                    <DateTimePicker
                        value={date}
                        mode="date"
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
        minHeight: 400,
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
        textTransform: 'capitalize',
    },
    content: {
        gap: spacing.l,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'center',
        borderBottomWidth: 1,
        borderBottomColor: colors.borderColor,
        paddingBottom: spacing.s,
    },
    input: {
        fontSize: 48,
        fontWeight: 'bold',
        color: colors.text.primary,
        textAlign: 'center',
        minWidth: 100,
    },
    unit: {
        fontSize: 18,
        color: colors.text.secondary,
        marginLeft: 8,
        fontWeight: '600',
    },
    dateSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        padding: spacing.m,
        borderRadius: 12,
        justifyContent: 'center',
        gap: 10,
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
        marginTop: spacing.s,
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
    },
    doneBtn: {
        padding: spacing.m,
        alignItems: 'center',
    },
    doneBtnText: {
        color: colors.primary,
        fontWeight: 'bold',
    },
    toggleContainer: {
        flexDirection: 'row',
        backgroundColor: colors.background,
        borderRadius: 8,
        padding: 4,
        marginBottom: spacing.l,
    },
    toggleBtn: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 6,
    },
    toggleBtnActive: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    toggleText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.text.secondary,
    },
    toggleTextActive: {
        color: colors.primary,
        fontWeight: '700',
    },
    rowCenter: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'center',
    }
});

export default AddBodyMetricModal;
