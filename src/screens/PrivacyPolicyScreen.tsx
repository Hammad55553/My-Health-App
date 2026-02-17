import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    Dimensions
} from 'react-native';
import { colors, spacing } from '../theme';
import { ChevronLeft, ShieldCheck, Lock, Eye, Database, Globe, BellRing } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Stop, Rect, Circle } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

const PrivacyPolicyScreen = ({ navigation }: any) => {

    const PolicySection = ({ icon: Icon, title, content }: any) => (
        <View style={styles.section}>
            <View style={styles.sectionHeader}>
                <View style={styles.iconContainer}>
                    <Icon size={20} color={colors.primary} />
                </View>
                <Text style={styles.sectionTitle}>{title}</Text>
            </View>
            <Text style={styles.sectionContent}>{content}</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />

            {/* Premium Background Decoration */}
            <View style={styles.bgDecoration}>
                <Svg height={height * 0.4} width={width}>
                    <Defs>
                        <LinearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                            <Stop offset="0" stopColor={colors.primary} stopOpacity="0.08" />
                            <Stop offset="1" stopColor="#fff" stopOpacity="0" />
                        </LinearGradient>
                    </Defs>
                    <Rect x="0" y="0" width="100%" height="100%" fill="url(#grad)" />
                    <Circle cx={width * 0.9} cy={40} r={80} fill={colors.primary} fillOpacity={0.03} />
                </Svg>
            </View>

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <ChevronLeft size={24} color={colors.text.primary} />
                </TouchableOpacity>
                <View style={styles.titleContainer}>
                    <Text style={styles.headerTitle}>Privacy Policy</Text>
                    <Text style={styles.headerSubtitle}>Last updated: Feb 16, 2026</Text>
                </View>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.introCard}>
                    <ShieldCheck size={40} color={colors.primary} />
                    <Text style={styles.introTitle}>Your Data is Secure</Text>
                    <Text style={styles.introText}>
                        At MyHealth, we believe your health data is your most private asset.
                        We are committed to protecting your information with medical-grade security.
                    </Text>
                </View>

                <PolicySection
                    icon={Database}
                    title="Data Collection"
                    content="We collect your health metrics (glucose, insulin, body metrics) solely to provide you with insights and history tracking. We do not sell this data to third parties."
                />

                <PolicySection
                    icon={Lock}
                    title="Security Measures"
                    content="Your data is encrypted using industry-standard protocols. Only you can access your personal health records through your secure authentication."
                />

                <PolicySection
                    icon={Eye}
                    title="Transparency"
                    content="You have full control over your data. You can view, edit, or delete your health records at any time directly through the app dashboards."
                />

                <PolicySection
                    icon={Globe}
                    title="Cloud Sync"
                    content="To ensure you never lose your records, your data is synced with Firebase's secure cloud infrastructure, allowing you to access it from any authorized device."
                />

                <PolicySection
                    icon={BellRing}
                    title="Notifications"
                    content="We use your data to send personalized health reminders. You can opt-out of these notifications at any time in the settings."
                />

                <View style={styles.footer}>
                    <Text style={styles.footerText}>
                        By using MyHealth, you agree to our terms of service and this privacy policy.
                        If you have any questions, please contact support@myhealth.app
                    </Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    bgDecoration: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: -1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.m,
        paddingVertical: spacing.l,
        backgroundColor: 'transparent',
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    titleContainer: {
        marginLeft: 16,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: colors.text.primary,
        letterSpacing: -0.5,
    },
    headerSubtitle: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.text.secondary,
        marginTop: 2,
    },
    scrollContent: {
        padding: spacing.m,
        paddingBottom: 40,
    },
    introCard: {
        backgroundColor: colors.primary + '08',
        borderRadius: 24,
        padding: 24,
        alignItems: 'center',
        marginBottom: 30,
        borderWidth: 1,
        borderColor: colors.primary + '10',
    },
    introTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: colors.text.primary,
        marginTop: 15,
        marginBottom: 8,
    },
    introText: {
        fontSize: 14,
        color: colors.text.secondary,
        textAlign: 'center',
        lineHeight: 22,
        fontWeight: '500',
    },
    section: {
        marginBottom: 25,
        paddingHorizontal: 4,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    iconContainer: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: colors.primary + '15',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: colors.text.primary,
    },
    sectionContent: {
        paddingLeft: 48,
        fontSize: 14,
        color: colors.text.secondary,
        lineHeight: 22,
        fontWeight: '500',
    },
    footer: {
        marginTop: 20,
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        alignItems: 'center',
    },
    footerText: {
        fontSize: 12,
        color: '#999',
        textAlign: 'center',
        lineHeight: 18,
        fontWeight: '600',
    }
});

export default PrivacyPolicyScreen;
