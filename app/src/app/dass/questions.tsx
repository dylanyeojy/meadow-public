import { useEffect, useState } from "react";
import { BackHandler, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { PulsingDots } from "@/components/breathing";
import { CheckIcon } from "@/components/icons";
import { PressableScale } from "@/components/pressable-scale";
import { PrimaryButton } from "@/components/primary-button";
import { DASS_ITEMS, DASS_OPTIONS } from "@/lib/dass21";
import { submitDass } from "@/lib/api";
import { colors, screenBottomPadding, type } from "@/theme";

const TOTAL = DASS_ITEMS.length;

// Screen 22, one item at a time. Answers stay on the phone until the last
// one, then go to POST /dass21 as 21 numbers, 0 to 3. The server scores them.
export default function DassQuestionsScreen() {
    const { from = "more" } = useLocalSearchParams<{ from?: string }>();
    const [index, setIndex] = useState(0);
    const [answers, setAnswers] = useState<(number | null)[]>(
        Array(TOTAL).fill(null),
    );
    const [submitting, setSubmitting] = useState(false);

    const answer = answers[index];
    const isLast = index === TOTAL - 1;

    // The Android back button steps to the previous question; on the first
    // one it leaves, as Close does. While the answers are saving it does
    // nothing, so the user cannot leave half way through.
    useEffect(() => {
        if (index === 0 && !submitting) {
            return;
        }
        const subscription = BackHandler.addEventListener(
            "hardwareBackPress",
            () => {
                if (!submitting) {
                    setIndex(index - 1);
                }
                return true;
            },
        );
        return () => subscription.remove();
    }, [index, submitting]);

    function choose(option: number) {
        const next = [...answers];
        next[index] = option;
        setAnswers(next);
    }

    async function next() {
        if (!isLast) {
            setIndex(index + 1);
            return;
        }
        // Saving also writes the AI response, so it can take a few seconds.
        // If it fails, the answers stay here and the button comes back, so
        // the user can try again without answering everything twice.
        setSubmitting(true);
        try {
            const result = await submitDass(answers as number[]);
            router.replace({
                pathname: "/dass/[id]",
                params: { id: result.id, from },
            });
        } catch {
            setSubmitting(false);
        }
    }

    return (
        <SafeAreaView style={styles.screen}>
            <View style={styles.header}>
                {/* Hidden while saving, but still laid out, so the count
                    stays where it is */}
                <PressableScale
                    style={[styles.close, submitting && styles.hidden]}
                    onPress={() => router.back()}
                    disabled={submitting}
                    accessibilityRole="button"
                    accessibilityElementsHidden={submitting}
                    importantForAccessibility={
                        submitting ? "no-hide-descendants" : "auto"
                    }
                >
                    <Text style={styles.closeLabel}>Close</Text>
                </PressableScale>
                <Text style={styles.count}>
                    Question {index + 1} of {TOTAL}
                </Text>
            </View>
            <View style={styles.track}>
                <View
                    style={[
                        styles.fill,
                        { width: `${((index + 1) / TOTAL) * 100}%` },
                    ]}
                />
            </View>

            {/* Keyed by question, so each one starts scrolled to the top */}
            <ScrollView
                key={index}
                style={styles.scroll}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.panel}>
                    <Text style={styles.panelText}>
                        A periodic wellbeing check, kept separate from your
                        daily notes. Answer for the{" "}
                        <Text style={styles.panelBold}>past week</Text>. There
                        are no right answers.
                    </Text>
                </View>
                <Text style={styles.lead}>Over the past week…</Text>
                <Text style={styles.item}>{DASS_ITEMS[index]}</Text>

                <View style={styles.options} accessibilityRole="radiogroup">
                    {DASS_OPTIONS.map((label, option) => {
                        const selected = answer === option;
                        return (
                            <PressableScale
                                key={label}
                                style={[
                                    styles.option,
                                    selected && styles.optionSelected,
                                ]}
                                onPress={() => choose(option)}
                                // Fixed once the answers are sent
                                disabled={submitting}
                                accessibilityRole="radio"
                                accessibilityState={{
                                    checked: selected,
                                    disabled: submitting,
                                }}
                            >
                                <Text
                                    style={[
                                        styles.optionLabel,
                                        selected && styles.optionLabelSelected,
                                    ]}
                                >
                                    {label}
                                </Text>
                                {/* Always laid out, so the text never reflows */}
                                <View style={!selected && styles.hidden}>
                                    <CheckIcon
                                        color={colors.sage}
                                        size={18}
                                        strokeWidth={2.6}
                                    />
                                </View>
                            </PressableScale>
                        );
                    })}
                </View>
            </ScrollView>

            {/* While saving: screen 27's retry dots in the button's place (CP-46) */}
            {submitting ? (
                <View
                    style={[styles.next, styles.saving]}
                    accessible
                    accessibilityLabel="Saving your answers"
                >
                    <PulsingDots />
                </View>
            ) : (
                <PrimaryButton
                    label={isLast ? "See results" : "Next"}
                    onPress={next}
                    disabled={answer === null}
                    style={styles.next}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
        paddingHorizontal: 22,
        paddingTop: 4,
        paddingBottom: screenBottomPadding,
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    close: {
        minHeight: 44,
        justifyContent: "center",
        paddingRight: 12,
    },
    closeLabel: {
        ...type.callout,
        fontWeight: "700",
        color: colors.sage,
    },
    count: {
        ...type.subhead,
        color: colors.muted,
        fontSize: 16,
    },
    track: {
        height: 5,
        borderRadius: 999,
        backgroundColor: colors.sageTrack,
        marginTop: 6,
        overflow: "hidden",
    },
    fill: {
        height: "100%",
        borderRadius: 999,
        backgroundColor: colors.sage,
    },
    scroll: {
        flex: 1,
    },
    content: {
        paddingTop: 20,
        paddingBottom: 8,
    },
    panel: {
        backgroundColor: colors.sageFill,
        borderRadius: 16,
        paddingVertical: 12,
        paddingHorizontal: 16,
    },
    panelText: {
        ...type.footnote,
        lineHeight: 19.5,
        color: colors.sageDeep,
    },
    panelBold: {
        fontWeight: "700",
    },
    lead: {
        ...type.subhead,
        color: colors.muted,
        marginTop: 20,
    },
    item: {
        ...type.title2,
        lineHeight: 28.6,
        color: colors.ink,
        marginTop: 8,
    },
    options: {
        gap: 10,
        marginTop: 24,
    },
    // One height for all four, so the one-line options match the two-line
    // ones. Room for two lines and some air; a third line still grows it.
    option: {
        minHeight: 76,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
        backgroundColor: colors.surface,
        borderWidth: 1.5,
        borderColor: colors.border,
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 16,
    },
    optionSelected: {
        backgroundColor: colors.sageFill,
        borderColor: colors.sage,
    },
    optionLabel: {
        ...type.footnote,
        fontSize: 14,
        fontWeight: "600",
        lineHeight: 19.6,
        color: colors.ink,
        flex: 1,
    },
    optionLabelSelected: {
        color: colors.forest,
    },
    hidden: {
        opacity: 0,
    },
    next: {
        marginTop: 16,
    },
    // About the button's height (16 above and below a 17px label), so the
    // screen does not move when the dots replace it
    saving: {
        minHeight: 54,
        alignItems: "center",
        justifyContent: "center",
    },
});
