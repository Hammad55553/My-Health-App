import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { getAuth, onAuthStateChanged as onFirebaseAuthStateChanged, FirebaseAuthTypes } from '@react-native-firebase/auth';
import { LayoutDashboard, History, PlusCircle, Settings, User } from 'lucide-react-native';
import { requestUserPermission, notificationListener } from '../services/notificationService';


import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';
import HistoryScreen from '../screens/HistoryScreen';
import BodyMetricsScreen from '../screens/BodyMetricsScreen';
import BloodPressureScreen from '../screens/BloodPressureScreen';
import AddLogScreen from '../screens/AddLogScreen';
import SettingsScreen from '../screens/SettingsScreen';
import EyeCareScreen from '../screens/EyeCareScreen';
import WorkoutScreen from '../screens/WorkoutScreen';
import ComingSoonScreen from '../screens/ComingSoonScreen';
import PrivacyPolicyScreen from '../screens/PrivacyPolicyScreen';
import SplashScreen from '../screens/SplashScreen';
import DownloadReportScreen from '../screens/DownloadReportScreen';
import { colors } from '../theme';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

import { View, Platform, TouchableOpacity, Animated } from 'react-native';

// Glassmorphism Floating Dock Design
const GlassTabBar = ({ state, descriptors, navigation }: any) => {
    return (
        <View style={{
            position: 'absolute',
            bottom: 30,
            left: 20,
            right: 20,
            backgroundColor: 'rgba(255, 255, 255, 0.9)', // Glass effect base
            borderRadius: 35,
            height: 70,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-around',
            shadowColor: '#bde9faff',
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.1,
            shadowRadius: 20,
            elevation: 10,
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.5)', // Subtle border
        }}>
            {state.routes.map((route: any, index: any) => {
                const { options } = descriptors[route.key];
                const isFocused = state.index === index;

                const onPress = () => {
                    const event = navigation.emit({
                        type: 'tabPress',
                        target: route.key,
                        canPreventDefault: true,
                    });

                    if (!isFocused && !event.defaultPrevented) {
                        navigation.navigate(route.name);
                    }
                };

                // Determine Icon Component
                let IconComponent = LayoutDashboard; // Default
                if (route.name === 'History') IconComponent = History;
                else if (route.name === 'Settings') IconComponent = Settings;
                else if (route.name === 'AddLog') IconComponent = PlusCircle;

                // Animated Scale for Focus
                const scaleAnim = React.useRef(new Animated.Value(1)).current;

                React.useEffect(() => {
                    Animated.spring(scaleAnim, {
                        toValue: isFocused ? 1.2 : 1,
                        friction: 6,
                        tension: 80,
                        useNativeDriver: true,
                    }).start();
                }, [isFocused]);

                return (
                    <TouchableOpacity
                        key={index}
                        onPress={onPress}
                        activeOpacity={0.7}
                        style={{
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: 10,
                        }}
                    >
                        <Animated.View style={{
                            transform: [{ scale: scaleAnim }],
                            borderRadius: 12,
                        }}>
                            <IconComponent
                                size={isFocused ? 28 : 26}
                                color={isFocused ? colors.primary : '#A0A0A0'}
                                strokeWidth={isFocused ? 2.5 : 2}
                            />
                        </Animated.View>
                        {isFocused && (
                            <View style={{
                                position: 'absolute',
                                bottom: -8,
                                width: 4,
                                height: 4,
                                borderRadius: 2,
                                backgroundColor: colors.primary,
                            }} />
                        )}
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

function MainTabs() {
    return (
        <Tab.Navigator
            tabBar={props => <GlassTabBar {...props} />}
            screenOptions={{
                headerShown: false,
                tabBarHideOnKeyboard: true, // Hide tab bar when typing
            }}
        >
            <Tab.Screen name="Dashboard" component={DashboardScreen} />
            <Tab.Screen name="AddLog" component={AddLogScreen} />
            <Tab.Screen name="History" component={HistoryScreen} />
            <Tab.Screen name="Settings" component={SettingsScreen} />
        </Tab.Navigator>
    );
}

export default function AppNavigator() {
    const [initializing, setInitializing] = useState(true);
    const [showSplash, setShowSplash] = useState(true);
    const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);

    function onAuthStateChanged(user: FirebaseAuthTypes.User | null) {
        setUser(user);
        if (initializing) setInitializing(false);
    }

    useEffect(() => {
        const auth = getAuth();
        const subscriber = onFirebaseAuthStateChanged(auth, onAuthStateChanged);

        // Timer for Splash Screen
        const splashTimer = setTimeout(() => {
            setShowSplash(false);
        }, 2500);

        requestUserPermission();
        notificationListener();

        return () => {
            subscriber();
            clearTimeout(splashTimer);
        };
    }, []);

    if (showSplash || initializing) return <SplashScreen />;

    return (
        <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                {user ? (
                    <>
                        <Stack.Screen name="Main" component={MainTabs} />
                        <Stack.Screen name="BodyMetrics" component={BodyMetricsScreen} />
                        <Stack.Screen name="BloodPressure" component={BloodPressureScreen} />
                        <Stack.Screen name="EyeCare" component={EyeCareScreen} />
                        <Stack.Screen name="Workout" component={WorkoutScreen} />
                        <Stack.Screen name="ComingSoon" component={ComingSoonScreen} />
                        <Stack.Screen name="DownloadReport" component={DownloadReportScreen} />
                        <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
                    </>
                ) : (
                    <Stack.Screen name="Login" component={LoginScreen} />
                )}
            </Stack.Navigator>
        </NavigationContainer>
    );
}
