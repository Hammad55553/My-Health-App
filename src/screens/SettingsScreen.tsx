import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    TouchableOpacity,
    Switch,
    ScrollView,
} from 'react-native';
import { colors, spacing } from '../theme';
import { Bell, User, Shield, Info, LogOut, MessageSquare, Edit2, Save } from 'lucide-react-native';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { getAuth, signOut } from '@react-native-firebase/auth';
import { onSnapshot } from '@react-native-firebase/firestore';
import { getUserProfile, updateUserProfile } from '../services/healthService';
import Toast from '../components/Toast';
import { TextInput } from 'react-native-gesture-handler';
import { TextInput as RNTextInput } from 'react-native';

const SettingsScreen = () => {
    const auth = getAuth();
    const [reminders, setReminders] = useState(true);
    const [name, setName] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(false);
    const toastRef = React.useRef<any>(null);

    React.useEffect(() => {
        const user = auth.currentUser;
        if (!user) return;

        const unsubscribe = onSnapshot(getUserProfile(user.uid), doc => {
            if (doc.exists()) {
                const data = doc.data();
                setName(data?.displayName || '');
            }
        });

        return () => unsubscribe();
    }, []);

    const handleSaveProfile = async () => {
        if (!name.trim()) return;
        setLoading(true);
        try {
            await updateUserProfile(name.trim());
            setIsEditing(false);
            toastRef.current?.show('Profile updated successfully!', 'success');
        } catch (error: any) {
            toastRef.current?.show(error.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    const SettingItem = ({ icon: Icon, title, subtitle, onValueChange, value, type }: any) => (
        <View style={styles.item}>
            <View style={styles.itemLeft}>
                <View style={styles.iconBox}>
                    <Icon size={20} color={colors.primary} />
                </View>
                <View>
                    <Text style={styles.itemTitle}>{title}</Text>
                    {subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
                </View>
            </View>
            {type === 'switch' ? (
                <Switch
                    value={value}
                    onValueChange={onValueChange}
                    trackColor={{ false: colors.border, true: colors.primary }}
                />
            ) : (
                <Info size={18} color={colors.text.secondary} />
            )}
        </View>
    );



    const handleTestNotification = async () => {
        // Create a channel
        const channelId = await notifee.createChannel({
            id: 'test_channel',
            name: 'Test Channel',
            importance: AndroidImportance.HIGH,
        });

        // Display a notification immediately for testing
        await notifee.displayNotification({
            title: 'Test Notification 🔔',
            body: 'Aap ka notification system bilkul sahi kaam kr raha ha!',
            android: {
                channelId,
                importance: AndroidImportance.HIGH,
                pressAction: { id: 'default' },
            },
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView>
                <View style={styles.profileSection}>
                    <View style={styles.avatar}>
                        {name ? (
                            <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
                        ) : (
                            <User color={colors.primary} size={40} />
                        )}
                    </View>

                    {isEditing ? (
                        <View style={styles.editRow}>
                            <RNTextInput
                                style={styles.nameInput}
                                value={name}
                                onChangeText={setName}
                                placeholder="Enter your name"
                                autoFocus
                            />
                            <TouchableOpacity
                                style={[styles.saveActionBtn, loading && { opacity: 0.5 }]}
                                onPress={handleSaveProfile}
                                disabled={loading}
                            >
                                <Save size={18} color="#fff" />
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <View style={styles.nameRow}>
                            <Text style={styles.displayName}>{name || 'Add Name'}</Text>
                            <TouchableOpacity onPress={() => setIsEditing(true)}>
                                <Edit2 size={16} color={colors.primary} />
                            </TouchableOpacity>
                        </View>
                    )}
                    <Text style={styles.email}>{auth.currentUser?.email}</Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Preferences</Text>
                    <SettingItem
                        icon={Bell}
                        title="Daily Reminders"
                        subtitle="Get notified for insulin & tests"
                        type="switch"
                        value={reminders}
                        onValueChange={setReminders}
                    />
                    <SettingItem
                        icon={Shield}
                        title="Privacy Policy"
                    />
                    <SettingItem
                        icon={Info}
                        title="App Version"
                        subtitle="1.0.0"
                    />
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Testing</Text>
                    <TouchableOpacity onPress={handleTestNotification}>
                        <SettingItem
                            icon={MessageSquare}
                            title="Test Notification"
                            subtitle="Click to send a test notification"
                        />
                    </TouchableOpacity>
                </View>

                <TouchableOpacity
                    style={styles.logoutBtn}
                    onPress={() => signOut(auth)}
                >
                    <LogOut size={20} color={colors.danger} />
                    <Text style={styles.logoutText}>Logout</Text>
                </TouchableOpacity>
            </ScrollView>
            <Toast ref={toastRef} />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    profileSection: {
        alignItems: 'center',
        padding: spacing.xl,
        backgroundColor: colors.surface,
        marginBottom: spacing.m,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: colors.primary + '20',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.m,
    },
    avatarText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: colors.primary,
    },
    displayName: {
        fontSize: 22,
        fontWeight: '800',
        color: colors.text.primary,
        marginBottom: 2,
    },
    email: {
        fontSize: 14,
        color: colors.text.secondary,
        fontWeight: '500',
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 4,
    },
    editRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 10,
    },
    nameInput: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 10,
        paddingHorizontal: 15,
        paddingVertical: 8,
        fontSize: 16,
        color: colors.text.primary,
        backgroundColor: colors.background,
        minWidth: 200,
    },
    saveActionBtn: {
        backgroundColor: colors.primary,
        width: 38,
        height: 38,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    section: {
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.m,
        marginBottom: spacing.m,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.secondary,
        paddingVertical: spacing.m,
        textTransform: 'uppercase',
    },
    item: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: colors.background,
    },
    itemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.m,
    },
    iconBox: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.primary + '10',
        justifyContent: 'center',
        alignItems: 'center',
    },
    itemTitle: {
        fontSize: 16,
        color: colors.text.primary,
    },
    itemSubtitle: {
        fontSize: 12,
        color: colors.text.secondary,
    },
    logoutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.s,
        marginTop: spacing.xl,
        padding: spacing.m,
    },
    logoutText: {
        color: colors.danger,
        fontSize: 16,
        fontWeight: '600',
    }
});

export default SettingsScreen;
