import { View, StyleSheet, Text, ScrollView } from "react-native";
import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { type, colors, screenBottomPadding } from "@/theme";
import { updateProfile } from "@/lib/api";
import { useSession } from "@/contexts/session";
import { PrimaryButton } from "@/components/primary-button";
import { ProgressBar } from "@/components/progress-bar";
import { PressableScale } from "@/components/pressable-scale";
import {
    NONE,
    ReminderSettings,
    Reminders,
    toConfig,
} from "@/components/reminder-settings";
import { OfflineMessage } from "@/components/offline-message";

export default function OnboardingRemindersScreen() {
    const [reminders, setReminders] = useState<Reminders>({
        remindersOn: false,
        days: NONE,
        times: [],
    });

    const { setProfile, finishOnboarding } = useSession();
    const [saving, setSaving] = useState(false);
    const [failed, setFailed] = useState(false);

    const canFinish = reminders.remindersOn && reminders.times.length > 0;

    // Saves the reminder settings, then leaves setup (REQ_F107). The gate
    // removes the onboarding screens, so back from Home cannot reopen them.
    async function finish() {
        setSaving(true);
        try {
            setProfile(
                await updateProfile({ reminder_config: toConfig(reminders) }),
            );
            setFailed(false);
            finishOnboarding();
        } catch {
            setFailed(true);
        } finally {
            setSaving(false);
        }
    }

    if (failed) {
        return (
            <SafeAreaView style={styles.screen}>
                <OfflineMessage onRetry={finish} />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.screen}>
            <ProgressBar step={3} style={{ marginBottom: 26 }} />
            <ScrollView
                contentContainerStyle={styles.middle}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.header}>
                    <Text style={styles.title}>Gentle reminders</Text>
                    <Text style={styles.subtitle}>
                        A soft nudge to check in. No pressure. You're in
                        control.
                    </Text>
                </View>

                <ReminderSettings value={reminders} onChange={setReminders} />
            </ScrollView>
            <PrimaryButton
                label="Finish setup"
                onPress={finish}
                style={{ marginTop: 20 }}
                disabled={!canFinish || saving}
            />
            <PressableScale
                hitSlop={{
                    top: 14,
                    bottom: 14,
                    left: 8,
                    right: 8,
                }}
                style={styles.skipButton}
                // Skipping saves nothing: the profile already reads as
                // reminders off (REQ_F107)
                onPress={finishOnboarding}
            >
                <Text style={styles.skipText}>Skip for now</Text>
            </PressableScale>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
        paddingHorizontal: 24,
        paddingTop: 8,
        paddingBottom: screenBottomPadding,
    },
    middle: {
        flexGrow: 1,
    },
    header: {
        marginBottom: 28,
    },
    title: {
        ...type.title1,
        color: colors.ink,
        lineHeight: 34,
    },
    subtitle: {
        ...type.body,
        marginTop: 10,
        color: colors.muted,
    },
    skipButton: {
        alignSelf: "center",
        paddingTop: 16,
    },
    skipText: {
        ...type.subhead,
        color: colors.muted,
    },
});
