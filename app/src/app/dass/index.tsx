import { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { BackLink } from "@/components/back-link";
import { InfoIcon, PhoneIcon } from "@/components/icons";
import { PressableScale } from "@/components/pressable-scale";
import { PrimaryButton } from "@/components/primary-button";
import { colors, screenBottomPadding, type } from "@/theme";

const FACTS = [
    { value: "21", label: "questions" },
    { value: "~5", label: "minutes" },
    { value: "7", label: "days covered" },
];

// Screen 22a, shown each time an assessment starts (decision 39). The whole
// page scrolls, buttons included, so Start comes after the disclaimer.
// `from` is where the flow began, More or Stats, so back links name it.
export default function DassIntroScreen() {
    const { from = "more" } = useLocalSearchParams<{ from?: string }>();

    function start() {
        router.replace({ pathname: "/dass/questions", params: { from } });
    }

    return (
        <SafeAreaView style={styles.screen}>
            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                <BackLink label={from === "stats" ? "Stats" : "More"} />
                <Text style={styles.title}>Before you begin</Text>
                <Text style={styles.lead}>
                    A short look at how the past week has felt, kept separate
                    from your daily check-ins.
                </Text>

                <View style={styles.facts}>
                    {FACTS.map((fact) => (
                        <View key={fact.label} style={styles.fact}>
                            <Text style={styles.factValue}>{fact.value}</Text>
                            <Text style={styles.factLabel}>{fact.label}</Text>
                        </View>
                    ))}
                </View>

                <View style={styles.card}>
                    <Text style={styles.cardTitle}>How it works</Text>
                    <Step number={1}>
                        Read each statement and choose how much it applied to
                        you <Text style={styles.bold}>over the past week</Text>.
                    </Step>
                    <Step number={2}>
                        Go with your first instinct. There are no right or wrong
                        answers.
                    </Step>
                    <Step number={3}>
                        See your depression, anxiety and stress scores right
                        after. They're saved to your Stats.
                    </Step>
                </View>

                <View style={styles.card}>
                    <View style={styles.noteHeader}>
                        <InfoIcon color={colors.sage} size={20} />
                        <Text style={styles.cardTitle}>
                            Please keep in mind
                        </Text>
                    </View>
                    <Text style={styles.noteText}>
                        This is a self check,{" "}
                        <Text style={styles.bold}>not a diagnosis</Text>. Scores
                        describe the past week only and can change. Only a
                        qualified professional can assess your mental health.
                    </Text>
                    {/* The one flow the screen 3 disclaimer does not cover */}
                    <Text style={styles.noteMuted}>
                        Your answers stay private to your account. If you've
                        added an AI key, your scores and the notes Meadow keeps
                        are sent to the AI service to write a short AI response.
                    </Text>
                </View>

                <PressableScale
                    style={styles.support}
                    onPress={() => router.push("/crisis-resources")}
                    accessibilityRole="button"
                    accessibilityLabel="See support lines"
                >
                    <PhoneIcon color={colors.ochreInk} size={20} />
                    <Text style={styles.supportText}>
                        Struggling right now? You don't need a score to reach
                        out.{" "}
                        <Text style={styles.supportLink}>
                            See support lines
                        </Text>
                    </Text>
                </PressableScale>

                {/* Fills any spare height, so short content still puts the
                    buttons at the bottom */}
                <View style={styles.spacer} />

                <PrimaryButton label="Start assessment" onPress={start} />
                <PressableScale
                    style={styles.secondary}
                    onPress={() => router.back()}
                    accessibilityRole="button"
                >
                    <Text style={styles.secondaryLabel}>Not now</Text>
                </PressableScale>
            </ScrollView>
        </SafeAreaView>
    );
}

function Step({ number, children }: { number: number; children: ReactNode }) {
    return (
        <View style={styles.step}>
            <View style={styles.stepCircle}>
                <Text style={styles.stepNumber}>{number}</Text>
            </View>
            <Text style={styles.stepText}>{children}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
    },
    content: {
        flexGrow: 1,
        paddingHorizontal: 22,
        paddingTop: 4,
        paddingBottom: screenBottomPadding,
    },
    title: {
        ...type.title1,
        color: colors.ink,
        marginTop: 2,
    },
    lead: {
        ...type.body,
        color: colors.muted,
        marginTop: 8,
    },
    facts: {
        flexDirection: "row",
        gap: 10,
        marginTop: 20,
    },
    fact: {
        flex: 1,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        paddingVertical: 12,
        paddingHorizontal: 14,
    },
    factValue: {
        ...type.title2,
        color: colors.ink,
    },
    factLabel: {
        ...type.footnote,
        color: colors.muted,
        marginTop: 2,
    },
    card: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        paddingVertical: 18,
        paddingHorizontal: 18,
        marginTop: 14,
    },
    cardTitle: {
        ...type.headline,
        color: colors.ink,
    },
    bold: {
        fontWeight: "700",
    },
    step: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 14,
        marginTop: 14,
    },
    stepCircle: {
        width: 24,
        height: 24,
        borderRadius: 999,
        backgroundColor: colors.sageFill,
        alignItems: "center",
        justifyContent: "center",
        marginTop: 1,
    },
    // No font padding, so the digit sits in the middle of its circle
    stepNumber: {
        ...type.caption,
        fontWeight: "700",
        lineHeight: 14,
        includeFontPadding: false,
        color: colors.sageDeep,
    },
    stepText: {
        ...type.callout,
        color: colors.ink,
        flex: 1,
    },
    noteHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    noteText: {
        ...type.callout,
        color: colors.ink,
        marginTop: 12,
    },
    noteMuted: {
        ...type.callout,
        color: colors.muted,
        marginTop: 14,
    },
    // The heightened-caution ochre, as on the support chip
    support: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
        backgroundColor: colors.ochreFill,
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 16,
        marginTop: 14,
    },
    supportText: {
        ...type.subhead,
        fontWeight: "400",
        lineHeight: 21,
        color: colors.ochreInk,
        flex: 1,
    },
    supportLink: {
        fontWeight: "700",
        textDecorationLine: "underline",
    },
    spacer: {
        flexGrow: 1,
        minHeight: 24,
    },
    secondary: {
        minHeight: 44,
        borderRadius: 16,
        padding: 14,
        marginTop: 6,
        alignItems: "center",
        justifyContent: "center",
    },
    secondaryLabel: {
        ...type.headline,
        fontSize: 16,
        fontWeight: "600",
        color: colors.muted,
    },
});
