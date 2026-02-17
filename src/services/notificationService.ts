import messaging from '@react-native-firebase/messaging';
import notifee, { TriggerType, TimestampTrigger, AndroidImportance } from '@notifee/react-native';
import { Alert, Platform } from 'react-native';

export async function requestUserPermission() {
    // Request Firebase permission
    const authStatus = await messaging().requestPermission();

    // Request Notifee permission (crucial for Android 13+ and iOS)
    await notifee.requestPermission();

    const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

    if (enabled) {
        console.log('Authorization status:', authStatus);
    }
}

export const scheduleInsulinReminders = async (insulinTime: Date) => {
    try {
        // Create a channel (required for Android)
        const channelId = await notifee.createChannel({
            id: 'insulin_reminders',
            name: 'Insulin Reminders',
            importance: AndroidImportance.HIGH,
            sound: 'default',
        });

        const twoHoursInMs = 2 * 60 * 60 * 1000;
        const tenMinsInMs = 10 * 60 * 1000;
        const fiveMinsInMs = 5 * 60 * 1000;

        // Reminder 1: 10 minutes BEFORE the 2-hour mark
        const reminder1Time = insulinTime.getTime() + twoHoursInMs - tenMinsInMs;
        if (reminder1Time > Date.now()) {
            const trigger1: TimestampTrigger = {
                type: TriggerType.TIMESTAMP,
                timestamp: reminder1Time,
            };

            await notifee.createTriggerNotification(
                {
                    title: 'Sugar Check Reminder 🕒',
                    body: '10 minutes left to check your blood sugar after insulin dose.',
                    android: {
                        channelId,
                        importance: AndroidImportance.HIGH,
                        pressAction: { id: 'default' },
                    },
                },
                trigger1,
            );
        }

        // Reminder 2: 5 minutes AFTER the 2-hour mark
        const reminder2Time = insulinTime.getTime() + twoHoursInMs + fiveMinsInMs;
        if (reminder2Time > Date.now()) {
            const trigger2: TimestampTrigger = {
                type: TriggerType.TIMESTAMP,
                timestamp: reminder2Time,
            };

            await notifee.createTriggerNotification(
                {
                    title: 'Check Sugar Now! 💉',
                    body: 'It has been 2 hours since your insulin dose. Please check your blood sugar level.',
                    android: {
                        channelId,
                        importance: AndroidImportance.HIGH,
                        pressAction: { id: 'default' },
                    },
                },
                trigger2,
            );
        }

        console.log('Insulin reminders scheduled!');
    } catch (error) {
        console.error('Error scheduling notifications:', error);
    }
};

export const getFcmToken = async () => {
    // ... same as before
    try {
        const fcmToken = await messaging().getToken();
        if (fcmToken) {
            console.log('FCM Token:', fcmToken);
            return fcmToken;
        }
    } catch (error) {
        console.log('Error getting FCM token:', error);
    }
};

// Handler for messages (foreground and background)
export const onMessageReceived = async (remoteMessage: any) => {
    try {
        // Create the channel if it doesn't exist
        const channelId = await notifee.createChannel({
            id: 'default',
            name: 'Default Channel',
            importance: AndroidImportance.HIGH,
        });

        // Display the notification
        await notifee.displayNotification({
            title: remoteMessage.notification?.title || remoteMessage.data?.title || 'New Notification',
            body: remoteMessage.notification?.body || remoteMessage.data?.body || 'You have a new message',
            android: {
                channelId,
                importance: AndroidImportance.HIGH,
                pressAction: { id: 'default' },
                // Add small icon if you have one, e.g. 'ic_launcher'
                // smallIcon: 'ic_launcher', 
            },
        });
    } catch (error) {
        console.error('Error displaying notification:', error);
    }
};

export const notificationListener = () => {
    messaging().onNotificationOpenedApp(remoteMessage => {
        console.log('Notification caused app to open from background state:', remoteMessage.notification);
    });

    messaging().getInitialNotification().then(remoteMessage => {
        if (remoteMessage) {
            console.log('Notification caused app to open from quit state:', remoteMessage.notification);
        }
    });

    // Foreground message handler
    messaging().onMessage(async remoteMessage => {
        console.log('FCM Message Data:', remoteMessage);
        await onMessageReceived(remoteMessage);
    });
};
