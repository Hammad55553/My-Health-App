import {
    getFirestore,
    collection,
    addDoc,
    serverTimestamp,
    query,
    where,
    orderBy,
    limit,
    onSnapshot,
    doc,
    getDoc,
    setDoc,
    updateDoc,
    deleteDoc,
} from '@react-native-firebase/firestore';
import { getAuth } from '@react-native-firebase/auth';

export const db = getFirestore();
const auth = getAuth();

export const COLLECTIONS = {
    RECORDS: 'records',
    USERS: 'users',
    REMINDERS: 'reminders',
};


export type MealStatus = 'fasting' | 'after_meal' | 'before_meal' | 'general';
export type RecordType = 'glucose' | 'insulin' | 'unified' | 'weight' | 'height' | 'bloodPressure' | 'eyeCare' | 'workout';

export interface HealthRecord {
    id?: string;
    userId: string;
    type: RecordType;

    // Glucose data
    glucoseValue?: number | null;
    mealStatus?: MealStatus | null;

    // Insulin data
    insulinUnits?: number | null;
    insulinType?: string | null;

    // Body Metrics
    weight?: number | null; // kg
    height?: number | null; // cm

    // Blood Pressure
    systolic?: number | null;
    diastolic?: number | null;
    pulse?: number | null;

    // Eye Care
    nextCheckupDate?: any;
    eyeNotes?: string;
    medications?: {
        name: string;
        frequency: string;
    }[];

    // Workout
    workoutType?: string;
    durationMinutes?: number;
    caloriesBurned?: number;
    intensity?: 'low' | 'medium' | 'high';

    // Legacy support/Common
    value?: number | null;

    timestamp: any;
    createdAt: any;
    location?: string | null;
}

export const addHealthRecord = async (record: Omit<HealthRecord, 'userId' | 'createdAt'>) => {
    const user = auth.currentUser;
    if (!user) throw new Error('User not authenticated');

    // Remove undefined values because Firestore doesn't support them
    const cleanRecord = Object.fromEntries(
        Object.entries(record).filter(([_, v]) => v !== undefined)
    );

    return addDoc(collection(db, COLLECTIONS.RECORDS), {
        ...cleanRecord,
        userId: user.uid,
        createdAt: serverTimestamp(),
    });
};

export const getRecentRecordsQuery = (limitCount = 10) => {
    const user = auth.currentUser;
    if (!user) return null;

    return query(
        collection(db, COLLECTIONS.RECORDS),
        where('userId', '==', user.uid),
        orderBy('timestamp', 'desc'),
        limit(limitCount)
    );
};
export const getAllRecordsQuery = () => {
    const user = auth.currentUser;
    if (!user) return null;

    return query(
        collection(db, COLLECTIONS.RECORDS),
        where('userId', '==', user.uid),
        orderBy('timestamp', 'desc')
    );
};

export const getHealthRecords = async () => {
    const user = auth.currentUser;
    if (!user) throw new Error('User not authenticated');

    const { getDocs } = await import('@react-native-firebase/firestore');

    const q = query(
        collection(db, COLLECTIONS.RECORDS),
        where('userId', '==', user.uid),
        orderBy('timestamp', 'desc')
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc: any) => ({ id: doc.id, ...doc.data() }));
};

export const deleteHealthRecord = async (recordId: string) => {
    const { doc, deleteDoc } = await import('@react-native-firebase/firestore');
    return deleteDoc(doc(db, COLLECTIONS.RECORDS, recordId));
};

export const updateHealthRecord = async (recordId: string, record: Partial<HealthRecord>) => {
    const { doc, updateDoc } = await import('@react-native-firebase/firestore');

    // Remove undefined values
    const cleanRecord = Object.fromEntries(
        Object.entries(record).filter(([_, v]) => v !== undefined)
    );

    return updateDoc(doc(db, COLLECTIONS.RECORDS, recordId), {
        ...cleanRecord,
    });
};

export const getUserProfile = (userId: string) => {
    return doc(db, COLLECTIONS.USERS, userId);
};

export const updateUserProfile = async (displayName: string, photoURL?: string) => {
    const user = auth.currentUser;
    if (!user) throw new Error('User not authenticated');

    const data: any = {
        displayName,
        email: user.email,
        updatedAt: serverTimestamp(),
    };

    if (photoURL) {
        data.photoURL = photoURL;
    }

    return setDoc(doc(db, COLLECTIONS.USERS, user.uid), data, { merge: true });
};
