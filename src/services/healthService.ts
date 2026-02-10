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

const db = getFirestore();
const auth = getAuth();

export const COLLECTIONS = {
    RECORDS: 'records',
    USERS: 'users',
    REMINDERS: 'reminders',
};

export type MealStatus = 'fasting' | 'after_meal' | 'before_meal' | 'general';
export type RecordType = 'glucose' | 'insulin' | 'unified';

export interface HealthRecord {
    id?: string;
    userId: string;
    type: RecordType;

    // Glucose data
    glucoseValue?: number;
    mealStatus?: MealStatus;

    // Insulin data
    insulinUnits?: number;
    insulinType?: string;

    // Legacy support/Common
    value?: number;

    timestamp: any;
    createdAt: any;
    location?: string;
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

export const updateUserProfile = async (displayName: string) => {
    const user = auth.currentUser;
    if (!user) throw new Error('User not authenticated');

    return setDoc(doc(db, COLLECTIONS.USERS, user.uid), {
        displayName,
        email: user.email,
        updatedAt: serverTimestamp(),
    }, { merge: true });
};
