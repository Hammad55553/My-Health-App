import React, { useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    TouchableOpacity,
    ScrollView,
    Switch,
    Platform,
    Alert,
    ActivityIndicator,
    Animated,
    Modal,
    PermissionsAndroid
} from 'react-native';
import { WebView } from 'react-native-webview';
import FileViewer from 'react-native-file-viewer';
import { colors, spacing } from '../theme';
import { ChevronLeft, Calendar as CalendarIcon, FileDown, CheckCircle2, Circle, Clock, Eye, X } from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { getAuth } from '@react-native-firebase/auth';
import {
    collection,
    query,
    where,
    orderBy,
    getDocs,
    Timestamp,
    doc,
    getDoc
} from '@react-native-firebase/firestore';
import { db, COLLECTIONS } from '../services/healthService';
import { generatePDF } from 'react-native-html-to-pdf';
import RNPrint from 'react-native-print';
import Share from 'react-native-share';
import Toast, { ToastRef } from '../components/Toast';
import moment from 'moment';

const DownloadReportScreen = ({ navigation }: any) => {
    const [sugarEnabled, setSugarEnabled] = useState(true);
    const [bpEnabled, setBpEnabled] = useState(true);
    const [weightEnabled, setWeightEnabled] = useState(true);
    const [eyeEnabled, setEyeEnabled] = useState(true);

    const [startDate, setStartDate] = useState(moment().subtract(7, 'days').toDate());
    const [endDate, setEndDate] = useState(new Date());
    const [showStartPicker, setShowStartPicker] = useState(false);
    const [showEndPicker, setShowEndPicker] = useState(false);

    const [loading, setLoading] = useState(false);
    const [previewVisible, setPreviewVisible] = useState(false);
    const [previewHTML, setPreviewHTML] = useState('');
    const [lastGeneratedId, setLastGeneratedId] = useState("");
    const [successVisible, setSuccessVisible] = useState(false);
    const [generatedPath, setGeneratedPath] = useState('');
    const toastRef = useRef<ToastRef>(null);

    // Entrance animation
    const fadeAnim = React.useRef(new Animated.Value(0)).current;
    const slideAnim = React.useRef(new Animated.Value(30)).current;

    React.useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
        ]).start();
    }, []);

    const handlePreview = async () => {
        if (!sugarEnabled && !bpEnabled && !weightEnabled && !eyeEnabled) {
            Alert.alert("Selection Required", "Please select at least one data type.");
            return;
        }

        setLoading(true);
        try {
            const user = getAuth().currentUser;
            if (!user) throw new Error("User not authenticated");

            // Fetch user name
            let userName = user.displayName || user.email?.split('@')[0] || 'User';
            try {
                const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, user.uid));
                const userData = userDoc.data();
                if (userDoc.exists() && userData?.displayName) {
                    userName = userData.displayName;
                }
            } catch (e) {
                console.log("Could not fetch user name for preview");
            }

            const q = query(
                collection(db, COLLECTIONS.RECORDS),
                where('userId', '==', user.uid),
                where('timestamp', '>=', Timestamp.fromDate(startDate)),
                where('timestamp', '<=', Timestamp.fromDate(moment(endDate).endOf('day').toDate())),
                orderBy('timestamp', 'desc')
            );

            const querySnapshot = await getDocs(q);
            const records: any[] = [];
            querySnapshot.forEach((doc: any) => records.push({ ...doc.data() }));

            if (records.length === 0) {
                Alert.alert("No Data", "No records found for the selected date range.");
                setLoading(false);
                return;
            }

            const htmlContent = generateHTML(userName, startDate, endDate, records, {
                sugar: sugarEnabled,
                bp: bpEnabled,
                weight: weightEnabled,
                eye: eyeEnabled
            });

            setPreviewHTML(htmlContent);
            setPreviewVisible(true);
        } catch (error: any) {
            Alert.alert("Error", error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleExportCSV = async () => {
        setLoading(true);
        try {
            const user = getAuth().currentUser;
            if (!user) return;

            const q = query(
                collection(db, COLLECTIONS.RECORDS),
                where('userId', '==', user.uid),
                where('timestamp', '>=', Timestamp.fromDate(startDate)),
                where('timestamp', '<=', Timestamp.fromDate(moment(endDate).endOf('day').toDate())),
                orderBy('timestamp', 'desc')
            );

            const querySnapshot = await getDocs(q);
            let csvContent = "Date,Activity,Value,Details\n";

            querySnapshot.forEach((doc: any) => {
                const r = doc.data();
                const date = moment(r.timestamp?.seconds ? r.timestamp.seconds * 1000 : r.timestamp).format('YYYY-MM-DD HH:mm');
                let type = r.type;
                let val = "-";
                let det = "-";

                if (r.type === 'glucose' || r.glucoseValue != null) {
                    type = "Glucose";
                    val = `${r.glucoseValue} mg/dL`;
                    det = r.mealStatus || "";
                } else if (r.type === 'bloodPressure') {
                    type = "BP";
                    val = `${r.systolic}/${r.diastolic}`;
                    det = `Pulse: ${r.pulse}`;
                } else if (r.type === 'weight') {
                    type = "Weight";
                    val = `${r.weight} kg`;
                }

                csvContent += `${date},${type},${val},${det}\n`;
            });

            await Share.open({
                title: "Health Data Export",
                message: csvContent, // Fallback for some apps
                url: `data:text/csv;base64,${moment().format('X')}`, // Dummy for some bridges
                type: 'text/csv',
            });

            toastRef.current?.show("Data exported successfully", "success");
        } catch (error: any) {
            if (error.message?.includes('User did not share')) return;
            Alert.alert("Export Error", "There was a problem exporting the CSV file.");
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateReport = async () => {
        if (!sugarEnabled && !bpEnabled && !weightEnabled && !eyeEnabled) {
            Alert.alert("Selection Required", "Please select data type.");
            return;
        }

        const currentSelectionId = `${startDate.toISOString()}_${endDate.toISOString()}_${sugarEnabled}_${bpEnabled}_${weightEnabled}_${eyeEnabled}`;
        if (lastGeneratedId === currentSelectionId) {
            Alert.alert("Already Downloaded", "You have already downloaded this report. Please check your files.");
            return;
        }

        setLoading(true);
        try {
            // Android Permission Check for Storage
            if (Platform.OS === 'android') {
                const granted = await PermissionsAndroid.request(
                    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE
                );
            }

            const user = getAuth().currentUser;
            if (!user) throw new Error("User not authenticated");

            const q = query(
                collection(db, COLLECTIONS.RECORDS),
                where('userId', '==', user.uid),
                where('timestamp', '>=', Timestamp.fromDate(startDate)),
                where('timestamp', '<=', Timestamp.fromDate(moment(endDate).endOf('day').toDate())),
                orderBy('timestamp', 'desc')
            );

            // Fetch user name
            let userName = user.displayName || user.email?.split('@')[0] || 'User';
            try {
                const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, user.uid));
                const userData = userDoc.data();
                if (userDoc.exists() && userData?.displayName) {
                    userName = userData.displayName;
                }
            } catch (e) {
                console.log("Could not fetch user name from firestore");
            }

            const querySnapshot = await getDocs(q);
            const records: any[] = [];
            querySnapshot.forEach((doc: any) => {
                records.push({ id: doc.id, ...doc.data() });
            });

            if (records.length === 0) {
                Alert.alert("No Data", "No health data found for the selected dates.");
                setLoading(false);
                return;
            }

            const htmlContent = generateHTML(userName, startDate, endDate, records, {
                sugar: sugarEnabled,
                bp: bpEnabled,
                weight: weightEnabled,
                eye: eyeEnabled
            });

            const options = {
                html: htmlContent,
                fileName: `HealthReport_${moment().format('X')}`,
                base64: true,
            };

            const results = await generatePDF(options);

            if (results.filePath) {
                console.log("PDF Created at:", results.filePath);
                setLastGeneratedId(currentSelectionId);
                setGeneratedPath(results.filePath);
                
                // Open system print/save dialog (like SalarySlipScreen)
                try {
                    await RNPrint.print({ filePath: results.filePath });
                } catch (e) {
                    console.log("Print cancelled or failed");
                }
                
                // Also offer Share so user can save to Downloads folder
                try {
                    await Share.open({
                        url: `file://${results.filePath}`,
                        type: 'application/pdf',
                        title: 'Save Health Report',
                    });
                } catch (e) {
                    console.log("Share dismissed");
                }
                
                toastRef.current?.show("Report saved successfully!", "success");
            }
        } catch (error: any) {
            console.error("PDF Final Error:", error);
            Alert.alert("Error", "There was an error generating the PDF report.");
        } finally {
            setLoading(false);
        }
    };

    const generateHTML = (userName: string, start: Date, end: Date, records: any[], filters: any) => {
        const getRecordsByType = (type: string) => {
            return records.filter(r => {
                if (type === 'sugar' && (r.type === 'glucose' || (r.type === 'unified' && r.glucoseValue != null)) && filters.sugar) return true;
                if (type === 'bp' && r.type === 'bloodPressure' && filters.bp) return true;
                if (type === 'weight' && r.type === 'weight' && filters.weight) return true;
                if (type === 'eye' && r.type === 'eyeCare' && filters.eye) return true;
                return false;
            }).sort((a, b) => {
                const dateA = a.timestamp?.seconds ? a.timestamp.seconds * 1000 : a.timestamp;
                const dateB = b.timestamp?.seconds ? b.timestamp.seconds * 1000 : b.timestamp;
                return dateB - dateA;
            });
        };

        const renderTableRows = (items: any[], type: string) => {
            return items.map(r => {
                const date = moment(r.timestamp?.seconds ? r.timestamp.seconds * 1000 : r.timestamp).format('DD MMM, hh:mm A');
                let value = '';
                let details = '';

                if (type === 'sugar') {
                    value = `${r.glucoseValue ?? '-'} mg/dL`;
                    details = r.mealStatus ? (r.mealStatus === 'after' ? 'After Meal' : 'Before Meal') : '-';
                } else if (type === 'bp') {
                    value = `<span style="font-size: 16px;">${r.systolic} / ${r.diastolic}</span> <span style="font-weight: normal; font-size: 11px; color: #666;">mmHg</span>`;
                    details = `Pulse: <b>${r.pulse || '-'}</b>`;
                } else if (type === 'weight') {
                    value = `${r.weight} kg`;
                    details = '-';
                } else if (type === 'eye') {
                    value = 'Checkup';
                    details = r.medications ? `Med: ${r.medications}` : (r.eyeNotes || '-');
                }

                return `
                    <tr>
                        <td width="30%">${date}</td>
                        <td width="30%" class="value-cell">${value}</td>
                        <td width="40%">${details}</td>
                    </tr>
                `;
            }).join('');
        };

        const sugarData = getRecordsByType('sugar');
        const bpData = getRecordsByType('bp');
        const weightData = getRecordsByType('weight');
        const eyeData = getRecordsByType('eye');

        const sugarSection = sugarData.length > 0 ? `
            <div class="section">
                <div class="section-header sugar-bg">Blood Sugar Records</div>
                <table>
                    <thead><tr><th>Date</th><th>Value</th><th>Status</th></tr></thead>
                    <tbody>${renderTableRows(sugarData, 'sugar')}</tbody>
                </table>
            </div>
        ` : '';

        const bpSection = bpData.length > 0 ? `
            <div class="section">
                <div class="section-header bp-bg">Blood Pressure Records</div>
                <table>
                    <thead><tr><th>Date</th><th>Reading</th><th>Pulse</th></tr></thead>
                    <tbody>${renderTableRows(bpData, 'bp')}</tbody>
                </table>
            </div>
        ` : '';

        const weightSection = weightData.length > 0 ? `
            <div class="section">
                <div class="section-header weight-bg">Body Weight Records</div>
                <table>
                    <thead><tr><th>Date</th><th>Weight</th><th>Notes</th></tr></thead>
                    <tbody>${renderTableRows(weightData, 'weight')}</tbody>
                </table>
            </div>
        ` : '';

        const eyeSection = eyeData.length > 0 ? `
            <div class="section">
                <div class="section-header eye-bg">Eye Care Records</div>
                <table>
                    <thead><tr><th>Date</th><th>Type</th><th>Medications/Notes</th></tr></thead>
                    <tbody>${renderTableRows(eyeData, 'eye')}</tbody>
                </table>
            </div>
        ` : '';

        return `
            <html>
            <head>
                <style>
                    body { font-family: 'Helvetica', 'Arial', sans-serif; padding: 40px; color: #333; line-height: 1.4; background-color: #fff; position: relative; min-height: 900px; padding-bottom: 80px; }
                    .header { text-align: center; margin-bottom: 30px; padding: 20px; border: 1px solid #eee; border-radius: 10px; }
                    .main-title { font-size: 24px; font-weight: bold; color: #000; margin-bottom: 5px; }
                    .sub-title { font-size: 14px; color: #666; }
                    
                    .section { margin-bottom: 30px; break-inside: avoid; }
                    .section-header { 
                        padding: 10px 15px; 
                        font-size: 16px; 
                        font-weight: bold; 
                        color: #fff; 
                        border-radius: 6px 6px 0 0;
                        text-transform: uppercase;
                        letter-spacing: 1px;
                    }
                    .sugar-bg { background-color: #E91E63; }
                    .bp-bg { background-color: #455A64; }
                    .weight-bg { background-color: #4CAF50; }
                    .eye-bg { background-color: #9C27B0; }
                    
                    table { width: 100%; border-collapse: collapse; margin-top: 0; box-shadow: 0 2px 5px rgba(0,0,0,0.05); }
                    th { text-align: left; background-color: #fcfcfc; border: 1px solid #eee; padding: 10px; font-size: 11px; color: #888; text-transform: uppercase; }
                    td { padding: 12px 10px; border: 1px solid #eee; font-size: 13px; }
                    .value-cell { font-weight: bold; color: #000; font-size: 14px; }
                    tr:nth-child(even) { background-color: #fafafa; }
                    
                    .footer { position: absolute; bottom: 20px; left: 40px; right: 40px; text-align: center; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 20px; }
                    .report-info { margin-bottom: 20px; font-size: 13px; display: flex; justify-content: space-between; font-weight: 500; }
                </style>
            </head>
            <body>
                <div class="header">
                    <div class="main-title">Health Analysis Report</div>
                    <div class="sub-title">Personalized Health Metrics Summary</div>
                </div>

                <div class="report-info">
                    <span>Name: <b>${userName}</b></span>
                    <span style="float: right;">Date: <b>${moment(start).format('DD MMM')} - ${moment(end).format('DD MMM YYYY')}</b></span>
                </div>

                ${sugarSection}
                ${bpSection}
                ${weightSection}
                ${eyeSection}

                <div class="footer">
                    This document is a digital record generated by the <b>MyHealth App</b>.<br/>
                    <span style="font-size: 9px; color: #BBB; margin-top: 5px; display: block;">Powered by Asper InfoTech Private Limited</span>
                </div>
            </body>
            </html>
        `;
    };

    const SelectionCard = ({ title, status, setStatus, icon: Icon, color }: any) => (
        <TouchableOpacity
            style={[styles.selectionCard, status && { borderColor: color + '40', backgroundColor: color + '08' }]}
            onPress={() => setStatus(!status)}
            activeOpacity={0.7}
        >
            <View style={styles.cardLeft}>
                <View style={[styles.iconBox, { backgroundColor: color + (status ? '25' : '10') }]}>
                    <Icon size={20} color={status ? color : '#999'} />
                </View>
                <Text style={[styles.cardTitle, status && { color: colors.text.primary }]}>{title}</Text>
            </View>
            {status ? <CheckCircle2 size={24} color={color} fill={color + '20'} /> : <Circle size={24} color="#D1D1D1" />}
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                    <ChevronLeft size={24} color={colors.text.primary} />
                </TouchableOpacity>
                <View>
                    <Text style={styles.headerTitle}>Export Report</Text>
                    <Text style={styles.headerSubtitle}>Download your health records</Text>
                </View>
            </View>

            <Animated.ScrollView
                contentContainerStyle={styles.scrollContent}
                style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
            >
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>SELECT DATA TYPES</Text>
                    <View style={styles.grid}>
                        <SelectionCard title="Blood Sugar" status={sugarEnabled} setStatus={setSugarEnabled} icon={FileDown} color={colors.accent.blood} />
                        <SelectionCard title="Blood Pressure" status={bpEnabled} setStatus={setBpEnabled} icon={Clock} color={colors.accent.blood} />
                        <SelectionCard title="Body Weight" status={weightEnabled} setStatus={setWeightEnabled} icon={FileDown} color={colors.success} />
                        <SelectionCard title="Eye Care" status={eyeEnabled} setStatus={setEyeEnabled} icon={FileDown} color={colors.secondary} />
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>DATE RANGE</Text>
                    <View style={styles.dateContainer}>
                        <TouchableOpacity style={styles.dateBox} onPress={() => setShowStartPicker(true)}>
                            <CalendarIcon size={18} color={colors.primary} />
                            <View style={{ marginLeft: 10 }}>
                                <Text style={styles.dateLabel}>From</Text>
                                <Text style={styles.dateValue}>{moment(startDate).format('DD MMM YYYY')}</Text>
                            </View>
                        </TouchableOpacity>

                        <View style={styles.dateArrow}>
                            <ChevronLeft size={16} color="#999" style={{ transform: [{ rotate: '180deg' }] }} />
                        </View>

                        <TouchableOpacity style={styles.dateBox} onPress={() => setShowEndPicker(true)}>
                            <CalendarIcon size={18} color={colors.primary} />
                            <View style={{ marginLeft: 10 }}>
                                <Text style={styles.dateLabel}>To</Text>
                                <Text style={styles.dateValue}>{moment(endDate).format('DD MMM YYYY')}</Text>
                            </View>
                        </TouchableOpacity>
                    </View>
                </View>

                {showStartPicker && (
                    <DateTimePicker
                        value={startDate}
                        mode="date"
                        display="default"
                        onChange={(e, date) => {
                            setShowStartPicker(false);
                            if (date) setStartDate(date);
                        }}
                    />
                )}
                {showEndPicker && (
                    <DateTimePicker
                        value={endDate}
                        mode="date"
                        display="default"
                        maximumDate={new Date()}
                        onChange={(e, date) => {
                            setShowEndPicker(false);
                            if (date) setEndDate(date);
                        }}
                    />
                )}

                <View style={[styles.actionGrid, { flexDirection: 'column', gap: 12 }]}>
                    <TouchableOpacity
                        style={[styles.previewBtn]}
                        onPress={handlePreview}
                        disabled={loading}
                    >
                        <Eye size={20} color={colors.primary} />
                        <Text style={styles.previewBtnText}>Preview Report</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.downloadBtn, loading && styles.btnDisabled]}
                        onPress={handleGenerateReport}
                        disabled={loading}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : (
                            <>
                                <FileDown size={20} color="#fff" />
                                <Text style={styles.downloadBtnText}>Download PDF Report</Text>
                            </>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.csvBtn]}
                        onPress={handleExportCSV}
                        disabled={loading}
                    >
                        <FileDown size={20} color={colors.success} />
                        <Text style={styles.csvBtnText}>Export as CSV</Text>
                    </TouchableOpacity>
                </View>


            </Animated.ScrollView>

            <Modal visible={previewVisible} animationType="slide" presentationStyle="pageSheet">
                <SafeAreaView style={{ flex: 1 }}>
                    <View style={styles.modalHeader}>
                        <View>
                            <Text style={styles.modalTitle}>Report Preview</Text>
                            <Text style={styles.modalSub}>{moment(startDate).format('DD MMM')} - {moment(endDate).format('DD MMM')}</Text>
                        </View>
                        <TouchableOpacity onPress={() => setPreviewVisible(false)} style={styles.closeBtn}>
                            <X size={24} color={colors.text.primary} />
                        </TouchableOpacity>
                    </View>
                    <WebView
                        originWhitelist={['*']}
                        source={{ html: previewHTML }}
                        style={{ flex: 1 }}
                        scalesPageToFit={true}
                    />
                    <View style={styles.modalFooter}>
                        <TouchableOpacity style={styles.downloadBtn} onPress={() => {
                            setPreviewVisible(false);
                            handleGenerateReport();
                        }}>
                            <FileDown size={20} color="#fff" />
                            <Text style={styles.downloadBtnText}>Download Final PDF</Text>
                        </TouchableOpacity>
                    </View>
                </SafeAreaView>
            </Modal>

            <Modal visible={successVisible} transparent={true} animationType="fade">
                <View style={styles.successOverlay}>
                    <Animated.View style={styles.successContent}>
                        <View style={styles.successIconBox}>
                            <CheckCircle2 size={50} color={colors.success} fill={colors.success + '20'} />
                        </View>
                        <Text style={styles.successTitle}>Download Complete!</Text>
                        <Text style={styles.successSub}>Your health report is ready to view. It has been saved to your device.</Text>

                        <View style={styles.successActions}>
                            <TouchableOpacity style={styles.scViewBtn} onPress={async () => {
                                try {
                                    await FileViewer.open(generatedPath);
                                } catch (e) {
                                    await Share.open({
                                        url: `file://${generatedPath}`,
                                        type: 'application/pdf',
                                    });
                                }
                            }}>
                                <Eye size={18} color="#fff" />
                                <Text style={styles.scViewBtnText}>Open Report</Text>
                            </TouchableOpacity>

                            <TouchableOpacity style={[styles.scViewBtn, { backgroundColor: colors.success }]} onPress={async () => {
                                try {
                                    await Share.open({
                                        url: `file://${generatedPath}`,
                                        type: 'application/pdf',
                                        saveToFiles: true,
                                        title: "Save Report"
                                    });
                                } catch (e) {
                                    console.log("Share cancelled");
                                }
                            }}>
                                <FileDown size={18} color="#fff" />
                                <Text style={styles.scViewBtnText}>Save or Share</Text>
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.scDoneBtn} onPress={() => setSuccessVisible(false)}>
                                <Text style={styles.scDoneBtnText}>Done</Text>
                            </TouchableOpacity>
                        </View>
                    </Animated.View>
                </View>
            </Modal>

            <Toast ref={toastRef} />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.m,
        paddingVertical: spacing.l,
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
    headerTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: colors.text.primary,
    },
    headerSubtitle: {
        fontSize: 13,
        color: colors.text.secondary,
        fontWeight: '600',
    },
    scrollContent: {
        padding: spacing.m,
        paddingBottom: 40,
    },
    section: {
        marginBottom: 24,
    },
    sectionLabel: {
        fontSize: 12,
        fontWeight: '800',
        color: colors.text.secondary,
        marginBottom: 12,
        letterSpacing: 1,
    },
    grid: {
        gap: 12,
    },
    selectionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: '#fff',
        borderRadius: 18,
        borderWidth: 1.5,
        borderColor: '#F0F0F0',
    },
    cardLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#999',
    },
    dateContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.background,
        borderRadius: 20,
        padding: 6,
    },
    dateBox: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    dateArrow: {
        paddingHorizontal: 8,
    },
    dateLabel: {
        fontSize: 11,
        color: colors.text.secondary,
        fontWeight: '600',
        marginBottom: 2,
    },
    dateValue: {
        fontSize: 13,
        fontWeight: '700',
        color: colors.text.primary,
    },
    downloadBtn: {
        backgroundColor: colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 20,
        gap: 12,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    actionGrid: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 10,
    },
    previewBtn: {
        backgroundColor: colors.primary + '15',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 20,
        gap: 10,
        borderWidth: 1.5,
        borderColor: colors.primary + '30',
    },
    previewBtnText: {
        color: colors.primary,
        fontSize: 15,
        fontWeight: '800',
    },
    csvBtn: {
        backgroundColor: colors.success + '15',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 20,
        gap: 10,
        borderWidth: 1.5,
        borderColor: colors.success + '30',
        marginTop: 4,
    },
    csvBtnText: {
        color: colors.success,
        fontSize: 14,
        fontWeight: '700',
    },
    btnDisabled: {
        opacity: 0.6,
    },
    downloadBtnText: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '800',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: colors.borderColor,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: colors.text.primary,
    },
    modalSub: {
        fontSize: 12,
        color: colors.text.secondary,
        fontWeight: '600',
    },
    closeBtn: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalFooter: {
        padding: 20,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: colors.borderColor,
    },
    tipCard: {
        backgroundColor: colors.primary + '08',
        padding: 16,
        borderRadius: 18,
        marginTop: 30,
        borderLeftWidth: 4,
        borderLeftColor: colors.primary,
    },
    tipTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: colors.primary,
        marginBottom: 4,
    },
    tipText: {
        fontSize: 13,
        color: colors.text.secondary,
        lineHeight: 18,
        fontWeight: '500',
    },
    successOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    successContent: {
        width: '100%',
        backgroundColor: '#fff',
        borderRadius: 30,
        padding: 30,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },
    successIconBox: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: colors.success + '10',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    successTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: colors.text.primary,
        marginBottom: 10,
    },
    successSub: {
        fontSize: 14,
        color: colors.text.secondary,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 30,
    },
    successActions: {
        width: '100%',
        gap: 12,
    },
    scViewBtn: {
        backgroundColor: colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 18,
        gap: 10,
    },
    scViewBtnText: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '800',
    },
    scDoneBtn: {
        padding: 16,
        alignItems: 'center',
    },
    scDoneBtnText: {
        color: colors.text.secondary,
        fontSize: 15,
        fontWeight: '700',
    }
});

export default DownloadReportScreen;
