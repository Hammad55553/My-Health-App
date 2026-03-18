import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    TouchableOpacity,
    Switch,
    ScrollView,
    Image,
    Animated,
    Dimensions,
    Alert,
    ActivityIndicator
} from 'react-native';
import { colors, spacing } from '../theme';
import { Bell, User, Shield, Info, LogOut, MessageSquare, Edit2, Save, ChevronRight, Smartphone, Star, FileDown } from 'lucide-react-native';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { getAuth, signOut } from '@react-native-firebase/auth';
import { onSnapshot } from '@react-native-firebase/firestore';
import { getUserProfile, updateUserProfile } from '../services/healthService';
import Toast from '../components/Toast';
import { TextInput as RNTextInput } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';

const { width } = Dimensions.get('window');

const SettingsScreen = ({ navigation }: any) => {
    const auth = getAuth();
    const [reminders, setReminders] = useState(true);
    const [name, setName] = useState('');
    const [photoURL, setPhotoURL] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(false);
    const toastRef = React.useRef<any>(null);

    // Animations
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;

    useEffect(() => {
        const user = auth.currentUser;
        if (!user) return;

        const unsubscribe = onSnapshot(getUserProfile(user.uid), doc => {
            if (doc.exists()) {
                const data = doc.data();
                setName(data?.displayName || '');
                setPhotoURL(data?.photoURL || '');
            }
        });

        // Start Entrance Animation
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

        return () => unsubscribe();
    }, []);

    const handleSaveProfile = async () => {
        if (!name.trim()) return;
        setLoading(true);
        try {
            await updateUserProfile(name.trim(), photoURL.trim());
            setIsEditing(false);
            toastRef.current?.show('Profile updated successfully!', 'success');
        } catch (error: any) {
            toastRef.current?.show(error.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleTestNotification = async () => {
        const channelId = await notifee.createChannel({
            id: 'test_channel',
            name: 'Test Channel',
            importance: AndroidImportance.HIGH,
        });

        toastRef.current?.show('Notification scheduled in 5 seconds. Close the app to test!', 'info');

        setTimeout(async () => {
            await notifee.displayNotification({
                title: 'Test Notification 🔔',
                body: 'Ye notification background check ke liye ha!',
                android: {
                    channelId,
                    importance: AndroidImportance.HIGH,
                    pressAction: { id: 'default' },
                },
            });
        }, 5000);
    };

    const handleLogout = () => {
        Alert.alert(
            "Logout",
            "Are you sure you want to logout?",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Logout", style: "destructive", onPress: () => signOut(auth) }
            ]
        );
    };

    const SettingItem = ({ icon: Icon, title, subtitle, onValueChange, value, type, onPress, color = colors.primary }: any) => (
        <TouchableOpacity
            style={styles.itemContainer}
            onPress={onPress}
            activeOpacity={type === 'switch' ? 1 : 0.7}
            disabled={type === 'switch' && !onPress}
        >
            <View style={styles.itemLeft}>
                <View style={[styles.iconBox, { backgroundColor: color + '15' }]}>
                    <Icon size={20} color={color} />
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
                    trackColor={{ false: '#E0E0E0', true: colors.primary }}
                    thumbColor={'#fff'}
                    ios_backgroundColor="#E0E0E0"
                />
            ) : (
                <View style={styles.itemRight}>
                    {value && <Text style={styles.itemValue}>{value}</Text>}
                    <ChevronRight size={18} color="#C4C4C4" />
                </View>
            )}
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 130, paddingTop: 20 }}>

                {/* Profile Section */}
                <Animated.View style={[styles.profileCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                    {/* Decorative Gradient Background */}
                    <View style={styles.cardBg}>
                        <Svg height="100%" width="100%">
                            <Defs>
                                <LinearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                                    <Stop offset="0" stopColor={colors.primary} stopOpacity="0.05" />
                                    <Stop offset="1" stopColor="#fff" stopOpacity="0" />
                                </LinearGradient>
                            </Defs>
                            <Rect x="0" y="0" width="100%" height="100%" fill="url(#grad)" />
                        </Svg>
                    </View>

                    <View style={styles.avatarContainer}>
                        <View style={styles.avatarWrapper}>
                            {photoURL ? (
                                <Image source={{ uri: photoURL }} style={styles.avatarImage} />
                            ) : name ? (
                                <View style={styles.avatarPlaceholder}>
                                    <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
                                </View>
                            ) : (
                                <View style={styles.avatarPlaceholder}>
                                    <User color={colors.primary} size={32} />
                                </View>
                            )}
                            {!isEditing && (
                                <TouchableOpacity style={styles.editBadge} onPress={() => setIsEditing(true)}>
                                    <Edit2 size={12} color="#fff" />
                                </TouchableOpacity>
                            )}
                        </View>

                        <View style={styles.userInfo}>
                            {isEditing ? (
                                <View style={styles.editForm}>
                                    <RNTextInput
                                        style={styles.input}
                                        value={name}
                                        onChangeText={setName}
                                        placeholder="Full Name"
                                        placeholderTextColor="#999"
                                    />
                                    <RNTextInput
                                        style={styles.input}
                                        value={photoURL}
                                        onChangeText={setPhotoURL}
                                        placeholder="Profile Photo URL"
                                        placeholderTextColor="#999"
                                    />
                                    <View style={styles.editActions}>
                                        <TouchableOpacity
                                            style={[styles.actionBtn, styles.cancelBtn]}
                                            onPress={() => setIsEditing(false)}
                                        >
                                            <Text style={styles.cancelBtnText}>Cancel</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.actionBtn, styles.saveBtn]}
                                            onPress={handleSaveProfile}
                                            disabled={loading}
                                        >
                                            {loading ? <ActivityIcon color="#fff" size={14} /> : <Save size={14} color="#fff" />}
                                            <Text style={styles.saveBtnText}>Save</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ) : (
                                <>
                                    <Text style={styles.userName}>{name || 'Guest User'}</Text>
                                    <Text style={styles.userEmail}>{auth.currentUser?.email}</Text>
                                </>
                            )}
                        </View>
                    </View>
                </Animated.View>

                {/* Preferences Section */}
                <Animated.View style={[styles.sectionContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                    <Text style={styles.sectionHeader}>PREFERENCES</Text>
                    <View style={styles.sectionCard}>
                        <SettingItem
                            icon={Bell}
                            title="Notifications"
                            subtitle="Daily reminders & alerts"
                            type="switch"
                            value={reminders}
                            onValueChange={setReminders}
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon={Smartphone}
                            title="Appearance"
                            value="Light"
                            onPress={() => { }}
                        />
                    </View>
                </Animated.View>

                {/* Reports Section */}
                <Animated.View style={[styles.sectionContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                    <Text style={styles.sectionHeader}>REPORTS</Text>
                    <View style={styles.sectionCard}>
                        <SettingItem
                            icon={FileDown}
                            title="Download Health Report"
                            subtitle="Generate PDF of your readings"
                            color="#E91E63"
                            onPress={() => navigation.navigate('DownloadReport')}
                        />
                    </View>
                </Animated.View>

                {/* Support Section */}
                <Animated.View style={[styles.sectionContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                    <Text style={styles.sectionHeader}>SUPPORT</Text>
                    <View style={styles.sectionCard}>
                        <SettingItem
                            icon={Star}
                            title="Rate App"
                            color="#F57C00"
                            onPress={() => toastRef.current?.show('Thank you for rating!', 'success')}
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon={Shield}
                            title="Privacy Policy"
                            color="#388E3C"
                            onPress={() => navigation.navigate('PrivacyPolicy')}
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon={Info}
                            title="About"
                            value="v1.0.0"
                            color="#1976D2"
                            onPress={() => { }}
                        />
                    </View>
                </Animated.View>

                {/* Dev Tools (Test) */}
                <Animated.View style={[styles.sectionContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                    <Text style={styles.sectionHeader}>DEVELOPER</Text>
                    <View style={styles.sectionCard}>
                        <SettingItem
                            icon={MessageSquare}
                            title="Test Notification"
                            subtitle="Trigger a local notification"
                            onPress={handleTestNotification}
                            color="#7B1FA2"
                        />
                    </View>
                </Animated.View>

                {/* Logout Button */}
                <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
                    <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                        <LogOut size={18} color="#D32F2F" />
                        <Text style={styles.logoutButtonText}>Log Out</Text>
                    </TouchableOpacity>
                    <Text style={styles.versionText}>MyHealth App v1.0.0 (Build 2024)</Text>
                    <Text style={styles.companyText}>Developed by Asper InfoTech</Text>
                </Animated.View>

            </ScrollView>
            <Toast ref={toastRef} />
        </SafeAreaView>
    );
};

// Dummy component for loading to avoid import issues if Activity is not imported
const ActivityIcon = ({ size, color }: any) => <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: color }} />;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F7F8FA', // Slightly gray background for contrast
    },
    profileCard: {
        margin: spacing.m,
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: spacing.l,
        overflow: 'hidden',
        position: 'relative',
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    cardBg: {
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
    },
    avatarContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 20,
    },
    avatarWrapper: {
        position: 'relative',
    },
    avatarImage: {
        width: 70,
        height: 70,
        borderRadius: 35,
        borderWidth: 3,
        borderColor: '#fff',
    },
    avatarPlaceholder: {
        width: 70,
        height: 70,
        borderRadius: 35,
        marginBottom: 0,
        backgroundColor: colors.primary + '15',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 28,
        fontWeight: 'bold',
        color: colors.primary,
    },
    editBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: colors.primary,
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#fff',
    },
    userInfo: {
        flex: 1,
    },
    userName: {
        fontSize: 20,
        fontWeight: '800',
        color: colors.text.primary,
        marginBottom: 4,
    },
    userEmail: {
        fontSize: 14,
        color: colors.text.secondary,
        fontWeight: '500',
    },
    editForm: {
        gap: 10,
    },
    input: {
        backgroundColor: '#F5F5F5',
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 8,
        fontSize: 14,
        color: colors.text.primary,
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    editActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 4,
    },
    actionBtn: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    cancelBtn: {
        backgroundColor: '#F5F5F5',
    },
    saveBtn: {
        backgroundColor: colors.primary,
    },
    cancelBtnText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.text.secondary,
    },
    saveBtnText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#fff',
    },
    sectionContainer: {
        marginBottom: spacing.l,
        paddingHorizontal: spacing.m,
    },
    sectionHeader: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.text.secondary,
        marginBottom: 10,
        marginLeft: 4,
        letterSpacing: 0.5,
    },
    sectionCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        paddingHorizontal: spacing.m,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: colors.borderColor,
    },
    itemContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
    },
    itemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    iconBox: {
        width: 38,
        height: 38,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    itemTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text.primary,
    },
    itemSubtitle: {
        fontSize: 12,
        color: colors.text.secondary,
        marginTop: 2,
    },
    itemRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    itemValue: {
        fontSize: 14,
        color: colors.text.secondary,
        fontWeight: '500',
    },
    divider: {
        height: 1,
        backgroundColor: '#F5F5F5',
        marginLeft: 54, // align with text, skipping icon
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFEBEE',
        marginHorizontal: spacing.m,
        paddingVertical: 16,
        borderRadius: 20,
        gap: 10,
        marginBottom: spacing.l,
    },
    logoutButtonText: {
        color: '#D32F2F',
        fontWeight: '700',
        fontSize: 16,
    },
    versionText: {
        textAlign: 'center',
        fontSize: 12,
        color: '#999',
        marginBottom: 4,
    },
    companyText: {
        textAlign: 'center',
        fontSize: 13,
        fontWeight: 'bold',
        color: colors.primary,
        marginBottom: spacing.xl,
        letterSpacing: 0.5,
    }
});

export default SettingsScreen;
