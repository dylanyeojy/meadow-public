import {
    View,
    StyleSheet,
    Text,
    ScrollView,
    KeyboardAvoidingView,
} from "react-native";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SafeAreaView } from "react-native-safe-area-context";
import { type, colors, screenBottomPadding } from "@/theme";
import { router } from "expo-router";
import { PrimaryButton } from "@/components/primary-button";
import { ProgressBar } from "@/components/progress-bar";
import { PressableScale } from "@/components/pressable-scale";
import { InputField } from "@/components/input-field";
import { OfflineMessage } from "@/components/offline-message";
import { useSession } from "@/contexts/session";
import { updateProfile } from "@/lib/api";

const years = ["1", "2", "3", "4+"];

export default function OnboardingProfileScreen() {
    const [name, setName] = useState("");
    const [university, setUniversity] = useState("");
    const [course, setCourse] = useState("");
    const [year, setYear] = useState<string | null>(null);

    // Start with the name typed on register, which sign-up saved in the
    // account, so it is not typed twice. Still editable here. Skipped if the
    // user has already started typing, or there is no session.
    useEffect(() => {
        async function prefillName() {
            const { data } = await supabase.auth.getSession();
            const saved = data.session?.user.user_metadata?.name;
            if (typeof saved === "string") {
                setName((current) => (current === "" ? saved : current));
            }
        }

        prefillName();
    }, []);

    const { setProfile } = useSession();
    const [saving, setSaving] = useState(false);
    const [failed, setFailed] = useState(false);

    const canContinue =
        name.trim() !== "" &&
        university.trim() !== "" &&
        course.trim() !== "" &&
        year !== null;

    // The first save creates the profile row (REQ_F106). From here on the
    // account counts as set up, so if the app is closed during the reminder
    // step it opens on Home next time.
    async function save() {
        setSaving(true);
        try {
            const saved = await updateProfile({
                name: name.trim(),
                university: university.trim(),
                course: course.trim(),
                year_of_study: year,
            });
            setProfile(saved);
            setFailed(false);
            router.push("/onboarding/reminders");
        } catch {
            setFailed(true);
        } finally {
            setSaving(false);
        }
    }

    // What was typed is kept while this shows, and Try again sends it again
    if (failed) {
        return (
            <SafeAreaView style={styles.screen}>
                <OfflineMessage onRetry={save} />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.screen}>
            <ProgressBar step={2} style={{ marginBottom: 26 }} />
            <KeyboardAvoidingView style={styles.keyboard} behavior="padding">
                <ScrollView
                    contentContainerStyle={styles.middle}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.header}>
                        <Text style={styles.title}>A little about you</Text>
                        <Text style={styles.subtitle}>
                            This helps us keep things relevant. You can change
                            it anytime.
                        </Text>
                    </View>
                    <View style={styles.form}>
                        <InputField
                            label="Full name"
                            autoCapitalize="words"
                            autoComplete="name"
                            value={name}
                            onChangeText={setName}
                        />
                        <InputField
                            label="University"
                            autoCapitalize="words"
                            value={university}
                            onChangeText={setUniversity}
                        />
                        <InputField
                            label="Course"
                            autoCapitalize="words"
                            value={course}
                            onChangeText={setCourse}
                        />
                    </View>
                    <View>
                        <Text style={styles.label}>Year of study</Text>
                        <View style={styles.row}>
                            {years.map((y) => (
                                <PressableScale
                                    key={y}
                                    style={[
                                        styles.option,
                                        year === y && styles.optionSelected,
                                    ]}
                                    onPress={() => setYear(y)}
                                >
                                    <Text
                                        style={[
                                            styles.optionText,
                                            year === y &&
                                                styles.optionTextSelected,
                                        ]}
                                    >
                                        {y}
                                    </Text>
                                </PressableScale>
                            ))}
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
            <PrimaryButton
                label="Continue"
                onPress={save}
                style={{ marginTop: 20 }}
                disabled={!canContinue || saving}
            />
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
    keyboard: {
        flex: 1,
    },
    form: {
        gap: 16,
    },
    label: {
        ...type.subhead,
        fontWeight: "500",
        color: colors.muted,
        marginBottom: 7,
        marginTop: 15,
    },
    row: {
        flexDirection: "row",
        gap: 10,
    },
    option: {
        flex: 1,
        alignItems: "center",
        borderRadius: 16,
        paddingVertical: 13,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
    },
    optionText: {
        ...type.callout,
        fontSize: 16,
        fontWeight: "600",
        color: colors.muted,
    },
    optionSelected: {
        backgroundColor: colors.sageFill,
        borderWidth: 1.5,
        borderColor: colors.sage,
    },
    optionTextSelected: {
        fontWeight: "700",
        color: colors.forest,
    },
});
