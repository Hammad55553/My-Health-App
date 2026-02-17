import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
    StyleSheet,
    ScrollView,
    SafeAreaView,
    RefreshControl,
    Animated,
    Alert,
    StatusBar,
    View,
    Text,
    TouchableOpacity,
} from 'react-native';
import { getAuth } from '@react-native-firebase/auth';
import { onSnapshot } from '@react-native-firebase/firestore';
import { colors, spacing } from '../theme';
import { getAllRecordsQuery, HealthRecord, getUserProfile } from '../services/healthService';
import { Scale, FileText } from 'lucide-react-native';

// Components
import GreetingCard from '../components/dashboard/GreetingCard';
import HealthHubGrid from '../components/dashboard/HealthHubGrid';
import RecentLogs from '../components/dashboard/RecentLogs';
import InteractiveHealthChart from '../components/InteractiveHealthChart';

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

        // Use getAllRecordsQuery instead of getRecentRecordsQuery(10) to support chart filtering
        const q = getAllRecordsQuery();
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
                console.log('Records fetched:', data.length);
                setRecords(data);

                // Trigger animation when data loads
                Animated.parallel([
                    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
                    Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
                ]).start();
            }
        }, error => {
            console.error('Error fetching records:', error);
            Alert.alert('Data Error', 'Records fetch krne me masla ho raha ha. Indexing ki zaroorat ho sakti ha.');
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
    const lastWeight = records.find(r => r.weight !== undefined && r.type === 'weight');
    const lastBloodPressure = records
        .filter(r => r.type === 'bloodPressure' && r.systolic !== undefined && r.diastolic !== undefined)
        .sort((a, b) => {
            const timeA = a.timestamp?.seconds ? a.timestamp.seconds : new Date(a.timestamp).getTime() / 1000;
            const timeB = b.timestamp?.seconds ? b.timestamp.seconds : new Date(b.timestamp).getTime() / 1000;
            return timeB - timeA;
        })[0];

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
                }
            >
                <GreetingCard userData={userData} />

                <HealthHubGrid
                    lastGlucose={lastGlucose}
                    lastInsulin={lastInsulin}
                    lastWeight={lastWeight}
                    lastBloodPressure={lastBloodPressure}
                    navigation={navigation}
                />

                <InteractiveHealthChart records={records} />




                <RecentLogs
                    records={records}
                    navigation={navigation}
                    fadeAnim={fadeAnim}
                    slideAnim={slideAnim}
                />
            </ScrollView>
        </SafeAreaView >
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    scrollContent: {
        padding: spacing.m,
        paddingBottom: 130, // Extra padding for floating glass tab bar
    },
    quickActions: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: spacing.m,
    },
    actionButton: {
        backgroundColor: colors.primary,
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
    },
    actionButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
});

export default DashboardScreen;
